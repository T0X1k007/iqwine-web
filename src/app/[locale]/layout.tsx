import type { Metadata } from 'next';
import { preload } from 'react-dom';
import { GoogleAnalytics } from '@next/third-parties/google';
import Script from 'next/script';
import { I18nProvider } from '@/lib/i18n';
import '@/lib/traductions/serveur';
import manifesteTraductions from '@/lib/traductions/manifeste.json';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import AttributionArrivee from '@/components/analytics/AttributionArrivee';
import MesureAudience from '@/components/analytics/MesureAudience';
import '../polices.css';
import '../globals.css';
import { TRIAL_SHORT } from '@/lib/trial';
import { notFound } from 'next/navigation';
import { siteGraphLd } from '@/lib/structured-data';
import { choisir } from '@/lib/traduction';
import { LOCALES, isLocale, BCP47, SITE_ORIGIN } from '@/lib/locale';
import { pageMetadata } from '@/lib/page-metadata';

/**
 * Polices hébergées dans le dépôt (`app/polices.css`, `public/polices/`),
 * depuis le 2026-11-07 : `next/font/google` les téléchargeait à chaque build et
 * le téléchargement échouait parfois. Mêmes fichiers, mêmes graisses.
 *
 * Direction éditoriale alignée cellier-vin (lib/fonts.ts), iQWine VISUAL 2.0 :
 *   - Display = Cormorant Garamond (serif magazine luxe, italic disponible)
 *     → titres, hero, citations, signatures, phrases sommelier
 *   - Body = Hanken Grotesk (sans humaniste chaud, remplace Inter)
 *     → labels, boutons, captions, prose, eyebrows
 *   - Mono = pile système (JetBrains Mono retiré, aligné app, perf)
 *
 * Préchargés : les fichiers que `next/font` préchargeait déjà (latin et latin
 * étendu de Cormorant, droit et italique ; latin de Hanken).
 */
const POLICES_PRECHARGEES = [
  '/polices/cormorant-garamond-latin.woff2',
  '/polices/cormorant-garamond-latin-ext.woff2',
  '/polices/cormorant-garamond-italique-latin.woff2',
  '/polices/cormorant-garamond-italique-latin-ext.woff2',
  '/polices/hanken-grotesk-latin.woff2',
];

/**
 * Données structurées site-wide (Organization + WebSite), éligibilité rich
 * results + graphe de connaissances Google. Rendu SSR (JSON-LD) dans le <body>.
 */
/**
 * P49, sérialisation JSON-LD SÛRE. `JSON.stringify` seul laisse passer un
 * `</script>` littéral : le navigateur fermerait la balise et exécuterait la
 * suite. Inoffensif tant que le graph est statique, mais c'est exactement le
 * motif qui devient une XSS le jour où l'on y injecte du contenu variable
 * (FAQ, avis, nom de page). On le durcit AVANT d'en avoir besoin, pas après.
 * Miroir de `lib/guide/jsonld.ts` côté app (source unique du raisonnement).
 */
function serializeJsonLd(value: unknown): string {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}



/**
 * Le socle de métadonnées, commun aux deux langues.
 *
 * PRIVÉ, et non exporté : Next refuse `metadata` et `generateMetadata` dans le
 * même fichier, et c'est une bonne règle, deux sources de métadonnées pour une
 * page finiraient par se contredire. `generateMetadata` en dérive ci-dessous en
 * y ajoutant ce qui dépend de la langue.
 */
const BASE_METADATA: Metadata = {
  // Base absolue pour résoudre les URL d'images sociales (opengraph-image /
  // twitter-image générées par Next 16). Override possible via env si besoin.
  // Canonique = www (l'hôte réellement servi ; l'apex 307-redirige vers www).
  metadataBase: new URL(SITE_ORIGIN),
  robots: { index: true, follow: true },
};

/**
 * Les textes de l'ACCUEIL, dans les deux langues.
 *
 * Ils vivaient en français, en dur, dans un `metadata` unique, donc la page
 * anglaise portait un titre et une description français. Invisible à l'œil,
 * puisque le corps de la page, lui, était traduit ; mais c'est exactement ce
 * qu'un moteur lit et ce qu'un partage social affiche.
 */
/* Refonte v3 (2026-08-13) : la métadonnée porte la PROMESSE, Octave, le
 * sommelier IA qui apprend vos goûts, et plus une liste de fonctions. Les
 * expressions de recherche (sommelier IA, choisir un vin, carte des vins,
 * cave) restent présentes, naturellement. */
