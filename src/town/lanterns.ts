import * as THREE from "three"
import { SPOT, type Place } from "./map"

/** One of the 200 ways this plan could go: null if every deadline is met, or the first door that closes and when. */
export type Fate = { at: Place; day: number } | null

const HOME = [SPOT.home.x + 0.4, 4.7, SPOT.home.z - 1.2] as const, GOLDEN = 2.399963
const frac = (v: number) => v - Math.floor(v), ease = (k: number) => k * k * (3 - 2 * k)
/** Same number in, same number out: the piece looks the same every time these futures are the same. */
const seeded = (i: number, k: number) => frac(Math.sin(i * 127.1 + k * 311.7 + 90) * 43758.5453)

/** Two hundred paper lanterns, drawn in one call. Where each one is depends only on its future, the day and the breeze. */
export function createLanterns(scene: THREE.Scene, max = 200) {
  const profile = [[0.05, 0], [0.12, 0.015], [0.165, 0.09], [0.178, 0.17], [0.165, 0.26], [0.125, 0.33], [0.075, 0.35]].map(([x, y]) => new THREE.Vector2(x, y! - 0.17))
  const body = new THREE.LatheGeometry(profile, 14)
  const lit = new THREE.InstancedBufferAttribute(new Float32Array(max), 1)
  body.setAttribute("lit", lit)
  const time = { value: 0 }
  const mesh = new THREE.InstancedMesh(body, new THREE.ShaderMaterial({ uniforms: { time }, side: THREE.DoubleSide,
    vertexShader: "attribute float lit; varying float l, h, a, n; void main() { l = lit; h = position.y / .35 + .5; a = atan(position.z, position.x); n = float(gl_InstanceID); vec4 w = instanceMatrix * vec4(position, 1.); gl_Position = projectionMatrix * modelViewMatrix * w; }",
    fragmentShader: `uniform float time; varying float l, h, a, n;
      void main() { float flick = .9 + .1 * sin(time * 7. + n * 5.) * sin(time * 3.3 + n); float rib = .82 + .18 * smoothstep(.0, .25, abs(fract(h * 7.) - .5)); float seam = .9 + .1 * abs(cos(a * 7.));
        vec3 gold = mix(vec3(3.6, 1.75, .42), vec3(1.9, .62, .1), smoothstep(.05, 1., h)), ash = mix(vec3(.5, .05, .025), vec3(.16, .03, .03), h);
        gl_FragColor = vec4(mix(ash, gold * flick, l) * rib * seam, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` }), max)
  mesh.frustumCulled = false
  mesh.visible = false
  scene.add(mesh)
  const o = new THREE.Object3D(), sky = new THREE.Vector3(), from = new THREE.Vector3(), ground = new THREE.Vector3()

  /** A lantern in the air: it leaves the house and climbs to its own place in the sky, never in a straight line. */
  const flying = (i: number, day: number, t: number, to: THREE.Vector3) => {
    const a = i * GOLDEN, r = Math.sqrt((i + 0.5) / max), k = Math.min(1, Math.max(0, (day - seeded(i, 1) * 17) / 26)), s = ease(k)
    sky.set(0.4 + Math.cos(a) * r * 13.2, 8.4 + Math.sin(a) * r * 2.9 + seeded(i, 2) * 0.6, -2.6 + (seeded(i, 3) - 0.5) * 9)
    const curl = Math.sin(k * 5 + i) * (1 - k) * 0.9, air = 0.35 + s * 0.65
    return to.set(HOME[0] + (sky.x - HOME[0]) * s ** 1.5 + curl + Math.sin(t * 0.35 + i * 1.3) * 0.22 * air, HOME[1] + (sky.y - HOME[1]) * s ** 0.8 + Math.sin(t * 0.6 + i * 2.1) * 0.14 * air, HOME[2] + (sky.z - HOME[2]) * s + Math.cos(t * 0.3 + i) * 0.2 * air)
  }
  return {
    show(on: boolean) { mesh.visible = on },
    update(fates: Fate[], day: number, t: number) {
      time.value = t
      const landed: Partial<Record<Place, number>> = {}
      mesh.count = Math.min(max, fates.length)
      for (let i = 0; i < mesh.count; i++) {
        const fate = fates[i] ?? null, out = day < seeded(i, 1) * 17
        const pile = fate ? (landed[fate.at] = (landed[fate.at] ?? 0) + 1) : 0
        const start = fate ? fate.day + seeded(i, 4) * 6 : 999, k = Math.min(1, Math.max(0, (day - start) / 9))
        if (k > 0) {
          flying(i, start, t, from)
          const s = SPOT[fate!.at], a = pile * GOLDEN, r = 0.12 * Math.sqrt(pile), dir = s.row === "front" ? 1 : 1
          ground.set(s.x + Math.cos(a) * r * 1.9, 0.25 + Math.max(0, 0.22 * (1 - r / 1.2)), s.z + dir * (1.05 + Math.sin(a) * r * 0.62))
          const f = k * k, side = Math.sin(k * 9 + i) * (1 - k) * 0.5
          o.position.set(from.x + (ground.x - from.x) * ease(k) + side, from.y + (ground.y - from.y) * f, from.z + (ground.z - from.z) * ease(k))
          o.rotation.set(seeded(i, 5) * 1.5 * k, i, seeded(i, 6) * 1.6 * k)
        } else { flying(i, day, t, o.position); o.rotation.set(Math.sin(t * 0.7 + i) * 0.09, i, Math.cos(t * 0.6 + i * 1.7) * 0.09) }
        o.scale.setScalar(out ? 0.0001 : (0.95 + seeded(i, 7) * 0.4) * (k > 0 ? 1 - k * 0.25 : 1))
        o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); lit.setX(i, Math.max(0, 1 - k * 3))
      }
      mesh.instanceMatrix.needsUpdate = lit.needsUpdate = true
    },
    dispose() { body.dispose(); (mesh.material as THREE.Material).dispose(); mesh.dispose() },
  }
}
