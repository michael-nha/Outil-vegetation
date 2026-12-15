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
import { dpvKPa, et0Horaire, indicesPeriode, pressionKPa } from "./climat.js";
import { conductivite, paramsHydro, psiDeTheta, thetaCC, thetaPF } from "./hydro_sol.js";
import { accessibilite, racinesArbre } from "./racines.js";
import { largeurFeuille, temperatureFeuille } from "./feuille.js";
import { SURFACES } from "./sols.js";
import { inRect } from "./scene.js";

const NLUT = 400;
/* profils racinaires (Jackson et al. 1996, part des racines au-dessus de z cm = 1 − β^z) */
export const BETA_STRATE = 0.943, BETA_ARBUSTE = 0.97, KC_ARBUSTE = 1.0;
/* réduction de Feddes : 1 au-dessus de −0,05 MPa, 0 au point de flétrissement (−1,5 MPa) */
const feddes = (ps) => (ps >= -0.05 ? 1 : ps <= -1.5 ? 0 : (ps + 1.5) / 1.45);
/* tables ψ(Se) et K(Se) par jeu de paramètres, pour aller vite */
function lut(pp) {
  const psi = new Float64Array(NLUT + 1), K = new Float64Array(NLUT + 1);
  for (let q = 0; q <= NLUT; q++) { const th = pp.tr + (pp.ts - pp.tr) * q / NLUT; psi[q] = Math.max(-20, psiDeTheta(pp, th)); K[q] = conductivite(pp, th); }
  return { psi, K };
}
export const plc = (psi, P50, pente) => 1 / (1 + Math.exp(pente / 25 * (psi - P50)));
export const psi12 = (P50, pente) => P50 + 25 * Math.log(0.88 / 0.12) / pente;
/* surface foliaire relative (phénologie simple) : caducs feuillés du 15 avril au 31 octobre, rampes de 20 jours */
export function phenologie(ess, jour) {
  if (ess.feuillage === "persistant") return 1;
  if (jour < 105 || jour > 315) return 0;
  return Math.min(1, (jour - 105) / 20, (315 - jour) / 20);
}
const phenoCaduc = (jour) => phenologie({ feuillage: "caduc" }, jour);
const JD = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
const jourAn = (m, d) => JD[m - 1] + d;

export function simulerSaison(s, vx, met, opt = {}) {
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
