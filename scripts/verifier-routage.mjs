#!/usr/bin/env node
/**
 * VÉRIFICATION DU ROUTAGE MULTILINGUE — à rejouer avant chaque déploiement.
 *
 * Six langues depuis le 2026-12-06 (en, fr, es, pt, it, de). Chaque contrôle
 * qui parcourait « fr puis en » parcourt désormais `LOCALES`, importé de la
 * source unique : une septième langue s'y ajoutera sans toucher ce fichier.
 *
 * ── Pourquoi un script et non une suite Playwright ────────────────────────
 * Ce dépôt n'a AUCUNE infrastructure de test : ni vitest, ni playwright, ni
 * fichier de configuration. Y introduire un navigateur sans tête pour vérifier
 * des codes HTTP et des balises `<link>` ajouterait plusieurs centaines de
 * mégaoctets de dépendances et une étape de CI, pour observer ce qu'un client
 * HTTP voit déjà.
 *
 * Ce que ces contrôles doivent prouver, un navigateur ne l'apporte pas : ils
 * portent tous sur ce qui est SERVI — codes de redirection, `<html lang>`,
 * canonical, `hreflang`, sitemap. C'est précisément la vue d'un robot, qui
 * n'exécute pas de JavaScript pour indexer une balise `<link>`.
 *
 * Le jour où le site aura des parcours à tester (formulaires, états, clics),
 * Playwright deviendra le bon outil. Aujourd'hui il déguiserait en couverture
 * ce qui n'est qu'une vérification de contrat HTTP.
 *
 * ── Usage ─────────────────────────────────────────────────────────────────
 *   npm run build && npx next start -p 3100 &
 *   node scripts/verifier-routage.mjs http://localhost:3100
 *
 * Sortie : une ligne par contrôle, et un code de sortie non nul s'il y a eu un
 * échec — pour qu'un enchaînement s'arrête au lieu de continuer sur une base
 * fausse.
 */

// La table des slugs et les règles de langue, IMPORTÉES de la source unique.
// Les recopier ici ferait deux vérités : le jour où l'une change, le contrôle
// valide l'autre.
import {
  SEGMENTS as SEGMENTS_ROUTAGE,
  LOCALES,
  BCP47,
  HREFLANG,
  DEFAULT_LOCALE,
  LANGUE_DES_CHEMINS_NUS,
} from '../src/lib/locale.ts';

const BASE = (process.argv[2] || 'http://localhost:3100').replace(/\/$/, '');

let echecs = 0;
let controles = 0;

function verifier(nom, condition, detail = '') {
  controles += 1;
  const ok = Boolean(condition);
  if (!ok) echecs += 1;
  const marque = ok ? '✓' : '✗';
  console.log(`  ${marque} ${nom}${detail ? ` — ${detail}` : ''}`);
}

async function sansSuivre(chemin, entetes = {}) {
  const r = await fetch(`${BASE}${chemin}`, { redirect: 'manual', headers: entetes });
  return { status: r.status, location: r.headers.get('location') || '' };
}

async function html(chemin) {
  const r = await fetch(`${BASE}${chemin}`);
  return { status: r.status, corps: await r.text() };
}

/** Le chemin PUBLIC d'une page dans une langue : `/tarifs` + `es` → `/es/precios`. */
function cheminLocalise(p, l) {
  const segment = p.slice(1);
  if (!segment) return `/${l}`;
  return `/${l}/${SEGMENTS_ROUTAGE[segment]?.[l] ?? segment}`;
}

/** Les langues traduites : toutes sauf celle dont les slugs SONT les dossiers. */
const TRADUITES = LOCALES.filter((l) => l !== 'fr');

/** Un `Accept-Language` réaliste par langue. */
const ACCEPT = {
  en: 'en-US,en;q=0.9',
  fr: 'fr-CA,fr;q=0.9',
  es: 'es-ES,es;q=0.9',
  pt: 'pt-BR,pt;q=0.9',
  it: 'it-IT,it;q=0.9',
  de: 'de-DE,de;q=0.9',
};

/** Les attributs d'une balise, en minuscules (`hrefLang` ≡ `hreflang`). */
function attributs(balise) {
  const out = {};
  for (const m of balise.matchAll(/([a-zA-Z:-]+)="([^"]*)"/g)) out[m[1].toLowerCase()] = m[2];
  return out;
}

/** Les `<link rel="alternate" hreflang>` du `<head>` : code → URL. */
function alternatesDuHead(corps) {
  const out = {};
  for (const [balise] of corps.matchAll(/<link\b[^>]*>/gi)) {
    const a = attributs(balise);
    if (a.rel === 'alternate' && a.hreflang) out[a.hreflang] = a.href;
  }
  return out;
}

