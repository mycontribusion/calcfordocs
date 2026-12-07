import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..");
const dist = join(root, "build");
const calcinfoPath = join(root, "src", "calculators", "calcinfo.json");

const calcinfo = JSON.parse(readFileSync(calcinfoPath, "utf8"));
const template = readFileSync(join(dist, "index.html"), "utf8");

const BASE = "https://calcfordocs.vercel.app";
const AMP = "&" + "amp;";
const LT = "&" + "lt;";
const GT = "&" + "gt;";
const QUOT = "&" + "quot;";

for (const calc of calcinfo) {
  const title = calc.name + " – CalcForDocs";
  const desc = calc.description || "Clinical calculators for doctors";
  const url = BASE + "/calc/" + calc.id;
  const keywords = (calc.keywords || []).join(", ");

  let html = template.replace(/<title>.*?<\/title>/, "<title>" + escapeHtml(title) + "</title>");

  if (/<meta\s+name="description"[^>]*>/i.test(html)) {
    html = html.replace(/<meta\s+name="description"[^>]*>/i, '<meta name="description" content="' + escapeAttr(desc) + '" />');
  } else {
    html = html.replace("</head>", '  <meta name="description" content="' + escapeAttr(desc) + '" />\n</head>');
  }

  if (/<link\s+rel="canonical"[^>]*>/i.test(html)) {
    html = html.replace(/<link\s+rel="canonical"[^>]*>/i, '<link rel="canonical" href="' + url + '" />');
  } else {
    html = html.replace("</head>", '  <link rel="canonical" href="' + url + '" />\n</head>');
  }

  // Replace existing OG tags (don't duplicate) so social previews stay correct
  html = html.replace(/<meta property="og:title"[^>]*>/i, '<meta property="og:title" content="' + escapeAttr(title) + '" />');
  html = html.replace(/<meta property="og:description"[^>]*>/i, '<meta property="og:description" content="' + escapeAttr(desc) + '" />');
  html = html.replace(/<meta property="og:url"[^>]*>/i, '<meta property="og:url" content="' + url + '" />');
  html = html.replace(/<meta property="og:type"[^>]*>/i, '<meta property="og:type" content="website" />');
  // Twitter card tags
  html = html.replace(/<meta property="twitter:title"[^>]*>/i, '<meta property="twitter:title" content="' + escapeAttr(title) + '" />');
  html = html.replace(/<meta property="twitter:description"[^>]*>/i, '<meta property="twitter:description" content="' + escapeAttr(desc) + '" />');
  html = html.replace(/<meta property="twitter:url"[^>]*>/i, '<meta property="twitter:url" content="' + url + '" />');
  if (keywords) {
    if (/<meta name="keywords"[^>]*>/i.test(html)) {
      html = html.replace(/<meta name="keywords"[^>]*>/i, '<meta name="keywords" content="' + escapeAttr(keywords) + '" />');
    } else {
      html = html.replace("</head>", '  <meta name="keywords" content="' + escapeAttr(keywords) + '" />\n</head>');
    }
  }

  const bodyContent = '<div id="root"><main><h1>' + escapeHtml(calc.name) + "</h1><p>" + escapeHtml(desc) + "</p></main></div>";
  html = html.replace(/<div id="root"><\/div>/, bodyContent);
  html = html.replace(/<div id="root"\s*\/>/, bodyContent);

  const outDir = join(dist, "calc", calc.id);
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, "index.html"), html, "utf8");
  console.log("Pre-rendered: /calc/" + calc.id);
}

console.log("Done. Generated " + calcinfo.length + " static pages.");

function escapeHtml(s) {
  return String(s).replace(/&/g, AMP).replace(/</g, LT).replace(/>/g, GT);
}

function escapeAttr(s) {
  return String(s)
    .replace(/&/g, AMP)
    .replace(/\u0022/g, QUOT)
    .replace(/</g, LT)
    .replace(/>/g, GT);
}
