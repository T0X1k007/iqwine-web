import type { Locale } from './locale';
import { choisir } from './traduction';

/**
 * LE MESSAGE D'UN ENVOI REFUSÉ, DANS LA LANGUE DE LA PAGE (2026-12-08).
 *
 * Les formulaires affichaient tel quel le texte `error` du relais
 * (`lib/relais-contact.ts`), écrit pour le journal : « Courriel invalide. »
 * en français ou « Too many requests. » en anglais, sur une page allemande
 * comme sur une page espagnole. Le relais renvoie désormais un `code` ; c'est
 * lui que le formulaire lit, et ce module qui le dit au visiteur.
 */
export function messageEnvoiRefuse(locale: Locale, code: unknown): string {
  switch (code) {
    case 'courriel':
      return choisir(locale, 'Cette adresse courriel ne semble pas valide.', 'This email address doesn’t look valid.');
    case 'message':
      return choisir(
        locale,
        'Votre message doit compter entre 5 et 5 000 caractères.',
        'Your message must be between 5 and 5,000 characters.',
      );
    case 'robot':
      return choisir(locale, 'La vérification anti-robot a échoué. Réessayez.', 'The anti-robot check failed. Please try again.');
    case 'trop':
      return choisir(
        locale,
        'Trop d’envois en peu de temps. Réessayez dans une heure.',
        'Too many messages in a short time. Please try again in an hour.',
      );
    default:
      return choisir(locale, 'Une erreur est survenue. Réessayez.', 'Something went wrong. Try again.');
  }
}
