#!/usr/bin/env node
/**
 * SYNCHRONISE les Conditions d'utilisation et la Politique de confidentialité
 * depuis cellier-vin — la source canonique (lib/legal/legal-meta.ts y porte
 * « SOURCE UNIQUE »). La Politique a rejoint ce chemin le 2026-11-06.
 *
 * ── Pourquoi ce script existe (audit du 2026-08-14) ───────────────────────
 * Le site portait une DEUXIÈME rédaction manuelle des Conditions, qui avait
 * dérivé dans les deux sens : date d'effet « 9 juin » contre « 8 août »,
 * §12 bêta-testeur absent d'un côté, essai à double barrière absent de
 * l'autre. Deux textes d'un même contrat qui divergent, c'est une
 * contradiction datée sur un document contractuel. Le texte ne vit donc plus
 * qu'à UN endroit : les clés i18n `Legal.terms.*` de cellier-vin. Ici, on ne
 * fait que les recopier dans `src/lib/legal-terms.generated.json` — qui est
 * COMMITTÉ, pour qu'un clone propre du site builde sans le dépôt voisin.
 *
 * Usage :
 *   npm run legal:synchroniser   → régénère src/lib/legal-terms.generated.json
 *   npm run legal:verifier       → code 1 si le fichier committé a dérivé de
 *                                  la source ; sauté proprement (code 0) si le
 *                                  dépôt voisin est absent (clone isolé, CI).
 *   CELLIER_VIN_DIR=<chemin>     → surcharge du chemin du dépôt canonique.
 *
 * La chaîne qualité locale d'avant-déploiement doit inclure `legal:verifier`
 * (même esprit que `verifier:routage` et `images:verifier`). Pas de CI au
 * push pour ça — règle globale d'Eric.
 *
 * Garde-fou supplémentaire : les constantes d'essai du site (lib/trial.ts)
 * doivent égaler celles du produit (lib/billing/plan-catalog.ts de
 * cellier-vin). C'est exactement l'écart « promesse écrite ≠ produit livré »
 * que lib/trial.ts documente ; ici il devient une erreur bloquante.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Un canonique plus vieux que le généré (constante encore absente, clé
// disparue) est une DÉRIVE comme une autre : message net, code 1, pas de trace.
for (const evenement of ['uncaughtException', 'unhandledRejection']) {
  process.on(evenement, (erreur) => {
    console.error(`[legal] échec : ${erreur instanceof Error ? erreur.message : erreur}`);
    process.exit(1);
  });
}

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CELLIER = path.resolve(RACINE, process.env.CELLIER_VIN_DIR ?? '../cellier-vin');
const CIBLE = path.join(RACINE, 'src/lib/legal-terms.generated.json');
const MODE_VERIFIER = process.argv.includes('--verifier');

if (!existsSync(path.join(CELLIER, 'lib/legal/structure.json'))) {
  if (MODE_VERIFIER) {
    console.log(`[legal] dépôt canonique absent (${CELLIER}) — vérification sautée.`);
    process.exit(0);
  }
  console.error(`[legal] impossible de générer : dépôt canonique absent (${CELLIER}).`);
  process.exit(1);
}

/** Lit une constante chaîne `export const NOM = "…"` d'un fichier TS du canonique. */
function constante(fichier, nom) {
  const src = readFileSync(path.join(CELLIER, fichier), 'utf8');
  const m = src.match(new RegExp(`export const ${nom}\\s*=\\s*"([^"]+)"`));
  if (!m) throw new Error(`[legal] ${nom} introuvable dans ${fichier}`);
  return m[1];
}

/** Lit une constante numérique `export const NOM = 42;`. */
function nombre(fichier, nom) {
  const src = readFileSync(path.join(CELLIER, fichier), 'utf8');
  const m = src.match(new RegExp(`export const ${nom}\\s*=\\s*(\\d+)`));
  if (!m) throw new Error(`[legal] ${nom} introuvable dans ${fichier}`);
  return Number(m[1]);
}

