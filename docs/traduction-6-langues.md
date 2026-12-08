# Le site en six langues : comment un texte s'écrit

Décision d'Eric, 2026-12-06 : le site parle **anglais (langue produit, repli
par défaut), français, espagnol, portugais, italien et allemand**. La langue du
navigateur choisit à l'arrivée ; le sélecteur en haut de page change de langue.

## Le principe

Les textes restent écrits **en paire (français, anglais)**, à côté du composant
qui les affiche. Les quatre autres langues sont des traductions de l'anglais,
rangées par langue dans `src/lib/traductions/{es,pt,it,de}.json`, dont la clé
est **le texte anglais exact**. Un composant ne connaît pas ces quatre langues.

Si l'anglais d'un texte change, sa traduction ne correspond plus : la page
affiche l'anglais jusqu'à ce que le dictionnaire soit complété. Le mode collecte
(`pnpm traductions:collecter`) liste ce qui manque ; il doit rendre **0** avant
toute mise en ligne.

## Les outils (`src/lib/traduction.ts`, `src/lib/riche.tsx`)

| Avant | Après |
| ----- | ----- |
| `locale === 'fr' ? 'Bonjour' : 'Hello'` | `choisir(locale, 'Bonjour', 'Hello')` |
| `const t = (fr, en) => (locale === 'fr' ? fr : en)` | `const t = (fr: string, en: string) => choisir(locale, fr, en)` |
| `Record<Locale, X>` contenant `fr` et `en` | `Bilingue<X>` |
| `TEXTES[locale]` sur un objet `{ fr, en }` | `localiser(TEXTES, locale)` (traduit chaque chaîne, en profondeur) |
| `` t(`${n} bouteilles`, `${n} bottles`) `` | `formater(t('{n} bouteilles', '{n} bottles'), { n })` |
| `locale === 'fr' ? <>Vous <strong>gagnez</strong></> : <>You <strong>win</strong></>` | `riche(t('Vous <b>gagnez</b>', 'You <b>win</b>'), { b: (c) => <strong>{c}</strong> })` |
| `toLocaleDateString(locale === 'fr' ? 'fr-CA' : 'en-CA')` | `toLocaleDateString(BCP47[locale])` |

Règles :

- **Une phrase = une clé.** Ne jamais couper une phrase en morceaux traduits
  séparément : l'ordre des mots change d'une langue à l'autre. Pour du gras,
  un lien ou un saut de ligne au milieu, `riche()`.
- **Jamais de valeur variable dans une clé** : `{n}` dans le gabarit, la valeur
  dans `formater`.
- Une condition qui ne choisit pas du TEXTE (image d'une capture française,
  adresse d'un document) garde sa forme : `locale === 'fr' ? A : B` donne `B`,
  la version anglaise, aux quatre nouvelles langues. C'est voulu.
- Ne pas traduire les identifiants (`plan=standard`, `utm_*`, slugs, clés
  d'événements de mesure) : ils restent ceux de l'anglais.
- `src/lib/traductions/serveur.ts` ne s'importe **que** depuis le layout.

## Ajouter ou modifier un texte : la procédure

1. Écrire le texte en paire (français, anglais) dans le composant, comme d'habitude.
2. `pnpm traductions:collecter` : la liste des textes sans traduction s'écrit
   dans `traductions/a-traduire.json` (dossier de travail, hors Git). Pour une
   preuve complète, construire d'abord en mode collecte :
   `NEXT_PUBLIC_TRAD_COLLECTE=1 npx next build --webpack`, puis
   `node scripts/collecter-traductions.mjs --construction`.
3. Faire traduire selon `docs/traduction-consigne.md` (la consigne remise aux
   traducteurs et aux réviseurs le 2026-12-06), un traducteur puis un réviseur
   indépendant par langue, en lots `traductions/<langue>/lot-XX.json`.
4. `node scripts/fusionner-traductions.mjs` verse les lots dans les
   dictionnaires. Il refuse une traduction qui perd une balise ou une
   variable, ou qui met un tiret comme pause, et rétablit les espaces de bord
   de l'anglais.
5. `pnpm traductions:generer` (aussi lancé par `build` et `build:cloudflare`),
   puis `node scripts/collecter-traductions.mjs --verifier` doit rendre 0.

**Libellés de l'application :** depuis v0.189.0 (2026-12-07), l'app parle
les six langues. Un texte qui nomme un écran, un bouton ou une étiquette de
l'app cite le libellé EXACT que l'app affiche dans la langue de la page, entre
les guillemets de cette langue et sans glose (`messages/<langue>.json` de
cellier-vin, lu au tag en production, pas sur `main`). L'anglais et le
français du site suivent aussi l'app (ex. « Reliably good until », « Ageing
potential » de `Apogee.carte`). Un libellé de l'app au vouvoiement (« Sus
deseos », « I suoi desideri ») ne se cite pas dans une phrase tutoyée : on
reformule avec le nom commun. Les noms de forfaits « Enthusiast » et
« Premium » restent en anglais.

**Textes légaux :** les Conditions et la Politique ne passent PAS par les
dictionnaires. Depuis le 2026-12-07 (app v0.189.0), `npm run legal:synchroniser`
recopie de cellier-vin leurs six langues et l'ordre des sections
(`lib/legal/structure.json`) ; `DocumentLegal` les rend dans cet ordre. Seuls
les trois ajouts propres au site (formulaire de contact, page Politique) sont
écrits dans le site, au registre de l'app (usted, Lei, você, Sie).
