import { localiser } from '@/lib/traduction';
import { isLocale } from '@/lib/locale';
import LocaleLink from '@/components/ui/LocaleLink';
import type { Metadata } from 'next';
import { pageMetadata, type ParamsLocale } from '@/lib/page-metadata';
import { DocumentLegal } from '@/components/legal/DocumentLegal';
import { metadonneesLegales, type LangueLegale } from '@/lib/legal-terms';

export async function generateMetadata({ params }: ParamsLocale): Promise<Metadata> {
  const { locale } = await params;
  return pageMetadata('/confidentialite', locale, metadonneesLegales('privacy'));
}

/**
 * LES AJOUTS PROPRES AU SITE, et eux seuls.
 *
 * Le canonique décrit l'APPLICATION. Le site, lui, recueille aussi ce que
 * l'on écrit dans son formulaire de contact, et offre la page Contact comme
 * voie de demande. L'ancienne page manuscrite le disait ; la synchronisation
 * ne doit pas le faire disparaître, sans quoi la Politique du site cesserait
 * de décrire une collecte qu'il fait réellement (Loi 25, transparence).
 *
 * Le français reprend les phrases de l'ancienne page, à peine détachées de
 * leur paragraphe. L'anglais est une traduction faite le 2026-11-06, À FAIRE
 * RELIRE : ce sont les trois seules phrases de /en/privacy qui ne viennent
 * pas du canonique.
 *
 * L'espagnol et l'italien sont écrits ICI, au vouvoiement (usted, Lei), parce
 * que la Politique de l'app vouvoie dans ces deux langues : la page garde un
 * seul registre (2026-12-07). Le portugais et l'allemand viennent des
 * dictionnaires, déjà au registre de l'app (você, Sie).
 */
const AJOUTS_SITE = {
  p1: {
    fr: 'Depuis le site, vous pouvez aussi passer par notre page ',
    en: 'From this website, you can also use our ',
    es: 'Desde este sitio, también puede usar nuestra ',
    it: 'Dal sito può anche usare la nostra ',
  },
  p1Lien: { fr: 'Contact', en: 'Contact page' },
  p2: {
    fr: 'Lorsque vous nous écrivez depuis le site, nous recueillons les renseignements que vous fournissez (nom, courriel, message).',
    en: 'When you write to us from this website, we collect the information you provide (name, email, message).',
    es: 'Cuando nos escribe desde este sitio, recopilamos la información que nos proporciona (nombre, correo electrónico, mensaje).',
    it: 'Quando ci scrive dal sito, raccogliamo le informazioni che ci fornisce (nome, email, messaggio).',
  },
  p3: {
    fr: 'Les renseignements transmis depuis le site servent aussi à répondre à vos demandes.',
    en: 'Information sent from this website is also used to answer your requests.',
    es: 'La información enviada desde este sitio también se utiliza para responder a sus solicitudes.',
    it: 'Le informazioni inviate dal sito servono anche a rispondere alle Sue richieste.',
  },
} as const;

/**
 * /confidentialite, Politique de confidentialité publique du site iQWine.
 *
 * Le texte n'est pas rédigé ici (audit du 2026-11-06, constat V-16) : il vient
 * de `legal-terms.generated.json`, copie committée des clés `Legal.privacy.*`
 * de cellier-vin dans ses six langues, rendue dans l'ordre de la structure de
 * l'app (2026-12-07). Seuls les AJOUTS_SITE ci-dessus sont propres au site :
 * ils s'ajoutent aux sections 1 à 3, comme avant.
 */
export default async function ConfidentialitePage({ params }: ParamsLocale) {
  const { locale } = await params;
  const langue: LangueLegale = isLocale(locale) ? locale : 'fr';

  return (
    <DocumentLegal
      document="privacy"
      langue={langue}
      ajouts={{
        p1Title: (
          <p>
            {localiser(AJOUTS_SITE.p1, langue)}
            <LocaleLink href="/contact" className="text-or underline underline-offset-2 hover:text-foreground">
              {localiser(AJOUTS_SITE.p1Lien, langue)}
            </LocaleLink>
            .
          </p>
        ),
        p2Title: <p>{localiser(AJOUTS_SITE.p2, langue)}</p>,
        p3Title: <p>{localiser(AJOUTS_SITE.p3, langue)}</p>,
      }}
    />
  );
}