/** Propriété chaîne d'un objet littéral (ex. `jurisdiction: "Québec, Canada"`). */
function propriete(fichier, nom) {
  const src = readFileSync(path.join(CELLIER, fichier), 'utf8');
  const m = src.match(new RegExp(`${nom}:\\s*"([^"]+)"`));
  if (!m) throw new Error(`[legal] propriété ${nom} introuvable dans ${fichier}`);
  return m[1];
}

/**
 * ── SIX LANGUES ET UNE STRUCTURE (lot international de l'app, v0.189.0) ──
 * Depuis le 2026-12-07, l'app publie ses Conditions et sa Politique en six
 * langues, et l'ORDRE des sections et des blocs dans `lib/legal/structure.json`,
 * écrit pour être recopié ici. Le site ne traduit donc plus le contrat par
 * ses dictionnaires : il sert, dans chaque langue, le texte de l'app, et rend
 * les sections dans l'ordre de la structure. Un seul texte par langue.
 *
 * Apostrophe typographique pour le français seulement : le canonique écrit
 * l'apostrophe droite (convention de ses messages), le site compose en
 * typographie soignée (’), point relevé favorablement par l'audit OQLF. Les
 * quatre autres catalogues n'en contiennent aucune (vérifié le 2026-12-07).
 */
