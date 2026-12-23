import * as THREE from "three"
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js"
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js"
import type { EventId } from "../engine/story"
import { CAST, createActor, type Actor, type Who } from "./actors"
import plants from "./assets/plants.json"
import doorsUrl from "./assets/doors.glb?url"
import townUrl from "./assets/town.glb?url"
import { SPOT, warmth, whereIs, type Place, type Stop } from "./map"
import { createPost } from "./post"
import { createRow, type Row } from "./row"
import { ENDING, ROW, STAGE, type Scene as Staged } from "./stage"

export type Look = {
  arrival: string
  adults: Stop[][]
  kids: number
  doors: Row | null // what stands in the street while nobody plays
  schoolFrom: number | null
  /** Doors that open, and doors that shut for good, with the day it happens. */
  open: Partial<Record<Place, number>>
  shut: Partial<Record<Place, number>>
  broke: number | null // the day the rent can't be paid
  car: number | null // the day the license arrives
}
/** What the story is showing: a surprise, what an answer turned into, the ending, or the row of doors. */
export type Act = { event: EventId; pick: 0 | 1 | null } | { end: 0 | 1 } | { row: Row } | null
export const FILES = [townUrl, doorsUrl]

const C = (hex: string) => new THREE.Color(hex)
const HOMEWARD = { x: -7.1, z: 5.3 }
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v))
const NOISE = `
  float h31(vec3 p) { p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float vnoise(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(h31(i), h31(i + vec3(1,0,0)), f.x), mix(h31(i + vec3(0,1,0)), h31(i + vec3(1,1,0)), f.x), f.y), mix(mix(h31(i + vec3(0,0,1)), h31(i + vec3(1,0,1)), f.x), mix(h31(i + vec3(0,1,1)), h31(i + vec3(1,1,1)), f.x), f.y), f.z); }`
let ticket: Promise<[Map<string, THREE.Object3D>]> | null = null

export async function loadTown(progress: (part: number) => void) {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  ticket ??= Promise.all([loader.loadAsync(townUrl, (e) => progress(clamp(e.loaded / (e.total || 3.3e6)))), loader.loadAsync(doorsUrl)]).then((g) => [new Map(g.flatMap((x) => [...x.scene.children]).map((o) => [o.name, o]))])
  ticket.catch(() => { ticket = null })
  return (await ticket)[0]
}

