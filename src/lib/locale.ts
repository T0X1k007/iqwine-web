/**
 * LA LANGUE EST DANS L'URL — et nulle part ailleurs (MFP-09, GO d'Eric).
 *
 * ── Ce que ce module remplace ─────────────────────────────────────────────
 * Le site choisissait sa langue côté CLIENT : `localStorage`, lu après le
 * montage. Trois conséquences, toutes silencieuses :
 *
 *   · un robot ne voyait JAMAIS que le rendu par défaut, le français. Tout le
 *     contenu anglais était invisible pour Google et Bing ;
 *   · **deux langues vivaient sous une même URL** — ce que les moteurs
 *     traitent comme du contenu instable, et ce qu'aucun `hreflang` ne peut
 *     décrire ;
 *   · sans JavaScript, il n'y avait pas d'anglais du tout.
 *
 * Désormais la langue est un SEGMENT D'URL. Elle est donc connue au moment du
 * rendu serveur, avant toute hydratation, et chaque langue a sa page.
 *
 * ── Ce module ne doit RIEN importer de client ─────────────────────────────
 * Il est lu par le middleware, par `generateMetadata`, par le sitemap et par
 * les composants serveur. Une seule dépendance vers React le rendrait
 * inutilisable dans le middleware — et l'on se retrouverait à réécrire la
 * négociation ailleurs, donc à la voir diverger.
 */

/**
 * Six langues depuis le 2026-12-06 (décision d'Eric) : l'anglais est la
 * langue PRODUIT, le français la langue d'origine, et quatre traductions
 * (`lib/traduction.ts`). L'ordre est celui du sélecteur.
 */
export const LOCALES = ['en', 'fr', 'es', 'pt', 'it', 'de'] as const;
export type Locale = (typeof LOCALES)[number];

/**
 * Le REPLI final de la négociation : l'ANGLAIS (décision d'Eric, 2026-12-06).
 *
 * C'est ce qu'on sert quand ni le souvenir, ni le profil, ni le navigateur ne
 * disent rien d'une langue que le site parle. Un visiteur dont le navigateur
 * dit français reçoit toujours le français : seul le cas muet a changé.
 * Remplace le repli français du lancement au Québec.
 */
export const DEFAULT_LOCALE: Locale = 'en';

/**
 * Où va une ANCIENNE adresse sans langue qui n'est pas un slug traduit
 * (`/tarifs`, `/octave`) : vers le français, parce que ce sont des slugs
 * français, et toujours la même cible (308 invariante, décision LOCKED du
 * 2026-11-06, point 1). Distinct du repli de la négociation, qui ne
 * s'applique qu'à la racine.
 */
export const LANGUE_DES_CHEMINS_NUS: Locale = 'fr';

/** Étiquette BCP-47, pour `<html lang>`, `hreflang` et `Intl`. */
export const BCP47: Record<Locale, string> = {
  en: 'en',
  fr: 'fr-CA',
  es: 'es',
  pt: 'pt-BR',
  it: 'it',
  de: 'de',
};

/**
 * Les codes `hreflang` : la LANGUE seule, sans pays. Le site vise désormais
 * tous les lecteurs d'une langue (« en-CA » restreignait l'anglais au Canada
 * aux yeux de Google). Le portugais est écrit au Brésil mais s'adresse à tous.
 */
export const HREFLANG: Record<Locale, string> = {
  en: 'en',
  fr: 'fr',
  es: 'es',
  pt: 'pt',
  it: 'it',
  de: 'de',
};

/** `og:locale` exige la forme langue_PAYS. */
export const OG_LOCALE: Record<Locale, string> = {
  en: 'en_US',
  fr: 'fr_CA',
  es: 'es_ES',
  pt: 'pt_BR',
  it: 'it_IT',
  de: 'de_DE',
};

/** Nom de la langue dans SA propre langue — jamais traduit. */
export const LOCALE_NAME: Record<Locale, string> = {
  en: 'English',
  fr: 'Français',
  es: 'Español',
  pt: 'Português',
  it: 'Italiano',
  de: 'Deutsch',
};

