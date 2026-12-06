import { Fragment, type ReactNode } from 'react';

/**
 * UNE PHRASE ENTIÈRE, même quand un mot y est en gras ou en lien.
 *
 * Couper « Vous <strong>gagnez</strong> du temps » en trois morceaux à
 * traduire séparément interdit au traducteur de changer l'ordre des mots,
 * et l'allemand ou l'italien ne le suivent pas. On écrit donc la phrase
 * d'un seul tenant, avec des balises nommées, et on dit ici ce que chaque
 * balise devient :
 *
 *   riche(choisir(locale, 'Vous <b>gagnez</b> du temps', 'You <b>save</b> time'),
 *         { b: (c) => <strong>{c}</strong> })
 *
 * Balises simples, non imbriquées : `<nom>…</nom>`, et `<nom/>` pour un
 * élément sans contenu (un saut de ligne).
 */
export function riche(
  texte: string,
  balises: Record<string, (contenu: ReactNode) => ReactNode>,
): ReactNode {
  const morceaux: ReactNode[] = [];
  const motif = /<(\w+)\/>|<(\w+)>([\s\S]*?)<\/\2>/g;
  let dernier = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = motif.exec(texte)) !== null) {
    if (m.index > dernier) morceaux.push(texte.slice(dernier, m.index));
    const nom = m[1] ?? m[2];
    const rendu = balises[nom];
    const contenu = m[3] ?? null;
    morceaux.push(
      <Fragment key={i++}>{rendu ? rendu(contenu) : contenu}</Fragment>,
    );
    dernier = m.index + m[0].length;
  }
  if (dernier < texte.length) morceaux.push(texte.slice(dernier));
  return <>{morceaux}</>;
}
