import React, { useMemo, useState } from "react";
import { simulerSaison } from "../physique/bilan.js";
import { lireEPWHydro, meteoIntegree } from "../physique/climat.js";
import { retentionMateriau } from "../physique/hydro_sol.js";
import { CLASSES_AISNE, REFERENCES_SOL, REF_SOL_DEFAUT } from "../physique/retention.js";
import { SOLS } from "../physique/sols.js";
import { appliquerIcsVolume, voxeliser } from "../physique/voxels.js";
import { Help, InfoModele, NumIn, Row, Sel, card, fmt, lbl, mono } from "../ui/composants.jsx";

const MOIS = ["janv.", "févr.", "mars", "avril", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
const COUL = ["#38bdf8", "#f59e0b", "#a78bfa", "#f472b6", "#34d399", "#fb7185"];

/* Onglet « Bilan hydrique » : simulation saisonnière (étapes 2 et 3) */
export function HydroTab({ scene, edit }) {
  const [met, setMet] = useState(() => meteoIntegree()), [msg, setMsg] = useState("");
  const [opt, setOpt] = useState({ debut: { m: 4, d: 1 }, fin: { m: 9, d: 30 }, reserveInit: 1, arrosage: 0 });
  const [res, setRes] = useState(null), [enCours, setEnCours] = useState(false), [sel, setSel] = useState(0), [jourVu, setJourVu] = useState(null);
  const prep = useMemo(() => { const sc = appliquerIcsVolume(scene).scene; return { sc, vx: voxeliser(sc) }; }, [scene]);
  const lancer = () => {
    setEnCours(true); setMsg("");
    setTimeout(() => { const t0 = performance.now(); try { const r = simulerSaison(prep.sc, prep.vx, met, opt); r.duree = (performance.now() - t0) / 1000; r.vx = prep.vx; r.scene = prep.sc; setRes(r); setJourVu(Math.floor(r.jours.length * 0.6)); setSel(0); } catch (e) { setMsg("Erreur de calcul : " + e.message); } setEnCours(false); }, 30);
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
      </div>
      <SolsRetention scene={scene} edit={edit} vx={prep.vx} />
      <div className={card + " p-2"}>
        <div className={lbl + " mb-1 flex items-center gap-1"}>Fosses <InfoModele id="impluvium" /></div>
        {scene.fosses.length === 0 && <Help>Aucune fosse dans la scène.</Help>}
        {scene.fosses.map((f, i) => <div key={i} className="mb-1">
          <Row label={`F${i + 1} : impluvium (m²)`}><NumIn v={f.impluvium || 0} step={5} min={0} max={2000} set={(v) => edit((s) => { s.fosses[i].impluvium = v; })} /></Row>
          <label className="flex items-center gap-2 text-[11px] text-slate-300"><input type="checkbox" checked={!!f.paroi} onChange={(e) => edit((s) => { s.fosses[i].paroi = e.target.checked; })} />parois étanches aux racines</label>
        </div>)}
      </div>
      <button onClick={lancer} disabled={enCours} className={`text-sm px-3 py-2 rounded border ${enCours ? "border-slate-700 text-slate-500" : "bg-emerald-500/20 border-emerald-500 text-emerald-100"}`}>{enCours ? "Calcul en cours…" : "Lancer la simulation"}</button>
      {msg && <div className="text-[11px] text-rose-300">{msg}</div>}
      {res && <div className="text-[10px] text-slate-500">Calcul en {fmt(res.duree, 1)} s · {res.jours.length} jours. Relancer après toute modification de la scène.</div>}
    </div>
    <div className="flex flex-col gap-2" style={{ minWidth: 0 }}>
      {!res && <div className={card + " p-4 text-sm text-slate-400"}>Règle la période, l'impluvium des fosses et l'arrosage, puis lance la simulation. Le calcul suit, heure par heure, l'eau de chaque voxel de sol, les racines et l'état hydrique de chaque arbre.</div>}
      {res && <Resultats res={res} sel={sel} setSel={setSel} jourVu={jourVu} setJourVu={setJourVu} />}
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

function Resultats({ res, sel, setSel, jourVu, setJourVu }) {
  const b = res.bil, dS = b.stockFin - b.stockDebut, sc = res.scene;
  return <>
    <div className={card + " p-2"}>
      <div className={lbl + " mb-1"}>Arbres : bilan de la saison</div>
      <table className="w-full text-[11px] text-slate-300">
        <thead><tr className="text-slate-500 text-left"><th>#</th><th>Essence</th>
          <th className="text-right">ETP (L)</th><th className="text-right">ETR (L)</th><th className="text-right">ETP / ETR (mm)</th>
          <th className="text-right"><span className="inline-flex items-center gap-1">ETR/ETP <InfoModele id="stress" /></span></th>
          <th className="text-right">Stress cumulé (j)</th><th className="text-right">Jours ETR/ETP &lt; 0,5</th>
          <th className="text-right"><span className="inline-flex items-center gap-1">ψ feuille min (MPa) <InfoModele id="sureau" /></span></th><th className="text-right">Cavitation max</th>
          <th className="text-right"><span className="inline-flex items-center gap-1">Sol colonisé (m³) <InfoModele id="racines" /></span></th><th className="text-right">Confinement</th></tr></thead>
        <tbody>{res.arbres.map((a, i) => { const c = a.cumul, e = res.vx.arbres[i].ess; return <tr key={i} onClick={() => setSel(i)} className={`cursor-pointer ${sel === i ? "text-sky-200 bg-sky-500/10" : ""}`}>
          <td style={{ color: COUL[i % COUL.length] }}>A{i + 1}</td><td>{e.nom}</td>
          <td className="text-right">{fmt(c.ETP, 0)}</td><td className="text-right">{fmt(c.ETR, 0)}</td><td className="text-right">{fmt(c.mmETP, 0)} / {fmt(c.mmETR, 0)}</td>
          <td className="text-right">{fmt(c.ratio, 2)}</td><td className="text-right">{fmt(c.stress, 0)}</td><td className="text-right">{c.joursStress}</td>
          <td className="text-right">{fmt(c.psiMin, 2)}</td><td className={`text-right ${c.PLCmax > 0.5 ? "text-rose-300" : ""}`}>{fmt(c.PLCmax * 100, 0)} %</td>
          <td className="text-right">{fmt(a.racines.colonise, 1)}</td><td className="text-right">{fmt(a.racines.confinement * 100, 0)} %</td></tr>; })}
          {res.strate.aire > 0 && <tr className="text-slate-400"><td>—</td><td>Strate basse ({fmt(res.strate.aire, 0)} m²)</td><td className="text-right">{fmt(res.strate.ETP * 1000, 0)}</td><td className="text-right">{fmt(res.strate.ETR * 1000, 0)}</td><td className="text-right">{fmt(res.strate.mmETP, 0)} / {fmt(res.strate.mmETR, 0)}</td><td className="text-right">{fmt(res.strate.ratio, 2)}</td><td colSpan={6} /></tr>}
        </tbody>
      </table>
      <div className="text-[10px] text-slate-500 mt-1">mm rapportés à la projection du houppier. Stress cumulé = somme des (1 − ETR/ETP) des jours feuillés. Cavitation : perte de conductance du xylème ; au-delà de 50 % (résineux) à 88 % (feuillus), risque de mortalité.</div>
    </div>
    <div className={card + " p-2"}>
      <div className="flex items-center gap-2 mb-1"><span className={lbl}>ETR/ETP journalier</span><InfoModele id="stress" /><span className="text-[10px] text-slate-500">pluie journalière en barres bleues (axe de droite, mm/j)</span></div>
      <Courbes res={res} jourVu={jourVu} />
    </div>
    <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(0,1fr)", gap: 8 }}>
      <div className={card + " p-2"}>
        <div className="flex items-center gap-2 mb-1"><span className={lbl}>Arbre A{sel + 1} : potentiels et cavitation</span><InfoModele id="sureau" /></div>
        <Potentiels a={res.arbres[sel]} jours={res.jours} ess={res.vx.arbres[sel].ess} />
      </div>
      <div className={card + " p-2"}>
        <div className="flex items-center gap-2 mb-1"><span className={lbl}>Humidité du sol et racines, coupe par A{sel + 1}</span><InfoModele id="solHydro" /></div>
        <input type="range" min={0} max={res.jours.length - 1} value={jourVu} onChange={(e) => setJourVu(+e.target.value)} className="w-full" />
        <div className="text-[10px] text-slate-400 mb-1">{res.jours[jourVu].d} {MOIS[res.jours[jourVu].m - 1]} · réserve utile relative (0 = point de flétrissement, 1 = capacité au champ) · points blancs : racines de A{sel + 1}</div>
        <CarteSol res={res} t={sel} jour={jourVu} y={sc.arbres[sel].y} />
      </div>
    </div>
    <div className={card + " p-2"}>
      <div className={lbl + " mb-1"}>Bilan d'eau de la scène (m³)</div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(5, minmax(0,1fr))", gap: 4 }} className={"text-[11px] text-slate-300 " + mono}>
        <span>Pluie {fmt(b.pluie)}</span><span>Impluvium {fmt(b.impluvium)}</span><span>Arrosage {fmt(b.arrosage)}</span><span>Ruissellé {fmt(b.ruissellement)}</span><span>Infiltré {fmt(b.infiltration)}</span>
        <span>Drainé {fmt(b.drainage)}</span><span>Évaporé {fmt(b.evaporation)}</span><span>Strate basse {fmt(b.strate)}</span><span>Arbres {fmt(b.transpiration)}</span><span>Δ stock {fmt(dS)}</span>
      </div>
      <div className="text-[10px] text-slate-500 mt-1">Contrôle : infiltré − drainé − évaporé − strate − arbres = Δ stock ({fmt(b.infiltration - b.drainage - b.evaporation - b.strate - b.transpiration - dS, 3)} m³ d'écart).</div>
    </div>
  </>;
}

function Courbes({ res, jourVu }) {
  const W = 900, H = 220, n = res.jours.length, X = (i) => 36 + i / Math.max(1, n - 1) * (W - 84), Y = (v) => 10 + (1 - v) * (H - 40);
  // pluie journalière en barres, axe de droite (mm/jour) : bas du graphique jusqu'à 45 % de sa hauteur
  const pmax = Math.ceil(Math.max(10, ...res.jours.map((j) => j.P)) / 10) * 10, hP = (H - 40) * 0.45, YP = (p) => H - 30 - p / pmax * hP;
  const ligne = (vals) => vals.map((v, i) => (v == null ? null : `${X(i)},${Y(Math.max(0, Math.min(1, v)))}`)).filter(Boolean).join(" ");
  return <svg width="100%" viewBox={`0 0 ${W} ${H}`} data-testid="courbe-etr">
    <rect x="0" y="0" width={W} height={H} fill="#0b1220" rx="6" />
    {res.jours.map((j, i) => j.P > 0 && <rect key={i} x={X(i) - 1.5} y={YP(j.P)} width="3" height={H - 30 - YP(j.P)} fill="#1d4ed8" opacity="0.7" />)}
    <line x1={W - 44} x2={W - 44} y1={YP(pmax)} y2={H - 30} stroke="#1d4ed8" />
    {[0, pmax / 2, pmax].map((p) => <g key={"p" + p}><line x1={W - 44} x2={W - 40} y1={YP(p)} y2={YP(p)} stroke="#60a5fa" /><text x={W - 37} y={YP(p) + 3} fill="#60a5fa" fontSize="10">{p}</text></g>)}
    <text x={W - 6} y={YP(pmax) - 6} fill="#60a5fa" fontSize="10" textAnchor="end">pluie mm/j</text>
    {[0, 0.5, 1].map((v) => <g key={v}><line x1="36" x2={W - 48} y1={Y(v)} y2={Y(v)} stroke="#334155" strokeDasharray="3 3" /><text x="30" y={Y(v) + 3} fill="#94a3b8" fontSize="10" textAnchor="end">{String(v).replace(".", ",")}</text></g>)}
    {res.strate.aire > 0 && <polyline fill="none" stroke="#84cc16" strokeWidth="1.5" strokeDasharray="4 3" points={ligne(res.jours.map((j) => j.sRatio))} />}
    {res.arbres.map((a, t) => <polyline key={t} fill="none" stroke={COUL[t % COUL.length]} strokeWidth="2" points={ligne(a.jours.map((J) => (J.feuilles ? J.ratio : null)))} />)}
    {jourVu != null && <line x1={X(jourVu)} x2={X(jourVu)} y1="8" y2={H - 28} stroke="#e879f9" />}
    {res.jours.map((j, i) => j.d === 1 && <text key={"m" + i} x={X(i)} y={H - 12} fill="#94a3b8" fontSize="10">{MOIS[j.m - 1]}</text>)}
    {res.strate.aire > 0 && <text x={W - 50} y="20" fill="#84cc16" fontSize="10" textAnchor="end">strate basse (tirets)</text>}
  </svg>;
}

function Potentiels({ a, jours, ess }) {
  const W = 440, H = 200, n = jours.length, X = (i) => 34 + i / Math.max(1, n - 1) * (W - 70), pmin = Math.min(ess.hyd.P50 - 1, ...a.jours.map((J) => J.psiMin)), Y = (v) => 10 + v / pmin * (H - 40), Yp = (v) => 10 + (1 - v) * (H - 40);
  const pts = (f) => a.jours.map((J, i) => (f(J) == null ? null : `${X(i)},${Y(f(J))}`)).filter(Boolean).join(" ");
  return <svg width="100%" viewBox={`0 0 ${W} ${H}`} data-testid="courbe-psi">
    <rect x="0" y="0" width={W} height={H} fill="#0b1220" rx="6" />
    <line x1="34" x2={W - 36} y1={Y(ess.hyd.P50)} y2={Y(ess.hyd.P50)} stroke="#f43f5e" strokeDasharray="4 3" /><text x={W - 38} y={Y(ess.hyd.P50) - 3} fill="#f43f5e" fontSize="9" textAnchor="end">P50 {fmt(ess.hyd.P50)} MPa</text>
    <polyline fill="none" stroke="#38bdf8" strokeWidth="1.5" points={pts((J) => J.psiPd)} />
    <polyline fill="none" stroke="#f59e0b" strokeWidth="1.5" points={pts((J) => (J.feuilles ? J.psiMin : null))} />
    <polyline fill="none" stroke="#f43f5e" strokeWidth="2" points={a.jours.map((J, i) => `${X(i)},${Yp(J.PLC)}`).join(" ")} />
    {[0, Math.round(pmin / 2), Math.round(pmin)].map((v) => <text key={v} x="30" y={Y(v) + 3} fill="#94a3b8" fontSize="9" textAnchor="end">{v}</text>)}
    <text x={W - 4} y={Yp(1) + 8} fill="#f43f5e" fontSize="9" textAnchor="end">100 %</text><text x={W - 4} y={Yp(0)} fill="#f43f5e" fontSize="9" textAnchor="end">0 %</text>
    <text x="38" y={H - 8} fill="#38bdf8" fontSize="9">ψ de base (aube)</text><text x="140" y={H - 8} fill="#f59e0b" fontSize="9">ψ feuille minimal</text><text x="245" y={H - 8} fill="#f43f5e" fontSize="9">cavitation (axe de droite)</text>
  </svg>;
}

function CarteSol({ res, t, jour, y }) {
  const ref = React.useRef(null), vx = res.vx, W = 440, Hc = 200;
  React.useEffect(() => {
    const ctx = ref.current.getContext("2d"), { nx, ny, nzs, cell, E, prof, idx } = vx, j = Math.max(0, Math.min(ny - 1, Math.floor((y + E) / cell)));
    const sx = W / nx, sz = (Hc - 10) / nzs, carte = res.cartes[Math.min(jour, res.cartes.length - 1)], rld = res.arbres[t].rld;
    ctx.fillStyle = "#0b1220"; ctx.fillRect(0, 0, W, Hc);
    for (let i = 0; i < nx; i++) for (let k = 0; k < nzs; k++) {
      const v = idx(i, j, k), m = vx.mats[vx.mat[v]], yy = (nzs - 1 - k) * sz;
      if (m.kind === "surface") { ctx.fillStyle = m.col; ctx.fillRect(i * sx, yy, sx + 0.5, sz + 0.5); continue; }
      const r = carte ? carte[v] / 255 : 0; ctx.fillStyle = `rgb(${Math.round(150 - 120 * r)},${Math.round(110 - 20 * r)},${Math.round(60 + 170 * r)})`; ctx.fillRect(i * sx, yy, sx + 0.5, sz + 0.5);
      if (rld[v] > 0) { ctx.fillStyle = `rgba(255,255,255,${Math.min(0.9, 0.2 + rld[v] / 2)})`; ctx.beginPath(); ctx.arc(i * sx + sx / 2, yy + sz / 2, Math.min(sx, sz) * 0.3, 0, 7); ctx.fill(); }
    }
    ctx.fillStyle = "#94a3b8"; ctx.font = "10px ui-sans-serif"; ctx.fillText(`profondeur ${String(prof).replace(".", ",")} m`, 4, Hc - 2);
  });
  return <canvas ref={ref} width={W} height={Hc} className="rounded border border-slate-700 w-full" data-testid="carte-sol" />;
}
