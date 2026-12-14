// Génère src/physique/meteo_paris.js (météo horaire intégrée) à partir de data/meteo/Paris.MontSouris_2025-26_reel.epw.
// Usage : node scripts/meteo_integree.mjs
import fs from "node:fs";
const L = fs.readFileSync("data/meteo/Paris.MontSouris_2025-26_reel.epw", "utf8").split(/\r?\n/), loc = L[0].split(",");
const rows = [];
for (let i = 8; i < L.length; i++) { const c = L[i].split(","); if (c.length < 34) continue; let p = +c[33]; if (!(p >= 0 && p < 900)) p = 0; rows.push([Math.round(+c[6] * 10), +c[8], Math.round(+c[21] * 10), +c[13], Math.round(p * 10)].join(",")); }
const site = { city: "Paris Montsouris", lat: +loc[6], lon: +loc[7], tz: +loc[8], elev: +loc[9], annee: 2026 };
fs.writeFileSync("src/physique/meteo_paris.js", `/* Météo horaire intégrée : Paris Montsouris, année réelle 2025-26 (EPW de l outil UTCI, data/meteo/), 8760 h.
   Colonnes par heure : Ta (×10 °C), HR (%), vent à 10 m (×10 m/s), rayonnement global horizontal (W/m²), pluie (×10 mm).
   Fichier généré par scripts/meteo_integree.mjs : ne pas modifier à la main. */
export const METEO_PARIS_SITE = ${JSON.stringify(site)};
export const METEO_PARIS_DATA = "${rows.join(";")}";
`);
console.log(rows.length, "heures");
