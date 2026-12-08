import { ImageResponse } from 'next/og';
import { CORMORANT_500ITALIC, CORMORANT_600, HANKEN_500 } from '../../_og-fonts/polices';
import { isLocale, LOCALES } from '@/lib/locale';
import { CARTE_PARTAGE } from '@/lib/carte-partage';

/**
 * Image Open Graph de marque (1200×630), partage social premium.
 *
 * Rendu sobre, dark-luxe : fond cave sombre (#150f0c), wordmark iQWine en
 * or champagne (#d9b667), tagline serif, signature « avec Octave », dans la langue de la page (lib/carte-partage.ts).
 * Tout est dessiné via ImageResponse (next/og), zéro dépendance image externe.
 *
 * VISUAL 2.0, TYPO DE MARQUE dans l'image : Satori ne lit pas next/font, on
 * fournit donc les buffers WOFF (statiques, subset latin, @fontsource, OFL) :
 *   - Cormorant Garamond (600 + 500 italic) = display serif (wordmark, taglines)
 *   - Hanken Grotesk (500)                  = sans (eyebrow, signature)
 * WOFF est supporté par Satori (WOFF2 non).
 *
 * ── LES OCTETS SONT EMBARQUÉS, ET C'EST UNE DÉCISION (2026-08-03) ─────────
 * Ils étaient lus du disque par `readFileSync`. Robuste sous Node, impossible
 * sous Cloudflare Workers : il n'y a pas de système de fichiers. Et l'appel
 * étant au niveau MODULE, le fichier n'aurait même pas pu être IMPORTÉ dans ce
 * runtime, que la route s'exécute ou non.
 *
 * L'autre solution habituelle, `fetch(new URL(…, import.meta.url))`, casse en
 * développement : `import.meta.url` désigne alors un chemin `file://`, que le
 * `fetch` de Node ne sait pas ouvrir. L'en-tête d'origine le disait déjà ,
 * « pas de fetch(URL) qui casse en dev ». Leçon déjà payée, non repayée.
 *
 * Restent les octets embarqués en base64 : ni disque, ni réseau, identiques
 * dans les deux runtimes. 80 Ko de WOFF, chargés uniquement par cette route ,
 * qui est PRÉRENDUE. Aucun visiteur ne les télécharge.
 *
 * Cf. src/app/_og-fonts/ (LICENSE.txt) et scripts/generer-polices-og.mjs.
 *
 * `twitter-image/route.tsx` réexporte cette route (même visuel).
 */
// L'image ne dépend que de la langue : elle est générée une fois à la
// construction. Obligatoire pour l'export statique de Cloudflare.
export const dynamic = 'force-static';
export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }));
}
const size = { width: 1200, height: 630 };

const OR = '#d9b667'; // or champagne (VISUAL 2.0)
const OR_SOFT = '#ebd7a6';
const CAVE = '#150f0c'; // espresso canvas (aligné app, jamais noir pur)
const DISPLAY = 'Cormorant Garamond';
const SANS = 'Hanken Grotesk';

const FONTS = [
  { name: DISPLAY, data: CORMORANT_600, weight: 600 as const, style: 'normal' as const },
  { name: DISPLAY, data: CORMORANT_500ITALIC, weight: 500 as const, style: 'italic' as const },
  { name: SANS, data: HANKEN_500, weight: 500 as const, style: 'normal' as const },
];

// Une ROUTE, plus une convention de métadonnées (2026-12-08) : la convention
// posait sur l'accueil un `alt` fixe qui écrasait celui de `pageMetadata`.
// Même adresse, `/<langue>/opengraph-image` ; `pageMetadata` déclare l'image.
export async function GET(_requete: Request, { params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const c = CARTE_PARTAGE[isLocale(locale) ? locale : 'en'];
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
          backgroundColor: CAVE,
          // Vignette chaude discrète vers le centre, profondeur de cave.
          backgroundImage:
            'radial-gradient(circle at 50% 38%, rgba(217,182,103,0.14), rgba(21,15,12,0) 60%)',
          position: 'relative',
          fontFamily: DISPLAY,
        }}
      >
        {/* Filet or supérieur, cadrage éditorial sobre. */}
        <div
          style={{
            position: 'absolute',
            top: 56,
            left: 80,
            right: 80,
            height: 1,
            backgroundColor: 'rgba(217,182,103,0.32)',
          }}
        />

        {/* Eyebrow, Hanken (sans, tracké) */}
        <div
          style={{
            fontFamily: SANS,
            fontWeight: 500,
            fontSize: 22,
            letterSpacing: 12,
            textTransform: 'uppercase',
            color: 'rgba(217,182,103,0.72)',
            marginBottom: 28,
          }}
        >
          {c.surtitre}
        </div>

        {/* Wordmark, Cormorant 600 */}
        <div
          style={{
            display: 'flex',
            fontWeight: 600,
            fontSize: 150,
            color: OR,
            lineHeight: 1,
            letterSpacing: -2,
          }}
        >
          iQWine
        </div>

        {/* Tagline, Cormorant italic */}
        <div
          style={{
            fontStyle: 'italic',
            fontWeight: 500,
            fontSize: 46,
            color: '#f4ead6',
            marginTop: 30,
          }}
        >
          {c.accroche}
        </div>

        {/* Signature Octave, Hanken (sans) */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 16,
            marginTop: 40,
            fontFamily: SANS,
            fontWeight: 500,
          }}
        >
          <div style={{ width: 36, height: 1, backgroundColor: 'rgba(217,182,103,0.5)' }} />
          <div style={{ fontSize: 24, letterSpacing: 4, color: OR_SOFT }}>{c.signature}</div>
          <div style={{ width: 36, height: 1, backgroundColor: 'rgba(217,182,103,0.5)' }} />
        </div>

        {/* Signature de marque, Cormorant italic, en pied */}
        <div
          style={{
            position: 'absolute',
            bottom: 74,
            left: 0,
            right: 0,
            display: 'flex',
            justifyContent: 'center',
            fontStyle: 'italic',
            fontWeight: 500,
            fontSize: 26,
            color: 'rgba(217,182,103,0.62)',
          }}
        >
          {c.pied}
        </div>

        {/* Filet or inférieur */}
        <div
          style={{
            position: 'absolute',
            bottom: 56,
            left: 80,
            right: 80,
            height: 1,
            backgroundColor: 'rgba(217,182,103,0.32)',
          }}
        />
      </div>
    ),
    { ...size, fonts: FONTS },
  );
}
