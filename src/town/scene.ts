import * as THREE from "three"
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js"
import { SPOT, STREET, warmth, whereIs, type Place, type Stop } from "./map"

export type Look = {
  arrival: string
  adults: Stop[][]
  kids: number
  schoolFrom: number | null
  /** Doors that open, and doors that shut for good, with the day it happens. */
  open: Partial<Record<Place, number>>
  shut: Partial<Record<Place, number>>
  broke: number | null // the day the rent can't be paid
  car: number | null // the day the license arrives
}

const C = (hex: string) => new THREE.Color(hex)
const mix = (a: THREE.Color, b: THREE.Color, k: number) => a.clone().lerp(b, k)

/** Collects painted shapes and turns them into one mesh, so the whole town is a handful of draw calls. */
class Pile {
  parts: THREE.BufferGeometry[] = []
  add(g: THREE.BufferGeometry, color: string, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) {
    const geo = g.index ? g.toNonIndexed() : g
    geo.deleteAttribute("uv")
    geo.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1)))
    const c = C(color), n = geo.attributes.position!.count, data = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) data.set([c.r, c.g, c.b], i * 3)
    geo.setAttribute("color", new THREE.BufferAttribute(data, 3))
    this.parts.push(geo)
    return this
  }
  box(w: number, h: number, d: number, color: string, x: number, y: number, z: number, ry = 0) { return this.add(new THREE.BoxGeometry(w, h, d), color, x, y + h / 2, z, ry) }
  tube(r1: number, r2: number, h: number, color: string, x: number, y: number, z: number, n = 10) { return this.add(new THREE.CylinderGeometry(r1, r2, h, n), color, x, y + h / 2, z) }
  /** A gable roof whose ridge runs left to right. */
  roof(w: number, h: number, d: number, color: string, x: number, y: number, z: number) {
    const s = new THREE.Shape([new THREE.Vector2(-d / 2, 0), new THREE.Vector2(d / 2, 0), new THREE.Vector2(0, h)])
    const g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false })
    return this.add(g, color, x - w / 2, y, z, Math.PI / 2)
  }
  mesh(material: THREE.Material) {
    const m = new THREE.Mesh(mergeGeometries(this.parts), material)
    m.castShadow = m.receiveShadow = true
    return m
  }
}

const TRIM = "#fbf7ee", STONE = "#d9d5cb"

