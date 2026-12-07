import type { Locale } from '@/lib/locale';

/**
 * LES QUATRE LANGUES DE TRADUCTION — espagnol, portugais, italien, allemand.
 *
 * ── Le principe ───────────────────────────────────────────────────────────
 * Le site est ÉCRIT en deux langues : chaque texte existe en paire
 * (français, anglais), à côté du composant qui l'affiche. Ces paires restent
 * la source. Les quatre autres langues sont des TRADUCTIONS de l'anglais,
 * rangées dans un dictionnaire par langue (`src/lib/traductions/*.json`),
 * dont la clé est le texte anglais exact.
 *
 * Ce choix garde intacts les soixante-dix fichiers qui écrivent leurs textes
 * en place : un composant ne sait pas qu'il existe quatre langues de plus.
 *
 * ── Ce qui arrive quand l'anglais change ──────────────────────────────────
 * La clé ne correspond plus : la page retombe sur l'ANGLAIS, jamais sur un
 * vide ni sur une ancienne traduction devenue fausse. Le mode collecte
 * (`NEXT_PUBLIC_TRAD_COLLECTE=1`, voir `scripts/collecter-traductions.mjs`)
 * marque chaque texte sans traduction dans le HTML produit, pour qu'aucune
 * absence ne passe inaperçue avant une mise en ligne.
 *
 * ── Et le français ? ──────────────────────────────────────────────────────
 * Il n'est jamais traduit : il est servi tel qu'écrit. Mais il accompagne
 * l'anglais dans la collecte, parce qu'un traducteur qui voit les deux
 * versions comprend le SENS, pas seulement les mots.
 */

export type LangueSource = 'fr' | 'en';
export type LangueTraduite = Exclude<Locale, LangueSource>;

/** Un texte écrit dans les deux langues sources. */
export type Bilingue<T = string> = { fr: T; en: T };

/**
 * ── Où vivent les dictionnaires ───────────────────────────────────────────
 * PAS dans le paquet JavaScript : les importer ici les ferait télécharger
 * tous les quatre, sur chaque page, à chaque visiteur, même anglophone.
 *
 *   · au SERVEUR (construction), `traductions/serveur.ts`, importé par le
 *     layout, les pose sur `globalThis` ;
 *   · au NAVIGATEUR, le layout charge `/trad/<langue>.<empreinte>.js` avant
 *     l'hydratation (`scripts/generer-traductions.mjs`) : un seul fichier, celui
 *     de la langue servie, mis en cache un an.
 *
 * Le rendu serveur et l'hydratation lisent donc le même texte.
 */
type Dictionnaires = Partial<Record<LangueTraduite, Record<string, string>>>;

declare global {
  var __IQW_TRAD__: Dictionnaires | undefined;
}

function dictionnaire(locale: LangueTraduite): Record<string, string> {
  return globalThis.__IQW_TRAD__?.[locale] ?? {};
}

const COLLECTE = process.env.NEXT_PUBLIC_TRAD_COLLECTE === '1';

function base64url(s: string): string {
  const octets = new TextEncoder().encode(s);
  let bin = '';
  for (const o of octets) bin += String.fromCharCode(o);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** Le marqueur de collecte : la paire source, lisible depuis le HTML produit. */
function marqueur(en: string, fr?: string): string {
  return `⟦T:${base64url(JSON.stringify(fr === undefined ? { en } : { fr, en }))}⟧`;
}

/** Un texte qui ne porte aucune lettre (prix, ponctuation, chiffre) ne se traduit pas. */
function sansLettre(s: string): boolean {
  return !/\p{L}/u.test(s);
}

/**
 * Traduit un texte ANGLAIS vers la langue servie.
 *
 * `fr` et `en` : rendus tels quels (le français ne passe pas ici, voir
 * `choisir`). Autre langue : le dictionnaire, sinon l'anglais.
 */
export function traduire(locale: Locale, en: string, fr?: string): string {
  if (locale === 'en') return en;
  if (locale === 'fr') return fr ?? en;
  if (en.trim() === '' || sansLettre(en)) return en;
  const trouve = dictionnaire(locale)[en];
  if (trouve !== undefined) return trouve;
  return COLLECTE ? marqueur(en, fr) : en;
}

/** Le remplaçant de `locale === 'fr' ? fr : en`, pour les six langues. */
export function choisir(locale: Locale, fr: string, en: string): string {
  return locale === 'fr' ? fr : traduire(locale, en, fr);
}

/**
 * Le remplaçant de `objet[locale]` quand l'objet n'a que `fr` et `en`.
 *
 * Les valeurs peuvent être des chaînes, des tableaux ou des objets : chaque
 * chaîne de la version anglaise est traduite, et appariée à la chaîne
 * française de même position pour la collecte. Les clés ne le sont jamais.
 */
export function localiser<T>(objet: Bilingue<T> & Partial<Record<Locale, T>>, locale: Locale): T {
  // Un objet qui porte DÉJÀ la langue (texte légal venu de l'app) la sert telle quelle.
  const direct = objet[locale];
  if (direct !== undefined) return direct;
  if (locale === 'fr') return objet.fr;
  if (locale === 'en') return objet.en;
  return traduireProfond(locale, objet.en, objet.fr) as T;
}

/** Ce qui ne se traduit pas : une adresse, un chemin, un identifiant, une couleur. */
function technique(s: string): boolean {
  return /^(https?:\/\/|mailto:|tel:|\/\S|#)/.test(s) || /^[\w.-]+@[\w.-]+$/.test(s);
}

export function traduireProfond(locale: LangueTraduite, en: unknown, fr?: unknown): unknown {
  if (typeof en === 'string') {
    if (technique(en)) return en;
    return traduire(locale, en, typeof fr === 'string' ? fr : undefined);
  }
  if (Array.isArray(en)) {
    const frTab = Array.isArray(fr) ? fr : [];
    return en.map((v, i) => traduireProfond(locale, v, frTab[i]));
  }
  if (en && typeof en === 'object' && Object.getPrototypeOf(en) === Object.prototype) {
    const frObj = (fr && typeof fr === 'object' ? fr : {}) as Record<string, unknown>;
    return Object.fromEntries(
      Object.entries(en as Record<string, unknown>).map(([k, v]) => [
        k,
        traduireProfond(locale, v, frObj[k]),
      ]),
    );
  }
  return en;
}

/**
 * Remplit `{nom}` dans un texte traduit. Pour les phrases qui portent un
 * nombre ou un nom : la CLÉ du dictionnaire garde `{nom}`, jamais la valeur,
 * sinon chaque valeur ferait une clé différente et aucune ne serait traduite.
 */
export function formater(gabarit: string, valeurs: Record<string, string | number>): string {
  return gabarit.replace(/\{(\w+)\}/g, (m, cle: string) =>
    cle in valeurs ? String(valeurs[cle]) : m,
  );
}
