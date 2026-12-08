import type { Locale } from './locale';

/**
 * LES TEXTES DE L'IMAGE DE PARTAGE, DANS LES SIX LANGUES (2026-12-08).
 *
 * L'image (`app/[locale]/opengraph-image.tsx`) était dessinée en français
 * pour toutes les langues : un partage depuis /de ou /es affichait « Votre
 * sommelier personnel. ». Ses textes vivent ici, écrits langue par langue, et
 * non dans les dictionnaires : la route de l'image ne passe pas par le layout
 * qui les charge, `traduire()` y rendrait l'anglais.
 *
 * `alt` est repris par `pageMetadata` (og:image:alt, twitter:image:alt).
 */
export type TextesCarte = { surtitre: string; accroche: string; signature: string; pied: string; alt: string };

export const CARTE_PARTAGE: Record<Locale, TextesCarte> = {
  fr: {
    surtitre: 'Sommelier IA',
    accroche: 'Votre sommelier personnel.',
    signature: 'avec Octave',
    pied: 'Une cave qui se souvient.',
    alt: 'iQWine, votre sommelier personnel, avec Octave',
  },
  en: {
    surtitre: 'AI Sommelier',
    accroche: 'Your personal sommelier.',
    signature: 'with Octave',
    pied: 'A cellar that remembers.',
    alt: 'iQWine, your personal sommelier, with Octave',
  },
  es: {
    surtitre: 'Sumiller IA',
    accroche: 'Su sumiller personal.',
    signature: 'con Octave',
    pied: 'Una cava que recuerda.',
    alt: 'iQWine, su sumiller personal, con Octave',
  },
  pt: {
    surtitre: 'Sommelier com IA',
    accroche: 'Seu sommelier pessoal.',
    signature: 'com Octave',
    pied: 'Uma adega que se lembra.',
    alt: 'iQWine, seu sommelier pessoal, com Octave',
  },
  it: {
    surtitre: 'Sommelier IA',
    accroche: 'Il suo sommelier personale.',
    signature: 'con Octave',
    pied: 'Una cantina che ricorda.',
    alt: 'iQWine, il suo sommelier personale, con Octave',
  },
  de: {
    surtitre: 'KI-Sommelier',
    accroche: 'Ihr persönlicher Sommelier.',
    signature: 'mit Octave',
    pied: 'Ein Weinkeller, der sich erinnert.',
    alt: 'iQWine, Ihr persönlicher Sommelier, mit Octave',
  },
};