export function createScene(canvas: HTMLCanvasElement, still: boolean) {
  const gl = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "low-power" })
  gl.setPixelRatio(Math.min(devicePixelRatio, 2))
  gl.shadowMap.enabled = true
  gl.shadowMap.type = THREE.PCFSoftShadowMap
  gl.toneMapping = THREE.NeutralToneMapping
  gl.toneMappingExposure = 1.05
  const scene = new THREE.Scene()
  const sky = C("#cfe1f2")
  scene.background = sky
  const camera = new THREE.PerspectiveCamera(26, 2, 1, 140)

  const paint = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true })
  const sun = new THREE.DirectionalLight("#fff1d6", 2.6)
  sun.position.set(-9, 20, 15)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 15, bottom: -13, near: 1, far: 60 })
  sun.shadow.bias = -0.0006
  sun.shadow.normalBias = 0.03
  const air = new THREE.HemisphereLight("#dcecff", "#9fb0a0", 1.5)
  scene.add(sun, air)

  // ground
  const ground = new THREE.MeshLambertMaterial({ color: "#f4f8fb" })
  const slab = new THREE.Mesh(new THREE.BoxGeometry(27, 1.2, 17.5), [ground, ground, ground, ground, ground, ground])
  slab.position.set(0.3, -0.6, -0.6)
  slab.receiveShadow = true
  scene.add(slab)
  const fixed = new Pile()
  fixed.box(26.99, 0.7, 17.49, "#7d6a5a", 0.3, -1.45, -0.6)
  for (const z of [STREET.front + 1.05, STREET.back + 0.75]) {
    fixed.box(26.9, 0.05, 1.5, "#5b6472", 0.3, 0, z)
    for (let x = -12.4; x < 13; x += 1.7) fixed.box(0.7, 0.06, 0.07, "#f6d874", x, 0, z)
  }
  fixed.box(1.2, 0.05, 6.6, "#c9c4ba", -6.4, 0, 0.7)
  for (const z of [STREET.front - 0.05, STREET.back - 0.3]) fixed.box(26.9, 0.07, 0.75, "#cfcac0", 0.3, 0, z)

  // buildings: base sits behind its door
  const lit: THREE.BufferGeometry[] = [], litHome: THREE.BufferGeometry[] = []
  const snowy = new Pile()
  const pane = (into: THREE.BufferGeometry[], x: number, y: number, z: number, w = 0.42, h = 0.55) => {
    fixed.box(w + 0.14, h + 0.14, 0.06, TRIM, x, y - 0.07, z)
    into.push(new THREE.BoxGeometry(w, h, 0.08).translate(x, y + h / 2, z + 0.02))
  }
  const cap = (w: number, d: number, x: number, y: number, z: number) => snowy.box(w, 0.16, d, "#ffffff", x, y, z)

  { // home: a triple-decker, the house of half of Massachusetts
    const { x, z } = SPOT.home, b = z - 1.5
    fixed.box(2.9, 3.9, 2.4, "#2f8f9d", x, 0, b)
    for (let f = 0; f < 3; f++) {
      const y = f * 1.3
      if (f) fixed.box(1.5, 0.1, 0.75, TRIM, x + 0.62, y - 0.02, z + 0.05).box(1.5, 0.32, 0.05, TRIM, x + 0.62, y + 0.12, z + 0.4)
      for (const px of [-0.08, 1.32]) fixed.box(0.09, 1.3, 0.09, TRIM, x + px, y, z + 0.38)
      fixed.box(0.06, 0.1, 2.44, TRIM, x - 1.45, y, b)
      pane(litHome, x - 0.95, y + 0.42, z - 0.28); pane(litHome, x - 0.35, y + 0.42, z - 0.28)
      if (f) pane(litHome, x + 0.62, y + 0.3, z - 0.28, 0.6, 0.7)
      litHome.push(new THREE.BoxGeometry(0.08, 0.55, 0.42).translate(x - 1.46, y + 0.7, b + 0.4), new THREE.BoxGeometry(0.08, 0.55, 0.42).translate(x - 1.46, y + 0.7, b - 0.5))
    }
    fixed.box(3.2, 0.18, 2.75, TRIM, x, 3.9, b + 0.05).box(1.7, 0.12, 0.9, TRIM, x + 0.62, 3.86, z + 0.08)
    cap(3.1, 2.65, x, 4.08, b + 0.05)
  }
  { // school: brick, a clock and a flagpole
    const { x, z } = SPOT.school, b = z - 1.4
    fixed.box(5, 1.9, 2.3, "#b8553f", x, 0, b).box(1.6, 2.7, 2.6, "#c4644c", x, 0, b).box(5.1, 0.16, 2.4, TRIM, x, 1.9, b).roof(1.9, 0.75, 2.9, "#4a5568", x, 2.7, b)
    fixed.add(new THREE.CylinderGeometry(0.33, 0.33, 0.08, 20), TRIM, x, 2.2, b + 1.32, 0, Math.PI / 2).box(0.05, 0.22, 0.05, "#13294b", x, 2.2, b + 1.37)
    for (const dx of [-2, -1.3, 1.3, 2]) { pane(lit, x + dx, 1.05, z - 0.24); pane(lit, x + dx, 0.25, z - 0.24) }
    fixed.tube(0.04, 0.05, 3.1, "#e8e8e8", x + 3, 0, z + 0.2).box(0.8, 0.45, 0.03, "#ffb81c", x + 3.42, 2.55, z + 0.2)
    cap(1.6, 2.2, x - 1.7, 2.06, b); cap(1.6, 2.2, x + 1.7, 2.06, b)
  }
  { // clinic, with a heart
    const { x, z } = SPOT.health, b = z - 1.3
    fixed.box(3.4, 2.1, 2.1, "#f3efe6", x, 0, b).box(3.5, 0.3, 2.2, "#1f9e8a", x, 2.1, b).box(1.5, 0.12, 0.8, "#1f9e8a", x, 1.25, z + 0.1)
    const h = new THREE.Shape().moveTo(0, -0.34).bezierCurveTo(-0.6, 0.05, -0.36, 0.5, 0, 0.2).bezierCurveTo(0.36, 0.5, 0.6, 0.05, 0, -0.34)
    fixed.add(new THREE.ExtrudeGeometry(h, { depth: 0.1, bevelEnabled: false }), "#e2483d", x, 1.72, z - 0.24)
    for (const dx of [-1.2, 1.2]) pane(lit, x + dx, 0.75, z - 0.24, 0.55, 0.65)
    cap(3.3, 2, x, 2.4, b)
  }
  { // bank with columns
    const { x, z } = SPOT.bank, b = z - 1.4
    fixed.box(3, 2, 2, "#e9dfc8", x, 0, b - 0.1).box(3.4, 0.14, 2.9, STONE, x, 0, b + 0.25).roof(3.5, 0.8, 2.9, "#cbbf9f", x, 2.15, b + 0.2).box(3.4, 0.2, 2.8, TRIM, x, 1.98, b + 0.2)
    for (const dx of [-1.4, -0.75, 0.75, 1.4]) fixed.tube(0.12, 0.14, 1.85, TRIM, x + dx, 0.14, z + 0.12, 12)
    fixed.add(new THREE.CylinderGeometry(0.27, 0.27, 0.08, 20), "#ffb81c", x, 2.52, z + 0.3, 0, Math.PI / 2)
  }
  { // government office with a dome
    const { x, z } = SPOT.gov, b = z - 1.5
    fixed.box(4.4, 1.9, 2.3, "#cfd6df", x, 0, b).box(4.6, 0.18, 2.5, TRIM, x, 1.9, b).tube(0.85, 0.95, 0.6, TRIM, x, 2.08, b, 18)
    fixed.add(new THREE.SphereGeometry(0.85, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2), "#e0a526", x, 2.68, b).tube(0.04, 0.09, 0.45, "#e0a526", x, 3.5, b)
    for (const dx of [-1.75, -1.05, 1.05, 1.75]) { pane(lit, x + dx, 0.9, z - 0.34, 0.36, 0.6); fixed.box(0.5, 0.35, 0.06, "#b6bfca", x + dx, 0.2, z - 0.34) }
    cap(1.2, 2.3, x - 1.6, 2.08, b); cap(1.2, 2.3, x + 1.6, 2.08, b)
  }
  { // market with a striped awning
    const { x, z } = SPOT.market, b = z - 1.3
    fixed.box(3, 1.8, 2, "#f0c987", x, 0, b).box(3.1, 0.35, 2.1, "#3f7d4e", x, 1.8, b)
    for (let i = 0; i < 8; i++) fixed.add(new THREE.BoxGeometry(0.375, 0.05, 0.85), i % 2 ? TRIM : "#d9483b", x - 1.31 + i * 0.375, 1.32, z + 0.08, 0, 0.42)
    for (const [dx, c] of [[-1.15, "#e8742c"], [-0.75, "#c7302b"], [0.95, "#7fb043"], [1.3, "#f1c232"]] as const) {
      fixed.box(0.36, 0.3, 0.34, "#a4713f", x + dx, 0, z + 0.15)
      for (let k = 0; k < 4; k++) fixed.add(new THREE.IcosahedronGeometry(0.09), c, x + dx - 0.08 + (k % 2) * 0.16, 0.34, z + 0.07 + (k > 1 ? 0.15 : 0))
    }
    pane(lit, x - 0.95, 0.5, z - 0.29, 0.8, 0.65)
    cap(2.9, 1.9, x, 2.15, b)
  }
  { // legal aid, a narrow house
    const { x, z } = SPOT.legal, b = z - 1.2
    fixed.box(2, 2, 1.9, "#7f4a86", x, 0, b).roof(2.3, 1.1, 2.3, "#54305a", x, 2, b)
    pane(lit, x - 0.55, 1.2, z - 0.24); pane(lit, x + 0.55, 1.2, z - 0.24); pane(lit, x + 0.6, 0.35, z - 0.24)
    fixed.box(0.07, 1.1, 0.07, TRIM, x - 1.25, 0, z + 0.35).box(0.62, 0.4, 0.06, TRIM, x - 1.25, 0.9, z + 0.35)
    snowy.roof(2.2, 1.12, 2.2, "#ffffff", x, 2.12, b)
  }
  { // RMV and its practice cones
    const { x, z } = SPOT.rmv, b = z - 1.3
    fixed.box(3.4, 1.5, 2, "#dde3ea", x, 0, b).box(3.45, 0.42, 2.05, "#e8742c", x, 1.32, b).box(3.5, 0.1, 2.1, TRIM, x, 1.74, b)
    pane(lit, x - 1.05, 0.35, z - 0.29, 0.85, 0.7); pane(lit, x + 1.05, 0.35, z - 0.29, 0.85, 0.7)
    for (const dx of [-1.6, 1.5]) fixed.add(new THREE.ConeGeometry(0.13, 0.34, 8), "#ff6a1a", x + dx, 0.24, z + 0.55)
    cap(3.3, 2, x, 1.84, b)
  }
  { // workshop with a chimney
    const { x, z } = SPOT.work, b = z - 1.4
    fixed.box(3.2, 1.9, 2.2, "#c97b4a", x, 0, b)
    for (const dx of [-1.07, 0, 1.07]) fixed.add(new THREE.CylinderGeometry(0.62, 0.62, 2.25, 3, 1), "#5f6b7a", x + dx, 2.1, b, Math.PI / 6, 0, 0)
    fixed.tube(0.2, 0.26, 2, "#a4553a", x + 1.2, 1.8, b - 0.6)
    pane(lit, x - 1.05, 0.55, z - 0.29, 0.7, 0.75); pane(lit, x + 1.05, 0.55, z - 0.29, 0.7, 0.75)
  }

  // trees, lamps
  const trees: [number, number, number][] = [[-12.2, 4.6, 1], [-12.3, -2.4, 1.15], [-5.5, -6.6, 1.2], [0.1, -7.2, 1.05], [5.3, -7.2, 1.2], [11.8, -6.4, 1.15], [12.6, -2.3, 0.95], [-6.7, 1, 0.9], [-1.4, 0.4, 1.1], [2.9, 0.9, 1], [7.7, 0.6, 1.1], [12.7, 1, 1], [-11.6, 0, 1.1]]
  for (const [x, z, s] of trees) {
    fixed.tube(0.09 * s, 0.15 * s, 1.2 * s, "#7a5a43", x, 0, z, 6)
    for (const a of [0.5, 2.6, 4.6]) fixed.add(new THREE.CylinderGeometry(0.03, 0.06, 0.95 * s, 5), "#7a5a43", x + Math.cos(a) * 0.27 * s, 1.5 * s, z + Math.sin(a) * 0.27 * s, -a, 0, -0.62)
  }
  const lamps: THREE.BufferGeometry[] = []
  for (const x of [-11, -6, 3, 7.6, 12.4]) {
    fixed.tube(0.04, 0.06, 1.7, "#2b3a4f", x, 0, STREET.front + 0.12, 6)
    lamps.push(new THREE.SphereGeometry(0.13, 8, 6).translate(x, 1.78, STREET.front + 0.12))
  }
  // Leaves grow from each branch, so every crown is its own group.
  const crowns = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshLambertMaterial({ flatShading: true }), trees.length * 3)
  crowns.castShadow = true
  scene.add(crowns)

  scene.add(fixed.mesh(paint))
  const snowMat = new THREE.MeshLambertMaterial({ color: "#ffffff", transparent: true })
  const snowCaps = snowy.mesh(snowMat)
  snowCaps.castShadow = false
  scene.add(snowCaps)
  const glow = new THREE.MeshBasicMaterial({ color: "#ffd98a" }), glowHome = new THREE.MeshBasicMaterial({ color: "#ffd98a" }), glowLamp = new THREE.MeshBasicMaterial({ color: "#fff2c9" })
  const plain = (g: THREE.BufferGeometry[]) => mergeGeometries(g.map((k) => { k.deleteAttribute("uv"); return k }))
  scene.add(new THREE.Mesh(plain(lit), glow), new THREE.Mesh(plain(litHome), glowHome), new THREE.Mesh(plain(lamps), glowLamp))

  // doors
  const doors = {} as Record<Place, { hinge: THREE.Group; leaf: THREE.MeshLambertMaterial; light: THREE.MeshBasicMaterial }>
  for (const [name, s] of Object.entries(SPOT) as [Place, (typeof SPOT)[Place]][]) {
    const dx = name === "home" ? 0.62 : name === "legal" ? -0.05 : 0, z = s.z - (name === "home" ? 0.27 : name === "bank" ? 0.46 : name === "gov" ? 0.32 : name === "health" ? 0.22 : name === "school" ? 0.06 : 0.26)
    const light = new THREE.MeshBasicMaterial({ color: "#ffcf5a" }), skin = new THREE.MeshLambertMaterial({ color: "#13294b" })
    const hole = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.02, 0.05), light)
    hole.position.set(s.x + dx, 0.51, z)
    const hinge = new THREE.Group()
    hinge.position.set(s.x + dx - 0.31, 0, z + 0.05)
    const panel = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.02, 0.07), skin)
    panel.position.set(0.31, 0.51, 0)
    panel.castShadow = true
    hinge.add(panel)
    scene.add(hole, hinge)
    doors[name] = { hinge, leaf: skin, light }
  }

  // people
  const person = (coat: string, hat: string, size: number) => {
    const g = new THREE.Group(), p = new Pile()
    p.add(new THREE.CylinderGeometry(0.13, 0.24, 0.5, 10), coat, 0, 0.42, 0).add(new THREE.SphereGeometry(0.15, 12, 10), "#c98d63", 0, 0.79, 0)
      .add(new THREE.SphereGeometry(0.165, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), hat, 0, 0.82, 0).add(new THREE.SphereGeometry(0.05, 6, 6), TRIM, 0, 1, 0)
      .box(0.09, 0.2, 0.1, "#2b3a4f", -0.08, 0, 0).box(0.09, 0.2, 0.1, "#2b3a4f", 0.08, 0, 0)
    g.add(p.mesh(paint))
    g.scale.setScalar(size)
    scene.add(g)
    return g
  }
  const grown = [person("#d9483b", "#13294b", 1.25), person("#ffb81c", "#8a2f8f", 1.18)]
  const small = ["#3fa66b", "#e8742c", "#4d7fd6", "#c65fa0"].map((c, i) => person(c, ["#d9483b", "#1a56c4", "#ffb81c", "#13294b"][i]!, 0.82 - (i % 2) * 0.08))
  const car = new THREE.Group()
  const wheels = new Pile().box(1.25, 0.32, 0.62, "#e9eef4", 0, 0.16, 0).box(0.7, 0.28, 0.56, "#8fb4d6", -0.05, 0.48, 0)
  for (const [dx, dz] of [[-0.4, 0.3], [0.4, 0.3], [-0.4, -0.3], [0.4, -0.3]] as const) wheels.add(new THREE.CylinderGeometry(0.16, 0.16, 0.1, 10), "#22303f", dx, 0.17, dz, 0, Math.PI / 2)
  car.add(wheels.mesh(paint))
  scene.add(car)

  // snow in winter, petals in spring
  const N = 420, flakes = new Float32Array(N * 3)
  for (let i = 0; i < N; i++) flakes.set([(Math.random() - 0.5) * 32, Math.random() * 13, (Math.random() - 0.5) * 22], i * 3)
  const flakeGeo = new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(flakes, 3))
  const flakeMat = new THREE.PointsMaterial({ color: "#ffffff", size: 0.2, transparent: true, depthWrite: false })
  scene.add(new THREE.Points(flakeGeo, flakeMat))
  const smoke = Array.from({ length: 7 }, () => {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.28, 1), new THREE.MeshLambertMaterial({ color: "#ffffff", transparent: true, flatShading: true }))
    scene.add(m)
    return m
  })

  let look: Look | null = null
  let day = 0, goal = 0, focus: Place | null = null, gone = false, frame = 0
  const pointer = { x: 0, y: 0 }
  const eye = new THREE.Vector3(), aim = new THREE.Vector3(0, 0, 0), size = { w: 2, h: 1 }
  let zoom = 1, gloom = 0
  const winterGround = C("#f3f7fb"), springGround = C("#86bd63"), winterSky = C("#c5dcf0"), springSky = C("#a9dcf5"), dusk = C("#33406b")
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), color = new THREE.Color()

  const draw = (time: number, step: number) => {
    if (!look) return
    day += (goal - day) * (still ? 1 : Math.min(1, step * 7))
    if (Math.abs(goal - day) < 0.01) day = goal
    const t = time / 1000, warm = warmth(look.arrival, day)
    const dark = look.broke !== null && day >= look.broke - 0.3 ? 1 : 0
    gloom += (dark - gloom) * (still ? 1 : Math.min(1, step * 2.5))

    sky.copy(mix(mix(winterSky, springSky, warm), dusk, gloom))
    ground.color.copy(mix(winterGround, springGround, Math.min(1, warm * 1.6)))
    sun.intensity = 2.6 - gloom * 2.1
    air.intensity = 1.5 - gloom * 0.75
    glowHome.color.copy(mix(C("#ffd98a"), C("#1b2340"), gloom))
    glow.color.copy(mix(C("#9fc3dc"), C("#ffd98a"), 0.35 + gloom * 0.65))
    glowLamp.color.copy(mix(C("#e9eef2"), C("#ffe9a8"), gloom))
    snowMat.opacity = Math.max(0, 1 - warm * 2.4)
    snowCaps.visible = snowMat.opacity > 0.02
    trees.forEach(([x, z, s], i) => {
      for (let k = 0; k < 3; k++) {
        const a = k * 2.1 + i, grow = Math.max(0.001, Math.min(1, warm * 1.5 - k * 0.12)) * s
        const sway = still ? 0 : Math.sin(t * 1.3 + i + k) * 0.03
        m4.compose(eye.set(x + Math.cos(a) * 0.36 * s + sway, (1.75 + k * 0.32) * s, z + Math.sin(a) * 0.36 * s), q, new THREE.Vector3(1, 1, 1).multiplyScalar((0.72 - k * 0.1) * grow))
        crowns.setMatrixAt(i * 3 + k, m4)
        crowns.setColorAt(i * 3 + k, color.set(i % 4 === 1 ? "#f4a7c0" : k % 2 ? "#6fb24f" : "#549a45"))
      }
    })
    crowns.instanceMatrix.needsUpdate = true
    if (crowns.instanceColor) crowns.instanceColor.needsUpdate = true

    for (const [name, d] of Object.entries(doors) as [Place, (typeof doors)[Place]][]) {
      const shut = look.shut[name], open = look.open[name]
      const isShut = shut !== undefined && day >= shut
      const isOpen = !isShut && open !== undefined && day >= open - 0.4
      const want = isOpen ? -1.9 : isShut || open === undefined ? 0 : -0.35
      d.hinge.rotation.y += (want - d.hinge.rotation.y) * (still ? 1 : Math.min(1, step * (isShut ? 16 : 5)))
      d.leaf.color.set(isShut ? "#d3271a" : "#13294b")
    }

    grown.forEach((g, i) => {
      const plan = look!.adults[i]
      g.visible = !!plan
      if (!plan) return
      if (focus && i === 0) { // whoever has to decide is standing there
        const s = SPOT[focus]
        g.position.set(s.x + 0.75, 0.05, s.z + 0.75)
        g.rotation.y = still ? -0.4 : -0.4 + Math.sin(t * 0.9) * 0.25
        return
      }
      const p = whereIs(plan, day)
      g.position.set(p.x + (p.walking ? 0 : i * 0.75 - 0.95), p.walking && !still ? Math.abs(Math.sin(t * 13)) * 0.09 : 0.05, p.z + (p.walking ? (i ? 0.16 : -0.16) : 0.85))
      g.rotation.y = p.walking ? Math.atan2(p.dx, p.dz) : Math.sin(t * 0.5 + i * 2) * 0.4
    })
    const school = look.schoolFrom !== null && day >= look.schoolFrom
    small.forEach((g, i) => {
      g.visible = i < look!.kids
      const place = school && i > 0 || (school && look!.kids === 1) ? SPOT.school : SPOT.home
      const hop = still ? 0 : Math.max(0, Math.sin(t * 4 + i * 1.7)) * 0.16
      g.position.set(place.x - 1.75 + i * 0.55 + (place === SPOT.school ? 0.2 : 0), hop, place.z + 0.95 + (i % 2) * 0.35)
      g.rotation.y = Math.sin(t + i) * 0.7
    })
    const drives = look.car !== null && day >= look.car
    car.visible = drives
    if (drives) { const s = still ? 0.6 : (t * 0.07) % 1; car.position.set(-12.2 + s * 25, 0.05, STREET.front + 1.35); car.rotation.y = 0 }

    if (!still) for (let i = 0; i < N; i++) {
      const k = i * 3
      flakes[k + 1]! -= step * (warm > 0.5 ? 0.6 : 1.3 + (i % 5) * 0.2)
      flakes[k]! += Math.sin(t + i) * step * 0.35
      if (flakes[k + 1]! < 0) flakes[k + 1] = 13
    }
    flakeGeo.attributes.position!.needsUpdate = true
    flakeMat.color.set(warm > 0.5 ? "#ffb6cd" : "#ffffff")
    flakeMat.opacity = warm > 0.5 ? Math.max(0, (warm - 0.6) * 1.3) : Math.max(0, 0.95 - warm * 2)
    smoke.forEach((s, i) => {
      const k = ((still ? 0 : t * 0.16) + i / smoke.length) % 1
      s.position.set(SPOT.work.x + 1.2 + k * 1.3, 3.9 + k * 2.6, SPOT.work.z - 2)
      s.scale.setScalar(0.35 + k)
      ;(s.material as THREE.MeshLambertMaterial).opacity = (1 - k) * 0.7
    })

    // camera: the whole town, or close to what is happening
    const tall = size.w / size.h < 1.15
    const near = focus ? (tall ? 0.4 : 0.52) : 1
    zoom += (near - zoom) * (still ? 1 : Math.min(1, step * 2.4))
    const at = focus ? SPOT[focus] : null
    const goalAim = at ? new THREE.Vector3(at.x + (tall ? 0 : 2.6), tall ? -1.6 : 0.8, at.z - 0.5) : new THREE.Vector3(tall ? 0.4 : -2.6, tall ? 1.6 : 2.1, tall ? 0 : -0.6)
    aim.lerp(goalAim, still ? 1 : Math.min(1, step * 2.4))
    const ratio = size.w / size.h
    const fit = tall ? 33 / Math.max(0.45, ratio) : Math.max(43, 88 / ratio)
    const swing = still ? 0 : Math.sin(t * 0.12) * 0.035 + pointer.x * 0.06
    const a = (tall ? -0.86 : -0.4) + swing, lift = (tall ? 0.66 : 0.56) + (still ? 0 : pointer.y * 0.03)
    camera.position.set(aim.x + Math.sin(a) * Math.cos(lift) * fit * zoom, aim.y + Math.sin(lift) * fit * zoom, aim.z + Math.cos(a) * Math.cos(lift) * fit * zoom)
    camera.lookAt(aim)
    gl.render(scene, camera)
  }

  let onFrame: (project: (p: Place) => { x: number; y: number }, gloom: number, day: number) => void = () => {}
  const TOP: Record<Place, number> = { home: 4.7, school: 3.9, health: 2.9, bank: 3.3, gov: 4.1, market: 2.6, legal: 3.4, rmv: 2.3, work: 2.9 }
  const v = new THREE.Vector3()
  const project = (p: Place) => {
    v.set(SPOT[p].x, TOP[p], SPOT[p].z - 1).project(camera)
    return { x: ((v.x + 1) / 2) * size.w, y: ((1 - v.y) / 2) * size.h }
  }
  let last = 0, visible = true
  const tick = (time: number) => {
    if (gone) return
    frame = requestAnimationFrame(tick)
    if (!visible) return
    const step = Math.min(0.05, (time - last) / 1000 || 0.016)
    last = time
    draw(time, step)
    onFrame(project, gloom, day)
  }
  const resize = () => {
    const box = canvas.parentElement!.getBoundingClientRect()
    if (!box.width || !box.height) return
    size.w = box.width; size.h = box.height
    gl.setSize(box.width, box.height, false)
    camera.aspect = box.width / box.height
    camera.updateProjectionMatrix()
    if (still) { draw(0, 1); onFrame(project, gloom, day) }
  }
  const seeSize = new ResizeObserver(resize), seeView = new IntersectionObserver(([e]) => { visible = e!.isIntersecting })
  seeSize.observe(canvas.parentElement!)
  seeView.observe(canvas)
  const move = (e: PointerEvent) => { pointer.x = (e.clientX / innerWidth) * 2 - 1; pointer.y = (e.clientY / innerHeight) * 2 - 1 }
  if (!still) { addEventListener("pointermove", move, { passive: true }); frame = requestAnimationFrame(tick) }
  const again = () => { if (still) { draw(0, 1); onFrame(project, gloom, day) } }
  resize()

  return {
    setLook(l: Look) { look = l; again() },
    setDay(d: number) { goal = d; again() },
    setFocus(p: Place | null) { focus = p; again() },
    onFrame(f: typeof onFrame) { onFrame = f; again() },
    info: () => gl.info.render,
    dispose() {
      gone = true
      cancelAnimationFrame(frame)
      removeEventListener("pointermove", move)
      seeSize.disconnect(); seeView.disconnect()
      scene.traverse((o) => { const m = o as THREE.Mesh; m.geometry?.dispose(); ([] as THREE.Material[]).concat(m.material ?? []).forEach((k) => k.dispose()) })
      gl.dispose()
    },
  }
}
export type TownScene = ReturnType<typeof createScene>
