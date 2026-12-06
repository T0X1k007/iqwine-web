#!/usr/bin/env node
/**
 * COLLECTE DES TEXTES À TRADUIRE (voir `src/lib/traduction.ts`).
 *
 * Deux sources, réunies, pour qu'aucun texte n'échappe :
 *
 *   1. STATIQUE : le code. Chaque paire écrite en place, `t('fr', 'en')`,
 *      `choisir(locale, 'fr', 'en')`, ou objet `{ fr: …, en: … }` (parcouru en
 *      profondeur, chaînes appariées par position). C'est ce qui couvre les
 *      textes qui n'apparaissent qu'après un geste (erreur de formulaire, étape
 *      d'une démo) et qu'aucune page construite ne montre.
 *   2. CONSTRUCTION : avec `--construction`, le script lit le HTML et le RSC
 *      d'une construction faite en mode collecte (`NEXT_PUBLIC_TRAD_COLLECTE=1`)
 *      où chaque texte sans traduction est un marqueur ⟦T:…⟧. C'est ce qui
 *      couvre ce que la lecture du code ne voit pas : textes légaux, chaînes
 *      composées, conditions converties en `traduire()`.
 *
 * Sortie : `traductions/a-traduire.json` (hors `src/`), la liste des textes
 * absents d'au moins un dictionnaire, avec leur français et leur fichier.
 *
 * Usage :
 *   node scripts/collecter-traductions.mjs                   (statique seul)
 *   NEXT_PUBLIC_TRAD_COLLECTE=1 npx next build --webpack
 *   node scripts/collecter-traductions.mjs --construction    (les deux)
 *   node scripts/collecter-traductions.mjs --verifier        (échoue s'il manque un texte)
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import ts from 'typescript';

const RACINE = new URL('..', import.meta.url).pathname;
const LANGUES = ['es', 'pt', 'it', 'de'];
const construction = process.argv.includes('--construction');
const verifier = process.argv.includes('--verifier');

/** Fichiers dont les paires `{ fr, en }` ne sont PAS des textes (slugs, réglages). */
const EXCLUS = new Set(['src/lib/locale.ts', 'src/lib/regles-de-bord.ts', 'src/lib/traduction.ts']);

const textes = new Map(); // en → { fr, fichiers:Set }

