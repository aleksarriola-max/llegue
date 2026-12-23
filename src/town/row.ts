import * as THREE from "three"
import type { Link } from "../engine/chain"
import { knock, thud } from "./sound"

/** The row of doors as the page asks for it. `go` lets the pushed one fall. In a `parade` they all face the visitor, waiting. */
export type Row = { links: Link[]; spare: number; push: string; go: boolean; parade?: boolean }
type Door = { id: string; at: number; to: number; root: THREE.Group; hinge: THREE.Group; angle: number; speed: number; falling: boolean; landed: boolean; shown: number; facing: number }

const TALL = 1.92, DEEP = 0.3, FLAT = Math.PI / 2
const PARADE = { turn: -0.3, step: 2.5 }
const HOME = { x: -7.1, z: 5.3 }, NEXT = 1.5, FAR = 2.65 // a door reaches 2.2: closer than that and it takes the next one down
export const KIND: Record<string, string> = { address: "address", permit: "permit", road: "license", convert: "license", job: "job", pay: "pay", home: "home" }

/** The street seen as a line that starts at the home and bends a little. */
export const onRow = (s: number) => ({ x: HOME.x + s, z: HOME.z + 0.42 * Math.sin(s * 0.25), turn: Math.atan2(1, 0.42 * 0.25 * Math.cos(s * 0.25)) })

/** Where each door stands, in metres from the home. The last gap is the family's margin: the days they can still lose. */
export function layout({ links, spare }: Pick<Row, "links" | "spare">) {
  const out = new Map<string, number>([["home", 0]])
  const home = links.at(-1)!, line = links.slice(0, -1).reverse(), waits = line.filter((x) => !x.aside)
  let s = home.falls ? 1.88 - (Math.min(-spare, 28) / 28) * 0.5 : 2.42 + (Math.min(spare, 30) / 30) * 1.5
  let after: Link = home
  for (const x of waits) {
    if (after !== home) s += x.falls && !after.falls ? FAR : NEXT
    out.set(x.id, s); after = x
  }
  for (const x of line.filter((y) => y.aside)) { s += FAR; out.set(x.id, s) }
  return out
}

/** How far a door can lean before it meets the next one, `gap` away and leaning `next`. */
function leanOn(gap: number, next: number) {
  const cx = gap + DEEP - DEEP * Math.cos(next), cy = DEEP * Math.sin(next), ux = Math.sin(next), uy = Math.cos(next)
  if (Math.hypot(cx, cy) > TALL) return FLAT
  const b = cx * ux + cy * uy, reach = Math.min(TALL, -b + Math.sqrt(Math.max(0, b * b - (cx * cx + cy * cy - TALL * TALL))))
  return Math.min(Math.atan2(cx, cy), Math.atan2(cx + ux * reach, cy + uy * reach), FLAT)
}