/**
 * LES SLUGS SONT TRADUITS — une adresse anglaise se lit en anglais.
 *
 * ── Le défaut que cela corrige ────────────────────────────────────────────
 * Les pages anglaises existaient, étaient réellement en anglais et étaient
 * correctement déclarées en `hreflang` — mais leurs adresses restaient
 * françaises : `iqwine.ai/en/notre-maison`, `/en/confidentialite`. Deux coûts,
 * et le second est le plus lourd :
 *
 *   · un lecteur anglophone voit une adresse qu'il ne comprend pas, à l'endroit
 *     précis où il décide s'il est au bon endroit — dans la barre d'adresse,
 *     dans un résultat de recherche, dans un lien partagé ;
 *   · le slug est l'un des rares signaux de pertinence que Google lit sans
 *     ambiguïté. `/en/pricing` dit ce que `/en/tarifs` ne dira jamais à
 *     quelqu'un qui cherche « wine cellar app pricing ».
 *
 * ── Pourquoi MAINTENANT, et pas après le lancement (décision d'Eric) ──────
 * Une migration d'URL coûte d'autant plus cher que les anciennes adresses ont
 * accumulé de l'autorité. Aujourd'hui elles n'en ont presque aucune : le site
 * vient d'être indexé. Dans six mois, la même opération se paierait en
 * classement perdu.
 *
 * ── LA CLÉ EST LE NOM DU DOSSIER, pas le slug français ────────────────────
 * Les dossiers de `app/[locale]/` portent des noms français — c'est
 * l'identifiant INTERNE d'une page, celui qui ne change jamais. `localePath`
 * traduit vers l'extérieur, `splitLocalePath` retraduit vers l'intérieur, et
 * tout le reste du site continue de raisonner en chemins canoniques sans
 * savoir qu'une traduction existe.
 *
 * C'est ce qui rend la migration tenable : sitemap, `hreflang`, canonical,
 * sélecteur de langue, données structurées et middleware passent tous par ces
 * deux fonctions. Aucun d'eux n'a été modifié.
 */