const LANGUES = ['fr', 'en', 'es', 'pt', 'it', 'de'];
const courbe = (s) => s.replace(/'/g, '’');
const catalogues = Object.fromEntries(
  LANGUES.map((l) => [l, JSON.parse(readFileSync(path.join(CELLIER, `messages/${l}.json`), 'utf8')).Legal]),
);
const structure = JSON.parse(readFileSync(path.join(CELLIER, 'lib/legal/structure.json'), 'utf8'));

function documentDe(nom) {
  const parLangue = {};
  for (const l of LANGUES) {
    const brut = catalogues[l]?.[nom];
    if (!brut) throw new Error(`Legal.${nom} absent de messages/${l}.json`);
    parLangue[l] = Object.fromEntries(
      Object.entries(brut).map(([k, v]) => [k, l === 'fr' ? courbe(v) : v]),
    );
  }
  // Symétrie : les six langues portent exactement les mêmes clés.
  const ref = JSON.stringify(Object.keys(parLangue.fr).sort());
  for (const l of LANGUES) {
    if (JSON.stringify(Object.keys(parLangue[l]).sort()) !== ref) {
      throw new Error(`clés Legal.${nom} asymétriques entre fr et ${l} dans le canonique, corriger cellier-vin d’abord`);
    }
  }
  // Chaque clé nommée par la structure existe.
  const cles = [];
  for (const sec of structure[nom]) {
    if (sec.titre) cles.push(sec.titre);
    for (const b of sec.blocs) cles.push(...(b.liste ?? [b.p ?? b.sousTitre ?? b.encadre]));
  }
  const absentes = cles.filter((k) => parLangue.fr[k] === undefined);
  if (absentes.length) throw new Error(`structure.${nom} nomme des clés absentes : ${absentes.join(', ')}`);
  const types = new Set(structure[nom].flatMap((sec) => sec.blocs.flatMap(Object.keys)));
  for (const t of types) {
    if (!['p', 'liste', 'sousTitre', 'encadre'].includes(t)) throw new Error(`structure.${nom} : bloc « ${t} » inconnu du site`);
  }
  return parLangue;
}
const terms = documentDe('terms');
const privacy = documentDe('privacy');
const notice = Object.fromEntries(
  LANGUES.filter((l) => l !== 'fr').map((l) => {
    const v = catalogues[l].translationNotice;
    if (!v) throw new Error(`Legal.translationNotice absent de messages/${l}.json`);
    return [l, v];
  }),
);

// Garde-fou essai : le produit et le site doivent promettre la même règle.
const essaiProduit = {
  days: nombre('lib/billing/plan-catalog.ts', 'TRIAL_DAYS'),
  recos: nombre('lib/billing/plan-catalog.ts', 'TRIAL_AI_RECOMMENDATIONS'),
};
const trialSite = readFileSync(path.join(RACINE, 'src/lib/trial.ts'), 'utf8');
const siteDays = Number(trialSite.match(/export const TRIAL_DAYS\s*=\s*(\d+)/)?.[1]);
const siteRecos = Number(trialSite.match(/export const TRIAL_RECOS\s*=\s*(\d+)/)?.[1]);
if (siteDays !== essaiProduit.days || siteRecos !== essaiProduit.recos) {
  console.error(
    `[legal] règle d'essai divergente : produit ${essaiProduit.days}j/${essaiProduit.recos} recos, ` +
      `site ${siteDays}j/${siteRecos} recos. Aligner src/lib/trial.ts sur plan-catalog.ts.`,
  );
  process.exit(1);
}

/**
 * ── GARDE-FOU GRILLE (audit de visibilité du 2026-11-06) ─────────────────
 * La garde d'essai ci-dessus a laissé passer trois jours de « 12 conseils »
 * parce que personne n'avait relancé `legal:verifier` après le changement de
 * l'app (constat V-01). Elle est restée juste, mais elle ne gardait que
 * l'essai. Les PRIX et les INCLUSIONS de la grille sont la même classe de
 * promesse, recopiée de la même façon dans `src/lib/plans.ts` : ils passent
 * désormais par la même porte.
 *
 * Lecture par expressions régulières, comme le reste de ce script : on lit
 * le TEXTE des deux fichiers TS, on n'exécute rien du dépôt voisin. Le bloc
 * d'un forfait est découpé de sa clé à la fin de son objet ; un champ
 * introuvable est une dérive comme une autre (exception, code 1).
 */
function champsDuBloc(src, debut, fichier) {
  const i = src.indexOf(debut);
  if (i < 0) throw new Error(`bloc « ${debut} » introuvable dans ${fichier}`);
  // Le bloc s'arrête à la première ligne qui ferme l'objet au même niveau
  // (« }, » ou « }; »), ce qui suffit aux deux fichiers lus ici.
  const fin = src.slice(i).search(/\n\s*\}[,;]/);
  const bloc = src.slice(i, fin < 0 ? undefined : i + fin);
  const lire = (nom) => {
    const m = bloc.match(new RegExp(`\\b${nom}:\\s*(-?\\d+)`));
    if (!m) throw new Error(`${nom} introuvable dans le bloc « ${debut} » de ${fichier}`);
    return Number(m[1]);
  };
  return {
    priceMonthlyCents: lire('priceMonthlyCents'),
    priceYearlyCents: lire('priceYearlyCents'),
    includedUsers: lire('includedUsers'),
    monthlyRecommendations: lire('monthlyRecommendations'),
    maxBottles: lire('maxBottles'),
  };
}
{
  const catalogue = readFileSync(path.join(CELLIER, 'lib/billing/plan-catalog.ts'), 'utf8');
  const plansSite = readFileSync(path.join(RACINE, 'src/lib/plans.ts'), 'utf8');
  // Le Gratuit de l'app n'est pas une entrée du catalogue : ses deux limites
  // vivent dans des constantes privées (FREE_BOTTLES, FREE_RECOMMENDATIONS).
  const constPrivee = (nom) => {
    const m = catalogue.match(new RegExp(`const ${nom}\\s*=\\s*(\\d+)`));
    if (!m) throw new Error(`${nom} introuvable dans lib/billing/plan-catalog.ts`);
    return Number(m[1]);
  };
  const paires = [
    // [nom lisible, bloc côté app, bloc côté site]
    ['Passionné (STANDARD)', 'STANDARD: {', 'const STANDARD_PLAN: MarketingPlan = {'],
    ['Premium (PRO)', 'PRO: {', 'const PREMIUM_PLAN: MarketingPlan = {'],
  ];
  const ecarts = [];
  // On ne lit que la grille EN VENTE (PLAN_CATALOG), jamais les retirés.
  const enVente = catalogue.slice(catalogue.indexOf('export const PLAN_CATALOG'));
  for (const [nom, blocApp, blocSite] of paires) {
    const app = champsDuBloc(enVente, blocApp, 'plan-catalog.ts');
    const site = champsDuBloc(plansSite, blocSite, 'src/lib/plans.ts');
    for (const cle of Object.keys(app)) {
      if (app[cle] !== site[cle]) ecarts.push(`${nom}.${cle} : app ${app[cle]}, site ${site[cle]}`);
    }
  }
  const gratuitSite = champsDuBloc(plansSite, 'export const FREE_PLAN = {', 'src/lib/plans.ts');
  const gratuitApp = {
    maxBottles: constPrivee('FREE_BOTTLES'),
    monthlyRecommendations: constPrivee('FREE_RECOMMENDATIONS'),
  };
  for (const cle of Object.keys(gratuitApp)) {
    if (gratuitApp[cle] !== gratuitSite[cle]) {
      ecarts.push(`Gratuit.${cle} : app ${gratuitApp[cle]}, site ${gratuitSite[cle]}`);
    }
  }
  if (ecarts.length > 0) {
    console.error(
      `[legal] grille divergente entre le produit et le site :\n  ${ecarts.join('\n  ')}\n` +
        'Aligner src/lib/plans.ts sur lib/billing/plan-catalog.ts (ou l’inverse, sur décision d’Éric).',
    );
    process.exit(1);
  }
}

