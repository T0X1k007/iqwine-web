import type { Metadata } from 'next';
import Link from 'next/link';
import './polices.css';
import './globals.css';

/**
 * LA PAGE 404 DU SITE (2026-12-08).
 *
 * Avant, une adresse inconnue recevait la page anglaise générique de Next, sans
 * la marque. Le layout racine vit sous `[locale]` : il n'existe donc aucun
 * layout commun où poser un `not-found.tsx`, d'où `global-not-found`
 * (`experimental.globalNotFound` dans `next.config.ts`).
 *
 * Une seule page statique pour toutes les langues : l'export Cloudflare
 * l'écrit dans `out/404.html` et le Worker la sert avec le statut 404
 * (`not_found_handling: 404-page`). Elle ne peut donc pas connaître la langue
 * du visiteur : elle parle anglais (la langue par défaut) et offre l'accueil
 * dans chacune des six langues, chacun dans sa propre langue. Aucun texte ici
 * ne passe par les dictionnaires : il n'y a ni `choisir` ni hydratation.
 */
export const metadata: Metadata = {
  title: 'Page not found · iQWine',
  description: 'This page does not exist. Return to iQWine, your personal sommelier.',
};

const ACCUEILS = [
  { lang: 'en', href: '/en', label: 'Back to home' },
  { lang: 'fr', href: '/fr', label: 'Retour à l’accueil' },
  { lang: 'es', href: '/es', label: 'Volver al inicio' },
  { lang: 'pt', href: '/pt', label: 'Voltar ao início' },
  { lang: 'it', href: '/it', label: 'Torna alla home' },
  { lang: 'de', href: '/de', label: 'Zur Startseite' },
] as const;

export default function GlobalNotFound() {
  return (
    <html lang="en">
      <body>
        <main className="min-h-screen flex items-center justify-center px-6 py-20">
          <div className="mx-auto max-w-xl text-center">
            <Link href="/en" aria-label="iQWine" className="inline-block mb-10">
              {/* eslint-disable-next-line @next/next/no-img-element -- page statique hors layout, même fichier que `Logo` */}
              <img src="/logo-iqwine.png" alt="" width={57} height={64} />
            </Link>
            <p className="iq-eyebrow mb-5">404</p>
            <h1 className="font-[family-name:var(--font-display)] italic text-or text-4xl sm:text-5xl leading-tight">
              This bottle is not in the cellar.
            </h1>
            <p className="mt-6 font-body text-muted-foreground text-[17px] leading-relaxed">
              The page you are looking for does not exist or has moved.
            </p>
            <nav aria-label="Home" className="mt-12">
              <ul className="flex flex-col items-center gap-3 font-body text-[15px]">
                {ACCUEILS.map(({ lang, href, label }) => (
                  <li key={lang}>
                    <Link
                      href={href}
                      lang={lang}
                      hrefLang={lang}
                      className="text-foreground-dim underline-offset-4 hover:text-or hover:underline focus-visible:text-or"
                    >
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        </main>
      </body>
    </html>
  );
}
