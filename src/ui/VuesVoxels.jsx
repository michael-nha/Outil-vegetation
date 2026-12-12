import React, { useEffect, useMemo, useRef, useState } from "react";
import { SOLS, SURFACES } from "../physique/sols.js";

const DEG = Math.PI / 180;
const FEU = [63, 143, 74], AIR_BG = "#0b1220";
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const rgb = (c, f = 1) => `rgb(${Math.round(c[0] * f)},${Math.round(c[1] * f)},${Math.round(c[2] * f)})`;
/* couleur d'un voxel ; sol compacté au-delà du seuil racinaire : teinte rouge */
function couleur(vx, v) {
  const m = vx.mats[vx.mat[v]]; if (!m || m.kind === "air") return null;
  if (m.kind === "feuillage") return FEU;
  let c = hex(m.col || "#888888");
  if (m.kind === "sol" && SOLS[m.id] && vx.da[v] > SOLS[m.id].daRac) c = [Math.min(255, c[0] * 0.6 + 150), c[1] * 0.55, c[2] * 0.55];
  return c;
}

/* ---------- coupe verticale à travers les voxels ---------- */
export function Coupe({ vx, coupe, width = 520, height = 300 }) {
  const ref = useRef(null);
  useEffect(() => {
    const ctx = ref.current.getContext("2d"), { nx, ny, nz, nzs, cell, E, prof, idx, zc, dzk } = vx;
    ctx.fillStyle = AIR_BG; ctx.fillRect(0, 0, width, height);
    const Ht = zc(nz - 1) + vx.dza / 2, sx = width / (2 * E), sz = Math.min(sx * 1.6, (height - 18) / (Ht + prof));
    const z0 = 6 + Ht * sz; // pixel du niveau 0
    const n = coupe.axe === "x" ? nx : ny, fixe = Math.max(0, Math.min((coupe.axe === "x" ? ny : nx) - 1, Math.floor((coupe.pos + E) / cell)));
    for (let a = 0; a < n; a++) for (let k = 0; k < nz; k++) {
      const v = coupe.axe === "x" ? idx(a, fixe, k) : idx(fixe, a, k), c = couleur(vx, v); if (!c) continue;
      const m = vx.mats[vx.mat[v]], top = zc(k) + dzk(k) / 2;
      ctx.globalAlpha = m.kind === "feuillage" ? Math.min(1, 0.35 + vx.lad[v] / 3) : 1;
      ctx.fillStyle = rgb(c); ctx.fillRect(a * cell * sx, z0 - top * sz, cell * sx + 0.6, dzk(k) * sz + 0.6);
    }
    ctx.globalAlpha = 1;
    ctx.strokeStyle = "#e2e8f0"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, z0); ctx.lineTo(width, z0); ctx.stroke();
    ctx.fillStyle = "#94a3b8"; ctx.font = "10px ui-sans-serif"; ctx.textAlign = "left";
    for (let d = 0.5; d <= prof + 1e-6; d += 0.5) { const y = z0 + d * sz; ctx.fillRect(0, y, 5, 1); ctx.fillText(`−${String(d).replace(".", ",")} m`, 7, y + 3); }
    for (let h = 2; h < Ht; h += 2) { const y = z0 - h * sz; ctx.fillRect(0, y, 5, 1); ctx.fillText(`${h} m`, 7, y + 3); }
    ctx.textAlign = "right"; ctx.fillText(`coupe ${coupe.axe === "x" ? "ouest → est, y" : "sud → nord, x"} = ${coupe.pos.toFixed(2).replace(".", ",")} m`, width - 6, height - 5);
  });
  return <canvas ref={ref} width={width} height={height} className="rounded-lg border border-slate-700 w-full" style={{ maxWidth: width }} data-testid="coupe" />;
}

/* ---------- vue 3D en voxels (faces visibles, tri par profondeur) ----------
   « Écorché » : retire le sous-sol du côté sud de la ligne de coupe (axe x) ou ouest (axe y) pour voir fosses et couches. */