const donnees = {
  _avertissement:
    'GÉNÉRÉ par scripts/synchroniser-legal.mjs depuis cellier-vin (source canonique) — ne pas éditer à la main.',
  legalVersion: constante('lib/legal/legal-meta.ts', 'LEGAL_VERSION'),
  effectiveDate: constante('lib/legal/legal-meta.ts', 'LEGAL_EFFECTIVE_DATE'),
  entity: {
    brand: propriete('lib/legal/legal-meta.ts', 'brand'),
    legalName: constante('lib/mail/identite.ts', 'RAISON_SOCIALE'),
    jurisdiction: propriete('lib/legal/legal-meta.ts', 'jurisdiction'),
    city: propriete('lib/legal/legal-meta.ts', 'city'),
  },
  contact: {
    email: constante('lib/mail/identite.ts', 'COURRIEL_SUPPORT'),
    phone: constante('lib/mail/identite.ts', 'TELEPHONE'),
    address: constante('lib/mail/identite.ts', 'ADRESSE_POSTALE'),
  },
  trial: essaiProduit,
  notice,
  structure: { terms: structure.terms, privacy: structure.privacy },
  terms,
  privacy,
};
const texte = JSON.stringify(donnees, null, 2) + '\n';

if (MODE_VERIFIER) {
  const actuel = existsSync(CIBLE) ? readFileSync(CIBLE, 'utf8') : null;
  if (actuel === texte) {
    console.log(`[legal] à jour — version ${donnees.legalVersion} (${donnees.effectiveDate}).`);
    process.exit(0);
  }
  console.error(
    actuel === null
      ? '[legal] src/lib/legal-terms.generated.json absent — lancer npm run legal:synchroniser.'
      : '[legal] DÉRIVE : le canonique (cellier-vin) a changé sans resynchronisation. ' +
          'Lancer npm run legal:synchroniser, relire le diff, commiter.',
  );
  process.exit(1);
}

writeFileSync(CIBLE, texte);
console.log(
  `[legal] généré : version ${donnees.legalVersion} (${donnees.effectiveDate}), ` +
    `${Object.keys(terms.fr).length} clés de Conditions et ${Object.keys(privacy.fr).length} de Politique ` +
    `× ${LANGUES.length} langues, depuis ${CELLIER}.`,
);
