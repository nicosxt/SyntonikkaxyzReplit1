// Copies the JoyCon site (github.com/nicosxt/joycon) into client/public/joycon2027
// and points its root-relative links at /joycon2027/. Run: npm run sync:joycon
import { execSync } from "node:child_process";
import { cpSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const out = path.resolve("client/public/joycon2027");
const tmp = mkdtempSync(path.join(tmpdir(), "joycon-"));
execSync(`git clone --depth 1 https://github.com/nicosxt/joycon.git "${tmp}"`, { stdio: "inherit" });
rmSync(out, { recursive: true, force: true });
cpSync(path.join(tmp, "public"), out, { recursive: true });
rmSync(tmp, { recursive: true, force: true });

for (const name of readdirSync(out, { recursive: true })) {
  if (!/\.(html|js|css)$/.test(name)) continue;
  const file = path.join(out, name);
  const before = readFileSync(file, "utf8");
  const after = before
    .replaceAll('content="/assets/og-image.png"', 'content="https://syntonikka.xyz/joycon2027/assets/og-image.png"')
    .replace(/(["'`(])\/(assets\/|(?:joy|weekend|contact|faq|why|community|makers|pack)(?=["'`#?)]))/g, "$1/joycon2027/$2");
  if (after !== before) writeFileSync(file, after);
}
console.log(`JoyCon synced to ${out}`);
