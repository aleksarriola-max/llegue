import * as THREE from "three"
import { SPOT, type Place } from "./map"

/** One of the 200 ways this plan could go: null if every deadline is met, or the first door that closes and when. */
export type Fate = { at: Place; day: number } | null

const GOLDEN = 2.399963, HANDS = [SPOT.home.x + 0.74, 0.98, SPOT.home.z + 0.8] as const
const frac = (v: number) => v - Math.floor(v), ease = (k: number) => k * k * (3 - 2 * k), ramp = (v: number, a: number, b: number) => Math.min(1, Math.max(0, (v - a) / (b - a)))
/** Same number in, same number out: the piece looks the same every time these futures are the same. */
const seeded = (i: number, k: number) => frac(Math.sin(i * 127.1 + k * 311.7 + 90) * 43758.5453)
const halton = (i: number, b: number) => { let f = 1, r = 0; for (let n = i + 1; n > 0; n = Math.floor(n / b)) { f /= b; r += f * (n % b) } return r }

/** A house drawn with a line, in the sky over the town. Each lantern has its own place on that line, so a lost one leaves a gap. */
const SLOTS = (() => {
  type P = [number, number]
  const strokes: P[][] = [
    [[-4.7, 0], [-4.7, 5]], [[4.7, 5], [4.7, 0]], [[4.7, 0], [1.1, 0]], [[-1.1, 0], [-4.7, 0]], // walls and floor
    [[-6, 4.5], [0, 9.3], [6, 4.5]], [[3, 7.4], [3, 9.2], [4.3, 9.2], [4.3, 6.4]], // roof and chimney
    [[-1.1, 0], [-1.1, 3], [1.1, 3], [1.1, 0]], // the door
    [[-3.7, 1.9], [-3.7, 3.4], [-2.2, 3.4], [-2.2, 1.9], [-3.7, 1.9]], [[2.2, 1.9], [2.2, 3.4], [3.7, 3.4], [3.7, 1.9], [2.2, 1.9]], // windows
  ]
  const len = (a: P, b: P) => Math.hypot(b[0] - a[0], b[1] - a[1]), total = strokes.reduce((n, s) => n + s.slice(1).reduce((m, p, i) => m + len(s[i]!, p), 0), 0)
  const out: P[] = []
  let left = 0
  for (const s of strokes) for (let i = 1; i < s.length; i++) { const a = s[i - 1]!, b = s[i]!, L = len(a, b); for (; left < L && out.length < 200; left += total / 200) out.push([a[0] + ((b[0] - a[0]) * left) / L, a[1] + ((b[1] - a[1]) * left) / L]); left -= L }
  while (out.length < 200) out.push([0.95, 1.5])
  return out
})()
export const SKY_HOUSE = { x: 0, y: 6.3, z: -2.4 }

