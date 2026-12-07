import { isLocale } from '@/lib/locale';
import type { Metadata } from 'next';
import { pageMetadata, type ParamsLocale } from '@/lib/page-metadata';
import { DocumentLegal } from '@/components/legal/DocumentLegal';
import { metadonneesLegales, type LangueLegale } from '@/lib/legal-terms';

export async function generateMetadata({ params }: ParamsLocale): Promise<Metadata> {
  const { locale } = await params;
  return pageMetadata('/conditions', locale, metadonneesLegales('terms'));
}

/**
 * /conditions, les Conditions d'utilisation publiques du site.
 *
 * Le texte n'est pas rédigé ici : il vient de `legal-terms.generated.json`,
 * copie committée du canonique (clés `Legal.terms.*` de cellier-vin, dans ses
 * six langues, et l'ordre de `lib/legal/structure.json`), régénérée par
 * `npm run legal:synchroniser` et gardée par `npm run legal:verifier`. Le
 * même contrat que l'application, mot pour mot, dans la langue de la page.
 */
export default async function ConditionsPage({ params }: ParamsLocale) {
  const { locale } = await params;
  const langue: LangueLegale = isLocale(locale) ? locale : 'fr';
  return <DocumentLegal document="terms" langue={langue} />;
}
