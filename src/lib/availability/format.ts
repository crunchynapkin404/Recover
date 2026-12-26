// src/lib/availability/format.ts
import { formatDuration } from "@/lib/format";
import { blockMins, type AvailabilityBlock } from "./types";

export function formatAvailability(mins: number, rest = "Rest"): string {
  if (mins === 0) return rest;
  return formatDuration(mins * 60);
}

/** "18:00–19:30 · 1h 30m" for a timed block, "1h 30m" for a legacy one. */
export function formatBlock(b: AvailabilityBlock, rest = "Rest"): string {
  const dur = formatAvailability(blockMins(b), rest);
  if (b.start == null || b.end == null) return dur;
  return `${b.start}–${b.end} · ${dur}`;
}

export function formatBlocks(
  blocks: AvailabilityBlock[],
  rest = "Rest"
): string {
  if (blocks.length === 0) return rest;
  return blocks.map((b) => formatBlock(b, rest)).join(" + ");
}