export const SEGMENTS: Record<string, Record<Locale, string>> = {
  'sommelier-ia': { fr: 'sommelier-ia', en: 'ai-sommelier', es: 'sumiller-ia', pt: 'sommelier-ia', it: 'sommelier-ia', de: 'ki-sommelier' },
  'le-film': { fr: 'le-film', en: 'the-film', es: 'la-pelicula', pt: 'o-filme', it: 'il-film', de: 'der-film' },
  // « Apogée » n'a pas d'équivalent d'un mot en anglais œnologique courant.
  // Le titre anglais de la page dit déjà « Drinking window » — le slug le suit,
  // parce qu'un slug qui contredit son titre est un slug qu'on retraduira.
  apogee: { fr: 'apogee', en: 'drinking-window', es: 'momento-optimo-del-vino', pt: 'janela-de-consumo', it: 'finestra-di-beva', de: 'trinkreife' },
  // « recevoir » (2026-08-13) puis « recherche » (2026-08-14) ont été
  // ABSORBÉES — par /accord-mets-vins et /choisir-un-vin respectivement :
  // leurs entrées sont retirées, les alias ci-dessous et les redirections de
  // next.config prennent le relais pour toutes leurs anciennes adresses.
  tarifs: { fr: 'tarifs', en: 'pricing', es: 'precios', pt: 'precos', it: 'prezzi', de: 'preise' },
  // ── Architecture Fonctions (validée par Eric le 2026-08-13) ─────────────
  // Cette table ne déclare que ce qui EXISTE — le vérificateur de routage en
  // dérive ses contrôles. Chaque future page Fonction ajoutera son entrée À SA
  // NAISSANCE (ordre L). Tous les slugs EN réservés le 2026-08-13 sont nés.
  fonctions: { fr: 'fonctions', en: 'features', es: 'funciones', pt: 'recursos', it: 'funzionalita', de: 'funktionen' },
  'choisir-un-vin': { fr: 'choisir-un-vin', en: 'how-to-choose-wine', es: 'como-elegir-un-vino', pt: 'como-escolher-vinho', it: 'come-scegliere-il-vino', de: 'wein-auswaehlen' },
  'cellier-intelligent': { fr: 'cellier-intelligent', en: 'wine-cellar-app', es: 'app-cava-de-vinos', pt: 'app-adega-de-vinhos', it: 'app-cantina-vini', de: 'weinkeller-app' },
  'accord-mets-vins': { fr: 'accord-mets-vins', en: 'wine-pairing', es: 'maridaje-de-vinos', pt: 'harmonizacao-de-vinhos', it: 'abbinamento-cibo-vino', de: 'wein-zum-essen' },
  'carte-des-vins': { fr: 'carte-des-vins', en: 'wine-list', es: 'carta-de-vinos', pt: 'carta-de-vinhos', it: 'carta-dei-vini', de: 'weinkarte' },
  'notre-maison': { fr: 'notre-maison', en: 'our-story', es: 'nuestra-historia', pt: 'nossa-historia', it: 'la-nostra-storia', de: 'ueber-uns' },
  // ── Lot de contenus de l'audit du 2026-11-06 ─────────────────────────────
  // Le Guide d'Octave, rapatrié de l'application (noindex) : un accueil et
  // deux pages thématiques. Les clés à barre oblique sont des chemins
  // complets : `localePath` et `splitLocalePath` traduisent le chemin entier,
  // et les réécritures de `next.config` en dérivent comme pour les autres.
  guide: { fr: 'guide', en: 'guide', es: 'guia', pt: 'guia', it: 'guida', de: 'ratgeber' },
  'guide/conseils-d-octave': { fr: 'guide/conseils-d-octave', en: 'guide/octave-advice', es: 'guia/consejos-de-octave', pt: 'guia/dicas-do-octave', it: 'guida/consigli-di-octave', de: 'ratgeber/octaves-tipps' },
  'guide/votre-cave': { fr: 'guide/votre-cave', en: 'guide/your-cellar', es: 'guia/tu-cava-de-vinos', pt: 'guia/sua-adega', it: 'guida/la-tua-cantina', de: 'ratgeber/ihr-weinkeller' },
  // Une seule page comparative, honnête, datée et sourcée.
  'comparatif-applications-vin': { fr: 'comparatif-applications-vin', en: 'wine-app-comparison', es: 'comparativa-apps-de-vino', pt: 'comparativo-apps-de-vinho', it: 'confronto-app-vino', de: 'wein-apps-vergleich' },
  // Identiques dans les deux langues : on les déclare quand même, pour que la
  // table soit la liste EXHAUSTIVE des pages et non un cas particulier.
  contact: { fr: 'contact', en: 'contact', es: 'contacto', pt: 'contato', it: 'contatti', de: 'kontakt' },
  // L'assistance publique (2026-09-16). Même mot dans les deux langues, comme
  // « contact » : c'est l'adresse qu'on déclare aux boutiques d'applications,
  // et une adresse de support qui change de mot selon la langue est une
  // adresse qu'on recopie de travers dans une console de publication.
  support: { fr: 'support', en: 'support', es: 'support', pt: 'support', it: 'support', de: 'support' },
  conditions: { fr: 'conditions', en: 'terms', es: 'condiciones', pt: 'termos', it: 'termini', de: 'nutzungsbedingungen' },
  confidentialite: { fr: 'confidentialite', en: 'privacy', es: 'privacidad', pt: 'privacidade', it: 'privacy', de: 'datenschutz' },
  beta: { fr: 'beta', en: 'beta', es: 'beta', pt: 'beta', it: 'beta', de: 'beta' },
};

/** Slug localisé → segment canonique. Construit une seule fois. */
const CANONIQUE: Record<Locale, Record<string, string>> = LOCALES.reduce(
  (acc, locale) => {
    acc[locale] = Object.fromEntries(
      Object.entries(SEGMENTS).map(([canonique, slugs]) => [slugs[locale], canonique]),
    );
    return acc;
  },
  {} as Record<Locale, Record<string, string>>,
);

