// Copies the starter files from templates/ that don't exist yet. Never overwrites: your content is yours.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

export const setup = (root = ROOT) => {
  const from = path.join(ROOT, "templates");
  const added = [];
  for (const entry of fs.readdirSync(from, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile()) continue;
    const source = path.join(entry.parentPath, entry.name);
    const name = path.relative(from, source);
    const target = path.join(root, name);
    if (fs.existsSync(target)) continue;
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.copyFileSync(source, target);
    added.push(name.replaceAll("\\", "/"));
  }
  for (const dir of ["drafts", "output/to-post", "output/posted", "archived", "footage/inbox", "footage/broll", "public/footage", "public/shots", "research/trends"]) fs.mkdirSync(path.join(root, dir), { recursive: true });
  return added;
};

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const added = setup();
  console.log(added.length ? `Added:\n  ${added.join("\n  ")}` : "Everything is already there.");
}
