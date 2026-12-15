// Reading and changing the project's text files. Pure functions: text in, text out (tests/files.test.ts).

/** Rows of the first markdown table, without the header. */
export const tableRows = (md) => md.split("\n").filter((l) => /^\|.*\|\s*$/.test(l)).slice(2).map((l) => l.trim().slice(1, -1).split("|").map((c) => c.trim()));

/** The text after the "**Caption...:**" label in post.md, up to the next label. */
export const caption = (md) => (/^\*\*Caption[^\n]*?:\*\*[ \t]*\n?([\s\S]*?)(?=^\*\*[^*\n]+:\*\*|(?![\s\S]))/m.exec(md)?.[1] ?? "").trim();

const sections = (md) => md.split(/^(?=## )/m);
const parts = (s) => {
  const [, title, rest] = /^## ([^\n]*)\n([\s\S]*)$/.exec(s);
  const picture = /^\*\*Picture:\*\*[^\n]*\n/.exec(rest)?.[0] ?? "";
  return { title, picture, text: rest.slice(picture.length).trim() };
};

export const linkedinPosts = (md) =>
  sections(md).filter((s) => s.startsWith("## ")).map(parts).map(({ title, picture, text }) => ({
    title, picture: picture.replace("**Picture:**", "").trim(), text, characters: [...text].length, blanks: (text.match(/\[YOU/g) ?? []).length,
  }));

export const replacePost = (md, title, text) =>
  sections(md).map((s) => {
    if (!s.startsWith("## ") || parts(s).title !== title) return s;
    return `## ${title}\n${parts(s).picture}\n${text.trim()}\n\n`;
  }).join("").trimEnd() + "\n";

/** Adds an idea at the end of its kind; null when that kind doesn't exist. */
export const addIdea = (md, kind, idea) => {
  const all = sections(md);
  const i = all.findIndex((s) => s.startsWith(`## ${kind}\n`));
  if (!kind || i < 0) return null;
  all[i] = `${all[i].trimEnd()}\n- ${idea}\n\n`;
  return all.join("").trimEnd() + "\n";
};

const cells = (line) => [...line.matchAll(/(?:^|,)(?:"((?:[^"]|"")*)"|([^,]*))/g)].map((m) => (m[1] !== undefined ? m[1].replace(/""/g, '"') : m[2]));
export const parseCsv = (csv) => {
  const [head, ...rows] = csv.trim().split("\n").map(cells);
  return { head, rows };
};
export const csvRow = (head, row) =>
  head.map((h) => {
    const v = String(row[h] ?? "").replace(/[\r\n]+/g, " ").trim();
    return /[",]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
  }).join(",");
