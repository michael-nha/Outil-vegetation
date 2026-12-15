import React, { useMemo, useState } from "react";
import { simulerSaison } from "../physique/bilan.js";
import { lireEPWHydro, meteoIntegree } from "../physique/climat.js";
import { psiDeTheta, retentionMateriau } from "../physique/hydro_sol.js";
import { CLASSES_AISNE, REFERENCES_SOL, REF_SOL_DEFAUT } from "../physique/retention.js";
import { SOLS } from "../physique/sols.js";
import { appliquerIcsVolume, voxeliser } from "../physique/voxels.js";
import { sceneAnnee } from "../physique/scene.js";
import { Help, InfoModele, NumIn, Row, Sel, card, fmt, lbl, mono } from "../ui/composants.jsx";

const MOIS = ["janv.", "févr.", "mars", "avril", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
const COUL = ["#38bdf8", "#f59e0b", "#a78bfa", "#f472b6", "#34d399", "#fb7185"];

/* Onglet « Bilan hydrique » : simulation saisonnière (étapes 2 et 3) */
export function HydroTab({ scene, edit }) {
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
