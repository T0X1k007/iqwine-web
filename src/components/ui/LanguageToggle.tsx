'use client';

import { useEffect, useRef } from 'react';
import { ChevronDown, Globe } from 'lucide-react';
import { choisir } from '@/lib/traduction';
import { usePathname } from 'next/navigation';
import { useLocale } from '@/lib/i18n';
import {
  LOCALES,
  LOCALE_COOKIE,
  LOCALE_COOKIE_MAX_AGE,
  alternatePath,
  BCP47,
  HREFLANG,
  LOCALE_NAME,
  type Locale,
} from '@/lib/locale';

/**
 * LE SÉLECTEUR DE LANGUE, de vrais liens, pas des boutons.
 *
 * ── Pourquoi ce n'est pas un détail de balisage ───────────────────────────
 * C'étaient deux `<button onClick>`. Trois conséquences :
 *
 *   · **sans JavaScript, on ne pouvait pas changer de langue.** Les pages se
 *     rendaient bien, mais on restait prisonnier de celle qu'on avait reçue ;
 *   · **aucun robot ne pouvait découvrir l'autre version.** Un crawler suit des
 *     liens ; il ne clique pas. Les `hreflang` et le sitemap le disent aussi,
 *     mais un lien réel entre les deux versions reste le chemin de découverte
 *     le plus sûr, et c'était le seul qui manquait ;
 *   · un bouton qui navigue ment sur sa nature : pas d'ouverture dans un
 *     onglet, pas de copie de l'adresse, pas d'annonce « lien » au lecteur
 *     d'écran.
 *
 * Ce sont désormais des liens `<a>` à rechargement complet vers l'ÉQUIVALENT EXACT de la page courante.
 * Le `onClick` ne fait que mémoriser le choix, il n'empêche pas la navigation,
 * donc tout continue de fonctionner si le script ne s'exécute jamais.
 *
 * `hrefLang` sur chaque lien : l'attribut dit au moteur ce qu'il trouvera au
 * bout, et c'est précisément ce qu'on cherche à lui apprendre.
 */

/**
 * SIX LANGUES : un menu, plus une rangée de boutons (2026-12-06).
 *
 * Six codes côte à côte ne tiennent pas dans la barre d'un téléphone. Le
 * sélecteur devient un menu compact : le globe et le code de la langue
 * servie, puis la liste, chaque langue écrite DANS SA PROPRE LANGUE
 * (« Deutsch », jamais « Allemand ») : c'est le seul mot que le visiteur
 * perdu dans une langue qu'il ne lit pas saura reconnaître.
 *
 * `<details>` plutôt qu'un état React : le menu s'ouvre et ses liens
 * fonctionnent sans JavaScript, comme le voulait déjà la version à liens.
 * Le script n'ajoute que la fermeture au clic extérieur et à Échap.
 */
/**
 * `jour` : l'en-tête est sur fond CLAIR. Mêmes couleurs que les autres liens
 * de la barre ; sans elles, le survol passait à l'ivoire des en-têtes de nuit
 * et le code disparaissait sur fond clair (signalé par Eric, 2026-12-07).
 */
export default function LanguageToggle({ jour = true }: { jour?: boolean }) {
  const { locale } = useLocale();
  const pathname = usePathname() ?? '/';
  const menu = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    function fermer(e: Event) {
      const d = menu.current;
      if (!d?.open) return;
      if (e instanceof KeyboardEvent) {
        if (e.key !== 'Escape') return;
        d.open = false;
        d.querySelector('summary')?.focus();
        return;
      }
      if (!d.contains(e.target as Node)) d.open = false;
    }
    document.addEventListener('pointerdown', fermer);
    document.addEventListener('keydown', fermer);
    return () => {
      document.removeEventListener('pointerdown', fermer);
      document.removeEventListener('keydown', fermer);
    };
  }, []);

  /**
   * Mémorise le choix MANUEL, il prévaut ensuite sur `Accept-Language` lors
   * de toute arrivée par la racine. Sans `preventDefault` : le lien navigue de
   * lui-même, le cookie n'est qu'un souvenir.
   */
  function memoriser(cible: Locale) {
    if (menu.current) menu.current.open = false;
    if (typeof document === 'undefined') return;
    document.cookie = `${LOCALE_COOKIE}=${cible}; path=/; max-age=${LOCALE_COOKIE_MAX_AGE}; SameSite=Lax; Secure`;
  }

  return (
    <details ref={menu} className="relative group">
      <summary
        aria-label={`${choisir(locale, 'Langue', 'Language')} : ${LOCALE_NAME[locale]}`}
        className={`flex cursor-pointer list-none items-center gap-1.5 rounded-md border px-2.5 py-1.5 font-body text-[11px] font-medium tracking-[0.16em] transition-colors duration-[140ms] outline-none focus-visible:ring-2 focus-visible:ring-offset-2 [&::-webkit-details-marker]:hidden ${
          jour
            ? 'border-encre/15 text-encre-2 hover:border-bordeaux-jour/40 hover:text-bordeaux-jour focus-visible:ring-bordeaux-jour/60 focus-visible:ring-offset-papier'
            : 'border-white/15 text-white/70 hover:border-or/50 hover:text-or focus-visible:ring-or/60 focus-visible:ring-offset-transparent'
        }`}
      >
        <Globe aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={1.6} />
        <span>{locale.toUpperCase()}</span>
        <ChevronDown
          aria-hidden="true"
          className="h-3 w-3 transition-transform duration-[140ms] group-open:rotate-180"
          strokeWidth={1.6}
        />
      </summary>
      <ul
        className="absolute right-0 z-50 mt-2 min-w-[11rem] overflow-hidden rounded-lg border border-border bg-papier py-1 shadow-xl"
      >
        {LOCALES.map((l) => {
          const actif = l === locale;
          return (
            <li key={l}>
              <a
                href={alternatePath(pathname, l)}
                hrefLang={HREFLANG[l]}
                lang={BCP47[l]}
                onClick={() => memoriser(l)}
                aria-current={actif ? 'true' : undefined}
                className={`flex items-center justify-between gap-4 px-4 py-2.5 font-body text-[13px] transition-colors duration-[140ms] ${
                  actif
                    ? 'text-encre font-semibold'
                    : 'text-encre-2 hover:bg-or/10 hover:text-encre'
                }`}
              >
                <span>{LOCALE_NAME[l]}</span>
                <span
                  aria-hidden="true"
                  className={`text-[10px] tracking-[0.16em] ${actif ? 'text-bordeaux-jour' : 'text-encre-2/60'}`}
                >
                  {actif ? '✓' : l.toUpperCase()}
                </span>
              </a>
            </li>
          );
        })}
      </ul>
    </details>
  );
}
