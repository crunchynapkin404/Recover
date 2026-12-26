import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

/**
 * The Train route's source, as the guards that read it should see it.
 *
 * `page.tsx` was one 2,345-line file until it was split per tab, and several
 * source-reading guards named that one path. Pointing each at whichever file
 * a pattern happens to live in today would quietly narrow them the next time
 * code moves between these files. They read the whole route instead: every
 * non-test `.tsx` in this directory, discovered rather than listed, so a
 * future split cannot leave a file outside the guards by omission.
 */
const DIR = join(process.cwd(), "src/app/train");

export function trainSurfaceFiles(): string[] {
  return readdirSync(DIR)
    .filter((f) => f.endsWith(".tsx") && !f.includes(".test."))
    .sort()
    .map((f) => `src/app/train/${f}`);
}

export function readTrainSurface(): string {
  return trainSurfaceFiles()
    .map((f) => readFileSync(join(process.cwd(), f), "utf8"))
    .join("\n");
}