/** Les liens `<a>` de la page, avec leurs attributs. */
function ancres(corps) {
  return [...corps.matchAll(/<a\b[^>]*>/gi)].map(([balise]) => attributs(balise));
}

/** Les pages indexables, en chemins NUS. `/recevoir` (2026-08-13) puis
 * `/recherche` (2026-08-14) ont quitté cette liste : absorbées par
 * `/accord-mets-vins` et `/choisir-un-vin`, elles sont devenues des ALIAS
 * (vérifiés plus bas, avec `/octave`). Les pages Fonction nées depuis vivent
 * ici comme les autres. */
const PAGES = [
  '/',
  '/fonctions',
  '/choisir-un-vin',
  '/cellier-intelligent',
  '/accord-mets-vins',
  '/carte-des-vins',
  '/sommelier-ia',
  '/le-film',
  '/apogee',
  '/tarifs',
  '/guide',
  '/guide/conseils-d-octave',
  '/guide/votre-cave',
  '/comparatif-applications-vin',
  '/notre-maison',
  '/contact',
  '/support',
  '/conditions',
  '/confidentialite',
];

/** Les corps HTML servis au contrôle 3, relus par le contrôle 13 sans refaire la requête. */
const CORPS_SERVIS = new Map();

console.log(`\nVérification du routage multilingue (${LOCALES.length} langues) — ${BASE}\n`);

// ── 1. LA RACINE NÉGOCIE ──────────────────────────────────────────────────
// Repli ANGLAIS depuis le 2026-12-06 (DEFAULT_LOCALE, décision d'Eric) : sans
// cookie ni `Accept-Language`, ou dans une langue que le site ne parle pas,
// la racine mène à `/en`. Un navigateur français mène toujours à `/fr`.
console.log('1. La racine négocie, sans jamais consulter l’IP');
{
  const sans = await sansSuivre('/');
  verifier(
    `sans en-tête → /${DEFAULT_LOCALE} (repli)`,
    DEFAULT_LOCALE === 'en' && sans.status === 307 && sans.location.endsWith('/en'),
    `${sans.status} ${sans.location}`,
  );
  for (const l of LOCALES) {
    const r = await sansSuivre('/', { 'Accept-Language': ACCEPT[l] });
    verifier(`Accept-Language ${ACCEPT[l].split(',')[0]} → /${l}`, r.status === 307 && r.location.endsWith(`/${l}`), `${r.status} ${r.location}`);
  }
  const qc = await sansSuivre('/', { 'Accept-Language': 'fr-CA' });
  verifier('Accept-Language fr-CA seul → /fr', qc.status === 307 && qc.location.endsWith('/fr'), `${qc.status} ${qc.location}`);
  const inconnue = await sansSuivre('/', { 'Accept-Language': 'ja-JP,ja;q=0.9' });
  verifier('langue inconnue (ja) → /en', inconnue.status === 307 && inconnue.location.endsWith('/en'), `${inconnue.status} ${inconnue.location}`);
  const cookie = await sansSuivre('/', { 'Accept-Language': 'fr-CA', Cookie: 'iqwine-locale=en' });
  verifier('le choix manuel PRÉVAUT (cookie en, navigateur fr)', cookie.location.endsWith('/en'), cookie.location);
  const cookieDe = await sansSuivre('/', { 'Accept-Language': 'fr-CA', Cookie: 'iqwine-locale=de' });
  verifier('le choix manuel PRÉVAUT (cookie de, navigateur fr)', cookieDe.location.endsWith('/de'), cookieDe.location);
  const params = await sansSuivre('/?utm_source=x&ref=y', { 'Accept-Language': 'en' });
  verifier('les paramètres de campagne survivent', params.location.includes('utm_source=x&ref=y'));
}

