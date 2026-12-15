import React, { useMemo, useState } from "react";
import { ESSENCES, PORTS, essence } from "../physique/essences.js";
import { CLASSES_ARBUSTE, CLASSES_CEPEE, FORCES_TIGE } from "../physique/pepiniere.js";
import { cellCenter, cellKey, geomArbuste, paintRect } from "../physique/scene.js";
import { PROFILS, SOLS, SUBSTRATS, SURFACES } from "../physique/sols.js";
import { RATIOS } from "../physique/ratios.js";
import { appliquerIcsVolume, bilanArbres, voxeliser } from "../physique/voxels.js";
import { Plan2D } from "../ui/Plan2D.jsx";
import { Coupe, Vue3D } from "../ui/VuesVoxels.jsx";
import { Help, InfoModele, NumIn, Row, Seg, Sel, Stat, card, fmt, lbl } from "../ui/composants.jsx";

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

export function SceneTab({ scene, edit, undo, canUndo }) {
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
