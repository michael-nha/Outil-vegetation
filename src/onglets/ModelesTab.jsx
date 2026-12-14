import React from "react";
import { MODELES } from "../physique/modeles.js";
import { card, lbl } from "../ui/composants.jsx";

/* Liste des modèles utilisés : la même information que les infobulles, en un seul endroit */
export function ModelesTab() {
  return <div className="p-3" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(360px, 1fr))", gap: 12 }}>
    {Object.entries(MODELES).map(([k, m]) => <div key={k} className={card + " p-3"}>
      <div className="text-sm text-slate-100 font-semibold mb-1">{m.titre}</div>
      <div className={lbl + " text-emerald-300"}>Pourquoi ce choix</div><p className="text-xs text-slate-300 mb-2">{m.pourquoi}</p>
      <div className={lbl + " text-sky-300"}>Source</div><p className="text-xs text-slate-300 mb-2">{m.source}</p>
      <div className={lbl + " text-amber-300"}>Limites</div><p className="text-xs text-slate-300">{m.limites}</p>
    </div>)}
  </div>;
}
