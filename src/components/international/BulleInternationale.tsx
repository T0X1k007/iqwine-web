'use client';

import { useEffect, useRef, useState } from 'react';
import { Globe } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { useLocale } from '@/lib/i18n';
import { choisir } from '@/lib/traduction';
import {
  LOCALES,
  LOCALE_NAME,
  LOCALE_COOKIE,
  LOCALE_COOKIE_MAX_AGE,
  BCP47,
  HREFLANG,
  alternatePath,
  type Locale,
} from '@/lib/locale';

/**
 * LA BULLE INTERNATIONALE, l'annonce du lancement en six langues
 * (décision d'Eric, 2026-12-06), posée au-dessus du H1 du hero.
 *
 * ── La forme ──────────────────────────────────────────────────────────────
 * Une pastille ivoire à filet d'or, puis, dessous, le rail des six langues.
 *
 *   · le MOT D'ACCUEIL (« Welcome », « Bienvenue »…) est le seul endroit du
 *     site où des mots étrangers vivent dans le code : ce ne sont pas des
 *     traductions d'interface, ce sont six langues qui se présentent elles-
 *     mêmes, chacune avec son attribut `lang` ;
 *   · il arrive FLOU puis devient net, l'écho exact de la « mise au point »
 *     de la bouteille focale du hero ;
 *   · les six mots sont empilés dans la même cellule de grille : la cellule
 *     prend la largeur du plus long, seule l'opacité change. Aucun décalage
 *     de mise en page, jamais ;
 *   · il fait UN seul tour, puis revient se poser sur la langue du visiteur.
 *     Pas de boucle infinie (WCAG 2.2.2) ; pause au survol et au focus ;
 *     coupé sous `prefers-reduced-motion`. Sans JavaScript, la langue du
 *     visiteur s'affiche, immobile : le rendu serveur est déjà complet.
 *
 * ── Pourquoi des codes et des noms, jamais des drapeaux ───────────────────
 * Un drapeau désigne un pays, pas une langue : le drapeau espagnol pour un
 * Mexicain, le portugais pour un Brésilien. Le rail montre le nom NATIF
 * (`LOCALE_NAME`) dès 640 px, le code sur mobile, et le lecteur d'écran
 * entend toujours le nom natif.
 *
 * ── Les liens ─────────────────────────────────────────────────────────────
 * De vrais liens `<a>` (rechargement complet) vers l'équivalent EXACT de la page courante, comme le
 * sélecteur de la barre : utilisables sans script, découvrables par un robot,
 * `hrefLang` et `lang` posés. Le clic mémorise le choix (même cookie que
 * `LanguageToggle`), sans empêcher la navigation.
 *
 * ── Contraste (sur `papier` #f7f1e6) ──────────────────────────────────────
 * Texte : `encre` (≈ 15:1) et `encre-2` (≈ 5,4:1). La langue courante en
 * `bordeaux-jour` (≈ 9:1). L'or (`or-jour`, ≈ 3,2:1) ne porte AUCUN texte :
 * filet, point et soulignement seulement.
 */

const ACCUEIL: Record<Locale, string> = {
  en: 'Welcome',
  fr: 'Bienvenue',
  es: 'Bienvenido',
  pt: 'Bem-vindo',
  it: 'Benvenuto',
  de: 'Willkommen',
};

/** Attente avant le premier mot : la mise au point de la bouteille joue d'abord. */
const DELAI_DEPART_MS = 1600;
/** Temps de lecture de chaque mot. */
const DUREE_MOT_MS = 1700;

