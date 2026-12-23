/** Doors have weight. Every sound is made here, in the browser: nothing is downloaded. */
let ctx: AudioContext | null = null, out: GainNode | null = null, muted = false
try { muted = localStorage.getItem("llegue-mute") === "1" } catch { /* private window */ }

export const isMuted = () => muted
export function setMuted(on: boolean) { muted = on; try { localStorage.setItem("llegue-mute", on ? "1" : "0") } catch { /* it still works, it just isn't remembered */ } if (out && ctx) out.gain.setTargetAtTime(on ? 0 : 0.8, ctx.currentTime, 0.02) }
/** Browsers only allow sound after a tap, so this runs inside one. */
export function wake() {
  if (!ctx) { try { ctx = new AudioContext() } catch { return } const soft = ctx.createDynamicsCompressor(); out = ctx.createGain(); out.gain.value = muted ? 0 : 0.8; out.connect(soft).connect(ctx.destination) }
  void ctx.resume()
}
const ready = () => (ctx && out && !muted && ctx.state === "running" ? { c: ctx, to: out, now: ctx.currentTime } : null)
function noise(c: AudioContext, secs: number) { const b = c.createBuffer(1, c.sampleRate * secs, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const s = c.createBufferSource(); s.buffer = b; return s }
function burst(freq: number, q: number, level: number, secs: number, at = 0) {
  const r = ready(); if (!r) return
  const { c, to, now } = r, s = noise(c, secs), f = c.createBiquadFilter(), g = c.createGain(), t = now + at
  f.type = "bandpass"; f.frequency.value = freq; f.Q.value = q; g.gain.setValueAtTime(level, t); g.gain.exponentialRampToValueAtTime(0.0001, t + secs); s.connect(f).connect(g).connect(to); s.start(t)
}
function tone(from: number, to: number, level: number, secs: number, at = 0, type: OscillatorType = "sine") {
  const r = ready(); if (!r) return
  const o = r.c.createOscillator(), g = r.c.createGain(), t = r.now + at
  o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + secs * 0.7); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(level, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + secs); o.connect(g).connect(r.to); o.start(t); o.stop(t + secs + 0.05)
}
/** A door meets the next one: wood on wood, lower the closer it is to the home. `near` goes from 0 to 1. */
export function knock(near: number) { tone(210 - near * 90, 95 - near * 35, 0.5, 0.2); burst(900 - near * 350, 1.6, 0.55, 0.09); burst(2600, 0.8, 0.16, 0.04) }
/** A door hits the street. */
export function thud(power: number, home: boolean) { tone(home ? 92 : 125, home ? 30 : 44, home ? 1 : 0.55 * power, home ? 0.9 : 0.36); burst(home ? 160 : 260, 0.7, 0.6 * power, home ? 0.5 : 0.22); burst(3200, 0.5, 0.09 * power, 0.35, 0.03) }
/** The home still stands. */
export function safe() { for (const [i, f] of [392, 493.9, 587.3].entries()) tone(f, f, 0.16, 1.1, 0.12 + i * 0.11, "triangle") }