/** The family, painted in ink on the paper: as many grown-ups and children as they really are. */
function painting(adults: number, kids: number) {
  const c = document.createElement("canvas"), W = (c.width = 512), H = (c.height = 512), g = c.getContext("2d")!
  g.fillStyle = "#000"; g.fillRect(0, 0, W, H); g.strokeStyle = g.fillStyle = "#fff"; g.lineCap = g.lineJoin = "round"
  const who = [...Array.from({ length: adults }, (_, i) => ({ h: i ? 200 : 214, kind: i ? "mom" : "dad" })), ...Array.from({ length: Math.min(4, kids) }, (_, i) => ({ h: [150, 122, 138, 128][i]!, kind: i % 2 ? "boy" : "girl" }))]
  const order = who.length > 2 ? [who[0]!, ...who.slice(adults), ...who.slice(1, adults)] : who, gap = Math.min(88, 360 / order.length), base = 396
  const at = order.map((p, i) => ({ ...p, x: W / 2 + (i - (order.length - 1) / 2) * gap }))
  for (const p of at) {
    const r = p.h * 0.15, y = base - p.h + r, body = p.h * (p.kind === "mom" ? 0.17 : 0.14)
    g.beginPath(); g.arc(p.x, y, r, 0, 7); g.fill()
    if (p.kind === "dad") { g.beginPath(); g.arc(p.x, y - r * 1.25, r * 0.32, 0, 7); g.fill(); g.lineWidth = r * 0.5; g.beginPath(); g.moveTo(p.x - r * 0.8, y - r * 0.3); g.lineTo(p.x + r * 0.8, y - r * 0.3); g.stroke() }
    if (p.kind === "mom") { g.beginPath(); g.ellipse(p.x, y + r * 0.7, r * 1.16, r * 1.65, 0, 0, 7); g.fill() }
    if (p.kind === "girl") for (const s of [-1, 1]) { g.lineWidth = r * 0.42; g.beginPath(); g.moveTo(p.x + s * r * 0.8, y); g.quadraticCurveTo(p.x + s * r * 1.7, y + r * 0.4, p.x + s * r * 1.45, y + r * 1.6); g.stroke() }
    if (p.kind === "boy") for (const s of [-1, 1]) { g.beginPath(); g.arc(p.x + s * r * 0.75, y - r * 0.75, r * 0.4, 0, 7); g.fill() }
    g.beginPath(); g.moveTo(p.x - body * 0.62, y + r * 1.15); g.lineTo(p.x + body * 0.62, y + r * 1.15); g.lineTo(p.x + body, base - p.h * 0.27); g.lineTo(p.x - body, base - p.h * 0.27); g.closePath(); g.fill()
    g.lineWidth = p.h * 0.062; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(p.x + s * body * 0.42, base - p.h * 0.3); g.lineTo(p.x + s * body * 0.45, base); g.stroke() }
  }
  for (let i = 1; i < at.length; i++) { const a = at[i - 1]!, b = at[i]!; g.lineWidth = 9; g.beginPath(); g.moveTo(a.x + a.h * 0.08, base - a.h * 0.64); g.quadraticCurveTo((a.x + b.x) / 2, base - Math.min(a.h, b.h) * 0.3, b.x - b.h * 0.08, base - b.h * 0.64); g.stroke() }
  // one dry brush stroke for the ground
  for (let i = 0; i < 9; i++) { g.globalAlpha = 0.35 + seeded(i, 9) * 0.6; g.lineWidth = 2 + seeded(i, 8) * 5; g.beginPath(); g.moveTo(66 + seeded(i, 1) * 50, 402 + i * 1.8); g.quadraticCurveTo(256, 410 + i * 1.6 + seeded(i, 3) * 6, 446 - seeded(i, 2) * 70, 402 + i * 1.9); g.stroke() }
  g.globalAlpha = 1
  return c
}
function digits() {
  const c = document.createElement("canvas"); c.width = 640; c.height = 64
  const g = c.getContext("2d")!; g.fillStyle = "#000"; g.fillRect(0, 0, 640, 64); g.fillStyle = "#fff"; g.font = "800 58px 'Gabarito Variable', sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"
  for (let i = 0; i < 10; i++) g.fillText(String(i), i * 64 + 32, 35)
  return c
}

/** Paper, bamboo and a flame, as one shape. `part` says which is which. */
function shape() {
  const line = new THREE.SplineCurve([[0.108, -0.21], [0.122, -0.15], [0.152, -0.03], [0.176, 0.08], [0.178, 0.15], [0.15, 0.205], [0.085, 0.232], [0.002, 0.238]].map(([x, y]) => new THREE.Vector2(x, y))).getPoints(17)
  const pieces: [THREE.BufferGeometry, number][] = [[new THREE.LatheGeometry(line, 30, Math.PI), 0], [new THREE.TorusGeometry(0.109, 0.006, 6, 24).rotateX(Math.PI / 2).translate(0, -0.211, 0), 1]]
  for (const a of [0, Math.PI / 2]) pieces.push([new THREE.CylinderGeometry(0.0022, 0.0022, 0.216, 4).rotateZ(Math.PI / 2).rotateY(a).translate(0, -0.211, 0), 1])
  pieces.push([new THREE.CylinderGeometry(0.026, 0.03, 0.016, 10).translate(0, -0.203, 0), 1])
  pieces.push([new THREE.LatheGeometry([[0.0, 0], [0.022, 0.014], [0.027, 0.034], [0.019, 0.066], [0.008, 0.096], [0, 0.118]].map(([x, y]) => new THREE.Vector2(x, y! - 0.196)), 10), 2])
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], part: number[] = [], index: number[] = []
  for (const [g, kind] of pieces) { const n = pos.length / 3; pos.push(...g.attributes.position!.array); nor.push(...g.attributes.normal!.array); uv.push(...g.attributes.uv!.array); for (let i = 0; i < g.attributes.position!.count; i++) part.push(kind); for (const i of g.index!.array) index.push(i + n) }
  const g = new THREE.BufferGeometry()
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)).setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)).setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)).setAttribute("part", new THREE.Float32BufferAttribute(part, 1)).setIndex(index)
  return g
}