/** Le slug PUBLIC d'une page dans une langue. Inconnu → inchangé. */
export function segmentLocalise(canonique: string, locale: Locale): string {
  return SEGMENTS[canonique]?.[locale] ?? canonique;
}

/** L'inverse : le segment canonique derrière un slug public. */
export function segmentCanonique(slug: string, locale: Locale): string {
  return CANONIQUE[locale]?.[slug] ?? slug;
}

/**
 * LES ALIAS — d'anciennes adresses qui désignent une page existante.
 *
 * `/octave` était le nom de la page du sommelier avant qu'elle ne s'appelle
 * `/sommelier-ia`. Elle a été liée, partagée, indexée sous ce nom.
 *
 * Elle est résolue ICI plutôt que par une redirection de configuration, et la
 * raison tient en un mot : LA LANGUE. Une redirection de `next.config` ne peut
 * pas négocier — elle enverrait tout le monde vers le français, ou créerait un
 * second saut vers le chemin nu. Résolue dans le middleware, `/octave` devient
 * `/en/ai-sommelier` pour un anglophone, en UN saut.
 */
export const ALIAS: Record<string, string> = {
  octave: 'sommelier-ia',
  // /recevoir absorbée par la page Accords (2026-08-13) : le chemin nu garde
  // la négociation de langue et atterrit en UN saut sur la bonne version.
  recevoir: 'accord-mets-vins',
  // /recherche absorbée par /choisir-un-vin (2026-08-14) : même mécanique.
  recherche: 'choisir-un-vin',
};

