import type { Locale } from './locale';

/**
 * LE NOM DES RÉGIONS VITICOLES, DANS LA LANGUE DE LA PAGE (2026-12-08).
 *
 * Les fiches de démonstration écrivent la région en français (« Piémont »,
 * « Vallée du Rhône ») : la page allemande affichait « Pio Cesare · Piémont ».
 * Un nom de région a un exonyme établi dans chaque langue (Piedmont,
 * Piamonte, Piemont) : on le sert ici. Les appellations (Côtes-du-Rhône,
 * Chianti Classico) et les noms de domaines ne se traduisent pas, et ne
 * passent pas par ce module.
 *
 * Une région absente de la table s'affiche telle qu'écrite.
 */
const REGIONS: Record<string, Partial<Record<Locale, string>>> = {
  Toscane: { en: 'Tuscany', es: 'Toscana', pt: 'Toscana', it: 'Toscana', de: 'Toskana' },
  Abruzzes: { en: 'Abruzzo', es: 'Abruzos', pt: 'Abruzos', it: 'Abruzzo', de: 'Abruzzen' },
  Bourgogne: { en: 'Burgundy', es: 'Borgoña', pt: 'Borgonha', it: 'Borgogna', de: 'Burgund' },
  Loire: { es: 'Loira', it: 'Loira' },
  Alsace: { es: 'Alsacia', pt: 'Alsácia', it: 'Alsazia', de: 'Elsass' },
  Piémont: { en: 'Piedmont', es: 'Piamonte', pt: 'Piemonte', it: 'Piemonte', de: 'Piemont' },
  Rhône: { es: 'Ródano', pt: 'Ródano', it: 'Rodano' },
  'Vallée du Rhône': {
    en: 'Rhône Valley',
    es: 'Valle del Ródano',
    pt: 'Vale do Ródano',
    it: 'Valle del Rodano',
    de: 'Rhônetal',
  },
};

export function nomRegion(locale: Locale, regionFr: string): string {
  if (locale === 'fr') return regionFr;
  return REGIONS[regionFr]?.[locale] ?? regionFr;
}