// ── 2. LES CHEMINS NUS INTÉRIEURS : 308 VERS LE FRANÇAIS, POUR TOUS ───────
//
// Historique : 308 vers `/fr/…` (2026-07), puis 307 négocié (2026-08-03),
// parce que le `x-default` désignait ces chemins. Search Console (2026-11-06)
// a montré que Google retenait alors les chemins nus comme canoniques et
// sortait les pages françaises de l'index. Le chemin nu (un slug FRANÇAIS)
// redirige en 308 vers sa version française, identique pour tous : une
// redirection permanente ne varie jamais selon un cookie ou une langue (ni
// `Vary`, ni cookie posé). Décision LOCKED du 2026-11-06, inchangée par le
// passage à six langues (LANGUE_DES_CHEMINS_NUS). Seule la racine négocie.
console.log('\n2. Les chemins nus intérieurs : 308 vers le français, sans variation');
verifier('LANGUE_DES_CHEMINS_NUS est toujours le français', LANGUE_DES_CHEMINS_NUS === 'fr', LANGUE_DES_CHEMINS_NUS);
for (const p of PAGES.filter((p) => p !== '/')) {
  // Toujours le français, quelle que soit la langue demandée.
  const attendu = cheminLocalise(p, 'fr');
  for (const l of LOCALES) {
    const r = await fetch(`${BASE}${p}`, {
      redirect: 'manual',
      headers: { 'accept-language': ACCEPT[l] },
    });
    const loc = r.headers.get('location') ?? '';
    verifier(
      `${p} (${l}) → ${attendu} en UN saut`,
      r.status === 308 && loc.endsWith(attendu) && !r.headers.get('vary')?.match(/cookie|accept-language/i) && !r.headers.get('set-cookie'),
      `${r.status} ${loc || '(rien)'}`,
    );
  }
}
{
  const r = await sansSuivre('/octave');
  verifier(
    '/octave → /fr/sommelier-ia en UN saut',
    r.status === 308 && r.location.endsWith('/fr/sommelier-ia'),
    `${r.status} ${r.location}`,
  );
}
{
  // `/recevoir` : absorbée par la page Accords (2026-08-13). Même mécanique
  // d'alias que `/octave` : un seul saut, vers le français.
  const r = await sansSuivre('/recevoir');
  verifier(
    '/recevoir → /fr/accord-mets-vins en UN saut',
    r.status === 308 && r.location.endsWith('/fr/accord-mets-vins'),
    `${r.status} ${r.location}`,
  );
}
{
  // `/recherche` : absorbée par /choisir-un-vin (2026-08-14). Le chemin nu
  // est un alias ; les trois adresses localisées de l'ancien pilier
  // reçoivent leur redirection PERMANENTE, en un saut chacune — dont
  // `/en/recherche`, qui aurait sinon enchaîné deux sauts via `/en/search`.
  const nu = await sansSuivre('/recherche');
  verifier(
    '/recherche → /fr/choisir-un-vin en UN saut',
    nu.status === 308 && nu.location.endsWith('/fr/choisir-un-vin'),
    `${nu.status} ${nu.location}`,
  );
  for (const [depuis, vers] of [
    ['/fr/recherche', '/fr/choisir-un-vin'],
    ['/en/search', '/en/how-to-choose-wine'],
    ['/en/recherche', '/en/how-to-choose-wine'],
  ]) {
    const r = await sansSuivre(depuis);
    verifier(
      `${depuis} → permanent → ${vers}`,
      (r.status === 301 || r.status === 308) && r.location.endsWith(vers),
      `${r.status} ${r.location || '(rien)'}`,
    );
  }
}

console.log(`\n3. Chaque page existe dans les ${LOCALES.length} langues, à son slug localisé, sans JavaScript`);
for (const p of PAGES) {
  for (const l of LOCALES) {
    const chemin = cheminLocalise(p, l);
    const { status, corps } = await html(chemin);
    CORPS_SERVIS.set(chemin, corps);
    const lang = corps.match(/<html lang="([^"]+)"/)?.[1];
    verifier(`${chemin} · lang=${lang}`, status === 200 && lang === BCP47[l], `HTTP ${status}, attendu lang=${BCP47[l]}`);
  }
}

