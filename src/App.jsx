import React, { useEffect, useState } from "react";
import { EssencesTab } from "./onglets/EssencesTab.jsx";
import { HydroTab } from "./onglets/HydroTab.jsx";
import { ModelesTab } from "./onglets/ModelesTab.jsx";
import { SceneTab } from "./onglets/SceneTab.jsx";
import { sceneExemple, sceneVide } from "./physique/scene.js";
import { ARB_CSS } from "./ui/composants.jsx";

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
