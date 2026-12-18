// The studio page: node app/server.mjs, then http://localhost:4848. Reads and writes the project's own files, no database.
// Only this computer can open it, and it never posts anything anywhere.
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { spawn } from "node:child_process";
import { pipeline } from "node:stream/promises";
import { fileURLToPath } from "node:url";
import { addIdea, caption, csvRow, linkedinPosts, parseCsv, replacePost, tableRows } from "./files.mjs";
import { setup } from "../tools/setup.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
setup();
const PORT = Number(process.env.PORT || 4848);
const LINKEDIN = "scripts/linkedin-first-two-weeks.md";
const NUMBERS = "research/numbers.csv";
const DOCS = { Scripts: "scripts", Plans: "ideas", "From lessons": "ideas/lessons", "My style": "my-style", Identity: "identity", Research: "research", Trends: "research/trends" };
const VIDEO = /\.(mp4|mov|m4v|webm|mkv)$/i;
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".woff2": "font/woff2", ".png": "image/png", ".jpg": "image/jpeg", ".mp4": "video/mp4", ".mov": "video/quicktime", ".webm": "video/webm", ".pdf": "application/pdf" };

const at = (...p) => path.join(ROOT, ...p);
const read = (f) => fs.readFileSync(at(f), "utf8").replace(/\r\n/g, "\n");
const write = (f, text) => { fs.writeFileSync(at(`${f}.tmp`), text); fs.renameSync(at(`${f}.tmp`), at(f)); };
const list = (d) => (fs.existsSync(at(d)) ? fs.readdirSync(at(d), { withFileTypes: true }).filter((e) => !e.name.startsWith(".")) : []);
const dirs = (d) => list(d).filter((e) => e.isDirectory()).map((e) => e.name);
const files = (d) => list(d).filter((e) => e.isFile()).map((e) => e.name);
const fail = (status, message) => { throw Object.assign(new Error(message), { status }); };
const slug = (n) => (/^[a-z0-9][a-z0-9-]{0,60}$/.test(n ?? "") ? n : fail(400, "Use small letters, numbers and dashes for the name."));
const docs = () => Object.entries(DOCS).flatMap(([group, d]) => files(d).filter((f) => f.endsWith(".md") && !f.startsWith("_")).map((f) => `${d}/${f}`).map((file) => ({ group, file, title: /^# (.+)/m.exec(read(file))?.[1] ?? path.basename(file) })));
const knownDoc = (f) => (docs().some((d) => d.file === f) ? f : fail(404, "That file doesn't exist."));

const piece = (box, name) => {
  const dir = `output/${box}/${name}`;
  const post = fs.existsSync(at(dir, "post.md")) ? read(`${dir}/post.md`) : "";
  return { name, title: /^# (.+)/m.exec(post)?.[1] ?? name, post, caption: caption(post), files: files(dir).filter((f) => f !== "post.md").map((f) => ({ name: f, url: `/media/${dir}/${f}` })) };
};
const draft = (name) => {
  const all = files(`drafts/${name}`);
  const newest = (re) => all.filter((f) => re.test(f)).sort((a, b) => parseInt(b.slice(1)) - parseInt(a.slice(1)))[0];
  const url = (f) => f && `/media/drafts/${name}/${f}`;
  return { name, parts: all.filter((f) => f.endsWith(".json")).map((f) => f.replace(".json", "")), video: url(newest(/^v\d+\.mp4$/)), cover: url(newest(/^v\d+-cover\.png$/)), pdf: url(newest(/^v\d+-linkedin\.pdf$/)) };
};

// One job at a time: editing and rendering use the whole processor.
let job = null;
const start = (label, args) => {
  if (job?.running) fail(409, `Still busy: ${job.label}.`);
  const mine = (job = { label, running: true, ok: null, log: "" });
  const p = spawn(process.execPath, args, { cwd: ROOT, windowsHide: true });
  const add = (b) => { mine.log = (mine.log + b).slice(-6000); };
  p.stdout.on("data", add);
  p.stderr.on("data", add);
  p.on("error", (e) => { add(e.message); Object.assign(mine, { running: false, ok: false }); });
  p.on("close", (code) => Object.assign(mine, { running: false, ok: code === 0 }));
};

const body = async (req) => {
  let s = "";
  for await (const c of req) if ((s += c).length > 2e6) fail(413, "Too long.");
  try { return JSON.parse(s || "{}"); } catch { return fail(400, "That request could not be read."); }
};
const unchanged = (now, before) => { if (now !== before) fail(409, "This file changed since you opened it. Copy your text, reload the page, and try again."); };

const api = {
  "GET /api/state": () => ({
    schedule: tableRows(read("ideas/schedule.md")),
    ready: dirs("output/to-post").map((n) => piece("to-post", n)),
    posted: dirs("output/posted").sort().reverse().map((n) => piece("posted", n)),
    linkedin: linkedinPosts(read(LINKEDIN)),
    inbox: files("footage/inbox").filter((f) => VIDEO.test(f)).map((name) => ({ name, mb: Math.round(fs.statSync(at("footage/inbox", name)).size / 1e5) / 10 })),
    drafts: dirs("drafts").map(draft),
    numbers: parseCsv(read(NUMBERS)),
    ideaKinds: [...read("ideas/backlog.md").matchAll(/^## (.+)$/gm)].map((m) => m[1]),
    docs: docs(),
    job,
  }),
  "GET /api/job": () => ({ job }),
  "GET /api/doc": (_, q) => ({ text: read(knownDoc(q.get("file"))) }),
  "PUT /api/doc": async (req) => {
    const { file, before, text } = await body(req);
    unchanged(read(knownDoc(file)), before);
    if (typeof text !== "string" || !text.trim()) fail(400, "The file can't be empty.");
    write(file, text);
  },
  "PUT /api/linkedin": async (req) => {
    const { title, before, text } = await body(req);
    const all = read(LINKEDIN);
    unchanged(linkedinPosts(all).find((p) => p.title === title)?.text, before);
    if (typeof text !== "string" || !text.trim() || /^## /m.test(text)) fail(400, "The post can't be empty or contain a line starting with ##.");
    write(LINKEDIN, replacePost(all, title, text));
  },
  "POST /api/idea": async (req) => {
    const { kind, text } = await body(req);
    const idea = String(text ?? "").replace(/\s+/g, " ").trim().slice(0, 300);
    if (!idea) fail(400, "Write the idea first.");
    write("ideas/backlog.md", addIdea(read("ideas/backlog.md"), kind, idea) ?? fail(400, "Choose a kind from the list."));
  },
  "POST /api/numbers": async (req) => {
    const row = await body(req);
    const now = read(NUMBERS);
    if (!row.piece || !/^\d{4}-\d{2}-\d{2}$/.test(row.date ?? "")) fail(400, "The date and the piece are needed.");
    write(NUMBERS, `${now.trimEnd()}\n${csvRow(parseCsv(now).head, row)}\n`);
  },
  "POST /api/move": async (req) => {
    const { name, to } = await body(req);
    const from = to === "posted" ? "to-post" : "posted";
    if (!["posted", "to-post"].includes(to) || !dirs(`output/${from}`).includes(name)) fail(404, "That piece doesn't exist.");
    const d = new Date();
    const day = [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, "0")).join("-");
    const next = to === "posted" ? `${day}-${name}` : name.replace(/^\d{4}-\d{2}-\d{2}-/, "");
    if (fs.existsSync(at("output", to, next))) fail(409, "A piece with that name is already there.");
    try { fs.renameSync(at("output", from, name), at("output", to, next)); } catch { fail(409, "Windows is still using one of its files. Close the video and try again."); }
  },
  "POST /api/open": async (req) => {
    const { box, name } = await body(req);
    const base = { ready: "output/to-post", posted: "output/posted", drafts: "drafts" }[box];
    if (!base || !dirs(base).includes(name)) fail(404, "That folder doesn't exist.");
    spawn("explorer.exe", [at(base, name)], { detached: true, stdio: "ignore" }).unref();
  },
  "POST /api/upload": async (req, q) => {
    const name = path.basename(q.get("name") ?? "").replace(/[^\p{L}\p{N} ._()-]/gu, "_");
    if (!VIDEO.test(name) || name.startsWith(".")) fail(400, "Choose a video file (mp4, mov, m4v, webm or mkv).");
    if (fs.existsSync(at("footage/inbox", name))) fail(409, "A video with that name is already in the inbox.");
    const part = at("footage/inbox", `.${name}.part`);
    try { await pipeline(req, fs.createWriteStream(part)); } catch { fs.rmSync(part, { force: true }); fail(400, "The upload stopped before the end. Try again."); }
    fs.renameSync(part, at("footage/inbox", name));
  },
  "POST /api/edit": async (req) => {
    const { file, name, lang, sound } = await body(req);
    if (!files("footage/inbox").includes(file)) fail(404, "That video isn't in the inbox.");
    if (fs.existsSync(at("drafts", slug(name), "edit.json"))) fail(409, "A video with that name is already being edited. Choose another name.");
    start(`First cut of ${name}`, ["tools/edit.mjs", `footage/inbox/${file}`, "--name", name, "--lang", ["en", "ar", "auto"].includes(lang) ? lang : "en", ...(sound ? ["--sound"] : [])]);
  },
  "POST /api/render": async (req) => {
    const { name } = await body(req);
    if (!dirs("drafts").includes(name)) fail(404, "That draft doesn't exist.");
    start(`Rendering ${name}`, ["tools/render.mjs", name]);
  },
  "POST /api/trends": () => start("Reading this week's tech news", ["tools/trends.mjs"]),
};

const sendFile = (req, res, file) => {
  const size = fs.statSync(file).size;
  const type = TYPES[path.extname(file).toLowerCase()] ?? "application/octet-stream";
  const r = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range ?? "");
  if (!r || (!r[1] && !r[2])) {
    res.writeHead(200, { "content-type": type, "content-length": size, "accept-ranges": "bytes", "cache-control": "no-cache" });
    return fs.createReadStream(file).on("error", () => res.destroy()).pipe(res);
  }
  const from = r[1] ? Number(r[1]) : Math.max(0, size - Number(r[2]));
  const to = r[1] && r[2] ? Math.min(Number(r[2]), size - 1) : size - 1;
  if (from > to) return res.writeHead(416, { "content-range": `bytes */${size}` }).end();
  res.writeHead(206, { "content-type": type, "content-length": to - from + 1, "content-range": `bytes ${from}-${to}/${size}`, "accept-ranges": "bytes" });
  return fs.createReadStream(file, { start: from, end: to }).on("error", () => res.destroy()).pipe(res);
};

http.createServer(async (req, res) => {
  const json = (status, data) => res.writeHead(status, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }).end(JSON.stringify(data));
  try {
    // Other websites open in the browser must not reach these files.
    if (![`localhost:${PORT}`, `127.0.0.1:${PORT}`].includes(req.headers.host)) return json(403, { error: "Open http://localhost:" + PORT });
    const url = new URL(req.url, `http://${req.headers.host}`);
    const route = api[`${req.method} ${url.pathname}`];
    if (route) {
      if (req.method !== "GET" && req.headers["x-studio"] !== "1") return json(403, { error: "Not allowed." });
      return json(200, (await route(req, url.searchParams)) ?? { ok: true });
    }
    if (req.method !== "GET") return json(404, { error: "Not found." });
    const p = decodeURIComponent(url.pathname);
    const [base, rel] = p.startsWith("/media/") ? [ROOT, p.slice(7)] : p.startsWith("/fonts/") ? [at("public/fonts"), p.slice(7)] : [at("app"), p === "/" ? "index.html" : p.slice(1)];
    const file = path.resolve(base, rel);
    const allowed = p.startsWith("/media/") ? [at("output"), at("drafts")] : [base];
    if (!allowed.some((d) => file.startsWith(d + path.sep)) || file.endsWith(".mjs") || !fs.existsSync(file) || !fs.statSync(file).isFile()) return json(404, { error: "Not found." });
    return sendFile(req, res, file);
  } catch (e) {
    if (!e.status) console.error(e);
    return json(e.status ?? 500, { error: e.status ? e.message : "Something went wrong. The black window has the details." });
  }
})
  .on("error", (e) => { console.log(e.code === "EADDRINUSE" ? `Already open: http://localhost:${PORT}` : e.message); process.exit(1); })
  .listen(PORT, "127.0.0.1", () => console.log(`Studio: http://localhost:${PORT}\nKeep this window open while you work.`));
