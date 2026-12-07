import type { ReactNode } from 'react';
import { LegalList, LegalPage, LegalSection } from '@/components/legal/legal-ui';
import { TexteRiche } from '@/components/legal/TexteRiche';
import {
  avisDeTraduction,
  cleLegale,
  structureLegale,
  type LangueLegale,
} from '@/lib/legal-terms';

/**
 * UN DOCUMENT LÉGAL, RENDU DEPUIS LA STRUCTURE DE L'APP (2026-12-07).
 *
 * Miroir de `components/legal/DocumentJuridique.tsx` de cellier-vin : mêmes
 * sections, même ordre, mêmes blocs, lus dans `legal-terms.generated.json`
 * (structure et textes recopiés par `legal:synchroniser`). Le site et l'app
 * rendent ainsi le MÊME contrat, sans liste de clés tenue à la main ici.
 *
 * `ajouts` : ce que le SITE ajoute à une section (clé de son titre), et rien
 * d'autre. Sert à la Politique, pour la collecte propre au formulaire de
 * contact du site.
 */
export function DocumentLegal({
  document,
  langue,
  ajouts = {},
}: {
  document: 'terms' | 'privacy';
  langue: LangueLegale;
  ajouts?: Record<string, ReactNode>;
}) {
  const t = (cle: string) => cleLegale(document, langue, cle);
  const riche = (cle: string) => <TexteRiche>{t(cle)}</TexteRiche>;
  const avis = avisDeTraduction(langue);

  return (
    <LegalPage title={t('h1')} meta={t('effectiveOn')} langue={langue}>
      {avis && (
        <p className="mb-10 rounded-lg border border-border px-4 py-3 text-[13px] leading-relaxed text-muted-foreground">
          {avis}
        </p>
      )}

      {structureLegale(document).map((section, i) => {
        const blocs = (
          <>
            {section.blocs.map((b, j) => {
              if ('p' in b) return <p key={b.p}>{riche(b.p)}</p>;
              if ('sousTitre' in b)
                return (
                  <h3
                    key={b.sousTitre}
                    className="pt-2 font-[family-name:var(--font-display)] text-lg tracking-tight text-encre"
                  >
                    {t(b.sousTitre)}
                  </h3>
                );
              if ('encadre' in b)
                return (
                  <div key={b.encadre} className="whitespace-pre-line rounded-lg border border-border px-4 py-3">
                    {riche(b.encadre)}
                  </div>
                );
              return <LegalList key={`liste-${j}`} items={b.liste.map(t)} rendu={(texte) => <TexteRiche>{texte}</TexteRiche>} />;
            })}
            {section.titre && ajouts[section.titre]}
          </>
        );
        return section.titre ? (
          <LegalSection key={section.titre} title={t(section.titre)}>
            {blocs}
          </LegalSection>
        ) : (
          <section key={`intro-${i}`} className="mb-10 space-y-3 text-[15px] leading-relaxed">
            {blocs}
          </section>
        );
      })}
    </LegalPage>
  );
}