export function createLanterns(scene: THREE.Scene, sharpness: number, max = 200) {
  const body = shape(), lit = new THREE.InstancedBufferAttribute(new Float32Array(max), 1)
  body.setAttribute("lit", lit)
  const map = (c: HTMLCanvasElement) => { const t = new THREE.CanvasTexture(c); t.anisotropy = sharpness; return t }
  const uniforms = { time: { value: 0 }, ink: { value: map(painting(2, 2)) }, digit: { value: map(digits()) }, held: { value: -1 }, moonDir: { value: new THREE.Vector3(-0.5, 0.75, 0.45).normalize() } }
  const mesh = new THREE.InstancedMesh(body, new THREE.ShaderMaterial({ uniforms, side: THREE.DoubleSide,
    vertexShader: `attribute float lit, part; uniform float time; varying float l, kind, id, y; varying vec2 u; varying vec3 nn, at;
      void main() { l = lit; kind = part; u = uv; y = position.y; id = float(gl_InstanceID); vec3 p = position;
        if (part > 1.5) { float f = p.y + .196; p.x += sin(time * 11. + id * 3. + f * 30.) * f * .09; p.z += cos(time * 9. + id + f * 26.) * f * .09; p.y = -.196 + f * (.9 + .16 * sin(time * 13. + id * 7.)) ; p = mix(vec3(0., -.2, 0.), p, smoothstep(.1, .8, lit)); }
        else if (part < .5) p.xz *= 1. + .012 * sin(p.y * 40. + id) + (1. - lit) * .05 * sin(atan(p.z, p.x) * 5. + id + p.y * 18.);
        vec4 w = instanceMatrix * vec4(p, 1.); at = w.xyz; nn = normalize(mat3(instanceMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float time; uniform sampler2D ink, digit; uniform vec3 moonDir; uniform float held; varying float l, kind, id, y; varying vec2 u; varying vec3 nn, at;
      float h2(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
      float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
      void main() {
        vec3 view = normalize(cameraPosition - at), n = normalize(nn); bool inside = !gl_FrontFacing; if (inside) n = -n;
        float flick = .92 + .08 * sin(time * 8. + id * 5.) * sin(time * 5.1 + id * 2.) , moon = .1 + .26 * max(0., dot(n, moonDir)); vec3 night = mix(vec3(.62, .7, 1.), vec3(1.25, 1.12, 1.05) * 1.35, step(abs(id - held), .5));
        if (kind > 1.5) { float f = clamp((y + .196) / .118, 0., 1.); gl_FragColor = vec4(mix(vec3(7., 5.2, 2.4), vec3(5., 1.7, .25), f) * flick, 1.); }
        else if (kind > .5) { gl_FragColor = vec4(vec3(.5, .3, .14) * (moon * night + l * vec3(1.6, .8, .3)), 1.); }
        else {
          float a = fract(u.x * 2. + .5), h = clamp((y + .21) / .448, 0., 1.); // the same drawing on both sides
          float fold = smoothstep(.012, .0, abs(fract(u.x * 8.) - .5) * .125) , paper = vn(vec2(u.x * 260., y * 190.)) * .5 + vn(vec2(u.x * 60., y * 300.)) * .5, crease = vn(vec2(u.x * 26. + id, y * 21.));
          vec2 d = vec2((a - .5) * 1.62 + .5, (y + .16) / .29); float drawn = d.x > 0. && d.x < 1. && d.y > 0. && d.y < 1. ? texture2D(ink, d).r : 0.;
          // its number, small, under the family
          float num = id + 1., places = num > 99.5 ? 3. : num > 9.5 ? 2. : 1.; vec2 q = vec2((a - .5) / .062 + places * .5, (y + .147) / .03);
          if (q.x > 0. && q.x < places && q.y > 0. && q.y < 1.) { float place = places - 1. - floor(q.x), v = floor(mod(num / pow(10., place) + .001, 10.)); drawn = max(drawn, texture2D(digit, vec2((v + .12 + fract(q.x) * .76) / 10., q.y)).r); }
          if (inside) drawn = 0.;
          float tone = h2(vec2(id, 3.)); vec3 dye = mix(mix(vec3(1., .5, .16), vec3(1., .36, .2), smoothstep(.45, .8, tone)), vec3(1., .66, .34), smoothstep(.8, .95, tone));
          float glow = .34 + 1.55 * exp(-pow((h - .16) * 2.3, 2.)) + .3 * smoothstep(.75, 1., h) * (1. - h); glow *= .84 + .32 * paper; glow *= .9 + .2 * crease; glow *= 1. - .3 * fold; glow *= .62 + .38 * pow(max(0., dot(n, view)), .55);
          vec3 on = mix(dye, vec3(1., .82, .5), clamp(glow * .52 - .25, 0., 1.)) * glow * flick * (inside ? 1.9 : 1.25);
          on *= 1. - drawn * .94;
          vec3 off = mix(vec3(.86, .7, .5), vec3(.2, .13, .09), smoothstep(.45, .9, vn(vec2(u.x * 9. + id, y * 14.)) * .7 + (1. - h) * .55)) * (.8 + .3 * paper) * (1. - .22 * fold); off *= 1. - drawn * .78; off *= (moon + .05) * night * 1.7;
          float ember = smoothstep(.09, 0., h + crease * .05) * (.4 + .6 * sin(time * 2. + id) * sin(time * 2. + id)); off += vec3(1.1, .22, .03) * ember * .5;
          gl_FragColor = vec4(mix(off, on, smoothstep(0., 1., l)), 1.);
        }
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` }), max)
  mesh.frustumCulled = false
  mesh.visible = false
  // where a lantern should have been: a spark that stays
  const gaps = new THREE.Points(new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(new Float32Array(max * 3), 3)), new THREE.PointsMaterial({ color: "#8f9fe0", size: 0.15, transparent: true, opacity: 0.9, depthWrite: false }))
  gaps.frustumCulled = false; gaps.visible = false
  const lamp = new THREE.PointLight("#ffab55", 0, 26, 1.7) // the light they throw on the town
  scene.add(mesh, gaps, lamp)

  const o = new THREE.Object3D(), from = new THREE.Vector3(), to = new THREE.Vector3(), here = Array.from({ length: max }, () => new THREE.Vector3())
  let lead = 0, crew = ""
  /** The way up: out of their hands, loose in the wind, and then each to its place in the house. */
  const flying = (i: number, day: number, t: number, p: THREE.Vector3) => {
    const first = i === lead, start = first ? 0.6 : 2 + seeded(i, 1) * 17, k = ramp(day, start, start + 26), s = ease(k), a = i * GOLDEN, r = Math.sqrt((i + 0.5) / max)
    const hx = HANDS[0] + (first ? 0 : (seeded(i, 5) - 0.42) * 6.4), hz = HANDS[2] + (first ? 0 : 0.3 + seeded(i, 6) * 2.4 - (i % 3 ? 0 : 6)), hy = first ? HANDS[1] : 0.35
    const sx = Math.cos(a) * r * 9.5 - 0.6, sy = 8.6 + Math.sin(a) * r * 2.9, sz = -1 + (seeded(i, 3) - 0.5) * 8
    const curl = Math.sin(k * 4.4 + i) * (1 - k) * k * 2.4, air = k < 0.02 ? 0 : 0.4 + s * 0.6
    p.set(hx + (sx - hx) * s ** 1.6 + curl, hy + (sy - hy) * (k * 0.55 + s * 0.45), hz + (sz - hz) * s ** 1.4)
    const g = ease(ramp(day, 38 + seeded(i, 2) * 12, 64 + seeded(i, 2) * 12)), slot = SLOTS[(i * 73) % 200]!
    p.lerp(to.set(SKY_HOUSE.x + slot[0], SKY_HOUSE.y + slot[1], SKY_HOUSE.z + (seeded(i, 8) - 0.5) * 0.7), g)
    const loose = air * (1 - g * 0.78)
    p.x += Math.sin(t * 0.35 + i * 1.3) * 0.2 * loose; p.y += Math.sin(t * 0.6 + i * 2.1) * 0.13 * loose; p.z += Math.cos(t * 0.3 + i) * 0.18 * loose
    return { k, g, out: day < start && !first }
  }
  return {
    here, lead: () => lead,
    show(on: boolean) { mesh.visible = gaps.visible = on; if (!on) lamp.intensity = 0 },
    family(adults: number, kids: number) { const key = `${adults},${kids}`; if (key !== crew) { crew = key; uniforms.ink.value.dispose(); uniforms.ink.value = map(painting(adults, kids)) } },
    begin(fates: Fate[]) { lead = Math.max(0, fates.findIndex((f) => !f)) },
    update(fates: Fate[], day: number, t: number, held: number | null, eye: THREE.Vector3, subject: number | null) {
      uniforms.time.value = t; uniforms.held.value = held ?? -1; gaps.visible = subject === null
      const landed: Partial<Record<Place, number>> = {}, dots = gaps.geometry.attributes.position as THREE.BufferAttribute
      let alight = 0
      mesh.count = Math.min(max, fates.length)
      for (let i = 0; i < mesh.count; i++) {
        const fate = fates[i] ?? null, start = fate ? fate.day + seeded(i, 4) * 6 : 1e4, k = ramp(day, start, start + 12)
        const sway = 0.1 * (i === held ? 0.4 : 1), yaw = Math.sin(t * 0.21 + i * 1.9) * (i === held || (i === lead && day < 26) ? 0.12 : 0.6)
        let size = 1, out = false
        dots.setXYZ(i, 0, -99, 0)
        if (fate) { // its place on the pavement in front of the door, clear of the people standing there
          let n = (landed[fate.at] ?? 0), x = 0, z = 0
          do { x = -2.3 + halton(n, 2) * 9.2; z = 0.42 + halton(n, 3) * 2.8; n++ } while (fate.at === "home" && x > -0.4 && x < 1.95 && z < 1.25)
          landed[fate.at] = n
          if (k > 0) {
            const was = flying(i, start, t, from), s = SPOT[fate.at], f = k * k * (1.6 - 0.6 * k), side = Math.sin(k * 8 + i) * (1 - k) * k * 1.6
            if (was.g > 0.9) dots.setXYZ(i, from.x, from.y, from.z)
            o.position.set(from.x + (s.x + x - from.x) * ease(k) + side, from.y + (0.235 - from.y) * f, from.z + (s.z + z - from.z) * ease(k))
            o.rotation.set((seeded(i, 5) - 0.5) * 1.5 * k + Math.sin(k * 14 + i) * 0.4 * (1 - k), yaw + (seeded(i, 7) - 0.5) * 1.6 * k, (seeded(i, 6) - 0.5) * 1.7 * k)
            size = 1 - 0.2 * k
          }
        }
        if (k <= 0) { const f = flying(i, day, t, o.position); out = f.out; size = (i === lead ? 1.3 - 0.3 * f.k : 1) * (1 - f.g * 0.2); o.rotation.set(Math.sin(t * 0.7 + i) * sway, yaw, Math.cos(t * 0.6 + i * 1.7) * sway) }
        const glow = Math.max(0, 1 - k * 3.2); alight += out ? 0 : glow
        here[i]!.copy(o.position)
        if (subject !== null && i !== subject) size *= Math.max(1e-4, k > 0 ? (o.position.distanceTo(eye) < here[subject]!.distanceTo(eye) + 0.24 ? 0 : 1) : ease(ramp(o.position.distanceTo(eye), 1.7, 3.1))) // nobody stands between the camera and the one we are looking at
        else if (i === held && k > 0) { o.position.y += 0.1 * k; o.rotation.set(-0.16, 0.12 + Math.sin(t * 0.3) * 0.1, 0.07); size = 1 }
        o.scale.setScalar(out ? 1e-4 : size); if (k > 0 && i !== held) o.scale.y *= 1 - 0.18 * k
        o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); lit.setX(i, glow)
      }
      mesh.instanceMatrix.needsUpdate = lit.needsUpdate = dots.needsUpdate = true
      const up = ease(ramp(day, 14, 34)), p = here[lead]!
      lamp.position.set(p.x + (0 - p.x) * up, p.y - 0.12 + (6.5 - p.y) * up, p.z + 0.12 + (3.5 - p.z) * up)
      lamp.intensity = (2.1 + 0.25 * Math.sin(t * 9)) * (1 - up) + up * 46 * (alight / max)
    },
    dispose() { body.dispose(); uniforms.ink.value.dispose(); uniforms.digit.value.dispose(); (mesh.material as THREE.Material).dispose(); mesh.dispose(); gaps.geometry.dispose(); (gaps.material as THREE.Material).dispose() },
  }
}