export function createScene(canvas: HTMLCanvasElement, still: boolean, parts: Map<string, THREE.Object3D>) {
  const touch = matchMedia("(pointer: coarse)").matches
  let forced: string | null = null
  try { forced = sessionStorage.getItem("llegue-tier") } catch { /* private window */ }
  /** 2 is everything, 1 drops the shallow focus, 0 is plain rendering for a slow phone. */
  let tier = forced ? +forced : touch ? 1 : 2
  const gl = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" })
  gl.shadowMap.enabled = true
  gl.shadowMap.autoUpdate = false
  gl.shadowMap.type = THREE.PCFShadowMap
  gl.toneMapping = THREE.NeutralToneMapping
  gl.toneMappingExposure = 1.0
  gl.info.autoReset = false
  if (!forced && tier === 2) { // a laptop chip starts lighter
    const g = gl.getContext(), x = g.getExtension("WEBGL_debug_renderer_info"), chip = x ? String(g.getParameter(x.UNMASKED_RENDERER_WEBGL)) : ""
    if (/intel|uhd|iris|swiftshader|llvmpipe|microsoft basic|radeon\(tm\) graphics|vega/i.test(chip) && !/arc/i.test(chip)) tier = 1
  }
  const post = createPost(gl)
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(26, 2, 1, 120)
  const shared = { time: { value: 0 }, warm: { value: 0 }, wet: { value: 0 }, wind: { value: 1 }, clear: { value: 0 } }

  // sky: a gradient dome that also lights everything
  const skyColors = { top: { value: C("#6fa6d8") }, low: { value: C("#dfeaf2") }, floor: { value: C("#c9d6e2") }, glow: { value: C("#ffe3b8") }, sunDir: { value: new THREE.Vector3() } }
  const dome = new THREE.Mesh(new THREE.SphereGeometry(90, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyColors, vertexShader: "varying vec3 d; void main() { d = normalize(position); gl_Position = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.); gl_Position.z = gl_Position.w * .99999; }", fragmentShader: `
    varying vec3 d; uniform vec3 top, low, floor, glow, sunDir;
    void main() { vec3 v = normalize(d); vec3 c = mix(low, top, pow(clamp(v.y * 1.15, 0., 1.), .62)); c = mix(c, floor, smoothstep(0., -.75, v.y)); float s = max(0., dot(v, sunDir)); c += glow * (pow(s, 6.) * .18 + pow(s, 60.) * .5); gl_FragColor = vec4(c, 1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }` }))
  dome.frustumCulled = false
  dome.renderOrder = -1
  scene.add(dome)
  const pmrem = new THREE.PMREMGenerator(gl), envScene = new THREE.Scene()
  const envDome = new THREE.Mesh(new THREE.SphereGeometry(10, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { ...skyColors }, vertexShader: "varying vec3 d; void main() { d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }", fragmentShader: "varying vec3 d; uniform vec3 top, low, floor; void main() { vec3 v = normalize(d); gl_FragColor = vec4(mix(mix(low, top, clamp(v.y * 1.3, 0., 1.)) * 1.15, floor * .55, smoothstep(.05, -.35, v.y)), 1.); }" }))
  envScene.add(envDome)
  let env: THREE.WebGLRenderTarget | null = null
  const relight = () => { const next = pmrem.fromScene(envScene, 0.02); scene.environment = next.texture; env?.dispose(); env = next }

  const sun = new THREE.DirectionalLight("#ffe2b4", 4)
  const toSun = new THREE.Vector3(-0.52, 0.74, 0.55).normalize()
  sun.castShadow = true
  sun.shadow.bias = -0.0009
  sun.shadow.normalBias = 0.032
  sun.shadow.radius = 2.4
  scene.add(sun, sun.target)

  /** Vertex colours carry the paint, their alpha carries the light baked in Blender. */
  type Extra = { hides?: string; vertex?: string; vertexHead?: string; color?: string; head?: string }
  const paint = (o: THREE.MeshStandardMaterialParameters, x: Extra = {}) => {
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0, ...o })
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, shared)
      s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>\nvarying vec3 vAt; uniform float time, warm, wet, wind;\n${x.vertexHead ?? ""}`)
        .replace("#include <begin_vertex>", `#include <begin_vertex>\n${x.vertex ?? ""}`)
        .replace("#include <project_vertex>", "#include <project_vertex>\nvec4 wp = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\nwp = instanceMatrix * wp;\n#endif\nvAt = (modelMatrix * wp).xyz;")
      s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vAt; uniform float time, warm, wet, wind, clear;\n${NOISE}\n${x.head ?? ""}`)
        .replace("#include <color_fragment>", `#include <color_fragment>\n${x.hides ? `if (clear > .01 && vAt.z > 6.42 && vAt.y > ${x.hides} && vAt.x > -10.6 && fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) < clear) discard;\n` : ""}float baked = 1.;\n#ifdef USE_COLOR_ALPHA\nbaked = vColor.a; diffuseColor.a = opacity;\n#endif\n${x.color ?? ""}`)
        .replace("#include <aomap_fragment>", "reflectedLight.indirectDiffuse *= baked * (.45 + .55 * baked); reflectedLight.indirectSpecular *= baked; reflectedLight.directDiffuse *= mix(1., baked, .22);")
    }
    m.customProgramCacheKey = () => JSON.stringify(x)
    return m
  }
  const wear = "diffuseColor.rgb *= .93 + .14 * vnoise(vAt * vec3(3.1, 1.3, 3.1)) - .05 * step(.82, vnoise(vAt * 23.));" // no wall is one flat colour
  const melt = { head: "", color: `
      float n = vnoise(vAt * 2.1) * .62 + vnoise(vAt * 7.) * .28 + vnoise(vAt * 19.) * .1; float left = n - warm * 1.25 + .12;
      if (left < 0.) discard;
      diffuseColor.rgb = mix(vec3(.62, .72, .82), vec3(.93, .96, 1.), smoothstep(0., .1, left)) * (.96 + .05 * vnoise(vAt * 40.));
      baked = mix(1., baked, .8);` }
  const glowOf = (k: number) => { const m = new THREE.MeshBasicMaterial({ vertexColors: true }); m.color.setScalar(k); return m }
  /** A window: by day it holds a bit of sky and a dim room, by night the lights are on. `on` is 0 to 1, below 0 the room is dark. */
  const windowOf = () => new THREE.ShaderMaterial({ uniforms: { on: { value: 0 }, sky: skyColors.low, high: skyColors.top }, vertexShader: "attribute vec4 color; varying vec3 c, at; void main() { c = color.rgb; vec4 w = modelMatrix * vec4(position, 1.); at = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }", fragmentShader: `
    varying vec3 c, at; uniform float on; uniform vec3 sky, high;
    void main() { float s = (at.x + at.z) * 1.7 + at.y * 1.25, band = smoothstep(.45, .5, sin(s * 2.1)) * .5 + smoothstep(.7, .74, sin(s * 2.1 + 1.1)) * .35; vec3 room = c * vec3(.2, .15, .1); vec3 day = room + mix(high * .16, sky * .3, fract(at.y * .7)) + sky * band * .13; float o = max(on, 0.); gl_FragColor = vec4(mix(day * (1. + min(on, 0.) * .8), c * vec3(2.7, 2.1, 1.35) * (.75 + .35 * fract(at.y * .7)), o), 1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }` })
  const glow = windowOf(), glowHome = windowOf(), lamp = glowOf(1), lampSoft = glowOf(0.9)
  const materials: Record<string, THREE.Material> = {
    matte: paint({}, { color: wear, hides: ".12" }), satin: paint({ roughness: 0.36, metalness: 0.55 }, { hides: ".12" }), green: paint({ roughness: 0.6 }, { hides: ".12" }),
    asphalt: paint({ roughness: 0.78 }, { color: "float g = vnoise(vAt * 46.) * .5 + vnoise(vAt * 9.) * .5; diffuseColor.rgb *= .78 + .44 * g; float puddle = smoothstep(.5, .62, vnoise(vAt * vec3(.8, 1., 1.6) + 4.)) * wet; diffuseColor.rgb *= 1. - .5 * puddle;" }),
    grass: paint({ roughness: 1 }, { color: "float g = vnoise(vAt * 5.) * .6 + vnoise(vAt * 26.) * .4; diffuseColor.rgb = mix(mix(vec3(.17, .125, .075), vec3(.27, .24, .13), g), diffuseColor.rgb * (.7 + .6 * g), smoothstep(.12, .75, warm + (g - .5) * .35));" }),
    paint: paint({ roughness: 0.22, metalness: 0.12 }), rubber: paint({ roughness: 0.7 }), window: paint({ roughness: 0.06, metalness: 0.4 }),
    snow: paint({ roughness: 0.68 }, { ...melt, hides: ".3" }), snowprop: paint({ roughness: 0.8 }, { ...melt, hides: ".12", color: "if (warm > .5) discard;\n" + "diffuseColor.rgb *= 1.02;" }),
    glass: new THREE.MeshStandardMaterial({ color: "#9fc4dd", roughness: 0.04, metalness: 0.75, transparent: true, opacity: 0.38, depthWrite: false }),
    glow, glowhome: glowHome, lamp, lampsoft: lampSoft, skin: paint({ roughness: 0.72 }), prop: paint({ roughness: 0.42 }),
  }
  // asphalt shines where it is wet
  const wetRoad = materials.asphalt!.onBeforeCompile
  materials.asphalt!.onBeforeCompile = (s, r) => { wetRoad.call(materials.asphalt, s, r); s.fragmentShader = s.fragmentShader.replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .07, puddle);") }

  const world = new THREE.Group()
  scene.add(world)
  const noShadow = new Set(["glass", "glow", "glowhome", "lamp", "lampsoft", "asphalt", "grass", "window"])
  for (const [name, o] of parts) if (name.startsWith("town_")) {
    const kind = name.slice(5)
    o.traverse((c) => { const m = c as THREE.Mesh; if (m.isMesh) { m.material = materials[kind]!; m.castShadow = !noShadow.has(kind); m.receiveShadow = !kind.startsWith("glow"); m.matrixAutoUpdate = false; m.updateMatrix() } })
    world.add(o)
  }

  // doors
  const doors = {} as Record<Place, { hinge: THREE.Object3D; leaf: THREE.MeshStandardMaterial }>
  for (const place of Object.keys(SPOT) as Place[]) {
    const hinge = parts.get("door_" + place)!, leaf = paint({ roughness: 0.5 })
    hinge.traverse((c) => { const m = c as THREE.Mesh; if (m.isMesh) { m.material = leaf; m.receiveShadow = true } })
    world.add(hinge)
    doors[place] = { hinge, leaf }
  }

  // grass and leaves
  const pick = tier < 2 ? 2 : 1
  const blade = new THREE.BufferGeometry()
  { const v: number[] = [], n: number[] = []; for (let i = 0; i < 7; i++) { const a = i * 2.4, r = 0.012 + (i % 3) * 0.02, x = Math.cos(a) * r, z = Math.sin(a) * r, h = 0.07 + (i % 4) * 0.022, lx = Math.cos(a) * 0.03, lz = Math.sin(a) * 0.03; v.push(x - Math.sin(a) * 0.008, 0, z + Math.cos(a) * 0.008, x + Math.sin(a) * 0.008, 0, z - Math.cos(a) * 0.008, x + lx, h, z + lz); for (let k = 0; k < 3; k++) n.push(lx * 6, 1, lz * 6) } blade.setAttribute("position", new THREE.Float32BufferAttribute(v, 3)).setAttribute("normal", new THREE.Float32BufferAttribute(n, 3)) }
  const tufts = (plants.tufts as number[][]).filter((_, i) => i % pick === 0)
  const sway = "vec4 at0 = instanceMatrix * vec4(0., 0., 0., 1.); float gust = sin(time * 1.7 + at0.x * .8 + at0.z * .5) + .5 * sin(time * 3.9 + at0.x * 2.1);"
  const lawn = new THREE.InstancedMesh(blade, paint({ vertexColors: false, side: THREE.DoubleSide, roughness: 0.9 }, { vertex: `${sway} transformed *= smoothstep(.18, .8, warm + fract(at0.x * 7.3) * .2); transformed.x += gust * .012 * wind * position.y * 12.;` }), tufts.length)
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), s4 = new THREE.Vector3(), p4 = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), col = new THREE.Color()
  tufts.forEach(([x, z], i) => { const r = (i * 0.618) % 1; lawn.setMatrixAt(i, m4.compose(p4.set(x!, -0.012, z!), q4.setFromAxisAngle(Y, r * 6.28), s4.setScalar(0.85 + r * 0.9))); lawn.setColorAt(i, col.setHSL(0.25 + ((i * 0.37) % 1) * 0.05, 0.5, 0.22 + r * 0.1)) })
  lawn.receiveShadow = true
  lawn.frustumCulled = false
  // A clump is a handful of real leaves whose normals point away from its middle, so the crown shades like one round thing.
  const clump = new THREE.BufferGeometry()
  { const v: number[] = [], n: number[] = [], a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3(), u = new THREE.Vector3(); const N = 26
    for (let i = 0; i < N; i++) {
      const y = 1 - (2 * (i + 0.5)) / N, r = Math.sqrt(1 - y * y), t = i * 2.39996
      d.set(Math.cos(t) * r, y, Math.sin(t) * r); u.set(Math.sin(i * 5.1), Math.cos(i * 3.7), Math.sin(i * 1.9)).normalize(); a.crossVectors(d, u).normalize().multiplyScalar(0.042); b.crossVectors(d, a).normalize().addScaledVector(d, 0.45).normalize().multiplyScalar(0.074)
      const o = d.clone().multiplyScalar(0.115 + (i % 3) * 0.02), c = [o.clone().sub(b), o.clone().add(a), o.clone().add(b), o.clone().sub(a)]
      for (const k of [0, 1, 2, 0, 2, 3]) { v.push(...c[k]!.toArray()); n.push(d.x, d.y * 0.8 + 0.25, d.z) }
    }
    clump.setAttribute("position", new THREE.Float32BufferAttribute(v, 3)).setAttribute("normal", new THREE.Float32BufferAttribute(n, 3)) }
  const buds = (plants.leaves as number[][]).filter((_, i) => i % pick === 0)
  const grown = `${sway} float when = fract(at0.x * 3.7 + at0.y * 5.3); transformed *= smoothstep(.22 + when * .3, .6 + when * .35, warm) * 1.12; transformed += vec3(gust * .014, sin(time * 2.3 + at0.z * 3.) * .006, gust * .008) * wind + normal * sin(time * 5. + position.x * 40. + at0.x * 9.) * .004 * wind;`
  const crown = new THREE.InstancedMesh(clump, paint({ vertexColors: false, side: THREE.DoubleSide, roughness: 0.75 }, { vertex: grown + " transformed *= smoothstep(2.6, 4.6, distance((modelMatrix * at0).xyz, cameraPosition));", color: "diffuseColor.rgb *= .82 + .3 * vnoise(vAt * 9.);", hides: ".12" }), buds.length)
  crown.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide })
  crown.customDepthMaterial.onBeforeCompile = (s) => { Object.assign(s.uniforms, shared); s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nuniform float time, warm, wind;").replace("#include <begin_vertex>", `vec3 transformed = vec3(position); vec3 normal = vec3(0.);\n${grown}`) }
  buds.forEach(([x, y, z, s, kind], i) => { const r = (i * 0.618) % 1; crown.setMatrixAt(i, m4.compose(p4.set(x!, y!, z!), q4.setFromEuler(new THREE.Euler(r * 6, r * 17, r * 9)), s4.setScalar(s! * (1.02 + r * 0.45) * (pick === 2 ? 1.3 : 1)))); if (kind) col.setHSL(0.94 + r * 0.03, 0.72, 0.72 + r * 0.12); else col.setHSL(0.225 + r * 0.06, 0.58, 0.3 + r * 0.13); crown.setColorAt(i, col) })
  crown.castShadow = crown.receiveShadow = true
  crown.frustumCulled = false
  world.add(lawn, crown)

  // people
  const actors = {} as Record<Who, Actor>
  CAST.forEach((who, i) => { const root = parts.get("who_" + who)!; root.traverse((c) => { const m = c as THREE.Mesh; if (m.isMesh) m.material = materials.skin! }); root.visible = false; world.add(root); actors[who] = createActor(who, root, i + 1) })
  const KIDS: Who[] = ["girl", "boy", "boy2", "girl2"], ADULTS: Who[] = ["dad", "mom"]
  const held = Object.fromEntries((["paper", "phone", "case"] as const).map((n) => { const o = parts.get("prop_" + n)!; dress(o); o.visible = false; return [n, o] })) as Record<"paper" | "phone" | "case", THREE.Object3D>
  function dress(o: THREE.Object3D, m: THREE.Material = materials.prop!) { o.traverse((c) => { const k = c as THREE.Mesh; if (k.isMesh) { k.material = m; k.castShadow = k.receiveShadow = true } }) }
  const bags = parts.get("prop_bags")!
  dress(bags); bags.visible = false; bags.scale.setScalar(0.95); world.add(bags)

  // traffic
  const cars = ([["#d8dde3", 0, 1], ["#c8452f", 0, 1], ["#2f7f8c", 1, -1], ["#e0a932", 1, -1]] as const).map(([tint, road, way], i) => { const o = i ? parts.get("prop_car")!.clone() : parts.get("prop_car")!, m = paint({ roughness: 0.25, metalness: 0.1, color: tint }); dress(o, m); world.add(o); return { o, road, way, x: way > 0 ? -12 + i * 9 : 11 - i * 7, speed: 1.9 + i * 0.23, now: 1.5, size: 1 } })
  // pigeons
  const flock = 7, shapeOf = (n: string) => { let g: THREE.BufferGeometry | null = null; const o = parts.get(n)!; o.updateMatrixWorld(true); o.traverse((c) => { const m = c as THREE.Mesh; if (m.isMesh) { g = new THREE.BufferGeometry(); const from = m.geometry; for (const k of ["position", "normal", "color"]) { const a = from.attributes[k]!, out = new Float32Array(a.count * a.itemSize); for (let i = 0; i < a.count; i++) for (let j = 0; j < a.itemSize; j++) out[i * a.itemSize + j] = a.getComponent(i, j); g.setAttribute(k, new THREE.BufferAttribute(out, a.itemSize)) } g.setIndex(from.index); g.applyMatrix4(m.matrixWorld) } }); return g! }
  const bodies = new THREE.InstancedMesh(shapeOf("prop_pigeon"), materials.prop!, flock), wings = new THREE.InstancedMesh(shapeOf("prop_wing"), materials.prop!, flock * 2)
  for (const b of [bodies, wings]) { b.castShadow = true; b.frustumCulled = false; world.add(b) }
  const birds = Array.from({ length: flock }, (_, i) => ({ home: [-3.5 + (i % 4) * 0.31 + (i > 3 ? 5 : 0), 6.72 + (i % 2) * 0.24] as const, fly: 0, seed: i * 1.7 })), bird = new THREE.Object3D(), wing = new THREE.Object3D()
  bird.scale.setScalar(0.85); wing.position.y = 0.012; bird.add(wing)

  // snow, petals, smoke: soft round sprites
  const dot = (() => { const n = 32, d = new Uint8Array(n * n * 4); for (let i = 0; i < n * n; i++) { const r = Math.hypot((i % n) - 15.5, Math.floor(i / n) - 15.5) / 15.5; d.set([255, 255, 255, 255 * clamp(1 - r) ** 1.4], i * 4) } const t = new THREE.DataTexture(d, n, n); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t })()
  const N = touch ? 500 : 1100, fall = new THREE.BufferGeometry(), seeds = new Float32Array(N * 3)
  for (let i = 0; i < N * 3; i++) seeds[i] = Math.random()
  fall.setAttribute("position", new THREE.BufferAttribute(seeds, 3))
  const fallUniforms = { map: { value: dot }, time: shared.time, amount: { value: 1 }, petals: { value: 0 }, scale: { value: 500 } }
  const falling = new THREE.Points(fall, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: fallUniforms, vertexShader: `uniform float time, amount, petals, scale; varying float a; varying float tint;
    void main() { float s = position.x * 17.3 + position.z * 9.1; float v = mix(.9, .35, petals) * (.7 + .6 * fract(s)); vec3 p = vec3(position.x * 25. - 12.6 + sin(time * .7 + s) * .5 + sin(time * .23) * .8, mod(position.y * 8.5 - time * v, 8.5), position.z * 18. - 8.6 + cos(time * .6 + s * 1.3) * .4);
      a = smoothstep(0., .5, p.y) * smoothstep(8.5, 6.5, p.y) * step(fract(s * 3.1), amount); tint = fract(s * 5.); vec4 mv = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mv; gl_PointSize = scale * mix(.035, .06, fract(s * 7.)) * mix(1., .9, petals) / -mv.z; }`,
    fragmentShader: `uniform sampler2D map; uniform float petals; varying float a; varying float tint; void main() { vec4 t = texture2D(map, gl_PointCoord); gl_FragColor = vec4(mix(vec3(1.1), mix(vec3(1., .55, .68), vec3(1., .78, .84), tint), petals), t.a * a * .95);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }` }))
  falling.frustumCulled = false
  scene.add(falling)
  const smokeMat = new THREE.SpriteMaterial({ map: dot, transparent: true, depthWrite: false, opacity: 0.4 })
  const chimneys = [[9.15, 3.35, 1.0, 1], [-10.2, 5.0, 1.2, 0.6], [-1.2, 3.6, 1.4, 0.45]] as const
  const smoke = chimneys.flatMap((c, k) => Array.from({ length: 6 }, (_, i) => { const s = new THREE.Sprite(smokeMat.clone()); scene.add(s); return { s, c, f: i / 6 + k * 0.03 } }))

  const row = createRow(scene, parts, materials, dot)

  // state
  let look: Look | null = null, day = 0, goal = 0, act: Act = null, living = false, entering = false, staged: Staged | null = null, stagedAt = 0, gone = false, frame = 0, clock = 0
  let round = 0, gloom = 0, lit = -1, warm = 0, size = { w: 2, h: 1 }, density = 1, slow = 0, frames = 0, wide = true, calls = 0, triangles = 0
  const pointer = { x: 0, y: 0 }, eye = new THREE.Vector3(0, 14, 34), aim = new THREE.Vector3(), eyeTo = new THREE.Vector3(), aimTo = new THREE.Vector3(), offset = { x: 0, y: 0 }
  let turn = 0, fov = 26, first = true, walkersAt = 0
  const TALL = () => size.w / size.h < 1.05

  const mixInto = (to: THREE.Color, winter: string, spring: string, night: string) => to.set(winter).lerp(col.set(spring), warm).lerp(col.set(night), gloom)
  const light = () => { // colours of the season and of the hour
    mixInto(skyColors.top.value, "#3f86d0", "#2f93e0", "#22386f"); mixInto(skyColors.low.value, "#cfe3f5", "#c4e8f7", "#e0977c"); mixInto(skyColors.floor.value, "#9fc3e6", "#8fcbe8", "#46548c"); mixInto(skyColors.glow.value, "#ffe0b0", "#fff0c8", "#ff8a50")
    mixInto(sun.color, "#ffe3bd", "#ffedcf", "#ffb48c")
    sun.intensity = 4.3 - gloom * 2.5
    scene.environmentIntensity = 0.95 + gloom * 0.75
    toSun.set(-0.52 - gloom * 0.25 + round * 1.12, 0.74 - warm * -0.1 - gloom * 0.42, 0.55 + round * 0.2).normalize() // the sun comes round to light the doors
    skyColors.sunDir.value.copy(toSun)
    glow.uniforms.on!.value = gloom; lamp.color.setScalar(0.9 + gloom * 4.2); lampSoft.color.setScalar(0.8 + gloom * 1.6)
    const dark = staged?.dusk || (look?.broke != null && day >= look.broke - 0.3)
    glowHome.uniforms.on!.value = dark ? -gloom : gloom
    const key = Math.round(warm * 6) * 10 + Math.round(gloom * 6) + Math.round(round * 3) * 100
    if (key !== lit) { lit = key; relight() }
  }
  const shadowFor = (x: number, z: number, r: number) => {
    const s = sun.shadow.camera
    if (Math.abs(s.right - r) > 0.01) { s.left = -r; s.right = r; s.top = r * 0.86; s.bottom = -r * 0.86; s.near = 1; s.far = 60; s.updateProjectionMatrix() }
    sun.target.position.set(x, 0, z); sun.position.set(x, 0, z).addScaledVector(toSun, 28); sun.target.updateMatrixWorld()
  }
  const stageOf = (a: Act): Staged | null => (!a ? null : "row" in a ? ROW[!row.over ? 0 : a.row.links.at(-1)!.falls ? 2 : 1] : "end" in a ? ENDING[a.end] : a.pick === null ? STAGE[a.event].ask : STAGE[a.event].after[a.pick])
  const lineUp = () => row.set(act && "row" in act ? act.row : !act && !living && look?.doors ? look.doors : null)
  const restage = () => {
    const next = stageOf(act)
    if (next === staged) return
    entering = next?.place !== staged?.place // a new place: everyone comes in from their own side, nobody walks through anybody
    staged = next; stagedAt = clock
  }
  const mine = (who: Who) => { const a = ADULTS.indexOf(who), k = KIDS.indexOf(who); return a >= 0 ? a < (look?.adults.length ?? 0) : k >= 0 ? k < (look?.kids ?? 0) : true }
  const attach = (a: Actor, what: "paper" | "phone" | "case", both: boolean) => {
    const o = held[what]; o.visible = true; a.hands[both ? "R" : what === "case" ? "L" : "R"].add(o)
    if (what === "case") { o.position.set(0.005, -0.045, 0.01); o.rotation.set(0, Math.PI / 2, 0) } else if (what === "phone") { o.position.set(0.02, -0.02, 0.02); o.rotation.set(0.2, 1.2, 0) } else { o.position.set(0.12, -0.075, 0.03); o.rotation.set(-1.05, 0.05, 0) }
  }

  const people = (step: number) => {
    const L = look!
    for (const o of Object.values(held)) o.visible = false
    const busy = new Set<Who>()
    if (staged) {
      const s = SPOT[staged.place]
      for (const m of staged.marks) {
        if (!mine(m.who)) continue
        busy.add(m.who)
        const a = actors[m.who], x = s.x + m.at[0], z = s.z + m.at[1] - 0.2, floor = 0.075
        if (!a.root.visible || entering || still) { const f = still ? m.at : m.from ?? [m.at[0] - 0.5, m.at[1] + 0.12]; a.place(s.x + f[0], floor, s.z + f[1] - 0.2, m.face); a.root.visible = true }
        a.root.position.y = floor
        const left = a.walkTo(x, z, m.face, m.speed ?? 0.95, step)
        a.play(left > 0.3 && m.do !== "carry" && !m.hold ? "idle" : m.do)
        const near = staged.marks.find((o) => o !== m && mine(o.who) && (o.do === "talk" || o.do === "offer" || o.do === "point" || o.do === "shake"))
        a.lookTo(near && (m.do === "listen" || m.do === "worry" || m.do === "shake") ? Math.atan2(near.at[0] - m.at[0], near.at[1] - m.at[1]) : null)
        if (m.hold) attach(a, m.hold, m.do === "read" || m.do === "count")
      }
      entering = false
    } else {
      ADULTS.forEach((who, i) => {
        const plan = L.adults[i], a = actors[who]
        if (!plan) return
        busy.add(who)
        const p = whereIs(plan, day), side = p.walking ? (i ? 0.17 : -0.17) : 0, x = p.x + (p.walking ? 0 : i * 0.62 - 0.72), z = p.z + (p.walking ? side : 0.75)
        const dx = x - a.root.position.x, dz = z - a.root.position.z, d = Math.hypot(dx, dz)
        a.lookTo(null)
        if (!a.root.visible || still || d > 6) { a.place(x, 0.075, z, 0.3 - i * 0.5); a.root.visible = true; a.play("idle"); return }
        a.root.position.y = 0.075
        const k = Math.min(1, step * 9), go = d * k
        a.root.position.x += dx * k; a.root.position.z += dz * k
        a.stepped(go, step, d > 0.06)
        a.turn(d > 0.08 ? Math.atan2(dx, dz) : 0.3 - i * 0.5, step)
        a.play(p.walking ? "idle" : i ? "idle" : "phone" as never)
        if (!p.walking && !i) a.play("idle")
      })
      const school = L.schoolFrom !== null && day >= L.schoolFrom
      KIDS.slice(0, L.kids).forEach((who, i) => {
        busy.add(who)
        const s = school && (i > 0 || L.kids === 1) ? SPOT.school : SPOT.home, a = actors[who], x = s.x + 1.05 + i * 0.42, z = s.z + 0.8 + (i % 2) * 0.18
        if (!a.root.visible || still || Math.hypot(a.root.position.x - x, a.root.position.z - z) > 3) { a.place(x, 0.075, z, 0.2); a.root.visible = true }
        a.walkTo(x, z, 0.4 - i * 0.6, 1.2, step); a.play("play"); a.lookTo(null)
      })
      // neighbours with their own errands
      const walkers: [Who, number, number, number][] = [["mail", 0.62, 3.78, 0], ["landlord", 0.5, 6.74, 9], ["clerk", 0.58, -4.62, 15]]
      walkersAt += step
      for (const [who, v, z, shift] of walkers) {
        busy.add(who)
        const a = actors[who], span = 21, u = (walkersAt * v + shift) % (span * 2), x = (u < span ? u : span * 2 - u) - 10.8, way = u < span ? 1 : -1
        if (!a.root.visible || Math.hypot(a.root.position.x - x, a.root.position.z - z) > 1) a.place(x, 0.075, z, way * Math.PI / 2)
        a.root.visible = true; a.root.position.set(x, 0.075, z); a.stepped(v * step, step, true); a.turn(way * Math.PI / 2, step); a.play("idle"); a.lookTo(null)
      }
      const b = actors.baker
      busy.add("baker")
      if (!b.root.visible) { b.place(SPOT.work.x + 0.62, 0.075, SPOT.work.z + 0.42, -0.2); b.root.visible = true }
      b.play("wave"); b.stepped(0, step, false); b.turn(-0.2, step); b.lookTo(null)
    }
    for (const who of CAST) { const a = actors[who]; if (!busy.has(who)) a.root.visible = false; else a.update(step, still || first) }
    bags.visible = !!staged?.bags
    if (staged?.bags) bags.position.set(SPOT[staged.place].x + staged.bags[0], 0.08, SPOT[staged.place].z + staged.bags[1])
  }

  const life = (step: number) => {
    for (const [name, d] of Object.entries(doors) as [Place, (typeof doors)[Place]][]) {
      const shut = look!.shut[name], open = look!.open[name], isShut = shut !== undefined && day >= shut
      const isOpen = !isShut && ((open !== undefined && day >= open - 0.4) || staged?.place === name)
      const want = isShut ? 0 : isOpen ? -1.75 : open === undefined ? 0 : -0.12
      d.hinge.rotation.y += (want - d.hinge.rotation.y) * (still ? 1 : Math.min(1, step * (isShut ? 15 : 4)))
      d.leaf.color.lerp(col.set(isShut ? "#ff4a36" : "#ffffff"), still ? 1 : Math.min(1, step * 6))
    }
    const drives = look!.car !== null && day >= look!.car
    cars.forEach((c, i) => {
      const z = c.road ? -2.55 : 5.32
      const ahead = cars.some((o) => o !== c && o.road === c.road && o.o.visible && (o.x - c.x) * c.way > 0 && (o.x - c.x) * c.way < 2.6)
      c.now += ((ahead ? 0.5 : c.speed) - c.now) * Math.min(1, step * 2)
      const front = !c.road && (row.here || (!!staged && SPOT[staged.place].row === "front")) // the street clears for the scene
      if (!still) c.x += c.way * c.now * step
      if (Math.abs(c.x) > 13.6) c.x = -c.way * 13.4 // drives around the block
      c.o.visible = i === 0 ? drives : true
      c.o.position.set(c.x, 0.02 + (still ? 0 : Math.abs(Math.sin(clock * 9 + i)) * 0.004), z)
      c.o.rotation.y = c.way > 0 ? 0 : Math.PI
      c.size += ((front ? 0 : 1) - c.size) * (still ? 1 : Math.min(1, step * 7))
      c.o.scale.setScalar(Math.max(0.001, c.size * clamp((12.3 - Math.abs(c.x + 0.3)) / 0.8)))
    })
    birds.forEach((b, i) => {
      const [hx, hz] = b.home, scare = !still && (clock + i * 0.21) % 23 > 17
      b.fly += ((scare ? 1 : 0) - b.fly) * Math.min(1, step * (scare ? 1.6 : 0.8))
      const a = clock * 0.9 + b.seed, f = b.fly, flap = f > 0.05 ? Math.sin(clock * 22 + i) * 0.9 : -1.25
      bird.position.set(hx + Math.cos(a) * 3.4 * f + (1 - f) * Math.sin(clock * 0.4 + b.seed) * 0.12, 0.13 + f * (2.9 + Math.sin(a * 1.7) * 0.4), hz + Math.sin(a) * 2.6 * f)
      bird.rotation.set(f < 0.1 && Math.sin(clock * 2 + b.seed * 3) > 0.6 ? 0.55 : 0, f > 0.1 ? -a : Math.sin(clock * 0.3 + b.seed) * 1.5 + b.seed, 0)
      for (const k of [0, 1]) { wing.rotation.set(0, k * Math.PI, flap); bird.updateMatrixWorld(true); wings.setMatrixAt(i * 2 + k, wing.matrixWorld) }
      bodies.setMatrixAt(i, bird.matrixWorld)
    })
    bodies.instanceMatrix.needsUpdate = wings.instanceMatrix.needsUpdate = true
    smoke.forEach(({ s, c, f }) => {
      const k = ((still ? 0 : clock * 0.11) + f) % 1
      s.position.set(c[0] + k * 1.1 + Math.sin(k * 7 + f * 20) * 0.08, c[1] + k * 1.7, c[2] - k * 0.2)
      s.scale.setScalar((0.16 + k * 0.85) * c[3])
      s.material.opacity = Math.min(1, k * 8) * (1 - k) ** 1.4 * 0.5
      s.material.color.set(gloom > 0.5 ? "#7d7f9e" : "#ffffff")
    })
  }

  const film = (step: number) => { // the camera operator
    const tall = TALL(), ratio = size.w / size.h
    let wantFov = 26, blur = 0, ox = 0, oy = 0, ease = 1.9
    if (staged) {
      const s = SPOT[staged.place], { shot } = staged, age = clock - stagedAt, push = still ? 0 : (1 - Math.exp(-age / 9)) * 0.16
      aimTo.set(s.x + shot.aim[0], shot.aim[1], s.z + shot.aim[2]); eyeTo.set(s.x + shot.eye[0], shot.eye[1], s.z + shot.eye[2])
      eyeTo.sub(aimTo).multiplyScalar((tall ? 1.02 : 0.98) * (1 - push)).add(aimTo)
      eyeTo.x += pointer.x * 0.12; eyeTo.y = Math.max(0.4, eyeTo.y + pointer.y * -0.06)
      wantFov = shot.fov * (tall ? 1.55 : 1); blur = 1
      if (tall) oy = 0.27; else if (ratio > 1.2) ox = 0.165
      ease = 2.3
    } else {
      const fit = tall ? 34 / clamp(ratio, 0.42, 1) : Math.max(42, 84 / ratio), swing = still ? 0 : Math.sin(clock * 0.1) * 0.05 + pointer.x * 0.05
      const a = (tall ? -0.62 : -0.36) + swing, lift = (tall ? 0.6 : 0.5) + (still ? 0 : pointer.y * 0.02), near = living ? 0.8 : 1
      const who = actors.dad.root.position
      aimTo.set(tall ? -2.4 : living ? 0 : -3, tall ? 1.7 : living ? 0.2 : 1.15, 0)
      if (living) aimTo.lerp(p4.set(who.x, 0.8, who.z), tall ? 0.55 : 0.34)
      eyeTo.set(Math.sin(a) * Math.cos(lift), Math.sin(lift), Math.cos(a) * Math.cos(lift)).multiplyScalar(fit * near).add(aimTo)
      if (!tall && !living) ox = -0.045
      wantFov = 24; blur = living ? 0.3 : row.here ? 0.1 : 0.42
    }
    if (row.active) { // beside the row, then along with whatever is falling
      const a = (tall ? 1.0 : 0.74) + (still ? 0 : Math.sin(clock * 0.13) * 0.03 + pointer.x * 0.04), end = row.over, run = row.running && !end, last = row.order[0] ? row.order[0].at : 8
      const middle = p4.set(HOMEWARD.x + (tall ? last * 0.56 : last * 0.55), tall ? 1.1 : 0.85, HOMEWARD.z)
      if (run) middle.lerp(row.focus, 0.72); else if (end) middle.set(HOMEWARD.x + (tall ? 0.1 : 0.9), staged === ROW[2] ? 0.85 : 1.2, HOMEWARD.z + 0.6)
      const far = end ? (tall ? 11 : staged === ROW[2] ? 8.6 : 9.6) : run ? (tall ? 12.5 : 9.6) : (tall ? 10.5 + last * 1.05 : 7.6 + last * 0.86), lift = end ? 0.31 : run ? 0.25 : 0.3
      aimTo.copy(middle); eyeTo.set(Math.sin(a) * Math.cos(lift), Math.sin(lift), Math.cos(a) * Math.cos(lift)).multiplyScalar(far * (tall ? 1 : clamp(1.72 / ratio, 1, 1.5))).add(aimTo)
      wantFov = tall ? 40 : 29; blur = end ? 0.8 : 0.45; ox = !tall && ratio > 1.2 ? 0.17 : 0; oy = tall ? (run ? 0.12 : 0.19) : 0; ease = run ? 2.6 : 1.7
    }
    const k = still || first ? 1 : 1 - Math.exp(-step * ease)
    eye.lerp(eyeTo, k); aim.lerp(aimTo, k); fov += (wantFov - fov) * k; offset.x += (ox - offset.x) * k; offset.y += (oy - offset.y) * k
    camera.position.copy(eye)
    if (!still && staged) camera.position.add(p4.set(Math.sin(clock * 0.9) * 0.012, Math.sin(clock * 1.3 + 1) * 0.009 + Math.sin(clock * 47) * row.shake ** 2 * 0.05, 0)) // held by hand
    camera.lookAt(aim)
    const dist = eye.distanceTo(aim)
    camera.near = clamp(dist * 0.12, 0.2, 6); camera.far = 130; camera.fov = fov
    camera.setViewOffset(size.w, size.h, offset.x * size.w, offset.y * size.h, size.w, size.h)
    camera.updateMatrixWorld()
    const u = post.uniforms
    u.focus.value = dist * (staged ? 1.02 : 1); u.blur.value += ((tier === 2 ? blur : 0) - u.blur.value) * k
    u.vignette.value = 0.16 + gloom * 0.25; u.bloom.value = 0.16 + gloom * 0.2
    fallUniforms.scale.value = (size.h * density) / Math.tan((fov * Math.PI) / 360)
    const close = !!staged && dist < (row.active ? 40 : 12)
    if (close !== !wide) wide = !close
    shadowFor(close ? aim.x : -0.3, close ? aim.z - 0.6 : 0, close ? (row.active ? 9.5 : 5.2) : 14.6)
  }

  const night = () => (row.active ? 0 : staged?.dusk || (look!.broke !== null && day >= look!.broke - 0.3) ? 1 : 0)
  const draw = (step: number) => {
    if (!look) return
    clock += step
    day += (goal - day) * (still ? 1 : Math.min(1, step * 7))
    if (Math.abs(goal - day) < 0.01) day = goal
    const w = warmth(look.arrival, day), dark = night()
    warm += (w - warm) * (still || first ? 1 : Math.min(1, step * 5))
    gloom += (dark - gloom) * (still || first ? 1 : Math.min(1, step * 2))
    shared.time.value = still ? 0 : clock; shared.warm.value = warm; shared.wet.value = clamp(warm * 5) * clamp(1.5 - warm * 1.4) * 0.9 + 0.12; shared.wind.value = still ? 0 : 0.7 + Math.sin(clock * 0.31) * 0.4
    fallUniforms.petals.value = warm > 0.5 ? 1 : 0; fallUniforms.amount.value = warm > 0.5 ? clamp((warm - 0.75) * 1.6, 0, 0.35) : clamp(0.85 - warm * 2.4)
    row.update(step, still, warm)
    round += ((row.active ? 1 : 0) - round) * (still || first ? 1 : Math.min(1, step * 2.4)); shared.clear.value = round > 0.97 ? 1 : round
    if (act && "row" in act) restage()
    light(); people(step); life(step); film(step)
    if (tier === 2 || still || turn++ % (tier ? 2 : 3) === 0) gl.shadowMap.needsUpdate = true // a phone redraws the shadows less often
    crown.castShadow = tier > 0
    gl.info.reset()
    if (tier > 0) { post.render(scene, camera) } else { gl.setRenderTarget(null); gl.render(scene, camera) }
    calls = gl.info.render.calls; triangles = gl.info.render.triangles
    first = false
  }

  type Spot = { x: number; y: number }
  let onFrame: (project: (p: Place) => Spot, gloom: number, doors: (Spot & { down: boolean })[]) => void = () => {}
  const TOP: Record<Place, number> = { home: 5.15, school: 3.6, health: 3.0, bank: 3.4, gov: 4.4, market: 2.75, legal: 3.55, rmv: 2.75, work: 3.0 }
  const v = new THREE.Vector3()
  const project = (p: Place) => { v.set(SPOT[p].x, TOP[p], SPOT[p].z - 1).project(camera); return { x: ((v.x + 1) / 2) * size.w, y: ((1 - v.y) / 2) * size.h } }
  const screen = (): Spot => { v.project(camera); return { x: ((v.x + 1) / 2) * size.w, y: ((1 - v.y) / 2) * size.h } }
  const rowSpots = () => row.order.map((_, i) => { row.top(i, v); return { ...screen(), down: row.fallen(i) } })
  const setTier = (n: number) => {
    tier = n; density = Math.min(devicePixelRatio, [1, 1.35, 1.6][n]!)
    const map = [1024, 2048, 4096][n]!
    if (sun.shadow.mapSize.x !== map) { sun.shadow.mapSize.set(map, map); sun.shadow.map?.dispose(); sun.shadow.map = null }
    resize()
  }
  let last = 0, wait = 1.5, fps = 0, visible = true, paused = false
  const tick = (time: number) => {
    if (gone) return
    frame = requestAnimationFrame(tick)
    if (!visible || paused) { last = time; frames = slow = 0; wait = 0.5; return }
    const took = (time - last) / 1000 || 0.016, step = took > 0.7 ? 2 : Math.min(0.12, took) // back from another tab: catch up at once
    last = time
    draw(step)
    onFrame(project, gloom, rowSpots())
    // too slow for this machine: give up effects, then sharpness, before giving up smoothness
    if (took > 0.7) { frames = slow = 0; return } // a covered window: the browser is saving power, nothing is slow
    frames++; slow += took; wait -= took
    if (!forced && wait < 0 && (frames >= 40 || slow > 3)) {
      if (slow / frames > 0.026) { if (tier > 0) setTier(tier - 1); else if (density > 0.55) { density *= 0.8; resize() } }
      fps = frames / slow; frames = 0; slow = 0
    }
  }
  function resize() {
    const box = canvas.parentElement!.getBoundingClientRect()
    if (!box.width || !box.height) return
    size = { w: box.width, h: box.height }
    gl.setPixelRatio(density); gl.setSize(box.width, box.height, false)
    post.resize(Math.round(box.width * density), Math.round(box.height * density))
    camera.aspect = box.width / box.height
    again()
  }
  const again = () => { if (still && look) { draw(0.016); onFrame(project, gloom, rowSpots()) } }
  const seeSize = new ResizeObserver(resize), seeView = new IntersectionObserver((seen) => { visible = seen.at(-1)!.isIntersecting })
  seeSize.observe(canvas.parentElement!); seeView.observe(canvas)
  const move = (e: PointerEvent) => { if (e.pointerType === "mouse") { pointer.x = (e.clientX / innerWidth) * 2 - 1; pointer.y = (e.clientY / innerHeight) * 2 - 1 } }
  setTier(tier)
  if (!still) { addEventListener("pointermove", move, { passive: true }); frame = requestAnimationFrame(tick) }

  return {
    setLook(l: Look) { look = l; lineUp(); again() },
    setDay(d: number) { goal = d; again() },
    setAct(a: Act, live: boolean) { if (a) visible = true; act = a; living = live; lineUp(); restage(); again() },
    onFrame(f: typeof onFrame) { onFrame = f; again() },
    /** Tells the page which door starts to fall, and when the last one is still. */
    onRow(fall: (id: string) => void, quiet: () => void) { row.live.onFall = fall; row.live.onQuiet = quiet },
    /** The door under a finger, or null. */
    doorAt(x: number, y: number) { let best = 80, found: number | null = null; row.order.forEach((_, i) => { row.middle(i, v); const at = screen(), d = Math.hypot(at.x - x, at.y - y); if (d < best) { best = d; found = i } }); return found },
    info: () => ({ calls, triangles, tier, fps, density, act }),
    frame(step: number) { draw(step); onFrame(project, gloom, rowSpots()) },
    /** For filming and testing: stops the clock, moves it by hand, draws one frame. */
    pause(on: boolean) { paused = on },
    advance(seconds: number) { for (let i = 0; i < seconds * 20; i++) { const real = tier; if (i < seconds * 20 - 1) { clock += 0.05; warm = warmth(look!.arrival, (day = goal)); gloom += (night() - gloom) * 0.1; row.update(0.05, false, warm); round += ((row.active ? 1 : 0) - round) * 0.12; if (act && "row" in act) restage(); people(0.05); life(0.05); film(0.05) } tier = real } draw(0.05); onFrame(project, gloom, rowSpots()) },
    dispose() {
      gone = true
      cancelAnimationFrame(frame)
      removeEventListener("pointermove", move)
      seeSize.disconnect(); seeView.disconnect()
      for (const o of [...parts.values()]) o.removeFromParent()
      for (const m of Object.values(materials)) m.dispose()
      crown.dispose(); lawn.dispose(); post.dispose(); row.dispose(); env?.dispose(); pmrem.dispose(); gl.dispose()
    },
  }
}
export type TownScene = ReturnType<typeof createScene>
