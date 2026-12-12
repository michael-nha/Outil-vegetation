import React, { useMemo, useState } from "react";
import { ESSENCES, PORTS } from "../physique/essences.js";
import { projectionOMAG } from "../physique/omag.js";
import { Help, InfoModele, NumIn, Row, card, fmt, lbl } from "../ui/composants.jsx";

/* Bibliothèque d'essences : paramètres et projection de croissance OMAG d'un sujet 16/18 */
export function EssencesTab() {
  const [id, setId] = useState("tilleul_c"), [ICS, setICS] = useState(0.7), [q, setQ] = useState("");
  const ess = ESSENCES.find((e) => e.id === id) || ESSENCES[0];
  const pr = useMemo(() => projectionOMAG(ess, { H0: 4.75, D0: 17 / Math.PI, Am: 7, ICS }), [ess, ICS]);
  const liste = ESSENCES.filter((e) => (e.nom + " " + e.latin).toLowerCase().includes(q.toLowerCase()));
  return <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) 420px", gap: 12 }} className="p-3">
    <div className={card + " p-2"}>
      <div className="flex items-center gap-2 mb-1"><span className={lbl}>Essences ({ESSENCES.length})</span>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="rechercher…" className="ml-auto rounded bg-slate-800 border border-slate-600 px-2 py-0.5 text-xs text-slate-100" /></div>
      <Help>Valeurs provisoires (ordres de grandeur) : elles seront recalées sur la base SESAME et la littérature. Les paramètres OMAG sont le potentiel de croissance de l'essence.</Help>
      <table className="w-full text-[11px] text-slate-300">
        <thead><tr className="text-slate-500 text-left"><th>Essence</th><th>Feuillage</th><th>Port</th><th className="text-right">H adulte</th><th className="text-right">Ø houppier</th><th className="text-right">LAI</th><th>Croissance</th>
          <th className="text-right"><span className="inline-flex items-center gap-1">Hmax / Dmax <InfoModele id="omag" /></span></th><th className="text-right">Ch / Cd (cm/an)</th><th className="text-right">Âge max</th></tr></thead>
        <tbody>{liste.map((e) => <tr key={e.id} onClick={() => setId(e.id)} className={`cursor-pointer ${e.id === id ? "text-sky-200 bg-sky-500/10" : ""}`}>
          <td>{e.nom} <i className="text-slate-500">{e.latin}</i></td><td>{e.feuillage}</td><td>{PORTS[e.port]}</td><td className="text-right">{e.Hadulte} m</td><td className="text-right">{e.Dh} m</td><td className="text-right">{fmt(e.lai)}</td><td>{e.croissance}</td>
          <td className="text-right">{e.omag.Hmax} m / {e.omag.Dmax} cm</td><td className="text-right">{e.omag.Ch} / {fmt(e.omag.Cd)}</td><td className="text-right">{e.omag.Amax} ans</td></tr>)}</tbody>
      </table>
    </div>
    <div className={card + " p-2"}>
      <div className={lbl + " mb-1 flex items-center gap-1"}>Projection OMAG : {ess.nom}, tige 16/18 <InfoModele id="omag" /></div>
      <Row label="Indice de site ICS"><NumIn v={ICS} step={0.05} min={0.1} max={1} set={setICS} /></Row>
      <Courbe pr={pr} />
      <div className="text-[11px] text-slate-400 mt-1">À 10 ans : H {fmt(pr.annees[9]?.H)} m, DHP {fmt(pr.annees[9]?.D, 0)} cm · à 30 ans : H {fmt(pr.annees[29]?.H)} m, DHP {fmt(pr.annees[29]?.D, 0)} cm.</div>
      <div className="text-[11px] text-slate-500">Dimensions maximales sur ce site : H {fmt(pr.Hmax)} m, DHP {fmt(pr.Dmax, 0)} cm.</div>
    </div>
  </div>;
}
function Courbe({ pr }) {
  const W = 400, H = 220, n = Math.min(80, pr.annees.length), pts = pr.annees.slice(0, n);
  const hmax = Math.max(...pts.map((p) => p.H)) * 1.1, dmax = Math.max(...pts.map((p) => p.D)) * 1.1;
  const X = (i) => 30 + i / Math.max(1, n - 1) * (W - 60), Yh = (v) => H - 20 - v / hmax * (H - 30), Yd = (v) => H - 20 - v / dmax * (H - 30);
  return <svg width="100%" viewBox={`0 0 ${W} ${H}`} data-testid="courbe-omag">
    <rect x="0" y="0" width={W} height={H} fill="#0b1220" rx="6" />
    <polyline fill="none" stroke="#22c55e" strokeWidth="2" points={pts.map((p, i) => `${X(i)},${Yh(p.H)}`).join(" ")} />
    <polyline fill="none" stroke="#f59e0b" strokeWidth="2" points={pts.map((p, i) => `${X(i)},${Yd(p.D)}`).join(" ")} />
    <text x="34" y="14" fill="#22c55e" fontSize="10">hauteur (max {fmt(hmax / 1.1)} m)</text>
    <text x={W - 34} y="14" fill="#f59e0b" fontSize="10" textAnchor="end">DHP (max {fmt(dmax / 1.1, 0)} cm)</text>
    <text x={W / 2} y={H - 5} fill="#94a3b8" fontSize="10" textAnchor="middle">années après plantation (0 à {n})</text>
  </svg>;
}
