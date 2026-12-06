import legal from './legal-terms.generated.json';
import { TRIAL_DAYS, TRIAL_RECOS } from './trial';
import { BCP47, type Locale } from './locale';
import { traduire } from './traduction';

/**
 * Accès au texte légal canonique (généré depuis cellier-vin par
 * scripts/synchroniser-legal.mjs). Les placeholders ICU du canonique sont
 * interpolés ICI depuis les sources uniques du site — jamais recopiés en dur,
 * pour que le contrat affiché décrive toujours le comportement réel :
 * l'essai vient de lib/trial.ts, l'identité et les coordonnées du généré
 * (lui-même tiré de lib/mail/identite.ts du canonique).
 */

/**
 * Six langues depuis le 2026-12-06. Le français et l'anglais viennent de
 * l'application (source canonique) ; l'espagnol, le portugais, l'italien et
 * l'allemand sont des traductions de l'anglais (`lib/traduction.ts`), et le
 * bandeau de chaque page rappelle que le FRANÇAIS fait foi.
 */
export type LangueLegale = Locale;

/**
 * LA DATE D'EFFET, DITE DANS LA LANGUE DE LA PAGE (2026-11-06).
 *
 * Le canonique ne porte qu'une date, en français (« 25 septembre 2026 »), et
 * l'app l'affiche telle quelle même en anglais. Sur /en/privacy et /en/terms,
 * « In effect on 25 septembre 2026 » mêlait deux langues dans la ligne même
 * qui date le contrat. On la REFORMULE en anglais, sans la recalculer : même
 * jour, même mois, même année, lus dans la chaîne canonique. Une date que ce
 * lecteur ne reconnaît pas fait échouer la construction plutôt que d'afficher
 * une date inventée.
 */
const MOIS_EN: Record<string, string> = {
  janvier: 'January', février: 'February', mars: 'March', avril: 'April',
  mai: 'May', juin: 'June', juillet: 'July', août: 'August',
  septembre: 'September', octobre: 'October', novembre: 'November', décembre: 'December',
};
function dateEnAnglais(dateFr: string): string {
  const m = dateFr.match(/^(\d{1,2})(?:er)? (\p{L}+) (\d{4})$/u);
  const mois = m ? MOIS_EN[m[2].toLowerCase()] : undefined;
  if (!m || !mois) throw new Error(`Date d'effet canonique illisible : « ${dateFr} »`);
  return `${mois} ${Number(m[1])}, ${m[3]}`;
}

const VALEURS: Record<string, string> = {
  legalName: legal.entity.legalName,
  jurisdiction: legal.entity.jurisdiction,
  city: legal.entity.city,
  email: legal.contact.email,
  phone: legal.contact.phone,
  address: legal.contact.address,
  days: String(TRIAL_DAYS),
  recos: String(TRIAL_RECOS),
};

/** Remplace les paramètres ICU `{nom}` d'un texte canonique. */
/** La date d'effet dans une langue traduite, par `Intl` depuis la date anglaise. */
function dateTraduite(langue: LangueLegale): string {
  const d = new Date(`${dateEnAnglais(legal.effectiveDate)} 12:00 UTC`);
  return d.toLocaleDateString(BCP47[langue], {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

function interpoler(brut: string, langue: LangueLegale, cle: string): string {
  return brut.replace(/\{(\w+)\}/g, (_tout, nom: string) => {
    if (nom === 'date') {
      if (langue === 'fr') return legal.effectiveDate;
      return langue === 'en' ? dateEnAnglais(legal.effectiveDate) : dateTraduite(langue);
    }
    const valeur = VALEURS[nom];
    if (valeur === undefined) throw new Error(`Paramètre légal inconnu : {${nom}} (clé ${cle})`);
    return valeur;
  });
}

/** Une clé des Conditions d'utilisation (`Legal.terms.*` du canonique). */
export function texteLegal(langue: LangueLegale, cle: string): string {
  const sources = legal.terms as Record<'fr' | 'en', Record<string, string>>;
  const en = sources.en[cle];
  const brut =
    langue === 'fr' || langue === 'en'
      ? sources[langue][cle]
      : en === undefined
        ? undefined
        : traduire(langue, en, sources.fr[cle]);
  if (brut === undefined) throw new Error(`Clé légale absente du généré : ${cle}`);
  return interpoler(brut, langue, cle);
}

/**
 * Une clé de la Politique de confidentialité (`Legal.privacy.*` du
 * canonique), synchronisée depuis le 2026-11-06 par le même script que les
 * Conditions. Même interpolation, mêmes garde-fous.
 */
export function textePolitique(langue: LangueLegale, cle: string): string {
  const sources = legal.privacy as Record<'fr' | 'en', Record<string, string>>;
  const en = sources.en[cle];
  const brut =
    langue === 'fr' || langue === 'en'
      ? sources[langue][cle]
      : en === undefined
        ? undefined
        : traduire(langue, en, sources.fr[cle]);
  if (brut === undefined) throw new Error(`Clé de Politique absente du généré : ${cle}`);
  return interpoler(brut, langue, cle);
}

/** Bandeau des pages légales EN : la version française fait foi. */
export const NOTICE_EN = legal.enNotice;

/** Le bandeau « le français fait foi », dans la langue de la page. Rien en français. */
export function avisDeTraduction(langue: LangueLegale): string | null {
  if (langue === 'fr') return null;
  return traduire(langue, legal.enNotice);
}
