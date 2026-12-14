import React, { useState } from "react";
import { MODELES } from "../physique/modeles.js";

/* ---------- éléments d'interface (repris du style de l'outil UTCI) ---------- */
export const card = "rounded-lg border border-slate-700/70 bg-slate-900/60";
export const lbl = "text-[11px] uppercase tracking-wider text-slate-400";
export const mono = "font-mono tabular-nums";
/* Classes Tailwind à valeurs libres, absentes du Tailwind précompilé d'un artifact Claude : règles injectées par App. */
export const ARB_CSS = String.raw`.text-\[10px\]{font-size:10px;line-height:1.35}.text-\[11px\]{font-size:11px;line-height:1.4}.text-\[12px\]{font-size:12px;line-height:1.4}.num-in::-webkit-inner-spin-button,.num-in::-webkit-outer-spin-button{-webkit-appearance:none;margin:0}.num-in{-moz-appearance:textfield}`;

export const fmt = (v, d = 1) => (v == null || isNaN(v) ? "—" : v.toFixed(d).replace(".", ","));
export function Help({ children }) { return <div className="text-[10px] text-amber-300/85 leading-snug mb-1.5">{children}</div>; }
export function Row({ label, children, info }) {
  return <div className="flex items-center justify-between gap-2 py-0.5"><span className={lbl + " flex items-center gap-1"}>{label}{info && <InfoModele id={info} />}</span><div className="flex items-center gap-1">{children}</div></div>;
}
export function NumIn({ v, set, step = 1, w = "w-16", min, max, disabled }) {
  return <input type="number" disabled={disabled} value={v == null ? "" : v} step={step} min={min} max={max}
    onChange={(e) => { let x = parseFloat(e.target.value); if (!isNaN(x)) { if (min != null) x = Math.max(min, x); if (max != null) x = Math.min(max, x); set(x); } }}
    className={`${w} ${mono} num-in rounded bg-slate-800 border border-slate-600 px-1 py-0.5 text-right text-slate-100 text-sm ${disabled ? "opacity-40" : ""}`} />;
}
export function Sel({ v, set, opts, w = 180 }) {
  return <select value={v} onChange={(e) => set(e.target.value)} style={{ maxWidth: w }} className="rounded bg-slate-800 border border-slate-600 px-1 py-0.5 text-slate-100 text-xs">
    {opts.map(([k, t]) => <option key={k} value={k}>{t}</option>)}
  </select>;
}
export function Seg({ opts, v, set }) {
  return <div className="flex gap-1 flex-wrap">{opts.map(([k, t]) => <button key={k} onClick={() => set(k)} className={`text-xs px-2 py-0.5 rounded ${v === k ? "bg-slate-700 text-slate-100" : "text-slate-400"}`}>{t}</button>)}</div>;
}
export function Stat({ label, value, unit, info }) {
  return <div className={card + " px-2 py-1.5"}>
    <div className={lbl + " flex items-center gap-1"}>{label}{info && <InfoModele id={info} />}</div>
    <div className={mono + " text-base text-slate-100"}>{value}<span className="text-[10px] text-slate-500 ml-1">{unit}</span></div>
  </div>;
}

/* Infobulle d'un modèle (règle du projet) : pourquoi ce choix, source, limites. Survol ou clic. */
export function InfoModele({ id }) {
  const [open, setOpen] = useState(false), [pin, setPin] = useState(false), m = MODELES[id];
  if (!m) return null;
  const vis = open || pin;
  return <span className="relative inline-block" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
    <button type="button" aria-label={"Modèle : " + m.titre} onClick={(e) => { e.stopPropagation(); setPin(!pin); }}
      className={`text-[10px] leading-none rounded-full border px-1 ${pin ? "border-sky-400 text-sky-200" : "border-slate-500 text-slate-400"}`} style={{ textTransform: "none" }}>i</button>
    {vis && <span className="absolute z-50 rounded-md border border-slate-600 bg-slate-900 shadow-xl p-2 text-left"
      style={{ width: 300, left: -8, top: 18, textTransform: "none", letterSpacing: 0 }}>
      <span className="block text-[12px] text-slate-100 font-semibold mb-1">{m.titre}</span>
      <span className="block text-[11px] text-slate-300 mb-1"><b className="text-emerald-300">Pourquoi : </b>{m.pourquoi}</span>
      <span className="block text-[11px] text-slate-300 mb-1"><b className="text-sky-300">Source : </b>{m.source}</span>
      <span className="block text-[11px] text-slate-300"><b className="text-amber-300">Limites : </b>{m.limites}</span>
    </span>}
  </span>;
}
