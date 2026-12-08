import type { MetadataRoute } from 'next';

/**
 * Web App Manifest, installable PWA + bookmark icon source.
 *
 * Quand l'utilisateur :
 *  - épingle l'onglet → utilise `icons` (Chrome, Edge, Brave)
 *  - "Add to Home Screen" iOS → utilise `apple-icon.png` (auto-detect Next.js)
 *  - bookmark dans la barre des tâches → utilise `icons[].src` adapté à la taille
 *  - installe la PWA Android/Desktop → utilise `name`, `theme_color`, `icons`
 *
 * theme_color = noir-cave brand (matches navbar transparente au top).
 * background_color = même couleur pour cohérence splash screen sans flash.
 */
// Généré une fois à la construction (requis par l'export statique de Cloudflare).
export const dynamic = 'force-static';

export default function manifest(): MetadataRoute.Manifest {
  return {
    // Un seul manifeste pour six langues : celui de la langue par défaut du
    // site, l'anglais (décision d'Eric, 2026-12-06). Texte aligné sur l'accueil.
    name: 'iQWine · Octave, your AI sommelier',
    short_name: 'iQWine',
    description:
      'Octave, your AI sommelier, learns your palate and helps you choose wine, in store or at a restaurant.',
    start_url: '/',
    display: 'standalone',
    background_color: '#150f0c',
    theme_color: '#150f0c',
    orientation: 'portrait',
    lang: 'en',
    icons: [
      {
        src: '/icon.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/apple-icon.png',
        sizes: '180x180',
        type: 'image/png',
        purpose: 'any',
      },
    ],
  };
}