/** Résout un chemin nu vers son segment canonique. `/octave` → `/sommelier-ia`. */
export function resoudreAlias(rest: string): string {
  const seg = rest.replace(/^\//, '');
  const cible = ALIAS[seg];
  return cible ? `/${cible}` : rest;
}

export function isLocale(v: unknown): v is Locale {
  return typeof v === 'string' && (LOCALES as readonly string[]).includes(v);
}

/**
 * Le cookie de langue — MÊME NOM que celui de l'application.
 *
 * ── Ce que ce partage de nom résout ──────────────────────────────────────
 * L'application écrit `iqwine-locale` depuis `User.locale`, la langue du
 * PROFIL. Dès que ce cookie porte un domaine couvrant les deux hôtes
 * (`.iqwine.ai`), le site marketing le lit sans code supplémentaire : la
 * priorité « langue du profil pour un utilisateur connecté » tombe d'elle-même.
 *
 * ── L'ordre réel, et pourquoi il vaut mieux qu'une cascade rigide ────────
 * Les deux premières priorités d'Eric — choix mémorisé, puis langue du profil —
 * écrivent le MÊME cookie. C'est donc le geste le plus RÉCENT qui l'emporte :
 * changer sa langue dans l'application la propage au site, cliquer FR/EN sur le
 * site l'emporte à son tour. Une cascade à quatre niveaux, elle, aurait figé
 * une préséance et fait ignorer l'un des deux gestes selon l'ordre — sans
 * jamais dire lequel.
 *
 * Viennent ensuite `Accept-Language`, puis le repli.
 *
 * ── Ce que le cookie ne fait JAMAIS ──────────────────────────────────────
 * Il ne sert qu'à la redirection depuis un chemin sans langue. Une fois sur
 * `/fr/…` ou `/en/…`, c'est l'URL qui décide : le cookie ne peut pas
 * contredire le chemin, sinon on retomberait sur « deux langues sous une même
 * URL ».
 */
export const LOCALE_COOKIE = 'iqwine-locale';

/** Un an : un choix de langue n'a pas de raison d'expirer avant. */
export const LOCALE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

/**
 * Découpe un chemin en (langue, reste).
 *
 * `/fr/tarifs`  → `{ locale: 'fr', rest: '/tarifs' }`
 * `/en/pricing` → `{ locale: 'en', rest: '/tarifs' }`  ← retraduit
 * `/tarifs`     → `{ locale: null, rest: '/tarifs' }`
 */
export function splitLocalePath(pathname: string): { locale: Locale | null; rest: string } {
  const segments = pathname.split('/');
  const premier = segments[1];
  if (isLocale(premier)) {
    const brut = '/' + segments.slice(2).join('/');
    const nettoye = brut === '/' ? '/' : brut.replace(/\/$/, '');
    // Retraduction vers le segment CANONIQUE : `/en/pricing` rend `/tarifs`.
    // Sans cela, le sélecteur de langue enverrait `/fr/pricing`, qui n'existe
    // pas — et le changement de langue perdrait la page qu'il doit préserver.
    const seg = nettoye.slice(1);
    const rest = seg ? `/${segmentCanonique(seg, premier)}` : '/';
    return { locale: premier, rest };
  }
  return { locale: null, rest: pathname };
}

/** Construit l'URL localisée d'un chemin nu. `/tarifs` + `en` → `/en/pricing`. */
export function localePath(rest: string, locale: Locale): string {
  const propre = rest === '/' ? '' : rest.startsWith('/') ? rest : `/${rest}`;
  const seg = propre.slice(1);
  return `/${locale}${seg ? `/${segmentLocalise(seg, locale)}` : ''}`;
}

/**
 * L'équivalent EXACT de la page courante dans l'autre langue.
 *
 * C'est l'exigence n°4 : un sélecteur qui renverrait à l'accueil ferait perdre
 * sa page à quiconque change de langue, et c'est le moment précis où il ne faut
 * pas la lui faire perdre.
 */
export function alternatePath(pathname: string, cible: Locale): string {
  const { rest } = splitLocalePath(pathname);
  return localePath(rest, cible);
}

/**
 * Négocie la langue depuis `Accept-Language`.
 *
 * ── Jamais l'adresse IP ───────────────────────────────────────────────────
 * Exigence n°6, et elle est fondée : un Québécois anglophone en voyage, un
 * francophone derrière un VPN, un robot indexant depuis la Californie — l'IP
 * dit d'où part la requête, jamais quelle langue on lit. La rediriger sur cette
 * base, c'est se tromper sur exactement les gens qu'on cherche à servir.
 *
 * ── Et jamais autre chose qu'une redirection INITIALE ─────────────────────
 * Cette négociation ne s'applique qu'à la racine, et seulement en l'absence de
 * choix mémorisé. Un choix manuel l'emporte toujours (exigence n°2).
 */
export function negotiateLocale(acceptLanguage: string | null | undefined): Locale {
  if (!acceptLanguage) return DEFAULT_LOCALE;

  const candidats = acceptLanguage
    .split(',')
    .map((part) => {
      const [tag, ...params] = part.trim().split(';');
      const q = params.find((p) => p.trim().startsWith('q='));
      const poids = q ? Number.parseFloat(q.split('=')[1] ?? '1') : 1;
      return { tag: (tag ?? '').trim().toLowerCase(), poids: Number.isNaN(poids) ? 0 : poids };
    })
    .filter((c) => c.tag.length > 0)
    .sort((a, b) => b.poids - a.poids);

  for (const c of candidats) {
    // `en-CA`, `en-US`, `en` → anglais. Idem pour le français.
    const base = c.tag.split('-')[0];
    if (isLocale(base)) return base;
    if (c.tag === '*') return DEFAULT_LOCALE;
  }
  return DEFAULT_LOCALE;
}

/**
 * L'origine canonique du site.
 *
 * ── La bascule a EU LIEU le 2026-08-02 ────────────────────────────────────
 * Elle est lue depuis l'environnement, en un seul endroit — et c'est ce qui a
 * permis de déplacer ENSEMBLE les canonicals, les `hreflang`, le sitemap, les
 * données structurées et les redirections, en une opération.
 *
 * Le repli suit maintenant la variable : `https://iqwine.ai`, **l'apex**, pas
 * `www.` — depuis la bascule, c'est `www.` qui redirige vers l'apex, et non
 * l'inverse. Laisser l'ancienne valeur ferait annoncer un domaine mort partout
 * où la variable manque, sans qu'aucun build n'échoue : la panne la plus chère
 * d'une migration est celle qui a l'air d'avoir réussi.
 */
export const SITE_ORIGIN = (
  process.env.NEXT_PUBLIC_SITE_URL || 'https://iqwine.ai'
).replace(/\/$/, '');

/** URL absolue et canonique d'un chemin nu, dans une langue. */
export function absoluteUrl(rest: string, locale: Locale): string {
  return `${SITE_ORIGIN}${localePath(rest, locale)}`;
}

/**
 * Le bloc `alternates` de Next : canonical + hreflang + x-default.
 *
 * ── `x-default` : la RACINE pour l'accueil, la page française ailleurs ─────
 * L'accueil garde son point d'entrée NEUTRE, `https://iqwine.ai/`, qui négocie
 * et oriente : c'est le cas d'usage que Google documente pour `x-default`
 * (la page qui détecte et redirige), et la décision d'Eric s'y applique telle
 * quelle.
 *
 * Les pages intérieures, elles, désignaient aussi leur chemin nu (`/tarifs`),
 * qui répondait par une redirection TEMPORAIRE. Search Console a mesuré ce que
 * cela coûtait (inspection du 2026-11-06) : Google retenait ces chemins nus
 * comme canoniques et classait les 13 pages françaises intérieures en
 * « Page en double : Google n'a pas choisi la même URL canonique que
 * l'utilisateur ». Une 307 dit « la vraie adresse, c'est moi » ; Google l'a
 * cru. Les paires hreflang pointaient alors vers des pages hors de l'index.
 *
 * Le `x-default` d'une page intérieure désigne donc sa version française, le
 * repli que le chemin nu sert de toute façon à qui n'exprime aucune langue, et
 * le chemin nu redirige en 308 vers elle (voir `middleware.ts`).
 *
 * ── Et pourquoi la racine peut, elle, rediriger ───────────────────────────
 * Un `canonical` ne doit jamais pointer vers une redirection : il désigne LA
 * page. `x-default` désigne au contraire un comportement, et Google documente
 * explicitement la page d'accueil qui détecte et redirige comme son cas
 * d'usage. Les deux règles ne répondent pas à la même question.
 */
export function alternatesFor(rest: string, locale: Locale) {
  return {
    canonical: absoluteUrl(rest, locale),
    languages: {
      ...Object.fromEntries(LOCALES.map((l) => [HREFLANG[l], absoluteUrl(rest, l)])),
      // L'accueil : la racine neutre, qui négocie. Une page intérieure : sa
      // version ANGLAISE depuis le 2026-12-06 (langue produit, décision
      // d'Eric), jamais un chemin nu qui redirige (voir plus haut).
      'x-default': rest === '/' ? `${SITE_ORIGIN}/` : absoluteUrl(rest, DEFAULT_LOCALE),
    },
  };
}

/**
 * Résout un chemin SANS langue vers son adresse localisée, en un saut.
 *
 * Un slug traduit désigne sa langue (`/pricing` → `/en/pricing`,
 * `/precios` → `/es/precios`) ; tout autre chemin, slug français ou alias,
 * part vers le français (`LANGUE_DES_CHEMINS_NUS`). L'anglais est essayé en
 * premier : c'était déjà le cas, et `privacy` est aussi le slug italien.
 * Partagé par `middleware.ts` et le Worker Cloudflare.
 */
export function cheminNuVersLocalise(rest: string): string {
  const [premier, ...suite] = rest.replace(/^\//, '').split('/');
  if (premier) {
    // Un slug à barre oblique (`guia/tu-bodega`) se reconnaît en entier.
    const entier = rest.replace(/^\//, '');
    const ordre = ['en', 'es', 'pt', 'it', 'de'] as const;
    // Le chemin ENTIER d'abord, dans toutes les langues : `guia/sua-adega`
    // est portugais, même si `guia` seul est aussi le slug espagnol.
    for (const l of ordre) {
      const canEntier = segmentCanonique(entier, l);
      if (canEntier !== entier) return localePath(`/${canEntier}`, l);
    }
    for (const l of ordre) {
      const can = segmentCanonique(premier, l);
      if (can !== premier) return localePath(['', can, ...suite].join('/'), l);
    }
  }
  return localePath(resoudreAlias(rest), LANGUE_DES_CHEMINS_NUS);
}
