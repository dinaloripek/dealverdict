// DealVerdict hand-in (Node 22, standard library only): the site is this directory's
// app/ folder, plain static files a browser opens at app/index.html (ES modules, CSS,
// no build step, no network request), its deals held in its own files. This program
// copies app/ and screenshots/ from beside this file to /output and writes
// /output/dossier.json, the summary the judge reads (screenshots, the first load's
// files and bytes, and the source), with the vendored make.fun library. Leave
// vendor/makefun-frontend.ts as it is: the scorer requires dossier.json to be byte
// for byte what its own copy writes.
//
// Serve the site locally with any static server pointed at app/, for example:
//   python3 -m http.server --directory app 8080
// then open http://localhost:8080. Outside the grader's container,
// MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-frontend.ts";

const here = fileURLToPath(new URL(".", import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

mkdirSync(out, { recursive: true });
cpSync(join(here, "app"), join(out, "app"), { recursive: true });
mkdirSync(join(out, "screenshots"), { recursive: true });
if (existsSync(join(here, "screenshots"))) {
  cpSync(join(here, "screenshots"), join(out, "screenshots"), { recursive: true });
}

// The scorer's own caps: only text_max_bytes shapes the bytes; the others refuse an
// entry the scorer would refuse (more than 4 screenshots or one over 256 KiB; more
// than 993 files and directories in app/ or 16 MiB of app files).
writeFileSync(
  join(out, "dossier.json"),
  buildDossier(out, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    app_max_files: 993,
    app_max_bytes: 16777216,
  }),
);

// Fail loudly instead of handing in an empty dossier or a screenshot set the
// scorer would refuse: at least the three views this entry promises.
const dossierBytes = readFileSync(join(out, "dossier.json"));
if (dossierBytes.length === 0) throw new Error("dossier.json is empty");
const shotCount = readdirSync(join(out, "screenshots")).filter((f) =>
  /\.(png|jpe?g)$/i.test(f),
).length;
if (shotCount < 3) throw new Error(`expected at least 3 screenshots, found ${shotCount}`);
