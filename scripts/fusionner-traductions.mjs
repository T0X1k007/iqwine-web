#!/usr/bin/env node
/**
 * Verse les lots traduits (`traductions/<langue>/lot-XX.json`, { id: texte })
 * dans les dictionnaires `src/lib/traductions/<langue>.json`, clés anglaises.
 *
 * Refuse une traduction qui perd une balise `<x>`, `</x>`, `<x/>` ou une
 * variable `{nom}` de l'anglais, ou qui introduit un tiret long comme pause :
 * elle casserait la mise en forme, ou la consigne de voix du site.
 *
 * Usage : node scripts/fusionner-traductions.mjs [es pt it de]
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const RACINE = new URL('..', import.meta.url).pathname;
const LANGUES = process.argv.slice(2).length ? process.argv.slice(2) : ['es', 'pt', 'it', 'de'];
const T = join(RACINE, 'traductions');

const sources = {};
for (const f of readdirSync(T).filter((f) => /^lot-\d+\.json$/.test(f))) {
  for (const e of JSON.parse(readFileSync(join(T, f), 'utf8'))) sources[e.id] = e;
}

const marques = (s) => [...s.matchAll(/<\/?\w+\/?>|\{\w+\}/g)].map((m) => m[0]).sort().join('|');

let erreurs = 0;
for (const l of LANGUES) {
  const dossier = join(T, l);
  if (!existsSync(dossier)) {
    console.error(`✗ ${l} : aucun lot`);
    erreurs += 1;
    continue;
  }
  const cible = join(RACINE, 'src/lib/traductions', `${l}.json`);
  const dico = JSON.parse(readFileSync(cible, 'utf8'));
  let ajoutes = 0;
  for (const f of readdirSync(dossier).filter((f) => /^lot-\d+\.json$/.test(f))) {
    const lot = JSON.parse(readFileSync(join(dossier, f), 'utf8'));
    for (const [id, texte] of Object.entries(lot)) {
      const src = sources[id];
      if (!src) continue;
      if (typeof texte !== 'string' || !texte.trim()) {
        console.error(`✗ ${l} ${id} : vide`);
        erreurs += 1;
        continue;
      }
      if (marques(src.en) !== marques(texte)) {
        console.error(`✗ ${l} ${id} : balises ou variables différentes\n    en: ${src.en}\n    ${l}: ${texte}`);
        erreurs += 1;
        continue;
      }
      if (/\s[—–-]\s|—|–/.test(texte) && !/\s[—–-]\s|—|–/.test(src.en)) {
        console.error(`✗ ${l} ${id} : tiret employé comme pause\n    ${texte}`);
        erreurs += 1;
        continue;
      }
      // Les espaces de bord de l'anglais, toujours : une clé qui finit par
      // une espace est la première moitié d'une phrase affichée en deux
      // morceaux, et la perdre colle deux mots à l'écran.
      const debut = src.en.match(/^\s*/)[0];
      const fin = src.en.match(/\s*$/)[0];
      dico[src.en] = debut + texte.trim() + fin;
      ajoutes += 1;
    }
  }
  const trie = Object.fromEntries(Object.entries(dico).sort(([a], [b]) => a.localeCompare(b)));
  writeFileSync(cible, JSON.stringify(trie, null, 2) + '\n');
  console.log(`✓ ${l} : ${ajoutes} textes versés (${Object.keys(trie).length} au dictionnaire)`);
}
if (erreurs) {
  console.error(`\n${erreurs} refus. Les textes refusés restent en anglais jusqu'à correction.`);
  process.exit(1);
}
