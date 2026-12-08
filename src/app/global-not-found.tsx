import type { Metadata } from 'next';
import Link from 'next/link';
import { TEXTES_404, ACCUEILS_404 } from '@/lib/page-404';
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
 * Next la rend en ANGLAIS (`out/404.html`). L'export Cloudflare en écrit une
 * copie par langue (`out/<langue>/404.html`, voir `lib/page-404.ts`) : le
 * Worker sert la plus proche du chemin demandé, avec le statut 404. Le logo
 * mène à la racine, qui négocie la langue du visiteur.
 */
const EN = TEXTES_404.en;

export const metadata: Metadata = {
  title: EN.titre,
  description: EN.description,
};

export default function GlobalNotFound() {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <main className="min-h-screen flex items-center justify-center px-6 py-20">
          <div className="mx-auto max-w-xl text-center">
            <Link href="/" aria-label="iQWine" className="inline-block mb-10">
              {/* eslint-disable-next-line @next/next/no-img-element -- page statique hors layout, même fichier que `Logo` */}
              <img src="/logo-iqwine.png" alt="" width={57} height={64} />
            </Link>
            <p className="iq-eyebrow mb-5">404</p>
            <h1 className="font-[family-name:var(--font-display)] italic text-or text-4xl sm:text-5xl leading-tight">
              {EN.h1}
            </h1>
            <p className="mt-6 font-body text-muted-foreground text-[17px] leading-relaxed">
              {EN.texte}
            </p>
            <nav aria-label={EN.nav} className="mt-12">
              <ul className="flex flex-col items-center gap-3 font-body text-[15px]">
                {ACCUEILS_404.map(({ lang, href, label }) => (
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
