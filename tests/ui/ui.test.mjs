// Tests d'interface sur la version autonome construite (livrables/Outil-vegetation.html), navigateur sans écran.
// Prérequis : npm run build ; navigateur : npx playwright install chromium (une fois),
// ou variable CHROME=/chemin/vers/chrome pour utiliser un Chrome déjà installé.
// Captures d'écran écrites dans tests/ui/captures/ (non versionnées).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const ICI = path.dirname(fileURLToPath(import.meta.url)), RACINE = path.resolve(ICI, "..", "..");
const HTML = "file://" + path.join(RACINE, "livrables", "Outil-vegetation.html");
const CAP = path.join(ICI, "captures"); fs.mkdirSync(CAP, { recursive: true });
let nav, page; const erreurs = [];
const bouton = (t) => page.locator("button", { hasText: new RegExp("^" + t + "$") }).first();

test.before(async () => {
  nav = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  page = await (await nav.newContext({ viewport: { width: 1600, height: 1000 } })).newPage();
  page.on("pageerror", (e) => erreurs.push(e.message));
  page.on("console", (m) => { if (m.type() === "error") erreurs.push(m.text()); });
  await page.goto(HTML); await page.waitForTimeout(600);
});
test.after(async () => { await nav?.close(); });

test("démarrage sur la scène d'exemple, sans erreur", async () => {
  assert.ok(await page.locator('[data-testid="plan2d"]').isVisible());
  assert.ok(await page.locator('[data-testid="coupe"]').isVisible());
  assert.ok(await page.getByText("Tilleul à petites feuilles").first().isVisible());
  await page.screenshot({ path: path.join(CAP, "scene_coupe.png") });
  assert.deepEqual(erreurs, []);
});
test("vue 3D avec écorché du sol", async () => {
  await bouton("Vue 3D").click(); await page.waitForTimeout(300);
  assert.ok(await page.locator('[data-testid="vue3d"]').isVisible());
  await page.screenshot({ path: path.join(CAP, "scene_3d.png") });
  assert.deepEqual(erreurs, []);
});
test("planter un arbre au clic et le retrouver dans le tableau", async () => {
  await bouton("Arbre").click();
  const box = await page.locator('[data-testid="plan2d"]').boundingBox();
  await page.mouse.click(box.x + box.width * 0.8, box.y + box.height * 0.2); await page.waitForTimeout(200);
  assert.ok(await page.getByText("A3", { exact: true }).first().isVisible());
  assert.deepEqual(erreurs, []);
});
test("dessiner une fosse et une zone compactée", async () => {
  const box = await page.locator('[data-testid="plan2d"]').boundingBox();
  const glisse = async (a, b) => { await page.mouse.move(box.x + box.width * a[0], box.y + box.height * a[1]); await page.mouse.down(); await page.mouse.move(box.x + box.width * b[0], box.y + box.height * b[1], { steps: 5 }); await page.mouse.up(); await page.waitForTimeout(150); };
  await bouton("Fosse").click(); await glisse([0.7, 0.1], [0.9, 0.3]);
  assert.ok(await page.getByText("Fosse F2").isVisible());
  await bouton("Compaction").click(); await glisse([0.1, 0.8], [0.3, 0.95]);
  assert.ok(await page.getByText("Zone compactée C2").isVisible());
  await page.screenshot({ path: path.join(CAP, "scene_edition.png") });
  assert.deepEqual(erreurs, []);
});
test("infobulle d'un modèle : pourquoi, source, limites", async () => {
  await page.locator('button[aria-label^="Modèle : Volume"]').first().hover(); await page.waitForTimeout(100);
  assert.ok(await page.getByText("Pourquoi :").first().isVisible());
  assert.ok(await page.getByText("Limites :").first().isVisible());
});
test("onglets Essences et Modèles", async () => {
  await bouton("Essences").click(); await page.waitForTimeout(200);
  assert.ok(await page.locator('[data-testid="courbe-omag"]').isVisible());
  await page.screenshot({ path: path.join(CAP, "essences.png") });
  await bouton("Modèles").click(); await page.waitForTimeout(200);
  assert.ok(await page.getByText("Projection de croissance OMAG").isVisible());
  assert.deepEqual(erreurs, []);
});
test("bilan hydrique : simulation et graphiques", async () => {
  await bouton("Bilan hydrique").click(); await page.waitForTimeout(200);
  const sols = page.locator('[data-testid="sols-retention"]');
  assert.ok(await sols.isVisible());
  const nIn = await sols.locator('input[type="number"]').count();
  await sols.locator('input[type="checkbox"]').first().check(); await page.waitForTimeout(150);
  assert.equal(await sols.locator('input[type="number"]').count(), nIn + 2);   // CC et PF saisissables
  await sols.locator('input[type="checkbox"]').first().uncheck();
  await bouton("Lancer la simulation").click();
  await page.locator('[data-testid="courbe-etr"]').waitFor({ timeout: 60000 });
  assert.ok(await page.locator('[data-testid="courbe-psi"]').isVisible());
  assert.ok(await page.locator('[data-testid="carte-sol"]').isVisible());
  await page.screenshot({ path: path.join(CAP, "bilan_hydrique.png"), fullPage: true });
  assert.deepEqual(erreurs, []);
});
