import React, { useEffect, useRef, useState } from "react";
import { SURFACES } from "../physique/sols.js";
import { cellKey, geomArbre, geomArbuste, inRect } from "../physique/scene.js";

/* ---------- plan 2D : édition de la scène ----------
   Outils : select (choisir, déplacer), arbre, arbuste, peindre (revêtement), fosse, compaction (rectangles glissés),
   gomme, coupe (place la ligne de coupe). */
export function Plan2D({ scene, edit, tool, brush, sel, setSel, coupe, setCoupe, size = 520 }) {
  const ref = useRef(null), drag = useRef(null), [rect, setRect] = useState(null);
  const { extent: E, cell } = scene.grid, sc = size / (2 * E);
  const w2s = (x, y) => [(x + E) * sc, (E - y) * sc], s2w = (px, py) => [px / sc - E, E - py / sc];
  const snap = (v) => Math.round(v / cell) * cell;
  useEffect(() => {
    const ctx = ref.current.getContext("2d"); ctx.clearRect(0, 0, size, size);
    ctx.fillStyle = (SURFACES[scene.bg] || SURFACES.enrobe).col; ctx.fillRect(0, 0, size, size);
    for (const k in scene.cells) { const [i, j] = k.split("_").map(Number), x = -E + i * cell, y = -E + (j + 1) * cell, [sx, sy] = w2s(x, y); ctx.fillStyle = (SURFACES[scene.cells[k]] || {}).col || "#888"; ctx.fillRect(sx, sy, cell * sc + 0.5, cell * sc + 0.5); }
    ctx.strokeStyle = "rgba(15,23,42,0.25)"; ctx.lineWidth = 1;
    for (let g = -E; g <= E + 1e-6; g += cell) { const [a] = w2s(g, 0), [, b] = w2s(0, g); ctx.beginPath(); ctx.moveTo(a, 0); ctx.lineTo(a, size); ctx.moveTo(0, b); ctx.lineTo(size, b); ctx.stroke(); }
    const isSel = (t, i) => sel && sel.type === t && sel.index === i;
    const rectPath = (r) => { const [ax, ay] = w2s(Math.min(r.x1, r.x2), Math.max(r.y1, r.y2)), [bx, by] = w2s(Math.max(r.x1, r.x2), Math.min(r.y1, r.y2)); return [ax, ay, bx - ax, by - ay]; };
    scene.fosses.forEach((f, i) => { const [x, y, w, h] = rectPath(f); ctx.setLineDash([6, 4]); ctx.strokeStyle = isSel("fosses", i) ? "#38bdf8" : "#f59e0b"; ctx.lineWidth = isSel("fosses", i) ? 3 : 2; ctx.strokeRect(x, y, w, h); ctx.setLineDash([]); ctx.fillStyle = "#f59e0b"; ctx.font = "10px ui-monospace"; ctx.textAlign = "left"; ctx.fillText(`F${i + 1} · ${f.prof} m`, x + 3, y + 12); });
    scene.compactions.forEach((c, i) => { const [x, y, w, h] = rectPath(c); ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); ctx.strokeStyle = "rgba(244,63,94,0.55)"; ctx.lineWidth = 1; for (let d = -h; d < w; d += 8) { ctx.beginPath(); ctx.moveTo(x + d, y + h); ctx.lineTo(x + d + h, y); ctx.stroke(); } ctx.restore(); ctx.strokeStyle = isSel("compactions", i) ? "#38bdf8" : "#f43f5e"; ctx.lineWidth = isSel("compactions", i) ? 3 : 1.5; ctx.strokeRect(x, y, w, h); ctx.fillStyle = "#fda4af"; ctx.font = "10px ui-monospace"; ctx.fillText(`C${i + 1} · ${c.da}`, x + 3, y + h - 4); });
    const veg = (x, y, rc, col, tag, s) => { const [sx, sy] = w2s(x, y); ctx.globalAlpha = 0.35; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(sx, sy, rc * sc, 0, 7); ctx.fill(); ctx.globalAlpha = 1; ctx.strokeStyle = s ? "#38bdf8" : col; ctx.lineWidth = s ? 3 : 1.5; ctx.beginPath(); ctx.arc(sx, sy, rc * sc, 0, 7); ctx.stroke(); ctx.fillStyle = "#3f2a16"; ctx.beginPath(); ctx.arc(sx, sy, 3, 0, 7); ctx.fill(); ctx.fillStyle = "#e2e8f0"; ctx.font = "10px ui-monospace"; ctx.textAlign = "center"; ctx.fillText(tag, sx, sy - rc * sc - 3); };
    scene.arbres.forEach((a, i) => veg(a.x, a.y, geomArbre(a, scene).rc, "#22c55e", "A" + (i + 1), isSel("arbres", i)));
    scene.arbustes.forEach((b, i) => veg(b.x, b.y, geomArbuste(b).rc, "#a3e635", "B" + (i + 1), isSel("arbustes", i)));
    // ligne de coupe
    ctx.strokeStyle = "#e879f9"; ctx.setLineDash([8, 5]); ctx.lineWidth = 1.5; ctx.beginPath();
    if (coupe.axe === "x") { const [, y] = w2s(0, coupe.pos); ctx.moveTo(0, y); ctx.lineTo(size, y); } else { const [x] = w2s(coupe.pos, 0); ctx.moveTo(x, 0); ctx.lineTo(x, size); }
    ctx.stroke(); ctx.setLineDash([]);
    if (rect) { const [x, y, w, h] = rectPath(rect); ctx.strokeStyle = "#e2e8f0"; ctx.setLineDash([3, 3]); ctx.strokeRect(x, y, w, h); ctx.setLineDash([]); }
    ctx.fillStyle = "#e2e8f0"; ctx.font = "11px ui-sans-serif"; ctx.textAlign = "center"; ctx.fillText("N", size / 2, 12);
    // échelle
    ctx.fillStyle = "#0f172a"; ctx.fillRect(8, size - 16, sc * 2, 4); ctx.font = "10px ui-sans-serif"; ctx.textAlign = "left"; ctx.fillText("2 m", 10 + sc * 2, size - 11);
  });
  const pos = (e) => { const r = ref.current.getBoundingClientRect(); return s2w((e.clientX - r.left) * size / r.width, (e.clientY - r.top) * size / r.height); };
  const pick = (x, y) => {
    for (let i = scene.arbres.length - 1; i >= 0; i--) { const a = scene.arbres[i]; if (Math.hypot(a.x - x, a.y - y) < Math.max(0.6, cell)) return { type: "arbres", index: i }; }
    for (let i = scene.arbustes.length - 1; i >= 0; i--) { const b = scene.arbustes[i]; if (Math.hypot(b.x - x, b.y - y) < Math.max(0.5, cell)) return { type: "arbustes", index: i }; }
    for (let i = scene.compactions.length - 1; i >= 0; i--) if (inRect(scene.compactions[i], x, y)) return { type: "compactions", index: i };
    for (let i = scene.fosses.length - 1; i >= 0; i--) if (inRect(scene.fosses[i], x, y)) return { type: "fosses", index: i };
    return null;
  };
  const paint = (x, y, surf) => { if (Math.abs(x) > E || Math.abs(y) > E) return; const k = cellKey(scene, x, y); const cur = scene.cells[k] || scene.bg; if (cur === surf) return; edit((s) => { if (surf === s.bg) delete s.cells[k]; else s.cells[k] = surf; }, false); };
  const down = (e) => {
    const [x, y] = pos(e); e.currentTarget.setPointerCapture(e.pointerId);
    if (tool === "select") { const p = pick(x, y); setSel(p); if (p && (p.type === "arbres" || p.type === "arbustes")) { edit(() => {}, true); drag.current = { move: p }; } return; }
    if (tool === "arbre") { edit((s) => { s.arbres.push({ ...brush.arbre, x: snap(x * 2) / 2, y: snap(y * 2) / 2 }); }); setSel({ type: "arbres", index: scene.arbres.length }); return; }
    if (tool === "arbuste") { edit((s) => { s.arbustes.push({ ...brush.arbuste, x: snap(x * 2) / 2, y: snap(y * 2) / 2 }); }); setSel({ type: "arbustes", index: scene.arbustes.length }); return; }
    if (tool === "peindre") { edit(() => {}, true); drag.current = { paint: true }; paint(x, y, brush.surf); return; }
    if (tool === "fosse" || tool === "compaction") { drag.current = { rect: true }; setRect({ x1: snap(x), y1: snap(y), x2: snap(x), y2: snap(y) }); return; }
    if (tool === "gomme") { const p = pick(x, y); if (p) { edit((s) => { s[p.type].splice(p.index, 1); }); setSel(null); } else paint(x, y, scene.bg); return; }
    if (tool === "coupe") setCoupe({ ...coupe, pos: Math.round((coupe.axe === "x" ? y : x) / cell) * cell + cell / 2 });
  };
  const move = (e) => {
    if (!drag.current) return; const [x, y] = pos(e);
    if (drag.current.move) { const p = drag.current.move; edit((s) => { const o = s[p.type][p.index]; o.x = Math.max(-E, Math.min(E, Math.round(x * 4) / 4)); o.y = Math.max(-E, Math.min(E, Math.round(y * 4) / 4)); }, false); }
    else if (drag.current.paint) paint(x, y, brush.surf);
    else if (drag.current.rect) setRect((r) => ({ ...r, x2: snap(x), y2: snap(y) }));
  };
  const up = () => {
    if (drag.current && drag.current.rect && rect && rect.x1 !== rect.x2 && rect.y1 !== rect.y2) {
      const r = { x1: Math.min(rect.x1, rect.x2), y1: Math.min(rect.y1, rect.y2), x2: Math.max(rect.x1, rect.x2), y2: Math.max(rect.y1, rect.y2) };
      if (tool === "fosse") { edit((s) => { s.fosses.push({ ...r, prof: brush.fosse.prof, substrat: brush.fosse.substrat }); }); setSel({ type: "fosses", index: scene.fosses.length }); }
      else { edit((s) => { s.compactions.push({ ...r, z1: 0, z2: brush.compaction.z2, da: brush.compaction.da }); }); setSel({ type: "compactions", index: scene.compactions.length }); }
    }
    drag.current = null; setRect(null);
  };
  return <canvas ref={ref} width={size} height={size} onPointerDown={down} onPointerMove={move} onPointerUp={up}
    className="rounded-lg border border-slate-700 touch-none w-full" style={{ maxWidth: size, aspectRatio: "1 / 1", cursor: tool === "select" ? "default" : "crosshair" }} data-testid="plan2d" />;
}
