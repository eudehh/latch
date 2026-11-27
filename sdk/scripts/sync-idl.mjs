// Copies the generated IDL + TS types from the Anchor build into the SDK.
// Only these two files are ever copied: nothing else from target/ (where the
// program keypair lives) is touched.
import { copyFileSync, existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const files = [
  ["target/idl/veto.json", "sdk/src/idl/veto.json"],
  ["target/types/veto.ts", "sdk/src/idl/veto.ts"],
];
for (const [from, to] of files) {
  const src = resolve(root, from);
  if (!existsSync(src)) {
    console.error(`missing ${from}: run \`make build\` at the repo root first`);
    process.exit(1);
  }
  copyFileSync(src, resolve(root, to));
}
console.log("idl synced");