export function Vue3D({ vx, coupe, ecorche, size = 520 }) {
  const ref = useRef(null), cam = useRef({ yaw: -35, pitch: 30, zoom: 1 }), drag = useRef(null), [, force] = useState(0);
  const faces = useMemo(() => {
    const { nx, ny, nz, nzs, cell, E, idx, zc, dzk } = vx, out = [];
    const cut = Math.floor((coupe.pos + E) / cell);
    const plein = (i, j, k) => {
      if (i < 0 || j < 0 || k < 0 || i >= nx || j >= ny || k >= nz) return false;
      if (ecorche && k < nzs && (coupe.axe === "x" ? j < cut : i < cut)) return false;
      return vx.mat[idx(i, j, k)] !== 0;
    };
    for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      if (!plein(i, j, k)) continue;
      const v = idx(i, j, k), c = couleur(vx, v), x0 = -E + i * cell, y0 = -E + j * cell, z1 = zc(k) - dzk(k) / 2, z2 = z1 + dzk(k), x1 = x0 + cell, y1 = y0 + cell;
      const feu = vx.mats[vx.mat[v]].kind === "feuillage", a = feu ? Math.min(0.9, 0.45 + vx.lad[v] / 4) : 1;
      const add = (pts, n, sh) => out.push({ pts, n, c, sh, a, cz: [(x0 + x1) / 2 + n[0] * cell / 2, (y0 + y1) / 2 + n[1] * cell / 2, (z1 + z2) / 2 + n[2] * dzk(k) / 2] });
      if (!plein(i, j, k + 1)) {
        // dessus du sol : couleur du revêtement peint (un couvert herbacé mince n'a pas de voxel propre)
        const cTop = k === nzs - 1 ? hex(SURFACES[vx.surfCol[j * nx + i]].col) : c;
        out.push({ pts: [[x0, y0, z2], [x1, y0, z2], [x1, y1, z2], [x0, y1, z2]], n: [0, 0, 1], c: cTop, sh: 1, a, cz: [(x0 + x1) / 2, (y0 + y1) / 2, z2] });
      }
      if (!plein(i, j, k - 1) && k > 0) add([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, -1], 0.5);
      if (!plein(i + 1, j, k)) add([[x1, y0, z1], [x1, y1, z1], [x1, y1, z2], [x1, y0, z2]], [1, 0, 0], 0.8);
      if (!plein(i - 1, j, k)) add([[x0, y0, z1], [x0, y1, z1], [x0, y1, z2], [x0, y0, z2]], [-1, 0, 0], 0.7);
      if (!plein(i, j + 1, k)) add([[x0, y1, z1], [x1, y1, z1], [x1, y1, z2], [x0, y1, z2]], [0, 1, 0], 0.65);
      if (!plein(i, j - 1, k)) add([[x0, y0, z1], [x1, y0, z1], [x1, y0, z2], [x0, y0, z2]], [0, -1, 0], 0.9);
    }
    return out;
  }, [vx, coupe.axe, coupe.pos, ecorche]);
  useEffect(() => {
    const ctx = ref.current.getContext("2d"), N = size; ctx.fillStyle = AIR_BG; ctx.fillRect(0, 0, N, N);
    const yaw = cam.current.yaw * DEG, pit = cam.current.pitch * DEG, sc = N / (vx.E * 3.2) * cam.current.zoom;
    const right = [Math.cos(yaw), -Math.sin(yaw), 0], fwd = [Math.sin(yaw) * Math.cos(pit), Math.cos(yaw) * Math.cos(pit), -Math.sin(pit)];
    const up = [Math.sin(yaw) * Math.sin(pit), Math.cos(yaw) * Math.sin(pit), Math.cos(pit)];
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cx = N / 2, cy = N * 0.58;
    const view = [-fwd[0], -fwd[1], -fwd[2]], list = [];
    for (const f of faces) { if (dot(f.n, view) <= 0) continue; list.push({ f, d: dot(f.cz, fwd) }); }
    list.sort((a, b) => b.d - a.d);
    for (const { f } of list) {
      ctx.globalAlpha = f.a; ctx.fillStyle = rgb(f.c, f.sh); ctx.beginPath();
      f.pts.forEach((p, i) => { const X = cx + dot(p, right) * sc, Y = cy - dot(p, up) * sc; if (i) ctx.lineTo(X, Y); else ctx.moveTo(X, Y); });
      ctx.closePath(); ctx.fill();
    }
    ctx.globalAlpha = 1; ctx.fillStyle = "#94a3b8"; ctx.font = "10px ui-sans-serif"; ctx.textAlign = "left";
    ctx.fillText("glisser : tourner · molette : zoom", 8, N - 8);
  });
  const down = (e) => { drag.current = { x: e.clientX, y: e.clientY }; e.currentTarget.setPointerCapture(e.pointerId); };
  const move = (e) => { if (!drag.current) return; cam.current.yaw += (e.clientX - drag.current.x) * 0.5; cam.current.pitch = Math.max(5, Math.min(85, cam.current.pitch + (e.clientY - drag.current.y) * 0.3)); drag.current = { x: e.clientX, y: e.clientY }; force((n) => n + 1); };
  const wheel = (e) => { cam.current.zoom = Math.max(0.4, Math.min(5, cam.current.zoom * (e.deltaY < 0 ? 1.1 : 0.9))); force((n) => n + 1); };
  return <canvas ref={ref} width={size} height={size} onPointerDown={down} onPointerMove={move} onPointerUp={() => (drag.current = null)} onWheel={wheel}
    className="rounded-lg border border-slate-700 touch-none w-full" style={{ maxWidth: size, aspectRatio: "1 / 1", cursor: "grab" }} data-testid="vue3d" />;
}