export function createRow(scene: THREE.Scene, parts: Map<string, THREE.Object3D>, materials: Record<string, THREE.Material>, dot: THREE.Texture) {
  const all = new THREE.Group(), doors = new Map<string, Door>()
  scene.add(all)
  for (const [id, kind] of Object.entries(KIND)) {
    if (id === "convert") continue
    const model = parts.get("row_" + kind)!, root = new THREE.Group(), hinge = new THREE.Group()
    model.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.material = materials[(o.name.match(/_(paint|satin|snowprop)/) ?? o.parent!.name.match(/_(paint|satin|snowprop)/))![1]!.replace("paint", "matte")]!; m.receiveShadow = true; m.castShadow = !/satin|snowprop/.test(o.name + o.parent!.name) } })
    hinge.position.z = -DEEP / 2; model.position.z = DEEP / 2
    hinge.add(model); root.add(hinge); all.add(root)
    doors.set(id, { id, at: 9, to: 9, root, hinge, angle: 0, speed: 0, falling: false, landed: false, shown: 0, facing: 0 })
  }
  const puffs = Array.from({ length: 42 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, transparent: true, depthWrite: false, opacity: 0 })); s.visible = false; scene.add(s); return { s, age: 9, life: 1, v: new THREE.Vector3(), size: 0.4 } })
  let nextPuff = 0, row: Row | null = null, order: Door[] = [], started = false, quiet = 0, told = false, shake = 0, wait = 0
  const live = { onFall: (_: string) => {}, onQuiet: () => {} }
  const focus = new THREE.Vector3(HOME.x + 4, 0.9, HOME.z), p = new THREE.Vector3()

  const spot = (d: Door, up: number, out: THREE.Vector3) => { // a point on the door's middle line, wherever it is by now
    const c = onRow(d.at), a = d.angle, back = DEEP / 2 + Math.sin(a) * up
    return out.set(c.x - Math.sin(c.turn) * back, Math.cos(a) * up + 0.03 + Math.sin(a) * DEEP * 0.5, c.z - Math.cos(c.turn) * back)
  }
  const puff = (d: Door, power: number, spring: number) => {
    const c = onRow(d.at)
    for (let i = 0; i < 9; i++) {
      const q = puffs[nextPuff++ % puffs.length]!, side = i / 8 - 0.5, along = 0.5 + ((i * 0.37) % 1) * 1.4
      q.s.position.set(c.x - Math.sin(c.turn) * along + Math.cos(c.turn) * side * 1.5, 0.08, c.z - Math.cos(c.turn) * along - Math.sin(c.turn) * side * 1.5)
      q.v.set(-Math.sin(c.turn) * 0.5 + Math.cos(c.turn) * side * 2.6, 0.5 + ((i * 0.61) % 1) * 0.7, -Math.cos(c.turn) * 0.5 - Math.sin(c.turn) * side * 2.6).multiplyScalar(power)
      q.age = 0; q.life = 0.7 + ((i * 0.53) % 1) * 0.7; q.size = 0.35 + ((i * 0.29) % 1) * 0.45; q.s.material.color.set(spring > 0.5 ? "#e6dccb" : "#ffffff"); q.s.visible = true
    }
  }
  const topple = (d: Door, speed: number) => { if (d.falling) return; d.falling = true; d.landed = false; d.speed = speed; d.angle = Math.max(d.angle, 0.02); live.onFall(d.id) }

  const physics = (step: number, spring: number) => {
    for (let i = order.length - 1; i >= 0; i--) { // from the home up the street, so each one leans on where the next one is now
      const d = order[i]!, next = order[i + 1]
      if (!d.falling) continue
      d.speed += (7.4 / TALL) * 1.5 * Math.sin(Math.max(d.angle, 0.03)) * step
      d.angle += d.speed * step
      const max = next ? leanOn(d.at - next.at - DEEP, next.angle) : FLAT
      if (d.angle >= max) {
        const hit = d.speed
        d.angle = max
        if (next && !next.falling && max < FLAT) { topple(next, Math.max(0.75, hit * 0.5)); knock((i + 1) / order.length); shake = Math.max(shake, 0.4); d.speed = hit * 0.3 }
        else if (max >= FLAT) { if (!d.landed) { puff(d, clampPower(hit), spring); thud(clampPower(hit), d.id === "home"); shake = 1; d.landed = true } d.speed = hit > 0.7 ? -hit * 0.16 : 0 }
        else { if (!d.landed && next && next.landed) { puff(d, 0.45, spring); thud(0.35, false); d.landed = true } d.speed = Math.min(hit, next ? Math.max(0, next.speed) : 0) }
      }
    }
  }
  const clampPower = (v: number) => Math.max(0.5, Math.min(1.3, v / 2.6))
  const place = () => { for (const d of doors.values()) { const c = onRow(d.at); d.root.position.set(c.x, 0.03, c.z); d.root.rotation.y = c.turn * (1 - d.facing) + PARADE.turn * d.facing; d.hinge.rotation.x = -d.angle; d.root.scale.setScalar(Math.max(0.001, d.shown * (1 + 0.28 * d.facing))); d.root.visible = d.shown > 0.01 } }

  return {
    live, focus,
    /** On stage. In a parade they are only part of the street. */
    get active() { return !!row && !row.parade },
    get here() { return !!row },
    get order() { return order },
    get shake() { return shake },
    /** 0 while they stand, 1 when nothing moves any more. */
    get over() { return told },
    get running() { return started },
    set(next: Row | null) {
      const fresh = !row
      row = next
      if (!next) { order = []; started = false; return }
      const where = layout(next)
      order = next.links.map((x, i) => { const d = doors.get(x.id === "convert" ? "road" : x.id)!; d.to = next.parade ? (next.links.length - 1 - i) * PARADE.step : where.get(x.id)!; if (fresh) { d.at = d.to; d.angle = d.speed = 0; d.falling = d.landed = false; d.shown = 0; d.facing = next.parade ? 1 : 0 } return d })
      if (!next.go) { started = told = false; quiet = 0; wait = 0; for (const d of order) { d.falling = d.landed = false; d.speed = 0 } }
    },
    update(step: number, still: boolean, spring: number) {
      shake = Math.max(0, shake - step * 2.6)
      for (const d of doors.values()) { const on = order.includes(d); d.shown += ((on ? 1 : 0) - d.shown) * (still ? 1 : Math.min(1, step * (on ? 5 : 9))); if (!on && d.shown < 0.02) { d.angle = 0; d.falling = false } }
      if (row) {
        const k = still ? 1 : 1 - Math.exp(-step * 5)
        for (const d of order) d.facing += ((row.parade ? 1 : 0) - d.facing) * (row.go ? 1 - Math.exp(-step * 12) : k)
        if (!row.go) for (const d of order) { d.angle += (0 - d.angle) * (still ? 1 : 1 - Math.exp(-step * 6)); d.at += (d.to - d.at) * k }
        else {
          if (!started) { for (const d of order) { d.at += (d.to - d.at) * (still ? 1 : 1 - Math.exp(-step * 12)); d.angle *= still ? 0 : Math.exp(-step * 9) } wait += step; if (still || (wait > 0.35 && order.every((d) => Math.abs(d.at - d.to) < 0.02 && d.angle < 0.02 && d.facing < 0.02))) { started = true; for (const d of order) { d.at = d.to; d.angle = 0 } topple(order[row.links.findIndex((x) => x.id === row!.push)]!, 0.5) } }
          if (started) {
            for (let left = still ? 12 : step; left > 0; left -= 1 / 240) physics(Math.min(left, 1 / 240), spring)
            const moving = order.some((d) => d.falling && !(d.angle > 1.2 && Math.abs(d.speed) < 0.12))
            quiet = moving ? 0 : quiet + step
            if (!told && (still || quiet > 0.55)) { told = true; live.onQuiet() }
          }
        }
        const lead = [...order].reverse().find((d) => d.falling) ?? null
        if (lead) spot(lead, 1, p); else p.set(0, 0, 0)
        if (lead) focus.lerp(p, still ? 1 : 1 - Math.exp(-step * 3))
      }
      for (const q of puffs) if (q.s.visible) {
        q.age += step; const f = q.age / q.life
        if (f >= 1 || still) { q.s.visible = false; continue }
        q.v.multiplyScalar(Math.exp(-step * 3)); q.s.position.addScaledVector(q.v, step); q.s.scale.setScalar(q.size * (0.6 + f * 1.8)); q.s.material.opacity = (1 - f) ** 1.3 * 0.75
      }
      place()
    },
    /** For the labels: just over the top of each door. */
    top(i: number, out: THREE.Vector3) { const d = order[i]!; spot(d, d.id === "home" ? 2.42 : 2.02, out); out.y = Math.max(out.y, 0.42); return out },
    middle(i: number, out: THREE.Vector3) { return spot(order[i]!, 1, out) },
    fallen: (i: number) => !!order[i]?.falling && order[i]!.angle > 0.5,
    dispose() { all.removeFromParent(); for (const q of puffs) { q.s.removeFromParent(); q.s.material.dispose() } },
  }
}
