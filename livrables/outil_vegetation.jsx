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
  const tabs = [["scene", "Scène"], ["essences", "Essences"], ["modeles", "Modèles"]];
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
  select: "Clique sur un élément pour le modifier à droite. Glisse un arbre ou un arbuste pour le déplacer.",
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
   puis, si « projection » > 0 an, croissance projetée par OMAG. */
function geomArbre(a) {
  const ess = essence(a.essence), d0 = dimensionsArbre(a, ess);
  const n = Math.round(a.projection || 0);
  if (n <= 0 || a.mode === "existant") return { ...d0, ess, age: null };
  const circMax = a.mode === "tige" ? forceTige(a.force).cmax : 12;
  const Am = agePlantation(circMax), D0 = d0.dhp || circMax / Math.PI;
  const pr = projectionOMAG(ess, { H0: d0.H, D0, Am, ICS: a.ICS != null ? a.ICS : 0.7 });
  const y = pr.annees[Math.min(n, pr.annees.length) - 1];
  const H = Math.max(d0.H, y.H);
  return { ...d0, H, dhp: y.D, rc: Math.max(d0.rc, diametreHouppier(ess, H) / 2), fut: Math.min(d0.fut + 0.1 * n, Math.max(d0.fut, 0.35 * H)), ess, age: Am + n, Pd: pr.Pd, Ph: pr.Ph };
}
const geomArbuste = (b) => dimensionsArbuste(b);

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
   Chaque matériau de sol porte une densité apparente « da » (g/cm³) de référence et des propriétés
   hydriques INDICATIVES par classe de texture (teneurs en eau volumiques à la capacité au champ « tfc »
   et au point de flétrissement « tpf », conductivité à saturation « ks » en mm/h). Elles servent à
   l'étape 2 (bilan hydrique) et seront calées sur la littérature et les mesures (Coolveg, thèse ET).
   « daRac » : densité apparente au-delà de laquelle l'enracinement est fortement freiné. */

const SOLS = {
  terre_veg:   { label: "Terre végétale",          col: "#6b4f2e", da: 1.30, tfc: 0.30, tpf: 0.13, ks: 15,  daRac: 1.60, kind: "sol" },
  terre_pierre:{ label: "Mélange terre-pierre",    col: "#7d6a55", da: 1.80, tfc: 0.15, tpf: 0.06, ks: 60,  daRac: 2.10, kind: "sol" },
  stockholm:   { label: "Substrat type Stockholm (pierres + biochar)", col: "#4b4038", da: 1.60, tfc: 0.20, tpf: 0.07, ks: 200, daRac: 2.10, kind: "sol" },
  substrat_fosse: { label: "Substrat de fosse (terre amendée)", col: "#5a4126", da: 1.25, tfc: 0.32, tpf: 0.12, ks: 25, daRac: 1.60, kind: "sol" },
  limon:       { label: "Limon",                   col: "#a08463", da: 1.40, tfc: 0.33, tpf: 0.13, ks: 7,   daRac: 1.65, kind: "sol" },
  sable:       { label: "Sable",                   col: "#d8c38e", da: 1.55, tfc: 0.10, tpf: 0.04, ks: 120, daRac: 1.80, kind: "sol" },
  argile:      { label: "Argile",                  col: "#8a6a5a", da: 1.35, tfc: 0.40, tpf: 0.25, ks: 1,   daRac: 1.47, kind: "sol" },
  remblai:     { label: "Remblai urbain",          col: "#8d8577", da: 1.70, tfc: 0.18, tpf: 0.08, ks: 10,  daRac: 1.75, kind: "sol" },
  // couches de structure (sous revêtement) : peu ou pas prospectables
  grave:       { label: "Grave non traitée (fondation)", col: "#9a9a92", da: 2.00, tfc: 0.08, tpf: 0.03, ks: 100, daRac: 1.90, kind: "structure" },
  sable_pose:  { label: "Sable / lit de pose",     col: "#cdbb8e", da: 1.60, tfc: 0.10, tpf: 0.04, ks: 100, daRac: 1.80, kind: "structure" },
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
   (part de la pluie qui ruisselle, valeurs usuelles d'assainissement) et strate végétale éventuelle. */
const SURFACES = {
  enrobe:     { label: "Enrobé",                     col: "#3a3d42", cr: 0.95, couches: [{ m: "enrobe", ep: 0.08 }, { m: "grave", ep: 0.35 }] },
  beton:      { label: "Béton",                      col: "#a7a9ac", cr: 0.95, couches: [{ m: "beton", ep: 0.15 }, { m: "grave", ep: 0.25 }] },
  paves:      { label: "Pavés joints sable",         col: "#8f8a86", cr: 0.70, couches: [{ m: "paves", ep: 0.10 }, { m: "sable_pose", ep: 0.05 }, { m: "grave", ep: 0.30 }] },
  paves_enh:  { label: "Pavés joints enherbés",      col: "#7f8f6a", cr: 0.45, couches: [{ m: "paves", ep: 0.10 }, { m: "terre_pierre", ep: 0.30 }] },
  dalles:     { label: "Dalles sur plots / lit de pose", col: "#b9b4ad", cr: 0.80, couches: [{ m: "dalles", ep: 0.08 }, { m: "sable_pose", ep: 0.05 }, { m: "grave", ep: 0.25 }] },
  stabilise:  { label: "Stabilisé",                  col: "#c9b48a", cr: 0.50, couches: [{ m: "stabilise", ep: 0.10 }, { m: "grave", ep: 0.20 }] },
  terre_nue:  { label: "Sol nu",                     col: "#6b4f2e", cr: 0.25, couches: [] },
  paill_org:  { label: "Paillage organique",         col: "#7a5230", cr: 0.05, couches: [{ m: "paill_org", ep: 0.08 }] },
  paill_min:  { label: "Paillage minéral",           col: "#b3aca2", cr: 0.10, couches: [{ m: "paill_min", ep: 0.06 }] },
  gazon:      { label: "Gazon",                      col: "#5c8f3a", cr: 0.20, strate: { type: "herbacee", H: 0.08, lai: 2.5 }, couches: [{ m: "terre_veg", ep: 0.3 }] },
  prairie:    { label: "Prairie / couvre-sol",       col: "#7ea04a", cr: 0.15, strate: { type: "herbacee", H: 0.40, lai: 3.0 }, couches: [{ m: "terre_veg", ep: 0.3 }] },
  massif:     { label: "Massif arbustif bas",        col: "#4e7a3a", cr: 0.10, strate: { type: "arbustive", H: 0.8, lai: 3.5 }, couches: [{ m: "paill_org", ep: 0.08 }, { m: "terre_veg", ep: 0.4 }] },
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
  const arbres = s.arbres.map(geomArbre), arbustes = s.arbustes.map(geomArbuste);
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
  const ics = s.arbres.map((a, t) => { const ess = geomArbre(a).ess; return { ics: icsDepuisVolume(b[t].utile, ess), utile: b[t].utile, vrec: volumeRecommande(ess) }; });
  return { scene: { ...s, arbres: s.arbres.map((a, t) => (a.icsMode === "volume" ? { ...a, ICS: ics[t].ics } : a)) }, ics };
}

// ===== ui/Plan2D.jsx =====
/* ---------- plan 2D : édition de la scène ----------
   Outils : select (choisir, déplacer), arbre, arbuste, peindre (revêtement), fosse, compaction (rectangles glissés),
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
    scene.arbres.forEach((a, i) => veg(a.x, a.y, geomArbre(a).rc, "#22c55e", "A" + (i + 1), isSel("arbres", i)));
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