export default function BulleInternationale() {
  const { locale } = useLocale();
  const pathname = usePathname() ?? '/';
  const t = (fr: string, en: string) => choisir(locale, fr, en);

  const depart = LOCALES.indexOf(locale);
  /** Pas parcourus depuis la langue du visiteur : 0 au rendu serveur, 6 = retour. */
  const [pas, setPas] = useState(0);
  const enPause = useRef(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    // Lu ICI plutôt que via `usePrefersReducedMotion` : le crochet rend
    // `false` au premier rendu, ce qui laisserait partir le tour une fois.
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let courant = 0;
    let minuterie: ReturnType<typeof setTimeout>;
    const avancer = () => {
      if (!enPause.current && !document.hidden) {
        courant += 1;
        setPas(courant);
      }
      if (courant < LOCALES.length) minuterie = setTimeout(avancer, DUREE_MOT_MS);
    };
    minuterie = setTimeout(avancer, DELAI_DEPART_MS);
    return () => clearTimeout(minuterie);
  }, []);

  const visible = LOCALES[(depart + pas) % LOCALES.length];

  function memoriser(cible: Locale) {
    if (typeof document === 'undefined') return;
    document.cookie = `${LOCALE_COOKIE}=${cible}; path=/; max-age=${LOCALE_COOKIE_MAX_AGE}; SameSite=Lax; Secure`;
  }

  const pause = () => {
    enPause.current = true;
  };
  const reprise = () => {
    enPause.current = false;
  };

  return (
    <div
      className="mb-8 md:mb-10"
      onMouseEnter={pause}
      onMouseLeave={reprise}
      onFocus={pause}
      onBlur={reprise}
    >
      {/* La pastille */}
      <p className="inline-flex max-w-full items-center gap-3 rounded-[20px] border border-or-jour/35 bg-papier/85 py-2 pl-3.5 pr-4 shadow-[0_1px_0_rgba(255,255,255,0.7)_inset,0_8px_24px_-12px_rgba(60,38,18,0.28)] backdrop-blur-sm sm:gap-3.5 sm:pl-4 sm:pr-5">
        {/* Le point d'or, un reflet de laiton, purement décoratif */}
        <span
          aria-hidden
          className="relative h-1.5 w-1.5 shrink-0 rounded-full bg-or-jour shadow-[0_0_0_3px_rgba(169,129,47,0.16)]"
        />

        {/* Le mot d'accueil : six mots dans UNE cellule, la plus large fixe la taille */}
        <span aria-hidden className="grid shrink-0">
          {LOCALES.map((l) => {
            const actif = l === visible;
            return (
              <span
                key={l}
                lang={BCP47[l]}
                className={`col-start-1 row-start-1 whitespace-nowrap font-[family-name:var(--font-display)] text-[17px] italic leading-none text-bordeaux-jour transition-[opacity,filter] duration-700 ease-[cubic-bezier(.32,.72,.16,1)] motion-reduce:transition-none sm:text-[18px] ${
                  actif ? 'opacity-100 blur-0' : 'opacity-0 blur-[5px]'
                }`}
              >
                {ACCUEIL[l]}
              </span>
            );
          })}
        </span>

        <span aria-hidden className="h-4 w-px shrink-0 bg-or-jour/45" />

        <span className="min-w-0 text-[13px] font-medium leading-snug text-encre sm:text-[14px]">
          {t('Octave parle désormais votre langue.', 'Octave now speaks your language.')}
        </span>
      </p>

      {/* Le rail des six langues */}
      <nav
        aria-label={t('Langues du site', 'Site languages')}
        className="mt-3 inline-flex max-w-full flex-col items-start gap-1.5 rounded-[18px] border border-or-jour/40 bg-papier/90 px-3.5 py-2 shadow-[0_8px_24px_-14px_rgba(60,38,18,0.35)] backdrop-blur-sm sm:gap-x-4 sm:px-4"
      >
        {/* Une annonce, pas un compte : « disponible dans le monde entier »
            dit le lancement, et les langues à côté le prouvent (Eric,
            2026-12-06 : pas de « 6 langues » écrit). */}
        <span className="inline-flex items-center gap-2 text-[11.5px] font-semibold uppercase tracking-[0.16em] text-bordeaux-jour sm:text-[12.5px]">
          <Globe aria-hidden="true" className="h-4 w-4 shrink-0" strokeWidth={1.6} />
          {t('Maintenant disponible dans le monde entier', 'Now available worldwide')}
        </span>
        <ul className="-ml-1.5 flex flex-wrap items-center">
          {LOCALES.map((l, i) => {
            const actif = l === locale;
            return (
              <li key={l} className="flex items-center">
                {i > 0 && (
                  <span aria-hidden className="px-0.5 text-[12px] text-or-jour">
                    ·
                  </span>
                )}
                <a
                  href={alternatePath(pathname, l)}
                  hrefLang={HREFLANG[l]}
                  lang={BCP47[l]}
                  title={LOCALE_NAME[l]}
                  onClick={() => memoriser(l)}
                  aria-current={actif ? 'page' : undefined}
                  className={`inline-flex min-h-6 items-center rounded-sm px-1.5 py-1 text-[12.5px] font-semibold tracking-[0.12em] underline-offset-[5px] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bordeaux-jour sm:text-[14px] sm:font-medium sm:tracking-[0.02em] ${
                    actif
                      ? 'text-bordeaux-jour underline decoration-or-jour decoration-[1.5px]'
                      : 'text-encre hover:text-bordeaux-jour'
                  }`}
                >
                  {/* Mobile : le code ; dès 640 px : le nom natif. Le lecteur
                      d'écran entend toujours le nom natif. */}
                  <span aria-hidden className="sm:hidden">
                    {l.toUpperCase()}
                  </span>
                  <span className="sr-only sm:not-sr-only">{LOCALE_NAME[l]}</span>
                </a>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