console.log('\n4. Canonical et hreflang pointent vers la BONNE URL');
// Le chemin visité porte le slug LOCALISÉ — c'est tout l'objet de la migration.
// Six alternates aux codes de LANGUE seule (`fr`, et non plus `fr-CA` : le site vise
// tous les lecteurs d'une langue), plus `x-default`.
for (const p of ['/', '/tarifs', '/apogee', '/guide/votre-cave']) {
  for (const l of LOCALES) {
    const chemin = cheminLocalise(p, l);
    const corps = CORPS_SERVIS.get(chemin) ?? (await html(chemin)).corps;
    const canonical = corps.match(/<link rel="canonical" href="([^"]+)"/)?.[1] || '';
    verifier(`${chemin} canonical`, canonical.endsWith(chemin), canonical || '(absent)');

    const alt = alternatesDuHead(corps);
    const codesAttendus = [...LOCALES.map((x) => HREFLANG[x]), 'x-default'].sort();
    const codesTrouves = Object.keys(alt).sort();
    const fautes = LOCALES.filter((x) => {
      const u = alt[HREFLANG[x]];
      return !u || new URL(u).pathname !== cheminLocalise(p, x);
    });
    verifier(
      `${chemin} hreflang : ${LOCALES.length} langues aux codes simples + x-default, chacune au bon slug`,
      JSON.stringify(codesTrouves) === JSON.stringify(codesAttendus) && fautes.length === 0,
      `codes ${codesTrouves.join(',')}${fautes.length ? ` ; mauvais : ${fautes.join(',')}` : ''}`,
    );

    /**
     * `x-default` : la racine neutre pour l'accueil, la version ANGLAISE pour
     * une page intérieure depuis le 2026-12-06 (langue produit, décision
     * d'Eric). Jamais un chemin nu qui redirige : Google retenait ces chemins
     * comme canoniques (Search Console, 2026-11-06).
     */
    const xd = alt['x-default'] || '';
    const xdChemin = xd ? new URL(xd).pathname : '';
    const accueil = p === '/';
    const xdAttendu = accueil ? '/' : cheminLocalise(p, DEFAULT_LOCALE);
    verifier(`${chemin} x-default ${accueil ? 'racine neutre' : 'anglais'}`, xdChemin === xdAttendu, xd || '(absent)');
  }
}

console.log('\n5. Titres et données structurées DIFFÈRENT selon la langue');
for (const p of ['/', '/tarifs', '/apogee']) {
  const titres = {};
  const balisages = {};
  for (const l of LOCALES) {
    const chemin = cheminLocalise(p, l);
    const corps = CORPS_SERVIS.get(chemin) ?? (await html(chemin)).corps;
    titres[l] = corps.match(/<title>([^<]*)<\/title>/)?.[1] || '';
    balisages[l] = corps.match(/"inLanguage":"([^"]+)"/)?.[1];
  }
  const valeurs = Object.values(titres);
  verifier(
    `${p} · ${LOCALES.length} titres non vides et tous distincts`,
    valeurs.every((t) => t !== '') && new Set(valeurs).size === LOCALES.length,
    LOCALES.map((l) => `${l}: ${titres[l]}`).join(' | '),
  );
  if (p === '/') {
    verifier(
      'balisage inLanguage = BCP47 de chaque langue',
      LOCALES.every((l) => balisages[l] === BCP47[l]),
      LOCALES.map((l) => `${l}: ${balisages[l]}`).join(' | '),
    );
  }
}

console.log('\n6. Le sélecteur de langue est un LIEN vers l’équivalent exact, dans chaque autre langue');
// Un anglophone qui clique « Français » depuis `/en/drinking-window` doit
// arriver sur `/fr/apogee` — pas sur `/fr/drinking-window`, qui n'existe pas.
// C'est le comportement que `splitLocalePath` rend possible en retraduisant
// vers le segment canonique avant de relocaliser. Chaque lien porte son
// `hreflang` (code simple ou BCP-47 : le sélecteur et la bulle
// internationale n'emploient pas la même forme, les deux sont valides).
for (const p of ['/apogee', '/tarifs']) {
  for (const l of LOCALES) {
    const depuis = cheminLocalise(p, l);
    const corps = CORPS_SERVIS.get(depuis) ?? (await html(depuis)).corps;
    const liens = ancres(corps);
    const manquants = LOCALES.filter((x) => x !== l).filter((x) => {
      const cible = cheminLocalise(p, x);
      return !liens.some(
        (a) => a.href === cible && (a.hreflang === HREFLANG[x] || a.hreflang === BCP47[x]),
      );
    });
    verifier(
      `${depuis} lie les ${LOCALES.length - 1} autres langues, avec hreflang`,
      manquants.length === 0,
      manquants.length ? `manquants : ${manquants.map((x) => cheminLocalise(p, x)).join(', ')}` : '',
    );
  }
}

