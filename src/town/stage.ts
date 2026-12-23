import type { EventId } from "../engine/story"
import type { Clip, Who } from "./actors"
import type { Place } from "./map"

/** Where somebody stands, measured from the door of the building, and what they do there. Angle 0 faces the street. */
export type Mark = { who: Who; at: [number, number]; face: number; do: Clip; from?: [number, number]; hold?: "paper" | "phone" | "case"; speed?: number; wait?: number }
export type Shot = { eye: [number, number, number]; aim: [number, number, number]; fov: number }
export type Scene = { place: Place; marks: Mark[]; shot: Shot; dusk?: boolean; bags?: [number, number] }
const L = Math.PI / 2 // facing left is -L, right is +L

export const STAGE: Record<EventId, { ask: Scene; after: [Scene, Scene] }> = {
  letter: {
    ask: { place: "home", shot: { eye: [2.5, 1.25, 4.3], aim: [0.75, 0.72, 0.7], fov: 30 }, marks: [
      { who: "dad", at: [0.55, 0.95], face: 0.35, do: "read", hold: "paper" }, { who: "mom", at: [1.12, 0.8], face: -0.75, do: "worry" }, { who: "boy", at: [0.08, 1.15], face: 0.8, do: "idle" },
      { who: "mail", at: [2.7, 0.75], face: L, do: "wave", from: [1.5, 0.9], speed: 0.7 }] },
    after: [
      { place: "home", shot: { eye: [0.9, 0.85, 4.0], aim: [0.85, 0.78, 0.8], fov: 28 }, marks: [{ who: "dad", at: [0.6, 0.95], face: 0.1, do: "cheer" }, { who: "mom", at: [1.2, 0.9], face: -0.2, do: "cheer" }, { who: "boy", at: [0.1, 1.2], face: 0.3, do: "play" }] },
      { place: "home", shot: { eye: [-0.9, 1.0, 3.7], aim: [0.8, 0.72, 0.8], fov: 28 }, marks: [{ who: "dad", at: [0.6, 0.95], face: -0.2, do: "sad", hold: "paper" }, { who: "mom", at: [1.2, 0.9], face: -0.5, do: "worry" }, { who: "boy", at: [0.1, 1.2], face: 0.2, do: "sad" }] }],
  },
  exam: {
    ask: { place: "rmv", shot: { eye: [1.5, 1.15, 4.1], aim: [0.35, 0.76, 0.6], fov: 29 }, marks: [
      { who: "dad", at: [0.05, 0.95], face: 0.1, do: "worry", from: [0, 0.2] }, { who: "clerk", at: [0.72, 0.7], face: -0.95, do: "count", hold: "paper" }] },
    after: [
      { place: "rmv", shot: { eye: [0.6, 0.8, 3.9], aim: [0.35, 0.76, 0.8], fov: 28 }, marks: [{ who: "dad", at: [0.1, 0.95], face: 0.15, do: "cheer" }, { who: "clerk", at: [0.75, 0.75], face: -0.5, do: "wave" }] },
      { place: "rmv", shot: { eye: [2.0, 1.0, 3.5], aim: [0.4, 0.74, 0.7], fov: 28 }, marks: [{ who: "dad", at: [0.1, 0.95], face: -0.5, do: "read", hold: "paper" }, { who: "clerk", at: [0.85, 0.7], face: -0.6, do: "idle" }] }],
  },
  notario: {
    ask: { place: "legal", shot: { eye: [0.9, 1.05, 4.7], aim: [0.4, 0.74, 0.7], fov: 28 }, marks: [
      { who: "notario", at: [1.24, 0.9], face: -L + 0.25, do: "offer", hold: "case" }, { who: "dad", at: [0.5, 0.95], face: L - 0.3, do: "listen" }, { who: "mom", at: [-0.12, 0.85], face: L - 0.5, do: "worry" }, { who: "lawyer", at: [-0.75, 0.3], face: 0.5, do: "wave" }] },
    after: [
      { place: "legal", shot: { eye: [-1.7, 1.0, 3.9], aim: [-0.1, 0.72, 0.7], fov: 28 }, marks: [{ who: "lawyer", at: [-0.42, 0.7], face: L - 0.5, do: "shake" }, { who: "dad", at: [0.16, 0.8], face: -L + 0.5, do: "shake" }, { who: "mom", at: [0.65, 0.75], face: -0.7, do: "cheer" }, { who: "notario", at: [3.4, 0.9], face: L, do: "carry", hold: "case", speed: 1.1 }] },
      { place: "legal", shot: { eye: [-1.6, 1.05, 3.7], aim: [0.9, 0.7, 0.8], fov: 32 }, marks: [{ who: "notario", at: [4.4, 1.0], face: L, do: "carry", hold: "case", speed: 2.6 }, { who: "dad", at: [0.35, 1.0], face: L - 0.5, do: "worry" }, { who: "mom", at: [-0.2, 0.85], face: L - 0.4, do: "sad" }] }],
  },
  offer: {
    ask: { place: "work", shot: { eye: [-2.4, 1.15, 4.3], aim: [0.15, 0.76, 0.7], fov: 29 }, marks: [
      { who: "baker", at: [0.45, 0.72], face: -0.85, do: "offer" }, { who: "dad", at: [-0.25, 1.0], face: 1.0, do: "listen", from: [-1.6, 0.8] }] },
    after: [
      { place: "work", shot: { eye: [-0.7, 1.15, 3.7], aim: [0.05, 0.78, 0.7], fov: 28 }, marks: [{ who: "baker", at: [0.32, 0.78], face: -0.9, do: "shake" }, { who: "dad", at: [-0.24, 0.95], face: 0.95, do: "shake" }] },
      { place: "work", shot: { eye: [-2.6, 1.1, 3.4], aim: [-0.5, 0.72, 0.9], fov: 28 }, marks: [{ who: "baker", at: [0.45, 0.72], face: -0.8, do: "idle" }, { who: "dad", at: [-0.95, 1.05], face: -0.6, do: "count", speed: 0.7 }] }],
  },
  rent: {
    ask: { place: "home", shot: { eye: [1.6, 1.15, 4.2], aim: [0.95, 0.76, 0.7], fov: 29 }, marks: [
      { who: "landlord", at: [1.55, 0.95], face: -L + 0.4, do: "firm", hold: "paper", from: [2.8, 0.9] }, { who: "dad", at: [0.82, 1.0], face: L - 0.4, do: "count" }, { who: "mom", at: [0.3, 0.85], face: 0.9, do: "worry" }] },
    after: [
      { place: "home", shot: { eye: [0.3, 0.95, 4.0], aim: [1.0, 0.75, 0.8], fov: 29 }, marks: [{ who: "landlord", at: [1.42, 0.95], face: -L + 0.45, do: "shake" }, { who: "dad", at: [0.84, 1.0], face: L - 0.4, do: "shake" }, { who: "mom", at: [0.3, 0.9], face: 0.6, do: "phone", hold: "phone" }] },
      { place: "home", dusk: true, bags: [0.05, 1.45], shot: { eye: [1.5, 1.1, 4.1], aim: [0.8, 0.74, 0.7], fov: 30 }, marks: [{ who: "landlord", at: [1.7, 0.85], face: -L + 0.3, do: "point" }, { who: "dad", at: [0.85, 1.05], face: 0.3, do: "sad" }, { who: "mom", at: [0.35, 0.9], face: 0.5, do: "sad" }] }],
  },
}
/** Beside the row of doors, by the last one, which is theirs: waiting, safe, or without the rent. */
const row = (dad: Clip, mom: Clip, girl: Clip, boy: Clip): Scene => ({ place: "home", shot: { eye: [6, 3, 9], aim: [3, 0.8, 2], fov: 29 }, marks: [
  { who: "dad", at: [2.75, 4.05], face: 1.25, do: dad }, { who: "mom", at: [2.05, 4.2], face: 1.15, do: mom }, { who: "girl", at: [3.3, 4.35], face: 1.1, do: girl }, { who: "boy", at: [1.5, 4.45], face: 0.95, do: boy }] })
