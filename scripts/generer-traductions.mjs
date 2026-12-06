/**
 * Publie chaque dictionnaire de traduction en un fichier JavaScript à
 * empreinte, chargé par le navigateur avant l'hydratation (voir
 * `src/lib/traduction.ts`) : `public/trad/<langue>.<empreinte>.js`.
 *
 * Le nom change quand le contenu change : le fichier se met en cache un an
 * sans risque de servir une ancienne traduction.
 *
 * Usage :  node scripts/generer-traductions.mjs            (écrit)
 *          node scripts/generer-traductions.mjs --verifier (échoue si périmé)
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const LANGUES = ['es', 'pt', 'it', 'de'];
const SOURCE = 'src/lib/traductions';
const SORTIE = 'public/trad';
const MANIFESTE = join(SOURCE, 'manifeste.json');
const verifier = process.argv.includes('--verifier');

const manifeste = {};
const fichiers = {};
for (const l of LANGUES) {
  const dico = JSON.parse(readFileSync(join(SOURCE, `${l}.json`), 'utf8'));
  const corps = `globalThis.__IQW_TRAD__=Object.assign(globalThis.__IQW_TRAD__||{},{${JSON.stringify(l)}:${JSON.stringify(dico)}});\n`;
  const empreinte = createHash('sha256').update(corps).digest('hex').slice(0, 10);
  const nom = `${l}.${empreinte}.js`;
  manifeste[l] = `/trad/${nom}`;
  fichiers[nom] = corps;
}
const texteManifeste = JSON.stringify(manifeste, null, 2) + '\n';

if (verifier) {
  const actuel = existsSync(MANIFESTE) ? readFileSync(MANIFESTE, 'utf8') : '';
  const manquants = Object.keys(fichiers).filter((n) => !existsSync(join(SORTIE, n)));
  if (actuel !== texteManifeste || manquants.length) {
    console.error('✗ Traductions publiées périmées : lancer `node scripts/generer-traductions.mjs`.');
    process.exit(1);
  }
  console.log('✓ Traductions publiées à jour.');
  process.exit(0);
}

mkdirSync(SORTIE, { recursive: true });
for (const ancien of readdirSync(SORTIE)) if (!fichiers[ancien]) rmSync(join(SORTIE, ancien));
for (const [nom, corps] of Object.entries(fichiers)) writeFileSync(join(SORTIE, nom), corps);
writeFileSync(MANIFESTE, texteManifeste);
console.log(`✓ ${Object.keys(fichiers).length} dictionnaires publiés dans ${SORTIE}/`);
