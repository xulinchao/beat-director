import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repositoryRoot = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const input = path.resolve(process.argv[2] || path.join(repositoryRoot, "docs", "reports", "migration-report.zh-CN.md"));
const output = path.resolve(process.argv[3] || input.replace(/\.md$/i, ".html"));

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll("\"", "&quot;");
}

function inline(value) {
  return escapeHtml(value)
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, "<a href=\"$2\">$1</a>");
}

function slug(value) {
  return value.toLowerCase().replace(/[^\p{Letter}\p{Number}]+/gu, "-").replace(/^-|-$/g, "");
}

function renderMarkdown(markdown) {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const html = [];
  let inCode = false;
  let code = [];
  let list = null;

  const closeList = () => {
    if (list) html.push(`</${list}>`);
    list = null;
  };

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    if (line.startsWith("```")) {
      closeList();
      if (inCode) {
        html.push(`<pre><code>${escapeHtml(code.join("\n"))}</code></pre>`);
        code = [];
        inCode = false;
      } else {
        inCode = true;
      }
      continue;
    }
    if (inCode) {
      code.push(line);
      continue;
    }
    const heading = line.match(/^(#{1,3})\s+(.+)$/);
    if (heading) {
      closeList();
      const level = heading[1].length;
      const text = heading[2];
      html.push(`<h${level} id="${slug(text)}">${inline(text)}</h${level}>`);
      continue;
    }
    if (line.includes("|") && lines[index + 1]?.match(/^\s*\|?[\s:|-]+\|/)) {
      closeList();
      const tableLines = [line];
      index += 2;
      while (index < lines.length && lines[index].includes("|") && lines[index].trim()) {
        tableLines.push(lines[index]);
        index += 1;
      }
      index -= 1;
      const rows = tableLines.map((row) => row.trim().replace(/^\||\|$/g, "").split("|").map((cell) => cell.trim()));
      html.push("<div class=\"table-wrap\"><table><thead><tr>");
      for (const cell of rows[0]) html.push(`<th>${inline(cell)}</th>`);
      html.push("</tr></thead><tbody>");
      for (const row of rows.slice(1)) {
        html.push("<tr>");
        for (const cell of row) html.push(`<td>${inline(cell)}</td>`);
        html.push("</tr>");
      }
      html.push("</tbody></table></div>");
      continue;
    }
    const bullet = line.match(/^\s*[-*]\s+(.+)$/);
    const ordered = line.match(/^\s*\d+\.\s+(.+)$/);
    if (bullet || ordered) {
      const type = bullet ? "ul" : "ol";
      if (list !== type) {
        closeList();
        html.push(`<${type}>`);
        list = type;
      }
      html.push(`<li>${inline((bullet || ordered)[1])}</li>`);
      continue;
    }
    if (line.startsWith("> ")) {
      closeList();
      html.push(`<blockquote>${inline(line.slice(2))}</blockquote>`);
      continue;
    }
    if (!line.trim()) {
      closeList();
      continue;
    }
    closeList();
    html.push(`<p>${inline(line)}</p>`);
  }
  closeList();
  return html.join("\n");
}

const markdown = fs.readFileSync(input, "utf8");
const title = markdown.match(/^#\s+(.+)$/m)?.[1] || "BeatDirector 报告";
const nav = [...markdown.matchAll(/^##\s+(.+)$/gm)]
  .map((match) => `<a href="#${slug(match[1])}">${inline(match[1])}</a>`)
  .join("\n");
const body = renderMarkdown(markdown);
const document = `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(title)}</title>
  <style>
    :root { --bg:#f3f0e8; --paper:#fcfaf4; --ink:#202722; --muted:#657068; --green:#315c4c; --orange:#c56b3e; --line:#d9d3c5; }
    * { box-sizing:border-box; }
    html { scroll-behavior:smooth; }
    body { margin:0; color:var(--ink); background:var(--bg); font:16px/1.75 "Microsoft YaHei","Source Han Sans SC",sans-serif; }
    .layout { display:grid; grid-template-columns:250px minmax(0,920px); gap:44px; width:min(1240px,calc(100% - 40px)); margin:0 auto; padding:42px 0 80px; }
    aside { position:sticky; top:24px; align-self:start; padding:24px; border:1px solid var(--line); border-radius:14px; background:rgba(252,250,244,.92); }
    .brand { margin-bottom:18px; color:var(--green); font-weight:800; letter-spacing:.04em; }
    nav { display:grid; gap:8px; }
    nav a { padding:7px 10px; color:var(--muted); border-radius:7px; text-decoration:none; }
    nav a:hover { color:var(--green); background:#e7ece7; }
    main { padding:38px 52px 60px; border:1px solid var(--line); border-radius:18px; background:var(--paper); box-shadow:0 22px 70px rgba(32,39,34,.08); }
    h1 { margin:0 0 28px; color:var(--green); font-size:clamp(34px,5vw,58px); line-height:1.12; }
    h2 { margin:50px 0 18px; padding-top:6px; border-top:3px solid var(--green); color:var(--green); font-size:28px; }
    h3 { margin:30px 0 12px; color:#3e4c44; font-size:21px; }
    p { margin:11px 0; }
    ul,ol { padding-left:24px; }
    li { margin:6px 0; }
    code { padding:.12em .38em; border-radius:5px; color:#8b3f28; background:#eee7da; font-family:"JetBrains Mono",Consolas,monospace; }
    pre { overflow:auto; padding:22px; border-radius:12px; color:#edf3ee; background:#18221d; line-height:1.55; }
    pre code { padding:0; color:inherit; background:none; }
    blockquote { margin:18px 0; padding:14px 18px; border-left:4px solid var(--orange); background:#f4ebe2; }
    .table-wrap { overflow:auto; margin:20px 0; }
    table { width:100%; border-collapse:collapse; font-size:14px; }
    th,td { padding:12px 14px; border:1px solid var(--line); text-align:left; vertical-align:top; }
    th { color:#fff; background:var(--green); }
    tr:nth-child(even) td { background:#f6f2e9; }
    a { color:var(--green); }
    @media (max-width:900px) { .layout { display:block; width:min(100% - 24px,920px); padding-top:12px; } aside { position:static; margin-bottom:12px; } nav { grid-template-columns:repeat(2,minmax(0,1fr)); } main { padding:28px 22px 50px; } }
  </style>
</head>
<body>
  <div class="layout">
    <aside><div class="brand">BEATDIRECTOR</div><nav>${nav}</nav></aside>
    <main>${body}</main>
  </div>
</body>
</html>
`;
fs.mkdirSync(path.dirname(output), { recursive: true });
fs.writeFileSync(output, document, "utf8");
console.log(`Generated ${output}`);
