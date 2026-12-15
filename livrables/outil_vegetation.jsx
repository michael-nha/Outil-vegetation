// Outil végétation — fichier unique recomposé automatiquement depuis src/ (ne pas modifier à la main : modifier les modules puis « npm run build »)
import React, { useEffect, useMemo, useRef, useState } from "react";

// ===== App.jsx =====
const CLE = "outil-vegetation-scene";
export default function App() {
  const [tab, setTab] = useState("scene");
  const [scene, setScene] = useState(() => { try { const t = localStorage.getItem(CLE); if (t) { const o = JSON.parse(t); if (o && o.format === "outil-vegetation-scene") return o; } } catch (_) {} return sceneExemple(); });
  const [pile, setPile] = useState([]);
  useEffect(() => { try { localStorage.setItem(CLE, JSON.stringify(scene)); } catch (_) {} }, [scene]);
  /* modification de la scène : fn reçoit une copie modifiable ; annulable si undo = true */
  const edit = (fn, undo = true) => setScene((s) => { if (undo) setPile((p) => [...p.slice(-29), s]); const c = JSON.parse(JSON.stringify(s)); fn(c); return c; });
  const undo = () => setPile((p) => { if (!p.length) return p; setScene(p[p.length - 1]); return p.slice(0, -1); });
  const [msg, setMsg] = useState("");
  const exporter = () => {
    const text = JSON.stringify(scene);
    try { const url = URL.createObjectURL(new Blob([text], { type: "application/json" })); const a = document.createElement("a"); a.href = url; a.download = `scene_vegetation_${new Date().toISOString().slice(0, 10)}.json`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000); } catch (_) {}
  };
  const importer = (e) => { const f = e.target.files[0]; if (!f) return; f.text().then((t) => { try { const o = JSON.parse(t); if (o.format !== "outil-vegetation-scene") throw 0; edit((s) => { Object.keys(s).forEach((k) => delete s[k]); Object.assign(s, o); }); setMsg(""); } catch (_) { setMsg("Fichier non reconnu."); } }); e.target.value = ""; };
  const tabs = [["scene", "Scène"], ["hydro", "Bilan hydrique"], ["essences", "Essences"], ["modeles", "Modèles"]];
  return <div className="min-h-screen bg-slate-950 text-slate-200" style={{ fontFamily: "ui-sans-serif, system-ui" }}>
    <style>{ARB_CSS}</style>
    <div className="flex items-center gap-1 px-4 py-2 border-b border-slate-800 bg-slate-900/60">
      <span className="text-sm font-semibold text-slate-100 mr-3">Outil végétation · arbres urbains</span>
      {tabs.map(([t, n]) => <button key={t} onClick={() => setTab(t)} className={`text-xs px-3 py-1.5 rounded-md ${tab === t ? "bg-sky-500/20 text-sky-200 border border-sky-500" : "text-slate-400 border border-transparent"}`}>{n}</button>)}
      <span className="ml-auto flex items-center gap-2">
        {msg && <span className="text-[11px] text-rose-300">{msg}</span>}
        <button onClick={() => edit((s) => { Object.assign(s, sceneExemple()); })} className="text-[11px] px-2 py-1 rounded border border-slate-700 text-slate-300">Scène d'exemple</button>
        <button onClick={() => edit((s) => { Object.assign(s, sceneVide()); })} className="text-[11px] px-2 py-1 rounded border border-slate-700 text-slate-300">Scène vide</button>
        <button onClick={exporter} className="text-[11px] px-2 py-1 rounded border border-slate-700 text-slate-300">Exporter</button>
        <label className="text-[11px] px-2 py-1 rounded border border-slate-700 text-slate-300 cursor-pointer">Importer<input type="file" accept=".json" onChange={importer} className="hidden" /></label>
      </span>
    </div>
    {tab === "scene" && <SceneTab scene={scene} edit={edit} undo={undo} canUndo={pile.length > 0} />}
    {tab === "hydro" && <HydroTab scene={scene} edit={edit} />}
    {tab === "essences" && <EssencesTab />}
    {tab === "modeles" && <ModelesTab />}
  </div>;
}

// ===== onglets/EssencesTab.jsx =====
/* Bibliothèque d'essences : paramètres et projection de croissance OMAG d'un sujet 16/18 */
function EssencesTab() {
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

// ===== onglets/HydroTab.jsx =====
const MOIS = ["janv.", "févr.", "mars", "avril", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
const COUL = ["#38bdf8", "#f59e0b", "#a78bfa", "#f472b6", "#34d399", "#fb7185"];

/* Onglet « Bilan hydrique » : simulation saisonnière (étapes 2 et 3) */
function HydroTab({ scene, edit }) {
  const [met, setMet] = useState(() => meteoIntegree()), [msg, setMsg] = useState("");
  const [opt, setOpt] = useState({ debut: { m: 4, d: 1 }, fin: { m: 9, d: 30 }, reserveInit: 1, arrosage: 0 });
  const [resAns, setResAns] = useState(null), [an, setAn] = useState(0), [nAns, setNAns] = useState(1), [enCours, setEnCours] = useState(""), [sel, setSel] = useState(0), [jourVu, setJourVu] = useState(null);
  const res = resAns ? resAns[Math.min(an, resAns.length - 1)] : null;
  const base = useMemo(() => appliquerIcsVolume(scene).scene, [scene]), vxBase = useMemo(() => voxeliser(base), [base]);
  /* simulation : année saisie, puis, si demandé, années suivantes (arbres projetés d'un an à chaque fois) */
  const lancer = () => {
    setMsg(""); const out = [], t0 = performance.now();
    const etape = (y) => {
      setEnCours(nAns > 1 ? `Calcul de l'année ${y + 1} / ${nAns}…` : "Calcul en cours…");
      setTimeout(() => {
        try {
          const sc = sceneAnnee(base, y), vx = voxeliser(sc), r = simulerSaison(sc, vx, met, opt);
          r.vx = vx; r.scene = sc; r.annee = y; out.push(r);
          if (y + 1 < nAns) return etape(y + 1);
          out.duree = (performance.now() - t0) / 1000; setResAns(out); setAn(0); setJourVu(Math.floor(out[0].jours.length * 0.6)); setSel(0);
        } catch (e) { setMsg("Erreur de calcul : " + e.message); }
        setEnCours("");
      }, 30);
    };
    etape(0);
  };
  const charger = (e) => { const f = e.target.files[0]; if (!f) return; f.text().then((t) => { try { const m = lireEPWHydro(t, f.name); if (!m.h.length) throw 0; setMet(m); setMsg(m.pluieManquante > m.h.length / 2 ? "Attention : la pluie est absente de ce fichier (comptée nulle)." : ""); } catch (_) { setMsg("Fichier EPW non lisible."); } }); e.target.value = ""; };
  const setD = (k, f, v) => setOpt((o) => ({ ...o, [k]: { ...o[k], [f]: v } }));
  return <div style={{ display: "grid", gridTemplateColumns: "300px minmax(0,1fr)", gap: 12 }} className="p-3">
    <div className="flex flex-col gap-2">
      <div className={card + " p-2"}>
        <div className={lbl + " mb-1 flex items-center gap-1"}>Météo <InfoModele id="et0" /></div>
        <div className="text-[11px] text-slate-300 mb-1">{met.source} · {met.h.length} h · pluie {fmt(met.h.reduce((s, x) => s + x.P, 0), 0)} mm/an</div>
        <div className="flex gap-2">
          <button onClick={() => setMet(meteoIntegree())} className="text-[11px] px-2 py-0.5 rounded border border-slate-700 text-slate-300">Paris (intégré)</button>
          <label className="text-[11px] px-2 py-0.5 rounded border border-slate-700 text-slate-300 cursor-pointer">Charger un EPW<input type="file" accept=".epw" onChange={charger} className="hidden" /></label>
        </div>
      </div>
      <div className={card + " p-2"}>
        <div className={lbl + " mb-1"}>Période et conditions</div>
        <Row label="Du (jour / mois)"><NumIn v={opt.debut.d} w="w-12" min={1} max={31} set={(v) => setD("debut", "d", v)} /><NumIn v={opt.debut.m} w="w-12" min={1} max={12} set={(v) => setD("debut", "m", v)} /></Row>
        <Row label="Au (jour / mois)"><NumIn v={opt.fin.d} w="w-12" min={1} max={31} set={(v) => setD("fin", "d", v)} /><NumIn v={opt.fin.m} w="w-12" min={1} max={12} set={(v) => setD("fin", "m", v)} /></Row>
        <Row label="Réserve du sol au départ (%)" info="solHydro"><NumIn v={Math.round(opt.reserveInit * 100)} step={10} min={0} max={100} set={(v) => setOpt((o) => ({ ...o, reserveInit: v / 100 }))} /></Row>
        <Row label="Arrosage des arbres plantés (L/sem.)"><NumIn v={opt.arrosage} step={10} min={0} max={500} set={(v) => setOpt((o) => ({ ...o, arrosage: v }))} /></Row>
        <Help>L'arrosage est apporté sur la motte des arbres plantés (pas des arbres existants), une fois par semaine.</Help>
        <Row label="Années simulées" info="annees"><NumIn v={nAns} min={1} max={15} set={(v) => setNAns(Math.round(v))} /></Row>
      </div>
      <SolsRetention scene={scene} edit={edit} vx={vxBase} />
      <div className={card + " p-2"}>
        <div className={lbl + " mb-1 flex items-center gap-1"}>Fosses <InfoModele id="impluvium" /></div>
        {scene.fosses.length === 0 && <Help>Aucune fosse dans la scène.</Help>}
        {scene.fosses.map((f, i) => <div key={i} className="mb-1">
          <Row label={`F${i + 1} : impluvium (m²)`}><NumIn v={f.impluvium || 0} step={5} min={0} max={2000} set={(v) => edit((s) => { s.fosses[i].impluvium = v; })} /></Row>
          <label className="flex items-center gap-2 text-[11px] text-slate-300"><input type="checkbox" checked={!!f.paroi} onChange={(e) => edit((s) => { s.fosses[i].paroi = e.target.checked; })} />parois étanches aux racines</label>
        </div>)}
      </div>
      <button onClick={lancer} disabled={!!enCours} className={`text-sm px-3 py-2 rounded border ${enCours ? "border-slate-700 text-slate-500" : "bg-emerald-500/20 border-emerald-500 text-emerald-100"}`}>{enCours || "Lancer la simulation"}</button>
      {msg && <div className="text-[11px] text-rose-300">{msg}</div>}
      {res && <div className="text-[10px] text-slate-500">Calcul en {fmt(resAns.duree, 1)} s · {resAns.length} année(s) de {res.jours.length} jours. Relancer après toute modification de la scène.</div>}
    </div>
    <div className="flex flex-col gap-2" style={{ minWidth: 0 }}>
      {!res && <div className={card + " p-4 text-sm text-slate-400"}>Règle la période, l'impluvium des fosses et l'arrosage, puis lance la simulation. Le calcul suit, heure par heure, l'eau de chaque voxel de sol, les racines et l'état hydrique de chaque arbre.</div>}
      {res && resAns.length > 1 && <Annees resAns={resAns} an={an} setAn={setAn} />}
      {res && <Resultats res={res} sel={sel} setSel={setSel} jourVu={Math.min(jourVu, res.jours.length - 1)} setJourVu={setJourVu} />}
    </div>
  </div>;
}

/* Capacité au champ, point de flétrissement et réserve utile des matériaux de la scène : référence au choix
   (une infobulle par option) ou saisie par matériau. */
function SolsRetention({ scene, edit, vx }) {
  const reg = scene.sol || { reference: REF_SOL_DEFAUT, manuel: {} }, ref = REFERENCES_SOL[reg.reference] ? reg.reference : REF_SOL_DEFAUT, man = reg.manuel || {};
  const ids = [...new Set(vx.mats.map((m) => m.id))].filter((id) => SOLS[id] && SOLS[id].kind !== "surface");
  const setReg = (f) => edit((s) => { s.sol = { reference: ref, manuel: { ...man }, ...(s.sol || {}) }; f(s.sol); });
  const basculer = (id, on) => setReg((sl) => {
    if (on) { const r = retentionMateriau(id, { reference: ref }); sl.manuel = { ...sl.manuel, [id]: { cc: +r.cc.toFixed(3), pf: +r.pf.toFixed(3) } }; }
    else { const m = { ...sl.manuel }; delete m[id]; sl.manuel = m; }
  });
  const setVal = (id, k, v) => setReg((sl) => { sl.manuel = { ...sl.manuel, [id]: { ...sl.manuel[id], [k]: v / 100 } }; });
  return <div className={card + " p-2"} data-testid="sols-retention">
    <div className={lbl + " mb-1 flex items-center gap-1"}>Sols : réserve utile <InfoModele id="solHydro" /></div>
    <Row label="Référence" info={"ret_" + ref}><Sel v={ref} set={(v) => setReg((sl) => { sl.reference = v; })} opts={Object.entries(REFERENCES_SOL).map(([k, r]) => [k, r.label])} w={150} /></Row>
    <div className="text-[10px] text-slate-400 mt-1" style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) 44px 44px 40px 18px", gap: 4, alignItems: "center" }}>
      <span>Matériau</span><span className="text-right">CC %</span><span className="text-right">PF %</span><span className="text-right">RU</span><span className="flex justify-end"><InfoModele id="ret_manuel" /></span>
      {ids.map((id) => { const r = retentionMateriau(id, reg), m = man[id], so = SOLS[id];
        return <React.Fragment key={id}>
          <span className="text-slate-300 truncate" title={so.aisne ? `${so.label} : classe ${so.aisne} (${CLASSES_AISNE[so.aisne]}), horizon ${so.hz === "A" ? "de surface" : "profond"}` : so.label}>{so.label}</span>
          {m ? <NumIn v={+(m.cc * 100).toFixed(1)} step={0.5} min={1} max={60} w="w-11" set={(v) => setVal(id, "cc", v)} /> : <span className={mono + " text-right text-slate-200"}>{fmt(r.cc * 100, 1)}</span>}
          {m ? <NumIn v={+(m.pf * 100).toFixed(1)} step={0.5} min={0} max={50} w="w-11" set={(v) => setVal(id, "pf", v)} /> : <span className={mono + " text-right text-slate-200"}>{fmt(r.pf * 100, 1)}</span>}
          <span className={mono + " text-right " + (m && !(m.cc > m.pf) ? "text-rose-300" : "text-slate-100")}>{m && !(m.cc > m.pf) ? "—" : fmt(r.ru, 0)}</span>
          <input type="checkbox" title="Saisir les valeurs de ce matériau" checked={!!m} onChange={(e) => basculer(id, e.target.checked)} />
        </React.Fragment>; })}
    </div>
    <Help>CC : capacité au champ, PF : point de flétrissement (% volumique du matériau en place, pierres comprises) ; RU : réserve utile en mm par m de sol, à la densité de référence. Coche une ligne pour saisir les valeurs d'un rapport de sol. Valeurs de référence indicatives.</Help>
  </div>;
}

/* ---------- simulation pluriannuelle : curseur des années et synthèse ---------- */
function Annees({ resAns, an, setAn }) {
  const W = 900, H = 150, n = resAns.length, X = (y) => 44 + y / Math.max(1, n - 1) * (W - 100), Y = (v) => 12 + (1 - v) * (H - 40);
  const nA = resAns[0].arbres.length;
  return <div className={card + " p-2"} data-testid="annees">
    <div className="flex items-center gap-2 mb-1"><span className={lbl}>Années</span><InfoModele id="annees" />
      <input type="range" min={0} max={n - 1} value={an} onChange={(e) => setAn(+e.target.value)} style={{ width: 260 }} data-testid="curseur-annees" />
      <span className="text-[12px] text-slate-200">année {an + 1} / {n}{an === 0 ? " (état saisi)" : ` (état saisi + ${an} an${an > 1 ? "s" : ""})`}</span>
      <span className="text-[10px] text-slate-500">les résultats ci-dessous (courbes, racines, humidité) sont ceux de l'année choisie</span></div>
    <svg width="100%" viewBox={`0 0 ${W} ${H}`}>
      <rect x="0" y="0" width={W} height={H} fill="#0b1220" rx="6" />
      {[0, 0.5, 1].map((v) => <g key={v}><line x1="44" x2={W - 56} y1={Y(v)} y2={Y(v)} stroke="#334155" strokeDasharray="3 3" /><text x="38" y={Y(v) + 3} fill="#94a3b8" fontSize="10" textAnchor="end">{String(v).replace(".", ",")}</text><text x={W - 50} y={Y(v) + 3} fill="#f43f5e" fontSize="10">{Math.round(v * 100)} %</text></g>)}
      <line x1={X(an)} x2={X(an)} y1="6" y2={H - 26} stroke="#e879f9" strokeWidth="2" />
      {Array.from({ length: nA }, (_, t) => <g key={t}>
        <polyline fill="none" stroke={COUL[t % COUL.length]} strokeWidth="2" points={resAns.map((r, y) => `${X(y)},${Y(Math.max(0, Math.min(1, r.arbres[t].cumul.ratio || 0)))}`).join(" ")} />
        <polyline fill="none" stroke={COUL[t % COUL.length]} strokeWidth="1.2" strokeDasharray="5 3" points={resAns.map((r, y) => `${X(y)},${Y(r.arbres[t].cumul.PLCmax)}`).join(" ")} />
        {resAns.map((r, y) => <circle key={y} cx={X(y)} cy={Y(Math.max(0, Math.min(1, r.arbres[t].cumul.ratio || 0)))} r="3" fill={COUL[t % COUL.length]} onClick={() => setAn(y)} style={{ cursor: "pointer" }} />)}
      </g>)}
      {resAns.map((r, y) => <text key={y} x={X(y)} y={H - 12} fill="#94a3b8" fontSize="10" textAnchor="middle">{y + 1}</text>)}
      <text x="48" y={H - 2} fill="#94a3b8" fontSize="9">trait plein : ETR/ETP de la saison (axe de gauche) · tirets : cavitation maximale (axe de droite, rouge)</text>
    </svg>
  </div>;
}

function Resultats({ res, sel, setSel, jourVu, setJourVu }) {
  const b = res.bil, dS = b.stockFin - b.stockDebut, sc = res.scene, J = res.jours[jourVu];
  return <>
    <div className={card + " p-2"}>
      <div className={lbl + " mb-1 flex items-center gap-1"}>Arbres, arbustes et strate basse : bilan de la saison <InfoModele id="partage" /></div>
      <table className="w-full text-[11px] text-slate-300">
        <thead><tr className="text-slate-500 text-left"><th>#</th><th>Essence</th>
          <th className="text-right">ETP (L)</th><th className="text-right">ETR (L)</th><th className="text-right">ETP / ETR (mm)</th>
          <th className="text-right"><span className="inline-flex items-center gap-1">ETR/ETP <InfoModele id="stress" /></span></th>
          <th className="text-right">Stress cumulé (j)</th><th className="text-right">Jours ETR/ETP &lt; 0,5</th>
          <th className="text-right"><span className="inline-flex items-center gap-1">ψ feuille min (MPa) <InfoModele id="sureau" /></span></th><th className="text-right">Cavitation max</th>
          <th className="text-right"><span className="inline-flex items-center gap-1">Sol colonisé (m³) <InfoModele id="racines" /></span></th><th className="text-right">Confinement</th>
          <th className="text-right"><span className="inline-flex items-center gap-1">T feuille max (°C) <InfoModele id="tfeuille" /></span></th><th className="text-right">Feuille − air (K)</th></tr></thead>
        <tbody>{res.arbres.map((a, i) => { const c = a.cumul, e = res.vx.arbres[i].ess; return <tr key={i} onClick={() => setSel(i)} className={`cursor-pointer ${sel === i ? "text-sky-200 bg-sky-500/10" : ""}`}>
          <td style={{ color: COUL[i % COUL.length] }}>A{i + 1}</td><td>{e.nom} <span className="text-slate-500">({e.feuillage === "persistant" ? "persistant" : "caduc"})</span></td>
          <td className="text-right">{fmt(c.ETP, 0)}</td><td className="text-right">{fmt(c.ETR, 0)}</td><td className="text-right">{fmt(c.mmETP, 0)} / {fmt(c.mmETR, 0)}</td>
          <td className="text-right">{fmt(c.ratio, 2)}</td><td className="text-right">{fmt(c.stress, 0)}</td><td className="text-right">{c.joursStress}</td>
          <td className="text-right">{fmt(c.psiMin, 2)}</td><td className={`text-right ${c.PLCmax > 0.5 ? "text-rose-300" : ""}`}>{fmt(c.PLCmax * 100, 0)} %</td>
          <td className="text-right">{fmt(a.racines.colonise, 1)}</td><td className="text-right">{fmt(a.racines.confinement * 100, 0)} %</td>
          <td className="text-right">{fmt(c.TfMax, 1)}</td><td className="text-right">{c.dTfMoy == null ? "—" : "+" + fmt(c.dTfMoy, 1)}</td></tr>; })}
          {(res.arbustes || []).map((a, q) => <tr key={"b" + q} className="text-lime-200/80"><td>B{q + 1}</td><td>Arbuste isolé <span className="text-slate-500">({sc.arbustes[q].feuillage === "persistant" ? "persistant" : "caduc"}) <InfoModele id="arbustesHydro" /></span></td>
            <td className="text-right">{fmt(a.cumul.ETP, 0)}</td><td className="text-right">{fmt(a.cumul.ETR, 0)}</td><td className="text-right">{fmt(a.cumul.mmETP, 0)} / {fmt(a.cumul.mmETR, 0)}</td><td className="text-right">{fmt(a.cumul.ratio, 2)}</td><td className="text-right">{fmt(a.cumul.stress, 0)}</td><td colSpan={7} /></tr>)}
          {res.strate.aire > 0 && <tr className="text-slate-400"><td>—</td><td>Strate basse ({fmt(res.strate.aire, 0)} m²) <InfoModele id="strateRacines" /></td><td className="text-right">{fmt(res.strate.ETP * 1000, 0)}</td><td className="text-right">{fmt(res.strate.ETR * 1000, 0)}</td><td className="text-right">{fmt(res.strate.mmETP, 0)} / {fmt(res.strate.mmETR, 0)}</td><td className="text-right">{fmt(res.strate.ratio, 2)}</td><td colSpan={8} /></tr>}
        </tbody>
      </table>
      <div className="text-[10px] text-slate-500 mt-1">mm rapportés à la projection du houppier. Stress cumulé = somme des (1 − ETR/ETP) des jours feuillés. Cavitation : perte de conductance du xylème ; au-delà de 50 % (résineux) à 88 % (feuillus), risque de mortalité. T feuille : maximum de la saison, feuille au soleil ; feuille − air : écart maximal du jour, moyenné sur les jours feuillés.</div>
    </div>
    <div className={card + " p-2"}>
      <div className="flex items-center gap-2 mb-1 flex-wrap"><span className={lbl}>ETR/ETP journalier</span><InfoModele id="stress" /><InfoModele id="phenologie" />
        <span className="text-[10px] text-slate-500">pluie en barres bleues (axe de droite, mm/j) · glisse sur un graphique pour déplacer le curseur rose</span></div>
      <div className="text-[11px] text-slate-300 mb-1" data-testid="lecture-jour"><b className="text-fuchsia-300">{J.d} {MOIS[J.m - 1]}</b> · pluie {fmt(J.P, 1)} mm · ET0 {fmt(J.ET0, 1)} mm
        {res.arbres.map((a, t) => { const x = a.jours[jourVu]; return <span key={t} style={{ color: COUL[t % COUL.length] }}> · A{t + 1} {x.feuilles ? fmt(x.ratio, 2) : "sans feuilles"}</span>; })}
        {res.strate.aire > 0 && <span className="text-lime-400"> · strate {fmt(J.sRatio, 2)}</span>}</div>
      <Courbes res={res} jourVu={jourVu} setJourVu={setJourVu} />
    </div>
    <CourbeMeteo res={res} jourVu={jourVu} setJourVu={setJourVu} />
    <div className={card + " p-2"}>
      <div className="flex items-center gap-2 mb-1"><span className={lbl}>Arbre A{sel + 1} : potentiels et cavitation</span><InfoModele id="sureau" />
        <span className="text-[11px] text-slate-300">{J.d} {MOIS[J.m - 1]} : ψ base {fmt(res.arbres[sel].jours[jourVu].psiPd, 2)} MPa · ψ min {fmt(res.arbres[sel].jours[jourVu].psiMin, 2)} MPa · cavitation {fmt(res.arbres[sel].jours[jourVu].PLC * 100, 0)} %</span></div>
      <Potentiels a={res.arbres[sel]} jours={res.jours} ess={res.vx.arbres[sel].ess} jourVu={jourVu} setJourVu={setJourVu} />
    </div>
    <div className={card + " p-2"}>
      <div className="flex items-center gap-2 mb-1 flex-wrap"><span className={lbl}>Arbre A{sel + 1} : température des feuilles</span><InfoModele id="tfeuille" />
        <span className="text-[11px] text-slate-300">{J.d} {MOIS[J.m - 1]} : air max {fmt(J.met.Tmax, 1)} °C · feuille au soleil {fmt(res.arbres[sel].jours[jourVu].TfSol, 1)} °C · feuille moyenne {fmt(res.arbres[sel].jours[jourVu].TfMoy, 1)} °C</span></div>
      <CourbeFeuilles res={res} t={sel} jourVu={jourVu} setJourVu={setJourVu} />
    </div>
    <CarteSol res={res} t={sel} jour={jourVu} y={sc.arbres[sel] ? sc.arbres[sel].y : 0} />
    <div className={card + " p-2"}>
      <div className={lbl + " mb-1 flex items-center gap-1"}>Bilan d'eau de la scène (m³) <InfoModele id="partage" /></div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(6, minmax(0,1fr))", gap: 4 }} className={"text-[11px] text-slate-300 " + mono}>
        <span>Pluie {fmt(b.pluie)}</span><span>Impluvium {fmt(b.impluvium)}</span><span>Arrosage {fmt(b.arrosage)}</span><span>Ruissellé {fmt(b.ruissellement)}</span><span>Infiltré {fmt(b.infiltration)}</span>
        <span>Drainé {fmt(b.drainage)}</span><span>Évaporé {fmt(b.evaporation)}</span><span>Strate basse {fmt(b.strate)}</span><span>Arbres {fmt(b.transpiration)}</span><span>Arbustes {fmt(b.arbustes || 0)}</span><span>Δ stock {fmt(dS)}</span>
      </div>
      <div className="text-[10px] text-slate-500 mt-1">Contrôle : infiltré − drainé − évaporé − strate − arbres − arbustes = Δ stock ({fmt(b.infiltration - b.drainage - b.evaporation - b.strate - b.transpiration - (b.arbustes || 0) - dS, 3)} m³ d'écart).</div>
    </div>
  </>;
}

/* ---------- graphiques journaliers : même axe des temps (mêmes marges) et curseur rose déplaçable ---------- */
const GW = 900, GL = 44, GR = 56;
const axeJours = (n) => (i) => GL + i / Math.max(1, n - 1) * (GW - GL - GR);
function Graphe({ res, H, jourVu, setJourVu, testid, children }) {
  const ref = React.useRef(null), drag = React.useRef(false), n = res.jours.length, X = axeJours(n);
  const placer = (e) => { const r = ref.current.getBoundingClientRect(), px = (e.clientX - r.left) * GW / r.width; setJourVu(Math.max(0, Math.min(n - 1, Math.round((px - GL) / (GW - GL - GR) * (n - 1))))); };
  return <svg ref={ref} width="100%" viewBox={`0 0 ${GW} ${H}`} data-testid={testid} style={{ cursor: "ew-resize", touchAction: "none", userSelect: "none" }}
    onPointerDown={(e) => { drag.current = true; e.currentTarget.setPointerCapture(e.pointerId); placer(e); }} onPointerMove={(e) => { if (drag.current) placer(e); }} onPointerUp={() => { drag.current = false; }}>
    <rect x="0" y="0" width={GW} height={H} fill="#0b1220" rx="6" />
    {children}
    {res.jours.map((j, i) => j.d === 1 && <g key={"m" + i}><line x1={X(i)} x2={X(i)} y1={H - 30} y2={H - 26} stroke="#475569" /><text x={X(i) + 2} y={H - 12} fill="#94a3b8" fontSize="10">{MOIS[j.m - 1]}</text></g>)}
    {jourVu != null && <g><line x1={X(jourVu)} x2={X(jourVu)} y1="6" y2={H - 28} stroke="#e879f9" strokeWidth="2" /><path d={`M${X(jourVu) - 6},2 L${X(jourVu) + 6},2 L${X(jourVu)},10 Z`} fill="#e879f9" /></g>}
  </svg>;
}
function Courbes({ res, jourVu, setJourVu }) {
  const H = 220, X = axeJours(res.jours.length), Y = (v) => 14 + (1 - v) * (H - 44);
  // pluie journalière en barres, axe de droite (mm/jour) : bas du graphique jusqu'à 45 % de sa hauteur
  const pmax = Math.ceil(Math.max(10, ...res.jours.map((j) => j.P)) / 10) * 10, hP = (H - 44) * 0.45, YP = (p) => H - 30 - p / pmax * hP;
  const ligne = (vals) => vals.map((v, i) => (v == null ? null : `${X(i)},${Y(Math.max(0, Math.min(1, v)))}`)).filter(Boolean).join(" ");
  return <Graphe res={res} H={H} jourVu={jourVu} setJourVu={setJourVu} testid="courbe-etr">
    {res.jours.map((j, i) => j.P > 0 && <rect key={i} x={X(i) - 1.5} y={YP(j.P)} width="3" height={H - 30 - YP(j.P)} fill="#1d4ed8" opacity="0.7" />)}
    <line x1={GW - GR + 4} x2={GW - GR + 4} y1={YP(pmax)} y2={H - 30} stroke="#1d4ed8" />
    {[0, pmax / 2, pmax].map((p) => <g key={"p" + p}><line x1={GW - GR + 4} x2={GW - GR + 8} y1={YP(p)} y2={YP(p)} stroke="#60a5fa" /><text x={GW - GR + 11} y={YP(p) + 3} fill="#60a5fa" fontSize="10">{p}</text></g>)}
    <text x={GW - 4} y={YP(pmax) - 6} fill="#60a5fa" fontSize="10" textAnchor="end">pluie mm/j</text>
    {[0, 0.5, 1].map((v) => <g key={v}><line x1={GL} x2={GW - GR} y1={Y(v)} y2={Y(v)} stroke="#334155" strokeDasharray="3 3" /><text x={GL - 6} y={Y(v) + 3} fill="#94a3b8" fontSize="10" textAnchor="end">{String(v).replace(".", ",")}</text></g>)}
    {res.strate.aire > 0 && <polyline fill="none" stroke="#84cc16" strokeWidth="1.5" strokeDasharray="4 3" points={ligne(res.jours.map((j) => j.sRatio))} />}
    {res.arbres.map((a, t) => <polyline key={t} fill="none" stroke={COUL[t % COUL.length]} strokeWidth="2" points={ligne(a.jours.map((J) => (J.feuilles ? J.ratio : null)))} />)}
    {res.strate.aire > 0 && <text x={GW - GR - 4} y="24" fill="#84cc16" fontSize="10" textAnchor="end">strate basse (tirets)</text>}
  </Graphe>;
}

/* météo journalière au choix, sur le même axe des temps */
const VARS_METEO = {
  temp: { label: "Température de l'air (°C)", series: [["Tmin", "min", "#38bdf8"], ["Tmoy", "moy.", "#e2e8f0"], ["Tmax", "max", "#f97316"]], d: 1 },
  hr: { label: "Humidité relative moyenne (%)", series: [["HR", "moy.", "#38bdf8"]], d: 0 },
  dpv: { label: "Déficit de pression de vapeur, DPV (kPa)", series: [["DPV", "moy.", "#fbbf24"], ["DPVmax", "max", "#f97316"]], d: 2 },
  et0: { label: "ETP de référence FAO-56, ET0 (mm/j)", series: [["ET0", "ET0", "#a78bfa"]], d: 1, jour: true },
  rg: { label: "Rayonnement global (MJ/m²/j)", series: [["Rg", "Rg", "#facc15"]], d: 1 },
  vent: { label: "Vent moyen à 10 m (m/s)", series: [["vent", "moy.", "#94a3b8"]], d: 1 },
};
function CourbeMeteo({ res, jourVu, setJourVu }) {
  const [v, setV] = useState("temp"), V = VARS_METEO[v], H = 170, X = axeJours(res.jours.length);
  const val = (j, k) => (V.jour ? j[k] : j.met[k]);
  const all = res.jours.flatMap((j) => V.series.map(([k]) => val(j, k)));
  let lo = Math.min(...all), hi = Math.max(...all); const pas = hi - lo > 20 ? 10 : hi - lo > 4 ? 2 : hi - lo > 1 ? 0.5 : 0.1;
  lo = Math.floor(lo / pas) * pas; hi = Math.ceil(hi / pas) * pas; if (hi <= lo) hi = lo + pas;
  const Y = (y) => 14 + (1 - (y - lo) / (hi - lo)) * (H - 44), J = res.jours[jourVu];
  return <div className={card + " p-2"}>
    <div className="flex items-center gap-2 mb-1 flex-wrap"><span className={lbl}>Météo</span><InfoModele id="et0" />
      <Sel v={v} set={setV} opts={Object.entries(VARS_METEO).map(([k, x]) => [k, x.label])} w={260} />
      <span className="text-[11px] text-slate-300">{J.d} {MOIS[J.m - 1]} : {V.series.map(([k, l, c]) => <span key={k} style={{ color: c }}> {l} {fmt(val(J, k), V.d)}</span>)}</span></div>
    <Graphe res={res} H={H} jourVu={jourVu} setJourVu={setJourVu} testid="courbe-meteo">
      {[lo, (lo + hi) / 2, hi].map((y) => <g key={y}><line x1={GL} x2={GW - GR} y1={Y(y)} y2={Y(y)} stroke="#334155" strokeDasharray="3 3" /><text x={GL - 6} y={Y(y) + 3} fill="#94a3b8" fontSize="10" textAnchor="end">{fmt(y, pas < 1 ? 1 : 0)}</text></g>)}
      {V.series.map(([k, l, c]) => <polyline key={k} fill="none" stroke={c} strokeWidth="1.6" points={res.jours.map((j, i) => `${X(i)},${Y(val(j, k))}`).join(" ")} />)}
      {V.series.map(([k, l, c], q) => <text key={"l" + k} x={GW - GR - 4 - q * 40} y="24" fill={c} fontSize="10" textAnchor="end">{l}</text>)}
    </Graphe>
  </div>;
}

/* maxima journaliers : air, feuille au soleil, feuille moyenne (jours feuillés) */
function CourbeFeuilles({ res, t, jourVu, setJourVu }) {
  const H = 170, X = axeJours(res.jours.length), a = res.arbres[t];
  const vals = res.jours.flatMap((j, i) => [j.met.Tmax, a.jours[i].TfSol, a.jours[i].TfMoy]).filter((v) => v != null);
  const lo = Math.floor(Math.min(...vals) / 5) * 5, hi = Math.ceil(Math.max(...vals) / 5) * 5, Y = (v) => 14 + (1 - (v - lo) / Math.max(1, hi - lo)) * (H - 44);
  const ligne = (f) => res.jours.map((j, i) => (f(j, i) == null ? null : `${X(i)},${Y(f(j, i))}`)).filter(Boolean).join(" ");
  return <Graphe res={res} H={H} jourVu={jourVu} setJourVu={setJourVu} testid="courbe-feuilles">
    {[lo, Math.round((lo + hi) / 10) * 5, hi].map((y) => <g key={y}><line x1={GL} x2={GW - GR} y1={Y(y)} y2={Y(y)} stroke="#334155" strokeDasharray="3 3" /><text x={GL - 6} y={Y(y) + 3} fill="#94a3b8" fontSize="10" textAnchor="end">{fmt(y, 0)}</text></g>)}
    <polyline fill="none" stroke="#94a3b8" strokeWidth="1.5" points={ligne((j) => j.met.Tmax)} />
    <polyline fill="none" stroke="#22c55e" strokeWidth="1.5" points={ligne((j, i) => a.jours[i].TfMoy)} />
    <polyline fill="none" stroke="#f97316" strokeWidth="2" points={ligne((j, i) => a.jours[i].TfSol)} />
    <text x={GL + 4} y="10" fill="#94a3b8" fontSize="9">°C, maxima du jour : air</text><text x={GL + 124} y="10" fill="#f97316" fontSize="9">feuille au soleil</text><text x={GL + 214} y="10" fill="#22c55e" fontSize="9">feuille moyenne du houppier</text>
  </Graphe>;
}

function Potentiels({ a, jours, ess, jourVu, setJourVu }) {
  const H = 200, X = axeJours(jours.length), pmin = Math.min(ess.hyd.P50 - 1, ...a.jours.map((J) => J.psiMin)), Y = (v) => 14 + v / pmin * (H - 44), Yp = (v) => 14 + (1 - v) * (H - 44);
  const pts = (f) => a.jours.map((J, i) => (f(J) == null ? null : `${X(i)},${Y(f(J))}`)).filter(Boolean).join(" ");
  return <Graphe res={{ jours }} H={H} jourVu={jourVu} setJourVu={setJourVu} testid="courbe-psi">
    <line x1={GL} x2={GW - GR} y1={Y(ess.hyd.P50)} y2={Y(ess.hyd.P50)} stroke="#f43f5e" strokeDasharray="4 3" /><text x={GW - GR - 4} y={Y(ess.hyd.P50) - 3} fill="#f43f5e" fontSize="10" textAnchor="end">P50 {fmt(ess.hyd.P50)} MPa</text>
    {[0, Math.round(pmin / 2), Math.round(pmin)].map((v) => <g key={v}><line x1={GL} x2={GW - GR} y1={Y(v)} y2={Y(v)} stroke="#334155" strokeDasharray="3 3" /><text x={GL - 6} y={Y(v) + 3} fill="#94a3b8" fontSize="10" textAnchor="end">{v}</text></g>)}
    <polyline fill="none" stroke="#38bdf8" strokeWidth="1.5" points={pts((J) => J.psiPd)} />
    <polyline fill="none" stroke="#f59e0b" strokeWidth="1.5" points={pts((J) => (J.feuilles ? J.psiMin : null))} />
    <polyline fill="none" stroke="#f43f5e" strokeWidth="2" points={a.jours.map((J, i) => `${X(i)},${Yp(J.PLC)}`).join(" ")} />
    {[0, 0.5, 1].map((v) => <text key={"c" + v} x={GW - GR + 8} y={Yp(v) + 3} fill="#f43f5e" fontSize="10">{Math.round(v * 100)} %</text>)}
    <text x={GL + 4} y="10" fill="#38bdf8" fontSize="9">ψ en MPa : de base (aube)</text><text x={GL + 134} y="10" fill="#f59e0b" fontSize="9">ψ feuille minimal</text><text x={GL + 234} y="10" fill="#f43f5e" fontSize="9">cavitation (axe de droite)</text>
  </Graphe>;
}

/* ---------- humidité du sol en coupe : échelle au choix et lecture d'un voxel au survol ---------- */
const ECHELLES_SOL = { rew: "Réserve relative (PF → CC)", theta: "Teneur en eau θ (% vol.)", psi: "Potentiel ψ (MPa, échelle log)" };
const couleurSec = (r) => `rgb(${Math.round(150 - 120 * r)},${Math.round(110 - 20 * r)},${Math.round(60 + 170 * r)})`;
function CarteSol({ res, t, jour, y }) {
  const ref = React.useRef(null), vx = res.vx, W = 640, Hc = 240;
  const [ech, setEch] = useState("rew"), [tMin, setTMin] = useState(0), [tMax, setTMax] = useState(45), [pMin, setPMin] = useState(-3), [survol, setSurvol] = useState(null);
  const { nx, ny, nzs, cell, E, prof, idx } = vx, j = Math.max(0, Math.min(ny - 1, Math.floor((y + E) / cell)));
  const sx = W / nx, sz = (Hc - 12) / nzs, jr = Math.min(jour, res.thetas.length - 1);
  const thetaV = (v) => res.thetas[jr][v] * res.THETA_PAS;
  const echelle = (v) => {   // 0 = sec, 1 = humide
    const th = thetaV(v);
    if (ech === "theta") return Math.max(0, Math.min(1, (th * 100 - tMin) / Math.max(1e-6, tMax - tMin)));
    if (ech === "psi") { const p = psiDeTheta(res.sol.pp[v], th); return Math.max(0, Math.min(1, 1 - Math.log10(Math.max(0.001, -p) / 0.001) / Math.log10(-pMin / 0.001))); }
    return res.cartes[jr][v] / 255;
  };
  React.useEffect(() => {
    const ctx = ref.current.getContext("2d"), rld = res.arbres[t] ? res.arbres[t].rld : null;
    ctx.fillStyle = "#0b1220"; ctx.fillRect(0, 0, W, Hc);
    for (let i = 0; i < nx; i++) for (let k = 0; k < nzs; k++) {
      const v = idx(i, j, k), m = vx.mats[vx.mat[v]], yy = (nzs - 1 - k) * sz;
      if (m.kind === "surface") { ctx.fillStyle = m.col; ctx.fillRect(i * sx, yy, sx + 0.5, sz + 0.5); continue; }
      if (!res.sol.pp[v]) continue;
      ctx.fillStyle = couleurSec(echelle(v)); ctx.fillRect(i * sx, yy, sx + 0.5, sz + 0.5);
      if (rld && rld[v] > 0) { ctx.fillStyle = `rgba(255,255,255,${Math.min(0.9, 0.2 + rld[v] / 2)})`; ctx.beginPath(); ctx.arc(i * sx + sx / 2, yy + sz / 2, Math.min(sx, sz) * 0.3, 0, 7); ctx.fill(); }
    }
    if (survol) { ctx.strokeStyle = "#e879f9"; ctx.lineWidth = 2; ctx.strokeRect(survol.i * sx, (nzs - 1 - survol.k) * sz, sx, sz); }
    ctx.fillStyle = "#94a3b8"; ctx.font = "10px ui-sans-serif"; ctx.fillText(`profondeur ${String(prof).replace(".", ",")} m · largeur ${String(2 * E).replace(".", ",")} m`, 4, Hc - 2);
  });
  const survoler = (e) => {
    const r = ref.current.getBoundingClientRect(), px = (e.clientX - r.left) * W / r.width, py = (e.clientY - r.top) * Hc / r.height;
    const i = Math.floor(px / sx), k = nzs - 1 - Math.floor(py / sz);
    if (i < 0 || i >= nx || k < 0 || k >= nzs) return setSurvol(null);
    setSurvol({ i, k });
  };
  let info = null;
  if (survol) {
    const v = idx(survol.i, j, survol.k), m = vx.mats[vx.mat[v]], pp = res.sol.pp[v];
    info = { v, m, pp, z: prof - (survol.k + 0.5) * vx.dz, x: -E + (survol.i + 0.5) * cell, da: vx.da[v] };
    if (pp) { info.th = thetaV(v); info.cc = res.sol.thcc[v]; info.pf = res.sol.thpf[v]; info.ts = pp.ts; info.psi = psiDeTheta(pp, info.th); info.rld = res.arbres[t] ? res.arbres[t].rld[v] : 0; }
  }
  const legende = ech === "rew" ? ["0 (PF)", "0,5", "1 (CC)"] : ech === "theta" ? [fmt(tMin, 0) + " %", fmt((tMin + tMax) / 2, 0) + " %", fmt(tMax, 0) + " %"] : [fmt(pMin, 1), fmt(-Math.sqrt(0.001 * -pMin), 2), "−0,001"];
  return <div className={card + " p-2"}>
    <div className="flex items-center gap-2 mb-1 flex-wrap"><span className={lbl}>Humidité du sol et racines, coupe par A{t + 1}</span><InfoModele id="solHydro" />
      <span className="text-[11px] text-slate-400">{res.jours[jr].d} {MOIS[res.jours[jr].m - 1]} · points blancs : racines</span>
      <span className="text-[11px] text-slate-400 ml-auto">Échelle</span><Sel v={ech} set={setEch} opts={Object.entries(ECHELLES_SOL)} w={200} />
      {ech === "theta" && <><span className="text-[10px] text-slate-400">de</span><NumIn v={tMin} min={0} max={tMax - 1} w="w-12" set={setTMin} /><span className="text-[10px] text-slate-400">à</span><NumIn v={tMax} min={tMin + 1} max={60} w="w-12" set={setTMax} /></>}
      {ech === "psi" && <><span className="text-[10px] text-slate-400">jusqu'à</span><NumIn v={pMin} step={0.5} min={-10} max={-0.1} w="w-14" set={setPMin} /><span className="text-[10px] text-slate-400">MPa</span></>}
    </div>
    <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) 250px", gap: 10 }}>
      <div>
        <canvas ref={ref} width={W} height={Hc} className="rounded border border-slate-700 w-full" data-testid="carte-sol" onMouseMove={survoler} onMouseLeave={() => setSurvol(null)} />
        <div className="flex items-center gap-2 mt-1 text-[10px] text-slate-400"><span>sec</span>
          <div style={{ flex: 1, height: 8, borderRadius: 4, background: `linear-gradient(90deg, ${couleurSec(0)}, ${couleurSec(0.5)}, ${couleurSec(1)})` }} /><span>humide</span></div>
        <div className="flex justify-between text-[10px] text-slate-500" style={{ paddingLeft: 24, paddingRight: 44 }}>{legende.map((l) => <span key={l}>{l}</span>)}</div>
      </div>
      <div className="text-[11px] text-slate-300" data-testid="voxel-info">
        {!info && <Help>Survole un voxel de la coupe pour lire son sol, sa teneur en eau, sa capacité au champ et son point de flétrissement.</Help>}
        {info && <>
          <div className="text-slate-100">{info.m.label}{info.m.kind === "surface" ? " (revêtement)" : ""}</div>
          <div className="text-slate-400">x = {fmt(info.x, 2)} m · profondeur {fmt(info.z, 2)} m{info.da ? ` · densité ${fmt(info.da, 2)}` : ""}</div>
          {info.pp && <BarreEau th={info.th} pf={info.pf} cc={info.cc} ts={info.ts} />}
          {info.pp && <div className={mono + " text-[11px] mt-1"} style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: "0 8px" }}>
            <span className="text-sky-300">θ du jour</span><span>{fmt(info.th * 100, 1)} %</span>
            <span className="text-amber-300">capacité au champ</span><span>{fmt(info.cc * 100, 1)} %</span>
            <span className="text-rose-300">point de flétrissement</span><span>{fmt(info.pf * 100, 1)} %</span>
            <span className="text-slate-400">saturation θs</span><span>{fmt(info.ts * 100, 1)} %</span>
            <span className="text-slate-400">réserve relative</span><span>{fmt(Math.max(0, Math.min(1, (info.th - info.pf) / Math.max(1e-6, info.cc - info.pf))) * 100, 0)} %</span>
            <span className="text-slate-400">potentiel ψ</span><span>{fmt(info.psi, info.psi > -0.1 ? 3 : 2)} MPa</span>
            <span className="text-slate-400">racines A{t + 1}</span><span>{info.rld > 0 ? fmt(info.rld, 2) + " cm/cm³" : "aucune"}</span>
          </div>}
        </>}
      </div>
    </div>
  </div>;
}
/* barre de teneur en eau : 0 → θs, repères PF et CC, remplissage = θ du jour */
function BarreEau({ th, pf, cc, ts }) {
  const W = 240, X = (v) => 4 + v / Math.max(0.01, ts) * (W - 8);
  return <svg width="100%" viewBox={`0 0 ${W} 40`} data-testid="barre-eau">
    <rect x="4" y="12" width={W - 8} height="12" rx="3" fill="#1e293b" stroke="#475569" />
    <rect x="4" y="12" width={Math.max(0, X(th) - 4)} height="12" rx="3" fill="#38bdf8" opacity="0.85" />
    <line x1={X(pf)} x2={X(pf)} y1="8" y2="28" stroke="#fb7185" strokeWidth="2" /><text x={X(pf)} y="37" fill="#fb7185" fontSize="9" textAnchor="middle">PF</text>
    <line x1={X(cc)} x2={X(cc)} y1="8" y2="28" stroke="#fbbf24" strokeWidth="2" /><text x={X(cc)} y="37" fill="#fbbf24" fontSize="9" textAnchor="middle">CC</text>
    <text x={W - 4} y="8" fill="#94a3b8" fontSize="9" textAnchor="end">θs</text><text x="4" y="8" fill="#94a3b8" fontSize="9">0</text>
  </svg>;
}

// ===== onglets/ModelesTab.jsx =====
/* Liste des modèles utilisés : la même information que les infobulles, en un seul endroit */
function ModelesTab() {
  return <div className="p-3" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(360px, 1fr))", gap: 12 }}>
    {Object.entries(MODELES).map(([k, m]) => <div key={k} className={card + " p-3"}>
      <div className="text-sm text-slate-100 font-semibold mb-1">{m.titre}</div>
      <div className={lbl + " text-emerald-300"}>Pourquoi ce choix</div><p className="text-xs text-slate-300 mb-2">{m.pourquoi}</p>
      <div className={lbl + " text-sky-300"}>Source</div><p className="text-xs text-slate-300 mb-2">{m.source}</p>
      <div className={lbl + " text-amber-300"}>Limites</div><p className="text-xs text-slate-300">{m.limites}</p>
    </div>)}
  </div>;
}

// ===== onglets/SceneTab.jsx =====
const OUTILS = [["select", "Sélection"], ["arbre", "Arbre"], ["arbuste", "Arbuste"], ["peindre", "Revêtement"], ["fosse", "Fosse"], ["compaction", "Compaction"], ["gomme", "Gomme"], ["coupe", "Ligne de coupe"]];
const AIDE = {
  select: "Clique sur un élément pour le modifier à droite. Glisse un arbre, un arbuste, une fosse ou une zone compactée pour le déplacer ; tire les poignées bleues d'une fosse ou d'une zone sélectionnée pour la redimensionner.",
  arbre: "Clique sur le plan pour planter l'arbre réglé ci-dessous.",
  arbuste: "Clique sur le plan pour placer l'arbuste réglé ci-dessous.",
  peindre: "Glisse sur le plan pour peindre le revêtement choisi (maille par maille).",
  fosse: "Glisse un rectangle pour dessiner une fosse de plantation.",
  compaction: "Glisse un rectangle pour marquer une zone de sol compacté.",
  gomme: "Clique sur un élément pour le supprimer, ou sur une maille pour lui rendre le revêtement de fond.",
  coupe: "Clique pour placer la ligne de coupe (vue en coupe et écorché 3D).",
};
const essOpts = ESSENCES.map((e) => [e.id, `${e.nom} (${e.latin})`]);
const surfOpts = Object.entries(SURFACES).map(([k, v]) => [k, v.label]);

function SceneTab({ scene, edit, undo, canUndo }) {
  const [tool, setTool] = useState("select"), [sel, setSel] = useState(null), [vue, setVue] = useState("coupe"), [ecorche, setEcorche] = useState(true);
  const [coupe, setCoupe] = useState({ axe: "x", pos: 0.25 });
  const [brush, setBrush] = useState({ arbre: { essence: "tilleul_c", mode: "tige", force: "16/18", classe: "300/350", projection: 0, ICS: 0.7, icsMode: "volume" }, arbuste: { mode: "conteneur", classe: "60/80" }, surf: "paill_org", fosse: { prof: 1.2, substrat: "substrat_fosse" }, compaction: { z2: 0.6, da: 1.8 } });
  const setB = (k, patch) => setBrush((b) => ({ ...b, [k]: { ...b[k], ...patch } }));
  const icsV = useMemo(() => appliquerIcsVolume(scene), [scene]);   // ICS provisoire des arbres en mode « volume de sol »
  const vx = useMemo(() => voxeliser(icsV.scene), [icsV]);
  const bilans = useMemo(() => bilanArbres(icsV.scene, vx), [icsV, vx]);
  const item = sel && scene[sel.type] && scene[sel.type][sel.index];
  const set = (patch) => edit((s) => { Object.assign(s[sel.type][sel.index], patch); });
  return <div style={{ display: "grid", gridTemplateColumns: "250px minmax(0,1fr) 320px", gap: 12 }} className="p-3">
    {/* ---- outils ---- */}
    <div className="flex flex-col gap-2">
      <div className={card + " p-2"}>
        <div className={lbl + " mb-1"}>Outils</div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 4 }}>
          {OUTILS.map(([k, t]) => <button key={k} onClick={() => setTool(k)} className={`text-xs px-2 py-1 rounded border ${tool === k ? "bg-sky-500/20 border-sky-500 text-sky-100" : "border-slate-700 text-slate-300"}`}>{t}</button>)}
        </div>
        <div className="mt-2"><Help>{AIDE[tool]}</Help></div>
        <button disabled={!canUndo} onClick={undo} className={`text-xs px-2 py-0.5 rounded border ${canUndo ? "border-slate-600 text-slate-300" : "border-slate-800 text-slate-600"}`}>Annuler</button>
      </div>
      {tool === "arbre" && <div className={card + " p-2"}>
        <div className={lbl + " mb-1"}>Arbre à planter</div>
        <ArbreForm a={brush.arbre} set={(p) => setB("arbre", p)} />
      </div>}
      {tool === "arbuste" && <div className={card + " p-2"}><div className={lbl + " mb-1"}>Arbuste à placer</div><ArbusteForm b={brush.arbuste} set={(p) => setB("arbuste", p)} /></div>}
      {tool === "peindre" && <div className={card + " p-2"}><div className={lbl + " mb-1 flex items-center gap-1"}>Revêtement <InfoModele id="revetements" /></div>
        <div className="flex flex-col gap-1">{surfOpts.map(([k, t]) => <button key={k} onClick={() => setBrush((b) => ({ ...b, surf: k }))} className={`flex items-center gap-2 text-xs px-2 py-0.5 rounded border ${brush.surf === k ? "border-sky-500 text-sky-100" : "border-transparent text-slate-300"}`}><span style={{ width: 12, height: 12, background: SURFACES[k].col, display: "inline-block", borderRadius: 2 }} />{t}<span className="ml-auto text-slate-500">Cr {fmt(SURFACES[k].cr, 2)}</span></button>)}</div>
      </div>}
      {tool === "fosse" && <div className={card + " p-2"}><div className={lbl + " mb-1"}>Nouvelle fosse</div>
        <Row label="Profondeur (m)"><NumIn v={brush.fosse.prof} step={0.05} min={0.3} max={scene.grid.prof} set={(v) => setB("fosse", { prof: v })} /></Row>
        <Row label="Substrat"><Sel v={brush.fosse.substrat} set={(v) => setB("fosse", { substrat: v })} opts={SUBSTRATS.map((k) => [k, SOLS[k].label])} w={140} /></Row>
      </div>}
      {tool === "compaction" && <div className={card + " p-2"}><div className={lbl + " mb-1 flex items-center gap-1"}>Nouvelle zone compactée <InfoModele id="sol" /></div>
        <Row label="Jusqu'à (m)"><NumIn v={brush.compaction.z2} step={0.05} min={0.1} max={scene.grid.prof} set={(v) => setB("compaction", { z2: v })} /></Row>
        <Row label="Densité (g/cm³)"><NumIn v={brush.compaction.da} step={0.05} min={1} max={2.2} set={(v) => setB("compaction", { da: v })} /></Row>
        <Help>Hors zone compactée, chaque matériau garde sa densité de référence (terre végétale 1,30, substrat de fosse 1,25, limon 1,40, remblai 1,70, grave 2,00). Une zone relève la densité jusqu'à la valeur choisie, sans jamais la baisser.</Help>
      </div>}
      <ParamsScene scene={scene} edit={edit} />
      <Legende vx={vx} />
    </div>
    {/* ---- vues ---- */}
    <div className="flex flex-col gap-2" style={{ minWidth: 0 }}>
      <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(0,1fr)", gap: 8 }}>
        <div><div className={lbl + " mb-1"}>Plan</div><Plan2D scene={scene} edit={edit} tool={tool} brush={brush} sel={sel} setSel={setSel} coupe={coupe} setCoupe={setCoupe} /></div>
        <div>
          <div className="flex items-center gap-2 mb-1"><Seg v={vue} set={setVue} opts={[["coupe", "Coupe"], ["3d", "Vue 3D"]]} />
            {vue === "3d" && <label className="text-[11px] text-slate-300 flex items-center gap-1"><input type="checkbox" checked={ecorche} onChange={(e) => setEcorche(e.target.checked)} />écorché du sol</label>}
            <span className="ml-auto"><Seg v={coupe.axe} set={(a) => setCoupe({ ...coupe, axe: a })} opts={[["x", "coupe O–E"], ["y", "coupe S–N"]]} /></span>
          </div>
          {vue === "coupe" ? <Coupe vx={vx} coupe={coupe} height={520} /> : <Vue3D vx={vx} coupe={coupe} ecorche={ecorche} />}
        </div>
      </div>
      <div className={card + " p-2"}>
        <div className={lbl + " mb-1"}>Arbres de la scène</div>
        <table className="w-full text-[11px] text-slate-300">
          <thead><tr className="text-slate-500 text-left"><th>#</th><th>Essence</th><th>Saisie</th><th className="text-right">H (m)</th><th className="text-right">Ø houppier (m)</th><th className="text-right">Fût (m)</th><th className="text-right"><span className="inline-flex items-center gap-1">ICS <InfoModele id="icsVolume" /></span></th>
            <th className="text-right"><span className="inline-flex items-center gap-1">Sol prospectable (m³) <InfoModele id="volume" /></span></th><th className="text-right">Sol compacté (m³)</th><th className="text-right">Surface foliaire (m²)</th></tr></thead>
          <tbody>{scene.arbres.map((a, i) => { const g = vx.arbres[i], b = bilans[i]; return <tr key={i} onClick={() => setSel({ type: "arbres", index: i })} className={`cursor-pointer ${sel && sel.type === "arbres" && sel.index === i ? "text-sky-200" : ""}`}>
            <td>A{i + 1}</td><td>{g.ess.nom}</td><td>{a.mode === "tige" ? `tige ${a.force}` : a.mode === "cepee" ? `cépée ${a.classe}` : "existant"}{a.projection ? ` + ${a.projection} ans` : ""}</td>
            <td className="text-right">{fmt(g.H)}</td><td className="text-right">{fmt(2 * g.rc)}</td><td className="text-right">{fmt(g.fut)}</td><td className="text-right">{a.mode === "existant" ? "—" : fmt(icsV.scene.arbres[i].ICS ?? 0.7, 2) + (a.icsMode === "volume" ? " (vol.)" : "")}</td>
            <td className="text-right">{fmt(b.utile)}{b.fosse ? "" : " *"}</td><td className="text-right">{fmt(b.compact)}</td><td className="text-right">{fmt(b.surfF, 0)}</td></tr>; })}</tbody>
        </table>
        <div className="text-[10px] text-slate-500 mt-1">* arbre hors fosse : volume compté sous l'aplomb du houppier, jusqu'à 1,5 m.</div>
      </div>
    </div>
    {/* ---- propriétés ---- */}
    <div className="flex flex-col gap-2">
      <div className={card + " p-2"}>
        <div className={lbl + " mb-1"}>{item ? { arbres: `Arbre A${sel.index + 1}`, arbustes: `Arbuste B${sel.index + 1}`, fosses: `Fosse F${sel.index + 1}`, compactions: `Zone compactée C${sel.index + 1}` }[sel.type] : "Propriétés"}</div>
        {!item && <Help>Choisis l'outil « Sélection » puis clique sur un élément du plan.</Help>}
        {item && sel.type === "arbres" && <>
          <ArbreForm a={item} set={set} ics={icsV.ics[sel.index]} />
          <Dims g={vx.arbres[sel.index]} b={bilans[sel.index]} />
        </>}
        {item && sel.type === "arbustes" && <ArbusteForm b={item} set={set} />}
        {item && sel.type === "fosses" && <>
          <Rect r={item} set={set} />
          <Row label="Profondeur (m)"><NumIn v={item.prof} step={0.05} min={0.3} max={scene.grid.prof} set={(v) => set({ prof: v })} /></Row>
          <Row label="Substrat"><Sel v={item.substrat} set={(v) => set({ substrat: v })} opts={SUBSTRATS.map((k) => [k, SOLS[k].label])} w={150} /></Row>
          <Row label="Impluvium (m²)" info="impluvium"><NumIn v={item.impluvium || 0} step={5} min={0} max={2000} set={(v) => set({ impluvium: v })} /></Row>
          <label className="flex items-center gap-2 text-[11px] text-slate-300 py-0.5"><input type="checkbox" checked={!!item.paroi} onChange={(e) => set({ paroi: e.target.checked })} />Parois étanches aux racines<InfoModele id="racines" /></label>
          <div className="text-[11px] text-slate-400 mt-1">Volume : {fmt(Math.abs((item.x2 - item.x1) * (item.y2 - item.y1)) * item.prof)} m³ (hors revêtement de surface conservé).</div>
        </>}
        {item && sel.type === "compactions" && <>
          <Rect r={item} set={set} />
          <Row label="De (m)"><NumIn v={item.z1} step={0.05} min={0} max={item.z2} set={(v) => set({ z1: v })} /></Row>
          <Row label="À (m)"><NumIn v={item.z2} step={0.05} min={item.z1} max={scene.grid.prof} set={(v) => set({ z2: v })} /></Row>
          <Row label="Densité (g/cm³)" info="sol"><NumIn v={item.da} step={0.05} min={1} max={2.2} set={(v) => set({ da: v })} /></Row>
        </>}
        {item && <button onClick={() => { edit((s) => { s[sel.type].splice(sel.index, 1); }); setSel(null); }} className="mt-2 text-xs px-2 py-0.5 rounded border border-rose-700 text-rose-300">Supprimer</button>}
      </div>
    </div>
  </div>;
}

function ArbreForm({ a, set, ics }) {
  const ess = essence(a.essence);
  return <div>
    <Row label="Essence"><Sel v={a.essence} set={(v) => set({ essence: v })} opts={essOpts} w={170} /></Row>
    <div className="text-[10px] text-slate-500 mb-1">{ess.feuillage} · port {PORTS[ess.port].toLowerCase()} · adulte ≈ {ess.Hadulte} m</div>
    <Row label="Saisie" info="pepiniere"><Seg v={a.mode} set={(v) => set({ mode: v })} opts={[["tige", "Tige"], ["cepee", "Cépée"], ["existant", "Existant"]]} /></Row>
    {a.mode === "tige" && <Row label="Force (cm)"><Sel v={a.force || "16/18"} set={(v) => set({ force: v })} opts={FORCES_TIGE.map((f) => [f.id, f.id])} w={90} /></Row>}
    {a.mode === "cepee" && <Row label="Hauteur (cm)"><Sel v={a.classe || "300/350"} set={(v) => set({ classe: v })} opts={CLASSES_CEPEE.map((c) => [c, c])} w={90} /></Row>}
    {a.mode === "existant" && <>
      <Row label="Hauteur (m)"><NumIn v={a.H ?? 8} step={0.5} min={1} max={40} set={(v) => set({ H: v })} /></Row>
      <Row label="Hauteur de fût (m)"><NumIn v={a.fut ?? 2.5} step={0.25} min={0} max={(a.H ?? 8) - 0.5} set={(v) => set({ fut: v })} /></Row>
      <Row label="Ø houppier (m)"><NumIn v={a.Dh ?? 6} step={0.5} min={0.5} max={30} set={(v) => set({ Dh: v })} /></Row>
      <Row label="Circonférence à 1,30 m (cm)"><NumIn v={a.circ ?? 80} step={5} min={5} max={600} set={(v) => set({ circ: v })} /></Row>
    </>}
    {a.mode !== "existant" && <>
      <Row label="Projection (ans)" info="omag"><input type="range" min={0} max={50} value={a.projection || 0} onChange={(e) => set({ projection: +e.target.value })} style={{ width: 100 }} /><span className="text-xs text-slate-200 w-8 text-right">{a.projection || 0}</span></Row>
      <Row label="Indice de site ICS" info={a.icsMode === "volume" ? "icsVolume" : "omag"}><Seg v={a.icsMode || "manuel"} set={(v) => set({ icsMode: v })} opts={[["volume", "Volume de sol"], ["manuel", "Manuel"]]} /></Row>
      {a.icsMode === "volume"
        ? (ics ? <div className="text-[10px] text-slate-400 mb-1">ICS indicatif {fmt(ics.ics, 2)} : {fmt(ics.utile)} m³ de sol prospectable pour {fmt(ics.vrec, 0)} m³ recommandés (houppier adulte de l'essence).</div>
               : <div className="text-[10px] text-slate-500 mb-1">Calculé une fois l'arbre placé sur le plan.</div>)
        : <Row label="Valeur"><NumIn v={a.ICS ?? 0.7} step={0.05} min={0.1} max={1} set={(v) => set({ ICS: v })} /></Row>}
    </>}
  </div>;
}
function ArbusteForm({ b, set }) {
  return <div>
    <Row label="Saisie" info="pepiniere"><Seg v={b.mode} set={(v) => set({ mode: v })} opts={[["conteneur", "Conteneur"], ["existant", "Existant"]]} /></Row>
    {b.mode === "conteneur" ? <Row label="Hauteur (cm)"><Sel v={b.classe || "60/80"} set={(v) => set({ classe: v })} opts={CLASSES_ARBUSTE.map((c) => [c, c])} w={90} /></Row> : <>
      <Row label="Hauteur (m)"><NumIn v={b.H ?? 1.5} step={0.1} min={0.2} max={6} set={(v) => set({ H: v })} /></Row>
      <Row label="Ø (m)"><NumIn v={b.Dh ?? 1.5} step={0.1} min={0.2} max={8} set={(v) => set({ Dh: v })} /></Row></>}
    <Row label="Feuillage" info="arbustesHydro"><Seg v={b.feuillage === "persistant" ? "persistant" : "caduc"} set={(v) => set({ feuillage: v })} opts={[["caduc", "Caduc"], ["persistant", "Persistant"]]} /></Row>
    <div className="text-[10px] text-slate-500">Dimensions dessinées : H {fmt(geomArbuste(b).H)} m · Ø {fmt(2 * geomArbuste(b).rc)} m</div>
  </div>;
}
function Rect({ r, set }) {
  return <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 4 }} className="mb-1">
    {[["x1", "x min"], ["x2", "x max"], ["y1", "y min"], ["y2", "y max"]].map(([k, t]) => <label key={k} className="text-[10px] text-slate-400 flex items-center justify-between gap-1">{t}<NumIn v={r[k]} step={0.5} w="w-14" set={(v) => set({ [k]: v })} /></label>)}
  </div>;
}
function Dims({ g, b }) {
  return <div className="mt-2">
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 4 }}>
      <Stat label="Hauteur" value={fmt(g.H)} unit="m" info="pepiniere" />
      <Stat label="Ø houppier" value={fmt(2 * g.rc)} unit="m" info="houppier" />
      <Stat label="Fût" value={fmt(g.fut)} unit="m" />
      <Stat label="DHP" value={fmt(g.dhp, 0)} unit="cm" />
      <Stat label="Sol prospectable" value={fmt(b.utile)} unit="m³" info="volume" />
      <Stat label="Sol compacté" value={fmt(b.compact)} unit="m³" info="sol" />
    </div>
    {g.age != null && <div className="text-[10px] text-slate-500 mt-1">Âge estimé : {g.age} ans · points d'inflexion OMAG : diamètre {g.Pd} ans, hauteur {g.Ph} ans.</div>}
  </div>;
}
function ParamsScene({ scene, edit }) {
  const g = scene.grid;
  // changement de maille ou d'emprise : les revêtements peints sont reportés au centre des nouvelles mailles
  const setG = (p) => edit((s) => {
    const old = Object.entries(s.cells).map(([k, v]) => [cellCenter(s, k), v]);
    Object.assign(s.grid, p); s.cells = {};
    if (p.cell == null && p.extent == null) { old.forEach(([[x, y], v]) => { s.cells[cellKey(s, x, y)] = v; }); return; }
    old.forEach(([[x, y], v]) => paintRect(s, x - g.cell / 2, y - g.cell / 2, x + g.cell / 2, y + g.cell / 2, v));
  });
  return <div className={card + " p-2"}>
    <div className={lbl + " mb-1"}>Scène</div>
    <Row label="Demi-emprise (m)"><NumIn v={g.extent} step={1} min={3} max={25} set={(v) => setG({ extent: v })} /></Row>
    <Row label="Maille (m)"><Sel v={String(g.cell)} set={(v) => setG({ cell: +v })} opts={[["0.25", "0,25"], ["0.5", "0,5"], ["1", "1"]]} w={70} /></Row>
    <Row label="Profondeur (m)"><NumIn v={g.prof} step={0.25} min={0.5} max={4} set={(v) => setG({ prof: v })} /></Row>
    <Row label="Sol en place" info="sol"><Sel v={scene.profil} set={(v) => edit((s) => { s.profil = v; })} opts={Object.entries(PROFILS).map(([k, p]) => [k, p.label])} w={130} /></Row>
    <Row label="Croissance des arbres isolés" info={"ratio_" + ((scene.croissance && scene.croissance.ratio) || "ville")}><Sel v={(scene.croissance && scene.croissance.ratio) || "ville"} set={(v) => edit((s) => { s.croissance = { ...(s.croissance || {}), ratio: v }; })} opts={Object.entries(RATIOS).map(([k, r]) => [k, r.label])} w={130} /></Row>
    <Row label="Revêtement de fond" info="revetements"><Sel v={scene.bg} set={(v) => edit((s) => { s.bg = v; })} opts={surfOpts} w={130} /></Row>
  </div>;
}
function Legende({ vx }) {
  const vus = vx.mats.filter((m) => m.kind !== "air");
  return <div className={card + " p-2"}>
    <div className={lbl + " mb-1"}>Légende (coupe et 3D)</div>
    {vus.map((m) => <div key={m.kind + m.id} className="flex items-center gap-2 text-[11px] text-slate-300"><span style={{ width: 10, height: 10, background: m.kind === "feuillage" ? "#3f8f4a" : m.col, display: "inline-block", borderRadius: 2 }} />{m.label}</div>)}
    <div className="flex items-center gap-2 text-[11px] text-slate-300"><span style={{ width: 10, height: 10, background: "#d0504a", display: "inline-block", borderRadius: 2 }} />Sol compacté (au-delà du seuil racinaire)</div>
  </div>;
}

// ===== physique/bilan.js =====
/* ============================================================
   BILAN HYDRIQUE SAISONNIER (étape 2) ET ÉTAT HYDRIQUE DE L'ARBRE (étape 3)
   ============================================================
   Pas de temps horaire, sur les voxels de sous-sol de la scène.
   Sol (par colonne de voxels) :
   - pluie × (1 − coefficient de ruissellement du revêtement) + impluvium de la fosse (surface amont × 0,9), répartis
     sur la fosse ; infiltration limitée par la conductivité à saturation de la première couche (excès = ruissellement) ;
   - redistribution gravitaire vers le bas au-delà de la capacité au champ, limitée par K(θ) (« réservoirs en cascade ») ;
     drainage libre au fond ; pas de remontée capillaire ni d'écoulement latéral ;
   - évaporation du sol : ETP de référence × ke(revêtement) × humidité relative de la couche de surface ;
   - strate basse (gazon, prairie, massif) : ETP = ETP de référence × Kc, répartie sur sa profondeur racinaire selon un
     profil de Jackson (β = 0,943, prairies tempérées : racines concentrées en surface), réduite par Feddes couche par couche ;
   - arbustes isolés : ETP = Kc (1,0) × ETP de référence × projection du houppier, zone racinaire cylindrique
     (rayon 1,5 × houppier, profondeur 0,3 + 0,4 H, β = 0,97), Feddes ;
   - PARTAGE SIMULTANÉ : chaque heure, tous les prélèvements voulus (arbres, strate, arbustes) sont calculés sur le même
     état du sol ; si un voxel ne peut pas tout fournir, chacun est réduit dans la même proportion (pas de priorité liée
     à l'ordre de calcul). L'évaporation du sol, en surface, est retirée avant.
   Arbre (chaque heure) :
   - demande : transpiration stomatique gs × DPV / P sur la surface foliaire, gs = gsmax × f(rayonnement) × f(houppier)
     × f(DPV) × f(ψfeuille), avec f(DPV) = 1 − 0,6 ln(DPV) au-delà de 1 kPa (Oren et al. 1999) ; plus une transpiration cuticulaire gmin × DPV / P ;
   - offre : somme sur les voxels racinés de g_i × (ψsol,i − ψcollet), g_i = conductance sol-racine (Gardner 1960)
     en série avec la conductance radiale des racines ; ψcollet est la valeur qui équilibre offre et demande ;
   - ψfeuille = ψcollet − E / kplante ; la cavitation (PLC) suit la courbe de vulnérabilité de l'essence au potentiel
     de la tige, sans réparation pendant la saison, et réduit kplante (SurEau simplifié, Cochard et al. 2021) ;
   - fermeture stomatique à 50 % au potentiel P12 de la courbe de vulnérabilité (Martin-StPaul et al. 2017) ;
   - si le sol ne peut plus fournir la demande au-delà de la fermeture stomatique, la transpiration résiduelle
     (cuticulaire) puise dans la réserve d'eau de la plante ; à mesure qu'elle se vide, le potentiel de la tige descend
     de P12 − 1 MPa vers P50 − 2 MPa : c'est ce qui fait monter la cavitation en sécheresse prolongée. La réserve se
     reconstitue la nuit quand le sol le permet. (Pas de capacitance détaillée par organe, contrairement à SurEau.)
   - arrosage optionnel des arbres plantés : volume hebdomadaire apporté sur la motte (le lundi, en une fois).
   ETP de l'arbre = transpiration sans limitation par l'eau du sol ; ETR = transpiration simulée. */

const NLUT = 400;
/* profils racinaires (Jackson et al. 1996, part des racines au-dessus de z cm = 1 − β^z) */
const BETA_STRATE = 0.943, BETA_ARBUSTE = 0.97, KC_ARBUSTE = 1.0;
/* réduction de Feddes : 1 au-dessus de −0,05 MPa, 0 au point de flétrissement (−1,5 MPa) */
const feddes = (ps) => (ps >= -0.05 ? 1 : ps <= -1.5 ? 0 : (ps + 1.5) / 1.45);
/* tables ψ(Se) et K(Se) par jeu de paramètres, pour aller vite */
function lut(pp) {
  const psi = new Float64Array(NLUT + 1), K = new Float64Array(NLUT + 1);
  for (let q = 0; q <= NLUT; q++) { const th = pp.tr + (pp.ts - pp.tr) * q / NLUT; psi[q] = Math.max(-20, psiDeTheta(pp, th)); K[q] = conductivite(pp, th); }
  return { psi, K };
}
const plc = (psi, P50, pente) => 1 / (1 + Math.exp(pente / 25 * (psi - P50)));
const psi12 = (P50, pente) => P50 + 25 * Math.log(0.88 / 0.12) / pente;
/* surface foliaire relative (phénologie simple) : caducs feuillés du 15 avril au 31 octobre, rampes de 20 jours */
function phenologie(ess, jour) {
  if (ess.feuillage === "persistant") return 1;
  if (jour < 105 || jour > 315) return 0;
  return Math.min(1, (jour - 105) / 20, (315 - jour) / 20);
}
const phenoCaduc = (jour) => phenologie({ feuillage: "caduc" }, jour);
const JD = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
const jourAn = (m, d) => JD[m - 1] + d;

function simulerSaison(s, vx, met, opt = {}) {
  const debut = opt.debut || { m: 4, d: 1 }, fin = opt.fin || { m: 9, d: 30 }, reserve0 = opt.reserveInit != null ? opt.reserveInit : 1, arrosage = opt.arrosage || 0;
  const { nx, ny, nzs, cell, dz, mat, da, mats, idx, xc } = vx, NC = nx * ny, Vv = cell * cell * dz, Ac = cell * cell;
  const elev = met.site.elev || 0, Patm = pressionKPa(elev);
  /* ---- sol ---- */
  const N = NC * nzs, pp = new Array(N), TS = new Float64Array(N), TR = new Float64Array(N), INV = new Float64Array(N), th = new Float64Array(N), thcc = new Float64Array(N), thpf = new Float64Array(N), lutOf = new Array(N), luts = new Map();
  for (let v = 0; v < N; v++) {
    const m = mats[mat[v]], p = paramsHydro(m.id, da[v], s.sol); if (!p) continue;
    pp[v] = p; TS[v] = p.ts; TR[v] = p.tr; INV[v] = NLUT / (p.ts - p.tr); thcc[v] = thetaCC(p); thpf[v] = thetaPF(p); th[v] = thpf[v] + Math.min(0.999, reserve0) * (thcc[v] - thpf[v]);
    const key = [p.tr, p.ts, p.a, p.n, p.ks].join(); if (!luts.has(key)) luts.set(key, lut(p)); lutOf[v] = luts.get(key);
  }
  const qOf = (v) => { const q = Math.round((th[v] - TR[v]) * INV[v]); return q < 0 ? 0 : q > NLUT ? NLUT : q; };
  const psiV = (v) => lutOf[v].psi[qOf(v)], KV = (v) => lutOf[v].K[qOf(v)];
  const kTop = new Int16Array(NC).fill(-1), surf = new Array(NC), fos = new Int16Array(NC).fill(-1);
  for (let c = 0; c < NC; c++) {
    const i = c % nx, j = (c - i) / nx; surf[c] = SURFACES[vx.surfCol[c]];
    for (let k = nzs - 1; k >= 0; k--) if (pp[idx(i, j, k)]) { kTop[c] = k; break; }
    fos[c] = s.fosses.findIndex((f) => inRect(f, xc(i), xc(j)));
  }
  const nFos = s.fosses.map((_, q) => { let n = 0; for (let c = 0; c < NC; c++) if (fos[c] === q) n++; return n; });
  const stock = () => { let w = 0; for (let v = 0; v < N; v++) if (pp[v]) w += th[v] * Vv; return w; };
  /* ---- arbres : racines et conductances fixes ---- */
  const arbres = s.arbres.map((a, t) => {
    const g = vx.arbres[t], ess = g.ess, R = racinesArbre(s, vx, t), list = [];
    for (let v = 0; v < N; v++) if (R.rld[v] > 0 && pp[v]) {
      const Lm = R.rld[v] * 1e4, L = Lm * Vv, rb = 1 / Math.sqrt(Math.PI * Lm), rr = 3e-4;
      list.push({ v, L, geo: 2 * Math.PI / Math.log(Math.max(1.5, rb / rr)), gRad: L * 3.4e-4 });
    }
    let LAmax = 0; for (let v = 0; v < vx.own.length; v++) if (vx.own[v] === t) LAmax += vx.lad[v] * cell * cell * vx.dza;
    // voxels de la motte (arrosage) : colonnes dans le rayon de motte, couche supérieure
    const motte = []; const rM = Math.max(0.25, (g.motte || 0.5) / 2);
    for (let c = 0; c < NC; c++) { const i = c % nx, j = (c - i) / nx; if (kTop[c] >= 0 && Math.hypot(xc(i) - a.x, xc(j) - a.y) <= rM + cell / 2) motte.push(c); }
    return { a, g, ess, R, list, LAmax, PLC: 0, W: ess.hyd.Cs * LAmax, proj: Math.PI * g.rc * g.rc, jours: [], cumul: null, motte, arrose: a.mode !== "existant" };
  });
  /* ---- arbustes isolés : zone racinaire cylindrique sous le houppier, profil de Jackson ---- */
  const arbustes = s.arbustes.map((b, q) => {
    const g = vx.arbustes[q], rR = Math.max(0.3, 1.5 * g.rc), pr = Math.min(1.2, 0.3 + 0.4 * g.H), list = [];
    for (let c = 0; c < NC; c++) {
      const i = c % nx, j = (c - i) / nx; if (kTop[c] < 0 || Math.hypot(xc(i) - b.x, xc(j) - b.y) > rR + cell / 2) continue;
      for (let k = kTop[c]; k >= 0 && (kTop[c] - k) * dz < pr; k--) { const v = idx(i, j, k); if (!pp[v]) continue; const acc = accessibilite(mats[mat[v]], da[v]); if (acc > 0) list.push({ v, w: acc * Math.pow(BETA_ARBUSTE, (kTop[c] - k + 0.5) * dz * 100) }); }
    }
    const sw = list.reduce((a, r) => a + r.w, 0) || 1; list.forEach((r) => { r.w /= sw; });
    return { idx: q, b, g, list, proj: Math.PI * g.rc * g.rc, caduc: b.feuillage !== "persistant", jours: [], cumul: null };
  });
  /* ---- boucle horaire ---- */
  const H = indicesPeriode(met, debut, fin), jours = [], cartes = [], thetas = [], st0 = stock();
  const bil = { pluie: 0, impluvium: 0, arrosage: 0, infiltration: 0, ruissellement: 0, drainage: 0, evaporation: 0, strate: 0, transpiration: 0, arbustes: 0 };
  const strate = { ETP: 0, ETR: 0, aire: 0 }; for (let c = 0; c < NC; c++) if (surf[c].strate && kTop[c] >= 0) strate.aire += Ac;
  let jour = null;
  /* prélèvements voulus de l'heure (voxel, m³, consommateur : −1 strate, 1000 + t arbre, 2000 + q arbuste) */
  const dem = new Float64Array(N), fac = new Float64Array(N), marque = new Uint8Array(N), touches = [], pv = [], pw = [], po = [];
  const vouloir = (v, w, o) => { if (!marque[v]) { marque[v] = 1; touches.push(v); } dem[v] += w; pv.push(v); pw.push(w); po.push(o); };
  const nouveauJour = (x) => { jour = { m: x.m, d: x.d, ET0: 0, P: 0, sETP: 0, sETR: 0, met: { Tmoy: 0, Tmin: 99, Tmax: -99, HR: 0, DPV: 0, DPVmax: 0, Rg: 0, vent: 0, n: 0 } }; jours.push(jour); arbres.forEach((T) => T.jours.push({ ETP: 0, ETR: 0, psiPd: null, psiMin: 0, PLC: 0, feuilles: 0 })); arbustes.forEach((B) => B.jours.push({ ETP: 0, ETR: 0, feuilles: 0 })); };
  for (const hi of H) {
    const x = met.h[hi]; if (!jour || jour.m !== x.m || jour.d !== x.d) nouveauJour(x);
    const ET0 = et0Horaire(x, elev) / 1000, P = x.P / 1000, D = dpvKPa(x.Ta, x.RH), jA = jourAn(x.m, x.d);
    jour.ET0 += ET0 * 1000; jour.P += P * 1000;
    { const mt = jour.met; mt.n++; mt.Tmoy += x.Ta; mt.Tmin = Math.min(mt.Tmin, x.Ta); mt.Tmax = Math.max(mt.Tmax, x.Ta); mt.HR += x.RH; mt.DPV += D; mt.DPVmax = Math.max(mt.DPVmax, D); mt.Rg += x.Rg * 0.0036; mt.vent += x.ws; }   // météo du jour (Rg en MJ/m²/j)
    /* pluie, impluvium, arrosage, infiltration */
    const infiltre = (c, w) => {
      const k0 = kTop[c], i = c % nx, j = (c - i) / nx, vTop = idx(i, j, k0), inf = Math.min(w, pp[vTop].ks);
      bil.ruissellement += (w - inf) * Ac; bil.infiltration += inf * Ac;
      let reste = inf;
      for (let k = k0; k >= 0 && reste > 0; k--) { const v = idx(i, j, k); if (!pp[v]) break; const place = (pp[v].ts - th[v]) * dz, q = Math.min(place, reste); th[v] += q / dz; reste -= q; }
      if (reste > 0) { bil.ruissellement += reste * Ac; bil.infiltration -= reste * Ac; }
    };
    for (let c = 0; c < NC; c++) {
      if (kTop[c] < 0) continue;
      let w = P * (1 - surf[c].cr); bil.pluie += P * Ac;
      if (fos[c] >= 0) { const f = s.fosses[fos[c]], imp = (f.impluvium || 0) * P * 0.9 / (nFos[fos[c]] * Ac); w += imp; bil.impluvium += imp * Ac; }
      if (w > 0) infiltre(c, w);
    }
    if (arrosage > 0 && x.hr === 8 && jours.length % 7 === 1) for (const T of arbres) if (T.arrose && T.motte.length) {
      const w = arrosage / 1000 / (T.motte.length * Ac); bil.arrosage += arrosage / 1000; for (const c of T.motte) infiltre(c, w);
    }
    /* évaporation du sol et strate basse */
    for (let c = 0; c < NC; c++) {
      const k0 = kTop[c]; if (k0 < 0) continue; const i = c % nx, j = (c - i) / nx, sf = surf[c];
      if (sf.ke > 0 && ET0 > 0) { const v = idx(i, j, k0), f = Math.max(0, Math.min(1, (th[v] - thpf[v]) / (thcc[v] - thpf[v]))), e = Math.min(ET0 * sf.ke * f, Math.max(0, th[v] - pp[v].tr - 1e-4) * dz); th[v] -= e / dz; bil.evaporation += e * Ac; }
      if (sf.strate && ET0 > 0) {
        // strate basse : demande Kc × ET0 répartie selon son profil racinaire (dense en surface), réduite par Feddes couche par couche
        const nk = Math.max(1, Math.round(sf.strate.prof / dz)), Tp = ET0 * sf.strate.Kc * Ac; let sw = 0;
        for (let k = k0; k > k0 - nk && k >= 0; k--) if (pp[idx(i, j, k)]) sw += Math.pow(BETA_STRATE, (k0 - k + 0.5) * dz * 100);
        for (let k = k0; k > k0 - nk && k >= 0 && sw > 0; k--) { const v = idx(i, j, k); if (!pp[v]) continue; const w = Tp * Math.pow(BETA_STRATE, (k0 - k + 0.5) * dz * 100) / sw * feddes(psiV(v)); if (w > 0) vouloir(v, w, -1); }
        strate.ETP += Tp; jour.sETP += Tp;
      }
    }
    /* arbustes isolés : Kc × ET0 sur la projection du houppier, réparti sur la zone racinaire, réduit par Feddes */
    for (const B of arbustes) {
      const Jb = B.jours[B.jours.length - 1], ph = B.caduc ? phenoCaduc(jA) : 1; if (ph <= 0 || ET0 <= 0) continue; Jb.feuilles = 1;
      const Tp = ET0 * KC_ARBUSTE * ph * B.proj; Jb.ETP += Tp * 1000; B.hT = 0;
      for (const r of B.list) { const w = Tp * r.w * feddes(psiV(r.v)); if (w > 0) vouloir(r.v, w, 2000 + B.idx); }
    }
    /* arbres */
    const fL = 1 - Math.exp(-x.Rg / 150);
    for (let t = 0; t < arbres.length; t++) {
      const T = arbres[t], J = T.jours[T.jours.length - 1], hy = T.ess.hyd, phen = phenologie(T.ess, jA), LA = T.LAmax * phen;
      if (LA <= 0 || !T.list.length) continue;
      J.feuilles = 1;
      const fcan = (1 - Math.exp(-0.5 * T.ess.lai)) / (0.5 * T.ess.lai), conv = LA * D / Patm * 0.018 * 3600;   // kg/h par mol/m²/s
      const fD = D > 1 ? Math.max(0.1, 1 - 0.6 * Math.log(D)) : 1;   // réponse au déficit de vapeur (Oren et al. 1999)
      const Es = hy.gsmax * fL * fcan * fD * conv, Ec = hy.gmin * conv, kx = hy.Kl * 1e-3 * 0.018 * 3600 * LA * (1 - T.PLC), p12 = psi12(hy.P50, hy.pente);
      const fs = (pl) => 1 / (1 + Math.exp(4 * (p12 - pl)));
      // potentiel du sol et conductance sol-racine de chaque voxel, regroupés par classes de 0,05 MPa pour aller vite
      const nl = T.list.length, ps = new Float64Array(nl), gs = new Float64Array(nl), NB = 400, BG = new Float64Array(NB), BP = new Float64Array(NB);
      let psMax = -20;
      for (let q = 0; q < nl; q++) {
        const r = T.list[q]; ps[q] = psiV(r.v); const gSoil = r.L * r.geo * KV(r.v) * 1000 * 102; gs[q] = 1 / (1 / Math.max(1e-12, gSoil) + 1 / r.gRad);
        if (ps[q] > psMax) psMax = ps[q]; const b = Math.min(NB - 1, Math.floor(-ps[q] * 20)); BG[b] += gs[q]; BP[b] += gs[q] * ps[q];
      }
      const offre = (pc) => { let S = 0; for (let b = 0; b < NB; b++) if (BG[b] > 0) { const pm = BP[b] / BG[b]; if (pm > pc) S += BG[b] * (pm - pc); } return S; };
      const demande = (pc) => { let lo = Ec, hi = Ec + Es; for (let it = 0; it < 16; it++) { const E = (lo + hi) / 2; if (Ec + Es * fs(pc - E / kx) > E) lo = E; else hi = E; } return (lo + hi) / 2; };
      const Wmax = hy.Cs * LA, pLim = p12 - 1, pMort = hy.P50 - 2;
      let pc, E, pTige;
      if (offre(pLim) >= demande(pLim)) {
        let lo = pLim, hi = psMax;
        for (let it = 0; it < 24; it++) { const m = (lo + hi) / 2; if (offre(m) > demande(m)) lo = m; else hi = m; }
        pc = (lo + hi) / 2; E = demande(pc);
        if (x.hr === 4 || x.Rg <= 0) T.W = Math.min(Wmax, T.W + Math.max(0, offre(pLim) - demande(pLim)));   // recharge nocturne de la réserve
        pTige = pc - E / kx / 2;
      } else {
        // sol insuffisant au-delà de la fermeture stomatique : la réserve de la plante comble le déficit
        pc = pLim; E = Ec; const S = offre(pLim), deficit = Math.max(0, E - S);   // stomates fermés : seule reste la fuite cuticulaire
        T.W = Math.max(0, T.W - deficit);
        if (T.W <= 0) E = S;
        pTige = pLim - (1 - T.W / Math.max(1e-9, Wmax)) * (pLim - pMort);
      }
      // prélèvement par voxel, au prorata de g_i (ψsol,i − ψcollet)
      const Sof = offre(pc), Eps = Math.min(E, Sof);
      if (Sof > 0) for (let q = 0; q < nl; q++) if (ps[q] > pc) vouloir(T.list[q].v, Eps * gs[q] * (ps[q] - pc) / Sof / 1000, 1000 + t);
      T.hE = E; T.hEps = Eps / 1000; T.hPris = 0; T.hLA = LA; T.hEc = Ec; T.hFcan = fcan;
      const Epot = Ec + Es, pl = Math.min(pTige, pc - E / kx);
      T.PLC = Math.max(T.PLC, plc(pTige, hy.P50, hy.pente));
      J.ETP += Epot; J.psiMin = Math.min(J.psiMin, Math.max(-20, pl)); J.PLC = T.PLC; if (x.hr === 4) J.psiPd = pc;
    }
    /* partage simultané : chaque voxel fournit au plus l'eau au-dessus de θr ; si la somme des prélèvements voulus
       (arbres, strate basse, arbustes) la dépasse, chacun est réduit dans la même proportion. L'ordre de calcul
       ne donne donc aucune priorité : les racines denses et les plantes les plus « assoiffées » prennent le plus. */
    for (const v of touches) { const dispo = Math.max(0, th[v] - pp[v].tr - 1e-4) * Vv; fac[v] = dem[v] > dispo ? dispo / dem[v] : 1; }
    let pStrate = 0;
    for (let n = 0; n < pv.length; n++) {
      const v = pv[n], w = pw[n] * fac[v], o = po[n]; th[v] -= w / Vv;
      if (o < 0) pStrate += w; else if (o < 2000) arbres[o - 1000].hPris += w; else arbustes[o - 2000].hT += w;
    }
    for (const v of touches) { dem[v] = 0; marque[v] = 0; }
    touches.length = 0; pv.length = 0; pw.length = 0; po.length = 0;
    strate.ETR += pStrate; jour.sETR += pStrate; bil.strate += pStrate;
    for (const B of arbustes) if (B.hT) { B.jours[B.jours.length - 1].ETR += B.hT * 1000; bil.arbustes += B.hT; B.hT = 0; }
    for (const T of arbres) {
      if (T.hE == null) continue;
      let E = T.hE; const manque = Math.max(0, T.hEps - T.hPris) * 1000;   // kg non fournis par le sol (concurrence)
      if (manque > 0) { T.W -= manque; if (T.W < 0) { E = Math.max(0, E + T.W); T.W = 0; } }
      const Jt = T.jours[T.jours.length - 1]; Jt.ETR += E; bil.transpiration += T.hPris; T.hE = null;
      // température des feuilles (bilan d'énergie) : feuille au soleil (haut du houppier) et feuille moyenne
      const kgVersMol = 1 / (0.018 * 3600 * T.hLA), Es = Math.max(0, E - T.hEc), d = largeurFeuille(T.ess.id);
      const tSol = temperatureFeuille(x.Ta, x.RH, x.Rg, x.ws, d, (Es / T.hFcan + Math.min(E, T.hEc)) * kgVersMol, 1);
      const tMoy = temperatureFeuille(x.Ta, x.RH, x.Rg, x.ws, d, E * kgVersMol, T.hFcan);
      if (Jt.TfSol == null || tSol > Jt.TfSol) Jt.TfSol = tSol; if (Jt.TfMoy == null || tMoy > Jt.TfMoy) Jt.TfMoy = tMoy;
      if (Jt.dTf == null || tSol - x.Ta > Jt.dTf) Jt.dTf = tSol - x.Ta;
    }
    /* redistribution gravitaire et drainage */
    for (let c = 0; c < NC; c++) {
      const k0 = kTop[c]; if (k0 < 0) continue; const i = c % nx, j = (c - i) / nx;
      for (let k = k0; k >= 0; k--) {
        const v = idx(i, j, k); if (th[v] <= thcc[v] + 1e-5 || !pp[v]) continue;
        let q = Math.min((th[v] - thcc[v]) * dz, KV(v));
        if (k > 0) { const b = v - NC; if (!pp[b]) continue; q = Math.min(q, (TS[b] - th[b]) * dz); th[b] += q / dz; } else bil.drainage += q * Ac;
        th[v] -= q / dz;
      }
    }
    if (x.hr === 23) { const carte = new Uint8Array(N); for (let v = 0; v < N; v++) if (pp[v]) carte[v] = Math.round(255 * Math.max(0, Math.min(1, (th[v] - thpf[v]) / Math.max(1e-6, thcc[v] - thpf[v])))); cartes.push(carte); const tq = new Uint8Array(N); for (let v = 0; v < N; v++) if (pp[v]) tq[v] = Math.min(255, Math.round(th[v] * 400)); thetas.push(tq); }
  }
  /* ---- synthèse ---- */
  arbres.forEach((T) => {
    let ETP = 0, ETR = 0, stress = 0, joursStress = 0, psiMin = 0, nf = 0;
    T.jours.forEach((J) => { J.ratio = J.ETP > 0 ? J.ETR / J.ETP : null; if (!J.feuilles || J.ratio == null) return; nf++; ETP += J.ETP; ETR += J.ETR; stress += 1 - J.ratio; if (J.ratio < 0.5) joursStress++; psiMin = Math.min(psiMin, J.psiMin); });
    let TfMax = null, dTs = 0, nT = 0; T.jours.forEach((J) => { if (J.TfSol == null) return; if (TfMax == null || J.TfSol > TfMax) TfMax = J.TfSol; dTs += J.dTf; nT++; });
    T.cumul = { ETP, ETR, ratio: ETP > 0 ? ETR / ETP : null, mmETP: ETP / T.proj, mmETR: ETR / T.proj, stress, joursStress, joursFeuilles: nf, PLCmax: T.PLC, psiMin, TfMax, dTfMoy: nT ? dTs / nT : null };
  });
  arbustes.forEach((B) => {
    let ETP = 0, ETR = 0, stress = 0, nf = 0;
    B.jours.forEach((J) => { J.ratio = J.ETP > 0 ? J.ETR / J.ETP : null; if (!J.feuilles || J.ratio == null) return; nf++; ETP += J.ETP; ETR += J.ETR; stress += 1 - J.ratio; });
    B.cumul = { ETP, ETR, ratio: ETP > 0 ? ETR / ETP : null, mmETP: ETP / B.proj, mmETR: ETR / B.proj, stress, joursFeuilles: nf };
  });
  jours.forEach((J) => { J.sRatio = J.sETP > 0 ? J.sETR / J.sETP : null; const mt = J.met, n = Math.max(1, mt.n); mt.Tmoy /= n; mt.HR /= n; mt.DPV /= n; mt.vent /= n; });
  return {
    jours, cartes, thetas, THETA_PAS: 1 / 400, sol: { pp, thcc: Float32Array.from(thcc), thpf: Float32Array.from(thpf) }, bil: { ...bil, stockDebut: st0, stockFin: stock() },
    strate: { ...strate, ratio: strate.ETP > 0 ? strate.ETR / strate.ETP : null, mmETP: strate.aire ? strate.ETP / strate.aire * 1000 : 0, mmETR: strate.aire ? strate.ETR / strate.aire * 1000 : 0 },
    arbustes: arbustes.map((B) => ({ jours: B.jours, cumul: B.cumul, proj: B.proj, voxels: B.list.length })),
    arbres: arbres.map((T) => ({ jours: T.jours, cumul: T.cumul, racines: { colonise: T.R.colonise, confinement: T.R.confinement, longueur: T.R.longueur, front: T.R.front }, rld: T.R.rld, LAmax: T.LAmax, proj: T.proj })),
  };
}

// ===== physique/climat.js =====
/* ============================================================
   CLIMAT HORAIRE POUR LE BILAN HYDRIQUE
   ============================================================
   Série horaire { site, h: [{ m, d, hr, Ta, RH, ws, Rg, P }] } : mois, jour, heure (0-23), T air (°C), HR (%),
   vent à 10 m (m/s), rayonnement global horizontal (W/m²), pluie (mm/h).
   ETP de référence (gazon) : Penman-Monteith FAO-56 au pas horaire (Allen et al. 1998, équation 53). */

const JOURS_MOIS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
function datesAnnee(n) { const out = []; let m = 1, d = 1, hr = 0; for (let i = 0; i < n; i++) { out.push([m, d, hr]); if (++hr === 24) { hr = 0; if (++d > JOURS_MOIS[(m - 1) % 12]) { d = 1; m = m % 12 + 1; } } } return out; }
function meteoIntegree() {
  const rows = METEO_PARIS_DATA.split(";"), dt = datesAnnee(rows.length);
  return { site: METEO_PARIS_SITE, source: "Paris Montsouris 2025-26 (intégré)", h: rows.map((r, i) => { const c = r.split(",").map(Number); return { m: dt[i][0], d: dt[i][1], hr: dt[i][2], Ta: c[0] / 10, RH: c[1], ws: c[2] / 10, Rg: c[3], P: c[4] / 10 }; }) };
}
/* Lecture d'un fichier EPW : Ta col. 7, HR col. 9, rayonnement global col. 14, vent col. 22, pluie col. 34 (999 = manquant → 0). */
function lireEPWHydro(text, nom) {
  const L = text.split(/\r?\n/), loc = L[0].split(","), h = []; let pluieManquante = 0;
  for (let i = 8; i < L.length; i++) {
    const c = L[i].split(","); if (c.length < 22) continue;
    let P = c.length > 33 ? +c[33] : NaN; if (!(P >= 0 && P < 900)) { P = 0; pluieManquante++; }
    h.push({ m: +c[1], d: +c[2], hr: +c[3] - 1, Ta: +c[6], RH: +c[8], ws: +c[21], Rg: Math.max(0, +c[13] || 0), P });
  }
  return { site: { city: loc[1], lat: +loc[6], lon: +loc[7], tz: +loc[8], elev: +loc[9] || 0 }, source: nom || loc[1], h, pluieManquante };
}
const esatKPa = (T) => 0.6108 * Math.exp(17.27 * T / (T + 237.3));
const dpvKPa = (T, RH) => Math.max(0, esatKPa(T) * (1 - RH / 100));
const pressionKPa = (z) => 101.3 * Math.pow((293 - 0.0065 * z) / 293, 5.26);
/* ETP de référence FAO-56 horaire (mm/h). Rn = 0,77 Rs − Rnl ; Rnl avec un facteur de nébulosité fixe de 0,6 ; G = 0,1 Rn le jour, 0,5 Rn la nuit. */
function et0Horaire(x, elev = 0) {
  const T = x.Ta, es = esatKPa(T), ea = es * x.RH / 100, D = 4098 * es / Math.pow(T + 237.3, 2), g = 0.000665 * pressionKPa(elev);
  const u2 = Math.max(0.5, x.ws * 0.748), Rs = x.Rg * 0.0036;   // MJ/m²/h
  const Rnl = 4.903e-9 / 24 * Math.pow(T + 273.16, 4) * (0.34 - 0.14 * Math.sqrt(Math.max(0, ea))) * 0.6;
  const Rn = 0.77 * Rs - Rnl, G = Rs > 0 ? 0.1 * Rn : 0.5 * Rn;
  return Math.max(0, (0.408 * D * (Rn - G) + g * 37 / (T + 273) * u2 * (es - ea)) / (D + g * (1 + 0.34 * u2)));
}
/* indices horaires d'une période (dates au format { m, d }) */
function indicesPeriode(met, debut, fin) {
  const k = (m, d) => m * 100 + d, a = k(debut.m, debut.d), b = k(fin.m, fin.d), out = [];
  met.h.forEach((x, i) => { const v = k(x.m, x.d); if (v >= a && v <= b) out.push(i); });
  return out;
}

// ===== physique/constantes.js =====
/* Repris de l'outil UTCI (michael-nha/Outil-UTCI, src/physique/constantes.js, v3.4) sans modification de la physique. */
/* ============================================================
   ÉDITEUR SPATIAL DE SCÈNE RADIATIVE — grille 2D/3D + lancer de rayons
   ============================================================ */
const SIG = 5.670e-8, D2R = Math.PI / 180, R2D = 180 / Math.PI, K = (c) => c + 273.15;
const angDiff = (a, b) => { const d = ((a - b) % 360 + 540) % 360 - 180; return Math.abs(d); };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/* ---------- soleil / atmosphère ---------- */
function esat(ta) { const g = [-2836.5744, -6028.076559, 19.54263612, -0.02737830188, 0.000016261698, 7.0229056e-10, -1.8680009e-13]; const tk = ta + 273.15; let e = 2.7150305 * Math.log(tk); for (let i = 0; i < 7; i++) e += g[i] * Math.pow(tk, i - 2); return Math.exp(e) * 0.01; }
function doy(m, d) { const c = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334]; return c[(m - 1) % 12] + d; }

// ===== physique/essences.js =====
/* ============================================================
   BIBLIOTHÈQUE D'ESSENCES (première version)
   ============================================================
   Essences courantes des espaces publics en France, de climat tempéré à méditerranéen.
   VALEURS PROVISOIRES : ordres de grandeur issus de fiches pépinières et de la littérature générale,
   pour le dessin et la projection de croissance. Elles seront recalées sur la base SESAME
   (Arbres_V4-2-4) et sur la littérature (paramètres OMAG, hydrauliques medfate) aux étapes suivantes.

   Champs :
   - feuillage : "caduc" | "persistant" ; port : forme d'enveloppe du houppier (voir PORTS) ;
   - Hadulte (m), Dh (m) : hauteur et diamètre de houppier adultes en contexte urbain courant ;
   - lai : indice de surface foliaire du houppier en pleine feuillaison (m²/m²) ;
   - omag : potentiel physiologique (Hmax m, Dmax cm, Ch cm/an et Cd cm/an au point d'inflexion, Amax ans). */

const PORTS = {
  ovoide:     "Ovoïde",
  spherique:  "Sphérique",
  etale:      "Étalé",
  conique:    "Conique",
  colonnaire: "Colonnaire",
  parasol:    "Parasol",
};

const E = (id, nom, latin, feuillage, port, Hadulte, Dh, lai, croissance, Hmax, Dmax, Ch, Cd, Amax) =>
  ({ id, nom, latin, feuillage, port, Hadulte, Dh, lai, croissance, omag: { Hmax, Dmax, Ch, Cd, Amax } });

const ESSENCES = [
  E("platane",      "Platane commun",        "Platanus × acerifolia",       "caduc",      "etale",      25, 18, 4.0, "rapide",  35, 150, 60, 1.4, 300),
  E("tilleul_c",    "Tilleul à petites feuilles", "Tilia cordata",          "caduc",      "ovoide",     18, 10, 4.5, "moyenne", 25, 100, 40, 0.9, 300),
  E("tilleul_t",    "Tilleul argenté",       "Tilia tomentosa",             "caduc",      "ovoide",     20, 12, 4.5, "moyenne", 25, 100, 40, 0.9, 250),
  E("erable_ch",    "Érable champêtre",      "Acer campestre",              "caduc",      "spherique",  12, 8,  4.0, "moyenne", 15, 60,  35, 0.7, 150),
  E("erable_pl",    "Érable plane",          "Acer platanoides",            "caduc",      "spherique",  18, 12, 4.5, "rapide",  25, 80,  50, 1.0, 150),
  E("erable_sy",    "Érable sycomore",       "Acer pseudoplatanus",         "caduc",      "ovoide",     20, 13, 4.5, "rapide",  30, 100, 50, 1.0, 300),
  E("erable_mo",    "Érable de Montpellier", "Acer monspessulanum",         "caduc",      "spherique",  8,  7,  3.5, "lente",   12, 50,  25, 0.5, 150),
  E("chene_pe",     "Chêne pédonculé",       "Quercus robur",               "caduc",      "etale",      22, 16, 5.0, "lente",   35, 150, 35, 0.8, 500),
  E("chene_ro",     "Chêne sessile",         "Quercus petraea",             "caduc",      "ovoide",     22, 14, 5.0, "lente",   35, 130, 35, 0.8, 500),
  E("chene_ce",     "Chêne chevelu",         "Quercus cerris",              "caduc",      "ovoide",     20, 14, 4.5, "moyenne", 30, 100, 45, 0.9, 200),
  E("chene_pu",     "Chêne pubescent",       "Quercus pubescens",           "caduc",      "etale",      12, 10, 3.5, "lente",   20, 80,  25, 0.6, 300),
  E("chene_ve",     "Chêne vert",            "Quercus ilex",                "persistant", "spherique",  12, 10, 4.5, "lente",   20, 80,  25, 0.6, 400),
  E("frene_co",     "Frêne commun",          "Fraxinus excelsior",          "caduc",      "ovoide",     22, 13, 3.5, "rapide",  35, 100, 55, 1.1, 200),
  E("frene_fl",     "Frêne à fleurs",        "Fraxinus ornus",              "caduc",      "spherique",  10, 8,  3.5, "moyenne", 15, 50,  35, 0.7, 120),
  E("frene_os",     "Frêne oxyphylle",       "Fraxinus angustifolia",       "caduc",      "ovoide",     18, 11, 3.5, "rapide",  25, 80,  50, 1.0, 150),
  E("micocoulier",  "Micocoulier de Provence","Celtis australis",           "caduc",      "spherique",  18, 14, 4.0, "moyenne", 25, 100, 40, 0.9, 300),
  E("sophora",      "Sophora du Japon",      "Styphnolobium japonicum",     "caduc",      "spherique",  15, 13, 3.0, "moyenne", 25, 80,  40, 0.9, 150),
  E("fevier",       "Févier d'Amérique",     "Gleditsia triacanthos",       "caduc",      "etale",      16, 12, 2.5, "rapide",  25, 80,  50, 1.0, 150),
  E("zelkova",      "Zelkova du Japon",      "Zelkova serrata",             "caduc",      "etale",      16, 14, 4.0, "moyenne", 25, 90,  40, 0.9, 200),
  E("orme",         "Orme résistant (cultivars)", "Ulmus 'Lutèce', 'Resista'","caduc",    "ovoide",     18, 12, 4.0, "rapide",  25, 90,  55, 1.1, 150),
  E("charme",       "Charme commun",         "Carpinus betulus",            "caduc",      "ovoide",     14, 9,  5.0, "moyenne", 20, 60,  35, 0.6, 150),
  E("ostrya",       "Charme-houblon",        "Ostrya carpinifolia",         "caduc",      "ovoide",     12, 8,  4.0, "moyenne", 18, 50,  35, 0.6, 150),
  E("bouleau",      "Bouleau verruqueux",    "Betula pendula",              "caduc",      "ovoide",     15, 7,  3.0, "rapide",  25, 50,  60, 0.9, 90),
  E("aulne",        "Aulne de Corse",        "Alnus cordata",               "caduc",      "conique",    15, 8,  4.0, "rapide",  25, 60,  60, 1.0, 100),
  E("merisier",     "Merisier",              "Prunus avium",                "caduc",      "ovoide",     15, 9,  3.5, "rapide",  25, 60,  50, 0.9, 90),
  E("poirier",      "Poirier de Chine",      "Pyrus calleryana",            "caduc",      "ovoide",     10, 6,  3.5, "moyenne", 15, 40,  35, 0.6, 80),
  E("liquidambar",  "Copalme d'Amérique",    "Liquidambar styraciflua",     "caduc",      "conique",    16, 9,  4.0, "moyenne", 25, 70,  45, 0.8, 150),
  E("ginkgo",       "Ginkgo",                "Ginkgo biloba",               "caduc",      "conique",    18, 9,  3.0, "lente",   30, 90,  30, 0.6, 1000),
  E("koelreuteria", "Savonnier",             "Koelreuteria paniculata",     "caduc",      "spherique",  9,  7,  3.0, "moyenne", 12, 40,  35, 0.6, 80),
  E("parrotia",     "Arbre de fer",          "Parrotia persica",            "caduc",      "etale",      8,  8,  4.0, "lente",   10, 35,  25, 0.5, 100),
  E("alisier",      "Alisier blanc",         "Sorbus aria",                 "caduc",      "ovoide",     10, 6,  3.5, "moyenne", 15, 40,  35, 0.6, 100),
  E("arbre_judee",  "Arbre de Judée",        "Cercis siliquastrum",         "caduc",      "etale",      8,  7,  3.0, "moyenne", 12, 35,  30, 0.5, 100),
  E("pin_pa",       "Pin parasol",           "Pinus pinea",                 "persistant", "parasol",    16, 12, 3.0, "moyenne", 25, 90,  40, 0.9, 250),
  E("pin_no",       "Pin noir",              "Pinus nigra",                 "persistant", "conique",    20, 8,  3.5, "moyenne", 35, 90,  45, 0.8, 300),
  E("olivier",      "Olivier",               "Olea europaea",               "persistant", "spherique",  7,  6,  3.0, "lente",   12, 60,  20, 0.5, 1000),
  E("magnolia",     "Magnolia à grandes fleurs","Magnolia grandiflora",     "persistant", "ovoide",     12, 8,  4.5, "lente",   20, 60,  30, 0.6, 150),
  E("peuplier_co",  "Peuplier fastigié",     "Populus nigra 'Italica'",     "caduc",      "colonnaire", 25, 5,  3.5, "rapide",  30, 60,  60, 1.2, 90),
];
const essence = (id) => ESSENCES.find((e) => e.id === id) || ESSENCES[0];

/* Rayon relatif de l'enveloppe du houppier (0..1) à la hauteur relative zc (0 = base du houppier, 1 = sommet). */
function enveloppe(port, zc) {
  if (zc < 0 || zc > 1) return 0;
  const ell = (c) => Math.sqrt(Math.max(0, 1 - Math.pow((zc - c) / Math.max(c, 1 - c), 2)));
  switch (port) {
    case "conique":    return Math.max(0, 1 - 0.95 * zc) * Math.min(1, zc * 6 + 0.4);
    case "colonnaire": return 0.9 * Math.sqrt(Math.max(0, 1 - Math.pow(2 * zc - 1, 8)));
    case "etale":      return ell(0.42);
    case "parasol":    return zc < 0.35 ? 0.35 + 1.8 * zc : Math.sqrt(Math.max(0, 1 - Math.pow((zc - 0.35) / 0.65, 2)));
    case "ovoide":     return ell(0.45) * (1 - 0.15 * zc);
    default:           return ell(0.5);
  }
}

/* ---- Traits hydrauliques et racinaires (VALEURS PROVISOIRES, ordres de grandeur) ----
   P50 : potentiel de perte de 50 % de conductance du xylème des branches (MPa), d'après les synthèses
   de vulnérabilité à la cavitation (Choat et al. 2012, base Xylem Functional Traits) ; à remplacer par les
   paramètres medfate (SpParamsFR) et les critères SESAME. pente : pente de la courbe de vulnérabilité (%/MPa).
   gsmax : conductance stomatique maximale (mol H2O/m²/s). beta : profil racinaire vertical de Jackson et al. (1996).
   Kl : conductance hydraulique de la plante rapportée à la surface foliaire (mmol/m²/s/MPa) ; gmin : conductance
   cuticulaire (mol/m²/s) ; Cs : réserve d'eau mobilisable de la plante (kg par m² de feuilles).
   vRac : vitesse d'avancée du front racinaire (m/an), selon la vitesse de croissance de l'essence. */
const P50 = {
  platane: -2.2, tilleul_c: -2.7, tilleul_t: -2.8, erable_ch: -4.0, erable_pl: -3.0, erable_sy: -3.3, erable_mo: -4.5,
  chene_pe: -2.8, chene_ro: -3.0, chene_ce: -3.5, chene_pu: -4.0, chene_ve: -5.5, frene_co: -2.9, frene_fl: -4.0, frene_os: -3.5,
  micocoulier: -4.0, sophora: -3.0, fevier: -3.5, zelkova: -3.0, orme: -2.8, charme: -3.8, ostrya: -4.0, bouleau: -2.3,
  aulne: -2.0, merisier: -3.0, poirier: -3.5, liquidambar: -2.5, ginkgo: -3.5, koelreuteria: -3.5, parrotia: -3.0,
  alisier: -3.5, arbre_judee: -4.0, pin_pa: -3.5, pin_no: -3.3, olivier: -6.0, magnolia: -3.0, peuplier_co: -1.8,
};
const V_RAC = { lente: 0.3, moyenne: 0.5, rapide: 0.7 };
for (const e of ESSENCES) {
  const resineux = e.id.startsWith("pin_");
  e.hyd = { P50: P50[e.id] ?? -3, pente: resineux ? 45 : 60, gsmax: e.feuillage === "persistant" ? 0.18 : 0.25, Kl: 3, gmin: 0.002, Cs: 1 };
  e.rac = { beta: e.id.startsWith("chene") || e.id === "pin_pa" ? 0.98 : 0.97, vRac: V_RAC[e.croissance] || 0.5 };
}

// ===== physique/feuille.js =====
/* ============================================================
   TEMPÉRATURE DES FEUILLES : bilan d'énergie d'une feuille (Campbell et Norman 1998, chap. 14)
   ============================================================
   Par m² de feuille (deux faces) :
     rayonnement absorbé = aCL × (Rg dessus + albédo du sol × Rg dessous) + εf × (L ciel + L sol)
                        = 2 εf σ Tf⁴ + 2 cp gHa (Tf − Ta) + λ E
   - aCL = 0,5 : absorptivité moyenne des feuilles pour le rayonnement solaire (PAR 0,85, proche infrarouge 0,2) ;
   - L ciel : émissivité de l'air de Brutsaert (1975), 1,24 (ea/Ta)^(1/7), ciel clair ;
   - L sol : sol à la température de l'air (pas encore de température de surface du sol) ;
   - gHa = 1,4 × 0,135 √(u/d) mol/m²/s par face (convection forcée, × 1,4 pour la turbulence en extérieur),
     d = 0,72 × largeur de feuille, u = 0,7 × vent à 10 m (vent dans le houppier) ;
   - E : transpiration de la feuille issue du bilan hydrique (stomates, potentiels, sécheresse), en mol/m²/s ;
   - feuille au soleil : rayonnement global plein, transpiration de la feuille de haut de houppier ;
     feuille moyenne : rayonnement et transpiration moyens du houppier (facteur d'ombrage interne, loi de Beer).
   La température est obtenue par Newton sur l'équation complète (Tf⁴ non linéarisé). */

const SIGMA = 5.67e-8, CP_AIR = 29.3, LAMBDA_EAU = 44000, EPS_FEUILLE = 0.97, A_SOLAIRE = 0.5, ALBEDO_SOL = 0.15;

/* largeur caractéristique des feuilles (m), ordre de grandeur par essence (folioles pour les feuilles composées) ;
   valeurs provisoires */
const LARGEUR_FEUILLE = {
  platane: 0.15, tilleul_c: 0.05, tilleul_t: 0.08, erable_ch: 0.06, erable_pl: 0.12, erable_sy: 0.12, erable_mo: 0.05,
  chene_pe: 0.06, chene_ro: 0.10, chene_ce: 0.06, chene_pu: 0.05, chene_ve: 0.03, frene_co: 0.03, frene_fl: 0.03, frene_os: 0.02,
  micocoulier: 0.04, sophora: 0.02, fevier: 0.01, zelkova: 0.04, orme: 0.05, charme: 0.04, ostrya: 0.04, bouleau: 0.04,
  aulne: 0.06, merisier: 0.05, poirier: 0.04, liquidambar: 0.10, ginkgo: 0.05, koelreuteria: 0.03, parrotia: 0.06,
  alisier: 0.07, arbre_judee: 0.09, pin_pa: 0.002, pin_no: 0.002, olivier: 0.012, magnolia: 0.10, peuplier_co: 0.08,
};
const largeurFeuille = (id) => LARGEUR_FEUILLE[id] ?? 0.05;

/* Ta °C, RH %, Rg W/m² (global horizontal), vent m/s à 10 m, d largeur de feuille (m),
   Eleaf transpiration (mol/m²/s de feuille), fRay part du rayonnement global reçue (1 au soleil) → Tf °C */
function temperatureFeuille(Ta, RH, Rg, vent, d, Eleaf, fRay = 1) {
  const TK = Ta + 273.15, es = 0.6108 * Math.exp(17.27 * Ta / (Ta + 237.3)), ea = es * RH / 100;
  const epsCiel = Math.min(1, 1.24 * Math.pow(ea * 10 / TK, 1 / 7)), Lciel = epsCiel * SIGMA * TK ** 4, Lsol = SIGMA * TK ** 4;
  const Rabs = A_SOLAIRE * Math.max(0, Rg) * fRay * (1 + ALBEDO_SOL) + EPS_FEUILLE * (Lciel + Lsol);
  const u = Math.max(0.2, 0.7 * vent), gHa = 1.4 * 0.135 * Math.sqrt(u / (0.72 * Math.max(0.001, d)));
  const LE = LAMBDA_EAU * Math.max(0, Eleaf);
  let T = TK;
  for (let it = 0; it < 30; it++) {
    const f = Rabs - 2 * EPS_FEUILLE * SIGMA * T ** 4 - 2 * CP_AIR * gHa * (T - TK) - LE, df = -8 * EPS_FEUILLE * SIGMA * T ** 3 - 2 * CP_AIR * gHa;
    const dT = f / df; T -= dT; if (Math.abs(dT) < 1e-4) break;
  }
  return T - 273.15;
}

// ===== physique/hydro_sol.js =====
/* ============================================================
   HYDRODYNAMIQUE DU SOL : van Genuchten (1980) – Mualem
   ============================================================
   θ(h) = θr + (θs − θr) [1 + (α|h|)^n]^−m, m = 1 − 1/n ; K(Se) = Ks Se^L [1 − (1 − Se^(1/m))^m]², avec le paramètre
   de connectivité L = −1 recommandé par Schaap et Leij (2000) plutôt que 0,5 (meilleure conductivité en sol sec).
   Capacité au champ et point de flétrissement : selon la référence choisie (retention.js), la courbe est recalée.
   h en m de colonne d'eau (1 MPa ≈ 102 m). θ est ramené au volume total du voxel par la part de terre fine.
   Compaction : au-delà de la densité de référence, porosité plafonnée à 1 − da/2,65 et Ks divisé par
   exp(6 × Δda) (hypothèse de l'outil : environ ÷ 6 pour + 0,3 g/cm³). */

const M_PAR_MPA = 102, L_MUALEM = -1;
const PSI_CC = -0.033, PSI_PF = -1.5;   // capacité au champ et point de flétrissement (MPa)
/* ref : réglages de sol de la scène { reference, manuel } (voir retention.js) ; par défaut la référence française. */
function paramsHydro(id, da, ref) {
  const p = SOLS[id]; if (!p || p.kind === "surface") return null;
  const daV = da || p.da, dda = Math.max(0, daV - p.da), ts = Math.min(p.ts, Math.max(p.tr + 0.05, 1 - daV / 2.65 + (p.ts - (1 - p.da / 2.65))));
  const r = (ref && REFERENCES_SOL[ref.reference]) ? ref.reference : REF_SOL_DEFAUT, psiCC = REFERENCES_SOL[r].psiCC;
  const man = ref && ref.manuel && ref.manuel[id];
  let tr = p.tr, tsF = dda > 0 ? ts : p.ts, a = p.a, n = p.n, cible = null;
  if (man && man.cc > man.pf && man.pf >= 0) cible = { cc: man.cc / p.fines, pf: man.pf / p.fines };
  else if (r !== "carsel" && p.aisne) cible = bruandCCPF(p.aisne, p.hz, (p.daFine || p.da) + (daV - p.da), r === "bruand20");
  if (cible) { const f = recalerVG(tr, tsF, cible.cc, cible.pf, -psiCC * M_PAR_MPA, -PSI_PF * M_PAR_MPA); tr = f.tr; tsF = f.ts; a = f.a; n = f.n; }
  return { tr: tr * p.fines, ts: tsF * p.fines, a, n, m: 1 - 1 / n, ks: p.ks / 1000 * Math.exp(-6 * dda), psiCC, source: man ? "manuel" : (cible ? r : "carsel") };   // ks en m/h
}
/* Capacité au champ, point de flétrissement et réserve utile (mm/m) d'un matériau à sa densité de référence. */
function retentionMateriau(id, ref, da) {
  const pp = paramsHydro(id, da, ref); if (!pp) return null;
  const cc = thetaCC(pp), pf = thetaPF(pp); return { cc, pf, ru: (cc - pf) * 1000, source: pp.source };
}
function theta(pp, psi) {          // psi en MPa (≤ 0)
  if (psi >= 0) return pp.ts;
  const h = -psi * M_PAR_MPA; return pp.tr + (pp.ts - pp.tr) * Math.pow(1 + Math.pow(pp.a * h, pp.n), -pp.m);
}
function psiDeTheta(pp, th) {
  const Se = Math.min(1, Math.max(1e-6, (th - pp.tr) / (pp.ts - pp.tr))); if (Se >= 0.9999) return 0;
  return -Math.pow(Math.pow(Se, -1 / pp.m) - 1, 1 / pp.n) / pp.a / M_PAR_MPA;
}
function conductivite(pp, th) {    // m/h
  const Se = Math.min(1, Math.max(0, (th - pp.tr) / (pp.ts - pp.tr)));
  return Se <= 0 ? 0 : pp.ks * Math.min(1, Math.pow(Se, L_MUALEM)) * Math.pow(1 - Math.pow(1 - Math.pow(Se, 1 / pp.m), pp.m), 2);
}
const thetaCC = (pp) => theta(pp, pp.psiCC || PSI_CC), thetaPF = (pp) => theta(pp, PSI_PF);

// ===== physique/meteo.js =====
/* Repris de l'outil UTCI (michael-nha/Outil-UTCI, src/physique/meteo.js, v3.4) sans modification de la physique. */

/* ---- EPW ---- */
function parseEPW(text) {
  const lines = text.split(/\r?\n/);
  const loc = lines[0].split(",");
  const site = { city: loc[1], lat: parseFloat(loc[6]), lon: parseFloat(loc[7]), tz: parseFloat(loc[8]), elev: parseFloat(loc[9]) };
  const hours = [];
  for (let i = 8; i < lines.length; i++) {
    const c = lines[i].split(","); if (c.length < 22) continue;
    hours.push({ year: +c[0], month: +c[1], day: +c[2], hour: +c[3] - 0.5, Ta: +c[6], RH: +c[8], DNI: +c[14], DHI: +c[15], ws: +c[21] });
  }
  return { site, hours };
}
const doyIndex = (m, d) => { const c = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334]; return c[(m - 1) % 12] + d; };
/* trouve l'index EPW le plus proche d'un (mois,jour,heure) */
function epwIndex(epw, m, d, hour, year) { let best = 0, bd = 1e9; for (let i = 0; i < epw.hours.length; i++) { const h = epw.hours[i]; const yp = (year && h.year && h.year !== year) ? 1e7 : 0; const dd = yp + Math.abs((doyIndex(h.month, h.day) - doyIndex(m, d)) * 24 + (h.hour - hour)); if (dd < bd) { bd = dd; best = i; } } return best; }
function buildDayProfile(epw, month, day, year, irrSrc, tau) {
  const s = epw.site, out = [];
  for (let h = 0; h < 24; h++) {
    const r = epw.hours[epwIndex(epw, month, day, h + 0.5, year)];
    const sp = sunPos(s.lat, s.lon, month, day, h + 0.5, s.tz);
    const el = Math.max(0, Math.sin(sp.h * D2R));
    let DNI, DHI;
    if (irrSrc === "clear") { const cs = clearSky(sp.h, sp.N, tau || 0.72); DNI = sp.h > 0 ? cs.DNI : 0; DHI = sp.h > 0 ? cs.Ddiff : 0; }
    else { DNI = sp.h > 0 ? r.DNI : 0; DHI = r.DHI; }
    const Ghdir = sp.h > 0 ? DNI * el : 0, Ghdiff = DHI;
    out.push({ Ghdir, Ghdiff, DNI, hsun: sp.h, azsun: sp.az, Tair: r.Ta, Tsky: skyTemp(r.Ta, r.RH, 0), ws: r.ws, ET: Math.max(0, 0.25 * (Ghdir + Ghdiff)) });
  }
  return out;
}
/* conditions initiales : liste de profils-jours (dernier = jour d'étude).
   1 jour -> équilibre diurne périodique ; N+1 jours -> spin-up (jour-0 équilibré, puis intégration vers l'avant). */
const asDayList = (days) => Array.isArray(days[0]) ? days : [days];
function precedingDates(month, day, year, n) {
  const base = new Date(Date.UTC(year || 2020, month - 1, day)), out = [];
  for (let k = n; k >= 1; k--) { const dd = new Date(base); dd.setUTCDate(dd.getUTCDate() - k); out.push({ month: dd.getUTCMonth() + 1, day: dd.getUTCDate(), year }); }
  out.push({ month, day, year });
  return out;
}
function dayListFor(epw, date, irrSrc, tau, initCond) {
  const n = (initCond && initCond.mode === "prev") ? Math.max(0, Math.min(15, Math.round(initCond.days || 0))) : 0;
  return precedingDates(date.month, date.day, date.year, n).map((dt) => buildDayProfile(epw, dt.month, dt.day, dt.year, irrSrc, tau));
}
function epwInterp(epw, m, d, t, year) {
  const i0 = epwIndex(epw, m, d, t, year), r0 = epw.hours[i0];
  const dir = t >= r0.hour ? 1 : -1, i1 = Math.max(0, Math.min(epw.hours.length - 1, i0 + dir)), r1 = epw.hours[i1];
  const span = r1.hour - r0.hour; let fr = span !== 0 ? (t - r0.hour) / span : 0; fr = Math.max(0, Math.min(1, fr));
  const L = (a, b) => a + (b - a) * fr;
  return { Ta: L(r0.Ta, r1.Ta), RH: L(r0.RH, r1.RH), ws: L(r0.ws, r1.ws), DNI: L(r0.DNI, r1.DNI), DHI: L(r0.DHI, r1.DHI) };
}
const MONTH1 = ["", "J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"];
const dstr = (h) => h ? `${h.day}/${h.month}` : "";

// ===== physique/meteo_paris.js =====
/* Météo horaire intégrée : Paris Montsouris, année réelle 2025-26 (EPW de l outil UTCI, data/meteo/), 8760 h.
   Colonnes par heure : Ta (×10 °C), HR (%), vent à 10 m (×10 m/s), rayonnement global horizontal (W/m²), pluie (×10 mm).
   Fichier généré par scripts/meteo_integree.mjs : ne pas modifier à la main. */
const METEO_PARIS_SITE = {"city":"Paris Montsouris","lat":48.8217,"lon":2.3378,"tz":1,"elev":78,"annee":2026};
const METEO_PARIS_DATA = "-5,90,19,0,0;-8,91,17,0,0;-11,92,18,0,0;-10,93,13,0,0;-4,93,16,0,0;-5,93,19,0,0;-3,93,25,0,0;7,90,21,0,0;11,87,19,0,0;9,86,28,18,0;15,84,31,31,0;31,76,34,33,0;36,74,22,36,0;45,72,26,32,0;43,74,34,19,0;43,76,24,11,0;41,78,30,2,0;40,78,45,0,0;36,80,51,0,0;34,81,42,0,0;34,82,52,0,0;33,83,37,0,0;31,84,44,0,0;34,84,49,0,0;34,84,40,0,0;31,85,49,0,0;31,87,32,0,0;29,87,40,0,0;26,88,38,0,0;27,87,41,0,0;26,86,33,0,0;27,87,37,0,0;25,87,45,0,0;28,86,30,30,0;43,81,38,61,0;47,78,34,133,0;52,79,58,202,2;22,90,39,200,14;23,91,17,150,12;26,91,21,73,2;27,90,28,17,0;28,88,32,0,0;26,88,27,0,0;21,85,25,0,0;13,84,16,0,0;11,82,20,0,0;10,80,16,0,0;7,79,19,0,0;3,81,18,0,0;1,82,20,0,0;-4,82,23,0,0;-7,85,16,0,0;-12,86,26,0,0;-16,87,17,0,0;-5,79,31,0,0;7,78,37,0,0;6,85,38,0,0;10,83,45,98,0;19,83,36,176,0;29,78,24,234,0;38,69,49,262,2;39,61,42,229,0;37,54,42,144,0;35,49,59,58,0;29,55,40,12,0;27,57,30,0,0;22,60,21,0,0;20,63,27,0,0;18,63,22,0,0;15,65,23,0,0;11,68,16,0,0;6,72,15,0,0;2,74,17,0,0;-6,78,15,0,0;-12,82,17,0,0;-14,84,16,0,0;-11,81,18,0,0;-15,83,10,0,0;-23,86,15,0,0;-25,89,19,0,0;-13,84,20,0,0;-13,85,14,16,0;5,76,14,23,0;21,68,19,22,0;30,60,20,23,0;30,57,43,21,0;30,56,27,18,0;30,54,28,12,0;25,57,27,4,0;15,62,21,0,0;7,68,18,0,0;2,72,13,0,0;-2,75,17,0,0;0,71,22,0,0;-3,72,20,0,0;-7,75,16,0,0;-16,79,20,0,0;-19,82,23,0,0;-26,84,27,0,0;-33,87,23,0,0;-41,88,29,0,0;-42,91,25,0,0;-39,92,29,0,0;-35,93,33,0,0;-33,93,36,0,4;-30,92,38,24,2;-24,92,35,33,0;-19,90,24,40,0;-16,89,28,45,0;-9,90,35,50,0;-9,90,26,39,0;-9,92,23,16,0;-10,93,14,5,0;-9,93,0,0,0;-8,93,5,0,0;-3,92,13,0,0;1,91,14,0,0;-2,90,26,0,0;-2,91,16,0,0;-1,90,31,0,6;-3,88,26,0,6;-10,88,21,0,2;-10,89,22,0,0;-17,91,17,0,0;-19,92,24,0,0;-22,92,26,0,0;-21,92,17,0,0;-20,91,20,0,0;-21,91,20,0,2;-16,92,20,41,2;-2,88,8,83,8;17,83,14,112,2;22,82,12,107,0;30,75,14,91,0;24,74,29,70,0;21,73,25,34,0;14,82,21,9,2;2,88,24,0,0;-8,89,21,0,0;-15,89,30,0,0;-19,91,35,0,0;-18,92,28,0,0;-15,93,32,0,0;-15,92,37,0,0;-14,93,43,0,0;-19,92,47,0,0;-18,92,45,0,0;-16,92,45,0,0;-14,91,51,0,0;-14,90,56,0,0;-13,89,56,0,0;-15,91,52,0,0;-16,94,58,0,0;-16,94,66,99,0;-13,94,44,165,0;-7,93,41,173,0;0,92,15,153,0;9,90,23,120,0;16,89,18,65,0;22,89,20,23,0;12,90,24,4,0;12,93,31,0,0;13,91,28,0,0;18,90,37,0,0;15,92,9,0,0;20,92,30,0,0;29,92,39,0,0;29,93,31,0,0;30,93,30,0,0;29,94,21,0,0;27,95,26,0,0;27,96,29,0,0;28,96,31,0,0;29,96,21,0,0;31,96,13,0,0;39,97,19,0,0;48,97,29,0,0;61,97,33,96,0;62,93,40,170,0;62,92,34,197,0;62,92,30,154,2;63,92,29,97,0;65,94,25,66,4;64,95,36,39,2;69,96,42,15,12;85,97,49,0,6;90,95,48,0,0;91,94,55,0,4;95,94,74,0,2;100,93,75,0,2;101,92,88,0,12;89,83,77,0,2;90,75,63,0,0;88,69,87,0,0;84,69,100,0,0;81,70,85,0,0;80,68,97,0,0;76,68,104,0,0;74,71,96,0,0;73,72,83,0,0;72,69,82,0,0;74,65,86,56,0;71,71,84,115,0;65,77,65,153,2;70,72,80,148,0;66,73,64,149,0;60,78,66,121,0;64,74,56,56,0;60,77,54,15,0;56,77,56,0,0;55,79,47,0,0;51,83,48,0,2;54,78,47,0,0;51,76,46,0,0;51,78,46,0,0;47,81,53,0,6;48,77,54,0,0;47,78,43,0,0;46,76,60,0,0;48,74,62,0,0;44,77,45,0,0;45,73,42,0,0;43,73,58,0,0;43,73,52,0,0;40,71,45,0,0;42,68,49,26,0;43,69,62,40,0;44,70,60,45,0;44,68,51,43,0;47,64,70,39,0;47,64,67,29,0;48,65,47,13,0;46,64,59,4,0;45,64,63,0,0;41,68,48,0,0;37,70,40,0,0;36,73,32,0,0;36,75,30,0,0;35,74,42,0,0;31,73,40,0,0;24,76,21,0,0;24,77,18,0,0;19,80,19,0,0;14,83,18,0,0;8,85,14,0,0;1,88,20,0,0;1,89,23,0,0;0,89,25,0,0;0,89,22,0,0;6,88,22,64,0;15,83,21,143,0;30,75,46,226,0;39,73,51,246,0;46,69,35,214,0;46,68,49,163,0;46,69,58,84,0;44,70,32,20,0;43,70,42,0,0;41,68,34,0,0;42,64,45,0,0;42,64,43,0,0;42,65,47,0,0;40,71,58,0,0;40,75,54,0,4;42,76,41,0,0;49,82,61,0,0;52,85,49,0,0;56,89,50,0,0;64,91,51,0,0;78,90,72,0,0;80,90,53,0,0;86,90,49,0,0;91,89,62,0,0;94,91,60,31,6;101,89,60,49,0;107,86,49,57,0;108,83,46,78,0;104,78,59,85,0;107,73,54,66,0;108,73,61,36,0;113,72,55,10,0;113,73,48,0,0;114,75,48,0,0;116,75,56,0,0;114,73,38,0,0;113,74,33,0,0;109,79,45,0,0;104,83,35,0,0;98,85,40,0,0;96,82,30,0,0;95,79,33,0,0;96,76,29,0,0;96,75,30,0,0;91,76,41,0,0;89,76,31,0,0;85,77,23,0,0;85,76,40,0,0;87,75,42,88,0;96,70,45,150,0;105,66,37,197,0;120,60,38,235,0;129,58,39,216,0;123,62,35,153,0;122,66,31,84,0;117,70,24,22,0;112,72,25,0,0;111,72,32,0,0;107,73,25,0,0;101,75,26,0,0;102,75,33,0,0;106,73,27,0,0;104,73,24,0,0;98,76,21,0,0;93,79,17,0,0;88,81,11,0,0;94,80,33,0,0;94,80,22,0,0;95,84,22,0,0;91,86,32,0,0;88,86,26,0,0;89,87,19,0,0;92,86,20,17,0;99,86,13,31,0;106,82,23,32,0;117,78,17,23,0;126,73,23,16,0;129,73,25,11,0;127,75,20,7,0;123,77,23,3,0;117,80,30,0,0;115,82,24,0,0;114,79,26,0,0;113,80,35,0,0;113,82,47,0,0;110,85,31,0,0;106,85,29,0,0;103,85,35,0,0;105,84,42,0,0;108,82,43,0,0;107,83,57,0,0;104,84,38,0,0;91,74,46,0,0;86,77,32,0,0;83,83,26,0,0;84,86,32,0,0;89,86,47,116,0;96,83,46,213,0;99,83,47,267,0;108,80,39,251,0;119,75,52,205,0;134,67,56,151,0;133,62,53,88,0;126,63,46,29,0;122,66,48,1,0;123,68,32,0,0;124,68,43,0,0;125,67,65,0,0;113,72,60,0,2;109,74,74,0,0;104,84,49,0,0;106,82,55,0,0;101,85,43,0,0;98,87,30,0,0;96,89,20,0,0;95,89,18,0,0;85,90,20,0,0;81,91,31,0,0;78,91,24,0,0;82,91,28,0,0;84,90,30,24,0;86,83,39,51,0;99,79,47,62,0;107,73,35,77,0;111,75,37,124,0;111,73,32,143,0;110,73,23,96,0;106,75,21,28,0;100,76,17,1,0;104,81,23,0,0;100,85,29,0,0;99,88,27,0,2;96,91,26,0,6;91,92,28,0,8;89,93,18,0,2;87,93,13,0,0;86,94,29,0,0;82,93,17,0,0;76,94,16,0,0;83,95,22,0,0;82,95,18,0,0;81,95,6,0,0;80,95,18,0,0;78,95,19,0,0;76,95,6,64,0;85,95,18,107,0;91,89,24,139,0;98,90,21,131,0;110,82,12,97,0;114,82,30,68,0;111,81,20,32,0;108,81,21,7,0;99,86,18,0,0;100,87,15,0,0;97,86,20,0,0;95,86,29,0,0;94,84,27,0,0;96,82,25,0,0;98,80,27,0,0;96,80,11,0,0;94,87,23,0,4;90,85,20,0,0;85,87,15,0,0;85,87,14,0,0;81,87,14,0,0;81,86,16,0,0;85,83,15,0,0;83,82,13,0,0;86,73,17,122,0;87,72,21,226,0;88,69,25,295,0;93,68,26,310,0;97,68,11,269,0;97,67,16,192,0;93,70,21,103,0;88,74,21,30,0;89,74,19,1,0;80,79,24,0,0;68,81,17,0,0;58,84,15,0,0;57,83,23,0,0;55,82,17,0,0;49,84,30,0,0;44,86,22,0,0;40,86,34,0,0;36,87,31,0,0;34,88,21,0,0;30,88,17,0,0;31,88,20,0,0;32,88,21,0,0;30,88,29,0,0;33,88,24,0,0;40,87,29,89,0;56,82,23,161,0;64,80,11,192,0;81,75,23,162,0;101,70,12,147,0;101,70,19,140,0;105,70,23,89,0;97,74,25,29,0;92,78,19,1,0;90,79,17,0,0;87,81,16,0,0;84,81,29,0,0;79,82,34,0,0;78,83,21,0,0;76,85,17,0,0;75,85,15,0,0;75,88,18,0,2;74,89,17,0,0;73,89,26,0,0;69,89,23,0,0;61,91,23,0,0;61,93,23,0,0;68,92,14,0,0;67,90,16,0,0;62,89,42,96,0;64,87,26,167,0;61,85,37,243,0;67,84,19,281,0;79,82,23,238,0;87,80,25,172,0;83,82,43,98,0;80,84,36,28,0;73,85,45,2,0;75,84,34,0,0;73,84,29,0,0;74,86,32,0,2;81,81,44,0,0;88,78,47,0,0;92,76,56,0,0;94,74,39,0,0;95,73,34,0,0;89,79,30,0,0;90,78,32,0,0;89,78,40,0,0;87,78,36,0,0;84,78,49,0,0;87,77,54,0,0;90,74,51,0,0;89,74,51,93,0;100,69,40,172,0;112,63,61,235,0;133,55,61,247,0;144,50,65,233,0;141,52,51,199,0;137,52,46,129,0;128,58,45,46,0;125,58,59,3,0;124,57,53,0,0;109,73,38,0,2;104,72,30,0,0;103,72,22,0,0;93,77,22,0,2;88,79,27,0,2;86,78,21,0,0;84,81,30,0,0;81,80,33,0,0;81,77,28,0,0;81,78,25,0,0;81,78,29,0,0;81,78,25,0,0;88,78,36,0,0;92,78,39,0,0;94,78,49,60,0;97,77,59,87,0;106,77,50,111,0;107,75,55,118,0;104,78,38,126,0;110,77,45,120,0;105,86,33,70,6;99,83,35,22,2;94,84,29,2,0;85,86,21,0,0;88,86,40,0,2;81,88,29,0,4;74,89,30,0,0;70,90,27,0,0;66,91,28,0,0;68,91,37,0,0;65,91,31,0,0;63,91,30,0,0;57,92,30,0,0;56,91,36,0,0;57,92,28,0,2;59,90,40,0,0;62,90,41,0,4;62,90,39,0,16;67,90,41,81,2;71,89,43,121,0;77,86,50,119,0;84,86,52,129,2;88,78,51,135,0;91,73,60,110,0;93,70,64,61,0;90,71,44,20,0;88,74,40,2,0;71,75,31,0,2;66,78,28,0,0;64,79,35,0,0;58,81,39,0,0;54,80,35,0,0;46,83,30,0,0;43,83,28,0,0;43,83,41,0,0;39,84,29,0,0;38,86,32,0,0;37,87,20,0,0;36,87,31,0,0;34,87,22,0,0;33,89,22,0,0;31,89,29,0,0;38,88,21,133,0;56,81,28,239,0;71,74,24,304,0;84,68,42,329,0;93,65,24,308,0;90,69,23,233,0;92,65,34,139,0;90,65,27,49,0;81,70,27,4,0;72,76,33,0,0;65,78,42,0,0;61,80,39,0,0;49,85,14,0,0;46,86,20,0,0;45,85,32,0,0;46,83,29,0,0;45,84,27,0,0;44,85,29,0,0;42,87,33,0,0;47,87,34,0,0;53,88,31,0,0;53,88,39,0,0;55,88,32,0,0;59,89,37,0,0;59,88,43,94,0;65,87,31,162,0;74,81,39,190,0;82,77,40,190,0;75,82,35,164,2;71,91,25,133,14;69,92,33,96,8;68,93,26,35,2;69,93,22,3,2;68,93,15,0,0;69,94,19,0,0;63,93,11,0,0;64,94,17,0,0;64,93,19,0,0;63,92,23,0,0;64,92,18,0,0;66,90,20,0,0;65,91,26,0,0;65,91,23,0,0;64,91,21,0,0;62,91,30,0,0;59,91,25,0,0;58,89,15,0,0;55,91,19,0,0;58,90,16,45,0;59,89,26,57,0;62,87,19,74,0;64,86,39,78,0;71,83,21,58,0;82,80,31,48,0;84,80,28,26,0;81,79,33,8,0;73,81,48,1,0;66,82,29,0,0;63,82,38,0,0;60,83,27,0,0;55,85,19,0,0;52,86,21,0,0;52,86,22,0,0;53,84,38,0,0;54,82,25,0,0;57,80,39,0,0;55,83,45,0,2;54,84,26,0,4;55,83,31,0,0;57,81,49,0,2;55,90,42,0,22;57,91,50,0,12;59,93,52,41,10;64,94,45,79,12;73,95,40,101,19;81,94,35,100,16;89,95,37,94,8;91,94,44,80,4;92,93,26,55,0;91,93,34,23,0;89,93,22,3,0;87,93,29,0,0;76,90,25,0,4;72,93,27,0,0;68,92,30,0,0;61,93,16,0,0;58,94,20,0,0;55,95,11,0,0;52,95,16,0,0;52,96,12,0,0;49,96,11,0,0;47,95,13,0,0;43,95,12,0,0;44,96,9,0,0;41,96,11,0,0;38,96,11,0,0;45,96,7,143,0;57,97,10,234,0;65,95,14,241,0;69,86,17,201,0;75,86,17,174,0;81,74,18,138,0;84,72,19,96,0;79,76,18,43,0;72,80,21,6,0;72,79,8,0,0;67,81,17,0,0;64,85,15,0,0;57,89,8,0,0;57,90,16,0,0;49,92,22,0,0;41,92,12,0,0;37,93,13,0,0;27,93,18,0,0;20,94,8,0,0;21,95,22,0,0;2,95,16,0,0;1,96,29,0,0;1,96,26,0,0;3,97,28,0,0;8,97,24,101,0;16,97,17,177,2;22,97,23,218,0;31,97,22,218,0;35,96,26,204,0;37,94,34,161,0;40,94,23,89,0;40,93,44,32,0;41,92,30,4,0;44,92,32,0,0;45,91,33,0,0;46,91,28,0,0;47,90,27,0,0;48,89,32,0,0;48,88,29,0,0;45,89,20,0,0;40,91,17,0,0;40,91,16,0,0;47,90,18,0,0;49,92,26,0,10;49,93,31,0,6;51,95,21,0,6;53,95,13,0,2;53,95,28,6,0;65,96,17,24,0;77,95,23,35,0;88,85,41,45,0;101,76,56,64,0;107,77,35,64,0;108,80,36,54,0;110,76,41,55,0;109,76,32,31,0;103,77,46,5,0;99,85,47,0,12;93,90,39,0,12;91,92,32,0,4;89,91,34,0,0;88,91,33,0,0;82,90,36,0,0;76,89,25,0,0;75,91,17,0,0;68,91,19,0,0;63,93,30,0,0;57,94,23,0,0;55,94,11,0,2;57,95,18,0,0;59,94,27,0,0;59,94,27,0,0;59,95,22,55,0;60,95,26,77,0;66,94,24,117,0;68,93,34,136,0;70,92,35,163,0;72,91,29,167,0;74,90,21,91,0;75,90,13,28,0;72,90,19,2,0;74,90,24,0,0;70,92,16,0,0;73,92,17,0,0;72,93,18,0,0;70,93,15,0,0;71,93,22,0,0;70,93,22,0,0;68,92,33,0,0;64,92,26,0,0;65,93,14,0,0;64,94,34,0,0;60,94,19,0,0;61,95,26,0,0;65,96,32,0,0;67,96,26,0,0;70,96,28,48,0;73,96,28,92,4;79,96,28,153,14;87,95,31,162,4;87,93,33,134,0;88,93,38,100,4;90,92,28,52,0;89,94,36,22,4;87,94,22,4,4;81,94,24,0,0;82,95,29,0,0;77,93,24,0,0;77,93,38,0,0;79,94,34,0,8;81,94,30,0,4;80,90,30,0,0;71,85,23,0,0;66,88,20,0,0;55,91,15,0,0;49,93,15,0,0;42,94,20,0,0;37,95,9,0,0;33,95,17,0,0;31,96,11,17,2;55,97,15,19,0;59,90,21,26,0;77,80,20,28,0;95,80,30,38,0;84,84,32,43,0;91,81,42,37,0;99,75,40,26,0;96,77,37,11,0;90,78,33,2,0;91,79,37,0,0;91,77,40,0,0;91,77,30,0,0;85,87,24,0,18;82,91,27,0,4;81,91,29,0,0;81,92,41,0,0;80,92,37,0,0;80,91,32,0,0;80,91,25,0,0;81,92,23,0,2;82,93,18,0,0;85,94,29,0,10;86,95,23,0,6;86,95,23,0,20;87,94,31,157,12;90,93,25,268,13;95,92,38,308,6;95,91,54,293,0;97,89,48,263,0;95,87,48,219,2;96,85,39,146,0;97,82,42,57,0;95,79,40,9,0;96,78,35,0,0;85,81,30,0,0;80,83,41,0,0;75,86,32,0,0;66,88,22,0,0;63,89,33,0,0;59,89,27,0,0;50,91,23,0,0;47,93,21,0,0;44,93,16,0,0;46,94,22,0,2;45,93,16,0,0;41,93,18,0,0;41,92,14,0,0;37,93,20,8,0;57,87,27,27,0;73,79,38,37,0;102,70,33,42,0;107,67,56,50,0;121,64,47,46,0;123,62,52,39,0;116,64,47,35,0;115,62,57,18,0;107,66,32,3,0;100,68,34,0,0;100,67,43,0,0;98,67,45,0,0;96,67,57,0,0;94,70,30,0,0;84,82,37,0,4;81,82,28,0,0;84,86,46,0,0;81,87,43,0,0;81,86,40,0,0;81,88,38,0,4;80,90,35,0,6;81,91,40,0,2;83,92,37,0,0;86,92,38,0,2;89,91,35,39,0;94,91,41,75,4;98,90,38,100,0;100,89,35,105,0;114,81,36,96,0;119,77,45,90,0;118,78,37,65,0;112,83,30,24,4;106,87,24,4,0;105,85,35,0,2;105,87,28,0,0;101,89,32,0,4;100,88,37,0,2;100,87,39,0,0;98,86,34,0,0;95,88,35,0,4;93,92,27,0,4;94,93,31,0,0;95,93,28,0,2;95,94,21,0,2;97,94,20,0,2;98,93,32,0,0;96,93,27,0,0;99,94,32,3,0;102,92,37,61,2;106,91,42,145,0;110,84,49,226,2;121,81,41,282,0;128,75,45,316,0;130,72,42,282,0;128,73,33,191,0;118,78,43,83,0;114,80,39,15,0;107,82,41,0,0;100,82,46,0,0;92,84,24,0,0;87,87,22,0,0;82,89,31,0,0;79,89,32,0,0;75,90,36,0,0;71,91,28,0,0;68,92,30,0,0;67,93,37,0,2;66,93,25,0,0;64,93,24,0,0;68,93,26,0,0;66,91,24,0,0;71,88,43,8,0;85,85,38,178,0;97,80,50,279,0;116,75,45,320,0;123,69,42,311,0;126,66,46,268,0;124,66,36,216,0;123,66,38,142,0;122,67,40,58,0;113,66,29,12,0;98,71,16,0,0;91,74,20,0,0;87,76,21,0,0;92,74,28,0,0;92,73,24,0,0;83,77,20,0,0;78,79,20,0,0;81,78,24,0,0;76,86,17,0,4;73,86,23,0,0;73,85,18,0,0;74,84,14,0,0;65,84,9,0,0;53,87,13,0,0;50,88,9,25,0;71,81,15,56,0;86,73,13,140,0;109,65,15,283,0;121,62,21,308,0;138,59,16,251,0;132,57,9,229,0;131,57,19,160,0;123,59,21,68,0;111,66,9,16,0;103,69,14,0,0;101,71,22,0,0;92,76,17,0,0;84,80,14,0,0;78,83,17,0,0;78,84,21,0,0;71,87,32,0,0;59,88,30,0,0;51,89,40,0,0;47,93,32,0,0;46,94,20,0,0;46,94,24,0,0;47,94,31,0,0;48,94,19,0,0;49,94,28,0,0;49,95,23,35,0;53,95,28,48,0;58,91,29,123,0;77,81,33,248,0;87,77,37,282,0;96,76,45,188,0;102,74,52,77,0;104,71,43,32,0;100,72,32,5,0;99,73,40,0,0;99,72,47,0,0;100,73,52,0,0;95,80,48,0,4;90,87,40,0,8;87,92,40,0,30;90,93,40,0,19;93,94,40,0,4;95,95,26,0,2;96,95,23,0,0;97,95,24,0,6;96,95,29,0,6;96,95,28,0,0;95,94,34,0,0;98,94,42,6,0;100,93,29,164,0;106,93,33,267,0;107,86,26,292,0;115,83,36,265,0;117,85,39,242,0;120,82,41,202,0;117,90,42,145,2;116,93,35,75,8;116,94,39,16,0;117,95,43,0,16;120,95,47,0,30;124,94,35,0,15;114,90,39,0,50;109,88,48,0,0;109,88,22,0,4;108,91,26,0,2;111,90,33,0,0;111,90,20,0,0;111,91,38,0,2;108,90,36,0,0;108,88,40,0,0;108,90,44,0,6;109,89,55,0,0;113,85,61,17,0;117,83,64,200,0;118,85,54,308,0;124,80,59,349,0;133,69,70,363,0;138,64,60,358,0;137,63,44,290,0;128,63,47,180,0;118,77,37,80,0;110,89,38,19,12;107,92,41,0,16;107,93,53,0,14;110,94,57,0,25;111,94,49,0,52;110,90,71,0,2;113,89,59,0,0;112,86,66,0,0;111,83,52,0,0;106,88,33,0,8;104,92,43,0,16;107,92,41,0,10;95,87,70,0,4;96,85,55,0,0;97,85,41,0,0;97,83,47,6,0;100,85,44,53,0;107,83,53,81,0;107,84,54,81,2;110,83,52,56,4;119,69,53,62,0;119,68,62,63,0;115,71,62,50,0;109,71,53,29,0;103,73,51,7,0;99,73,55,0,0;96,77,45,0,0;94,78,40,0,0;94,76,41,0,0;91,79,47,0,0;86,84,37,0,0;82,85,27,0,0;79,86,37,0,0;75,88,37,0,0;77,88,41,0,0;78,87,38,0,0;74,89,38,0,0;76,90,25,0,0;78,91,32,0,0;80,91,25,14,0;81,92,26,33,0;86,89,31,44,0;90,89,29,65,2;95,92,16,219,16;93,92,19,310,12;92,91,15,163,10;93,92,17,46,8;91,92,15,17,8;83,92,23,3,7;83,93,22,0,6;84,94,22,0,12;84,94,24,0,10;84,94,36,0,12;83,94,36,0,6;84,95,35,0,8;81,95,47,0,16;76,94,50,0,6;67,93,75,0,4;51,91,61,0,0;42,91,55,0,0;33,89,61,0,0;27,86,70,0,0;23,83,74,0,0;18,82,64,0,0;16,79,61,119,0;18,74,76,211,0;18,71,74,268,0;22,68,72,260,0;21,69,69,230,0;25,71,58,207,0;30,66,55,161,0;34,66,48,88,0;27,68,29,22,0;27,67,33,0,0;28,65,38,0,0;26,67,24,0,0;21,67,26,0,0;15,76,14,0,0;7,80,17,0,0;1,83,19,0,0;-3,84,28,0,0;-5,86,25,0,0;-5,87,23,0,0;-6,87,24,0,0;-5,86,22,0,0;-2,83,31,0,0;1,82,32,0,0;7,78,38,6,0;12,79,54,209,0;13,88,57,323,0;17,89,61,365,2;20,90,60,395,0;23,92,68,373,4;26,93,51,287,0;31,94,42,203,4;38,95,39,104,8;45,95,22,28,4;72,97,29,0,2;91,94,45,0,0;96,91,43,0,0;98,88,53,0,0;98,87,50,0,0;90,83,50,0,16;89,82,41,0,0;87,78,52,0,0;82,78,48,0,0;81,78,39,0,0;80,78,36,0,0;73,81,44,0,0;76,78,50,0,0;73,78,43,0,0;76,77,48,42,0;84,72,65,250,0;90,69,64,372,0;95,69,54,449,0;110,58,65,478,0;81,78,46,461,10;100,60,56,391,0;105,52,46,276,0;88,66,42,138,0;85,71,42,34,0;78,78,44,0,2;74,75,58,0,0;75,75,50,0,0;75,76,54,0,0;77,76,44,0,0;76,77,43,0,0;72,81,47,0,8;71,85,32,0,2;69,85,44,0,12;70,83,43,0,0;72,85,30,0,0;68,85,30,0,0;66,84,27,0,0;67,85,30,0,4;64,85,27,28,6;64,71,57,256,0;70,60,31,375,0;77,51,57,450,0;75,52,53,436,0;82,47,48,377,0;83,45,42,320,0;85,45,34,230,0;79,46,31,120,0;68,51,12,32,0;57,57,8,0,0;53,59,0,0,0;55,62,11,0,0;59,59,29,0,0;57,59,31,0,0;55,62,29,0,0;53,62,28,0,0;54,62,37,0,0;50,69,39,0,0;39,84,40,0,8;36,90,49,0,26;36,93,32,0,31;36,93,45,0,38;34,94,44,0,8;35,94,40,0,8;39,95,37,130,4;43,95,34,193,0;50,95,35,233,2;56,95,30,244,0;59,95,35,227,2;63,96,29,166,0;66,96,33,113,16;70,96,29,62,14;74,96,19,16,16;79,96,14,0,19;83,97,20,0,12;98,96,48,0,2;95,94,32,0,0;90,92,39,0,0;85,91,48,0,4;82,91,34,0,2;84,91,36,0,0;83,92,36,0,0;82,93,28,0,0;81,94,26,0,6;81,94,22,0,0;79,94,25,0,0;79,94,24,0,2;82,95,25,6,4;85,93,36,226,0;82,91,42,342,4;80,92,39,401,6;79,91,36,415,2;92,89,37,372,0;97,88,38,305,2;100,89,32,235,0;99,88,50,124,8;96,85,68,33,0;92,83,62,1,0;88,84,50,0,0;86,82,59,0,0;84,81,42,0,0;81,83,41,0,0;77,88,31,0,0;70,91,37,0,2;64,88,42,0,2;64,86,27,0,0;62,86,30,0,0;62,80,35,0,0;66,76,22,0,0;66,77,28,0,0;61,81,25,0,0;66,81,20,6,0;72,82,23,30,0;85,82,24,48,0;97,78,37,55,0;109,71,30,65,0;112,67,41,85,0;118,66,42,73,0;114,65,45,41,0;114,64,51,19,0;108,68,42,5,0;106,71,33,0,0;103,76,46,0,0;103,77,67,0,0;106,81,35,0,0;105,83,31,0,0;107,83,37,0,0;104,85,31,0,0;101,87,31,0,0;108,85,36,0,0;109,84,36,0,0;113,80,37,0,0;115,80,35,0,0;110,82,27,0,0;110,83,32,0,0;114,82,46,19,0;119,79,45,39,0;129,74,43,94,0;142,67,48,144,0;148,65,37,118,0;153,63,38,114,0;155,62,38,111,0;157,63,31,62,0;153,67,43,30,0;139,77,38,8,0;131,86,34,0,0;126,86,34,0,0;126,86,37,0,0;127,86,35,0,0;127,85,35,0,0;126,86,43,0,0;127,85,33,0,0;126,85,37,0,0;126,85,27,0,0;125,86,30,0,0;125,86,35,0,0;124,86,33,0,0;121,89,36,0,0;119,89,25,0,0;121,87,37,42,0;125,85,38,63,0;130,83,37,80,0;135,80,41,75,0;139,76,42,66,0;139,75,42,56,0;141,71,44,43,0;135,74,55,37,0;129,76,40,26,0;120,86,40,11,8;116,90,42,1,4;114,89,37,0,2;113,87,35,0,0;113,85,43,0,0;114,85,32,0,0;115,85,35,0,0;114,86,37,0,0;114,85,32,0,0;113,86,31,0,0;112,87,31,0,0;112,88,25,0,0;104,87,23,0,0;105,88,29,0,0;98,90,28,0,0;105,89,31,67,0;114,85,35,148,0;129,76,26,248,0;141,68,40,328,0;145,62,54,354,0;152,61,32,312,0;152,58,43,272,0;153,56,45,238,0;153,57,46,134,0;152,58,24,38,0;147,60,20,2,0;143,65,31,0,0;137,70,36,0,0;134,75,36,0,0;129,81,32,0,0;125,83,47,0,0;128,83,22,0,0;129,83,27,0,0;127,84,32,0,0;128,84,23,0,0;128,84,19,0,0;127,85,20,0,0;126,86,15,0,0;124,88,27,0,0;124,90,22,74,0;127,89,26,166,0;134,84,27,283,0;138,82,29,265,0;144,75,33,213,0;143,75,34,173,0;146,74,28,93,0;151,70,32,66,0;146,73,23,37,0;140,76,26,12,0;134,79,24,1,0;126,82,26,0,0;118,85,22,0,0;114,86,24,0,0;108,88,18,0,0;104,90,23,0,2;102,91,22,0,0;99,91,19,0,0;96,92,25,0,0;90,94,21,0,0;87,94,20,0,0;87,94,21,0,0;84,93,11,0,2;78,94,17,3,0;86,95,18,154,0;104,91,18,299,0;123,79,19,418,0;153,69,27,479,0;169,64,20,446,0;195,56,28,405,0;199,54,29,367,0;204,52,20,272,0;200,48,23,153,0;190,53,26,45,0;163,62,21,2,0;160,65,22,0,0;152,70,23,0,0;144,73,23,0,0;138,74,27,0,0;127,79,22,0,0;121,81,31,0,0;116,83,27,0,0;114,84,31,0,0;102,87,18,0,0;98,88,37,0,0;96,85,27,0,0;92,88,22,0,0;90,86,24,0,2;100,87,12,76,0;125,77,24,156,0;152,71,36,263,0;161,68,39,349,0;175,65,46,349,0;184,60,31,273,0;183,59,42,206,0;181,57,45,144,0;176,56,40,78,0;165,58,43,27,0;155,70,30,2,0;144,74,30,0,0;134,78,27,0,0;125,82,22,0,0;124,81,26,0,0;111,85,16,0,0;103,88,21,0,0;97,89,13,0,0;91,90,15,0,0;90,91,25,0,0;95,88,31,0,0;95,88,27,0,0;94,89,34,0,0;95,89,14,0,0;99,89,33,137,2;120,82,40,265,0;141,71,50,381,0;139,70,39,453,0;147,66,55,457,0;154,64,43,411,0;140,74,43,335,4;130,80,44,239,4;130,78,34,132,4;130,78,36,42,4;130,81,44,3,4;126,87,55,0,10;123,89,45,0,4;117,85,36,0,0;114,84,36,0,0;111,80,57,0,0;110,80,54,0,0;107,81,45,0,0;106,81,53,0,0;100,81,62,0,2;96,81,53,0,0;98,81,56,0,0;94,76,49,0,0;94,73,44,0,0;93,73,51,170,0;106,72,40,316,0;110,65,48,436,0;123,60,58,510,0;124,58,70,536,0;121,55,58,510,0;126,52,35,431,0;136,46,36,309,0;134,47,40,170,0;125,48,27,54,0;112,55,23,4,0;98,61,14,0,0;90,65,12,0,0;83,70,13,0,0;76,73,20,0,0;70,75,25,0,0;66,78,25,0,0;59,82,25,0,0;55,84,20,0,0;54,85,20,0,0;51,88,23,0,0;51,89,31,0,0;48,90,19,0,0;47,92,24,6,0;57,90,32,66,0;78,86,36,78,0;98,79,32,187,0;112,77,40,308,0;117,68,48,347,0;129,61,50,355,0;128,57,46,310,0;130,56,49,242,0;129,58,36,149,0;123,58,32,56,0;112,62,17,4,0;99,67,17,0,0;89,72,12,0,0;83,72,16,0,0;85,73,15,0,0;89,69,21,0,0;87,69,20,0,0;82,71,23,0,0;78,72,23,0,0;74,75,24,0,0;72,76,20,0,0;73,75,25,0,0;71,75,38,0,0;65,77,36,6,0;76,74,33,158,0;91,71,31,260,0;126,59,32,236,0;149,50,30,133,0;169,45,30,84,0;179,42,17,61,0;180,41,42,43,0;176,39,37,37,0;171,40,30,21,0;162,43,29,6,0;141,48,27,2,0;129,55,19,0,0;125,60,17,0,0;119,62,9,0,0;114,64,14,0,0;109,67,19,0,0;101,70,13,0,0;95,71,14,0,0;96,72,8,0,0;91,75,13,0,0;87,78,11,0,0;81,81,15,0,0;77,84,14,0,0;75,86,16,6,0;84,80,18,18,0;113,68,18,30,0;143,58,16,44,0;160,56,13,60,0;173,47,17,101,0;183,44,18,160,0;187,44,14,195,0;183,43,27,199,0;177,44,26,142,0;166,46,27,50,0;149,52,21,4,0;141,57,21,0,0;134,59,18,0,0;126,63,15,0,0;122,65,18,0,0;118,67,22,0,0;114,68,20,0,0;105,72,18,0,0;100,75,8,0,0;96,76,14,0,0;92,78,16,0,0;89,80,14,0,0;85,80,12,0,0;85,80,6,6,0;91,75,16,93,0;122,62,13,190,0;151,55,20,249,0;170,46,35,274,0;180,41,54,311,0;190,41,44,334,0;185,36,42,306,0;185,40,39,227,0;173,39,51,138,0;164,39,36,52,0;151,48,28,6,0;139,53,29,0,0;136,57,32,0,0;129,58,30,0,0;125,54,31,0,0;119,55,30,0,0;109,58,5,0,0;103,60,21,0,0;96,64,19,0,0;84,69,9,0,0;79,71,19,0,0;79,71,20,0,0;74,74,16,0,0;74,75,16,8,0;86,72,21,131,0;113,64,31,258,0;138,58,26,320,0;155,58,19,283,0;172,51,25,249,0;182,48,9,222,0;177,49,21,161,0;186,49,18,88,0;179,48,26,38,0;170,52,15,9,0;154,59,15,1,0;143,63,16,0,0;137,65,12,0,0;138,65,8,0,0;130,67,15,0,0;127,69,21,0,0;122,73,20,0,0;112,77,15,0,0;106,79,6,0,0;106,79,9,0,0;107,79,9,0,0;108,79,22,0,0;106,80,14,0,0;107,78,11,0,0;113,77,11,15,0;125,73,16,29,0;139,66,9,55,0;152,62,22,64,0;170,58,11,55,0;167,57,10,148,0;181,54,11,241,0;181,54,18,194,0;181,55,21,84,0;174,60,24,14,0;159,65,21,2,0;150,68,20,0,0;149,70,16,0,0;144,71,17,0,0;140,74,21,0,0;131,76,17,0,0;134,75,25,0,0;134,77,19,0,0;127,80,15,0,0;121,83,25,0,0;117,85,22,0,0;115,86,22,0,0;110,87,21,0,0;108,88,22,3,0;110,87,26,80,0;118,84,24,195,0;132,77,13,326,0;147,71,16,401,0;163,66,12,413,0;175,59,15,395,0;181,57,19,349,0;177,58,19,256,0;175,57,19,158,0;164,62,31,69,0;146,72,33,8,0;134,77,21,0,0;119,83,33,0,0;111,85,21,0,0;107,88,21,0,0;102,89,27,0,0;95,90,22,0,0;87,90,17,0,0;89,93,24,0,2;89,94,14,0,0;90,94,18,0,0;89,94,10,0,0;87,95,12,0,0;83,95,11,0,0;84,94,15,186,0;89,93,7,321,0;104,87,11,339,0;118,80,10,293,0;147,66,9,237,0;166,60,18,226,0;175,56,19,229,0;177,56,15,130,0;176,54,25,52,0;170,60,26,16,0;147,68,7,2,0;139,71,7,0,0;136,73,13,0,0;134,78,10,0,0;127,82,6,0,0;118,83,7,0,0;115,86,5,0,0;109,88,15,0,0;103,89,24,0,0;96,89,20,0,0;88,90,15,0,0;84,89,19,0,0;80,89,23,0,0;78,89,21,11,2;87,85,18,60,0;117,78,35,81,0;145,70,29,113,0;166,59,26,113,0;178,55,27,96,0;185,51,35,93,0;177,51,36,99,0;178,50,28,140,0;171,53,24,126,0;165,55,18,49,0;154,58,17,5,0;143,63,15,0,0;143,64,7,0,0;140,66,10,0,0;136,70,15,0,0;133,71,20,0,0;129,75,16,0,0;122,86,10,0,10;116,90,15,0,12;114,91,19,0,0;110,91,13,0,0;108,92,12,0,2;105,92,12,0,0;106,92,18,6,0;109,91,20,145,0;116,86,26,286,0;139,75,25,418,0;159,64,24,493,0;171,59,27,526,0;166,54,49,478,0;162,57,41,362,0;159,57,38,278,0;154,58,45,169,0;145,63,22,49,0;137,65,25,8,0;132,69,26,0,0;126,70,18,0,0;123,73,20,0,0;121,75,30,0,0;116,77,26,0,0;110,78,31,0,0;110,80,31,0,0;108,82,32,0,0;107,82,40,0,0;108,81,46,0,0;105,85,54,0,2;101,89,57,0,6;99,90,61,0,16;97,91,66,22,16;99,92,52,41,16;105,93,54,60,15;111,93,28,80,14;113,84,39,94,4;123,72,29,99,0;136,67,32,97,0;140,50,53,66,0;134,49,47,32,0;121,50,51,14,0;115,56,38,2,0;108,58,46,0,0;100,63,30,0,0;95,65,18,0,0;84,72,21,0,0;77,75,23,0,0;76,74,26,0,0;73,77,21,0,0;66,80,29,0,0;61,81,23,0,0;56,85,21,0,0;49,87,26,0,0;46,88,28,0,0;49,88,26,19,0;62,84,29,98,0;80,77,27,164,0;106,66,37,234,0;133,65,38,289,0;133,54,48,247,0;131,58,49,193,0;122,60,47,188,0;122,59,49,158,0;122,60,50,105,0;121,64,51,43,0;113,68,56,6,0;108,71,49,0,0;105,72,47,0,0;103,74,46,0,0;100,76,44,0,0;99,80,40,0,0;97,81,38,0,0;95,81,42,0,0;101,79,72,0,0;104,80,67,0,0;105,80,72,0,0;106,82,76,0,0;108,82,77,0,0;113,83,78,0,0;112,87,64,132,2;114,88,73,234,0;119,88,67,346,0;93,89,39,369,63;94,90,16,360,16;80,89,42,416,18;73,88,39,385,18;78,90,13,273,14;77,91,13,154,17;74,90,20,56,18;64,85,26,9,10;62,90,21,0,0;64,92,26,0,0;65,92,33,0,2;63,91,39,0,0;61,91,15,0,6;38,89,68,0,18;28,92,27,0,12;33,92,28,0,0;35,90,33,0,0;37,89,31,0,0;37,88,30,0,0;31,88,28,0,0;33,88,30,28,0;40,85,41,246,0;56,80,22,388,0;71,73,31,436,0;78,70,36,374,0;85,60,30,333,0;78,74,14,326,4;89,59,25,321,0;97,58,29,272,0;98,56,35,150,0;101,54,33,53,0;91,52,53,10,0;83,57,37,0,0;79,59,43,0,0;71,64,42,0,0;55,71,48,0,0;52,72,25,0,0;45,76,24,0,0;42,75,17,0,0;40,78,24,0,0;39,79,14,0,0;34,83,9,0,0;29,85,18,0,0;28,86,14,0,0;35,85,15,42,0;45,81,13,160,0;73,69,11,226,0;92,61,8,282,0;105,47,8,262,0;118,47,26,213,0;124,40,26,240,0;129,41,30,243,0;128,42,34,214,0;122,42,46,151,0;116,48,36,66,0;105,51,42,10,0;95,55,32,0,0;95,55,40,0,0;96,57,26,0,0;99,60,51,0,0;95,64,34,0,0;95,71,47,0,0;93,75,44,0,0;93,78,41,0,0;86,80,30,0,0;80,81,31,0,0;80,78,38,0,0;81,75,35,0,0;83,76,47,14,0;88,74,28,218,0;98,70,40,322,0;104,67,48,379,0;113,65,35,415,0;123,56,39,438,0;129,53,47,478,0;120,56,46,472,0;123,61,28,384,0;123,56,30,242,0;119,57,29,101,0;118,62,24,17,0;112,65,11,0,0;108,69,21,0,0;107,69,16,0,0;103,71,20,0,0;99,73,22,0,0;92,75,23,0,0;79,80,24,0,0;69,84,14,0,0;64,86,20,0,0;58,88,29,0,0;57,88,19,0,0;52,88,12,0,0;60,88,11,39,0;75,81,19,143,0;109,68,23,268,0;133,58,33,304,0;149,50,43,257,0;160,48,39,266,0;170,48,36,250,0;174,47,39,187,0;172,47,44,122,0;168,49,37,74,0;162,49,32,36,0;149,54,34,5,0;140,59,32,0,0;131,63,29,0,0;118,68,20,0,0;112,70,22,0,0;110,70,29,0,0;109,70,34,0,0;103,71,28,0,0;98,73,24,0,0;93,73,28,0,0;89,74,32,0,0;86,74,36,0,0;85,74,33,0,0;91,71,39,47,0;98,67,27,142,0;120,46,51,215,0;139,37,43,293,0;148,36,38,341,0;152,28,58,348,0;163,28,51,395,0;163,28,65,385,0;162,31,53,256,0;157,34,55,123,0;148,35,43,51,0;141,38,32,9,0;128,43,35,0,0;124,45,51,0,0;120,46,46,0,0;113,50,43,0,0;103,55,37,0,0;99,57,33,0,0;95,60,39,0,0;88,62,29,0,0;81,65,21,0,0;76,67,23,0,0;75,68,28,0,0;74,67,33,0,0;78,67,28,47,0;91,63,35,78,0;114,56,33,116,0;129,52,41,152,0;147,50,37,208,0;159,44,50,249,0;171,42,34,255,0;177,39,34,235,0;172,35,39,171,0;171,35,49,94,0;160,37,39,42,0;148,35,35,9,0;138,38,24,0,0;125,43,20,0,0;122,49,30,0,0;112,54,31,0,0;103,56,29,0,0;98,55,23,0,0;90,56,13,0,0;84,62,19,0,0;80,64,25,0,0;72,67,28,0,0;68,68,16,0,0;67,69,18,0,0;74,69,25,47,0;88,63,26,131,0;110,57,22,217,0;131,51,24,304,0;157,43,25,382,0;173,36,28,441,0;179,35,37,467,0;178,37,33,462,0;173,34,38,381,0;172,36,34,246,0;161,39,30,102,0;145,40,22,19,0;132,43,24,0,0;122,46,18,0,0;124,51,31,0,0;117,57,33,0,0;107,61,28,0,0;100,64,27,0,0;98,66,27,0,0;93,69,24,0,0;89,71,24,0,0;84,72,31,0,0;78,74,32,0,0;71,76,21,0,0;78,76,32,50,0;82,75,30,192,0;103,67,24,293,0;123,62,18,342,0;137,56,25,374,0;161,51,25,402,0;174,44,28,384,0;175,37,22,386,0;165,44,31,371,0;164,45,35,254,0;156,49,36,113,0;139,51,44,22,0;130,54,54,0,0;123,54,32,0,0;117,58,45,0,0;110,62,30,0,0;102,65,36,0,0;94,68,39,0,0;89,70,39,0,0;82,74,36,0,0;80,74,35,0,0;73,76,28,0,0;66,79,28,0,0;62,80,33,0,0;66,80,22,58,0;74,75,28,95,0;96,66,20,142,0;118,62,12,171,0;134,55,36,243,0;151,50,41,285,0;147,47,38,252,0;160,45,39,237,0;154,43,31,180,0;154,45,36,103,0;142,48,33,48,0;130,54,29,10,0;124,57,45,0,0;117,57,29,0,0;112,60,34,0,0;106,63,35,0,0;101,64,27,0,0;100,67,31,0,0;86,72,16,0,0;79,76,19,0,0;77,78,29,0,0;74,79,17,0,0;68,80,25,0,0;68,81,40,0,0;71,81,25,47,0;83,77,25,112,0;101,69,27,179,0;124,64,14,305,0;141,52,26,417,0;157,41,34,531,0;163,40,18,603,0;168,41,32,519,0;165,42,29,403,0;160,39,23,265,0;159,41,9,117,0;145,46,31,25,0;135,50,29,0,0;125,53,24,0,0;116,58,12,0,0;115,59,8,0,0;100,69,16,0,0;97,70,14,0,0;95,71,10,0,0;92,72,12,0,0;96,68,13,0,0;83,74,14,0,0;82,77,19,0,0;74,78,17,0,0;82,78,9,161,0;107,72,11,331,0;126,59,31,491,0;154,49,33,617,0;169,46,38,696,0;178,42,35,721,0;183,39,45,689,0;183,42,37,604,0;178,43,39,474,0;172,47,47,313,0;165,47,40,146,0;156,51,45,32,0;149,51,37,0,0;143,52,46,0,0;137,54,39,0,0;130,54,63,0,0;122,52,59,0,0;111,56,46,0,0;107,66,53,0,0;105,73,35,0,0;107,75,35,0,0;101,80,61,0,2;96,71,41,0,0;81,71,62,0,0;82,71,50,167,0;86,64,62,339,2;76,75,55,498,2;73,76,55,622,6;92,65,65,698,0;99,61,83,721,0;69,77,78,688,4;70,75,58,602,2;86,62,61,473,0;81,63,55,314,0;83,52,59,148,0;82,48,63,34,0;43,82,49,0,4;46,76,29,0,0;50,73,45,0,0;50,72,69,0,0;52,70,30,0,0;52,70,33,0,0;50,69,37,0,0;48,69,42,0,0;45,71,34,0,0;49,71,33,0,0;48,72,36,0,0;49,74,42,0,0;52,74,46,172,0;60,72,39,342,0;72,63,35,501,0;80,55,35,626,0;87,56,48,704,0;69,67,24,727,2;86,57,32,695,0;88,55,46,611,2;102,50,34,481,0;100,42,46,320,0;89,42,60,152,0;79,41,60,35,0;72,45,43,0,0;67,50,46,0,0;62,56,36,0,0;56,61,32,0,0;50,64,21,0,0;42,67,12,0,0;33,69,13,0,0;28,76,17,0,0;21,82,18,0,0;28,79,19,0,0;35,77,9,0,0;39,76,10,0,0;48,73,7,174,0;59,67,9,341,0;71,65,12,496,0;83,55,19,618,0;93,41,27,694,0;103,42,37,719,0;114,39,26,689,0;107,45,18,606,0;109,50,25,476,0;107,54,23,316,0;105,56,27,152,0;100,57,23,36,0;98,58,32,0,0;96,60,27,0,0;94,64,26,0,0;92,65,29,0,0;89,72,25,0,0;85,82,24,0,4;85,89,22,0,10;86,92,25,0,12;87,93,26,0,18;90,93,27,0,19;86,90,52,0,18;76,90,36,0,10;75,88,32,170,0;81,85,38,333,0;85,76,56,484,0;97,63,54,603,0;104,54,55,677,0;106,54,59,696,0;111,36,65,659,0;115,36,58,568,0;106,41,52,393,0;101,42,65,197,0;98,42,52,77,0;91,46,52,18,0;86,49,48,0,0;81,53,48,0,0;59,71,23,0,0;50,73,22,0,0;58,69,25,0,0;57,67,36,0,0;59,67,48,0,0;54,71,33,0,0;51,72,40,0,0;50,73,33,0,0;46,74,33,0,0;45,76,32,3,0;49,74,24,174,0;64,70,27,337,0;80,65,29,488,0;92,54,28,605,0;96,52,18,675,0;117,49,26,695,0;120,42,30,664,0;112,42,40,582,0;117,41,32,446,0;115,46,27,253,0;112,45,32,97,0;107,46,27,27,0;103,49,22,1,0;103,54,39,0,0;100,57,42,0,0;96,60,39,0,0;93,63,58,0,0;94,65,56,0,0;89,72,54,0,0;87,76,37,0,0;89,80,40,0,0;87,88,29,0,2;88,86,27,0,0;90,84,32,3,0;92,84,23,139,0;106,72,39,263,0;115,64,60,320,0;124,54,65,357,0;122,52,59,449,0;130,47,59,521,0;130,48,53,532,0;134,43,68,521,0;130,44,57,431,0;124,47,74,301,0;120,48,57,159,0;113,54,74,39,0;108,58,61,1,0;101,63,37,0,0;99,65,50,0,0;97,67,29,0,0;90,69,38,0,0;82,72,32,0,0;82,72,31,0,0;81,69,27,0,0;80,72,28,0,0;78,74,25,0,0;76,74,23,0,0;78,74,23,0,0;80,75,13,201,0;88,70,18,375,0;99,69,25,535,0;101,65,25,658,0;105,65,34,735,0;109,65,28,755,0;110,66,33,720,0;110,68,37,635,0;107,75,26,500,0;100,84,27,334,0;102,82,27,165,0;101,84,14,42,0;99,86,24,1,2;97,87,13,0,0;96,87,11,0,0;95,86,9,0,0;97,87,17,0,0;102,86,22,0,0;101,87,25,0,0;100,87,13,0,0;101,87,17,0,0;101,87,16,0,0;103,87,22,0,0;104,87,14,0,0;106,87,18,71,0;107,86,19,132,0;105,88,15,229,0;105,88,19,310,0;105,90,19,390,2;104,90,9,461,0;101,91,20,465,2;105,92,8,390,2;105,90,5,260,2;103,92,13,164,10;103,92,11,102,12;101,93,11,29,0;99,93,11,1,0;98,94,16,0,0;96,94,13,0,2;93,94,11,0,0;91,94,11,0,0;90,94,15,0,0;87,93,12,0,0;79,92,6,0,0;80,91,15,0,0;80,90,15,0,0;78,88,17,0,0;84,86,12,0,0;91,88,16,202,0;96,87,12,362,0;101,85,22,477,0;110,80,16,492,0;118,77,28,457,0;129,69,37,437,0;136,63,34,467,0;136,62,29,426,0;136,62,24,293,0;137,61,31,206,0;130,68,31,123,0;121,68,49,41,0;111,68,48,2,0;102,64,34,0,0;95,70,37,0,0;81,71,25,0,0;73,69,24,0,0;64,73,11,0,0;58,77,17,0,0;55,78,17,0,0;46,80,18,0,0;43,82,16,0,0;46,84,13,0,0;51,83,18,0,0;67,78,19,212,0;77,74,19,387,0;101,70,28,546,0;108,67,30,632,0;120,67,31,579,0;128,66,55,553,0;132,65,48,515,0;123,73,47,412,0;117,77,47,281,0;113,86,52,162,0;114,87,42,104,2;115,88,37,32,0;115,89,45,2,0;116,90,38,0,0;118,90,26,0,0;122,90,31,0,0;126,90,29,0,0;128,90,25,0,0;127,92,20,0,4;127,93,15,0,6;124,93,24,0,2;122,93,16,0,0;121,93,9,0,2;121,94,22,0,2;122,93,31,156,0;125,91,34,278,0;133,86,32,426,0;133,82,36,505,0;134,78,53,457,0;142,74,47,355,0;161,65,42,251,0;184,59,47,178,0;182,57,49,130,0;186,55,51,82,0;181,54,42,31,0;169,55,44,5,0;159,60,31,0,0;149,65,29,0,0;143,65,39,0,0;135,67,35,0,0;131,68,30,0,0;130,71,35,0,0;134,69,36,0,0;137,64,39,0,0;126,67,52,0,0;118,70,46,0,0;114,73,35,0,0;114,75,38,0,0;118,75,23,35,0;124,74,23,59,0;125,81,34,104,0;115,81,28,148,2;145,62,48,167,0;154,48,39,200,0;160,47,47,213,0;165,45,50,166,0;157,49,31,96,0;151,53,40,67,0;144,55,35,62,0;135,56,37,28,0;123,61,27,1,0;113,63,33,0,0;110,61,34,0,0;98,66,25,0,0;90,68,19,0,0;81,71,19,0,0;77,69,20,0,0;74,73,14,0,0;69,79,13,0,0;64,82,14,0,0;61,83,13,0,0;62,82,9,6,0;76,75,12,138,2;96,65,16,173,0;128,58,19,215,0;145,54,23,237,0;159,47,16,226,0;173,42,16,231,0;179,42,19,244,0;190,40,25,219,0;189,38,21,179,0;188,37,24,157,0;188,44,25,87,0;167,43,25,24,0;151,50,25,2,0;141,54,28,0,0;132,58,22,0,0;118,63,14,0,0;111,66,20,0,0;109,65,21,0,0;96,68,12,0,0;92,67,15,0,0;89,69,14,0,0;86,71,9,0,0;82,74,15,0,0;84,76,11,19,0;106,68,25,57,0;121,64,18,126,0;165,54,18,192,0;192,46,20,201,0;221,43,26,234,0;227,39,37,400,0;243,40,37,534,0;245,34,32,564,0;250,36,29,500,0;245,36,35,349,0;236,41,36,165,0;213,45,31,38,0;191,49,29,3,0;180,50,25,0,0;172,50,23,0,0;159,52,23,0,0;151,53,14,0,0;139,56,12,0,0;131,58,16,0,0;128,58,9,0,0;120,65,15,0,0;114,66,13,0,0;109,65,17,0,0;108,67,11,22,0;132,55,8,25,0;150,51,7,29,0;189,42,13,53,0;208,47,18,76,0;225,36,23,109,0;245,29,23,121,0;255,30,20,76,0;263,26,15,43,0;261,25,23,32,0;262,26,14,25,0;257,29,23,20,0;227,33,27,8,0;202,38,18,1,0;191,43,12,0,0;179,50,20,0,0;171,53,6,0,0;159,59,9,0,0;146,64,12,0,0;140,68,11,0,0;134,69,11,0,0;127,73,10,0,0;123,76,8,0,0;115,80,9,0,0;116,79,7,22,0;136,70,6,113,0;171,60,9,111,0;214,44,12,264,0;232,39,11,404,0;250,34,13,431,0;261,32,28,461,0;267,35,14,556,0;263,33,29,602,0;257,36,37,482,0;256,40,18,329,0;252,42,26,184,0;228,48,63,59,0;203,54,48,4,0;176,60,70,0,0;162,51,55,0,0;136,65,62,0,0;127,61,74,0,0;120,63,54,0,0;111,68,50,0,0;101,69,43,0,0;96,69,42,0,0;92,71,49,0,0;89,71,41,0,0;91,65,38,14,0;97,64,27,256,0;107,62,23,427,0;118,58,16,575,0;131,49,15,685,0;143,43,13,735,0;155,39,18,735,0;168,35,21,704,0;171,29,16,620,0;162,32,14,487,0;164,37,15,338,0;159,39,16,182,0;152,38,28,55,0;134,46,26,4,0;133,49,31,0,0;127,50,18,0,0;125,53,37,0,0;120,58,34,0,0;113,63,41,0,0;109,66,32,0,0;109,67,21,0,0;104,69,25,0,0;108,69,43,0,0;109,72,29,0,0;106,75,44,22,0;120,75,39,234,0;133,75,38,374,0;144,74,18,529,0;159,73,16,652,0;154,79,32,713,0;153,78,31,734,0;153,73,37,708,0;120,74,58,631,0;99,82,43,510,0;92,83,29,351,2;86,80,34,186,6;91,73,12,60,0;86,77,20,5,0;87,82,28,0,0;81,83,29,0,0;80,84,29,0,0;79,86,23,0,0;77,87,24,0,0;72,88,19,0,0;70,87,12,0,0;62,87,15,0,0;52,87,11,0,0;51,86,20,0,0;50,87,20,14,0;60,82,16,193,0;79,76,31,349,0;98,70,23,476,0;113,63,28,514,0;126,59,28,553,0;128,58,24,533,0;139,55,31,481,0;140,50,29,489,0;143,50,27,440,0;144,49,23,288,0;135,51,28,128,0;125,55,23,37,0;112,60,22,5,0;100,66,8,0,0;106,64,13,0,0;100,72,10,0,0;89,76,11,0,0;88,81,8,0,0;84,78,14,0,0;79,80,8,0,0;80,80,13,0,0;79,74,6,0,0;83,75,9,0,0;84,74,6,6,0;96,74,11,77,0;109,70,0,56,0;112,72,15,53,0;126,58,16,85,0;151,45,30,146,0;135,55,40,151,0;146,52,30,146,0;133,52,31,241,0;132,52,40,305,0;106,69,33,233,0;125,64,10,124,0;106,70,28,41,0;100,74,29,5,0;99,79,18,0,0;91,81,15,0,0;89,82,17,0,0;82,87,15,0,0;77,88,11,0,0;74,88,15,0,0;68,88,17,0,0;65,88,8,0,0;62,89,10,0,0;52,90,14,0,2;59,91,0,36,0;81,85,9,178,0;115,73,12,282,0;138,62,21,473,0;152,51,18,571,0;161,49,23,600,0;154,44,27,605,0;173,36,20,506,0;179,35,32,418,0;179,34,27,381,0;177,34,26,314,0;175,32,34,183,0;157,35,28,62,0;132,42,18,6,0;123,49,19,0,0;117,53,20,0,0;108,55,18,0,0;98,62,17,0,0;92,65,24,0,0;93,66,26,0,0;89,69,29,0,0;83,72,24,0,0;81,74,23,0,0;77,76,24,0,0;85,73,32,47,0;104,67,32,259,0;136,54,30,423,0;166,46,31,577,0;169,43,35,693,0;176,44,35,754,0;182,46,31,744,0;186,49,37,677,0;179,53,35,564,0;177,62,44,394,0;193,59,35,258,0;181,63,31,164,0;175,65,32,59,0;160,72,34,6,0;159,74,26,0,0;157,76,23,0,0;157,72,29,0,0;144,73,22,0,0;139,77,25,0,0;132,80,24,0,0;123,83,33,0,0;114,85,28,0,0;106,86,25,0,0;100,88,13,0,0;102,88,16,47,0;113,82,20,277,0;126,76,24,447,0;144,64,19,597,0;156,59,16,714,0;172,53,17,787,0;171,50,22,806,0;182,48,20,771,0;173,46,14,681,0;181,44,13,555,0;200,37,12,403,0;183,43,17,231,0;179,44,19,81,0;157,51,22,9,0;139,58,19,0,0;130,61,15,0,0;127,64,19,0,0;121,68,13,0,0;115,72,11,0,0;104,77,18,0,0;105,78,10,0,0;97,81,14,0,0;88,84,13,0,0;87,86,17,0,0;86,86,12,31,0;112,74,13,299,0;159,58,18,475,0;177,50,24,629,0;188,47,12,746,0;195,44,22,815,0;208,41,14,832,0;215,40,14,795,0;204,42,20,707,0;206,44,18,575,0;208,43,13,413,0;204,42,6,239,0;192,48,16,85,0;183,49,13,10,0;169,57,24,0,0;157,63,16,0,0;151,64,12,0,0;147,64,16,0,0;138,69,15,0,0;130,75,20,0,0;122,75,19,0,0;121,77,22,0,0;122,78,21,0,0;120,80,12,0,0;120,79,20,11,0;147,64,29,304,0;160,59,36,467,0;187,53,18,589,0;205,46,11,668,0;208,47,18,705,0;212,44,23,676,0;217,46,30,604,0;218,49,25,513,0;216,55,43,391,0;193,60,46,265,0;172,67,57,150,0;154,71,49,54,0;147,68,48,7,0;141,67,42,0,0;133,60,42,0,0;119,59,59,0,0;108,67,36,0,0;98,76,33,0,0;93,79,33,0,0;88,82,30,0,0;87,83,31,0,0;83,85,18,0,0;80,87,13,0,0;82,87,13,53,0;86,86,30,180,0;98,82,24,257,0;128,69,14,319,0;147,61,35,453,0;169,46,34,593,0;174,45,34,687,0;180,43,30,666,0;174,40,22,554,0;169,40,31,442,0;180,38,33,283,0;175,41,36,162,0;160,46,28,70,0;148,47,32,7,0;141,53,44,0,0;129,59,45,0,0;118,63,44,0,0;108,66,32,0,0;102,68,33,0,0;97,71,44,0,0;91,75,40,0,0;84,78,37,0,0;80,82,46,0,0;76,83,38,0,0;76,84,31,42,0;88,79,35,186,0;111,66,35,321,0;133,58,42,463,0;140,50,39,541,0;152,43,40,623,0;160,43,36,717,0;164,43,38,728,0;162,40,48,673,0;164,38,46,545,0;166,37,41,371,0;158,38,42,194,0;137,42,38,66,0;126,45,42,10,0;119,46,47,0,0;112,49,38,0,0;103,54,52,0,0;96,61,40,0,0;87,66,33,0,0;82,71,37,0,0;77,73,29,0,0;70,77,30,0,0;66,78,27,0,0;63,79,35,0,0;64,81,33,137,0;85,71,22,304,0;112,60,36,473,0;134,42,42,623,0;148,37,50,734,0;152,34,78,800,0;166,36,39,813,0;169,35,48,754,0;163,40,53,641,0;155,47,56,510,0;154,46,38,321,0;154,40,73,139,0;143,43,55,47,0;131,48,29,7,0;127,50,50,0,0;116,53,32,0,0;112,52,40,0,0;107,55,39,0,0;102,58,41,0,0;100,59,53,0,0;95,59,55,0,0;89,60,44,0,0;83,61,43,0,0;80,59,53,0,0;81,60,38,140,0;97,55,49,300,0;120,49,49,468,0;145,43,58,619,0;164,33,56,729,0;172,28,58,737,0;178,29,65,582,0;190,30,44,387,0;196,28,48,289,0;196,29,35,227,0;189,29,46,148,0;184,28,52,88,0;175,29,43,42,0;157,34,29,8,0;142,39,39,0,0;133,42,34,0,0;135,41,42,0,0;125,44,43,0,0;121,43,40,0,0;117,43,44,0,0;113,43,41,0,0;100,58,33,0,0;89,54,28,0,0;84,56,28,0,0;95,51,33,101,0;121,48,45,176,0;150,42,32,232,0;168,37,31,347,0;188,34,31,469,0;202,33,46,576,0;218,21,47,600,0;227,20,45,468,0;232,19,43,288,0;230,26,38,240,0;225,26,52,266,0;226,26,49,166,0;206,27,41,47,0;182,30,32,10,0;169,32,32,0,0;162,38,38,0,0;150,40,30,0,0;145,40,35,0,0;133,42,26,0,0;119,46,26,0,0;115,46,21,0,0;109,48,21,0,0;100,49,24,0,0;92,53,27,0,0;95,54,16,109,0;117,50,21,223,0;149,43,27,324,0;164,37,27,415,0;190,37,30,364,0;210,27,24,297,0;228,23,28,310,0;231,22,31,274,0;239,23,41,252,0;240,20,36,253,0;238,19,40,252,0;226,24,43,165,0;210,23,33,62,0;184,26,24,13,0;173,31,35,0,0;161,33,24,0,0;151,37,32,0,0;139,40,24,0,0;131,43,19,0,0;120,51,30,0,0;111,55,27,0,0;106,59,37,0,0;96,64,30,0,0;88,70,21,0,0;93,69,20,139,0;111,64,22,287,0;135,54,17,406,0;165,45,15,529,0;185,40,19,642,0;209,32,15,691,0;224,24,14,712,0;233,23,19,663,0;227,21,25,617,0;243,22,18,546,0;239,20,22,377,0;227,26,18,225,0;206,35,43,97,0;183,36,37,17,0;171,37,29,0,0;162,34,26,0,0;154,34,31,0,0;145,37,28,0,0;136,38,24,0,0;129,39,22,0,0;120,42,25,0,0;107,47,17,0,0;96,50,14,0,0;92,53,16,3,0;105,51,18,153,0;128,46,16,284,0;161,38,25,384,0;182,29,21,473,0;188,26,28,443,0;209,23,25,333,0;221,18,18,281,0;228,24,18,286,0;226,21,28,316,0;235,20,21,275,0;225,19,20,169,0;214,23,33,85,0;198,25,24,37,0;185,26,29,12,0;175,31,26,0,0;169,39,28,0,0;159,47,29,0,0;146,55,27,0,0;137,55,23,0,0;126,59,18,0,0;120,63,23,0,0;110,67,21,0,0;106,66,25,0,0;103,67,23,0,0;110,64,26,163,0;126,62,23,326,0;143,53,24,493,0;163,47,22,641,0;177,41,26,707,0;202,41,27,566,0;205,37,17,417,0;209,30,10,389,0;219,33,32,322,0;214,31,23,249,0;216,27,20,204,0;206,34,28,148,0;207,35,37,66,0;186,39,39,11,0;174,40,41,0,0;165,40,30,0,0;163,40,35,0,0;151,49,28,0,0;144,52,46,0,0;136,54,44,0,0;123,58,42,0,0;114,61,36,0,0;115,60,37,0,0;114,62,41,0,0;115,62,44,166,0;120,60,47,332,0;140,56,33,501,0;152,51,41,649,0;165,46,53,763,0;174,47,44,831,0;187,44,30,841,0;214,37,39,804,0;211,40,48,707,0;218,39,36,544,0;215,39,53,357,0;217,39,39,190,0;203,40,47,75,0;186,45,27,16,0;180,45,29,0,0;174,47,28,0,0;166,49,28,0,0;161,50,38,0,0;155,50,41,0,0;153,48,48,0,0;144,51,38,0,0;140,52,35,0,0;140,53,38,0,0;137,53,39,0,0;135,53,45,103,0;141,54,33,220,0;152,51,33,371,0;166,48,51,515,0;183,44,44,614,0;212,36,40,693,0;228,33,62,701,0;238,32,66,583,0;244,30,57,525,0;241,28,65,450,0;230,30,78,293,0;227,30,49,181,0;217,29,58,81,0;204,33,52,21,0;193,34,53,0,0;182,32,43,0,0;172,32,54,0,0;165,30,59,0,0;154,31,44,0,0;148,33,50,0,0;142,34,49,0,0;127,48,45,0,0;123,40,47,0,0;118,44,36,3,0;120,43,45,81,0;143,40,40,146,0;161,34,34,214,0;178,33,40,354,0;198,34,31,535,0;215,27,43,716,0;223,29,38,775,0;231,27,50,687,0;239,25,39,550,0;240,30,47,420,0;238,27,36,344,0;232,26,38,243,0;222,28,35,110,0;199,29,31,22,0;186,30,33,0,0;172,34,23,0,0;158,38,28,0,0;154,36,27,0,0;155,34,26,0,0;144,35,22,0,0;138,37,20,0,0;128,39,22,0,0;119,42,14,0,0;118,42,25,6,0;124,43,18,122,0;139,45,25,278,0;165,41,10,479,0;192,43,13,622,0;215,44,17,660,0;229,46,12,715,0;244,46,20,739,0;238,49,26,594,0;240,47,16,400,0;254,45,27,239,0;238,51,24,160,0;190,84,18,106,33;183,91,19,45,2;176,82,22,10,0;168,82,18,0,0;167,85,19,0,0;165,86,21,0,0;157,90,23,0,0;153,92,14,0,0;149,94,15,0,0;152,95,10,0,0;148,94,7,0,2;141,95,19,0,0;138,96,12,6,0;147,96,8,126,0;171,84,0,283,0;196,73,14,417,0;217,61,16,553,0;232,59,24,656,0;243,53,42,683,0;247,51,34,679,0;248,41,34,629,0;260,32,45,558,0;249,41,31,417,0;238,39,50,250,0;218,49,53,170,0;208,53,26,98,0;200,52,38,25,0;190,58,27,0,0;179,65,16,0,0;171,68,12,0,0;171,69,23,0,0;170,70,30,0,0;168,75,25,0,0;163,77,22,0,0;158,79,24,0,0;149,86,20,0,6;137,92,15,0,24;139,94,18,75,12;143,94,31,102,0;146,93,23,163,0;153,92,27,226,4;162,85,30,270,0;186,74,36,335,0;177,76,15,335,0;186,73,29,333,0;202,62,39,295,0;211,54,39,206,0;196,58,41,187,0;199,60,29,117,0;189,59,27,27,0;180,68,23,10,0;161,80,19,0,2;155,87,30,0,0;146,90,17,0,0;143,92,16,0,0;141,90,11,0,0;139,91,19,0,0;139,90,11,0,0;140,92,7,0,0;139,93,8,0,0;142,92,10,0,0;148,84,9,83,0;156,79,7,226,0;158,79,16,369,0;154,86,21,491,2;146,93,8,606,42;152,90,5,685,31;166,82,8,717,6;169,83,10,659,0;164,84,21,595,0;159,89,12,542,6;162,85,10,396,0;160,87,7,223,2;155,90,16,98,0;153,91,19,23,0;149,94,13,0,4;147,94,20,0,4;143,94,17,0,0;144,96,33,0,0;141,93,28,0,0;139,94,22,0,0;136,94,33,0,0;138,93,25,0,0;137,92,33,0,0;135,92,33,0,0;136,89,46,159,0;139,89,37,281,0;141,89,27,369,0;136,91,30,459,0;142,87,40,511,0;143,87,48,453,0;147,84,37,389,0;136,90,48,409,8;129,94,40,492,10;127,93,46,453,8;128,93,40,291,12;127,93,44,144,4;125,93,39,42,2;124,93,35,9,2;121,93,37,0,6;120,95,32,0,6;118,95,38,0,24;115,94,38,0,10;111,95,43,0,15;108,95,32,0,8;106,94,31,0,4;104,94,31,0,2;100,95,38,0,2;97,94,39,0,8;96,93,46,62,6;94,89,45,131,0;101,85,40,206,0;110,80,38,252,0;123,72,46,276,0;140,65,52,348,0;147,59,43,439,0;144,56,40,431,0;147,57,39,370,0;135,63,36,284,0;135,63,32,168,0;134,64,37,97,0;133,67,41,52,0;123,69,40,10,0;120,71,38,0,0;118,74,34,0,0;116,74,19,0,0;115,75,22,0,0;112,76,25,0,0;107,79,23,0,0;106,80,24,0,0;105,80,21,0,0;105,81,17,0,0;104,79,18,0,0;107,78,16,34,0;112,77,22,83,0;125,70,20,173,0;139,61,13,285,0;158,52,22,334,0;164,44,13,342,0;165,37,13,291,0;162,47,14,269,0;165,46,10,309,0;176,41,22,231,0;163,44,13,139,0;163,45,22,103,0;155,49,17,53,0;143,56,28,12,0;129,63,18,0,0;120,68,20,0,0;114,74,16,0,0;111,77,14,0,0;102,83,17,0,0;95,87,11,0,0;92,90,9,0,0;90,91,9,0,0;86,93,10,0,0;86,94,5,11,0;108,86,7,111,0;141,71,10,208,0;162,64,19,361,0;172,58,23,479,0;185,57,22,569,0;195,47,20,626,0;208,40,13,620,0;194,47,23,513,0;203,34,18,446,0;208,40,26,401,0;205,43,24,260,0;191,48,29,169,0;201,43,19,87,0;174,55,32,25,0;163,60,34,0,0;153,65,20,0,0;145,68,20,0,0;139,69,20,0,0;130,74,13,0,0;125,75,23,0,0;119,78,17,0,0;114,81,21,0,0;113,80,25,0,0;113,81,17,17,0;128,75,11,69,0;159,65,18,172,0;174,61,21,258,0;191,56,12,337,0;210,53,17,400,0;230,50,20,357,0;248,45,36,252,0;239,43,33,260,0;228,44,35,298,0;229,45,35,284,0;245,40,25,230,0;231,46,28,141,0;230,44,33,67,0;205,52,29,12,0;195,55,27,0,0;192,53,33,0,0;185,55,33,0,0;175,57,33,0,0;168,58,30,0,0;161,59,30,0,0;156,61,43,0,0;150,61,28,0,0;143,65,27,0,0;141,66,23,3,0;144,67,35,38,0;129,87,31,76,20;147,80,24,238,0;175,67,31,453,0;177,68,24,578,0;175,71,14,619,0;165,81,16,620,4;161,88,15,550,18;153,90,28,506,22;140,95,29,448,259;141,95,41,344,30;137,94,46,263,8;130,95,27,121,59;130,95,26,20,10;125,95,37,1,28;120,95,32,0,4;119,95,28,0,6;120,95,32,0,0;118,94,19,0,0;113,95,34,0,4;110,94,37,0,2;107,92,43,0,0;105,93,35,0,0;99,93,36,0,12;97,93,48,122,8;94,93,43,200,4;93,92,46,313,8;99,89,48,427,2;103,86,38,606,0;111,76,35,767,0;135,53,41,797,0;137,49,55,765,0;144,52,42,699,0;132,55,38,545,0;134,52,36,374,0;136,52,42,244,0;131,53,39,117,0;122,63,48,31,0;88,86,40,1,10;85,88,41,0,2;79,84,22,0,2;80,80,21,0,0;75,83,21,0,0;75,80,36,0,0;67,83,17,0,0;55,87,10,0,0;54,87,0,0,0;60,90,16,17,0;75,78,10,122,0;108,53,6,209,0;122,46,14,331,0;113,49,15,434,0;138,41,20,465,0;126,45,18,456,0;134,47,20,430,0;142,42,25,404,0;150,41,30,378,0;155,41,38,400,0;157,41,22,346,0;158,43,30,216,0;156,48,25,88,0;139,53,21,7,0;136,55,25,0,0;137,57,25,0,0;133,58,29,0,0;126,60,26,0,0;116,67,24,0,0;116,71,19,0,0;112,76,33,0,0;111,78,23,0,0;108,80,25,0,0;107,81,36,0,0;110,80,39,158,0;124,69,41,347,0;133,61,54,495,0;145,53,47,560,0;144,52,48,656,0;137,54,53,759,0;130,63,41,763,0;128,74,46,694,14;113,78,51,642,22;101,87,45,551,27;118,79,53,384,0;97,83,33,238,6;103,74,47,126,2;96,77,39,38,0;93,79,37,1,0;92,78,41,0,0;87,81,37,0,0;88,79,50,0,0;86,80,39,0,0;84,87,24,0,4;82,83,42,0,0;81,85,34,0,2;75,86,34,0,0;83,85,35,19,0;79,88,36,210,6;81,89,27,364,4;88,85,36,528,0;104,77,37,686,0;107,72,44,768,0;116,61,27,763,0;119,60,48,750,0;84,89,12,747,12;110,69,28,689,0;77,87,15,567,12;104,72,15,432,2;116,62,24,295,0;114,63,17,153,0;104,67,42,40,0;97,70,44,1,0;80,76,32,0,0;85,76,36,0,0;81,76,31,0,0;73,80,23,0,0;66,84,20,0,0;62,85,30,0,0;62,86,27,0,0;61,86,25,0,0;60,86,25,17,0;70,79,12,222,0;91,70,23,392,0;106,64,28,559,0;113,59,27,702,0;127,56,20,808,0;124,50,25,863,0;123,54,55,879,0;103,70,45,850,0;124,58,29,759,0;124,58,31,627,0;96,74,18,441,6;116,59,18,245,0;118,58,20,117,0;105,67,15,39,0;103,71,12,1,0;97,74,15,0,0;92,79,18,0,0;83,85,9,0,0;87,84,16,0,0;80,83,19,0,0;77,84,13,0,0;70,87,18,0,0;66,86,9,0,0;62,88,15,3,0;84,76,20,194,0;101,72,27,355,0;111,69,27,508,0;122,64,19,579,0;137,53,24,465,0;148,53,31,415,0;142,49,49,538,0;128,57,29,648,0;146,59,32,644,0;147,50,27,553,0;152,42,28,448,0;148,43,39,286,0;140,48,31,132,0;135,53,24,40,0;127,59,18,2,0;124,61,18,0,0;125,62,24,0,0;123,66,21,0,0;120,68,19,0,0;113,76,20,0,0;109,81,19,0,0;103,89,19,0,6;101,92,31,0,4;101,94,24,0,8;103,95,24,221,6;108,94,16,395,10;118,91,17,542,0;127,89,15,640,0;135,82,13,666,0;146,84,23,661,0;161,69,32,600,0;157,72,23,576,0;120,93,11,578,127;121,91,23,474,10;122,90,27,360,4;132,90,8,258,0;126,92,21,142,10;120,91,10,40,0;114,95,16,2,0;114,94,17,0,0;115,88,18,0,0;105,89,12,0,0;106,93,13,0,0;101,94,19,0,0;93,93,19,0,0;88,94,23,0,0;86,90,18,0,0;83,92,16,11,0;101,83,16,164,0;115,78,20,318,0;130,71,21,478,0;132,67,20,608,0;144,57,23,613,0;135,74,17,532,16;131,69,14,444,0;142,71,26,428,2;156,57,29,428,0;130,71,34,334,0;137,72,13,213,0;151,68,13,132,0;147,62,26,75,0;137,62,20,28,0;128,71,17,1,0;111,78,18,0,0;101,85,18,0,0;102,88,20,0,0;102,89,25,0,0;104,88,22,0,0;107,86,22,0,0;106,87,20,0,0;106,90,22,0,0;108,90,25,3,2;115,88,31,70,0;126,83,28,132,0;138,75,39,255,0;138,76,51,323,0;135,79,39,384,2;144,76,49,439,0;152,74,52,435,0;142,84,41,399,4;146,89,46,343,10;144,89,38,308,0;172,78,46,246,0;176,75,54,166,0;165,79,41,93,0;163,78,39,32,0;160,78,41,2,0;157,80,41,0,0;155,81,41,0,0;154,79,43,0,0;144,78,39,0,0;139,79,34,0,0;135,81,33,0,0;134,81,34,0,0;132,83,28,0,0;133,85,46,22,0;141,83,32,218,0;145,79,30,374,0;153,77,35,507,0;165,72,51,614,0;175,69,46,658,0;185,63,43,588,0;195,60,37,457,0;199,61,28,379,0;198,58,44,296,0;198,60,41,244,0;199,61,34,211,0;202,56,48,128,0;198,61,37,71,0;180,64,32,25,0;162,72,20,2,0;150,79,16,0,0;141,84,7,0,0;135,88,0,0,0;130,90,12,0,0;126,92,21,0,0;119,93,18,0,0;112,95,17,0,0;108,96,11,0,0;118,97,8,11,0;133,97,8,154,0;155,84,12,242,0;177,74,13,399,0;200,68,22,449,2;217,58,14,425,0;225,50,20,613,0;217,57,12,581,0;241,46,22,387,0;243,49,29,379,0;241,45,20,348,0;250,43,28,221,0;252,46,23,152,0;238,49,30,124,0;217,54,33,39,0;197,61,14,2,0;186,66,21,0,0;179,71,13,0,0;173,73,10,0,0;162,78,11,0,0;157,80,19,0,0;151,82,11,0,0;147,84,10,0,0;143,87,10,0,0;148,86,13,25,0;168,76,14,40,0;201,65,12,51,0;229,56,13,73,0;248,53,12,119,0;260,44,15,144,0;272,45,16,156,0;278,41,27,181,0;282,43,21,201,0;290,37,11,208,0;291,37,24,152,0;293,35,20,86,0;285,38,14,61,0;274,41,28,37,0;252,45,27,14,0;230,52,15,1,0;217,56,10,0,0;207,59,13,0,0;201,61,17,0,0;188,68,12,0,0;175,76,17,0,0;170,79,11,0,0;165,81,11,0,0;161,84,9,0,0;163,84,7,22,0;187,74,17,84,0;224,59,0,148,0;244,48,13,228,0;264,39,7,313,0;281,42,15,410,0;289,34,18,431,0;299,32,13,384,0;308,27,19,368,0;313,26,22,346,0;319,29,13,263,0;317,29,20,160,0;313,29,23,107,0;297,38,34,59,0;267,39,24,17,0;246,48,18,2,0;236,52,15,0,0;227,55,17,0,0;223,54,10,0,0;212,61,14,0,0;203,67,17,0,0;201,67,18,0,0;198,66,20,0,0;194,72,21,0,0;193,76,16,19,0;212,70,17,184,0;236,63,15,284,0;264,57,15,387,0;285,47,26,451,0;298,50,21,550,0;301,42,31,650,0;316,36,29,668,0;322,37,29,620,0;321,36,33,453,0;322,35,40,312,0;319,37,38,260,0;309,39,46,198,0;298,41,44,110,0;280,49,29,32,0;264,56,26,3,0;252,58,20,0,0;244,60,18,0,0;237,62,18,0,0;234,63,25,0,0;224,66,13,0,0;217,67,14,0,0;205,75,9,0,0;202,74,17,0,0;200,76,16,25,0;221,68,10,183,0;253,57,15,311,0;267,55,17,443,0;289,51,20,572,0;309,43,28,712,0;319,42,35,751,0;328,36,41,746,0;329,37,32,778,0;331,37,34,713,0;327,35,34,561,0;324,38,35,354,0;323,43,35,190,0;309,41,32,110,0;282,46,31,34,0;268,46,27,4,0;258,46,27,0,0;245,47,20,0,0;234,50,31,0,0;235,48,26,0,0;222,51,22,0,0;210,55,19,0,0;202,55,16,0,0;193,63,17,0,0;189,66,15,28,0;221,55,7,231,0;257,39,7,392,0;274,42,8,553,0;287,38,8,697,0;300,43,9,807,0;311,31,8,871,0;316,28,18,884,0;325,28,11,848,0;332,24,13,766,0;335,23,18,646,0;328,32,20,497,0;322,27,29,333,0;308,32,35,175,0;282,31,27,55,0;264,37,30,5,0;246,48,22,0,0;241,49,24,0,0;231,53,16,0,0;223,54,15,0,0;219,56,18,0,0;212,64,13,0,0;204,66,15,0,0;196,69,15,0,0;200,69,7,31,0;229,58,13,245,0;256,46,15,411,0;279,46,18,574,0;297,37,24,714,0;303,34,31,819,0;311,35,28,881,0;319,31,20,894,0;321,26,24,858,0;324,33,27,776,0;326,31,28,654,0;325,31,30,504,0;320,31,25,339,0;309,35,32,179,0;284,37,35,57,0;266,44,21,5,0;258,48,22,0,0;257,50,28,0,0;244,59,20,0,0;240,62,26,0,0;233,63,22,0,0;219,67,15,0,0;208,75,16,0,0;202,76,11,0,0;206,74,14,28,0;222,68,22,240,0;251,57,27,405,0;267,55,27,565,0;286,47,15,707,0;299,50,11,807,0;311,39,15,864,0;318,35,24,839,0;322,31,15,759,0;324,36,33,688,0;328,29,12,552,0;329,29,21,390,0;323,35,22,276,0;309,37,27,151,0;288,43,29,42,0;271,48,15,4,0;259,54,18,0,0;249,57,24,0,0;239,60,19,0,0;233,63,17,0,0;226,66,16,0,0;219,71,20,0,0;212,72,20,0,0;205,78,16,0,0;205,78,17,25,0;230,68,32,237,0;253,54,34,395,0;273,51,31,553,0;294,46,28,685,0;303,36,35,789,0;314,38,21,843,0;320,34,19,728,0;328,34,22,570,0;328,32,23,505,0;332,33,19,419,0;318,36,23,293,0;320,38,9,212,0;304,40,24,135,0;287,43,22,41,0;274,47,20,5,0;262,50,16,0,0;253,53,12,0,0;247,57,17,0,0;247,55,18,0,0;243,59,17,0,0;233,65,10,0,0;229,67,14,0,0;221,70,20,0,0;218,72,6,28,0;240,71,17,237,0;253,65,19,399,0;273,57,8,558,0;295,47,5,694,0;305,42,6,798,0;315,37,13,857,0;334,32,16,831,0;333,26,14,753,0;339,30,36,669,0;338,24,28,517,0;333,25,39,376,0;326,32,30,289,0;319,37,37,165,0;297,39,32,52,0;279,46,15,6,0;268,61,25,0,0;258,65,37,0,0;241,64,40,0,0;220,69,41,0,0;202,60,43,0,0;194,59,37,0,0;185,52,46,0,0;184,51,27,0,0;183,54,28,11,0;181,58,32,234,0;182,62,24,398,0;193,58,25,563,0;217,53,20,711,0;214,51,33,813,0;226,43,34,852,0;217,42,30,801,0;216,42,37,713,0;218,48,34,652,0;199,60,35,516,0;207,58,23,318,0;220,54,33,155,0;218,48,42,73,0;211,53,39,40,0;205,62,24,5,0;200,63,36,0,0;190,65,29,0,0;177,65,34,0,0;170,65,39,0,0;165,67,19,0,0;158,70,14,0,0;154,73,15,0,0;153,73,14,0,0;155,69,24,36,0;162,67,18,248,0;181,62,13,412,0;197,55,13,573,0;215,48,19,713,0;222,53,14,816,0;234,47,28,870,0;238,46,37,849,0;248,43,22,787,0;247,41,32,673,0;255,42,25,520,0;254,45,31,373,0;254,44,37,255,0;248,45,27,164,0;236,48,27,62,0;222,52,11,7,0;216,56,14,0,0;209,61,13,0,0;210,61,22,0,0;207,63,22,0,0;200,66,19,0,0;200,60,34,0,0;191,65,43,0,0;180,71,32,0,0;172,76,41,8,0;174,76,29,246,0;173,82,37,407,2;165,89,43,565,18;167,92,17,685,20;176,86,32,786,0;181,80,32,863,2;188,78,38,826,8;213,55,59,734,0;182,73,36,628,25;198,57,47,505,0;194,64,25,425,0;180,75,38,325,14;195,65,40,185,0;189,56,37,63,0;181,56,43,7,0;172,62,27,0,0;167,63,37,0,0;154,68,47,0,0;148,71,38,0,0;144,75,38,0,0;142,76,32,0,0;135,79,31,0,0;139,78,28,0,0;144,78,40,11,0;151,77,33,245,0;155,78,28,409,0;162,74,32,567,0;170,70,44,704,0;174,67,40,809,0;187,59,48,811,0;194,59,53,820,0;188,64,64,816,0;197,64,59,710,0;202,63,59,607,0;189,72,57,480,0;192,72,66,304,0;189,75,66,151,0;175,90,51,55,4;171,92,41,7,14;173,89,50,0,0;171,86,42,0,0;168,80,41,0,0;160,78,39,0,0;156,77,44,0,0;154,77,41,0,0;152,82,41,0,0;153,82,42,0,0;151,85,42,0,0;148,89,41,206,2;151,92,38,370,4;160,82,52,504,0;163,81,47,616,2;178,67,62,686,0;190,62,43,662,0;207,54,62,676,0;211,54,50,670,0;221,48,51,587,0;186,58,54,465,4;182,61,45,307,4;187,62,41,179,0;174,66,56,89,0;163,66,32,33,0;155,66,45,3,0;150,72,34,0,0;147,71,33,0,0;138,75,37,0,0;132,76,31,0,0;126,78,40,0,0;122,79,35,0,0;117,82,29,0,0;120,80,33,0,0;125,78,21,14,0;134,75,30,91,0;138,76,20,139,0;159,65,32,204,0;162,60,22,191,0;162,59,22,304,0;165,57,36,545,0;176,49,32,651,0;172,52,41,639,0;183,48,42,511,0;186,46,32,318,0;184,44,24,257,0;182,45,23,231,0;180,46,26,111,0;173,51,17,18,0;152,55,17,2,0;139,62,17,0,0;133,68,15,0,0;132,69,18,0,0;133,70,19,0,0;140,67,18,0,0;140,63,19,0,0;136,66,22,0,0;137,67,27,0,0;139,68,37,19,0;142,72,22,32,0;161,60,32,84,0;163,60,43,168,0;174,66,40,277,0;170,66,54,372,2;160,78,44,463,2;153,87,41,420,6;190,75,40,280,0;202,51,58,281,0;210,47,57,305,0;205,45,65,258,0;198,47,48,166,0;194,48,53,78,0;188,47,42,21,0;180,51,34,4,0;167,55,35,0,0;161,57,47,0,0;153,60,40,0,0;145,64,25,0,0;137,69,16,0,0;136,65,26,0,0;122,74,17,0,0;107,83,17,0,0;109,82,15,51,0;130,73,24,141,0;153,61,27,270,0;161,58,33,444,0;173,55,21,626,0;175,53,17,755,0;195,49,22,817,0;203,48,24,720,0;207,49,17,536,0;216,46,22,500,0;221,45,14,481,0;229,45,17,384,0;227,44,21,293,0;216,45,16,174,0;202,49,23,63,0;188,52,16,9,0;182,57,12,0,0;178,62,15,0,0;173,61,19,0,0;168,63,13,0,0;161,66,19,0,0;157,67,21,0,0;157,66,13,0,0;153,68,26,0,0;160,68,27,86,0;165,64,28,192,0;172,65,22,334,0;181,64,22,444,0;190,60,32,469,0;201,57,34,472,0;213,54,36,529,0;220,52,37,636,0;216,53,50,644,0;216,52,57,505,0;216,51,50,353,0;209,49,65,297,0;144,78,46,231,2;152,67,27,123,0;136,82,38,48,4;130,89,15,7,12;131,91,18,0,0;135,87,27,0,0;136,82,26,0,0;135,78,25,0,0;129,80,31,0,0;120,79,30,0,0;114,81,22,0,0;109,82,34,0,0;109,80,17,72,0;117,75,26,193,0;136,70,21,356,0;153,59,40,473,0;149,62,45,583,0;166,55,46,695,0;185,47,48,771,0;176,48,49,782,0;181,44,44,676,0;199,43,57,557,0;188,43,53,473,0;187,44,48,365,0;155,70,43,243,12;144,77,18,127,4;152,68,25,41,0;147,75,23,7,0;146,73,17,0,0;142,84,14,0,0;145,76,18,0,0;145,73,16,0,0;140,67,9,0,0;137,69,10,0,0;136,76,26,0,2;131,76,26,0,0;129,75,19,66,0;126,73,24,158,0;135,68,30,240,0;154,61,28,293,0;172,47,39,332,0;153,56,40,364,0;174,51,24,414,0;155,61,47,400,2;165,56,45,330,0;181,48,41,281,0;169,55,33,237,0;145,75,25,229,4;166,55,34,197,0;158,56,50,111,0;137,71,20,43,6;130,72,17,7,0;122,80,19,0,0;128,78,16,0,0;125,76,20,0,0;111,84,12,0,0;113,80,18,0,0;112,79,24,0,0;107,81,28,0,0;104,83,32,0,0;105,83,29,97,0;116,80,25,227,0;137,75,24,379,0;156,64,30,528,0;163,57,25,581,0;167,54,30,480,0;174,50,36,462,0;177,53,37,490,0;188,50,52,441,0;179,52,44,398,0;178,55,40,321,0;172,58,54,226,0;174,58,38,158,0;176,57,37,107,0;175,60,24,42,0;176,60,21,6,0;181,59,41,0,0;178,61,33,0,0;176,64,38,0,0;175,66,44,0,0;174,69,40,0,0;170,71,37,0,0;169,74,41,0,0;167,75,32,0,0;168,77,30,74,0;173,78,33,185,0;177,76,37,340,0;187,72,51,519,0;192,71,49,648,0;200,68,45,669,0;216,65,43,710,0;222,62,42,712,0;232,59,39,622,0;240,57,37,569,0;241,55,42,496,0;248,55,49,389,0;261,50,37,249,0;258,49,46,115,0;245,49,30,36,0;230,54,25,5,0;219,58,26,0,0;207,64,20,0,0;199,68,26,0,0;193,70,47,0,0;185,73,44,0,0;176,77,52,0,0;165,83,29,0,0;164,83,20,0,0;165,82,24,29,0;169,78,31,37,0;182,71,18,36,0;199,62,25,72,0;207,58,25,130,0;226,49,26,268,0;242,45,29,391,0;251,45,34,343,0;263,41,31,333,0;270,38,35,351,0;279,39,30,281,0;274,36,35,220,0;273,38,39,182,0;262,37,44,96,0;246,42,28,20,0;233,47,39,6,0;218,51,34,0,0;204,41,39,0,0;190,48,29,0,0;179,46,45,0,0;164,56,28,0,0;159,58,20,0,0;153,63,38,0,0;148,65,27,0,0;146,71,29,105,0;151,70,19,206,0;182,55,30,343,0;191,52,27,534,0;199,48,19,679,0;204,48,27,764,0;221,41,24,748,0;235,37,25,713,0;249,32,22,617,0;250,32,24,511,0;254,30,37,425,0;256,30,33,318,0;258,31,34,270,0;250,33,37,165,0;234,39,26,54,0;213,46,38,9,0;197,54,37,0,0;184,54,30,0,0;174,58,22,0,0;165,62,27,0,0;159,64,31,0,0;153,66,30,0,0;148,68,24,0,0;142,71,17,0,0;145,70,22,104,0;156,65,17,240,0;185,58,23,342,0;200,52,26,385,0;218,48,23,457,0;221,51,24,515,0;243,46,16,522,0;256,43,25,531,0;269,37,23,504,0;267,41,20,448,0;273,37,21,415,0;277,39,24,375,0;276,37,23,246,0;257,45,14,125,0;256,40,32,61,0;229,52,19,10,0;221,54,14,0,0;225,54,24,0,0;226,54,29,0,0;222,58,34,0,0;217,60,13,0,0;211,63,20,0,0;207,62,30,0,0;206,61,32,0,0;210,57,30,80,0;210,64,18,199,0;230,53,19,317,0;241,51,20,338,0;227,64,27,401,0;245,63,25,502,0;250,62,35,605,0;262,51,36,665,0;262,50,27,647,0;274,37,36,585,0;277,40,22,468,0;283,35,22,387,0;283,40,31,271,0;272,46,36,134,0;253,46,41,46,0;234,51,28,8,0;228,56,40,0,0;220,59,30,0,0;207,63,30,0,0;197,67,15,0,0;187,71,12,0,0;190,69,18,0,0;180,73,8,0,0;173,77,5,0,0;180,76,16,78,0;199,65,10,174,0;235,53,12,242,0;242,53,16,323,0;263,47,15,478,0;271,42,23,585,0;286,40,20,641,0;297,39,10,546,0;305,37,37,458,0;313,37,17,481,0;315,34,30,405,0;322,33,27,343,0;324,34,15,277,0;318,33,21,146,0;296,40,20,46,0;272,45,9,8,0;273,47,18,0,0;257,56,36,0,0;232,68,35,0,0;215,70,32,0,0;203,67,31,0,0;196,64,20,0,0;199,58,29,0,0;191,64,20,0,0;191,67,17,75,0;210,66,19,146,0;249,57,11,217,0;265,55,10,290,0;287,48,9,416,0;316,39,23,567,0;337,37,20,628,0;344,31,22,637,0;353,30,27,620,0;363,27,36,554,0;358,28,38,459,0;357,28,25,363,0;279,50,95,249,2;246,78,35,140,20;247,77,13,58,0;257,69,26,9,0;248,67,23,0,0;232,72,9,0,0;226,77,10,0,0;226,77,25,0,0;218,76,15,0,0;209,80,14,0,0;207,81,16,0,0;209,81,26,0,0;214,80,23,93,0;230,72,26,191,0;266,60,30,320,0;281,51,28,476,0;302,44,29,604,0;317,40,31,675,0;333,39,30,664,0;344,35,36,679,0;357,32,49,668,0;361,27,35,606,0;361,26,43,458,0;367,23,27,233,0;357,19,40,158,0;305,47,51,125,0;277,55,35,52,0;261,60,17,10,0;257,67,19,0,0;253,63,33,0,0;245,64,34,0,0;236,65,26,0,0;226,70,25,0,0;214,75,18,0,0;208,78,17,0,0;208,74,31,0,0;206,75,26,101,0;215,68,20,180,0;243,56,15,240,0;268,50,10,353,0;284,48,14,498,0;293,46,23,600,0;317,44,22,654,0;326,42,29,674,0;339,38,33,608,0;350,36,36,531,0;352,32,39,470,0;360,28,38,393,0;354,28,31,258,0;336,34,19,111,0;324,36,20,42,0;315,42,26,7,0;294,52,26,0,0;276,61,21,0,0;262,68,21,0,0;258,69,16,0,0;244,73,24,0,0;234,76,29,0,0;225,76,30,0,0;217,80,28,0,0;214,81,21,84,0;221,78,16,210,0;251,68,13,371,0;272,60,10,529,0;294,54,18,608,0;311,49,15,673,0;324,40,17,680,0;339,37,12,597,0;355,34,14,582,0;358,32,19,589,0;365,28,16,432,0;361,30,28,238,0;365,30,15,148,0;358,33,21,95,0;335,38,38,51,0;313,50,45,9,0;298,57,34,0,0;290,60,34,0,0;282,63,33,0,0;275,64,31,0,0;266,68,24,0,0;257,72,22,0,0;251,75,20,0,0;243,78,16,0,0;250,77,23,77,0;266,71,27,206,0;291,61,19,361,0;312,56,22,500,0;336,45,24,586,0;353,39,28,511,0;362,35,32,367,0;369,32,31,288,0;377,31,28,184,0;377,31,31,109,0;383,29,24,115,0;375,31,33,130,0;372,34,36,130,0;361,36,33,89,0;335,42,49,36,0;313,48,27,7,0;304,49,32,0,0;294,53,33,0,0;283,59,35,0,0;275,62,35,0,0;263,65,19,0,0;253,71,22,0,0;244,73,14,0,0;248,73,30,0,0;243,77,21,109,0;259,69,12,246,0;290,62,13,386,0;315,53,13,521,0;303,57,62,633,0;314,49,40,695,0;346,31,30,718,0;357,35,38,754,0;352,34,32,776,0;364,34,35,704,0;368,32,16,608,0;369,32,30,502,0;363,32,37,353,0;353,32,40,205,0;331,35,33,79,0;309,43,26,13,0;303,48,26,0,0;295,50,25,0,0;282,54,22,0,0;281,53,20,0,0;269,53,31,0,0;267,53,23,0,0;258,54,33,0,0;254,55,38,0,0;262,55,38,107,0;270,53,34,246,0;306,44,22,406,0;322,41,22,564,0;342,32,20,701,0;357,32,15,806,0;373,29,17,871,0;383,25,29,890,0;387,24,15,861,0;394,23,16,787,0;401,23,18,674,0;405,25,14,524,0;404,22,14,351,0;396,26,27,193,0;367,30,35,75,0;346,35,34,12,0;331,39,21,0,0;320,41,26,0,0;310,44,19,0,0;297,49,17,0,0;286,51,16,0,0;284,51,15,0,0;272,58,20,0,0;265,63,11,0,0;267,61,10,107,0;282,55,11,246,0;311,46,15,404,0;340,37,19,560,0;360,32,32,698,0;375,31,42,804,0;380,27,48,870,0;396,22,38,891,0;396,22,41,864,0;399,23,40,792,0;399,21,51,678,0;396,21,42,534,0;391,24,34,373,0;383,23,43,213,0;364,27,41,81,0;342,31,34,13,0;329,34,27,0,0;317,38,33,0,0;302,42,27,0,0;288,47,9,0,0;281,47,19,0,0;273,49,7,0,0;274,50,12,0,0;269,53,17,0,0;266,56,22,106,0;266,55,44,247,0;293,46,39,409,0;307,42,37,565,0;324,39,30,701,0;343,34,37,805,0;349,32,34,867,0;350,31,49,871,0;339,34,38,839,0;342,30,29,776,0;355,28,32,645,0;370,26,20,459,0;365,26,31,278,0;354,34,35,153,0;321,43,53,62,0;299,43,44,8,0;284,42,42,0,0;274,46,47,0,0;263,47,41,0,0;250,50,35,0,0;243,51,38,0,0;236,53,41,0,0;234,54,30,0,0;227,55,44,0,0;229,55,34,88,0;232,55,40,158,0;249,47,45,221,0;271,45,45,337,0;289,43,34,414,0;300,42,28,481,0;321,38,12,575,0;337,39,21,660,0;351,35,13,706,0;359,33,14,654,0;362,35,26,535,0;365,34,28,361,0;354,37,23,224,0;357,33,11,148,0;326,40,8,66,0;319,45,43,9,0;245,66,35,0,0;245,65,0,0,0;243,63,26,0,0;227,69,13,0,0;235,70,30,0,0;227,73,30,0,0;220,75,9,0,0;219,76,12,0,0;226,75,18,83,0;239,72,29,219,0;242,71,43,371,0;255,64,34,468,0;248,67,27,467,0;251,65,23,438,0;274,51,22,339,0;282,50,30,223,0;293,46,30,167,0;302,45,26,136,0;295,45,18,193,0;299,39,21,236,0;291,42,32,203,0;281,43,28,132,0;271,52,47,52,0;246,59,53,6,0;222,73,32,0,4;223,70,41,0,0;220,66,50,0,0;206,68,59,0,0;198,59,43,0,0;191,60,34,0,0;179,54,50,0,0;176,57,41,0,0;173,63,36,78,0;177,65,37,119,0;181,64,35,118,0;193,68,32,144,0;215,59,26,217,0;225,53,22,357,0;241,48,20,484,0;248,47,15,575,0;263,46,19,583,0;267,44,24,507,0;281,42,25,354,0;272,42,15,232,0;277,41,23,218,0;275,41,24,159,0;261,42,38,67,0;240,45,63,10,0;219,51,41,0,0;207,51,38,0,0;197,54,31,0,0;188,57,36,0,0;181,56,29,0,0;176,56,41,0,0;173,56,42,0,0;172,57,45,0,0;175,60,26,36,0;183,62,32,197,0;204,56,19,378,0;211,56,20,503,0;227,53,24,553,0;237,53,36,552,0;252,51,30,538,0;265,46,12,582,0;274,43,18,618,0;291,37,15,593,0;280,41,22,547,0;247,43,55,421,0;259,42,37,261,0;247,44,30,144,0;239,45,37,53,0;231,48,39,8,0;222,51,38,0,0;218,51,33,0,0;205,52,42,0,0;194,57,42,0,0;187,62,25,0,0;181,62,33,0,0;175,62,29,0,0;171,63,36,0,0;172,66,32,33,0;173,71,31,120,0;190,64,41,178,0;198,63,31,180,0;212,57,30,181,0;214,55,28,304,0;218,55,36,443,0;226,50,40,456,0;237,45,27,423,0;236,49,36,475,0;236,49,37,468,0;236,46,33,343,0;238,45,41,236,0;235,48,39,138,0;227,50,26,50,0;218,52,42,8,0;212,55,30,0,0;204,60,47,0,0;192,66,42,0,0;183,67,24,0,0;179,69,19,0,0;174,71,29,0,0;170,75,26,0,0;161,83,24,0,0;158,82,23,31,0;162,79,24,137,0;178,69,28,206,0;195,62,32,267,0;209,62,33,278,0;216,61,23,296,0;216,68,21,349,0;222,65,28,376,0;243,59,23,381,0;243,62,37,329,0;256,57,42,300,0;257,57,40,329,0;247,56,48,263,0;235,58,53,140,0;225,55,42,49,0;214,58,34,7,0;207,61,38,0,0;198,66,39,0,0;190,70,38,0,0;186,72,29,0,0;181,73,25,0,0;174,75,23,0,0;167,78,21,0,0;166,78,16,0,0;170,77,14,28,0;176,74,8,161,0;199,66,13,281,0;212,63,16,435,0;237,54,16,531,0;241,53,15,566,0;248,44,29,558,0;257,40,36,541,0;276,33,21,584,0;284,30,28,503,0;281,31,12,395,0;285,32,12,332,0;284,29,31,224,0;277,29,38,127,0;258,32,36,50,0;240,36,41,9,0;227,34,33,0,0;214,39,29,0,0;204,39,30,0,0;191,48,23,0,0;183,52,24,0,0;175,55,22,0,0;166,59,21,0,0;155,65,19,0,0;164,63,18,33,0;169,62,11,59,0;192,56,13,76,0;219,45,15,108,0;236,27,19,145,0;254,27,23,159,0;265,25,21,156,0;276,26,28,146,0;285,29,30,139,0;294,27,38,114,0;300,28,38,87,0;305,29,33,66,0;295,37,38,51,0;287,37,40,25,0;267,43,44,5,0;253,46,33,1,0;241,51,41,0,0;229,55,47,0,0;212,64,54,0,0;202,69,41,0,0;196,72,38,0,0;188,76,18,0,0;183,79,24,0,0;174,84,29,0,0;177,85,34,8,0;184,82,36,143,0;195,77,29,234,0;210,71,30,287,0;220,65,31,361,0;230,62,34,411,0;243,54,36,440,0;260,49,26,491,0;276,46,32,532,0;279,42,33,568,0;288,41,34,486,0;284,40,38,352,0;288,41,27,224,0;280,43,26,116,0;265,45,35,50,0;257,49,31,8,0;248,51,24,0,0;239,54,22,0,0;230,58,13,0,0;214,64,13,0,0;204,66,15,0,0;191,73,13,0,0;190,75,19,0,0;189,73,11,0,0;185,75,13,19,0;196,71,12,103,0;228,58,16,211,0;241,53,16,325,0;263,50,19,366,0;278,43,16,500,0;295,35,18,544,0;306,28,21,428,0;317,27,19,495,0;329,25,29,590,0;332,21,31,519,0;336,20,31,364,0;339,21,22,227,0;340,18,27,136,0;318,22,27,59,0;281,32,18,9,0;261,33,18,0,0;257,32,23,0,0;242,42,14,0,0;234,43,15,0,0;229,44,18,0,0;218,49,13,0,0;217,47,16,0,0;208,57,5,0,0;210,61,5,33,0;226,57,11,206,0;274,34,11,359,0;280,31,17,525,0;293,31,20,648,0;301,29,34,734,0;318,31,35,777,0;329,25,38,746,0;333,26,33,701,0;337,25,31,666,0;332,28,47,615,0;326,26,52,508,0;327,21,51,352,0;318,20,43,202,0;298,23,39,77,0;282,26,36,12,0;266,29,31,0,0;253,32,26,0,0;249,33,37,0,0;237,33,31,0,0;229,36,23,0,0;218,41,18,0,0;214,43,17,0,0;209,44,13,0,0;206,48,18,25,0;220,44,13,235,0;243,41,16,398,0;261,37,7,557,0;283,33,10,698,0;294,34,22,807,0;311,31,16,874,0;320,30,30,892,0;325,30,20,863,0;332,29,25,789,0;342,29,35,674,0;337,29,22,526,0;336,32,25,364,0;327,33,23,209,0;312,36,29,79,0;296,40,40,12,0;285,43,31,0,0;279,45,34,0,0;270,48,32,0,0;255,54,20,0,0;249,58,37,0,0;237,62,24,0,0;230,65,19,0,0;226,67,13,0,0;225,67,19,25,0;236,64,23,221,0;264,54,21,377,0;272,51,34,536,0;277,49,37,675,0;290,41,40,765,0;305,39,33,823,0;311,34,37,757,0;331,30,31,656,0;336,25,44,624,0;342,25,37,549,0;337,27,41,446,0;335,24,36,331,0;329,27,27,200,0;302,30,44,75,0;289,34,34,11,0;278,37,35,0,0;270,43,44,0,0;257,48,38,0,0;252,49,42,0,0;238,54,25,0,0;229,59,30,0,0;228,57,26,0,0;218,61,19,0,0;222,61,19,36,0;225,66,18,220,0;240,59,17,378,0;271,44,21,533,0;297,42,25,669,0;316,32,36,776,0;332,32,38,841,0;330,29,44,857,0;345,28,49,831,0;356,25,32,762,0;356,25,37,652,0;360,25,25,511,0;354,25,47,353,0;341,27,39,199,0;322,29,29,74,0;304,38,42,11,0;289,41,46,0,0;274,41,42,0,0;263,43,30,0,0;255,44,30,0,0;246,47,24,0,0;239,47,29,0,0;236,47,23,0,0;227,49,28,0,0;224,51,25,22,0;234,49,26,178,0;262,43,26,329,0;285,39,32,507,0;305,36,36,648,0;327,32,39,749,0;344,30,38,810,0;349,24,37,849,0;354,25,19,848,0;356,23,36,770,0;366,19,35,651,0;363,22,29,506,0;357,21,33,325,0;349,22,36,157,0;321,29,48,52,0;302,34,37,7,0;290,35,45,0,0;282,36,36,0,0;269,40,42,0,0;256,45,35,0,0;244,53,35,0,0;237,57,29,0,0;230,61,29,0,0;222,64,20,0,0;228,59,28,22,0;239,55,24,173,0;263,49,28,276,0;283,40,30,379,0;306,36,34,518,0;311,35,35,569,0;337,28,45,471,0;349,27,37,386,0;354,23,57,373,0;360,21,53,312,0;360,21,42,271,0;359,19,47,265,0;356,19,40,219,0;349,19,48,140,0;325,22,37,60,0;310,24,32,9,0;297,29,37,0,0;283,35,35,0,0;273,40,36,0,0;264,41,38,0,0;252,46,34,0,0;246,48,34,0,0;241,50,41,0,0;237,53,34,0,0;232,57,46,14,0;226,62,37,178,0;237,57,37,298,0;270,44,39,419,0;275,42,47,481,0;296,36,43,539,0;332,29,46,655,0;350,22,50,712,0;349,23,52,686,0;345,22,43,533,0;350,22,33,425,0;337,26,43,391,0;326,27,41,250,0;313,29,60,124,0;300,40,40,50,0;291,43,52,6,0;279,48,43,0,0;268,53,44,0,0;230,74,44,0,28;239,65,41,0,0;236,63,58,0,0;232,60,53,0,0;222,67,40,0,0;215,70,32,0,0;208,72,38,11,0;212,71,36,179,0;226,67,25,343,0;236,63,31,459,0;256,60,21,576,0;281,54,25,671,0;296,52,32,707,0;317,40,31,707,0;326,40,24,667,0;338,35,23,589,0;346,29,20,473,0;335,32,25,366,0;330,33,30,247,0;322,35,20,148,0;314,35,39,62,0;304,38,36,9,0;294,43,40,0,0;286,44,32,0,0;281,44,35,0,0;267,48,30,0,0;263,46,35,0,0;254,48,32,0,0;248,48,34,0,0;244,49,25,0,0;239,49,24,0,0;237,52,30,180,0;258,47,29,331,0;264,48,34,446,0;275,44,36,441,0;294,38,45,495,0;309,34,39,600,0;311,29,37,624,0;314,29,38,682,0;316,29,46,639,0;314,30,48,563,0;324,28,42,429,0;303,36,48,244,0;297,37,43,155,0;285,41,35,64,0;276,43,34,8,0;270,43,28,0,0;266,42,33,0,0;250,48,31,0,0;247,43,40,0,0;236,45,34,0,0;230,44,37,0,0;222,47,31,0,0;215,48,28,0,0;212,51,25,17,0;217,52,30,213,0;224,53,35,369,0;254,48,12,529,0;264,43,33,618,0;297,39,22,659,0;315,37,22,638,0;319,32,22,585,0;329,28,21,569,0;332,31,11,481,0;319,33,14,404,0;323,32,24,379,0;321,35,20,295,0;319,31,38,168,0;301,36,38,62,0;286,38,42,8,0;271,41,46,0,0;257,45,35,0,0;229,59,48,0,0;199,83,43,0,10;202,77,30,0,0;204,76,21,0,0;202,74,13,0,0;198,76,22,0,0;201,77,25,17,0;203,78,29,65,0;211,74,27,140,0;214,75,32,239,0;226,70,23,412,0;250,60,17,560,0;241,62,26,511,0;248,56,29,414,0;262,54,25,355,0;267,53,34,291,0;269,53,29,243,0;278,52,34,230,0;270,48,34,208,0;269,46,26,133,0;252,50,27,52,0;240,55,28,6,0;231,56,24,0,0;229,56,22,0,0;227,59,26,0,0;220,57,29,0,0;211,59,28,0,0;204,61,27,0,0;199,63,24,0,0;189,67,22,0,0;189,67,21,14,0;195,66,12,189,0;221,58,16,349,0;240,53,7,511,0;252,49,9,655,0;268,42,13,761,0;277,38,12,793,0;283,35,19,688,0;295,34,32,513,0;296,35,28,448,0;291,35,33,401,0;287,35,33,296,0;284,34,38,245,0;265,46,55,177,0;249,51,48,66,0;230,56,46,8,0;218,56,48,0,0;191,58,58,0,0;178,61,65,0,0;173,65,57,0,0;166,67,39,0,0;161,71,33,0,0;157,72,52,0,0;152,74,46,0,0;153,74,41,19,0;161,73,37,208,0;177,66,36,367,0;193,59,41,525,0;209,54,34,662,0;213,48,32,760,0;215,46,40,824,0;227,41,34,835,0;244,36,39,801,0;237,34,49,737,0;237,34,39,633,0;240,36,43,502,0;236,34,30,349,0;238,33,34,192,0;221,38,46,66,0;211,38,48,8,0;196,48,61,0,0;181,53,49,0,0;169,57,49,0,0;161,57,53,0,0;154,61,44,0,0;149,62,49,0,0;144,66,47,0,0;138,71,43,0,0;135,77,37,14,0;143,78,37,210,0;167,65,36,371,0;186,55,46,530,0;204,50,41,671,0;209,46,50,781,0;222,40,34,850,0;224,45,39,872,0;225,42,41,845,0;239,38,44,772,0;239,36,55,658,0;241,35,40,514,0;244,34,61,353,0;234,35,50,194,0;218,40,47,67,0;205,43,32,8,0;200,45,41,0,0;192,48,47,0,0;180,52,47,0,0;169,56,38,0,0;162,60,43,0,0;155,63,34,0,0;150,65,48,0,0;146,69,47,0,0;144,71,28,14,0;150,71,37,208,0;170,64,40,358,0;193,57,36,492,0;207,52,37,528,0;231,47,30,486,0;229,46,42,502,0;254,38,31,602,0;250,37,36,670,0;257,36,50,657,0;258,31,37,554,0;259,30,55,338,0;259,32,38,173,0;252,32,38,98,0;234,36,39,35,0;223,41,42,5,0;214,47,53,0,0;200,56,62,0,0;186,62,32,0,0;175,66,38,0,0;170,67,44,0,0;164,70,30,0,0;161,73,31,0,0;156,75,25,0,0;154,77,27,14,0;161,74,36,158,0;179,68,41,281,0;197,62,35,427,0;207,56,39,598,0;213,55,32,735,0;226,52,38,794,0;235,53,31,799,0;243,47,31,756,0;256,44,43,535,0;260,39,47,276,0;264,37,48,209,0;262,37,40,198,0;250,40,36,124,0;228,46,51,36,0;219,49,49,3,0;213,52,46,0,0;204,55,38,0,0;195,59,35,0,0;187,61,40,0,0;179,60,38,0,0;171,66,25,0,0;165,67,19,0,0;160,72,27,0,0;160,75,32,8,0;162,75,36,62,0;180,69,42,84,0;190,65,34,150,0;204,56,41,192,0;211,52,34,254,0;221,47,37,387,0;237,45,43,445,0;233,44,46,516,0;249,41,44,533,0;246,39,42,428,0;244,41,43,285,0;251,39,45,157,0;244,40,36,89,0;229,45,33,28,0;218,48,38,3,0;206,52,24,0,0;204,55,35,0,0;196,57,33,0,0;188,60,33,0,0;182,63,26,0,0;175,67,25,0,0;171,68,31,0,0;167,70,21,0,0;166,71,22,14,0;176,68,36,185,0;194,61,37,353,0;216,53,22,499,0;234,47,39,607,0;251,42,39,708,0;255,41,57,768,0;266,37,48,803,0;281,35,35,787,0;282,34,32,647,0;290,34,27,427,0;288,29,30,270,0;285,31,25,223,0;276,34,20,151,0;254,40,28,53,0;241,44,33,5,0;230,47,23,0,0;215,53,14,0,0;205,56,18,0,0;210,57,31,0,0;194,64,14,0,0;182,69,23,0,0;188,68,18,0,0;183,69,22,0,0;180,70,18,11,0;193,67,22,195,0;206,63,14,357,0;224,55,12,516,0;236,51,16,655,0;253,49,22,737,0;265,40,26,723,0;275,38,44,588,0;279,35,27,463,0;294,33,30,395,0;289,34,25,313,0;293,29,21,251,0;290,30,20,184,0;282,31,40,110,0;262,36,45,42,0;249,41,31,4,0;237,48,35,0,0;227,48,34,0,0;215,53,41,0,0;203,62,43,0,0;191,68,26,0,0;182,71,34,0,0;174,76,22,0,0;170,78,26,0,0;168,80,27,11,0;175,77,35,100,0;183,75,40,185,0;192,73,30,240,0;197,72,46,347,0;210,68,38,420,0;204,77,36,487,2;221,66,50,533,0;226,62,57,490,0;235,58,52,458,0;255,55,51,401,0;255,53,41,291,0;254,52,61,177,0;250,56,47,93,0;240,57,44,35,0;222,57,47,2,0;210,61,39,0,0;199,61,35,0,0;190,61,30,0,0;179,66,29,0,0;175,69,29,0,0;173,72,32,0,0;171,75,31,0,0;167,78,27,0,0;164,82,28,6,0;172,78,27,173,0;189,70,27,317,0;205,63,24,455,0;219,55,27,582,0;218,52,24,661,0;226,50,28,674,0;235,48,33,600,0;250,43,34,535,0;254,42,31,455,0;267,38,20,335,0;266,40,36,230,0;268,37,29,163,0;268,37,26,126,0;251,41,30,52,0;239,45,31,4,0;224,49,31,0,0;213,53,25,0,0;204,54,21,0,0;195,57,21,0,0;185,60,14,0,0;183,62,20,0,0;174,67,14,0,0;170,67,17,0,0;170,67,17,6,0;187,61,16,125,0;216,54,10,185,0;241,48,20,327,0;254,46,14,429,0;277,43,15,379,0;287,35,18,327,0;287,36,12,327,0;305,32,24,294,0;315,29,20,264,0;315,29,18,232,0;332,27,20,157,0;333,29,21,107,0;319,32,26,60,0;291,35,25,21,0;269,39,15,2,0;257,40,12,0,0;248,44,16,0,0;239,47,14,0,0;230,50,14,0,0;219,55,5,0,0;217,56,7,0,0;210,60,10,0,0;203,63,12,0,0;199,65,9,8,0;218,60,0,59,0;266,45,6,159,0;294,40,5,315,0;316,30,10,428,0;337,30,13,498,0;343,24,28,589,0;355,22,28,607,0;368,18,16,488,0;375,19,24,366,0;377,15,40,294,0;378,16,43,210,0;373,18,27,128,0;361,18,42,62,0;332,23,20,21,0;304,29,18,2,0;288,33,17,0,0;271,37,16,0,0;262,46,30,0,0;252,46,38,0,0;243,51,32,0,0;235,53,32,0,0;230,55,29,0,0;227,54,33,0,0;212,64,41,3,0;214,61,31,72,0;213,62,35,157,0;209,68,47,322,0;200,80,16,440,6;195,89,22,393,8;212,80,25,358,0;239,68,17,389,0;266,58,19,357,0;283,49,30,294,0;290,47,22,249,0;301,44,24,233,0;294,45,28,197,0;291,45,22,114,0;271,52,14,33,0;253,59,11,2,0;261,57,32,0,0;237,62,50,0,0;224,65,43,0,0;215,66,41,0,0;209,67,33,0,0;206,68,35,0,0;204,68,36,0,0;199,69,30,0,0;196,73,19,0,0;197,72,24,115,0;200,72,29,184,0;220,65,25,314,0;229,58,30,452,0;244,58,22,523,0;247,55,25,508,0;264,51,17,446,0;266,48,20,391,0;281,46,15,298,0;288,39,21,238,0;280,39,22,194,0;276,40,31,143,0;273,43,39,102,0;258,45,40,43,0;240,53,47,3,0;229,59,40,0,0;219,62,37,0,0;212,64,37,0,0;205,68,27,0,0;194,74,29,0,0;186,78,35,0,0;180,80,30,0,0;176,80,36,0,0;177,78,35,0,0;177,77,21,124,0;192,72,23,261,0;210,64,34,441,0;227,57,30,558,0;240,52,29,653,0;260,39,27,697,0;266,36,21,694,0;268,31,29,592,0;276,31,16,421,0;276,28,28,356,0;279,33,15,292,0;275,32,19,190,0;283,33,18,94,0;257,33,29,24,0;244,35,26,1,0;238,37,30,0,0;227,42,42,0,0;212,50,40,0,0;201,53,34,0,0;197,54,34,0,0;187,56,26,0,0;182,57,24,0,0;172,59,21,0,0;171,60,27,6,0;181,56,29,116,0;203,49,15,221,0;229,42,17,318,0;249,34,31,430,0;283,29,27,588,0;297,29,26,739,0;306,24,18,805,0;314,22,24,774,0;313,27,19,701,0;329,23,15,575,0;317,23,12,376,0;320,26,15,225,0;299,31,21,131,0;282,30,29,41,0;272,28,33,2,0;263,30,31,0,0;249,34,23,0,0;236,41,23,0,0;233,38,23,0,0;224,45,26,0,0;221,49,28,0,0;214,53,20,0,0;209,57,21,0,0;209,60,15,3,0;217,60,20,159,0;236,60,7,273,0;274,47,10,381,0;297,40,9,507,0;329,36,22,593,0;346,31,16,629,0;357,30,30,581,0;344,31,33,481,0;349,30,41,436,0;344,30,27,375,0;321,38,68,292,0;291,39,46,207,0;274,46,24,110,4;263,52,8,33,0;252,52,14,2,0;250,53,14,0,0;241,56,9,0,0;235,59,11,0,0;236,63,20,0,0;229,64,20,0,0;225,67,34,0,0;225,64,26,0,0;218,67,11,0,0;222,71,23,0,2;224,73,23,140,0;223,73,27,307,0;230,71,26,479,0;248,65,33,621,0;262,60,25,739,0;285,54,38,811,0;291,48,37,802,0;314,40,43,648,0;321,34,29,468,0;319,32,37,396,0;320,31,36,339,0;314,33,45,218,0;303,40,41,86,0;287,43,39,17,0;273,48,28,1,0;267,51,31,0,0;259,55,25,0,0;252,54,40,0,0;243,55,35,0,0;233,58,32,0,0;222,62,36,0,0;211,66,30,0,0;208,69,37,0,0;199,74,25,3,0;209,73,20,162,0;211,75,33,305,0;224,67,27,408,0;236,59,49,498,0;242,51,47,557,0;254,46,41,581,0;258,41,54,573,0;268,39,46,543,0;278,35,35,573,0;260,42,33,442,0;265,39,31,248,0;261,38,28,145,0;260,36,29,55,0;246,39,24,17,0;232,46,42,1,0;220,49,36,0,0;211,52,30,0,0;204,51,31,0,0;198,51,25,0,0;192,53,38,0,0;188,59,28,0,0;183,63,29,0,0;180,66,35,0,0;174,71,21,3,0;177,70,19,91,0;184,66,21,134,0;188,61,21,142,0;201,59,17,202,0;208,55,28,285,0;231,45,28,353,0;232,45,41,367,0;236,39,25,271,0;242,37,28,159,0;250,32,28,84,0;249,31,33,124,0;247,32,34,172,0;240,33,40,89,0;225,37,39,12,0;211,45,46,1,0;198,49,43,0,0;188,49,49,0,0;179,50,38,0,0;171,53,43,0,0;164,58,30,0,0;159,65,31,0,0;155,71,37,0,0;150,73,21,0,0;147,76,25,3,0;158,70,25,89,0;172,65,24,157,0;196,51,16,273,0;216,45,28,443,0;227,37,23,565,0;245,32,21,662,0;248,32,16,659,0;261,28,24,606,0;268,29,23,580,0;270,26,12,512,0;274,27,38,389,0;271,28,28,248,0;258,27,37,134,0;233,33,23,35,0;225,34,26,1,0;216,38,24,0,0;204,39,21,0,0;200,42,36,0,0;196,45,34,0,0;189,47,20,0,0;180,50,19,0,0;179,51,20,0,0;170,54,20,0,0;162,57,20,3,0;168,56,15,134,0;193,49,20,295,0;224,42,16,457,0;229,40,14,589,0;253,35,20,687,0;277,32,28,771,0;292,28,22,798,0;297,24,16,774,0;313,19,22,688,0;311,20,21,549,0;313,20,22,370,0;313,20,18,184,0;305,20,19,84,0;267,26,18,27,0;253,27,13,1,0;247,30,16,0,0;232,33,10,0,0;221,38,9,0,0;214,41,9,0,0;210,47,7,0,0;208,43,18,0,0;206,43,14,0,0;200,45,13,0,0;200,48,8,0,0;206,50,8,73,0;225,43,17,144,0;227,43,17,235,0;237,39,18,359,0;225,48,17,351,0;246,40,19,261,0;267,40,17,206,0;306,30,14,214,0;322,30,18,194,0;331,28,22,111,0;334,26,27,135,0;332,27,16,157,0;322,28,23,106,0;289,35,8,29,0;269,42,17,1,0;277,39,41,0,0;261,43,31,0,0;249,48,32,0,0;237,49,31,0,0;228,49,28,0,0;222,52,32,0,0;211,50,22,0,0;207,52,15,0,0;201,54,10,0,0;208,57,17,124,0;216,59,26,240,0;231,55,16,386,0;250,51,22,524,0;265,43,31,590,0;279,36,31,613,0;290,33,38,620,0;301,30,26,602,0;310,30,17,569,0;317,31,12,500,0;316,30,28,388,0;311,30,29,260,0;304,32,26,126,0;280,34,29,30,0;269,35,43,0,0;258,38,34,0,0;241,50,38,0,0;232,53,35,0,0;219,58,39,0,0;210,63,28,0,0;202,66,33,0,0;198,67,31,0,0;190,69,31,0,0;185,70,20,0,0;190,69,24,113,0;209,63,31,215,0;229,56,23,275,0;248,52,28,295,0;271,46,29,278,0;299,40,28,256,0;313,35,31,276,0;322,30,14,329,0;327,30,23,405,0;330,30,37,451,0;327,30,33,356,0;324,30,35,201,0;310,32,37,94,0;286,36,33,19,0;271,38,25,0,0;260,38,24,0,0;254,37,34,0,0;237,43,30,0,0;229,44,20,0,0;220,44,18,0,0;216,45,20,0,0;206,50,14,0,0;203,50,19,0,0;196,51,19,0,0;203,44,23,142,0;232,34,23,268,0;262,30,18,429,0;284,30,13,606,0;297,28,16,706,0;324,25,27,752,0;332,23,20,742,0;352,22,24,652,0;353,18,15,575,0;356,16,11,423,0;353,18,14,260,0;349,21,24,191,0;329,30,14,96,0;287,28,14,20,0;280,29,20,0,0;267,36,21,0,0;262,37,18,0,0;253,41,20,0,0;249,40,21,0,0;237,46,19,0,0;230,46,15,0,0;225,47,12,0,0;218,48,11,0,0;217,50,13,0,0;218,50,11,148,0;249,39,9,281,0;284,27,13,429,0;296,29,14,548,0;319,26,18,545,0;337,24,26,562,0;356,20,19,521,0;372,21,22,444,0;371,19,9,425,0;374,20,18,344,0;381,18,17,243,0;371,18,21,151,0;352,20,30,75,0;319,24,25,18,0;298,27,18,0,0;291,29,16,0,0;278,31,11,0,0;273,32,10,0,0;258,42,13,0,0;251,43,15,0,0;247,42,16,0,0;245,41,8,0,0;237,46,8,0,0;235,48,9,0,0;242,50,9,108,0;271,41,6,213,0;305,30,13,359,0;336,25,10,531,0;364,21,10,640,0;375,18,14,604,0;383,19,17,483,0;388,17,19,345,0;394,17,13,260,0;377,21,12,249,0;388,18,18,245,0;375,23,8,180,0;357,22,13,77,0;330,27,19,15,0;330,30,50,0,0;313,32,27,0,0;305,35,32,0,0;281,39,26,0,0;264,44,31,0,0;248,52,48,0,0;250,52,48,0,0;244,53,18,0,0;237,55,15,0,0;239,57,18,0,0;215,80,13,58,4;245,66,18,102,0;258,60,24,182,0;288,47,9,309,0;296,48,31,390,0;289,46,48,491,0;289,49,26,548,0;296,38,32,489,0;294,44,20,472,0;298,45,12,435,0;301,41,28,324,0;300,33,22,196,0;295,39,27,81,0;284,42,15,18,0;282,45,18,0,0;274,58,42,0,0;260,63,36,0,0;250,65,35,0,0;240,69,27,0,0;236,69,31,0,0;231,71,31,0,0;221,74,25,0,0;216,77,23,0,0;215,79,24,0,0;210,81,38,103,0;215,80,30,200,0;235,72,26,370,0;243,68,22,575,0;258,62,22,711,0;285,52,21,720,0;296,51,22,682,0;296,47,18,644,0;308,43,11,608,0;302,44,23,533,0;309,43,19,369,0;297,46,23,214,0;288,48,38,89,0;276,49,24,15,0;265,50,25,0,0;261,50,36,0,0;251,52,15,0,0;240,56,36,0,0;230,58,18,0,0;224,61,16,0,0;222,61,12,0,0;220,64,17,0,0;216,67,15,0,0;215,68,28,0,0;218,62,32,34,0;224,60,40,89,0;230,61,19,103,0;239,55,23,93,0;249,53,26,76,0;262,53,22,55,0;274,38,30,60,0;286,42,29,44,0;285,39,39,35,0;277,42,30,42,0;277,40,42,30,0;282,40,28,20,0;264,50,38,13,0;254,52,45,5,0;244,56,48,0,0;237,60,32,0,0;233,64,34,0,0;224,65,37,0,0;215,69,26,0,0;210,74,16,0,0;206,77,23,0,0;203,77,40,0,0;199,78,35,0,0;196,79,38,0,0;201,76,27,21,0;205,73,23,58,0;212,68,44,102,0;232,61,32,101,0;245,55,34,82,0;257,53,22,137,0;255,56,36,298,0;262,55,40,396,0;263,58,36,390,0;257,59,45,332,0;260,59,32,238,0;256,61,30,160,0;253,60,40,72,0;252,59,31,15,0;245,61,20,0,0;242,63,39,0,0;236,66,24,0,0;232,69,30,0,0;227,71,17,0,0;224,73,22,0,0;221,75,26,0,0;218,77,23,0,0;213,80,19,0,0;212,80,19,0,0;210,81,13,128,0;214,78,23,287,0;230,71,27,441,0;239,69,35,586,0;252,61,42,705,0;264,57,45,743,0;265,52,56,687,0;282,46,62,548,0;276,46,76,454,0;284,46,73,369,0;279,46,80,249,0;206,88,37,166,47;194,89,36,75,12;197,86,31,16,6;195,85,23,0,0;186,83,32,0,0;179,83,22,0,0;170,88,27,0,0;172,86,33,0,0;167,86,26,0,0;163,85,22,0,0;161,85,27,0,0;162,84,25,0,0;157,86,31,0,0;165,82,24,106,0;175,76,42,242,0;191,68,38,411,0;204,62,50,556,0;214,56,40,645,0;226,54,51,663,0;237,50,49,660,0;241,47,48,546,0;247,43,51,444,0;249,43,43,416,0;253,45,45,293,0;242,45,50,177,0;220,54,31,77,0;211,55,30,14,0;204,57,17,0,0;193,62,14,0,0;204,56,22,0,0;191,64,21,0,0;190,65,26,0,0;188,68,22,0,0;174,81,12,0,2;178,70,26,0,0;174,71,15,0,0;171,73,17,0,0;171,74,17,127,0;174,74,12,282,0;185,69,12,445,0;193,66,20,593,0;206,57,25,707,0;208,52,24,759,0;218,46,32,696,0;232,41,42,605,0;238,40,27,546,0;224,46,43,476,0;194,65,30,382,2;181,71,31,244,4;173,86,8,98,20;175,76,27,16,0;163,70,33,0,0;164,74,28,0,0;164,74,27,0,0;166,75,27,0,0;160,79,23,0,0;153,80,23,0,0;151,83,21,0,0;146,81,22,0,0;143,81,15,0,0;136,81,14,0,0;136,83,13,50,0;159,72,10,286,0;190,59,8,451,0;189,58,22,597,0;202,59,26,709,0;207,52,34,778,0;218,42,28,798,0;223,41,21,767,0;240,45,26,687,0;219,48,28,565,0;226,45,35,412,0;220,44,33,246,0;213,45,32,95,0;198,49,37,15,0;193,52,35,0,0;187,57,27,0,0;184,59,40,0,0;179,61,30,0,0;172,66,32,0,0;162,67,38,0,0;155,70,35,0,0;150,72,34,0,0;146,73,24,0,0;142,75,30,0,0;142,76,28,44,0;156,70,46,280,0;178,61,32,444,0;183,59,37,589,0;212,50,46,700,0;222,48,37,767,0;234,39,41,786,0;233,38,44,738,0;240,40,41,652,0;239,37,44,537,0;243,35,55,386,0;238,34,48,232,0;220,36,33,91,0;204,41,24,14,0;201,41,41,0,0;196,45,43,0,0;191,47,42,0,0;180,50,36,0,0;178,51,38,0,0;171,53,43,0,0;167,55,31,0,0;165,56,35,0,0;160,61,28,0,0;153,69,30,0,0;153,63,37,25,0;165,57,32,278,0;173,55,28,442,0;181,57,29,569,0;214,48,38,681,0;236,43,39,768,0;248,41,36,786,0;247,41,36,753,0;252,42,34,668,0;276,36,41,538,0;271,36,41,383,0;251,37,40,225,0;237,39,43,85,0;224,44,36,12,0;216,46,33,0,0;210,49,34,0,0;208,50,31,0,0;199,55,30,0,0;194,56,29,0,0;190,59,18,0,0;188,58,19,0,0;185,60,10,0,0;167,76,28,0,8;151,90,12,0,16;146,90,7,6,0;158,79,5,275,0;196,64,7,440,0;213,59,6,586,0;223,56,6,698,0;239,53,11,766,0;261,52,13,785,0;273,50,14,752,0;277,49,22,670,0;276,47,10,548,0;275,49,29,395,0;267,54,21,229,0;252,57,35,84,0;234,65,23,11,0;225,70,29,0,0;218,73,25,0,0;223,69,42,0,0;215,73,18,0,0;206,78,15,0,0;201,81,19,0,0;198,82,17,0,0;197,81,19,0,0;198,80,20,0,0;193,82,14,0,0;190,85,18,31,0;208,75,8,264,0;236,63,11,426,0;252,52,36,570,0;257,53,33,681,0;268,50,23,748,0;284,47,38,767,0;290,43,24,735,0;292,41,20,654,0;283,46,23,534,0;284,45,20,383,0;278,47,25,221,0;268,51,20,79,0;255,53,25,10,0;247,55,19,0,0;242,56,30,0,0;243,56,36,0,0;242,59,42,0,0;238,59,29,0,0;227,70,14,0,0;211,83,36,0,14;199,91,21,0,16;194,94,19,0,0;196,96,28,0,0;192,95,30,6,2;200,95,25,181,0;217,86,38,296,0;236,77,34,448,0;246,68,26,582,0;242,66,22,642,0;261,63,14,656,0;259,59,12,600,0;270,55,20,430,0;266,56,22,237,0;245,65,62,179,0;197,88,15,149,83;190,92,30,59,65;184,92,11,7,0;186,95,18,0,0;183,95,21,0,0;180,96,8,0,0;176,96,20,0,0;179,96,21,0,0;177,95,22,0,0;175,95,14,0,0;175,93,14,0,0;170,95,13,0,0;174,96,13,0,4;175,96,23,0,2;178,95,51,191,14;172,80,33,341,0;190,79,32,470,0;174,89,26,545,10;210,75,32,572,0;214,64,30,576,0;231,55,62,516,0;224,55,35,401,0;206,74,42,321,10;224,62,31,257,0;226,53,35,163,0;219,55,17,59,0;203,61,16,6,0;190,69,22,0,0;192,70,32,0,0;184,73,34,0,0;182,73,32,0,0;172,78,30,0,0;166,81,30,0,0;161,84,21,0,0;161,86,24,0,0;165,83,30,0,0;167,82,28,0,0;171,80,38,0,0;171,85,33,163,0;184,84,46,316,0;185,88,32,461,0;209,75,39,528,2;213,71,55,549,0;219,67,46,605,0;190,91,41,620,34;194,89,55,562,14;200,84,60,470,0;202,85,55,349,0;214,80,51,206,0;209,81,58,70,0;202,84,64,7,0;202,84,58,0,0;199,85,58,0,0;195,85,46,0,0;191,86,33,0,0;187,87,35,0,0;183,87,31,0,0;177,87,22,0,0;173,86,20,0,0;169,88,21,0,0;162,91,19,0,0;166,89,36,33,2;183,83,28,253,0;192,81,27,417,0;201,80,31,557,0;216,69,35,665,0;230,62,30,731,0;239,53,49,750,0;244,49,34,716,0;237,55,40,621,0;239,51,49,487,0;237,48,43,334,0;235,50,32,184,0;232,54,30,64,0;220,62,40,6,0;207,75,43,0,0;199,74,35,0,0;192,78,40,0,0;184,79,33,0,0;179,77,49,0,0;177,79,35,0,0;176,79,41,0,0;172,81,39,0,0;169,86,33,0,0;165,87,41,0,0;171,84,28,25,0;185,76,36,222,0;188,74,34,338,0;210,62,54,460,0;210,58,60,602,0;213,55,60,683,0;232,53,60,682,0;232,50,55,622,0;210,63,30,533,0;185,76,47,430,4;217,59,40,290,0;221,58,35,153,0;218,54,24,51,0;211,53,26,4,0;198,58,16,0,0;189,63,13,0,0;182,67,17,0,0;172,72,14,0,0;167,76,17,0,0;168,77,15,0,0;172,74,25,0,0;163,78,16,0,0;154,82,14,0,0;153,83,19,0,0;157,81,12,8,0;168,77,16,217,0;176,74,17,361,0;194,62,19,493,0;207,53,19,607,0;211,50,27,698,0;222,49,25,649,0;229,43,25,516,0;235,39,28,423,0;238,40,21,320,0;239,39,15,197,0;238,40,17,96,0;216,45,24,29,0;214,46,24,2,0;201,54,31,0,0;191,56,30,0,0;179,67,31,0,0;171,70,17,0,0;169,73,16,0,0;163,76,13,0,0;157,79,14,0,0;152,82,6,0,0;146,85,10,0,0;154,82,14,0,0;147,86,7,25,0;174,73,8,226,0;189,61,15,382,0;207,56,14,524,0;218,52,19,634,0;223,45,18,691,0;236,41,21,660,0;241,41,38,578,0;249,40,13,467,0;247,39,15,357,0;249,40,17,277,0;246,41,25,162,0;239,42,15,50,0;217,48,9,4,0;205,54,15,0,0;205,53,13,0,0;196,59,22,0,0;192,61,25,0,0;181,65,18,0,0;190,61,22,0,0;195,59,24,0,0;190,62,32,0,0;177,76,23,0,0;173,80,20,0,0;172,76,26,25,0;191,72,24,226,0;205,68,24,384,0;219,65,37,527,0;234,60,19,629,0;244,57,20,680,0;248,59,32,700,0;259,56,37,673,0;269,55,26,576,0;265,56,24,443,0;266,58,24,255,0;265,58,17,84,0;260,59,18,17,0;245,64,16,2,0;240,67,12,0,0;229,73,8,0,0;220,77,21,0,0;208,81,18,0,0;207,80,22,0,0;209,78,20,0,0;200,81,18,0,0;193,84,12,0,0;190,86,17,0,0;189,89,25,0,0;198,83,26,22,0;211,78,30,61,0;224,73,30,184,0;244,65,24,320,0;261,57,35,411,0;279,51,38,423,0;279,48,41,404,0;274,53,38,411,0;272,53,43,372,0;269,53,48,266,0;265,52,42,166,0;259,56,40,95,0;250,57,32,34,0;235,69,36,2,0;214,76,40,0,0;208,74,36,0,0;201,67,38,0,0;198,70,24,0,0;193,77,28,0,0;189,76,27,0,0;185,72,42,0,0;180,71,38,0,0;176,74,28,0,0;171,74,23,0,0;169,75,16,17,0;172,76,30,185,0;179,70,35,372,0;189,64,35,511,0;201,56,29,587,0;210,53,18,558,0;222,47,16,513,0;232,41,19,514,0;239,37,20,451,0;240,38,27,337,0;247,37,10,221,0;241,38,21,110,0;219,43,20,28,0;203,47,20,1,0;191,52,19,0,0;190,56,19,0,0;187,58,23,0,0;176,62,25,0,0;171,64,14,0,0;165,66,26,0,0;164,66,16,0,0;161,67,19,0,0;152,70,15,0,0;151,70,23,0,0;148,74,9,17,0;166,65,13,149,0;189,57,18,191,0;212,52,28,194,0;238,43,17,235,0;253,44,28,251,0;264,35,16,282,0;273,31,25,311,0;271,33,27,282,0;275,29,18,184,0;265,32,23,76,0;260,37,20,43,0;252,38,18,16,0;239,42,14,1,0;228,43,18,0,0;224,46,14,0,0;210,52,16,0,0;199,57,25,0,0;199,57,17,0,0;188,62,15,0,0;187,65,11,0,0;195,62,21,0,0;184,73,14,0,0;183,76,27,0,0;196,72,16,19,0;214,67,21,198,0;228,63,24,310,0;235,62,32,369,0;250,60,23,356,0;266,54,30,335,0;271,53,39,332,0;273,51,35,297,0;279,49,40,230,0;277,50,42,155,0;268,55,25,121,0;261,57,19,71,0;256,58,23,18,0;245,62,23,1,0;249,64,27,0,0;233,73,24,0,0;228,76,30,0,0;224,76,30,0,0;219,77,23,0,0;211,83,19,0,0;207,83,28,0,0;206,81,22,0,0;206,82,23,0,0;195,78,28,0,0;186,82,27,14,0;192,78,30,97,0;198,76,31,128,0;227,61,43,154,0;228,55,35,248,0;241,54,59,269,0;255,51,62,248,0;253,49,81,193,0;244,50,65,112,0;241,56,64,72,0;196,74,85,32,2;203,60,54,17,0;188,64,43,6,0;181,67,33,0,0;173,71,44,0,0;167,71,39,0,0;159,69,27,0,0;155,70,28,0,0;151,72,28,0,0;149,73,25,0,0;142,75,28,0,0;140,75,25,0,0;134,77,25,0,0;146,75,32,0,0;146,78,24,17,0;156,76,17,33,0;164,72,24,66,0;189,65,25,86,0;205,53,16,96,0;201,51,15,139,0;218,42,20,166,0;215,42,13,188,0;216,39,10,200,0;211,46,7,199,0;219,38,16,164,0;223,38,16,81,0;195,43,20,23,0;185,47,19,1,0;180,49,13,0,0;175,51,11,0,0;165,58,9,0,0;162,61,13,0,0;153,65,19,0,0;152,67,19,0,0;141,71,17,0,0;134,75,20,0,0;129,77,27,0,0;123,80,17,0,0;120,79,20,14,0;135,71,22,191,0;164,64,31,333,0;186,58,41,464,0;168,68,54,572,2;191,66,41,647,0;203,60,55,673,0;199,64,57,643,0;203,65,32,546,0;189,76,34,420,4;188,80,15,277,0;167,85,47,123,10;164,91,36,26,20;163,93,31,0,0;160,93,39,0,2;158,94,34,0,2;160,95,32,0,0;153,87,58,0,2;155,88,34,0,0;150,84,46,0,0;144,85,50,0,0;140,86,32,0,0;136,88,26,0,0;136,87,36,0,0;137,87,39,11,2;139,86,28,62,0;150,79,47,97,0;168,73,49,132,0;177,70,42,113,0;179,71,57,98,0;184,63,52,164,0;207,56,54,170,0;192,58,49,152,0;167,82,33,195,6;170,75,32,191,0;157,86,28,107,16;146,83,26,25,0;139,85,34,0,0;146,83,35,0,0;147,83,33,0,0;142,84,33,0,0;139,83,40,0,2;130,86,29,0,0;126,88,25,0,0;124,87,23,0,0;121,88,30,0,0;118,88,30,0,0;117,87,24,0,0;117,88,31,8,0;125,85,34,117,0;141,79,39,172,0;165,70,44,186,0;175,62,51,180,0;181,61,49,178,0;197,51,44,153,0;195,51,52,168,0;202,47,53,234,0;199,45,45,266,0;200,50,31,201,0;198,46,33,92,0;185,50,36,22,0;178,55,34,0,0;168,64,35,0,0;164,70,21,0,0;160,73,32,0,0;159,74,34,0,0;157,79,31,0,0;151,85,20,0,2;146,87,23,0,0;144,86,28,0,0;141,86,24,0,0;134,89,29,0,0;135,89,27,3,0;142,89,24,91,0;151,85,39,152,0;164,80,41,184,0;175,74,39,173,0;191,65,47,186,0;192,65,52,217,0;196,62,48,203,0;192,62,59,193,0;189,65,46,213,0;182,69,47,186,0;162,89,20,89,44;156,91,20,22,0;150,93,26,0,2;150,93,32,0,0;148,94,21,0,0;145,93,24,0,2;143,94,20,0,0;145,93,22,0,0;143,92,27,0,0;144,91,19,0,0;140,92,22,0,0;141,93,15,0,0;138,93,14,0,0;139,95,18,3,0;148,93,27,187,0;155,91,29,348,0;159,86,26,474,0;164,92,31,523,2;168,92,37,495,0;171,92,35,434,2;174,91,42,369,0;179,90,45,305,0;185,90,46,199,0;192,90,33,109,0;196,91,21,67,0;199,90,40,19,0;203,85,32,0,0;205,85,48,0,0;206,84,48,0,0;205,82,37,0,0;204,83,55,0,0;203,82,48,0,0;197,81,48,0,0;192,80,68,0,0;186,89,34,0,6;174,86,59,0,6;164,80,52,0,0;157,81,34,3,0;164,73,44,170,0;167,73,52,314,0;179,64,56,451,0;187,59,51,551,0;197,57,71,552,0;198,54,56,527,0;205,52,61,511,0;212,50,59,470,0;204,50,64,396,0;201,53,56,260,0;191,57,43,115,0;181,61,30,23,0;170,62,32,0,0;167,62,49,0,0;162,66,40,0,0;156,69,47,0,0;145,74,35,0,0;144,73,38,0,0;141,74,38,0,0;134,78,30,0,0;130,81,29,0,0;126,83,40,0,0;125,84,30,0,0;127,84,28,0,0;129,85,42,139,0;139,81,39,242,0;158,73,36,294,0;168,67,52,367,0;176,64,52,519,0;175,62,52,597,0;177,64,47,580,0;184,60,52,513,0;178,64,44,383,0;175,67,23,235,0;179,65,24,100,0;172,65,17,19,0;168,69,18,0,0;160,72,17,0,0;160,72,14,0,0;161,70,17,0,0;160,71,16,0,0;153,76,12,0,0;142,82,20,0,0;134,84,12,0,0;131,87,13,0,0;133,86,19,0,0;135,85,24,0,0;140,84,18,0,0;146,82,20,99,0;159,77,26,209,0;177,69,42,308,0;188,63,41,346,0;189,62,46,307,0;201,58,50,308,0;222,52,40,261,0;225,48,43,144,0;220,48,39,97,0;224,48,54,70,0;216,52,30,35,0;202,59,23,7,0;191,63,22,0,0;181,68,16,0,0;176,71,14,0,0;172,73,15,0,0;162,80,14,0,0;153,84,16,0,0;145,88,19,0,0;142,89,28,0,0;141,91,20,0,0;134,91,26,0,0;127,93,19,0,0;126,94,15,3,0;137,92,6,110,0;161,84,16,195,0;190,73,12,250,0;210,66,25,310,0;224,61,21,336,0;237,58,24,303,0;235,55,26,257,0;242,52,21,236,0;239,54,20,213,0;242,51,16,143,0;232,53,14,59,0;210,62,16,9,0;201,67,16,0,0;191,72,8,0,0;183,77,8,0,0;172,82,6,0,0;167,85,6,0,0;162,87,13,0,0;159,87,18,0,0;147,90,23,0,0;141,92,11,0,2;137,93,18,0,0;134,93,26,0,0;133,93,15,3,0;139,91,11,133,0;155,80,26,272,0;207,62,22,361,0;240,54,21,454,0;260,49,22,503,0;280,40,35,485,0;299,37,43,399,0;296,37,32,278,0;293,38,32,216,0;290,40,29,127,0;277,41,26,52,0;250,50,20,11,0;236,55,21,0,0;226,58,17,0,0;215,64,23,0,0;213,63,20,0,0;213,65,20,0,0;210,65,18,0,0;204,68,17,0,0;198,71,21,0,0;193,74,31,0,0;196,74,28,0,0;194,74,13,0,0;197,74,26,8,0;202,77,27,122,2;191,87,24,245,6;190,91,13,350,8;190,89,22,344,4;193,93,19,317,6;192,93,41,346,8;191,94,29,390,4;198,92,29,399,0;205,88,27,302,0;212,89,25,173,0;211,87,34,71,0;208,87,35,13,0;206,88,30,0,0;198,86,23,0,10;191,83,23,0,0;189,73,20,0,0;168,83,33,0,10;157,90,22,0,22;154,91,25,0,0;150,85,30,0,0;145,85,19,0,0;143,80,18,0,0;142,83,24,0,0;138,85,18,0,0;141,83,20,78,0;144,79,8,168,0;152,76,18,268,0;155,76,21,353,0;160,72,21,395,0;171,71,10,385,0;177,66,20,395,0;179,59,26,358,0;176,53,12,254,0;180,60,35,150,0;167,65,45,54,0;154,67,41,7,0;143,69,32,0,0;140,71,34,0,0;133,78,40,0,0;127,81,43,0,0;123,84,38,0,0;118,85,41,0,0;115,85,34,0,0;112,87,38,0,0;112,85,39,0,0;115,83,50,0,0;109,83,48,0,0;105,84,55,0,0;107,83,52,127,0;118,78,41,267,0;146,70,54,407,0;150,64,54,526,0;158,62,46,590,0;159,59,63,581,0;161,57,61,473,0;169,58,60,341,0;168,55,66,232,0;161,54,63,113,0;156,55,57,35,0;149,57,59,5,0;143,64,45,0,0;131,71,45,0,4;128,70,52,0,2;122,76,40,0,2;116,76,45,0,2;112,83,38,0,2;106,83,43,0,2;109,81,35,0,0;111,79,45,0,0;108,82,46,0,0;107,81,45,0,0;103,84,49,0,4;106,82,60,91,0;110,82,57,182,2;110,84,49,303,6;126,78,43,422,2;138,67,54,450,0;143,62,49,440,0;150,59,65,430,0;151,55,57,360,0;146,55,55,257,0;148,55,52,165,0;134,73,35,71,2;126,76,38,10,4;115,84,14,0,2;107,91,27,0,16;104,93,22,0,14;103,93,30,0,6;104,94,36,0,6;107,94,32,0,0;110,93,47,0,2;113,93,45,0,0;112,93,42,0,0;108,92,54,0,4;104,93,52,0,6;106,94,43,0,6;104,94,53,158,12;103,95,48,310,10;106,95,43,448,2;105,93,48,553,2;106,91,37,612,0;106,89,44,619,0;105,90,42,573,0;105,91,39,487,4;105,93,42,367,12;104,94,34,219,6;104,93,32,81,2;104,93,41,10,0;103,92,35,0,0;104,92,40,0,0;104,91,45,0,0;105,90,33,0,0;106,89,33,0,0;107,89,30,0,0;108,86,30,0,0;108,84,25,0,0;109,83,27,0,0;107,85,27,0,0;104,86,28,0,0;101,82,23,0,0;103,80,24,148,0;106,80,25,294,0;108,80,24,430,0;113,78,23,533,0;116,76,30,592,0;120,73,27,583,0;121,72,30,470,0;127,73,24,313,0;123,73,34,232,0;119,77,31,172,0;117,78,20,69,0;114,79,19,9,0;115,80,21,0,0;115,81,26,0,0;115,80,25,0,0;113,80,20,0,0;112,80,24,0,0;111,82,21,0,0;109,84,19,0,0;107,87,27,0,0;103,90,25,0,2;101,91,20,0,0;100,91,21,0,2;100,91,17,0,0;103,89,20,118,0;106,90,23,258,0;111,88,15,398,0;119,85,15,507,0;121,82,12,578,0;131,74,11,588,0;141,69,11,528,0;147,66,9,414,0;147,62,12,291,0;147,67,12,167,0;138,79,12,58,0;133,78,23,6,0;130,78,22,0,0;128,80,13,0,0;123,82,18,0,0;119,86,16,0,0;116,90,8,0,0;115,93,6,0,0;115,90,9,0,0;113,90,15,0,0;111,91,12,0,0;114,93,17,0,0;113,93,14,0,0;110,92,11,0,0;113,92,14,115,0;112,92,14,238,0;115,90,19,371,0;119,87,18,475,0;127,81,12,525,0;140,75,18,518,0;149,70,19,412,0;156,67,20,305,0;154,65,18,248,0;155,70,23,155,0;147,73,35,56,0;133,78,21,6,0;127,79,32,0,0;123,82,18,0,0;117,85,19,0,0;110,88,18,0,0;105,92,15,0,0;100,94,15,0,0;98,94,14,0,0;95,95,11,0,0;90,95,11,0,0;91,96,13,0,0;86,95,9,0,0;84,97,12,0,0;92,97,6,141,0;101,94,16,288,2;129,77,16,426,0;159,64,13,530,0;178,64,14,590,0;195,56,16,600,0;201,52,15,558,0;194,50,22,470,0;192,52,10,344,0;187,56,8,196,0;171,62,22,66,0;158,67,19,6,0;156,68,19,0,0;150,72,20,0,0;144,73,23,0,0;135,77,19,0,0;134,79,23,0,0;127,83,17,0,0;124,86,16,0,0;120,87,18,0,0;116,88,16,0,0;112,88,15,0,0;105,89,13,0,0;103,91,20,0,0;113,85,24,138,0;126,79,24,285,0;153,70,22,422,0;170,65,24,526,0;180,62,21,586,0;199,58,20,595,0;209,50,19,554,0;203,56,23,464,0;192,52,23,337,0;192,52,25,190,0;183,55,23,62,0;174,59,23,5,0;171,64,19,0,0;159,70,25,0,0;148,76,20,0,0;148,76,28,0,0;141,80,27,0,0;135,83,26,0,0;130,83,23,0,0;124,85,13,0,0;117,88,21,0,0;114,88,18,0,0;109,91,23,0,0;110,91,22,0,0;117,88,28,135,0;126,84,22,282,2;148,72,23,420,0;168,64,36,524,0;181,58,31,584,0;181,53,29,593,0;191,48,33,550,0;184,52,27,459,0;180,50,27,331,0;181,51,32,184,0;168,55,25,59,0;153,58,24,4,0;140,65,18,0,0;137,69,14,0,0;130,72,18,0,0;129,73,28,0,0;132,77,30,0,0;126,80,31,0,0;120,82,15,0,0;115,85,19,0,0;111,88,20,0,0;108,89,19,0,0;103,90,16,0,0;101,93,12,0,0;110,90,19,132,0;124,84,14,278,0;152,72,15,414,0;168,63,14,518,0;190,53,11,577,0;197,47,18,586,0;199,51,16,543,0;193,49,12,453,0;193,49,13,326,0;183,54,17,179,0;175,55,25,56,0;164,63,25,4,0;154,67,24,0,0;150,70,13,0,0;147,73,6,0,0;145,72,20,0,0;133,80,9,0,0;124,83,12,0,0;118,86,10,0,0;112,89,15,0,0;107,89,15,0,0;104,90,11,0,0;98,92,14,0,0;91,91,20,0,0;98,89,14,130,0;116,76,20,277,2;151,57,22,415,0;174,46,21,521,0;188,44,23,580,0;189,38,28,588,0;191,42,19,545,0;187,42,33,454,0;180,44,22,325,0;169,46,24,177,0;160,49,23,54,0;148,54,21,3,0;143,58,24,0,0;137,59,23,0,0;137,59,17,0,0;134,61,24,0,0;131,63,21,0,0;131,64,20,0,0;129,63,28,0,0;123,67,17,0,0;120,71,14,0,0;122,71,13,0,0;119,72,29,0,0;115,74,34,0,0;119,74,21,126,0;125,70,27,272,0;136,66,33,410,0;145,64,34,515,0;153,61,29,575,0;157,56,35,584,0;161,63,23,541,0;162,73,20,450,0;159,74,29,321,2;152,86,35,173,8;148,91,23,51,12;148,93,33,2,6;150,94,39,0,2;153,94,38,0,2;161,95,35,0,0;167,96,35,0,0;175,95,43,0,0;178,93,46,0,0;181,91,53,0,0;183,90,62,0,0;182,90,70,0,0;184,87,77,0,0;186,87,66,0,0;180,91,62,0,2;133,91,67,0,35;129,90,45,129,16;130,88,45,171,6;148,70,45,206,0;152,53,58,313,0;165,50,46,293,0;166,49,75,227,0;167,44,57,229,0;162,43,66,168,0;118,78,28,91,12;119,67,77,34,2;109,76,40,1,0;116,75,60,0,0;118,74,46,0,0;119,73,42,0,0;116,75,53,0,0;117,75,45,0,0;113,76,47,0,0;112,77,40,0,0;111,77,51,0,0;109,78,46,0,0;106,80,44,0,0;107,80,40,0,0;105,85,30,0,6;112,83,37,53,0;116,81,37,165,0;136,71,42,259,0;152,66,40,278,0;159,59,56,243,0;162,56,38,242,0;170,50,37,233,0;161,59,49,229,0;162,57,57,211,0;153,64,43,134,0;148,64,29,42,0;141,65,27,1,0;134,68,14,0,0;129,71,22,0,0;128,71,22,0,0;129,69,28,0,0;126,71,29,0,0;119,76,29,0,0;117,78,26,0,0;115,80,25,0,0;121,79,28,0,0;117,81,30,0,0;111,83,18,0,0;106,85,19,0,0;108,85,25,47,0;123,78,20,64,0;133,77,20,143,0;139,74,28,157,0;145,74,23,174,0;150,74,27,235,0;155,70,23,213,0;157,67,16,168,0;161,66,11,111,0;161,68,11,49,0;156,68,16,13,0;153,65,20,1,0;146,70,16,0,0;144,71,14,0,0;141,70,23,0,0;130,76,15,0,0;119,83,5,0,0;112,87,13,0,0;106,90,18,0,0;103,91,7,0,0;101,93,11,0,0;98,93,11,0,0;98,93,15,0,0;102,94,13,0,0;107,95,7,22,0;116,92,12,186,0;135,83,14,260,0;162,65,17,339,0;183,61,17,381,0;188,57,20,331,0;190,55,17,294,0;186,57,19,254,0;185,59,15,197,0;188,59,11,115,0;171,69,15,25,0;159,75,16,1,0;157,79,21,0,0;148,83,29,0,0;139,88,11,0,0;134,90,15,0,0;130,91,8,0,0;127,93,7,0,0;125,93,7,0,0;123,94,9,0,0;121,95,6,0,0;118,95,9,0,0;117,95,14,0,0;116,95,19,0,0;123,95,23,11,0;119,93,22,105,0;127,92,23,173,0;132,90,21,291,0;137,88,15,301,0;147,84,14,204,0;154,72,18,138,0;167,67,20,85,0;168,66,24,43,0;162,68,27,23,0;155,69,29,6,0;142,72,25,0,0;132,80,14,0,0;126,82,15,0,0;128,83,24,0,0;137,80,21,0,0;143,76,22,0,0;144,75,27,0,0;144,75,21,0,0;143,77,16,0,0;143,77,20,0,0;143,79,22,0,0;141,83,21,0,0;139,84,23,0,0;139,84,18,3,0;146,80,18,11,0;156,73,14,16,0;169,67,19,25,0;184,57,27,31,0;187,53,18,47,0;184,55,17,67,0;189,52,15,63,0;184,53,28,51,0;178,58,34,35,0;175,61,27,12,0;168,64,24,0,0;169,65,25,0,0;164,66,14,0,0;160,67,12,0,0;163,72,28,0,0;149,75,30,0,0;137,78,17,0,0;130,79,19,0,0;122,82,15,0,0;120,85,26,0,0;119,85,26,0,0;114,86,11,0,0;114,87,28,0,0;119,85,26,11,0;128,82,22,86,0;137,78,27,159,0;146,75,28,221,0;145,73,34,279,0;147,75,31,348,0;142,76,27,347,0;147,74,21,320,0;143,77,29,263,0;138,79,22,129,0;138,77,29,30,0;137,78,30,0,0;135,78,37,0,0;133,78,34,0,0;131,80,26,0,0;128,82,22,0,0;126,83,19,0,0;124,83,23,0,0;123,84,26,0,0;122,84,20,0,0;123,84,22,0,0;122,84,11,0,0;124,83,22,0,0;116,84,27,0,0;116,86,29,39,0;122,83,23,85,0;144,73,31,118,0;152,73,28,156,0;165,67,27,192,0;179,65,30,226,0;185,62,30,249,0;181,65,32,209,0;180,66,36,145,0;179,67,21,72,0;163,73,49,12,0;151,78,37,0,0;146,79,20,0,0;139,82,27,0,0;136,84,26,0,0;129,85,28,0,0;124,86,19,0,0;120,87,10,0,0;116,89,24,0,0;111,90,19,0,0;105,91,20,0,0;102,92,18,0,0;99,93,14,0,0;98,92,20,0,0;103,92,23,28,0;111,89,20,139,0;137,79,24,202,0;159,69,25,176,0;178,63,38,144,0;188,59,40,144,0;189,60,35,130,0;181,59,32,126,0;176,61,38,90,0;171,64,35,30,0;159,68,29,5,0;150,72,31,0,0;143,74,28,0,0;137,75,32,0,0;131,77,30,0,0;125,78,28,0,0;119,81,27,0,0;115,82,30,0,0;112,83,27,0,0;109,83,26,0,0;108,83,26,0,0;106,85,28,0,0;107,86,27,0,0;111,85,28,0,0;117,85,39,22,0;128,83,35,124,0;138,78,42,182,0;139,80,37,266,0;143,79,41,338,0;150,78,30,360,0;154,77,32,356,0;159,74,33,291,0;164,74,34,184,0;166,75,33,87,0;162,75,38,20,0;157,77,27,0,0;147,82,33,0,0;142,83,23,0,0;139,85,30,0,0;135,87,27,0,0;131,90,23,0,0;133,90,32,0,0;134,90,23,0,0;136,88,17,0,0;137,88,23,0,0;135,87,30,0,0;133,86,32,0,0;132,86,36,0,0;130,86,32,14,0;134,83,33,166,0;148,73,32,287,0;169,62,41,374,0;173,60,36,427,0;189,59,33,471,0;184,55,46,466,0;175,57,35,389,0;170,60,47,259,0;159,67,40,118,0;147,70,39,25,0;140,72,46,0,0;136,76,41,0,0;134,78,36,0,0;131,77,41,0,0;133,75,45,0,0;129,76,25,0,0;121,81,26,0,0;116,84,26,0,0;115,87,25,0,0;119,86,31,0,0;120,87,26,0,0;122,87,25,0,0;125,88,27,0,0;131,87,32,31,0;134,85,25,225,0;142,81,32,360,0;155,72,38,462,0;155,68,38,518,0;153,72,33,524,0;152,75,27,478,0;150,73,31,385,0;150,71,32,255,0;148,72,36,114,0;145,75,35,23,0;143,75,34,0,0;142,74,36,0,0;140,74,27,0,0;138,74,29,0,0;137,75,24,0,0;135,77,19,0,0;133,78,24,0,0;122,80,33,0,0;114,84,29,0,0;114,85,27,0,0;108,85,25,0,0;109,85,31,0,0;114,82,34,0,0;117,80,35,0,0;123,77,39,169,0;131,74,27,289,0;139,72,31,418,0;150,63,25,503,0;145,66,30,514,0;144,68,35,468,0;147,65,30,374,0;144,67,28,246,0;139,66,33,108,0;135,67,19,21,0;133,71,21,0,0;135,72,29,0,0;137,72,28,0,0;136,70,29,0,0;136,71,35,0,0;128,75,24,0,0;124,77,27,0,0;119,80,23,0,0;114,84,32,0,0;109,86,30,0,0;105,88,25,0,0;101,89,16,0,0;99,90,16,0,0;101,92,17,19,0;110,90,28,100,0;130,81,34,179,0;158,68,25,277,0;170,63,34,387,0;175,59,26,452,0;164,62,35,433,0;163,61,36,353,0;159,59,33,231,0;159,61,30,99,0;141,65,20,18,0;142,66,27,0,0;141,66,25,0,0;131,66,32,0,0;121,70,31,0,0;119,71,33,0,0;114,73,29,0,0;108,73,28,0,0;104,76,26,0,0;98,78,24,0,0;97,77,29,0,0;93,77,32,0,0;88,79,22,0,0;86,78,23,0,0;87,77,28,25,0;95,73,28,125,0;123,61,30,165,0;153,52,31,155,0;164,50,43,101,0;168,50,33,51,0;172,49,35,41,0;163,50,26,38,0;159,52,31,25,0;153,54,28,12,0;142,58,22,3,0;132,62,22,0,0;128,65,22,0,0;121,68,32,0,0;120,69,31,0,0;111,72,11,0,0;107,74,28,0,0;102,76,28,0,0;96,79,18,0,0;94,82,24,0,0;94,84,20,0,0;93,86,21,0,0;90,87,34,0,0;90,88,26,0,0;92,88,38,0,0;99,87,36,165,0;111,83,40,302,0;121,80,31,408,0;137,78,44,450,0;144,74,30,447,0;156,72,34,396,0;156,70,47,322,0;150,73,41,206,0;148,71,40,77,0;141,83,25,12,6;134,87,29,0,4;134,88,26,0,0;135,88,29,0,0;144,83,36,0,0;154,79,38,0,0;153,90,37,0,12;152,93,33,0,18;152,94,36,0,6;150,93,28,0,2;148,93,31,0,0;141,94,22,0,0;135,94,29,0,0;131,93,34,0,0;135,93,38,0,0;140,92,38,190,0;147,90,51,324,0;161,81,58,404,0;164,80,59,440,0;178,71,56,442,0;177,64,57,374,0;165,78,37,259,4;161,84,42,139,4;159,81,44,48,0;155,81,39,7,0;155,78,51,0,0;149,79,61,0,0;149,79,58,0,0;145,80,55,0,0;142,83,52,0,0;138,84,47,0,0;138,80,53,0,0;138,77,47,0,0;132,82,36,0,0;125,84,39,0,0;122,85,42,0,0;120,86,46,0,0;116,88,36,0,0;114,90,31,0,0;124,89,24,180,0;138,85,31,311,2;154,77,31,419,0;151,87,26,474,0;156,85,27,479,2;165,75,39,436,0;171,75,40,346,0;169,78,27,219,0;165,77,24,87,0;160,78,42,13,0;152,82,34,0,0;145,83,28,0,0;143,85,35,0,0;136,87,30,0,0;132,89,25,0,0;133,90,26,0,0;130,90,17,0,0;133,89,15,0,0;133,89,12,0,0;132,88,18,0,0;131,88,12,0,0;130,89,12,0,0;127,90,13,0,0;128,91,16,0,0;131,89,16,193,0;140,83,12,323,0;153,77,11,422,0;155,71,15,477,0;167,70,19,481,0;170,68,8,434,0;170,69,29,340,0;163,75,32,213,0;159,79,36,84,0;153,84,24,12,0;149,87,28,0,0;150,90,41,0,8;151,93,40,0,4;160,94,54,0,2;163,93,49,0,6;166,93,63,0,31;168,91,66,0,8;156,78,60,0,0;156,71,64,0,0;146,69,67,0,0;140,69,54,0,0;130,70,60,0,0;124,67,61,0,0;122,65,77,0,0;126,66,72,182,0;121,68,86,309,0;109,81,58,408,4;109,84,66,463,8;113,84,76,468,6;126,74,81,423,0;137,64,66,332,0;138,60,69,208,0;120,69,52,80,0;111,78,20,11,0;116,67,60,0,0;113,69,63,0,0;108,70,70,0,2;96,76,51,0,2;95,77,50,0,2;84,78,53,0,0;78,81,31,0,0;77,79,39,0,0;73,79,48,0,0;73,79,47,0,0;71,81,41,0,0;69,82,32,0,0;66,83,33,0,0;64,85,31,8,0;70,84,39,176,0;92,76,36,302,0;114,68,39,400,0;126,61,60,453,0;135,54,59,455,0;131,56,56,399,0;131,53,52,306,0;133,56,52,194,0;128,58,40,74,0;122,62,39,9,0;118,70,36,0,0;113,73,52,0,0;105,78,36,0,0;99,80,37,0,0;96,83,43,0,0;97,86,51,0,0;96,86,48,0,0;94,87,51,0,0;96,87,44,0,0;96,87,35,0,0;97,85,37,0,0;99,81,37,0,0;102,79,47,0,0;100,80,47,6,0;107,78,41,112,0;116,75,54,175,0;130,69,45,207,0;132,67,43,210,0;138,66,44,234,0;137,66,29,282,0;139,61,44,257,0;141,60,39,154,0;130,64,43,50,0;113,76,37,5,2;111,80,44,0,2;112,79,33,0,0;110,77,35,0,0;101,83,34,0,4;96,79,36,0,0;93,76,31,0,0;88,77,28,0,0;79,78,41,0,0;76,80,48,0,0;77,78,33,0,0;80,81,38,0,0;77,86,44,0,4;76,87,42,0,2;74,88,36,0,4;80,88,27,165,0;88,86,16,280,4;97,74,27,357,0;114,62,38,383,0;114,57,33,339,0;119,53,31,252,0;117,50,38,171,0;115,51,37,100,0;109,62,35,40,0;105,67,39,7,0;103,70,37,0,0;103,67,34,0,0;102,66,44,0,0;101,70,42,0,0;100,74,38,0,0;94,86,40,0,0;93,86,49,0,2;95,86,42,0,0;101,86,49,0,0;110,84,72,0,2;115,84,61,0,0;116,88,48,0,2;113,88,44,0,2;119,86,44,0,0;124,81,44,89,0;127,81,48,132,0;146,74,44,169,0;145,74,48,204,0;149,69,38,244,0;142,66,52,263,10;152,49,67,230,0;144,54,49,147,0;142,56,47,51,0;133,59,26,4,0;127,63,32,0,0;120,70,23,0,0;112,75,28,0,0;113,76,40,0,0;110,79,36,0,0;106,82,32,0,0;114,83,45,0,0;118,85,40,0,0;118,87,43,0,0;120,86,41,0,0;118,89,29,0,0;116,88,25,0,0;117,85,34,0,0;122,77,43,0,0;127,77,42,38,0;135,74,47,85,0;138,75,45,229,0;143,72,46,324,0;148,71,42,280,0;148,68,54,251,0;148,69,47,199,0;149,67,31,107,0;148,66,36,35,0;145,68,26,3,0;140,71,29,0,0;136,79,31,0,0;130,83,32,0,0;132,83,40,0,0;132,83,30,0,0;130,82,17,0,0;122,84,27,0,0;120,85,24,0,0;119,85,20,0,0;119,85,24,0,0;118,85,17,0,0;115,86,10,0,0;110,87,18,0,0;105,91,27,6,0;111,90,22,51,0;119,85,25,94,0;129,79,29,175,0;138,75,33,238,0;145,71,32,211,0;149,70,37,123,0;149,69,39,63,0;150,68,44,37,0;139,82,26,11,2;133,90,27,2,22;131,93,33,0,43;129,92,25,0,52;120,92,19,0,4;117,92,27,0,0;114,90,26,0,0;114,90,33,0,0;117,90,31,0,0;115,88,26,0,0;110,89,20,0,0;106,89,17,0,0;97,90,26,0,0;90,92,28,0,0;82,91,20,0,0;75,93,18,3,0;77,93,17,131,0;90,89,22,245,0;119,79,23,335,0;134,61,34,391,0;144,61,44,390,0;137,67,33,302,0;118,73,34,186,0;122,74,26,94,0;123,76,20,31,0;107,82,15,2,0;104,84,15,0,0;101,85,15,0,0;99,85,22,0,0;100,83,27,0,0;94,85,27,0,0;88,88,30,0,0;85,87,17,0,0;82,90,24,0,0;83,89,31,0,0;85,89,20,0,0;85,90,28,0,0;83,90,19,0,0;84,91,26,0,0;86,91,31,0,0;94,89,33,89,2;106,84,36,166,0;119,80,36,234,0;137,76,31,295,0;164,70,40,322,0;175,72,26,304,0;164,73,33,248,0;167,70,42,142,0;162,70,47,43,0;150,75,31,3,0;141,79,30,0,0;132,83,27,0,0;129,84,30,0,0;128,84,34,0,0;129,83,36,0,0;130,82,36,0,0;132,82,34,0,0;132,82,34,0,0;135,82,35,0,0;139,82,43,0,0;143,83,39,0,0;145,86,38,0,0;145,89,42,0,2;148,89,30,0,0;152,87,32,48,0;154,89,31,48,20;136,86,32,42,10;132,89,23,81,8;130,87,28,130,2;130,85,25,194,0;138,83,27,194,0;139,80,41,119,0;138,80,28,44,0;132,84,29,3,0;125,87,25,0,0;119,88,29,0,0;119,88,38,0,0;121,87,33,0,0;119,87,31,0,0;122,89,34,0,0;123,89,40,0,0;118,90,35,0,0;112,90,32,0,0;109,90,20,0,0;104,89,17,0,0;104,91,23,0,0;103,93,29,0,0;104,94,25,0,0;109,91,29,82,0;117,87,36,130,0;125,81,48,173,2;133,76,56,232,6;141,72,66,276,2;139,64,67,274,1;123,67,55,226,1;127,67,46,133,0;123,65,31,39,0;117,66,33,3,0;109,70,35,0,0;104,75,24,0,0;98,77,24,0,0;89,83,24,0,0;97,80,32,0,0;95,80,28,0,0;85,86,22,0,0;80,89,27,0,0;75,91,27,0,0;79,92,25,0,0;74,93,20,0,0;76,94,24,0,0;84,95,25,0,0;92,95,21,0,0;98,94,20,52,0;108,93,20,91,0;119,88,36,131,0;142,80,48,155,0;139,82,34,178,0;145,81,39,163,0;150,80,25,128,0;152,77,34,87,0;148,78,41,26,0;141,82,34,2,0;134,86,45,0,0;128,87,35,0,0;124,89,28,0,0;119,91,35,0,0;122,91,34,0,0;125,89,34,0,0;124,87,33,0,0;118,87,25,0,0;108,89,19,0,0;105,91,30,0,0;99,92,34,0,0;92,92,33,0,2;87,93,24,0,0;87,94,32,0,0;89,94,46,112,0;97,88,34,209,0;112,81,40,296,0;137,72,39,358,0;162,61,40,366,0;163,60,32,328,0;169,56,35,250,0;170,55,32,137,0;158,60,24,39,0;150,68,31,2,0;142,72,23,0,0;133,76,25,0,0;133,72,25,0,0;138,67,40,0,0;132,71,33,0,0;134,71,23,0,0;130,71,36,0,0;125,74,26,0,0;125,74,28,0,0;119,77,35,0,0;117,77,30,0,0;117,75,33,0,0;115,75,29,0,0;109,76,30,0,0;117,73,32,120,0;129,67,39,217,0;156,59,26,293,0;164,56,21,338,0;169,57,30,343,0;171,58,27,311,0;178,55,32,225,0;171,57,28,121,0;165,60,47,38,0;165,60,28,2,0;156,62,31,0,0;142,69,24,0,0;143,69,31,0,0;140,72,29,0,0;141,72,38,0,0;137,74,32,0,0;136,75,37,0,0;131,77,23,0,0;129,79,22,0,0;128,78,32,0,0;126,79,26,0,0;127,80,29,0,0;129,80,25,0,0;131,80,21,0,0;134,80,26,16,0;141,78,14,37,0;147,80,24,63,0;147,87,26,97,0;146,90,27,113,8;148,91,14,123,4;147,92,21,107,0;146,91,20,46,0;145,91,15,9,0;144,92,23,1,0;139,91,15,0,0;141,91,20,0,0;138,91,18,0,0;133,92,16,0,0;127,94,17,0,0;128,94,19,0,0;122,94,16,0,0;115,94,15,0,0;109,94,17,0,0;102,95,15,0,0;96,95,21,0,0;96,96,20,0,0;100,95,22,0,0;99,95,25,0,0;102,95,34,41,0;108,95,29,76,0;120,95,28,101,0;126,91,33,127,0;134,87,35,149,0;135,83,40,137,0;138,82,35,93,0;138,80,29,46,0;138,81,25,13,0;134,84,17,1,0;133,86,26,0,0;128,88,13,0,0;124,90,13,0,0;119,90,23,0,0;116,90,20,0,0;111,92,26,0,0;106,93,19,0,0;104,94,18,0,0;106,95,24,0,0;105,94,13,0,0;102,94,19,0,0;107,95,15,0,0;105,94,10,0,0;108,94,13,0,0;110,94,8,31,2;115,94,10,58,0;119,95,9,81,4;124,94,11,84,2;132,93,23,80,0;134,89,28,83,0;139,82,28,88,0;141,77,21,68,0;139,76,22,23,0;131,82,20,1,0;122,86,17,0,0;116,88,18,0,0;113,88,23,0,0;113,87,21,0,0;107,90,16,0,0;106,90,18,0,0;103,92,18,0,0;100,93,21,0,0;95,94,18,0,0;93,94,17,0,0;93,95,14,0,0;90,95,13,0,0;88,96,16,0,0;86,96,17,0,0;89,96,8,27,0;90,96,10,69,0;92,96,15,120,0;94,95,20,154,0;97,94,18,167,0;110,91,23,154,0;106,85,29,114,0;106,85,27,63,0;104,86,29,20,0;100,88,37,0,0;100,89,27,0,0;100,88,24,0,0;101,87,21,0,0;100,85,29,0,0;98,84,30,0,0;96,84,39,0,0;97,86,20,0,0;93,88,31,0,0;92,89,42,0,0;84,90,39,0,0;78,91,28,0,0;79,91,32,0,0;76,91,36,0,0;72,92,39,0,0;76,91,44,89,0;84,89,32,174,0;90,86,30,222,0;99,84,32,233,0;114,79,45,234,0;119,81,48,206,0;123,78,43,141,0;115,84,48,71,2;113,86,36,19,2;114,87,41,0,0;116,87,28,0,0;116,89,39,0,0;113,90,22,0,0;109,92,30,0,0;108,93,30,0,0;104,93,22,0,0;97,93,18,0,0;92,95,19,0,0;88,95,16,0,0;89,96,22,0,0;97,96,23,0,0;102,96,33,0,0;104,96,38,0,0;107,96,25,0,0;110,94,29,3,0;113,93,29,86,0;118,91,30,126,0;121,90,40,153,0;128,89,37,156,0;135,88,27,153,0;146,82,42,145,0;146,80,43,89,0;143,81,32,25,0;135,79,34,0,0;125,82,23,0,0;118,83,25,0,0;114,82,29,0,0;115,79,29,0,0;106,81,23,0,0;106,81,30,0,0;102,83,28,0,0;98,85,35,0,0;92,86,27,0,0;87,88,27,0,0;83,88,21,0,0;83,88,32,0,0;80,89,26,0,0;82,87,36,0,0;84,85,33,25,0;97,79,32,171,0;117,73,28,256,0;138,65,28,313,0;144,63,36,316,0;150,67,29,279,0;153,67,40,199,0;153,67,40,102,0;143,72,36,27,0;135,77,24,0,0;133,79,28,0,0;133,79,37,0,0;131,81,33,0,0;127,82,30,0,0;123,83,29,0,0;125,81,38,0,0;126,80,38,0,0;129,78,35,0,0;128,78,28,0,0;121,81,32,0,0;114,83,29,0,0;113,81,27,0,0;111,82,28,0,0;112,82,32,0,0;107,84,13,19,0;128,77,28,186,0;156,67,28,256,0;154,68,22,293,0;157,70,17,281,0;166,70,18,188,0;169,71,19,84,0;169,70,21,47,0;162,72,12,22,0;159,75,18,0,0;158,75,25,0,0;157,73,29,0,0;157,71,26,0,0;157,71,24,0,0;151,73,25,0,0;152,72,28,0,0;147,75,24,0,0;145,74,30,0,0;148,69,27,0,0;148,69,27,0,0;156,63,32,0,0;156,62,33,0,0;151,73,30,0,2;144,77,32,0,2;148,74,28,0,0;151,73,24,64,0;159,70,33,87,0;168,71,22,113,0;175,67,25,119,0;187,66,30,105,0;195,60,25,104,0;188,62,28,76,0;181,64,26,20,0;177,66,16,0,0;175,70,38,0,0;167,72,33,0,0;161,77,28,0,0;158,79,39,0,0;153,82,28,0,0;148,84,27,0,0;146,84,35,0,0;140,87,30,0,0;132,89,20,0,0;130,91,20,0,0;130,91,19,0,0;125,90,9,0,0;124,93,18,0,0;119,94,15,0,0;123,95,14,22,0;130,93,19,81,0;134,88,23,117,0;141,83,14,135,0;143,83,21,115,0;142,83,19,64,0;136,88,30,33,4;132,91,27,22,8;128,92,18,5,24;126,93,16,0,4;122,94,24,0,0;118,94,7,0,0;118,94,10,0,0;119,95,15,0,0;117,95,21,0,0;117,95,14,0,0;115,95,14,0,0;110,96,6,0,0;112,96,12,0,0;110,96,16,0,0;106,96,15,0,0;101,96,16,0,0;102,97,12,0,2;103,97,18,0,0;105,97,21,0,0;101,97,19,104,0;107,97,9,141,0;114,96,18,158,0;113,93,22,151,0;116,91,19,128,0;119,89,26,92,0;120,89,23,39,0;119,91,46,8,0;113,90,33,0,0;106,88,51,0,0;104,85,46,0,0;101,84,45,0,0;97,83,59,0,0;94,82,54,0,0;89,81,48,0,0;81,81,48,0,0;77,80,58,0,0;72,74,46,0,0;66,70,47,0,0;61,73,34,0,0;67,71,35,0,0;67,72,34,0,0;67,76,30,0,0;72,79,36,17,0;75,81,40,88,0;80,83,48,178,2;89,76,57,258,0;100,70,48,268,0;96,64,53,231,0;82,75,56,165,2;80,70,54,88,0;76,67,46,22,0;71,70,39,0,0;69,71,34,0,0;65,71,36,0,0;61,72,30,0,0;56,74,23,0,0;55,75,26,0,0;47,77,27,0,0;44,81,17,0,0;37,85,8,0,0;33,88,19,0,0;30,88,14,0,0;24,90,12,0,0;23,90,16,0,0;20,91,14,0,0;15,91,10,0,0;17,91,20,33,0;28,89,16,172,0;54,77,31,242,2;67,69,30,294,0;87,62,22,279,0;87,65,23,218,0;84,65,31,149,0;88,63,39,65,0;78,63,37,14,0;75,66,17,0,0;69,70,35,0,0;65,74,33,0,0;66,73,37,0,0;66,72,37,0,0;66,73,44,0,0;64,74,56,0,0;62,74,55,0,0;60,75,43,0,0;56,80,34,0,0;50,83,56,0,0;49,85,35,0,0;51,86,35,0,0;54,89,49,0,2;57,90,42,0,0;62,89,50,8,0;64,90,75,56,2;69,88,47,83,2;75,85,35,123,0;65,87,38,193,18;70,79,42,222,0;68,77,37,180,0;63,80,52,91,0;58,81,46,20,0;50,86,63,0,20;45,86,78,0,6;44,87,42,0,2;50,87,50,0,2;56,82,49,0,0;55,80,49,0,0;50,79,59,0,0;47,79,55,0,0;43,79,29,0,0;39,80,35,0,0;36,82,32,0,0;34,84,28,0,0;32,84,26,0,0;30,85,28,0,0;26,85,26,0,0;27,82,25,6,0;33,80,30,119,0;42,77,40,197,0;46,73,37,279,0;50,70,31,308,0;52,65,44,261,0;51,64,33,167,0;54,50,52,76,0;48,51,40,18,0;45,54,40,0,0;39,58,19,0,0;31,63,23,0,0;24,67,22,0,0;25,69,20,0,0;19,72,27,0,0;12,76,20,0,0;8,79,21,0,0;8,82,22,0,0;7,84,27,0,0;12,85,16,0,0;18,84,19,0,0;18,84,21,0,0;20,84,23,0,0;23,85,18,0,0;26,88,17,0,4;32,89,32,59,2;30,88,43,109,0;31,85,45,193,0;33,82,43,237,0;32,78,52,191,0;34,77,39,137,0;37,77,39,74,0;37,78,41,14,0;30,81,30,0,0;26,82,32,0,0;23,80,40,0,0;22,81,36,0,0;26,80,30,0,0;17,83,17,0,0;11,85,14,0,0;9,88,15,0,0;5,89,17,0,0;-2,91,0,0,0;-3,93,18,0,0;-6,92,17,0,0;-9,92,18,0,0;-12,93,19,0,0;-16,93,20,0,0;-10,93,21,0,0;-4,93,25,140,0;1,94,25,213,0;2,93,34,252,0;2,93,29,276,0;5,91,37,258,0;4,90,41,176,0;4,90,39,78,0;2,89,52,16,0;0,88,51,0,0;-2,86,53,0,0;-2,86,57,0,0;-1,86,54,0,0;-1,86,39,0,0;-1,86,46,0,0;0,85,47,0,0;-1,91,48,0,0;2,93,51,0,0;5,93,43,0,0;8,94,34,0,0;8,94,56,0,0;9,95,35,0,0;10,95,35,0,0;11,95,40,0,0;14,96,34,0,0;18,96,34,37,0;26,96,55,53,0;34,96,41,45,0;45,97,33,29,0;54,96,51,21,0;62,96,43,15,0;65,96,42,7,0;67,96,39,2,0;70,96,39,0,0;68,96,31,0,0;69,96,19,0,0;67,96,18,0,0;67,96,22,0,0;67,97,20,0,0;66,96,25,0,0;69,96,25,0,0;71,95,27,0,0;69,95,22,0,0;68,96,24,0,0;68,95,23,0,0;68,95,35,0,0;65,94,35,0,0;66,95,31,0,0;70,93,33,0,2;74,92,20,136,0;84,86,46,215,0;90,81,54,232,0;94,76,34,242,0;104,70,49,217,0;105,68,44,128,0;102,68,49,50,0;96,71,50,12,0;75,84,40,0,10;71,86,29,0,0;73,86,38,0,2;73,88,29,0,2;74,86,38,0,0;72,88,37,0,2;71,88,39,0,0;70,89,32,0,0;69,88,34,0,0;64,87,32,0,0;66,90,34,0,2;64,88,43,0,2;66,91,42,0,0;66,87,41,0,0;66,86,34,0,0;67,83,37,3,0;70,82,42,59,0;67,85,71,104,4;71,81,63,141,2;75,77,66,127,0;78,74,71,90,0;80,72,59,74,0;80,70,56,44,0;79,69,63,11,0;77,68,55,0,0;69,72,47,0,0;67,74,46,0,0;64,76,43,0,0;60,79,44,0,0;58,79,44,0,0;60,81,44,0,0;60,82,39,0,0;55,84,33,0,0;54,84,34,0,0;54,84,42,0,0;52,85,37,0,0;53,85,30,0,0;54,84,25,0,0;51,86,24,0,0;55,85,30,11,0;60,83,43,127,0;65,81,37,201,0;74,77,36,240,0;80,75,37,221,0;82,74,38,175,0;82,73,39,112,0;81,74,33,50,0;76,74,27,12,0;74,73,35,0,0;69,73,17,0,0;64,72,25,0,0;51,78,17,0,0;43,80,16,0,0;37,85,17,0,0;31,88,21,0,0;31,87,25,0,0;32,86,18,0,0;26,87,24,0,0;28,87,24,0,0;33,85,28,0,0;38,84,33,0,0;43,84,22,0,0;46,83,24,0,0;46,86,33,0,0;50,91,39,19,2;57,92,38,23,0;60,92,37,24,0;63,93,31,22,2;65,93,40,19,0;67,92,27,22,0;69,91,43,17,0;68,92,36,4,0;70,92,44,0,0;71,91,25,0,0;74,90,31,0,0;75,88,42,0,0;75,87,23,0,0;76,87,29,0,0;77,88,37,0,0;78,89,40,0,0;80,90,30,0,0;80,90,32,0,0;79,93,24,0,2;80,94,25,0,12;81,94,38,0,6;80,94,28,0,0;81,95,37,0,0;80,95,27,0,0;82,95,36,21,0;86,95,28,33,0;90,95,36,50,4;92,95,35,48,2;97,95,25,32,4;99,95,34,17,4;101,95,34,6,0;104,95,35,1,2;104,95,32,0,0;106,95,17,0,0;102,95,18,0,0;96,95,27,0,0;89,95,16,0,0;84,96,29,0,0;85,96,27,0,0;85,96,30,0,0;86,96,18,0,0;83,96,32,0,0;85,96,29,0,0;89,97,32,0,2;88,96,31,0,0;95,96,36,0,0;97,96,41,0,0;98,96,39,0,0;100,96,36,18,0;102,95,43,34,2;104,94,43,49,0;109,91,36,51,0;112,88,47,42,0;113,86,55,24,0;111,92,39,9,4;112,94,45,3,10;111,93,47,0,2;110,93,55,0,12;96,87,45,0,12;91,88,20,0,0;92,89,22,0,0;90,88,23,0,0;86,88,17,0,0;78,90,23,0,0;77,91,23,0,0;74,90,17,0,0;74,89,23,0,0;71,89,19,0,0;69,89,22,0,0;74,87,19,0,0;72,86,24,0,0;74,86,28,0,2;71,87,27,97,0;81,78,37,168,0;80,73,46,213,0;89,63,53,235,0;88,60,38,223,0;82,61,49,154,0;80,59,27,68,0;77,64,20,13,0;65,72,15,0,0;58,75,19,0,0;52,81,13,0,0;46,84,23,0,0;40,85,29,0,0;34,88,23,0,0;31,88,21,0,0;27,90,26,0,0;26,88,30,0,0;20,90,21,0,0;18,91,29,0,0;17,91,29,0,0;20,90,37,0,0;25,90,38,0,0;28,89,31,0,0;32,88,38,0,0;41,85,47,76,0;52,82,35,115,0;65,77,51,139,0;71,74,51,143,0;77,73,41,112,0;79,74,52,71,0;80,73,42,32,0;77,73,54,6,0;76,72,41,0,0;72,74,48,0,0;70,73,46,0,0;71,73,47,0,0;71,72,43,0,0;72,71,48,0,0;76,66,54,0,0;77,64,47,0,0;77,61,46,0,0;76,67,56,0,0;73,68,40,0,0;74,65,38,0,2;77,62,48,0,0;79,62,33,0,0;78,64,34,0,0;82,65,34,0,0;86,67,35,92,0;89,68,39,140,0;95,70,33,175,0;100,70,39,162,0;100,74,39,132,0;99,77,29,111,0;97,78,24,58,0;95,79,38,13,0;90,84,26,0,0;86,87,28,0,0;83,87,35,0,0;82,88,29,0,0;82,89,28,0,0;83,89,28,0,0;84,87,25,0,0;83,86,15,0,0;84,84,15,0,0;85,85,17,0,0;84,85,20,0,0;84,85,16,0,0;83,88,18,0,0;82,90,18,0,0;68,91,16,0,0;65,93,16,0,0;73,93,22,125,0;89,86,24,212,0;89,78,33,271,0;103,73,19,292,0;96,72,26,250,0;95,73,29,166,0;91,73,30,75,0;87,75,36,14,0;84,72,14,0,0;86,74,24,0,0;85,80,32,0,0;78,84,23,0,0;73,87,45,0,0;68,88,40,0,0;63,90,29,0,0;61,91,29,0,0;56,92,30,0,0;55,92,31,0,0;60,91,44,0,0;64,90,44,0,0;65,89,45,0,0;65,89,51,0,0;66,88,44,0,0;66,87,48,0,0;67,88,52,16,2;69,91,51,26,4;73,93,41,35,2;82,94,27,42,2;94,93,23,56,0;95,86,26,61,0;90,81,26,31,0;84,81,33,6,0;77,84,21,0,0;66,88,16,0,0;65,90,21,0,0;61,90,24,0,0;54,89,18,0,0;50,91,18,0,0;47,92,14,0,0;41,93,11,0,0;37,94,23,0,0;34,94,17,0,0;28,94,24,0,0;24,94,11,0,0;21,95,17,0,0;18,95,12,0,0;17,95,28,0,0;16,95,22,11,0;18,95,20,53,0;35,91,29,140,0;33,92,25,201,0;35,92,41,199,0;35,92,43,171,0;40,93,42,111,0;47,91,38,50,0;52,90,39,9,0;57,89,41,0,0;58,87,53,0,0;64,85,49,0,0;68,85,65,0,4;67,84,52,0,2;66,88,53,0,8;64,91,61,0,4;67,93,53,0,2;75,93,43,0,0;80,93,32,0,2;87,93,48,0,0;91,92,45,0,0;93,93,35,0,0;95,94,39,0,4;98,93,46,0,0;98,92,43,0,0;103,89,45,74,0;104,84,47,93,0;114,78,36,92,0;129,73,47,110,0;129,72,50,103,0;130,71,55,89,0;125,70,37,48,0;117,74,44,8,0;113,77,44,0,0;106,82,44,0,0;107,82,53,0,0;109,82,61,0,0;108,83,48,0,0;109,84,47,0,0;107,85,52,0,0;106,86,43,0,0;107,86,31,0,0;108,86,44,0,0;107,89,34,0,2;109,92,39,0,2;110,93,32,0,8;110,94,29,0,8;111,94,35,0,12;112,95,41,0,29;114,95,35,113,14;118,96,24,172,12;132,96,33,203,6;141,92,40,191,0;143,92,33,151,8;144,91,49,106,4;144,91,49,50,6;144,89,49,10,0;144,89,39,0,0;143,89,66,0,0;145,88,42,0,0;145,89,45,0,0;146,89,59,0,0;145,91,52,0,0;143,93,53,0,2;143,91,52,0,0;144,90,41,0,0;144,88,42,0,0;144,87,34,0,0;144,87,40,0,0;143,87,47,0,0;144,87,60,0,0;143,87,41,0,0;144,86,47,0,0;144,85,53,79,0;145,86,41,117,0;148,83,48,121,0;153,79,62,134,0;159,76,45,142,0;158,76,33,89,0;156,75,33,32,0;148,78,34,6,0;140,80,32,0,0;133,81,29,0,0;128,82,24,0,0;124,84,23,0,0;120,86,25,0,0;119,86,23,0,0;116,87,25,0,0;111,89,23,0,0;106,90,26,0,0;103,90,22,0,0;99,91,28,0,0;97,92,22,0,0;95,92,31,0,0;94,92,37,0,0;92,92,28,0,2;93,91,40,6,0;99,89,39,74,0;113,82,37,119,0;133,72,53,137,0;148,66,30,154,0;153,64,36,126,0;154,64,47,70,0;152,64,39,32,0;148,65,41,7,0;146,65,32,0,0;144,67,31,0,0;143,70,30,0,0;143,70,31,0,0;140,75,37,0,2;138,76,34,0,0;135,84,44,0,6;127,88,26,0,2;122,89,26,0,0;121,89,30,0,0;120,90,30,0,0;121,90,20,0,0;124,91,22,0,0;124,90,19,0,0;124,91,18,0,0;125,90,19,0,0;126,90,27,70,0;129,89,37,93,0;134,86,25,94,0;140,82,24,88,0;143,76,32,73,0;142,75,33,44,0;139,77,19,13,0;133,76,16,3,0;127,75,15,0,0;117,80,14,0,0;115,81,21,0,0;109,85,14,0,0;100,89,15,0,0;93,91,22,0,0;88,93,8,0,0;84,94,13,0,0;79,94,17,0,0;71,94,17,0,0;67,96,12,0,2;60,95,16,0,0;57,96,26,0,0;56,97,26,0,0;58,97,20,0,0;63,97,23,0,0;69,97,22,50,0;75,97,19,106,0;84,97,14,176,0;90,97,21,196,0;97,96,27,181,0;97,93,32,132,0;100,91,36,53,0;102,91,36,9,0;99,90,43,0,0;100,90,42,0,0;98,91,25,0,0;97,91,23,0,0;98,93,20,0,0;98,92,21,0,0;99,92,31,0,0;101,92,22,0,0;104,92,25,0,0;104,91,20,0,0;104,92,25,0,0;103,92,22,0,0;103,91,33,0,0;101,90,31,0,0;99,90,34,0,0;98,92,27,0,0;102,91,21,125,0;105,89,21,213,0;109,89,19,264,0;115,86,20,267,0;116,85,19,222,0;117,84,29,144,0;114,85,18,61,0;110,85,20,11,0;109,85,14,0,0;102,88,23,0,0;106,88,19,0,0;103,89,24,0,0;97,91,9,0,0;96,92,17,0,0;94,92,13,0,0;94,92,15,0,0;92,92,12,0,0;91,93,15,0,0;90,93,17,0,0;88,93,19,0,0;89,94,21,0,0;88,94,5,0,0;88,94,17,0,0;87,94,22,0,0;86,94,20,74,0;88,93,14,143,0;90,91,10,212,0;95,89,0,249,0;101,87,17,234,0;103,86,11,166,0;102,86,24,73,0;96,89,20,13,0;93,90,23,0,0;90,91,24,0,0;90,92,10,0,0;91,92,18,0,0;91,93,22,0,0;86,94,30,0,0;79,93,27,0,0;76,94,23,0,0;75,94,19,0,0;74,93,24,0,0;70,93,29,0,0;69,94,21,0,0;68,95,17,0,0;68,95,22,0,0;67,94,26,0,0;67,94,27,0,0;66,93,18,51,0;68,93,37,68,0;71,94,28,60,0;76,91,28,48,0;72,92,33,40,0;69,91,30,25,0;67,92,28,12,0;68,92,36,3,0;66,93,28,0,0;65,93,31,0,0;65,94,33,0,0;65,94,31,0,0;58,95,30,0,0;57,95,34,0,0;50,95,43,0,0;48,96,44,0,0;51,96,43,0,0;52,96,45,0,0;52,96,41,0,0;56,97,34,0,0;57,96,42,0,0;56,96,43,0,0;54,95,52,0,0;54,94,45,0,0;54,92,36,10,0;62,87,28,14,0;72,86,29,20,0;86,83,35,19,0;103,80,39,14,0;106,80,38,14,0;109,80,34,9,0;105,82,36,2,0;104,83,28,0,0;104,83,26,0,0;103,84,23,0,0;104,87,15,0,2;103,88,18,0,0;98,88,19,0,0;107,82,26,0,0;110,79,32,0,0;109,80,21,0,0;107,81,22,0,0;107,80,28,0,0;108,80,27,0,0;105,83,12,0,0;103,86,18,0,2;101,87,23,0,0;102,84,19,0,0;105,81,24,58,0;108,79,27,95,0;119,77,23,113,0;136,68,23,125,0;145,65,19,136,0;144,66,17,113,0;135,69,12,50,0;123,75,12,8,0;119,77,16,0,0;113,81,13,0,0;116,80,9,0,0;113,82,16,0,0;111,83,6,0,0;110,83,13,0,0;101,87,16,0,0;107,84,22,0,0;101,86,5,0,0;109,83,18,0,0;107,84,21,0,0;105,82,22,0,0;103,82,35,0,0;101,82,24,0,0;100,79,28,0,0;100,79,17,0,0;99,80,23,75,0;100,75,22,142,0;104,71,19,183,0;105,70,21,202,0;105,71,33,172,0;105,71,41,107,0;99,73,28,48,0;94,75,40,10,0;93,76,37,0,0;90,77,27,0,0;88,80,30,0,0;90,79,43,0,0;83,81,39,0,0;78,84,33,0,0;77,85,42,0,0;72,87,36,0,0;74,90,34,0,0;79,89,45,0,0;81,89,45,0,0;84,89,40,0,0;89,89,43,0,0;94,88,39,0,0;94,86,41,0,0;92,84,42,0,0;97,83,40,53,0;107,78,48,98,0;124,72,47,130,0;139,66,56,161,0;145,62,61,163,0;150,58,58,102,0;147,62,47,42,0;142,63,53,9,0;137,65,47,0,0;135,64,35,0,0;137,64,37,0,0;137,65,42,0,0;140,66,45,0,0;143,66,52,0,0;139,70,47,0,0;132,77,45,0,2;123,84,39,0,4;124,84,44,0,0;123,86,46,0,0;118,91,38,0,6;116,92,37,0,6;116,93,30,0,10;115,93,16,0,8;107,88,36,0,0;107,87,23,56,0;111,85,24,120,0;113,84,24,189,0;115,83,16,200,0;116,81,16,167,0;116,79,22,111,0;112,77,22,46,0;103,79,12,10,0;102,77,20,0,0;103,80,16,0,0;99,81,12,0,0;95,79,9,0,0;95,86,14,0,0;90,87,5,0,0;90,89,10,0,0;86,89,10,0,0;86,88,10,0,0;90,89,20,0,0;92,88,18,0,0;92,87,15,0,0;92,87,20,0,0;88,91,22,0,8;86,92,28,0,2;85,93,23,0,4;85,93,23,46,2;87,94,11,88,2;93,94,18,116,2;95,93,16,116,0;98,94,28,74,2;97,94,27,30,2;97,94,24,11,0;99,95,27,2,2;101,95,37,0,0;102,94,33,0,2;103,94,29,0,2;103,94,27,0,0;100,94,16,0,0;98,94,24,0,0;96,94,24,0,0;94,95,25,0,0;93,95,25,0,0;90,95,18,0,0;89,96,11,0,0;88,96,17,0,0;91,97,21,0,0;92,96,11,0,0;88,96,18,0,0;93,97,27,0,0;96,97,22,12,0;101,96,25,21,8;106,96,43,27,20;109,96,38,23,10;111,96,38,29,18;111,95,39,36,15;109,95,34,22,14;105,95,40,5,6;103,94,37,0,8;104,95,40,0,12;104,95,36,0,26;104,95,37,0,14;100,94,49,0,4;100,93,41,0,0;99,90,45,0,0;100,86,41,0,0;100,86,29,0,0;95,87,23,0,0;91,88,31,0,0;87,90,20,0,0;82,91,17,0,0;80,93,16,0,0;79,94,11,0,0;83,94,7,0,0;86,95,7,62,0;94,93,21,107,0;96,90,21,129,0;96,89,24,114,0;98,87,14,90,0;99,87,18,67,0;96,85,16,27,0;93,85,23,6,0;91,86,24,0,0;91,84,14,0,0;92,79,29,0,0;94,79,21,0,0;92,76,28,0,0;90,77,16,0,0;89,77,17,0,0;87,77,21,0,0;85,78,19,0,0;80,79,11,0,0;75,82,14,0,0;74,83,13,0,0;67,84,16,0,0;58,86,22,0,0;51,86,28,0,0;41,88,32,0,0;39,89,30,5,0;38,89,41,7,0;38,89,39,10,0;38,87,44,12,0;40,84,33,9,0;44,82,36,8,0;46,80,44,6,0;47,80,40,1,0;47,80,39,0,0;46,78,45,0,0;48,77,44,0,0;50,75,30,0,0;52,74,50,0,0;52,74,54,0,0;51,72,59,0,0;51,73,42,0,0;52,71,45,0,0;53,68,62,0,0;54,68,49,0,0;56,68,48,0,0;56,68,58,0,0;58,67,63,0,0;58,65,54,0,0;57,63,68,0,0;50,65,57,21,0;48,71,63,36,0;44,71,56,43,0;41,70,48,47,0;44,64,56,48,0;38,64,53,35,0;30,61,53,15,0;24,63,45,3,0;22,65,66,0,0;19,67,59,0,0;10,67,63,0,0;5,68,66,0,0;3,67,59,0,0;4,66,66,0,0;3,65,60,0,0;2,63,68,0,0;3,64,51,0,0;6,63,72,0,0;-3,75,51,0,0;1,68,66,0,0;3,67,49,0,0;3,68,50,0,0;-1,69,50,0,0;-5,71,46,0,0;-4,71,49,76,0;6,69,50,136,0;19,64,41,177,0;28,63,41,171,0;27,62,52,131,0;25,65,32,93,0;19,68,27,47,0;14,70,34,10,0;8,72,38,0,0;4,73,32,0,0;1,76,24,0,0;0,77,25,0,0;2,77,36,0,0;-6,79,30,0,0;-11,79,23,0,0;-12,80,25,0,0;-13,80,39,0,0;-14,80,30,0,0;-13,79,24,0,0;-12,79,25,0,0;-12,80,28,0,0;-12,81,25,0,0;-14,82,22,0,0;-9,81,33,0,0;-4,80,35,79,0;7,76,44,161,0;16,74,26,213,0;27,72,17,209,0;36,68,25,171,2;33,70,22,130,0;30,71,21,64,0;24,76,31,12,0;20,77,32,0,0;17,78,28,0,0;11,82,25,0,0;13,81,27,0,0;9,82,24,0,0;8,81,30,0,0;5,82,29,0,0;4,82,29,0,0;1,83,26,0,0;0,83,26,0,0;-1,84,30,0,0;-1,83,21,0,0;1,83,37,0,0;1,82,30,0,0;1,82,29,0,0;-1,82,33,0,0;6,80,29,55,0;20,76,23,103,0;27,72,35,151,0;26,76,25,184,0;22,77,26,161,0;20,78,24,88,0;21,77,13,33,0;15,80,13,7,0;6,85,12,0,0;0,87,5,0,0;0,88,10,0,0;7,88,23,0,0;6,87,18,0,0;8,82,19,0,0;6,81,38,0,0;2,78,19,0,0;-2,78,26,0,0;1,73,27,0,0;1,81,36,0,0;-1,88,47,0,0;1,90,37,0,0;9,91,35,0,0;14,91,30,0,0;15,89,36,0,0;18,89,36,77,0;24,86,30,124,0;29,81,42,120,0;27,83,31,128,0;25,84,37,158,0;23,84,32,134,0;21,84,43,57,0;21,83,38,9,0;20,83,36,0,0;11,84,23,0,0;12,87,27,0,0;11,87,29,0,0;12,87,25,0,0;7,88,22,0,0;4,90,25,0,0;1,89,19,0,0;-1,90,14,0,0;-6,89,18,0,0;-8,89,23,0,0;-9,88,25,0,0;-13,85,22,0,0;-12,83,23,0,0;-12,79,27,0,0;-12,78,13,0,0;-7,77,33,20,0;4,73,21,36,0;18,67,23,43,0;28,60,29,47,0;32,64,28,41,0;28,63,39,28,0;20,71,43,14,0;6,79,52,3,0;7,83,37,0,0;11,82,46,0,0;16,81,40,0,0;21,79,44,0,0;25,78,38,0,0;28,77,43,0,0;33,76,45,0,0;33,77,24,0,0;35,78,30,0,0;33,79,21,0,0;33,81,22,0,0;34,84,24,0,0;34,86,25,0,0;34,88,22,0,0;32,87,33,0,0;27,88,24,0,0;27,88,27,85,0;32,84,31,162,0;44,75,33,223,0;55,68,25,251,0;55,61,53,222,0;52,61,42,139,0;47,61,34,50,0;43,60,49,7,0;36,67,38,0,0;31,70,40,0,0;27,73,37,0,0;23,75,31,0,0;19,77,27,0,0;18,79,35,0,0;14,80,25,0,0;10,81,28,0,0;7,83,24,0,0;4,84,23,0,0;-1,86,22,0,0;-1,87,24,0,0;-1,89,24,0,0;-2,89,19,0,0;-8,90,21,0,0;-4,91,20,0,0;4,90,15,99,0;19,86,10,185,0;30,80,12,242,0;40,76,19,252,2;45,73,22,214,0;46,72,16,137,0;48,73,21,56,0;44,73,9,11,0;33,81,8,0,0;34,80,13,0,0;34,80,13,0,0;27,82,17,0,0;18,86,11,0,0;8,88,16,0,0;0,89,10,0,0";

// ===== physique/modeles.js =====
/* ============================================================
   REGISTRE DES MODÈLES : pourquoi ce choix, source, limites
   ============================================================
   Règle du projet : chaque modèle utilisé dans l'outil a une infobulle dans l'interface
   (composant <InfoModele id="…" />). Tout nouveau modèle doit être ajouté ici. */

const MODELES = {
  pepiniere: {
    titre: "Dimensions des sujets de pépinière",
    pourquoi: "Les projets prescrivent les arbres par leur force (circonférence à 1 m) ou leur classe de hauteur. Partir de ces standards permet de dessiner automatiquement le sujet tel qu'il sera livré.",
    source: "Usages des catalogues de pépinières françaises (force, hauteur, hauteur de fût, motte) ; rapport diamètre de houppier / hauteur d'environ 0,4 pour un sujet formé en pépinière.",
    limites: "Ordres de grandeur : les dimensions réelles varient selon l'essence, le pépiniériste et la conduite. À vérifier avec le fournisseur pour un projet précis.",
  },
  houppier: {
    titre: "Forme du houppier par port",
    pourquoi: "Une enveloppe simple par type de port (ovoïde, étalé, conique…) suffit pour le volume foliaire, l'ombre portée et, plus tard, le bilan radiatif. Elle reste paramétrable par essence.",
    source: "Enveloppes géométriques classiques des modèles de houppier (révolution autour du tronc), comme dans l'onglet Arbre (voxel) de l'outil UTCI.",
    limites: "Houppier symétrique et densité foliaire uniforme : pas encore d'asymétrie due aux façades ou aux voisins (prévue avec la plasticité du houppier à l'étape 4), ni de taille.",
  },
  omag: {
    titre: "Projection de croissance OMAG",
    pourquoi: "OMAG donne la hauteur et le diamètre selon l'âge avec peu de paramètres par essence (potentiel de croissance, dimensions maximales, longévité) et un indice de compatibilité au site. C'est adapté à une large liste d'essences.",
    source: "Laboratoire rural Agroforesterie et paysage, « Modélisation de la croissance des arbres », CHG et FRP, 2015 (Outil de modélisation agroforestier gaspésien).",
    limites: "Modèle empirique calé en milieu agroforestier québécois : l'eau, la lumière et le sol n'agissent qu'à travers l'indice de site (ICS), saisi à la main dans cette version. Paramètres d'essences provisoires ; sans âge de sénescence connu pour l'essence, il est pris à 0,75 × âge maximal. Ratios agroforestiers du document ramenés à 1 en ville. Vérification : le tableau du chêne à gros fruits du document est reproduit à 0,5 m et 5 cm près ; l'écart atteint 5 m en hauteur pour le frêne de Pennsylvanie, dont l'indice de site n'est pas publié.",
  },
  ratio_ville: {
    titre: "Ratio des arbres isolés : 1 (contrainte par l'ICS)",
    pourquoi: "Hypothèse par défaut : l'arbre urbain est isolé, mais sa fosse, la compaction et les revêtements le contraignent. On garde le potentiel forestier et on fait porter toute la contrainte du site par l'ICS, pour ne pas compter deux fois l'effet de la ville.",
    source: "Choix de l'outil. Potentiels Cd et Ch d'OMAG en conditions forestières optimales (LabAgf 2015, tableau 2).",
    limites: "Sous-estime probablement la croissance en diamètre d'un arbre bien alimenté en eau et en lumière, qui grossit plus vite qu'en forêt.",
  },
  ratio_ics: {
    titre: "Ratio des arbres isolés : 1 à 1,8 selon l'ICS",
    pourquoi: "Un arbre isolé n'a l'avantage de croissance de la lumière que si le sol le permet. Le ratio monte de 1 (ICS 0,3 : fosse très contrainte) à 1,8 (ICS 0,9 : volume de sol atteint), ordre de grandeur des écarts isolé / forêt publiés.",
    source: "Interpolation propre à l'outil (Rd = 1 + 0,8 × (ICS − 0,3) / 0,6, borné). Ordre de grandeur 1,8 à 2 : comparaisons arbres urbains / forestiers (Pretzsch et al. 2017 ; Moser et al. 2016) et i-Tree (2,26).",
    limites: "Relation linéaire non calée. Hauteur inchangée (Rh = 1) : les arbres isolés sont plutôt moins hauts à diamètre égal.",
  },
  ratio_omag: {
    titre: "Ratio des arbres isolés : 1,95 (OMAG agroforestier)",
    pourquoi: "Valeur du document source d'OMAG pour des arbres agroforestiers, isolés en bord de champ ou en alignement intercalaire. Utile pour comparer à OMAG tel que publié.",
    source: "LabAgf 2015, tableau 9 : Rd = 1,95 (Dupraz et Liagre) ; Rh = 1,4 (chêne à gros fruits) et 0,95 (frêne de Pennsylvanie), d'où Rh = 1,2 retenu ici (moyenne).",
    limites: "Calé en milieu agricole québécois, sans contrainte de fosse. Rh n'est connu que pour deux essences.",
  },
  ratio_itree: {
    titre: "Ratio des arbres isolés : 2,26 (i-Tree)",
    pourquoi: "i-Tree Eco divise la croissance d'un arbre ouvert par 2,26 en conditions forestières : c'est le ratio implicite isolé / forêt de l'outil de référence des forestiers urbains.",
    source: "i-Tree Eco (USDA Forest Service, Nowak) : croissance standard 0,83 cm/an pour un arbre ouvert, ÷ 2,26 pour une exposition du houppier de classe 0-1 (Smith et Shifley 1984).",
    limites: "Ratio sur la croissance standard américaine, sans sol ni eau. Le plus optimiste des choix proposés.",
  },
  ratio_lbc: {
    titre: "Ratio des arbres isolés : 2 (Label bas-carbone)",
    pourquoi: "La méthode Ville arborée du Label bas-carbone applique un coefficient G de 1 aux arbres isolés et d'alignement et de 0,5 en forêt, soit un ratio de 2. Cohérent avec une comptabilité carbone certifiable.",
    source: "Label bas-carbone, méthode « Ville arborée » v1 (2023) : Dhp25 = Dhp0 + 25 × Ad × G.",
    limites: "Coefficient forfaitaire, sans lien avec la fosse ni l'eau ; conçu pour un horizon de 25 ans.",
  },
  ratio_lbc_parc: {
    titre: "Ratio des arbres isolés : 1,6 (Label bas-carbone, parc)",
    pourquoi: "Variante du Label bas-carbone pour les arbres de parc ou de jardin (G = 0,8 rapporté à 0,5 en forêt), moins éclairés qu'un arbre d'alignement.",
    source: "Label bas-carbone, méthode « Ville arborée » v1 (2023), coefficient G par typologie.",
    limites: "Mêmes limites que le ratio du Label bas-carbone pour les arbres isolés.",
  },
  icsVolume: {
    titre: "Indice de site provisoire à partir du volume de sol",
    pourquoi: "En attendant le bilan hydrique (étape 2), l'indice de site d'OMAG est relié au volume de sol prospectable, le premier facteur limitant des arbres en fosse. Une petite fosse ou un sol compacté ralentissent ainsi la projection.",
    source: "Volume recommandé de l'ordre de 0,6 m³ de sol par m² de projection du houppier adulte, d'après les approches de dimensionnement des fosses (Lindsey et Bassuk, 1991 ; Urban, 1992), borné à 10–60 m³. ICS = 0,3 + 0,6 × min(1, volume disponible / volume recommandé).",
    limites: "À titre indicatif. Ne tient pas compte du climat, de l'impluvium, de la qualité du substrat ni des racines qui sortent de la fosse. La relation linéaire et les bornes 0,3–0,9 sont des choix de cette version. Sera remplacé par le stress hydrique cumulé à l'étape 2.",
  },
  sol: {
    titre: "Profil de sol, fosse et compaction",
    pourquoi: "La réserve en eau et le volume prospectable par les racines dépendent des couches traversées. Le sous-sol est découpé en voxels pour représenter fosses, structures de chaussée et zones compactées.",
    source: "Classes de texture usuelles (capacité au champ, point de flétrissement, conductivité à saturation), seuils de densité apparente limitant l'enracinement de la littérature agronomique (de l'ordre de 1,5 à 1,8 g/cm³ selon la texture).",
    limites: "Valeurs indicatives par texture, à caler à l'étape 2. Aucun modèle existant ne traite la compaction en ville : elle est représentée ici par une densité apparente imposée sur une zone.",
  },
  volume: {
    titre: "Volume de sol prospectable",
    pourquoi: "Le volume de terre disponible par arbre est l'indicateur de conception le plus utilisé pour les fosses. Il se compare directement aux recommandations des guides de plantation.",
    source: "Calcul géométrique sur les voxels : sol (hors structure de chaussée) sous le seuil de densité racinaire, dans la fosse de l'arbre, ou à défaut sous l'aplomb du houppier jusqu'à 1,5 m.",
    limites: "Ne tient pas compte des racines qui passent sous les structures, des réseaux ni des tranchées de liaison entre fosses. Indicateur géométrique, sans bilan d'eau (étape 2).",
  },
  revetements: {
    titre: "Revêtements et coefficient de ruissellement",
    pourquoi: "Le revêtement décide de la part de pluie qui atteint la fosse et de l'évaporation du sol. Le coefficient de ruissellement est la grandeur que manipulent déjà les BET VRD.",
    source: "Coefficients de ruissellement usuels en assainissement pluvial ; structures de chaussée types.",
    limites: "Valeurs moyennes, sans effet de la pente ni de l'intensité de pluie. Utilisé à l'étape 2 pour l'impluvium.",
  },
  et0: {
    titre: "Demande climatique : ETP de référence FAO-56",
    pourquoi: "Formule standard (Penman-Monteith) que tous les bureaux d'études et Météo-France utilisent. Elle sert de référence pour l'évaporation du sol et la strate basse (× coefficient cultural Kc), comme l'ETP des surfaces végétalisées dans le modèle MARIE de Coolveg.",
    source: "Allen R.G. et al. (1998), Crop evapotranspiration, FAO Irrigation and Drainage Paper 56, équation 53 au pas horaire.",
    limites: "Rayonnement net estimé à partir du global horizontal (albédo 0,23, nébulosité fixe) ; pas d'ombre des bâtiments ni des arbres sur le sol (couplage avec l'outil UTCI prévu).",
  },
  solHydro: {
    titre: "Propriétés hydriques des sols : van Genuchten – Mualem",
    pourquoi: "Relation teneur en eau / potentiel / conductivité continue, nécessaire pour calculer le potentiel du sol vu par les racines et l'écoulement. C'est la loi utilisée par Hydrus et par MARIE (Coolveg).",
    source: "van Genuchten (1980) ; paramètres de texture de Carsel et Parrish (1988), recalés sur la capacité au champ et le point de flétrissement de la référence choisie (Bruand et al. 2004 ou saisie) ; connectivité L = −1 (Schaap et Leij 2000). Les pierres (mélange terre-pierre, substrat Stockholm, grave) réduisent l'eau retenue au prorata de la terre fine.",
    limites: "Paramètres par texture sauf saisie. Écoulement vertical seulement, par réservoirs en cascade : pas de remontée capillaire, de nappe ni d'écoulement latéral entre fosse et sol en place. Compaction : porosité et Ks réduits selon la densité apparente (hypothèse de l'outil).",
  },
  ret_carsel: {
    titre: "Rétention en eau : Carsel et Parrish 1988 (moyennes USDA)",
    pourquoi: "Courbes van Genuchten moyennes par classe de texture, utilisées par Hydrus et par défaut dans de nombreux modèles. Gardée pour comparaison avec les outils américains.",
    source: "Carsel R.F., Parrish R.S. (1988) Developing joint probability distributions of soil water retention characteristics, Water Resources Research 24(5). Capacité au champ à −33 kPa, point de flétrissement à −1,5 MPa.",
    limites: "Moyennes de sols des États-Unis, très dispersées. Elles sous-estiment nettement la réserve utile des sols français (terre végétale environ 75 mm/m au lieu de 120 à 180 ; sable environ 1 mm/m). La compaction y réduit la réserve par la seule baisse de porosité (hypothèse de l'outil).",
  },
  ret_bruand25: {
    titre: "Rétention en eau : Bruand et al. 2004, capacité au champ à pF 2,5",
    pourquoi: "Référence française : teneurs en eau mesurées sur les sols de France (base SOLHYDRO), par classe de texture du triangle de l'Aisne et par densité apparente. La capacité au champ à pF 2,5 (−33 kPa) est la convention la plus courante.",
    source: "Bruand A., Duval O., Cousin I. (2004) Estimation des propriétés de rétention en eau des sols à partir de la base de données SOLHYDRO : une première proposition combinant le type d'horizon, sa texture et sa densité apparente. Étude et Gestion des Sols 11(3), tableau 3. Chaque matériau de l'outil est rattaché à une classe (onglet Bilan hydrique) ; la courbe van Genuchten est recalée pour passer par ces deux points.",
    limites: "Classes de sols agricoles et naturels, pas de terres de remblai ni de substrats urbains : le rattachement des matériaux (substrat de fosse = LAS, remblai = LSA…) est une hypothèse de l'outil. Densité interpolée dans le tableau, sans extrapolation : au-delà, la compaction n'agit plus sur la réserve, seulement sur la porosité, la conductivité et les racines. Pour les sables, pF 2,5 sous-estime l'eau retenue au champ.",
  },
  ret_bruand20: {
    titre: "Rétention en eau : Bruand et al. 2004, capacité au champ à pF 2,0",
    pourquoi: "Même référence, mais capacité au champ prise à pF 2,0 (−10 kPa). Cette valeur est plus proche de l'humidité observée deux à trois jours après une pluie dans les sols sableux et limoneux, et des valeurs de réserve utile des fiches pédologiques françaises.",
    source: "Bruand, Duval et Cousin (2004), Étude et Gestion des Sols 11(3), tableau 3 (colonne pF 2,0). Comparaison : réserves utiles par texture de la fiche technique AFES « RU » (Al Majou et al. 2008), environ 90 à 170 mm/m.",
    limites: "Mêmes limites que pF 2,5. Donne la réserve la plus forte des trois références : le drainage s'arrête plus tôt, l'eau reste disponible plus longtemps. À éviter pour les argiles, où pF 2,5 est plus représentatif.",
  },
  ret_manuel: {
    titre: "Rétention en eau : valeurs saisies",
    pourquoi: "Permet d'utiliser les mesures d'un rapport de sol ou d'un fournisseur de substrat (capacité au champ et point de flétrissement en % volumique) à la place de la référence.",
    source: "Saisie de l'utilisateur. Valeurs du matériau en place, pierres comprises. La courbe van Genuchten est recalée pour passer par ces deux points ; la porosité et la conductivité à saturation restent celles du matériau.",
    limites: "Les valeurs saisies s'appliquent quelle que soit la compaction : la compaction n'agit alors que sur la porosité, la conductivité et l'enracinement. La capacité au champ est prise au potentiel de la référence choisie (−33 ou −10 kPa).",
  },
  phenologie: {
    titre: "Phénologie : période feuillée",
    pourquoi: "Un arbre caduc ne transpire pas sans feuilles : son ETP et son ETR sont nulles hors de la période feuillée, et l'eau de l'hiver recharge le sol. Les persistants gardent leurs feuilles toute l'année.",
    source: "Hypothèse de l'outil : feuillaison du 15 avril (jour 105) au 11 novembre (jour 315), débourrement et chute progressifs sur 20 jours, dates moyennes des feuillus urbains du nord de la France (observatoires phénologiques, ordre de grandeur). Surface foliaire = LAI adulte de l'essence × projection du houppier × part feuillée.",
    limites: "Dates identiques pour toutes les essences caduques et tous les climats : pas de débourrement selon les degrés-jours, pas d'avance liée au réchauffement, pas de chute précoce en cas de sécheresse. Persistants : pas de réduction par le froid hivernal.",
  },
  annees: {
    titre: "Simulation pluriannuelle",
    pourquoi: "Voir comment le bilan hydrique évolue quand l'arbre grandit : chaque année, l'arbre est projeté d'un an de plus (dimensions OMAG, ratio choisi pour les arbres isolés) et son front racinaire avance, puis la saison est recalculée.",
    source: "Dimensions : projection OMAG (onglet Scène). Racines : front depuis la motte à la vitesse de l'essence (fiche Racines). Météo : la même année est répétée (fichier EPW ou Paris intégré).",
    limites: "Pas encore de rétroaction : la croissance ne dépend pas du stress de l'année précédente, la cavitation repart de zéro chaque année et le sol repart de la réserve initiale. Cette boucle (croissance réduite par le stress, report partiel de la cavitation, LAI réduit après une année sèche) est prévue à l'étape 4.",
  },
  partage: {
    titre: "Partage de l'eau entre racines (prélèvement simultané)",
    pourquoi: "Dans la réalité, toutes les racines absorbent en même temps : dans un même volume de sol, la plante qui y a le plus de racines et le potentiel le plus bas prend le plus. Chaque heure, l'outil calcule tous les prélèvements voulus (arbres, arbustes, strate basse) sur le même état du sol ; si un voxel ne peut pas tout fournir, chacun est réduit dans la même proportion. Aucune plante n'est servie avant une autre du fait de l'ordre de calcul. Le « premier servi » par la position reste : la pluie s'infiltre par le haut, donc les racines superficielles (gazon) captent d'abord l'eau des petites pluies.",
    source: "Principe des modèles multi-plantes à potentiels (absorption proportionnelle à la conductance racinaire × écart de potentiel, Gardner 1960), comme les modèles multi-cohortes où les plantes absorbent simultanément dans des couches de sol partagées (medfate, De Cáceres et al. 2021). Le partage proportionnel quand un voxel ne peut pas tout fournir est une hypothèse de l'outil. Évaporation du sol retirée avant, en surface.",
    limites: "Strate basse et arbustes : demande Kc × ET0 réduite par Feddes, sans potentiel de plante. Si un arbre est privé d'une partie de l'eau par la concurrence, sa réserve interne comble l'écart, puis sa transpiration baisse. Pas de redistribution hydraulique nocturne par les racines.",
  },
  strateRacines: {
    titre: "Strate basse : profil racinaire",
    pourquoi: "Un gazon ou une prairie concentre ses racines dans les premiers centimètres. Sa demande est répartie sur sa profondeur racinaire selon ce profil, ce qui la met en concurrence avec les racines superficielles de l'arbre là où elle est réellement active.",
    source: "Jackson et al. (1996) Oecologia 108 : profil 1 − β^z, β = 0,943 pour les prairies tempérées (environ 45 % des racines dans les 10 premiers centimètres). ETP = Kc × ET0 (FAO-56) ; réduction de Feddes entre −0,05 et −1,5 MPa couche par couche.",
    limites: "Pas de compensation : une couche sèche n'est pas remplacée par une couche humide plus profonde. Profondeur racinaire fixe par type de surface (gazon 0,3 m, prairie 0,5 m, massif 0,7 m).",
  },
  arbustesHydro: {
    titre: "Arbustes isolés : transpiration et racines",
    pourquoi: "Les arbustes placés sur le plan puisent dans les mêmes voxels que les arbres et la strate basse ; ils entrent dans le partage de l'eau et ont leur propre ETR/ETP.",
    source: "ETP = Kc × ET0 × projection du houppier, Kc = 1,0 (arbuste isolé bien alimenté, FAO-56 ordre de grandeur pour les ligneux bas). Zone racinaire : cylindre de rayon 1,5 × houppier et de profondeur 0,3 + 0,4 × H (au plus 1,2 m), profil de Jackson β = 0,97 (arbustes), réduit par la compaction comme pour les arbres. Feuillage caduc (période feuillée des arbres) ou persistant, au choix.",
    limites: "Valeurs génériques, provisoires : pas d'essence d'arbuste, pas de potentiel hydrique ni de cavitation, racines fixes (pas de croissance). Kc à préciser par essence avec la base SESAME (étape 4).",
  },
  tfeuille: {
    titre: "Température des feuilles : bilan d'énergie de la feuille",
    pourquoi: "La température des feuilles dépend de ce qu'elles absorbent (soleil, ciel, sol), de ce qu'elles perdent par rayonnement et convection, et surtout de leur transpiration. Quand l'arbre manque d'eau, les stomates se ferment et la feuille chauffe au-dessus de l'air : c'est le lien direct entre l'état hydrique simulé et le confort thermique (UTCI). La transpiration utilisée est celle du bilan hydrique, heure par heure.",
    source: "Campbell G.S., Norman J.M. (1998) An Introduction to Environmental Biophysics, chap. 7 et 14 : bilan des deux faces, absorptivité solaire 0,5, émissivité 0,97, conductance de couche limite 1,4 × 0,135 √(u/d). Émissivité du ciel clair : Brutsaert (1975). Largeur des feuilles par essence : ordre de grandeur (valeurs provisoires). Feuille au soleil : rayonnement global plein et transpiration de haut de houppier ; feuille moyenne : rayonnement et transpiration moyens (loi de Beer, k = 0,5).",
    limites: "Rayonnement global horizontal, sans ombre des bâtiments ni orientation des feuilles ; ciel supposé clair pour le rayonnement thermique ; sol à la température de l'air (une chaussée chaude réchaufferait les feuilles basses : à reprendre avec la température de surface de l'outil UTCI). Vent dans le houppier = 0,7 × vent à 10 m. Valeurs maximales journalières affichées.",
  },
  racines: {
    titre: "Racines : densité par voxel, front depuis la motte",
    pourquoi: "Les racines sont représentées par une densité dans chaque cube de sol. Elles progressent depuis la motte, sont arrêtées par les parois de fosse et ralenties par la compaction. Choisi parce que la méthode colle aux voxels de la scène et reste rapide, contrairement aux modèles d'architecture (RootTyp, CPlantBox).",
    source: "Méthode de grille de sol à coefficients de RootTyp (Pagès et al. 2004) ; densités idéales et limitantes par texture (USDA-NRCS) ; Day et Bassuk (1994) ; profil vertical de Jackson et al. (1996). Fiche « Densité racinaire par voxel » des fichiers du projet.",
    limites: "Pas de racines individuelles : un passage étroit (joint, fissure) est traité comme une moyenne. Vitesse de front par essence (0,3 à 0,7 m/an) et densité de référence (2 cm/cm³) à caler. Arbre existant supposé planté depuis 30 ans. Pas de réduction par l'asphyxie en fond de fosse.",
  },
  absorption: {
    titre: "Prélèvement d'eau : conductance sol-racine × (ψsol − ψcollet)",
    pourquoi: "Chaque voxel raciné fournit de l'eau en proportion de sa conductance et de l'écart de potentiel avec le collet. Un voxel sans racines ne fournit rien, même humide ; un sol qui sèche devient très résistant. C'est l'approche de SurEau et de medfate.",
    source: "Conductance de la rhizosphère de Gardner (1960) et Cowan (1965) avec la longueur de racines du voxel, en série avec une conductance radiale des racines (5·10⁻⁸ m/s/MPa).",
    limites: "Pas de résistance axiale des grosses racines ni de redistribution hydraulique la nuit. La conductance chute très vite en sol sableux sec (comportement physique attendu, mais sensible aux paramètres de sol).",
  },
  transpiration: {
    titre: "Transpiration : gs × déficit de vapeur",
    pourquoi: "La transpiration dépend directement de l'ouverture des stomates et du déficit de vapeur de l'air. La conductance stomatique répond au rayonnement, au déficit de vapeur et au potentiel des feuilles ; c'est ce qui relie le sol à la transpiration réelle.",
    source: "gsmax par type de feuillage ; réponse au rayonnement saturante ; réponse au déficit de vapeur d'Oren et al. (1999) ; ombrage interne du houppier par la loi de Beer (k = 0,5) ; fuite cuticulaire gmin.",
    limites: "Pas de bilan d'énergie de la feuille (la température des feuilles sera apportée par le couplage UTCI) ; houppier sans ombre portée des bâtiments ; gsmax et gmin par défaut, à caler par essence.",
  },
  sureau: {
    titre: "État hydrique de l'arbre : SurEau simplifié",
    pourquoi: "SurEau (INRAE) relie la sécheresse à la cavitation : les stomates se ferment avant que le xylème ne casse, puis la fuite cuticulaire vide les réserves et fait monter l'embolie. C'est le meilleur indicateur du risque de dépérissement, au-delà du simple rapport ETR/ETP.",
    source: "Cochard et al. (2021) et Ruffault et al. (2022), SurEau-ECOS ; fermeture des stomates au P12 de la courbe de vulnérabilité (Martin-StPaul et al. 2017) ; P50 par essence d'après Choat et al. (2012), valeurs provisoires.",
    limites: "Un seul compartiment de réserve (pas de capacitances par organe), pas de réparation de l'embolie dans la saison, pas de température de feuille. P50 et pentes provisoires, à remplacer par les paramètres medfate et SESAME.",
  },
  impluvium: {
    titre: "Impluvium de la fosse",
    pourquoi: "Les eaux de ruissellement des surfaces amont (trottoir, chaussée, toiture) dirigées vers la fosse sont souvent la principale ressource en eau d'un arbre urbain. On saisit la surface amont raccordée à chaque fosse.",
    source: "Surface raccordée × pluie × 0,9 (coefficient de ruissellement d'une surface imperméable), réparti sur la surface de la fosse ; même principe que les surfaces d'alimentation du modèle MARIE (Coolveg).",
    limites: "Pas de stockage intermédiaire (avaloir, noue) ni de surverse : l'eau qui ne s'infiltre pas dans l'heure est comptée en ruissellement.",
  },
  stress: {
    titre: "Indicateurs de stress hydrique",
    pourquoi: "ETR/ETP est l'indicateur de Coolveg : 1 = l'arbre transpire autant que le climat le demande, 0 = il ne transpire plus. Le stress cumulé additionne le déficit de chaque jour feuillé (1 − ETR/ETP) : 10 jours de stress = 10 jours sans transpiration, ou 20 jours à moitié. La cavitation (PLC) dit si le stress a abîmé le xylème.",
    source: "Rapport ETR/ETP : CEREMA, projet Coolveg (2020). Perte de conductance hydraulique : courbes de vulnérabilité (Choat et al. 2012), seuils de mortalité vers 50 % (conifères) à 88 % (feuillus) d'après Urli et al. (2013).",
    limites: "ETP de l'arbre calculée sans limitation par le sol (pas de Penman-Monteith complet avec résistance aérodynamique). Indicateurs d'une saison simulée, sans effet mémoire d'une année sur l'autre.",
  },
};

// ===== physique/omag.js =====
/* ============================================================
   OMAG : projection de la croissance en hauteur et en diamètre
   ============================================================
   D'après « Modélisation de la croissance des arbres », Laboratoire rural Agroforesterie et paysage,
   CHG et FRP, 2015 (Outil de modélisation agroforestier gaspésien, section 2).
   Taux annuel Tc par période (identique pour diamètre et hauteur) :
     acclimatation (Aa < Ta)       : Tc = C · ICS · R · Ra · log_P(Aa + Am)
     maturation   (Aa+Am < P)      : Tc = C · ICS · R · log_P(Aa + Am)
     maturité     (P ≤ Aa+Am < As) : Tc = C · ICS · R · P / (Aa + Am)
     sénescence   (Aa+Am ≥ As)     : Tc = Tc(année précédente) · Td
   avec Ra = log_Ta(Aa) (la 1re année : 0,6 × Ra de la 2e) et P (âge au point d'inflexion) cherché pour que
   la somme des taux + la dimension à l'implantation atteigne Xmax = Xmaxlit · ICS · R à l'âge Amax.
   Âge de sénescence : As = Amax · Aslit / Amaxlit (section 2.7.2) ; sans Aslit pour l'essence, As = 0,75 · Amax.
   Écarts au document source (hypothèses de cette version) :
   - les ratios R (agroforestiers dans le document : Rd = 1,95, Rh = 1,4 ou 0,95) valent 1 par défaut pour un arbre urbain ;
   - la variabilité interannuelle Vi est nulle (projection déterministe).
   Vérification : tests/physique/omag_labagf.test.mjs reproduit le tableau 11 du document (chêne à gros fruits). */

const logb = (x, b) => Math.log(x) / Math.log(b);

function amaxSite(Amaxlit, ICS) { return ICS >= 0.6 ? Amaxlit * 0.6 / ICS : Amaxlit; }

/* taux annuels pour un âge au point d'inflexion P donné */
function taux(C, { ICS, R, Am, Ta, Td, As }, P, n) {
  const out = []; let prev = 0;
  for (let Aa = 1; Aa <= n; Aa++) {
    const A = Aa + Am; let t;
    if (A >= As) t = prev * Td;
    else if (A >= P) t = C * ICS * R * P / A;
    else { t = C * ICS * R * Math.max(0, logb(A, P)); if (Aa < Ta) t *= Math.min(1, Aa === 1 ? 0.6 * logb(2, Ta) : logb(Aa, Ta)); }
    out.push(t); prev = t;
  }
  return out;
}

/* série d'une dimension (diamètre en cm ou hauteur en cm) : renvoie { P, serie[Aa-1] = dimension en fin d'année Aa } */
function serieDimension(C, Xmaxlit, X0, o) {
  const Amax = amaxSite(o.Amaxlit, o.ICS), As = Amax * (o.Aslit ? o.Aslit / o.Amaxlit : 0.75), n = Math.max(1, Math.round(Amax - o.Am));
  const Xmax = Xmaxlit * o.ICS * o.R, cfg = { ...o, As };
  let best = null;
  for (let P = 10; P <= 250; P++) {
    const s = taux(C, cfg, P, n).reduce((a, b) => a + b, 0), err = Math.abs(X0 + s - Xmax);
    if (!best || err < best.err) best = { P, err };
  }
  const t = taux(C, cfg, best.P, n), serie = []; let x = X0;
  for (const v of t) { x = Math.min(Xmax, x + v); serie.push(x); }
  return { P: best.P, Xmax, serie, ecart: best.err / Xmax };
}

/* Projection d'un arbre : essence (paramètres omag), dimensions à la plantation (H en m, dhp en cm),
   âge à la plantation Am (ans), indice de compatibilité au site ICS (0..1). */
function projectionOMAG(ess, { H0, D0, Am = 6, ICS = 0.7, Rd = 1, Rh = 1, Ta = 6, Td }) {
  const p = ess.omag, o = { ICS, Am, Ta, Td: Td || p.Td || 0.97, Amaxlit: p.Amax, Aslit: p.As };
  const d = serieDimension(p.Cd, p.Dmax, D0, { ...o, R: Rd }), h = serieDimension(p.Ch, p.Hmax * 100, H0 * 100, { ...o, R: Rh });
  const n = Math.min(d.serie.length, h.serie.length);
  return { Pd: d.P, Ph: h.P, Dmax: d.Xmax, Hmax: h.Xmax / 100, annees: Array.from({ length: n }, (_, i) => ({ an: i + 1, D: d.serie[i], H: h.serie[i] / 100 })) };
}
/* âge pépinière indicatif d'un arbre tige à partir de sa force (borné à la plage OMAG [1 ; 10] ans) */
const agePlantation = (circMax) => Math.max(2, Math.min(10, Math.round(2 + circMax / 4)));

// ===== physique/pepiniere.js =====
/* ============================================================
   STANDARDS PÉPINIÈRES : dimensions des végétaux à la plantation
   ============================================================
   Arbres tiges : la « force » est la circonférence du tronc mesurée à 1 m du sol (cm).
   Cépées et baliveaux : classe de hauteur (cm). Arbustes : classe de hauteur en conteneur (cm).
   Les hauteurs, hauteurs de fût et diamètres de motte sont des ORDRES DE GRANDEUR de catalogue,
   à vérifier avec le fournisseur : ils servent à dessiner automatiquement le sujet planté. */

/* force (cm) -> hauteur totale (m), hauteur de fût (m), diamètre de motte (m) */
const FORCES_TIGE = [
  { id: "8/10",  cmin: 8,  cmax: 10, H: [2.5, 3.0], fut: 1.8, motte: 0.35 },
  { id: "10/12", cmin: 10, cmax: 12, H: [3.0, 3.5], fut: 1.8, motte: 0.40 },
  { id: "12/14", cmin: 12, cmax: 14, H: [3.5, 4.0], fut: 2.0, motte: 0.45 },
  { id: "14/16", cmin: 14, cmax: 16, H: [4.0, 4.5], fut: 2.0, motte: 0.50 },
  { id: "16/18", cmin: 16, cmax: 18, H: [4.5, 5.0], fut: 2.0, motte: 0.55 },
  { id: "18/20", cmin: 18, cmax: 20, H: [5.0, 5.5], fut: 2.2, motte: 0.60 },
  { id: "20/25", cmin: 20, cmax: 25, H: [5.5, 6.5], fut: 2.2, motte: 0.70 },
  { id: "25/30", cmin: 25, cmax: 30, H: [6.5, 7.5], fut: 2.5, motte: 0.85 },
  { id: "30/35", cmin: 30, cmax: 35, H: [7.0, 8.5], fut: 2.5, motte: 1.00 },
  { id: "35/40", cmin: 35, cmax: 40, H: [8.0, 9.5], fut: 2.5, motte: 1.15 },
  { id: "40/45", cmin: 40, cmax: 45, H: [9.0, 10.5], fut: 2.8, motte: 1.30 },
];
/* cépées et baliveaux : classe de hauteur (cm) */
const CLASSES_CEPEE = ["150/175", "175/200", "200/250", "250/300", "300/350", "350/400", "400/450", "450/500"];
/* arbustes en conteneur : classe de hauteur (cm) */
const CLASSES_ARBUSTE = ["30/40", "40/60", "60/80", "80/100", "100/125", "125/150", "150/175"];

const milieu = (cls) => { const [a, b] = String(cls).split("/").map(Number); return (a + b) / 2; };
const forceTige = (id) => FORCES_TIGE.find((f) => f.id === id) || FORCES_TIGE[4];

/* Diamètre du houppier rapporté à la hauteur : ~0,4 en pépinière (houppier formé et resserré),
   puis tend vers le rapport adulte de l'essence à mesure que l'arbre grandit. */
const RATIO_HOUPPIER_PEPINIERE = 0.4;
function diametreHouppier(ess, H) {
  const rA = ess.Dh / ess.Hadulte, f = Math.max(0, Math.min(1, H / ess.Hadulte));
  return H * (RATIO_HOUPPIER_PEPINIERE + (rA - RATIO_HOUPPIER_PEPINIERE) * f);
}

/* Dimensions d'un arbre à partir de son mode de saisie :
   - « tige » : force pépinière -> H, fût, DHP (= circonférence / π) ;
   - « cepee » : classe de hauteur, plusieurs brins, fût bas ;
   - « existant » : dimensions relevées sur place (H, fût, diamètre houppier, circonférence).
   Renvoie { H, fut, rc (rayon houppier), dhp (cm), motte (m) | null, brins }. */
function dimensionsArbre(a, ess) {
  if (a.mode === "existant") {
    const H = a.H || ess.Hadulte * 0.6;
    return { H, fut: a.fut != null ? a.fut : Math.min(3, H * 0.3), rc: (a.Dh || diametreHouppier(ess, H)) / 2, dhp: a.circ ? a.circ / Math.PI : null, motte: null, brins: a.brins || 1 };
  }
  if (a.mode === "cepee") {
    const H = milieu(a.classe || "300/350") / 100;
    return { H, fut: 0.4, rc: diametreHouppier(ess, H) / 2 * 1.15, dhp: null, motte: Math.max(0.4, H * 0.18), brins: a.brins || 3 };
  }
  const f = forceTige(a.force), H = (f.H[0] + f.H[1]) / 2;
  return { H, fut: f.fut, rc: diametreHouppier(ess, H) / 2, dhp: (f.cmin + f.cmax) / 2 / Math.PI, motte: f.motte, brins: 1 };
}
function dimensionsArbuste(b) {
  const H = b.mode === "existant" ? (b.H || 1.2) : milieu(b.classe || "60/80") / 100;
  return { H, rc: b.mode === "existant" ? (b.Dh || H) / 2 : Math.max(0.2, H * 0.45) };
}

// ===== physique/racines.js =====
/* ============================================================
   RACINES : densité de longueur racinaire (RLD) par voxel de sous-sol
   ============================================================
   Méthode de la fiche « Densité racinaire par voxel » (fichiers projet, Modèles racinaires/) :
   1. front de colonisation depuis la motte : distance de parcours ≤ rayon de motte + vRac × années depuis la plantation ;
      le parcours d'un voxel à l'autre coûte sa longueur divisée par l'accessibilité (plus court chemin) ;
   2. accessibilité 0-1 : 0 pour un revêtement ou hors d'une fosse à paroi étanche ; 0,3 pour une couche de structure
      (grave, lit de pose) ; pour un sol, 1 sous la densité idéale de la texture, puis décroissance linéaire jusqu'à 0
      à la densité limitante (USDA-NRCS) ;
   3. profil vertical de Jackson et al. (1996) : densité ∝ β^z (z en cm) ;
   4. décroissance avec la distance de parcours (longueur caractéristique = rayon du houppier, au moins 1 m),
      densité de référence RLD0 = 2 cm/cm³ au collet, plafonnée à 5 cm/cm³.
   Indicateur de confinement : 1 − volume colonisé / volume qu'aurait colonisé le même front sans obstacle. */

const RLD0 = 2, RLD_MAX = 5;
function accessibilite(m, da) {
  if (!m || m.kind === "surface" || m.kind === "air") return 0;
  if (m.kind === "structure") return 0.3;
  const p = SOLS[m.id]; if (!p) return 0;
  if (da <= p.daIdeal) return 1;
  return Math.max(0, 1 - (da - p.daIdeal) / Math.max(0.01, p.daRac - p.daIdeal));
}
/* années depuis la plantation retenues pour le front : arbre planté = projection + 1 (la saison en cours compte) ; existant = 30 ans (+ projection) */
const anneesRacines = (a) => (a.mode === "existant" ? 30 + (a.projection || 0) : (a.projection || 0) + 1);

function racinesArbre(s, vx, t) {
  const { nx, ny, nzs, cell, dz, mat, da, mats, idx, xc, zc } = vx, a = s.arbres[t], g = vx.arbres[t];
  const N = nx * ny * nzs, rld = new Float32Array(N), cout = new Float32Array(N).fill(Infinity);
  const f = s.fosses.find((r) => inRect(r, a.x, a.y)), paroi = f && f.paroi;
  const acc = new Float32Array(N);
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) for (let k = 0; k < nzs; k++) {
    const v = idx(i, j, k); acc[v] = paroi && !inRect(f, xc(i), xc(j)) ? 0 : accessibilite(mats[mat[v]], da[v]);
  }
  const rMotte = Math.max(0.25, (g.motte || 0.5) / 2), D = rMotte + g.ess.rac.vRac * anneesRacines(a), lam = Math.max(1, g.rc);
  const Rlat = Math.max(2.5 * g.rc, rMotte + 0.5);
  // plus court chemin (Dijkstra, tas binaire) depuis les voxels de la motte
  const tas = [], pousse = (v) => { tas.push(v); let c = tas.length - 1; while (c > 0) { const p = (c - 1) >> 1; if (cout[tas[p]] <= cout[tas[c]]) break; [tas[p], tas[c]] = [tas[c], tas[p]]; c = p; } };
  const retire = () => { const top = tas[0], last = tas.pop(); if (tas.length) { tas[0] = last; let c = 0; for (;;) { const l = 2 * c + 1, r = l + 1; let m = c; if (l < tas.length && cout[tas[l]] < cout[tas[m]]) m = l; if (r < tas.length && cout[tas[r]] < cout[tas[m]]) m = r; if (m === c) break; [tas[m], tas[c]] = [tas[c], tas[m]]; c = m; } } return top; };
  const fait = new Uint8Array(N);
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) for (let k = 0; k < nzs; k++) {
    const r = Math.hypot(xc(i) - a.x, xc(j) - a.y), z = -zc(k), v = idx(i, j, k);
    if (r <= rMotte + cell / 2 && z <= Math.max(0.5, rMotte) && acc[v] > 0) { cout[v] = r; pousse(v); }
  }
  const pas = [[1, 0, 0, cell], [-1, 0, 0, cell], [0, 1, 0, cell], [0, -1, 0, cell], [0, 0, 1, dz], [0, 0, -1, dz]];
  while (tas.length) {
    const v = retire(); if (fait[v]) continue; fait[v] = 1;
    const k = Math.floor(v / (nx * ny)), j = Math.floor((v - k * nx * ny) / nx), i = v - k * nx * ny - j * nx;
    for (const [di, dj, dk, L] of pas) {
      const i2 = i + di, j2 = j + dj, k2 = k + dk; if (i2 < 0 || j2 < 0 || k2 < 0 || i2 >= nx || j2 >= ny || k2 >= nzs) continue;
      const w = idx(i2, j2, k2); if (acc[w] <= 0.02) continue;
      const c = cout[v] + L / acc[w]; if (c >= cout[w] || c > D) continue;
      if (Math.hypot(xc(i2) - a.x, xc(j2) - a.y) > Rlat) continue;
      cout[w] = c; pousse(w);
    }
  }
  let colonise = 0, potentiel = 0, longueur = 0;
  const vol = cell * cell * dz;
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) for (let k = 0; k < nzs; k++) {
    const v = idx(i, j, k), z = -zc(k), r = Math.hypot(xc(i) - a.x, xc(j) - a.y);
    if (Math.hypot(r, z) <= D && r <= Rlat && mats[mat[v]].kind !== "surface") potentiel += vol;
    if (cout[v] === Infinity) continue;
    rld[v] = Math.min(RLD_MAX, RLD0 * acc[v] * Math.pow(g.ess.rac.beta, z * 100) * Math.exp(-cout[v] / lam));
    if (rld[v] < 0.01) { rld[v] = 0; continue; }
    colonise += vol; longueur += rld[v] * 1e4 * vol;
  }
  potentiel = Math.max(potentiel, colonise);
  return { rld, colonise, potentiel, confinement: potentiel > 0 ? 1 - colonise / potentiel : 0, longueur, front: D };
}

// ===== physique/ratios.js =====
/* ============================================================
   RATIO DE CROISSANCE DES ARBRES ISOLÉS (choix de l'hypothèse)
   ============================================================
   Les potentiels de croissance d'OMAG (Cd, Ch) sont des valeurs forestières. Un arbre isolé, éclairé de tous côtés,
   grossit plus vite en diamètre. Chaque option donne les ratios appliqués au diamètre (Rd) et à la hauteur (Rh) ;
   l'option est rappelée par une infobulle (registre des modèles, clé « ratio_<id> »). */
const borne = (v, a, b) => Math.max(a, Math.min(b, v));
const RATIOS = {
  ville: { label: "1 : contrainte portée par l'ICS (défaut)", f: () => ({ Rd: 1, Rh: 1 }) },
  ics:   { label: "1 à 1,8 selon l'ICS",                         f: (ICS) => ({ Rd: 1 + 0.8 * borne((ICS - 0.3) / 0.6, 0, 1), Rh: 1 }) },
  omag:  { label: "1,95 : OMAG agroforestier",                   f: () => ({ Rd: 1.95, Rh: 1.2 }) },
  itree: { label: "2,26 : i-Tree, arbre ouvert / forêt",          f: () => ({ Rd: 2.26, Rh: 1 }) },
  lbc:   { label: "2 : Label bas-carbone, isolé / forêt (G 1 / 0,5)", f: () => ({ Rd: 2.0, Rh: 1 }) },
  lbc_parc: { label: "1,6 : Label bas-carbone, parc / forêt (G 0,8 / 0,5)", f: () => ({ Rd: 1.6, Rh: 1 }) },
};
const ratiosArbre = (mode, ICS) => (RATIOS[mode] || RATIOS.ville).f(ICS);

// ===== physique/retention.js =====
/* ============================================================
   RÉTENTION EN EAU DES SOLS : CAPACITÉ AU CHAMP, POINT DE FLÉTRISSEMENT, RÉSERVE UTILE
   ============================================================
   Trois sources possibles, au choix dans l'outil (scene.sol.reference) :
   - « carsel »   : courbes van Genuchten moyennes par texture (Carsel et Parrish 1988, sols des États-Unis),
                    CC = θ(−33 kPa), PF = θ(−1,5 MPa) ;
   - « bruand25 » : classes de pédotransfert de Bruand, Duval et Cousin (2004), sols de France (base SOLHYDRO),
                    par texture (triangle de l'Aisne) et densité apparente : CC = θ à pF 2,5 (−33 kPa),
                    PF = θ à pF 4,2 (−1,5 MPa) ;
   - « bruand20 » : même source, CC = θ à pF 2,0 (−10 kPa), plus proche de la capacité au champ mesurée au
                    champ dans les sols sableux et limoneux.
   Toute référence peut être remplacée, matériau par matériau, par des valeurs saisies (rapport de sol) :
   scene.sol.manuel[id] = { cc, pf } en m³/m³ du matériau en place (pierres comprises).
   Les courbes van Genuchten utilisées par le bilan sont alors recalées (α et n) pour passer exactement par
   CC et PF ; θs et θr restent ceux de la texture. */

const REFERENCES_SOL = {
  carsel:   { label: "Carsel et Parrish 1988 (moyennes USDA)", psiCC: -0.033 },
  bruand25: { label: "Bruand 2004, CC à pF 2,5 (sols de France)", psiCC: -0.033 },
  bruand20: { label: "Bruand 2004, CC à pF 2,0 (sols de France)", psiCC: -0.010 },
};
const REF_SOL_DEFAUT = "bruand25";

/* Bruand, Duval et Cousin (2004), Étude et Gestion des Sols 11(3), tableau 3 : teneurs en eau volumiques
   (cm³/cm³) par classe de texture du triangle de l'Aisne et densité apparente du matériau.
   [da, θ à pF 2,0, θ à pF 2,5, θ à pF 4,2]. « A » : horizons de surface ; « B » : horizons E, B, C. */
const BRUAND_2004 = {
  A: {
    ALO: [[1.1, .397, .365, .267], [1.3, .389, .356, .258]],
    AL: [[1.3, .336, .308, .195], [1.5, .345, .322, .204]],
    AS: [[1.3, .369, .332, .211]],
    LA: [[1.3, .310, .289, .146], [1.5, .336, .310, .160]],
    LAS: [[1.3, .327, .296, .155], [1.5, .315, .295, .149]],
    LSA: [[1.5, .281, .258, .133]],
    LM: [[1.3, .330, .271, .104], [1.5, .326, .287, .108]],
    LMS: [[1.3, .325, .288, .143], [1.5, .300, .272, .108]],
    LS: [[1.7, .274, .255, .102]],
    SA: [[1.7, .267, .235, .134]],
    SL: [[1.5, .241, .203, .113], [1.7, .230, .181, .081]],
    S: [[1.3, .133, .108, .060], [1.5, .102, .082, .053]],
  },
  B: {
    ALO: [[1.25, .496, .464, .347], [1.35, .418, .392, .314], [1.45, .398, .376, .286], [1.55, .377, .360, .283], [1.65, .328, .315, .259]],
    AL: [[1.35, .352, .322, .226], [1.45, .345, .323, .225], [1.55, .339, .313, .228], [1.65, .335, .315, .231]],
    AS: [[1.55, .341, .314, .231], [1.65, .299, .276, .198], [1.75, .283, .263, .198]],
    A: [[1.65, .337, .315, .230], [1.75, .307, .289, .220]],
    LA: [[1.45, .319, .286, .164], [1.55, .325, .287, .168]],
    LAS: [[1.55, .311, .269, .167], [1.65, .301, .272, .152]],
    LSA: [[1.55, .271, .237, .163], [1.65, .251, .208, .128]],
    LM: [[1.55, .344, .297, .108]],
    LMS: [[1.55, .312, .252, .130]],
    SA: [[1.65, .238, .203, .131]],
    SL: [[1.55, .202, .156, .061]],
    S: [[1.65, .129, .093, .038]],
  },
};
const CLASSES_AISNE = { ALO: "Argile lourde", AL: "Argile limoneuse", AS: "Argile sableuse", A: "Argile", LA: "Limon argileux", LAS: "Limon argilo-sableux", LSA: "Limon sablo-argileux", LM: "Limon moyen", LMS: "Limon moyen sableux", LS: "Limon sableux", SA: "Sable argileux", SL: "Sable limoneux", S: "Sable" };

/* Teneurs de la terre fine (CC, PF) d'une classe à la densité da : interpolation linéaire entre les
   densités du tableau, bornée aux densités extrêmes (pas d'extrapolation). */
function bruandCCPF(classe, hz, da, pf2) {
  const t = (BRUAND_2004[hz] || {})[classe] || BRUAND_2004.A[classe] || BRUAND_2004.B[classe]; if (!t) return null;
  const c = pf2 ? 1 : 2, pick = (r) => ({ cc: r[c], pf: r[3] });
  if (da <= t[0][0]) return pick(t[0]); if (da >= t[t.length - 1][0]) return pick(t[t.length - 1]);
  for (let i = 1; i < t.length; i++) if (da <= t[i][0]) { const a = t[i - 1], b = t[i], w = (da - a[0]) / (b[0] - a[0]); return { cc: a[c] + w * (b[c] - a[c]), pf: a[3] + w * (b[3] - a[3]) }; }
  return pick(t[t.length - 1]);
}

/* Recalage van Genuchten : θr et θs fixés (terre fine), on cherche n (puis α) tels que θ(hcc) = cc et
   θ(hpf) = pf. Pour n donné, α découle de cc ; on ajuste n par dichotomie sur l'écart à pf. */
function recalerVG(tr, ts, cc, pf, hcc, hpf) {
  const trE = Math.min(tr, 0.6 * pf), tsE = Math.max(ts, cc + 0.03);
  const Scc = (cc - trE) / (tsE - trE), Spf = (pf - trE) / (tsE - trE);
  const alphaDe = (n) => { const m = 1 - 1 / n; return Math.pow(Math.pow(Scc, -1 / m) - 1, 1 / n) / hcc; };
  const SpfDe = (n) => { const m = 1 - 1 / n, a = alphaDe(n); return Math.pow(1 + Math.pow(a * hpf, n), -m); };
  let lo = 1.02, hi = 8;
  for (let i = 0; i < 80; i++) { const mid = (lo + hi) / 2; if (SpfDe(mid) > Spf) lo = mid; else hi = mid; }
  const n = (lo + hi) / 2;
  return { tr: trE, ts: tsE, a: alphaDe(n), n };
}

// ===== physique/scene.js =====
/* ============================================================
   SCÈNE : description d'un projet (surface, sous-sol, végétaux)
   ============================================================
   Repère : x vers l'est, y vers le nord, z vers le haut, origine au centre de la scène et au niveau du sol fini.
   Les positions sont en mètres. La grille de surface a une maille « cell » (aussi l'épaisseur des tranches d'air) ;
   le sous-sol est découpé en tranches d'épaisseur « dz » jusqu'à « prof ». */

function sceneVide() {
  return {
    format: "outil-vegetation-scene", version: 1,
    grid: { extent: 8, cell: 0.5, dz: 0.1, prof: 2.0 },
    profil: "remblai_limon", bg: "enrobe", cells: {},
    croissance: { ratio: "ville" },
    sol: { reference: "bruand25", manuel: {} },   // rétention en eau des sols (retention.js)
    fosses: [], compactions: [], arbres: [], arbustes: [],
  };
}
/* Scène d'exemple : un arbre d'alignement 16/18 dans une fosse de 3 × 3 m sous trottoir enrobé, entourage paillé, pied compacté par le chantier. */
function sceneExemple() {
  const s = sceneVide();
  s.fosses.push({ x1: -1.5, y1: -1.5, x2: 1.5, y2: 1.5, prof: 1.25, substrat: "substrat_fosse" });
  paintRect(s, -1, -1, 1, 1, "paill_org");
  paintRect(s, -8, 3, 8, 8, "gazon");
  s.compactions.push({ x1: 1.5, y1: -4, x2: 8, y2: -1.5, z1: 0, z2: 0.75, da: 1.85 });
  s.arbres.push({ x: 0, y: 0, essence: "tilleul_c", mode: "tige", force: "16/18", projection: 0, ICS: 0.7, icsMode: "volume" });
  s.arbres.push({ x: -5, y: 5.5, essence: "erable_ch", mode: "existant", H: 9, fut: 2.5, Dh: 7, circ: 110 });
  s.arbustes.push({ x: 4, y: 5, mode: "conteneur", classe: "100/125" }, { x: 5.5, y: 4.5, mode: "conteneur", classe: "80/100" });
  return s;
}
const cellKey = (s, x, y) => { const E = s.grid.extent, c = s.grid.cell; return `${Math.floor((x + E) / c)}_${Math.floor((y + E) / c)}`; };
const cellCenter = (s, key) => { const [i, j] = key.split("_").map(Number), E = s.grid.extent, c = s.grid.cell; return [-E + (i + 0.5) * c, -E + (j + 0.5) * c]; };
function paintRect(s, x1, y1, x2, y2, surf) {
  const c = s.grid.cell, E = s.grid.extent;
  for (let x = Math.min(x1, x2) + c / 2; x < Math.max(x1, x2); x += c) for (let y = Math.min(y1, y2) + c / 2; y < Math.max(y1, y2); y += c) {
    if (Math.abs(x) > E || Math.abs(y) > E) continue;
    const k = cellKey(s, x, y); if (surf === s.bg) delete s.cells[k]; else s.cells[k] = surf;
  }
}
const surfaceAt = (s, x, y) => s.cells[cellKey(s, x, y)] || s.bg;
const inRect = (r, x, y) => x >= Math.min(r.x1, r.x2) && x <= Math.max(r.x1, r.x2) && y >= Math.min(r.y1, r.y2) && y <= Math.max(r.y1, r.y2);
const fosseAt = (s, x, y) => s.fosses.findIndex((f) => inRect(f, x, y));

/* Géométrie d'un arbre à la date affichée : dimensions à la plantation (standards pépinières ou relevé),
   puis, si « projection » > 0 an, croissance projetée par OMAG (ratio des arbres isolés selon l'hypothèse de la scène). */
function geomArbre(a, s) {
  const ess = essence(a.essence), d0 = dimensionsArbre(a, ess);
  const n = Math.round(a.projection || 0);
  if (n <= 0 || a.mode === "existant") return { ...d0, ess, age: null };
  const circMax = a.mode === "tige" ? forceTige(a.force).cmax : 12;
  const Am = agePlantation(circMax), D0 = d0.dhp || circMax / Math.PI;
  const ICS = a.ICS != null ? a.ICS : 0.7, R = ratiosArbre(s && s.croissance ? s.croissance.ratio : "ville", ICS);
  const pr = projectionOMAG(ess, { H0: d0.H, D0, Am, ICS, Rd: R.Rd, Rh: R.Rh });
  const y = pr.annees[Math.min(n, pr.annees.length) - 1];
  const H = Math.max(d0.H, y.H);
  return { ...d0, H, dhp: y.D, rc: Math.max(d0.rc, diametreHouppier(ess, H) / 2), fut: Math.min(d0.fut + 0.1 * n, Math.max(d0.fut, 0.35 * H)), ess, age: Am + n, Pd: pr.Pd, Ph: pr.Ph };
}
const geomArbuste = (b) => dimensionsArbuste(b);

/* Scène à l'année « y » après l'état saisi : chaque arbre est projeté de y années de plus (OMAG), ses racines aussi.
   Sert à la simulation pluriannuelle du bilan hydrique (même année météo répétée, sans rétroaction du stress). */
function sceneAnnee(s, y) {
  return { ...s, arbres: s.arbres.map((a) => ({ ...a, projection: Math.round(a.projection || 0) + y })) };
}

// ===== physique/soleil.js =====
/* Repris de l'outil UTCI (michael-nha/Outil-UTCI, src/physique/soleil.js, v3.4) sans modification de la physique. */

function sunPos(lat, lon, m, d, hour, tz) {
  const N = doy(m, d), g = 2 * Math.PI / 365 * (N - 1 + (hour - 12) / 24);
  const decl = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
  const eqt = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const tst = hour * 60 + eqt + 4 * lon - 60 * tz, ha = (tst / 4 - 180) * D2R, la = lat * D2R;
  const cz = clamp(Math.sin(la) * Math.sin(decl) + Math.cos(la) * Math.cos(decl) * Math.cos(ha), -1, 1);
  const h = 90 - Math.acos(cz) * R2D;
  let az = Math.atan2(Math.sin(ha), Math.cos(ha) * Math.sin(la) - Math.tan(decl) * Math.cos(la)) * R2D;
  return { h, az: (az + 180) % 360, N };
}
function clearSky(h, N, tau) {
  if (h <= 0) return { DNI: 0, Ddiff: 0 };
  const I0 = 1361 * (1 + 0.033 * Math.cos(2 * Math.PI * N / 365)), sinh = Math.sin(h * D2R);
  const AM = 1 / (sinh + 0.50572 * Math.pow(h + 6.07995, -1.6364)), beam = Math.pow(tau, Math.pow(AM, 0.678));
  return { DNI: Math.round(I0 * beam), Ddiff: Math.round(0.3 * (1 - beam) * I0 * sinh) };
}
function skyTemp(ta, rh, cloud) {
  const ea = rh / 100 * esat(ta), ec = 0.605 + 0.048 * Math.sqrt(Math.max(0, ea));
  const es = clamp(ec + (1 - ec) * cloud, 0, 1);
  return Math.round(((ta + 273.15) * Math.pow(es, 0.25) - 273.15) * 10) / 10;
}
/* profil log de vent : rabat le vent 10 m (entrée UTCI) vers ~2 m (T opérative locale) */
const WIND_ENV = { open: { z0: 0.03, d: 0, label: "Dégagé / parc" }, peri: { z0: 0.25, d: 0.5, label: "Périurbain / bâti bas" }, dense: { z0: 0.8, d: 2.0, label: "Urbain dense" } };
function windProfile(v10, z0, d) {
  const zp = 2 - d, den = Math.log((10 - d) / z0);
  if (zp <= z0 || den <= 0) return { v2: Math.max(0.3, v10 * 0.4), invalid: true }; // 2 m sous la canopée urbaine : profil log non valide
  return { v2: Math.max(0.3, v10 * Math.log(zp / z0) / den), invalid: false };
}

// ===== physique/sols.js =====
/* ============================================================
   MATÉRIAUX DU SOL ET DES REVÊTEMENTS
   ============================================================
   Chaque matériau de sol porte :
   - une densité apparente « da » (g/cm³) de référence ; « daIdeal » et « daRac » : densités idéale et limitante
     pour l'enracinement (USDA-NRCS, Soil Quality Indicators : Bulk Density) ;
   - les paramètres de van Genuchten de la terre fine (θr « tr », θs « ts », α « a » en 1/m, n), valeurs moyennes
     par classe de texture de Carsel et Parrish (1988) ; « fines » : part du volume occupée par la terre fine
     (le reste, pierres ou graves, ne retient pas d'eau) ; « ks » : conductivité à saturation du matériau (mm/h).
   - « aisne », « hz » : classe de texture du triangle de l'Aisne et type d'horizon (A surface, B profond) pour
     les références françaises de rétention (Bruand et al. 2004, voir retention.js) ; « daFine » : densité de la
     terre fine pour les matériaux pierreux.
   Valeurs indicatives par texture, à caler sur des analyses de sol (saisie possible dans l'onglet Bilan hydrique). */

const SOLS = {
  terre_veg:   { label: "Terre végétale",          col: "#6b4f2e", da: 1.30, tr: 0.078, ts: 0.43, a: 3.6, n: 1.56, fines: 1, daIdeal: 1.40, ks: 10,  daRac: 1.60, kind: "sol", aisne: "LAS", hz: "A" },
  terre_pierre:{ label: "Mélange terre-pierre",    col: "#7d6a55", da: 1.80, tr: 0.078, ts: 0.43, a: 3.6, n: 1.56, fines: 0.3, daIdeal: 1.90, ks: 60,  daRac: 2.10, kind: "sol", aisne: "LAS", hz: "A", daFine: 1.30 },
  stockholm:   { label: "Substrat type Stockholm (pierres + biochar)", col: "#4b4038", da: 1.60, tr: 0.078, ts: 0.50, a: 3.6, n: 1.56, fines: 0.3, daIdeal: 1.80, ks: 200, daRac: 2.10, kind: "sol", aisne: "LAS", hz: "A", daFine: 1.30 },
  substrat_fosse: { label: "Substrat de fosse (terre amendée)", col: "#5a4126", da: 1.25, tr: 0.078, ts: 0.46, a: 3.6, n: 1.56, fines: 1, daIdeal: 1.35, ks: 15, daRac: 1.60, kind: "sol", aisne: "LAS", hz: "A" },
  limon:       { label: "Limon",                   col: "#a08463", da: 1.40, tr: 0.067, ts: 0.45, a: 2.0, n: 1.41, fines: 1, daIdeal: 1.40, ks: 4.5,   daRac: 1.65, kind: "sol", aisne: "LM", hz: "B" },
  sable:       { label: "Sable",                   col: "#d8c38e", da: 1.55, tr: 0.045, ts: 0.43, a: 14.5, n: 2.68, fines: 1, daIdeal: 1.60, ks: 120, daRac: 1.80, kind: "sol", aisne: "S", hz: "B" },
  argile:      { label: "Argile",                  col: "#8a6a5a", da: 1.35, tr: 0.068, ts: 0.38, a: 0.8, n: 1.09, fines: 1, daIdeal: 1.10, ks: 0.2,   daRac: 1.47, kind: "sol", aisne: "A", hz: "B" },
  remblai:     { label: "Remblai urbain",          col: "#8d8577", da: 1.70, tr: 0.065, ts: 0.41, a: 7.5, n: 1.89, fines: 0.7, daIdeal: 1.50, ks: 10,  daRac: 1.75, kind: "sol", aisne: "LSA", hz: "B", daFine: 1.60 },
  // couches de structure (sous revêtement) : peu ou pas prospectables
  grave:       { label: "Grave non traitée (fondation)", col: "#9a9a92", da: 2.00, tr: 0.057, ts: 0.41, a: 12.4, n: 2.28, fines: 0.2, daIdeal: 1.80, ks: 100, daRac: 1.90, kind: "structure", aisne: "S", hz: "B", daFine: 1.65 },
  sable_pose:  { label: "Sable / lit de pose",     col: "#cdbb8e", da: 1.60, tr: 0.045, ts: 0.43, a: 14.5, n: 2.68, fines: 1, daIdeal: 1.60, ks: 100, daRac: 1.80, kind: "structure", aisne: "S", hz: "B" },
  // couches de surface
  enrobe:      { label: "Enrobé",                  col: "#3a3d42", kind: "surface", impermeable: true },
  beton:       { label: "Béton",                   col: "#a7a9ac", kind: "surface", impermeable: true },
  paves:       { label: "Pavés",                   col: "#8f8a86", kind: "surface" },
  dalles:      { label: "Dalles",                  col: "#b9b4ad", kind: "surface" },
  stabilise:   { label: "Stabilisé",               col: "#c9b48a", kind: "surface" },
  paill_org:   { label: "Paillage organique (BRF, écorces)", col: "#7a5230", kind: "surface" },
  paill_min:   { label: "Paillage minéral (gravillons)", col: "#b3aca2", kind: "surface" },
};

/* Types de surface peignables : couches depuis la surface (ep en m), coefficient de ruissellement « cr »
   (part de la pluie qui ruisselle, valeurs usuelles d'assainissement), coefficient d'évaporation du sol « ke »
   (part de l'ETP de référence évaporée par un sol humide sous ce revêtement : 1 sol nu, 0 enrobé) et strate
   végétale éventuelle (Kc : coefficient cultural FAO-56, prof : profondeur d'enracinement en m). */
const SURFACES = {
  enrobe:     { label: "Enrobé",                     col: "#3a3d42", cr: 0.95, ke: 0, couches: [{ m: "enrobe", ep: 0.08 }, { m: "grave", ep: 0.35 }] },
  beton:      { label: "Béton",                      col: "#a7a9ac", cr: 0.95, ke: 0, couches: [{ m: "beton", ep: 0.15 }, { m: "grave", ep: 0.25 }] },
  paves:      { label: "Pavés joints sable",         col: "#8f8a86", cr: 0.70, ke: 0.15, couches: [{ m: "paves", ep: 0.10 }, { m: "sable_pose", ep: 0.05 }, { m: "grave", ep: 0.30 }] },
  paves_enh:  { label: "Pavés joints enherbés",      col: "#7f8f6a", cr: 0.45, ke: 0.3, couches: [{ m: "paves", ep: 0.10 }, { m: "terre_pierre", ep: 0.30 }] },
  dalles:     { label: "Dalles sur plots / lit de pose", col: "#b9b4ad", cr: 0.80, ke: 0.1, couches: [{ m: "dalles", ep: 0.08 }, { m: "sable_pose", ep: 0.05 }, { m: "grave", ep: 0.25 }] },
  stabilise:  { label: "Stabilisé",                  col: "#c9b48a", cr: 0.50, ke: 0.4, couches: [{ m: "stabilise", ep: 0.10 }, { m: "grave", ep: 0.20 }] },
  terre_nue:  { label: "Sol nu",                     col: "#6b4f2e", cr: 0.25, ke: 1.0, couches: [] },
  paill_org:  { label: "Paillage organique",         col: "#7a5230", cr: 0.05, ke: 0.25, couches: [{ m: "paill_org", ep: 0.08 }] },
  paill_min:  { label: "Paillage minéral",           col: "#b3aca2", cr: 0.10, ke: 0.35, couches: [{ m: "paill_min", ep: 0.06 }] },
  gazon:      { label: "Gazon",                      col: "#5c8f3a", cr: 0.20, ke: 0, strate: { type: "herbacee", H: 0.08, lai: 2.5, Kc: 0.8, prof: 0.3 }, couches: [{ m: "terre_veg", ep: 0.3 }] },
  prairie:    { label: "Prairie / couvre-sol",       col: "#7ea04a", cr: 0.15, ke: 0, strate: { type: "herbacee", H: 0.40, lai: 3.0, Kc: 0.9, prof: 0.5 }, couches: [{ m: "terre_veg", ep: 0.3 }] },
  massif:     { label: "Massif arbustif bas",        col: "#4e7a3a", cr: 0.10, ke: 0.1, strate: { type: "arbustive", H: 0.8, lai: 3.5, Kc: 0.9, prof: 0.7 }, couches: [{ m: "paill_org", ep: 0.08 }, { m: "terre_veg", ep: 0.4 }] },
};

/* Profils de sol en place (sous la structure de surface), du haut vers le bas, ep en m (la dernière couche va jusqu'au fond). */
const PROFILS = {
  remblai_limon: { label: "Remblai sur limon",        couches: [{ m: "remblai", ep: 0.8 }, { m: "limon", ep: 9 }] },
  remblai_argile:{ label: "Remblai sur argile",       couches: [{ m: "remblai", ep: 0.6 }, { m: "argile", ep: 9 }] },
  limon:         { label: "Limon (sol naturel)",      couches: [{ m: "terre_veg", ep: 0.3 }, { m: "limon", ep: 9 }] },
  sableux:       { label: "Sol sableux",              couches: [{ m: "terre_veg", ep: 0.2 }, { m: "sable", ep: 9 }] },
};

/* Substrats de fosse proposés */
const SUBSTRATS = ["substrat_fosse", "terre_veg", "terre_pierre", "stockholm"];

// ===== physique/voxels.js =====
/* ============================================================
   VOXELISATION DE LA SCÈNE (sous-sol + végétation)
   ============================================================
   Grille nx × ny × nz : maille horizontale = grid.cell. Verticalement, les nzs premières tranches (k = 0 au fond)
   sont le sous-sol, de -prof à 0, d'épaisseur grid.dz (fine, pour les couches de surface) ; au-dessus, l'air
   jusqu'au sommet du plus grand végétal, en tranches d'épaisseur grid.cell.
   Pour chaque voxel : mat (indice dans « mats »), da (densité apparente, sols), lad (densité foliaire m²/m³), own (indice de l'arbre / arbuste). */

const KIND_AIR = "air";
function voxeliser(s) {
  const { extent: E, cell, dz, prof } = s.grid;
  const nx = Math.round(2 * E / cell), ny = nx, nzs = Math.round(prof / dz);
  const arbres = s.arbres.map((a) => geomArbre(a, s)), arbustes = s.arbustes.map(geomArbuste);
  const Htop = Math.max(1, ...arbres.map((g) => g.H), ...arbustes.map((g) => g.H), ...Object.values(SURFACES).map((x) => (x.strate ? x.strate.H : 0)));
  const dza = cell, nza = Math.ceil(Htop / dza) + 1, nz = nzs + nza, N = nx * ny * nz;
  const mats = [{ id: "air", kind: KIND_AIR, label: "Air", col: null }], mIdx = { air: 0 };
  const m = (id, kind, label, col) => { const key = kind + ":" + id; if (mIdx[key] == null) { mIdx[key] = mats.length; mats.push({ id, kind, label, col }); } return mIdx[key]; };
  const mSol = (id) => { const p = SOLS[id]; return m(id, p.kind, p.label, p.col); };
  const mat = new Uint16Array(N), da = new Float32Array(N), lad = new Float32Array(N), own = new Int16Array(N).fill(-1);
  const idx = (i, j, k) => (k * ny + j) * nx + i;
  const xc = (i) => -E + (i + 0.5) * cell;
  const zc = (k) => k < nzs ? -prof + (k + 0.5) * dz : (k - nzs + 0.5) * dza, dzk = (k) => (k < nzs ? dz : dza);
  const profil = (PROFILS[s.profil] || PROFILS.remblai_limon).couches;
  const surfCol = new Array(nx * ny);   // type de surface de chaque colonne (j * nx + i)
  /* ---- sous-sol ---- */
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
    const x = xc(i), y = xc(j), sid = SURFACES[s.cells[`${i}_${j}`]] ? s.cells[`${i}_${j}`] : (SURFACES[s.bg] ? s.bg : "enrobe"), surf = SURFACES[sid];
    surfCol[j * nx + i] = sid;
    const f = s.fosses.find((r) => inRect(r, x, y));
    const comp = s.compactions.filter((r) => inRect(r, x, y));
    // pile de couches de cette colonne, depuis la surface
    let pile;
    if (f) {
      const c0 = surf.couches[0]; pile = [];
      if (c0 && SOLS[c0.m].kind === "surface") pile.push(c0);
      pile.push({ m: SUBSTRATS.includes(f.substrat) ? f.substrat : "substrat_fosse", ep: Math.max(0, f.prof - (pile[0] ? pile[0].ep : 0)) });
      pile.push(...profilSous(profil, f.prof));
    } else pile = [...surf.couches, ...profilSous(profil, surf.couches.reduce((a, c) => a + c.ep, 0))];
    for (let k = 0; k < nzs; k++) {
      const d = -zc(k); let acc = 0, c = pile[pile.length - 1];
      for (const q of pile) { acc += q.ep; if (d < acc) { c = q; break; } }
      const p = SOLS[c.m], v = idx(i, j, k);
      mat[v] = mSol(c.m); da[v] = p.da || 0;
      if (p.kind !== "surface") for (const r of comp) if (d >= r.z1 && d <= r.z2) da[v] = Math.max(da[v], r.da);
    }
    // strate herbacée / arbustive basse portée par la surface
    if (surf.strate && surf.strate.H >= dza * 0.5) {
      const kmax = Math.round(surf.strate.H / dza), mm = m(surf.strate.type, "strate", surf.strate.type === "herbacee" ? "Strate herbacée" : "Strate arbustive basse", surf.col);
      for (let k = nzs; k < nzs + kmax && k < nz; k++) { const v = idx(i, j, k); mat[v] = mm; lad[v] = surf.strate.lai / surf.strate.H; }
    }
  }
  /* ---- arbres : houppier selon le port de l'essence, LAD uniforme répartissant le LAI ---- */
  const mFeu = m("feuillage", "feuillage", "Feuillage", "#3f8f4a"), mTronc = m("tronc", "tronc", "Tronc / charpentières", "#7a5a3c"), mArbu = m("arbuste", "arbuste", "Arbuste", "#5f9e55");
  arbres.forEach((g, t) => {
    const a = s.arbres[t], hc = Math.max(0.1, g.H - g.fut), cells = [];
    for (let k = nzs; k < nz; k++) {
      const z = zc(k); if (z < g.fut || z > g.H) continue;
      const r = g.rc * enveloppe(g.ess.port, (z - g.fut) / hc); if (r <= 0) continue;
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) if (Math.hypot(xc(i) - a.x, xc(j) - a.y) <= Math.max(r, cell * 0.5)) cells.push(idx(i, j, k));
    }
    const vol = cells.length * cell * cell * dza, ladV = vol > 0 ? g.ess.lai * Math.PI * g.rc * g.rc / vol : 0;
    for (const v of cells) { if (mat[v] && own[v] >= 0 && lad[v] > 0) { lad[v] += ladV; continue; } mat[v] = mFeu; lad[v] += ladV; own[v] = t; }
    // tronc (et départ des charpentières dans le bas du houppier)
    const it = Math.floor((a.x + E) / cell), jt = Math.floor((a.y + E) / cell);
    if (it >= 0 && it < nx && jt >= 0 && jt < ny) for (let k = nzs; k < nz && zc(k) < g.fut + 0.4 * hc; k++) { const v = idx(it, jt, k); mat[v] = mTronc; own[v] = t; }
  });
  arbustes.forEach((g, b) => {
    const a = s.arbustes[b];
    for (let k = nzs; k < nz; k++) { const z = zc(k); if (z > g.H) break; const e = 1 - Math.pow((z - g.H / 2) / (g.H / 2), 2); if (e <= 0) continue; const r = g.rc * Math.sqrt(e);
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) if (Math.hypot(xc(i) - a.x, xc(j) - a.y) <= Math.max(r, cell * 0.5)) { const v = idx(i, j, k); if (mat[v] && mats[mat[v]].kind !== "strate") continue; mat[v] = mArbu; lad[v] = 3 / Math.max(0.3, g.H); own[v] = 1000 + b; } }
  });
  return { nx, ny, nz, nzs, cell, dz, dza, E, prof, mat, da, lad, own, mats, surfCol, idx, xc, zc, dzk, arbres, arbustes };
}
/* couches du profil en place situées sous la profondeur d0 */
function profilSous(profil, d0) {
  const out = []; let acc = 0;
  for (const c of profil) { const top = acc, bot = acc + c.ep; acc = bot; if (bot <= d0) continue; out.push({ m: c.m, ep: bot - Math.max(top, d0) }); }
  return out;
}

/* Bilans géométriques par arbre :
   - volume de sol prospectable (m³) : voxels de sol (hors structure et surface) non compactés au-delà du seuil racinaire,
     dans la fosse de l'arbre s'il est planté en fosse, sinon dans un cylindre de rayon = rayon du houppier, jusqu'à 1,5 m ;
   - volume compacté au-delà du seuil dans la même zone ; surface foliaire totale (m²). */
function bilanArbres(s, vx) {
  const { nx, ny, nzs, cell, dz, dza, mat, da, lad, own, mats, idx, xc, zc } = vx, vs = cell * cell * dz, va = cell * cell * dza;
  return s.arbres.map((a, t) => {
    const g = vx.arbres[t], f = s.fosses.find((r) => inRect(r, a.x, a.y));
    let utile = 0, compact = 0, surfF = 0;
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
      const x = xc(i), y = xc(j), dedans = f ? inRect(f, x, y) : Math.hypot(x - a.x, y - a.y) <= g.rc; if (!dedans) continue;
      for (let k = 0; k < nzs; k++) {
        const d = -zc(k); if (d > (f ? f.prof : 1.5)) continue;
        const v = idx(i, j, k), mm = mats[mat[v]]; if (mm.kind !== "sol") continue;
        if (da[v] > SOLS[mm.id].daRac) compact += vs; else utile += vs;
      }
    }
    for (let v = 0; v < own.length; v++) if (own[v] === t) surfF += lad[v] * va;
    return { utile, compact, surfF, fosse: !!f };
  });
}

/* ICS PROVISOIRE À PARTIR DU VOLUME DE SOL (à titre indicatif, en attendant le bilan hydrique de l'étape 2).
   Volume recommandé : 0,6 m³ de sol par m² de projection du houppier ADULTE de l'essence, borné à [10 ; 60] m³.
   ICS = 0,3 + 0,6 × min(1, volume prospectable / volume recommandé) : de 0,3 (pas de sol utile) à 0,9 (volume atteint).
   Le volume prospectable est mesuré sur la scène plantée (sans projection), compaction comprise. */
const VOL_PAR_M2_HOUPPIER = 0.6;
const volumeRecommande = (ess) => Math.max(10, Math.min(60, VOL_PAR_M2_HOUPPIER * Math.PI * (ess.Dh / 2) ** 2));
const icsDepuisVolume = (utile, ess) => 0.3 + 0.6 * Math.min(1, utile / volumeRecommande(ess));
/* Scène prête à dessiner : l'ICS des arbres en mode « volume » est remplacé par l'ICS provisoire.
   Renvoie { scene, ics: [{ ics, utile, vrec } | null par arbre] }. */
function appliquerIcsVolume(s) {
  if (!s.arbres.some((a) => a.icsMode === "volume")) return { scene: s, ics: s.arbres.map(() => null) };
  const s0 = { ...s, arbres: s.arbres.map((a) => ({ ...a, projection: 0 })) }, b = bilanArbres(s0, voxeliser(s0));
  const ics = s.arbres.map((a, t) => { const ess = geomArbre(a, s).ess; return { ics: icsDepuisVolume(b[t].utile, ess), utile: b[t].utile, vrec: volumeRecommande(ess) }; });
  return { scene: { ...s, arbres: s.arbres.map((a, t) => (a.icsMode === "volume" ? { ...a, ICS: ics[t].ics } : a)) }, ics };
}

// ===== ui/Plan2D.jsx =====
/* ---------- plan 2D : édition de la scène ----------
   Outils : select (choisir, déplacer ; fosses et zones compactées : glisser pour déplacer, poignées pour redimensionner), arbre, arbuste, peindre (revêtement), fosse, compaction (rectangles glissés),
   gomme, coupe (place la ligne de coupe). */
function Plan2D({ scene, edit, tool, brush, sel, setSel, coupe, setCoupe, size = 520 }) {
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
    // poignées de redimensionnement de la fosse ou de la zone compactée sélectionnée
    if (tool === "select" && sel && (sel.type === "fosses" || sel.type === "compactions") && scene[sel.type][sel.index]) {
      const [x, y, w, h] = rectPath(scene[sel.type][sel.index]); ctx.fillStyle = "#38bdf8";
      for (const [hx, hy] of [[x, y], [x + w / 2, y], [x + w, y], [x, y + h / 2], [x + w, y + h / 2], [x, y + h], [x + w / 2, y + h], [x + w, y + h]]) ctx.fillRect(hx - 4, hy - 4, 8, 8);
    }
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
  /* poignée (bord ou coin) du rectangle sélectionné sous le pointeur : renvoie les bords à déplacer */
  const poignee = (x, y) => {
    if (!sel || (sel.type !== "fosses" && sel.type !== "compactions")) return null; const r = scene[sel.type][sel.index]; if (!r) return null;
    const tol = 7 / sc, x1 = Math.min(r.x1, r.x2), x2 = Math.max(r.x1, r.x2), y1 = Math.min(r.y1, r.y2), y2 = Math.max(r.y1, r.y2);
    if (x < x1 - tol || x > x2 + tol || y < y1 - tol || y > y2 + tol) return null;
    const ex = Math.abs(x - x1) < tol ? "x1" : Math.abs(x - x2) < tol ? "x2" : null, ey = Math.abs(y - y1) < tol ? "y1" : Math.abs(y - y2) < tol ? "y2" : null;
    return ex || ey ? { ...sel, ex, ey } : null;
  };
  const paint = (x, y, surf) => { if (Math.abs(x) > E || Math.abs(y) > E) return; const k = cellKey(scene, x, y); const cur = scene.cells[k] || scene.bg; if (cur === surf) return; edit((s) => { if (surf === s.bg) delete s.cells[k]; else s.cells[k] = surf; }, false); };
  const down = (e) => {
    const [x, y] = pos(e); e.currentTarget.setPointerCapture(e.pointerId);
    if (tool === "select") {
      const h = poignee(x, y); if (h) { edit(() => {}, true); drag.current = { resize: h }; return; }
      const p = pick(x, y); setSel(p);
      if (p && (p.type === "arbres" || p.type === "arbustes")) { edit(() => {}, true); drag.current = { move: p }; }
      else if (p) { const r = scene[p.type][p.index]; edit(() => {}, true); drag.current = { moveRect: p, dx: x - r.x1, dy: y - r.y1, w: r.x2 - r.x1, h: r.y2 - r.y1 }; }
      return;
    }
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
    else if (drag.current.resize) { const h = drag.current.resize; edit((s) => { const r = s[h.type][h.index], cl = (v) => Math.max(-E, Math.min(E, snap(v)));
      r.x1 = Math.min(r.x1, r.x2); r.x2 = Math.max(r.x1, r.x2); r.y1 = Math.min(r.y1, r.y2); r.y2 = Math.max(r.y1, r.y2);
      if (h.ex === "x1") r.x1 = Math.min(cl(x), r.x2 - cell); if (h.ex === "x2") r.x2 = Math.max(cl(x), r.x1 + cell);
      if (h.ey === "y1") r.y1 = Math.min(cl(y), r.y2 - cell); if (h.ey === "y2") r.y2 = Math.max(cl(y), r.y1 + cell); }, false); }
    else if (drag.current.moveRect) { const d = drag.current, p = d.moveRect; edit((s) => { const r = s[p.type][p.index], nx1 = Math.max(-E, Math.min(E - d.w, snap(x - d.dx))), ny1 = Math.max(-E, Math.min(E - d.h, snap(y - d.dy))); r.x1 = nx1; r.x2 = nx1 + d.w; r.y1 = ny1; r.y2 = ny1 + d.h; }, false); }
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

// ===== ui/VuesVoxels.jsx =====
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
function Coupe({ vx, coupe, width = 520, height = 300 }) {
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
function Vue3D({ vx, coupe, ecorche, size = 520 }) {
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

// ===== ui/composants.jsx =====
/* ---------- éléments d'interface (repris du style de l'outil UTCI) ---------- */
const card = "rounded-lg border border-slate-700/70 bg-slate-900/60";
const lbl = "text-[11px] uppercase tracking-wider text-slate-400";
const mono = "font-mono tabular-nums";
/* Classes Tailwind à valeurs libres, absentes du Tailwind précompilé d'un artifact Claude : règles injectées par App. */
const ARB_CSS = String.raw`.text-\[10px\]{font-size:10px;line-height:1.35}.text-\[11px\]{font-size:11px;line-height:1.4}.text-\[12px\]{font-size:12px;line-height:1.4}.num-in::-webkit-inner-spin-button,.num-in::-webkit-outer-spin-button{-webkit-appearance:none;margin:0}.num-in{-moz-appearance:textfield}`;

const fmt = (v, d = 1) => (v == null || isNaN(v) ? "—" : v.toFixed(d).replace(".", ","));
function Help({ children }) { return <div className="text-[10px] text-amber-300/85 leading-snug mb-1.5">{children}</div>; }
function Row({ label, children, info }) {
  return <div className="flex items-center justify-between gap-2 py-0.5"><span className={lbl + " flex items-center gap-1"}>{label}{info && <InfoModele id={info} />}</span><div className="flex items-center gap-1">{children}</div></div>;
}
function NumIn({ v, set, step = 1, w = "w-16", min, max, disabled }) {
  return <input type="number" disabled={disabled} value={v == null ? "" : v} step={step} min={min} max={max}
    onChange={(e) => { let x = parseFloat(e.target.value); if (!isNaN(x)) { if (min != null) x = Math.max(min, x); if (max != null) x = Math.min(max, x); set(x); } }}
    className={`${w} ${mono} num-in rounded bg-slate-800 border border-slate-600 px-1 py-0.5 text-right text-slate-100 text-sm ${disabled ? "opacity-40" : ""}`} />;
}
function Sel({ v, set, opts, w = 180 }) {
  return <select value={v} onChange={(e) => set(e.target.value)} style={{ maxWidth: w }} className="rounded bg-slate-800 border border-slate-600 px-1 py-0.5 text-slate-100 text-xs">
    {opts.map(([k, t]) => <option key={k} value={k}>{t}</option>)}
  </select>;
}
function Seg({ opts, v, set }) {
  return <div className="flex gap-1 flex-wrap">{opts.map(([k, t]) => <button key={k} onClick={() => set(k)} className={`text-xs px-2 py-0.5 rounded ${v === k ? "bg-slate-700 text-slate-100" : "text-slate-400"}`}>{t}</button>)}</div>;
}
function Stat({ label, value, unit, info }) {
  return <div className={card + " px-2 py-1.5"}>
    <div className={lbl + " flex items-center gap-1"}>{label}{info && <InfoModele id={info} />}</div>
    <div className={mono + " text-base text-slate-100"}>{value}<span className="text-[10px] text-slate-500 ml-1">{unit}</span></div>
  </div>;
}

/* Infobulle d'un modèle (règle du projet) : pourquoi ce choix, source, limites. Survol ou clic. */
function InfoModele({ id }) {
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
