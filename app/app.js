const $ = (s, el = document) => el.querySelector(s);
const main = $("#main");
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const inline = (s) => esc(s).replace(/`([^`]+)`/g, "<code>$1</code>").replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>").replace(/(^|[\s(])\*([^*\s][^*]*)\*/g, "$1<i>$2</i>").replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noreferrer">$1</a>');
let S;

const PAGES = {
  schedule: ["Schedule", () => ""],
  ready: ["Ready to post", () => S.ready.length],
  linkedin: ["LinkedIn", () => ""],
  videos: ["Videos", () => S.inbox.length],
  ideas: ["Ideas", () => ""],
  numbers: ["Numbers", () => ""],
  files: ["Scripts and notes", () => ""],
};

let timer;
const say = (text, bad) => {
  const n = $("#note");
  n.textContent = text;
  n.className = bad ? "bad" : "";
  clearTimeout(timer);
  timer = setTimeout(() => (n.textContent = ""), bad ? 8000 : 3000);
};
const call = async (method, url, data) => {
  const raw = data instanceof Blob;
  const r = await fetch(url, { method, headers: { "x-studio": "1" }, body: data === undefined ? undefined : raw ? data : JSON.stringify(data) }).catch(() => null);
  if (!r) throw new Error("The studio is closed. Open OPEN-STUDIO.cmd again.");
  const j = await r.json();
  if (!r.ok) throw new Error(j.error);
  return j;
};
const copy = async (text) => { await navigator.clipboard.writeText(text); say("Copied."); };
const reload = async () => { S = await call("GET", "/api/state"); show(); };

/** Markdown to HTML: what the project's own files use. Everything is escaped first. */
const md = (src) => {
  const out = [];
  const lines = src.split("\n");
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    const take = (re) => { const a = []; while (i < lines.length && re.test(lines[i])) a.push(lines[i++]); i--; return a; };
    const h = /^(#{1,4}) (.*)/.exec(l);
    if (/^\s*```/.test(l)) { const a = []; while (++i < lines.length && !/^\s*```/.test(lines[i])) a.push(lines[i]); out.push(`<pre>${esc(a.join("\n"))}</pre>`); }
    else if (h) out.push(`<h${Math.min(3, h[1].length + 1)}>${inline(h[2])}</h${Math.min(3, h[1].length + 1)}>`);
    else if (/^\|/.test(l)) {
      const rows = take(/^\|/).map((r) => r.trim().replace(/^\||\|$/g, "").split("|"));
      out.push(`<div class="wide"><table><tr>${rows[0].map((c) => `<th>${inline(c.trim())}</th>`).join("")}</tr>${rows.slice(2).map((r) => `<tr>${r.map((c) => `<td>${inline(c.trim())}</td>`).join("")}</tr>`).join("")}</table></div>`);
    }
    else if (/^\s*[-*] /.test(l)) out.push(`<ul>${take(/^\s*[-*] /).map((x) => `<li>${inline(x.replace(/^\s*[-*] /, ""))}</li>`).join("")}</ul>`);
    else if (/^\s*\d+\. /.test(l)) out.push(`<ol>${take(/^\s*\d+\. /).map((x) => `<li>${inline(x.replace(/^\s*\d+\. /, ""))}</li>`).join("")}</ol>`);
    else if (/^\s*>/.test(l)) out.push(`<blockquote>${take(/^\s*>/).map((x) => inline(x.replace(/^\s*> ?/, ""))).join("<br>")}</blockquote>`);
    else if (l.trim()) out.push(`<p>${inline(l)}</p>`);
  }
  return out.join("");
};

const media = (files) => `<div class="media">${files.map((f) => (/\.mp4$/i.test(f.url) ? `<video src="${esc(f.url)}" controls preload="metadata"></video>` : /\.png$|\.jpg$/i.test(f.url) ? `<img src="${esc(f.url)}" alt="${esc(f.name)}" loading="lazy">` : "")).join("")}</div>`;
const pdfs = (files) => files.filter((f) => /\.pdf$/i.test(f.url)).map((f) => `<a class="button" href="${esc(f.url)}" target="_blank">Open the LinkedIn PDF</a>`).join("");
const jobBox = () => (S.job ? `<div id="job"><p>${S.job.running ? `<b>Working:</b> ${esc(S.job.label)}. You can keep using the other pages.` : S.job.ok ? `<b>Done:</b> ${esc(S.job.label)}` : `<b class="bad">Didn't work:</b> ${esc(S.job.label)}`}</p>${S.job.log ? `<details ${S.job.ok === false ? "open" : ""}><summary>Details</summary><pre>${esc(S.job.log)}</pre></details>` : ""}</div>` : "");
const busy = () => (S.job?.running ? "disabled" : "");

const VIEWS = {
  schedule() {
    const today = new Date().toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }).replace(",", "").replace("Sept", "Sep");
    const blanks = S.linkedin.filter((p) => p.blanks).length;
    const todo = [S.ready.length && `<a href="#ready">${S.ready.length} ready to post</a>`, blanks && `<a href="#linkedin">${blanks} LinkedIn ${blanks === 1 ? "post needs" : "posts need"} your words</a>`, S.inbox.length && `<a href="#videos">${S.inbox.length} ${S.inbox.length === 1 ? "video" : "videos"} in the inbox</a>`].filter(Boolean);
    return `<h1>Schedule</h1>${todo.length ? `<p>${todo.join(" · ")}</p>` : ""}
      <div class="wide"><table><tr><th>Day</th><th>Instagram and TikTok</th><th>LinkedIn</th></tr>
      ${S.schedule.map((r) => `<tr class="${r[0] === today ? "today" : ""}"><td>${esc(r[0])}${r[0] === today ? " (today)" : ""}</td><td>${inline(r[1])}</td><td>${inline(r[2])}</td></tr>`).join("")}</table></div>
      <div class="row"><a class="button" href="#files/ideas/schedule.md">Change the schedule</a></div>`;
  },
  ready() {
    const one = (p, i, box) => `<section class="item"><h2>${esc(p.title)}</h2>${media(p.files)}
      ${p.caption ? `<h3>Caption</h3><div class="text">${esc(p.caption)}</div>` : ""}
      <div class="row">${p.caption ? `<button class="main" data-do="caption" data-box="${box}" data-i="${i}">Copy caption</button>` : ""}<button data-do="folder" data-box="${box}" data-name="${esc(p.name)}">Open folder</button>${pdfs(p.files)}<button data-do="move" data-to="${box === "ready" ? "posted" : "to-post"}" data-name="${esc(p.name)}">${box === "ready" ? "Mark as posted" : "Move back"}</button></div>
      <details><summary>Sound, pinned comment and other notes</summary>${md(p.post.replace(/^# .*\n/, ""))}</details></section>`;
    return `<h1>Ready to post</h1>${S.ready.length ? S.ready.map((p, i) => one(p, i, "ready")).join("") : "<p>Nothing is waiting. Finished pieces show up here.</p>"}
      ${S.posted.length ? `<details><summary>Already posted (${S.posted.length})</summary>${S.posted.map((p, i) => one(p, i, "posted")).join("")}</details>` : ""}`;
  },
  linkedin: () => `<h1>LinkedIn</h1><p>Replace each <b>[YOU: ...]</b> with your own words. Aim for 600 to 1,000 characters.</p>
    ${S.linkedin.map((p, i) => `<section class="item"><h2>${esc(p.title)}</h2><p class="soft">Picture: ${inline(p.picture)}</p>
      <label>Post<textarea rows="14" data-post="${i}">${esc(p.text)}</textarea></label><p class="soft" id="count-${i}"></p>
      <div class="row"><button class="main" data-do="savepost" data-i="${i}">Save</button><button data-do="copypost" data-i="${i}">Copy post</button></div></section>`).join("")}`,
  videos: () => `<h1>Videos</h1>${jobBox()}
    <div id="drop"><label>Add a video you filmed<input type="file" id="file" accept="video/*"></label><p class="soft" style="margin:8px 0 0">Or drop it here. It stays on this computer.</p></div>
    <h2>Inbox</h2>${S.inbox.length ? S.inbox.map((v, i) => `<section class="item"><h3 style="margin-top:0">${esc(v.name)} <span class="soft">${v.mb} MB</span></h3>
      <form data-form="edit" data-file="${esc(v.name)}"><div class="fields"><label>Short name<input name="name" required pattern="[a-z0-9][a-z0-9\\-]*" placeholder="read-the-error" title="Small letters, numbers and dashes"></label>
      <label>You speak<select name="lang"><option value="en">English</option><option value="ar">Arabic</option><option value="auto">Not sure</option></select></label><label class="check"><input type="checkbox" name="sound"> For a trending sound</label></div>
      <div class="row"><button class="main" ${busy()}>Make the first cut</button></div></form></section>`).join("") : "<p>No videos waiting.</p>"}
    <h2>Drafts</h2><p>The first cut removes silences. For bad takes, a title and code on screen, ask Claude to finish the edit.</p>
    ${S.drafts.map((d) => `<section class="item"><h3 style="margin-top:0">${esc(d.name)}</h3>${media([d.video, d.cover].filter(Boolean).map((url) => ({ url, name: d.name })))}
      <div class="row"><button data-do="render" data-name="${esc(d.name)}" ${busy()}>Make a new version</button>${d.parts.includes("edit") ? `<button data-do="ask" data-name="${esc(d.name)}">Copy the request for Claude</button>` : ""}<button data-do="folder" data-box="drafts" data-name="${esc(d.name)}">Open folder</button>${pdfs(d.pdf ? [{ url: d.pdf }] : [])}</div></section>`).join("")}`,
  ideas: () => `<h1>Ideas</h1><form data-form="idea"><label>New idea<input name="text" required maxlength="300" autocomplete="off"></label>
      <div class="row"><label style="flex:0 1 280px">Kind<select name="kind">${S.ideaKinds.map((k) => `<option>${esc(k)}</option>`).join("")}</select></label><button class="main" style="align-self:end">Add idea</button></div></form>
    <div id="backlog"><p>Loading…</p></div><h2>Tech news</h2>${jobBox()}<p>Reads Hacker News, DEV, GitHub and Lobsters for the last 7 days.</p>
    <div class="row"><button data-do="trends" ${busy()}>Get this week's news</button>${S.docs.filter((d) => d.group === "Trends").slice(-1).map((d) => `<a class="button" href="#files/${esc(d.file)}">Read ${esc(d.title)}</a>`).join("")}</div>`,
  numbers: () => `<h1>Numbers</h1><form data-form="numbers"><div class="fields">${S.numbers.head.map((h) => {
      const label = h.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());
      if (h === "platform") return `<label>${label}<select name="${h}"><option>Instagram</option><option>TikTok</option><option>LinkedIn</option></select></label>`;
      const type = h === "date" ? "date" : /^(date|piece|format|opening line|kind|link)$/.test(h) ? "text" : "number";
      return `<label>${esc(label)}<input name="${esc(h)}" type="${type}" ${type === "number" ? 'min="0" step="any"' : ""} ${/^(date|piece)$/.test(h) ? "required" : ""}></label>`;
    }).join("")}</div><div class="row"><button class="main">Add numbers</button></div></form>
    ${S.numbers.rows.length ? `<div class="wide"><table><tr>${S.numbers.head.map((h) => `<th>${esc(h.replace(/_/g, " "))}</th>`).join("")}</tr>${[...S.numbers.rows].reverse().map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</table></div>` : "<p>No numbers yet. Add a piece about a week after posting it.</p>"}`,
  files: () => `<h1>Scripts and notes</h1>${[...new Set(S.docs.map((d) => d.group))].map((g) => `<h2>${esc(g)}</h2><ul>${S.docs.filter((d) => d.group === g).map((d) => `<li><a href="#files/${esc(d.file)}">${esc(d.title)}</a></li>`).join("")}</ul>`).join("")}`,
};

let dirty = false;
const openDoc = async (file) => {
  const { text } = await call("GET", `/api/doc?file=${encodeURIComponent(file)}`);
  const view = () => {
    main.innerHTML = `<p><a href="#files">All scripts and notes</a></p><div class="row"><button id="change">Edit</button></div><article>${md(text)}</article>`;
    $("#change").onclick = () => {
      main.innerHTML = `<h1>Edit ${esc(file)}</h1><label>Text<textarea id="doc" rows="26">${esc(text)}</textarea></label><div class="row"><button class="main" id="save">Save</button><button id="cancel">Cancel</button></div>`;
      $("#doc").focus();
      $("#cancel").onclick = () => { dirty = false; view(); };
      $("#save").onclick = () => attempt(async () => { await call("PUT", "/api/doc", { file, before: text, text: $("#doc").value }); dirty = false; say("Saved."); S = await call("GET", "/api/state"); await openDoc(file); });
    };
  };
  view();
};

const attempt = async (fn) => { try { await fn(); } catch (e) { say(e.message, true); } };
const count = (i) => {
  const t = $(`[data-post="${i}"]`).value.trim();
  const n = [...t].length, blanks = (t.match(/\[YOU/g) ?? []).length;
  $(`#count-${i}`).textContent = `${n} characters${n < 600 ? ", a little short" : n > 1000 ? ", a little long" : ""}${blanks ? ` · ${blanks} blank${blanks > 1 ? "s" : ""} left` : " · no blanks left"}`;
};
const show = () => {
  const [page, ...rest] = decodeURIComponent(location.hash.slice(1) || "schedule").split("/");
  const key = VIEWS[page] ? page : "schedule";
  dirty = false;
  $("#links").innerHTML = Object.entries(PAGES).map(([k, [label, n]]) => `<a href="#${k}" ${k === key ? 'aria-current="page"' : ""}>${label}<span>${n() || ""}</span></a>`).join("");
  document.title = `${PAGES[key][0]} · wouroud-dev`;
  if (key === "files" && rest.length) return void attempt(() => openDoc(rest.join("/")));
  main.innerHTML = VIEWS[key]();
  if (key === "linkedin") S.linkedin.forEach((_, i) => count(i));
  if (key === "ideas") attempt(async () => { const { text } = await call("GET", "/api/doc?file=ideas/backlog.md"); if ($("#backlog")) $("#backlog").innerHTML = md(text.replace(/^# .*\n/, "")); });
  if (key === "numbers") $('[name="date"]').value = new Date().toLocaleDateString("en-CA");
  if (S.job?.running) watch();
};

let watching = false;
const watch = async () => {
  if (watching) return;
  watching = true;
  try {
    while (S.job?.running) {
      await new Promise((r) => setTimeout(r, 1500));
      S.job = (await call("GET", "/api/job")).job;
    }
    say(S.job.ok ? `Done: ${S.job.label}` : `Didn't work: ${S.job.label}`, !S.job.ok);
    const fresh = await call("GET", "/api/state");
    S = fresh;
    if (!dirty && /^#(videos|ideas)$/.test(location.hash)) show();
  } catch (e) { say(e.message, true); } finally { watching = false; }
};

const ACTIONS = {
  caption: (d) => copy((d.box === "ready" ? S.ready : S.posted)[d.i].caption),
  folder: (d) => call("POST", "/api/open", { box: d.box, name: d.name }),
  move: async (d) => { await call("POST", "/api/move", { name: d.name, to: d.to }); say(d.to === "posted" ? "Marked as posted." : "Moved back."); await reload(); },
  copypost: async (d) => { const t = $(`[data-post="${d.i}"]`).value.trim(); await copy(t); if (t.includes("[YOU")) say("Copied, but it still has blanks to fill.", true); },
  savepost: async (d) => {
    const p = S.linkedin[d.i], text = $(`[data-post="${d.i}"]`).value.trim();
    await call("PUT", "/api/linkedin", { title: p.title, before: p.text, text });
    p.text = text; p.blanks = (text.match(/\[YOU/g) ?? []).length;
    dirty = S.linkedin.some((x, i) => $(`[data-post="${i}"]`).value.trim() !== x.text);
    say("Saved.");
  },
  render: async (d) => { await call("POST", "/api/render", { name: d.name }); await reload(); },
  trends: async () => { await call("POST", "/api/trends"); await reload(); },
  ask: (d) => copy(`Finish the edit of drafts/${d.name} with the dev-edit skill. It's about: `),
};
const upload = (f) => attempt(async () => {
  if (!f) return;
  say(`Adding ${f.name}…`);
  await call("POST", `/api/upload?name=${encodeURIComponent(f.name)}`, f);
  say("Added to the inbox.");
  await reload();
});

document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-do]");
  if (b) attempt(() => ACTIONS[b.dataset.do](b.dataset));
});
document.addEventListener("submit", (e) => {
  e.preventDefault();
  const f = e.target, data = Object.fromEntries(new FormData(f));
  attempt(async () => {
    if (f.dataset.form === "edit") await call("POST", "/api/edit", { ...data, sound: data.sound === "on", file: f.dataset.file });
    else await call("POST", `/api/${f.dataset.form}`, data);
    if (f.dataset.form !== "edit") say("Added.");
    await reload();
  });
});
document.addEventListener("input", (e) => {
  if (e.target.matches("textarea")) dirty = true;
  if (e.target.dataset.post) count(e.target.dataset.post);
});
document.addEventListener("change", (e) => { if (e.target.id === "file") upload(e.target.files[0]); });
for (const type of ["dragover", "dragleave", "drop"]) document.addEventListener(type, (e) => {
  e.preventDefault();
  const zone = $("#drop");
  zone?.classList.toggle("over", type === "dragover" && zone.contains(e.target));
  if (type === "drop" && zone?.contains(e.target)) upload(e.dataTransfer.files[0]);
});
let here = location.hash;
addEventListener("hashchange", () => {
  if (location.hash === here) return;
  if (dirty && !confirm("You have changes that aren't saved. Leave without saving?")) { location.hash = here; return; }
  here = location.hash;
  attempt(reload);
  main.focus();
  scrollTo(0, 0);
});
addEventListener("beforeunload", (e) => { if (dirty) e.preventDefault(); });
attempt(reload);