console.log('\n7. Sitemap multilingue, découvrable');
{
  const { corps } = await html('/sitemap.xml');
  const urls = (corps.match(/<loc>/g) || []).length;
  // 19 pages depuis le lot de contenus du 2026-11-06 (Guide ×3, comparatif),
  // × 6 langues depuis le 2026-12-06. Ce compte est le CONTRAT : toute
  // nouvelle page doit entrer ici en même temps que dans PAGES du sitemap.
  const attendu = PAGES.length * LOCALES.length;
  verifier(`${attendu} URL (${PAGES.length} pages × ${LOCALES.length} langues)`, urls === attendu, `${urls} trouvées`);
  verifier('chaque entrée porte son x-default', (corps.match(/x-default/g) || []).length === attendu);
  const manquantes = PAGES.flatMap((p) => LOCALES.map((l) => cheminLocalise(p, l))).filter(
    (chemin) => !corps.includes(`${chemin}</loc>`),
  );
  verifier(
    'chaque page y figure dans chaque langue, à son slug localisé',
    manquantes.length === 0,
    manquantes.slice(0, 8).join(', '),
  );
  const codes = new Set([...corps.matchAll(/hreflang="([^"]+)"/g)].map((m) => m[1]));
  const codesAttendus = new Set([...LOCALES.map((l) => HREFLANG[l]), 'x-default']);
  verifier(
    'hreflang du sitemap : codes de langue simples, aucun fr-CA / en-CA',
    codes.size === codesAttendus.size && [...codes].every((c) => codesAttendus.has(c)),
    [...codes].join(','),
  );
  // Dans le sitemap aussi : la racine pour l'accueil, l'anglais ailleurs,
  // jamais un chemin nu intérieur.
  const xdefaults = [...corps.matchAll(/hreflang="x-default" href="([^"]+)"/g)].map((m) => m[1]);
  verifier(
    'x-default du sitemap : racine ou page anglaise, jamais un chemin nu',
    xdefaults.length > 0 &&
      xdefaults.every((u) => {
        const chemin = new URL(u).pathname;
        return chemin === '/' || chemin.startsWith(`/${DEFAULT_LOCALE}/`);
      }),
  );
  const robots = await html('/robots.txt');
  verifier('robots.txt annonce le sitemap', robots.corps.includes('/sitemap.xml'));
}

console.log('\n8. Aucune boucle, l’inconnu finit en 404');
// `/de/tarifs` servait ici d'exemple de langue inconnue : l'allemand existe
// depuis le 2026-12-06 (il redirige vers `/de/preise`, contrôle 10). `xx`
// n'est la langue de personne.
for (const p of ['/xx/tarifs', '/nimporte-quoi']) {
  const r = await fetch(`${BASE}${p}`, { redirect: 'follow' });
  verifier(`${p} → 404 sans boucle`, r.status === 404, `HTTP ${r.status}`);
}


// ── 9. AUCUNE ADRESSE DE L'ANCIEN DOMAINE DANS LE CODE VIVANT ──────────────
//
// Ce contrôle ne regarde pas le réseau mais les SOURCES, et c'est voulu : trois
// adresses `iqwine.ca` avaient survécu à la bascule du 2026-08-02, invisibles
// parce que l'ancien domaine redirige (308) et que tout « marche » quand même.
//
//   · `ShareButton` partageait `www.iqwine.ca/?src=share` — or un lien partagé
//     n'est pas un lien qu'on suit une fois : il vit dans des messages, des
//     favoris, des aperçus de réseaux sociaux, chacun affichant le domaine
//     qu'on lui a donné ;
//   · les données structurées du film déclaraient `contentUrl` sur
//     `www.iqwine.ca` — lues non par un navigateur mais par l'indexeur vidéo de
//     Google, qui va CHERCHER le fichier et tombe sur une redirection
//     inter-domaines vers la ressource même que le schéma déclare ;
//   · le repli de `llms.txt` pointait sur l'ancien domaine, masqué tant que la
//     variable d'environnement est posée — donc invisible jusqu'au jour où elle
//     ne l'est pas, c'est-à-dire un changement de plateforme.
//
// Une redirection qui fonctionne est exactement ce qui rend ces erreurs
// silencieuses. Seule une lecture des sources les voit.
console.log('\n9. Aucune adresse de l’ancien domaine dans le code');
{
  const { readdirSync, readFileSync, statSync } = await import('node:fs');
  const { join, extname } = await import('node:path');

  const fichiers = [];
  (function parcourir(dossier) {
    for (const e of readdirSync(dossier)) {
      const p = join(dossier, e);
      if (statSync(p).isDirectory()) parcourir(p);
      else if (['.ts', '.tsx'].includes(extname(e))) fichiers.push(p);
    }
  })('src');

  // On retire les commentaires AVANT de chercher : la mémoire de la bascule est
  // précieuse et doit pouvoir citer l'ancien domaine sans faire rougir la porte.
  const fautifs = [];
  for (const f of fichiers) {
    const sansCommentaires = readFileSync(f, 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/(^|[^:])\/\/.*$/gm, '$1');
    if (/iqwine\.ca/.test(sansCommentaires)) fautifs.push(f);
  }
  verifier(
    `${fichiers.length} fichiers lus, aucun ne cite iqwine.ca hors commentaire`,
    fautifs.length === 0,
    fautifs.join(', '),
  );
}

// ── 10. LA MIGRATION DES SLUGS TRADUITS ────────────────────────────────────
//
// C'est le contrôle le plus important de ce fichier, parce que la migration
// repose sur une combinaison qui BOUCLE si elle est mal ordonnée : une
// réécriture `/es/precios → /es/tarifs` et une redirection
// `/es/tarifs → /es/precios` vivent côte à côte, pour chaque langue traduite
// (`SLUGS_TRADUITS`, 2026-12-06). Next applique les redirections avant les
// réécritures et ne re-soumet pas la destination d'une réécriture aux
// redirections — mais « la documentation le dit » n'est pas une vérification.
// Une boucle ici rendrait le site injoignable.
console.log(`\n10. Slugs traduits (${TRADUITES.join(', ')}) — service, redirections, aucune boucle`);
{
  const SEGMENTS = SEGMENTS_ROUTAGE;
  const sm = await html('/sitemap.xml');

  for (const l of TRADUITES) {
    // Les pages dont le slug, dans cette langue, diffère du nom de dossier.
    const traduits = Object.entries(SEGMENTS).filter(([dossier, s]) => s[l] !== dossier);

    for (const [dossier, slugs] of traduits) {
      // a) le slug traduit SERT la page, sans redirection
      const neuf = await fetch(`${BASE}/${l}/${slugs[l]}`, { redirect: 'manual' });
      verifier(`/${l}/${slugs[l]} sert la page`, neuf.status === 200, `HTTP ${neuf.status}`);

      // b) l'ancienne adresse (nom de dossier) redirige en permanent, en UN saut
      const vieux = await fetch(`${BASE}/${l}/${dossier}`, { redirect: 'manual' });
      const cible = vieux.headers.get('location') ?? '';
      // ── 301 OU 308 : les deux sont PERMANENTES ────────────────────────
      //
      // `permanent: true` de Next émet un **308**, pas un 301. Ce n'est pas un
      // moindre mal : Google traite les deux à l'identique pour la
      // canonicalisation et le transfert d'autorité, et 308 préserve la
      // méthode HTTP là où 301 autorise historiquement un POST à devenir GET.
      //
      // Ce qui compte, et qui est vérifié : la redirection est PERMANENTE, elle
      // vise la bonne adresse, et elle ne fait qu'un saut.
      const permanente = vieux.status === 301 || vieux.status === 308;
      verifier(
        `/${l}/${dossier} → ${vieux.status} permanent → /${l}/${slugs[l]}`,
        permanente && cible.endsWith(`/${l}/${slugs[l]}`),
        `HTTP ${vieux.status} → ${cible || '(rien)'}`,
      );

      // c) aucune boucle : en suivant les sauts, on ARRIVE quelque part
      const suivi = await fetch(`${BASE}/${l}/${dossier}`, { redirect: 'follow' });
      verifier(`/${l}/${dossier} aboutit sans boucle`, suivi.status === 200, `HTTP ${suivi.status}`);

      // d) le sitemap annonce la nouvelle adresse et PLUS l'ancienne
      verifier(`sitemap annonce /${l}/${slugs[l]}`, sm.corps.includes(`/${l}/${slugs[l]}<`));
      verifier(
        `sitemap n’annonce plus /${l}/${dossier}`,
        !sm.corps.includes(`/${l}/${dossier}<`) && !sm.corps.includes(`/${l}/${dossier}"`),
        'une ancienne adresse traîne encore dans le sitemap',
      );
    }
  }

  // e) le français n'a pas bougé — c'est la moitié qu'une migration casse
  //    sans qu'on la regarde
  for (const dossier of Object.keys(SEGMENTS)) {
    const fr = await fetch(`${BASE}/fr/${dossier}`, { redirect: 'manual' });
    verifier(`/fr/${dossier} intact`, fr.status === 200, `HTTP ${fr.status}`);
  }

  // f) canonical, hreflang et og:url portent le slug TRADUIT, dans chaque langue
  //
  // Les attentes sont DÉRIVÉES de la table, jamais réécrites : un contrôle qui
  // recopie ce qu'il vérifie ne vérifie plus rien le jour où la table change.
  const slugFr = SEGMENTS.tarifs.fr;
  for (const l of TRADUITES) {
    const slug = SEGMENTS.tarifs[l];
    const page = await html(`/${l}/${slug}`);
    verifier(
      `canonical ${l} → /${l}/${slug}`,
      new RegExp(`<link rel="canonical" href="[^"]*/${l}/${slug}"`).test(page.corps),
      'canonical absent ou encore sur le nom de dossier',
    );
    const alt = alternatesDuHead(page.corps);
    verifier(
      `hreflang ${HREFLANG.fr} → /fr/${slugFr} et ${HREFLANG[l]} → /${l}/${slug}`,
      (alt[HREFLANG.fr] ?? '').endsWith(`/fr/${slugFr}`) && (alt[HREFLANG[l]] ?? '').endsWith(`/${l}/${slug}`),
      `${alt[HREFLANG.fr] ?? '(absent)'} · ${alt[HREFLANG[l]] ?? '(absent)'}`,
    );
    // `og:url` manquait sur TOUTES les pages avant le 2026-08-03 : Next ne le
    // déduit pas du canonical. Il doit exister ET porter le slug traduit.
    verifier(
      `og:url → /${l}/${slug}`,
      new RegExp(`property="og:url" content="[^"]*/${l}/${slug}"`).test(page.corps),
      'og:url absent ou sur le mauvais slug',
    );
    // LE SÉLECTEUR DE LANGUE ramène au français : `LanguageToggle` rend un
    // `<a href>` calculé au rendu serveur. Le lien EST dans le HTML.
    verifier(
      `le sélecteur de langue de /${l}/${slug} pointe vers /fr/${slugFr}`,
      new RegExp(`href="/fr/${slugFr}"`).test(page.corps),
      'le lien de bascule est absent ou pointe vers le nom de dossier',
    );
  }
}

// ── 11. UN CHEMIN NU INTÉRIEUR NE NÉGOCIE PAS ─────────────────────────────
//
// Quelle que soit la langue du navigateur, `/tarifs` et l'alias `/octave`
// rendent la même 308 vers le français (décision LOCKED du 2026-11-06,
// voir contrôle 2).
console.log('\n11. Un chemin nu intérieur ne négocie pas (308 invariant)');
{
  for (const l of LOCALES) {
    const r = await fetch(`${BASE}/tarifs`, {
      redirect: 'manual',
      headers: { 'accept-language': ACCEPT[l] },
    });
    const loc = r.headers.get('location') ?? '';
    verifier(
      `/tarifs (${ACCEPT[l].slice(0, 5)}) → /fr/tarifs`,
      loc.endsWith('/fr/tarifs') && r.status === 308,
      `HTTP ${r.status} → ${loc || '(rien)'}`,
    );
  }

  // `/octave` : un alias hérité, résolu lui aussi EN UN SAUT, sans négocier.
  for (const l of ['en', 'de']) {
    const oct = await fetch(`${BASE}/octave`, {
      redirect: 'manual',
      headers: { 'accept-language': ACCEPT[l] },
    });
    const locOct = oct.headers.get('location') ?? '';
    verifier(
      `/octave (${l}) → /fr/sommelier-ia en un saut, en 308 (jamais négocié)`,
      locOct.endsWith('/fr/sommelier-ia') && oct.status === 308,
      `HTTP ${oct.status} → ${locOct || '(rien)'}`,
    );
  }
}

// ── 12. UN SLUG TRADUIT SANS PRÉFIXE VA À SA LANGUE ───────────────────────
// `/pricing` menait à `/fr/pricing`, un 404 (audit du 2026-11-06). Depuis le
// 2026-12-06, tout slug traduit sans préfixe désigne SA langue : `/precios`
// → `/es/precios`, `/preise` → `/de/preise`. Un slug partagé par deux langues
// va à la première de l'ordre en, es, pt, it, de : `/privacy` est anglais
// ET italien, l'anglais gagne ; `/guia` est espagnol ET portugais, l'espagnol
// gagne. Un slug qui est aussi un nom de dossier (`/guide`, `/sommelier-ia`)
// reste un chemin français (contrôle 2).
//
// La liste est DÉRIVÉE de la table : chaque slug traduit est vérifié, dont
// les slugs à barre oblique (`/guia/tu-cava-de-vinos`).
console.log('\n12. Un slug traduit sans préfixe va vers sa langue, en 308');
{
  const ORDRE = ['en', 'es', 'pt', 'it', 'de'];
  const dossiers = new Set(Object.keys(SEGMENTS_ROUTAGE));
  const slugsNus = new Map();
  for (const l of ORDRE) {
    for (const slugs of Object.values(SEGMENTS_ROUTAGE)) {
      const s = slugs[l];
      if (dossiers.has(s) || slugsNus.has(s)) continue;
      slugsNus.set(s, `/${l}/${s}`);
    }
  }
  // Les exemples nommés par la règle, garantis présents dans la liste.
  for (const [depuis, vers] of [
    ['pricing', '/en/pricing'],
    ['precios', '/es/precios'],
    ['preise', '/de/preise'],
    ['guia/tu-cava-de-vinos', '/es/guia/tu-cava-de-vinos'],
    ['privacy', '/en/privacy'],
  ]) {
    verifier(`la table désigne /${depuis} → ${vers}`, slugsNus.get(depuis) === vers, slugsNus.get(depuis) ?? '(absent)');
  }
  for (const [s, vers] of slugsNus) {
    const r = await sansSuivre(`/${s}`, { 'Accept-Language': 'fr-CA' });
    verifier(`/${s} → ${vers} en 308`, r.status === 308 && r.location.endsWith(vers), `${r.status} ${r.location}`);
  }
}

// ── 13. AUCUN MARQUEUR DE TRADUCTION DANS LE HTML SERVI ───────────────────
// Le script du dictionnaire de traduction (`lib/traduction.ts`) n'émet des
// marqueurs `⟦T:…⟧` qu'en mode collecte. Un seul dans une page servie veut
// dire qu'un build de collecte est parti en ligne : le visiteur lirait du
// base64 à la place du texte. Relu sur les corps du contrôle 3, sans refaire
// la requête, pour TOUTES les langues (l'espagnol d'abord, c'est par lui que
// la collecte commence).
console.log('\n13. Aucun marqueur de traduction ⟦T: dans les pages servies');
{
  const es = [...CORPS_SERVIS.entries()].filter(([chemin]) => chemin === '/es' || chemin.startsWith('/es/'));
  const fautifsEs = es.filter(([, corps]) => corps.includes('⟦T:')).map(([chemin]) => chemin);
  verifier(
    `${es.length} pages /es lues, aucune ne porte de marqueur ⟦T:`,
    es.length === PAGES.length && fautifsEs.length === 0,
    fautifsEs.slice(0, 8).join(', '),
  );
  const fautifs = [...CORPS_SERVIS.entries()].filter(([, corps]) => corps.includes('⟦T:')).map(([chemin]) => chemin);
  verifier(
    `${CORPS_SERVIS.size} pages lues dans les ${LOCALES.length} langues, aucune ne porte de marqueur ⟦T:`,
    fautifs.length === 0,
    fautifs.slice(0, 8).join(', '),
  );
}

// ── 14. TOUT LIEN VERS L'APP PORTE LA LANGUE DE LA PAGE ──────────────────
// L'app (v0.189.0) affiche /signup et /login dans la langue de `?lang=`. Un
// lien qui l'oublie envoie un visiteur espagnol sur une inscription dans la
// langue de son navigateur, ou en français (relais de la session de l'app,
// 2026-12-07). Relu sur les corps du contrôle 3 : chaque lien d'inscription ou
// de connexion porte `lang=<langue de la page>`, et l'inscription garde son
// attribution (`utm_source`, `src`) pour qu'AttributionArrivee la reconnaisse.
console.log("\n14. Tout lien vers l'inscription ou la connexion porte la langue de la page");
{
  const LIEN_APP = /href="(https:\/\/app\.iqwine\.ai\/(?:signup|login)[^"]*)"/g;
  let liens = 0;
  const fautifs = [];
  for (const [chemin, corps] of CORPS_SERVIS) {
    const langue = chemin.split('/')[1];
    for (const m of corps.matchAll(LIEN_APP)) {
      liens += 1;
      const url = new URL(m[1].replace(/&amp;/g, '&'));
      const bon =
        url.searchParams.get('lang') === langue &&
        (url.pathname !== '/signup' || (url.searchParams.has('utm_source') && url.searchParams.has('src')));
      if (!bon) fautifs.push(`${chemin} → ${url.pathname}${url.search}`);
    }
  }
  verifier(
    `${liens} liens vers l'app dans ${CORPS_SERVIS.size} pages, tous avec lang=<langue de la page>`,
    liens > CORPS_SERVIS.size && fautifs.length === 0,
    fautifs.slice(0, 6).join(' ; '),
  );
}

// ── LE RÉSUMÉ EST LA DERNIÈRE CHOSE DU FICHIER ────────────────────────────
//
// Il l'était déjà — puis trois sections ont été ajoutées EN DESSOUS, donc après
// le `process.exit`. Elles n'ont jamais tourné, et le script annonçait
// tranquillement « 48/62 contrôles passés » sans mentionner celles qu'il
// n'avait pas exécutées. Un rapport qui compte ce qu'il a fait, sans dire ce
// qu'il n'a pas fait, ment par omission.
//
// ⚠ Toute nouvelle section se place AU-DESSUS de ce bloc.
console.log(`\n${controles - echecs}/${controles} contrôles passés.\n`);
process.exit(echecs === 0 ? 0 : 1);