const TEXTES_ACCUEIL = {
  fr: {
    title: 'iQWine · Octave, votre sommelier IA qui apprend vos goûts',
    description: `Octave, votre sommelier IA, apprend votre palais et vous aide à choisir un vin, en magasin ou au restaurant. Essai : ${TRIAL_SHORT.fr}, sans carte.`,
    ogTitle: 'Octave. À l’unisson de vos goûts.',
    ogDescription: `Votre sommelier IA personnel : il apprend vos goûts, lit une carte des vins, accorde vos plats et connaît votre cave, jusqu'à l'apogée de chaque bouteille. Essai : ${TRIAL_SHORT.fr}, sans carte.`,
  },
  en: {
    title: 'iQWine · Octave, the AI sommelier that learns your taste',
    description: `Octave, your AI sommelier, learns your palate and helps you choose wine, in store or at a restaurant. Free trial: ${TRIAL_SHORT.en}, no card.`,
    ogTitle: 'Octave. In tune with your taste.',
    ogDescription: `Your personal AI sommelier: he learns your taste, reads wine lists, pairs your meals and knows your cellar, down to each bottle's peak window. Free trial: ${TRIAL_SHORT.en}, no card.`,
  },
} as const;


export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return {
    ...BASE_METADATA,
    // Titre, description, canonical, hreflang et Open Graph de l'accueil de
    // CETTE langue. Les pages filles les surchargent avec leur propre chemin.
    ...pageMetadata('/', locale, TEXTES_ACCUEIL),
  };
}

/**
 * LE LAYOUT RACINE, il porte désormais la LANGUE (GO d'Eric, MFP-09).
 *
 * ── Pourquoi il a déménagé sous `[locale]` ────────────────────────────────
 * `<html lang>` doit refléter la langue de la page. À la racine, il valait
 * « fr » en dur : l'anglais était servi sous un document déclaré français ,
 * faux pour un lecteur d'écran, faux pour un moteur, faux pour un traducteur
 * automatique. La documentation de Next 16 prévoit exactement ce déplacement :
 * « The root layout can also be nested in the new folder ».
 *
 * ── Toute autre langue est une 404, délibérément ──────────────────────────
 * `/de/tarifs` ne doit pas rendre du français : cela créerait une troisième URL
 * servant un contenu qui n'est pas le sien, que les moteurs traiteraient comme
 * du contenu dupliqué. Une 404 est la réponse honnête.
 */
export default async function RootLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  for (const href of POLICES_PRECHARGEES) {
    preload(href, { as: 'font', type: 'font/woff2', crossOrigin: '' });
  }

  return (
    <html
      lang={BCP47[locale]}
      suppressHydrationWarning
    >
      <body>
        {/* Le dictionnaire de la langue servie, et lui seul, chargé AVANT
            l'hydratation (`beforeInteractive`) : sans lui, un composant client
            hydraterait en anglais une page rendue en espagnol. Voir
            `lib/traduction.ts`. Rien pour l'anglais et le français. */}
        {locale in manifesteTraductions && (
          <Script
            src={manifesteTraductions[locale as keyof typeof manifesteTraductions]}
            strategy="beforeInteractive"
          />
        )}
        {/*
          Le graphe est produit DANS la langue de la page. Servir un balisage
          français sous une URL anglaise ferait décrire la page par autre chose
          que ce qu'elle est, or le balisage doit refléter le contenu visible,
          c'est la condition d'éligibilité aux résultats enrichis.
        */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(siteGraphLd(locale)) }}
        />
        {/* Chrome GLOBAL, Navbar et Footer sur TOUTES les pages. Le
            fournisseur de langue REÇOIT désormais sa valeur de l'URL au lieu de
            la lire dans localStorage après le montage. */}
        <I18nProvider locale={locale}>
          {/* Lien d'évitement clavier (QA refonte v3, 2026-08-13) : premier
              élément focusable, invisible jusqu'au focus. La cible enveloppe
              {children} pour exister sur TOUTES les pages. */}
          <a
            href="#contenu"
            className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[100] focus:rounded-md focus:bg-papier focus:px-4 focus:py-2 focus:text-encre focus:shadow-lg"
          >
            {choisir(locale, 'Passer au contenu', 'Skip to content')}
          </a>
          <Navbar />
          <div id="contenu">{children}</div>
          <Footer />
        </I18nProvider>
        {/* Source d'arrivée gardée jusqu'au CTA d'essai (audit 2026-11-06, M-03).
            Éteinte tant que l'interrupteur n'est pas posé : elle alimente une
            donnée conservée avec le compte, que la Politique doit d'abord
            couvrir (Loi 25). Sans lui, les CTA gardent `utm_source=marketing`. */}
        {process.env.NEXT_PUBLIC_ATTRIBUTION_ARRIVEE === '1' && <AttributionArrivee />}
        {/* Mesure d'audience : éteinte tant que l'interrupteur n'est pas posé (M-01). */}
        <MesureAudience />
      </body>
      {process.env.NEXT_PUBLIC_GA_ID && (
        <GoogleAnalytics gaId={process.env.NEXT_PUBLIC_GA_ID} />
      )}
    </html>
  );
}
