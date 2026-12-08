/**
 * LES TEXTES DE LA PAGE 404, DANS LES SIX LANGUES (2026-12-08).
 *
 * Source unique, lue par deux fichiers :
 *   - `app/global-not-found.tsx` rend la page en ANGLAIS (`out/404.html`) ;
 *   - `scripts/construire-cloudflare.mjs` en écrit une copie par langue
 *     (`out/<langue>/404.html`) en remplaçant ces textes anglais par ceux de la
 *     langue. Cloudflare sert le `404.html` le plus proche du chemin demandé
 *     (`not_found_handling: 404-page`) : `/es/xyz` reçoit donc la page
 *     espagnole, `/xyz` hors de toute langue la page anglaise.
 *
 * Ces textes ne passent pas par les dictionnaires (`choisir`) : la page est
 * hors du layout `[locale]`. Registre de l'app : usted, você, Lei, Sie.
 * Contrainte du remplacement : aucun guillemet droit ni chevron dans ces
 * textes (ils sont recopiés tels quels dans le HTML et dans le flux RSC).
 */
export type Textes404 = { titre: string; description: string; h1: string; texte: string; nav: string };

export const TEXTES_404 = {
  en: {
    titre: 'Page not found · iQWine',
    description: 'This page does not exist. Return to iQWine, your personal sommelier.',
    h1: 'This bottle is not in the cellar.',
    texte: 'The page you are looking for does not exist or has moved.',
    nav: 'Home',
  },
  fr: {
    titre: 'Page introuvable · iQWine',
    description: 'Cette page n’existe pas. Revenez à iQWine, votre sommelier personnel.',
    h1: 'Cette bouteille n’est pas dans la cave.',
    texte: 'La page que vous cherchez n’existe pas ou a été déplacée.',
    nav: 'Accueil',
  },
  es: {
    titre: 'Página no encontrada · iQWine',
    description: 'Esta página no existe. Vuelva a iQWine, su sumiller personal.',
    h1: 'Esta botella no está en la cava.',
    texte: 'La página que busca no existe o ha cambiado de lugar.',
    nav: 'Inicio',
  },
  pt: {
    titre: 'Página não encontrada · iQWine',
    description: 'Esta página não existe. Volte ao iQWine, o seu sommelier pessoal.',
    h1: 'Esta garrafa não está na adega.',
    texte: 'A página que você procura não existe ou foi movida.',
    nav: 'Início',
  },
  it: {
    titre: 'Pagina non trovata · iQWine',
    description: 'Questa pagina non esiste. Torni a iQWine, il suo sommelier personale.',
    h1: 'Questa bottiglia non è in cantina.',
    texte: 'La pagina che cerca non esiste o è stata spostata.',
    nav: 'Home',
  },
  de: {
    titre: 'Seite nicht gefunden · iQWine',
    description: 'Diese Seite existiert nicht. Zurück zu iQWine, Ihrem persönlichen Sommelier.',
    h1: 'Diese Flasche liegt nicht im Keller.',
    texte: 'Die gesuchte Seite existiert nicht oder wurde verschoben.',
    nav: 'Startseite',
  },
} as const satisfies Record<'en' | 'fr' | 'es' | 'pt' | 'it' | 'de', Textes404>;

/** L'accueil dans chaque langue, chacun écrit dans sa propre langue. */
export const ACCUEILS_404 = [
  { lang: 'en', href: '/en', label: 'Back to home' },
  { lang: 'fr', href: '/fr', label: 'Retour à l’accueil' },
  { lang: 'es', href: '/es', label: 'Volver al inicio' },
  { lang: 'pt', href: '/pt', label: 'Voltar ao início' },
  { lang: 'it', href: '/it', label: 'Torni alla home' },
  { lang: 'de', href: '/de', label: 'Zur Startseite' },
] as const;