export const ROW: [Scene, Scene, Scene] = [row("worry", "listen", "idle", "idle"), row("cheer", "cheer", "play", "cheer"), { ...row("sad", "worry", "sad", "sad"), bags: [3.95, 3.95] }]
/** How it ends: everyone in front of the house, or the suitcases on the sidewalk. */
export const ENDING: [Scene, Scene] = [
  { place: "home", shot: { eye: [1.3, 1.25, 4.3], aim: [0.6, 0.86, 0.6], fov: 36 }, marks: [{ who: "dad", at: [0.35, 1.0], face: 0.1, do: "cheer" }, { who: "mom", at: [0.95, 0.95], face: -0.1, do: "cheer" }, { who: "girl", at: [1.45, 1.2], face: -0.2, do: "play" }, { who: "boy", at: [-0.1, 1.25], face: 0.3, do: "cheer" }] },
  { place: "home", dusk: true, bags: [1.6, 0.95], shot: { eye: [0.0, 1.2, 4.2], aim: [0.75, 0.84, 0.6], fov: 36 }, marks: [{ who: "dad", at: [0.4, 1.05], face: 0.1, do: "sad" }, { who: "mom", at: [0.95, 0.95], face: -0.2, do: "worry" }, { who: "girl", at: [1.25, 1.4], face: -0.3, do: "sad" }, { who: "boy", at: [0.0, 1.25], face: 0.3, do: "idle" }] },
]
