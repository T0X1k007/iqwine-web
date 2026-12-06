import es from './es.json';
import pt from './pt.json';
import it from './it.json';
import de from './de.json';

/**
 * Les quatre dictionnaires, pour le RENDU SERVEUR seulement (voir
 * `lib/traduction.ts`). Ne JAMAIS l'importer depuis un composant client :
 * les quatre dictionnaires partiraient dans le paquet de chaque page.
 */
globalThis.__IQW_TRAD__ = { es, pt, it, de };

export {};
