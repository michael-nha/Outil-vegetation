// Produit les livrables à partir des modules de src/ :
//  - livrables/Outil-vegetation.html : version autonome (double-clic, hors ligne), copie de dist/index.html (npm run build)
//  - livrables/outil_vegetation.jsx : fichier unique recomposé, pour un artifact React dans Claude
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SRC = path.join(ROOT, "src"), OUT = path.join(ROOT, "livrables");
fs.mkdirSync(OUT, { recursive: true });

// 1. HTML autonome
const dist = path.join(ROOT, "dist", "index.html");
if (fs.existsSync(dist)) { fs.copyFileSync(dist, path.join(OUT, "Outil-vegetation.html")); console.log("livrables/Outil-vegetation.html", (fs.statSync(dist).size / 1024).toFixed(0), "ko"); }

// 2. JSX unique : modules dans l'ordre de dépendance, imports locaux retirés, « export » retiré
const files = [];
(function walk(d) { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) walk(p); else if (/\.jsx?$/.test(f) && f !== "main.jsx") files.push(p); } })(SRC);
const resolveImp = (from, spec) => { const base = path.resolve(path.dirname(from), spec); for (const ext of [".js", ".jsx"]) if (fs.existsSync(base + ext)) return base + ext; return null; };
const deps = new Map(), hooks = new Set();
for (const f of files) {
  const t = fs.readFileSync(f, "utf8"), d = [];
  for (const m of t.matchAll(/^import\s+(?:React,\s*)?(?:\{([^}]*)\}\s+)?from\s+"([^"]+)";/gm)) {
    if (m[2] === "react") { (m[1] || "").split(",").map((s) => s.trim()).filter(Boolean).forEach((h) => hooks.add(h)); continue; }
    const r = resolveImp(f, m[2]); if (r) d.push(r);
  }
  deps.set(f, d);
}
const order = [], seen = new Set();
const visit = (f, stack = new Set()) => { if (seen.has(f)) return; if (stack.has(f)) return; stack.add(f); for (const d of deps.get(f) || []) visit(d, stack); seen.add(f); order.push(f); };
files.sort().forEach((f) => visit(f));
let out = `// Outil végétation — fichier unique recomposé automatiquement depuis src/ (ne pas modifier à la main : modifier les modules puis « npm run build »)\n`;
out += `import React, { ${[...hooks].sort().join(", ")} } from "react";\n`;
for (const f of order) {
  let t = fs.readFileSync(f, "utf8").replace(/^import[^\n]*\n/gm, "").replace(/^export (?!default)/gm, "");
  out += `\n// ===== ${path.relative(SRC, f)} =====\n` + t.trim() + "\n";
}
fs.writeFileSync(path.join(OUT, "outil_vegetation.jsx"), out);
console.log("livrables/outil_vegetation.jsx", out.split("\n").length, "lignes,", order.length, "modules");