function ajouter(en, fr, fichier) {
  if (typeof en !== 'string') return;
  const propre = en;
  if (!/\p{L}/u.test(propre) || propre.trim() === '') return;
  if (/^(https?:\/\/|mailto:|tel:|\/\S|#)/.test(propre) || /^[\w.-]+@[\w.-]+$/.test(propre)) return;
  const e = textes.get(propre) ?? { fr: undefined, fichiers: new Set() };
  if (fr && !e.fr) e.fr = fr;
  if (fichier) e.fichiers.add(fichier);
  textes.set(propre, e);
}

// ── 1. Statique ────────────────────────────────────────────────────────────
function fichiersSource(dossier) {
  const out = [];
  for (const nom of readdirSync(dossier)) {
    const chemin = join(dossier, nom);
    if (statSync(chemin).isDirectory()) out.push(...fichiersSource(chemin));
    else if (/\.(tsx?|mts)$/.test(nom)) out.push(chemin);
  }
  return out;
}

function litteral(n) {
  if (!n) return undefined;
  if (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n)) return n.text;
  if (ts.isParenthesizedExpression(n)) return litteral(n.expression);
  if (ts.isAsExpression(n) || ts.isSatisfiesExpression?.(n)) return litteral(n.expression);
  return undefined;
}

/** Parcourt en parallèle la valeur anglaise et la valeur française d'un objet `{ fr, en }`. */
function apparier(en, fr, fichier) {
  if (!en) return;
  const sEn = litteral(en);
  if (sEn !== undefined) return ajouter(sEn, litteral(fr), fichier);
  if (ts.isArrayLiteralExpression(en)) {
    const frEls = fr && ts.isArrayLiteralExpression(fr) ? fr.elements : [];
    en.elements.forEach((el, i) => apparier(el, frEls[i], fichier));
    return;
  }
  if (ts.isObjectLiteralExpression(en)) {
    const frProps = new Map();
    if (fr && ts.isObjectLiteralExpression(fr)) {
      for (const p of fr.properties) if (ts.isPropertyAssignment(p)) frProps.set(p.name.getText(), p.initializer);
    }
    for (const p of en.properties) {
      if (ts.isPropertyAssignment(p)) apparier(p.initializer, frProps.get(p.name.getText()), fichier);
    }
    return;
  }
  if (ts.isAsExpression(en) || ts.isParenthesizedExpression(en)) return apparier(en.expression, fr, fichier);
}

for (const chemin of fichiersSource(join(RACINE, 'src'))) {
  const fichier = relative(RACINE, chemin);
  if (EXCLUS.has(fichier) || fichier.includes('/traductions/')) continue;
  const source = ts.createSourceFile(chemin, readFileSync(chemin, 'utf8'), ts.ScriptTarget.Latest, true);
  const visiter = (n) => {
    if (ts.isCallExpression(n)) {
      const nom = n.expression.getText();
      const a = n.arguments;
      if (nom === 'choisir' && a.length >= 3) ajouter(litteral(a[2]), litteral(a[1]), fichier);
      else if (/^(t|tr)$/.test(nom) && a.length === 2) ajouter(litteral(a[1]), litteral(a[0]), fichier);
      else if (nom === 'traduire' && a.length >= 2) ajouter(litteral(a[1]), litteral(a[2]), fichier);
    }
    if (ts.isObjectLiteralExpression(n)) {
      let fr, en;
      for (const p of n.properties) {
        if (!ts.isPropertyAssignment(p)) continue;
        const k = p.name.getText().replace(/['"]/g, '');
        if (k === 'fr') fr = p.initializer;
        if (k === 'en') en = p.initializer;
      }
      if (en) apparier(en, fr, fichier);
    }
    ts.forEachChild(n, visiter);
  };
  visiter(source);
}

// Les textes légaux, venus de l'application : chaque clé anglaise, avec son français.
{
  const legal = JSON.parse(readFileSync(join(RACINE, 'src/lib/legal-terms.generated.json'), 'utf8'));
  for (const sec of ['terms', 'privacy']) {
    for (const [cle, en] of Object.entries(legal[sec].en)) ajouter(en, legal[sec].fr[cle], `legal:${sec}.${cle}`);
  }
  ajouter(legal.enNotice, undefined, 'legal:enNotice');
}

// ── 2. Construction ────────────────────────────────────────────────────────
let marques = 0;
if (construction) {
  const dossier = join(RACINE, '.next/server/app');
  if (!existsSync(dossier)) {
    console.error('✗ Aucune construction : lancer d’abord NEXT_PUBLIC_TRAD_COLLECTE=1 npx next build --webpack');
    process.exit(1);
  }
  const parcourir = (d) => {
    for (const nom of readdirSync(d)) {
      const c = join(d, nom);
      if (statSync(c).isDirectory()) parcourir(c);
      else if (/\.(html|rsc|body|meta|txt|json)$/.test(nom) || !nom.includes('.')) {
        const corps = readFileSync(c, 'utf8');
        for (const m of corps.matchAll(/⟦T:([A-Za-z0-9_-]+)⟧/g)) {
          marques += 1;
          const json = Buffer.from(m[1], 'base64url').toString('utf8');
          try {
            const { en, fr } = JSON.parse(json);
            ajouter(en, fr, `page:${relative(dossier, c)}`);
          } catch {
            /* marqueur tronqué : ignoré */
          }
        }
      }
    }
  };
  parcourir(dossier);
}

// ── Ce qui manque ──────────────────────────────────────────────────────────
const dicos = Object.fromEntries(
  LANGUES.map((l) => [l, JSON.parse(readFileSync(join(RACINE, `src/lib/traductions/${l}.json`), 'utf8'))]),
);
const manque = [];
for (const [en, { fr, fichiers }] of textes) {
  const absentes = LANGUES.filter((l) => dicos[l][en] === undefined);
  if (absentes.length) manque.push({ en, fr: fr ?? null, fichiers: [...fichiers].slice(0, 3), absentes });
}

mkdirSync(join(RACINE, 'traductions'), { recursive: true });
writeFileSync(join(RACINE, 'traductions/a-traduire.json'), JSON.stringify(manque, null, 2) + '\n');
console.log(
  `${textes.size} textes repérés${construction ? ` (${marques} marqueurs dans la construction)` : ''} · ${manque.length} à traduire → traductions/a-traduire.json`,
);
if (verifier && manque.length) process.exit(1);
