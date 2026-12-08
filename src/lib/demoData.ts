import type { Locale } from './i18n';
import { localiser, type Bilingue } from '@/lib/traduction';

/**
 * Données de démonstration — FACTICES mais crédibles, alignées sur ce que le
 * produit réel sait faire. Chaque carte est une VRAIE fiche de sommelier :
 * personnalité, accord plat + palais, notes de bouche, fenêtre de dégustation
 * (années + apogée précise comme l'app), service, autres accords, trois axes.
 *
 * AUCUN appel API. AUCUNE promesse non supportée par le produit.
 * Utilisé par la démo jouable (SectionDemo) — la vitrine d'Octave.
 */

export type DemoSource = 'cave' | 'saq' | 'both';
export type DemoMeal = 'lasagne' | 'huitres' | 'boeuf' | 'sushi';
export type WineColor = 'ROUGE' | 'BLANC' | 'EFFERVESCENT';

/** Trois axes universels (0-10) — lisibles pour rouge, blanc ou bulles. */
export interface DemoAxes {
  acidity: number;
  body: number;
  intensity: number;
}

export interface DemoCard {
  source: 'cave' | 'saq';
  producer: string;
  cuvee: string;
  region: string;
  color: WineColor;
  vintage?: number;
  /** Prix CAD — source 'saq' uniquement. */
  priceCad?: number;
  /** Badge « Disponible » — source 'saq' uniquement. */
  available?: boolean;
  /** Badge « À son meilleur » (apogée) — cave uniquement. */
  atPeak?: boolean;
  /** Caractère du vin en quelques mots. */
  personality: Bilingue;
  /** L'accord : pourquoi ce vin va avec CE plat ET ce palais (voix sommelier). */
  why: Bilingue;
  /** Notes de bouche : arômes + palais. */
  tasting: Bilingue;
  /** Fenêtre de dégustation / évolution (texte). */
  window: Bilingue;
  /** Fenêtre de dégustation en années (comme l'app) : début, apogée, fin. */
  windowFrom: number;
  windowPeak: number;
  windowTo: number;
  /** Conseil de service (température, carafage). */
  serving: Bilingue;
  /** Autres accords possibles. */
  alsoPairs: Bilingue;
  axes: DemoAxes;
}

interface MealData {
  label: Bilingue;
  cave: DemoCard;
  saq: DemoCard[];
}

const DATA: Record<DemoMeal, MealData> = {
  lasagne: {
    label: { fr: 'lasagne', en: 'lasagna' },
    cave: {
      source: 'cave',
      producer: 'Castello di Ama',
      cuvee: 'Chianti Classico',
      region: 'Toscane',
      color: 'ROUGE',
      vintage: 2022,
      atPeak: false,
      personality: { fr: 'Élégant, tendu, méditerranéen.', en: 'Elegant, taut, Mediterranean.' },
      why: {
        fr: 'Vous me dites « lasagne », et votre palais aime l’acidité qui réveille : le Sangiovese tranche la tomate et la richesse de la béchamel, ses tanins fins tiennent tête au bœuf. Ce vin est né pour ce plat, et pour votre goût.',
        en: 'You tell me “lasagna,” and your palate loves a lively acidity: Sangiovese cuts the tomato and the richness of the béchamel, its fine tannins stand up to the beef. Born for this dish, and for your taste.',
      },
      tasting: {
        fr: 'Cerise noire, violette, une pointe de cuir et d’herbes sèches. La bouche est droite, savoureuse, la finale poudrée de tanins.',
        en: 'Black cherry, violet, a hint of leather and dried herbs. The palate is focused and savoury, the finish dusted with tannin.',
      },
      window: {
        fr: 'À son apogée, et il s’y tiendra deux à trois ans encore. Aucune raison d’attendre.',
        en: 'At its peak, and it will hold there for two or three more years. No reason to wait.',
      },
      windowFrom: 2022,
      windowPeak: 2027,
      windowTo: 2032,
      serving: { fr: '16-17 °C, ouvert une demi-heure avant.', en: '16-17 °C, opened half an hour ahead.' },
      alsoPairs: {
        fr: 'Aussi parfait sur un osso buco ou une pizza aux champignons.',
        en: 'Equally perfect with osso buco or a mushroom pizza.',
      },
      axes: { acidity: 8, body: 6, intensity: 7 },
    },
    saq: [
      {
        source: 'saq',
        producer: 'Masciarelli',
        cuvee: "Montepulciano d'Abruzzo",
        region: 'Abruzzes',
        color: 'ROUGE',
        priceCad: 19.65,
        available: true,
        personality: { fr: 'Souple, juteux, généreux.', en: 'Supple, juicy, generous.' },
        why: {
          fr: 'Pour votre lasagne, et votre goût pour les rouges souples : plus rond et fruité que le Chianti, il épouse la sauce sans jamais la dominer. Le choix chaleureux, prêt ce soir, pour moins de 20 $.',
          // Dernier tiret cadratin RENDU du site (QA v3, 2026-08-14) : le
          // français avait été corrigé à la passe du 2026-08-13, l'anglais
          // avait survécu, invisible parce que ce texte ne s'affiche qu'en
          // desktop dans la démo d'accords.
          en: 'For your lasagna, and your taste for supple reds: rounder and fruitier than the Chianti, it hugs the sauce without ever overpowering it. The warming pick, ready tonight, under $20.',
        },
        tasting: {
          fr: 'Prune, mûre, réglisse douce. Tanins fondus, bouche gourmande et accessible.',
          en: 'Plum, blackberry, sweet liquorice. Silky tannins, a generous, easy palate.',
        },
        window: { fr: 'À boire maintenant, sur son fruit.', en: 'Drink now, while it’s all fruit.' },
        windowFrom: 2024,
        windowPeak: 2026,
        windowTo: 2030,
        serving: { fr: '16 °C.', en: '16 °C.' },
        alsoPairs: { fr: 'Charcuteries, pâtes au ragù, pizza.', en: 'Charcuterie, ragù pasta, pizza.' },
        axes: { acidity: 6, body: 6, intensity: 6 },
      },
    ],
  },
  huitres: {
    label: { fr: 'huîtres', en: 'oysters' },
    cave: {
      source: 'cave',
      producer: 'Domaine William Fèvre',
      cuvee: 'Chablis',
      region: 'Bourgogne',
      color: 'BLANC',
      vintage: 2022,
      atPeak: false,
      personality: { fr: 'Minéral, tendu, salin.', en: 'Mineral, taut, saline.' },
      why: {
        fr: 'Vous ouvrez des huîtres, et votre palais cherche le tranchant salin : la tension calcaire du Chablis répond à l’iode comme un écho. Le citron du verre remplace celui de l’assiette. L’accord taillé pour vous.',
        en: 'You’re opening oysters, and your palate craves a saline edge: Chablis’ chalky tension echoes the brine. The lemon in the glass replaces the one on the plate. A pairing cut for you.',
      },
      tasting: {
        fr: 'Citron vert, craie mouillée, pomme verte. Bouche vibrante, finale saline qui appelle la bouchée suivante.',
        en: 'Lime, wet chalk, green apple. A vibrant palate, a saline finish that calls for the next bite.',
      },
      window: {
        fr: 'Jeune et électrique aujourd’hui ; il gagnera en rondeur d’ici deux ans.',
        en: 'Young and electric today; it will round out over the next two years.',
      },
      windowFrom: 2023,
      windowPeak: 2026,
      windowTo: 2030,
      serving: { fr: '9-10 °C.', en: '9-10 °C.' },
      alsoPairs: { fr: 'Aussi sur un ceviche ou un chèvre frais.', en: 'Also with ceviche or fresh goat cheese.' },
      axes: { acidity: 9, body: 4, intensity: 6 },
    },
    saq: [
      {
        source: 'saq',
        producer: 'Château de la Ragotière',
        cuvee: 'Muscadet Sèvre-et-Maine',
        region: 'Loire',
        color: 'BLANC',
        priceCad: 17.45,
        available: true,
        personality: { fr: 'Vif, salin, sans détour.', en: 'Bright, saline, no frills.' },
        why: {
          fr: 'Pour vos huîtres, selon votre goût pour les vins vifs et droits : salin et sans détour, il tranche le gras et porte l’iode jusqu’au bout. Difficile de faire mieux à ce prix.',
          en: 'For your oysters, and your taste for bright, focused wines: saline and no-frills, it cuts the fat and carries the brine all the way. Hard to beat at this price.',
        },
        tasting: {
          fr: 'Agrume, embrun, une pointe de levure (élevé sur lie). Sec et net.',
          en: 'Citrus, sea spray, a touch of yeast (aged on lees). Dry and clean.',
        },
        window: { fr: 'À boire jeune, bien frais.', en: 'Drink young, well chilled.' },
        windowFrom: 2024,
        windowPeak: 2025,
        windowTo: 2028,
        serving: { fr: '8-9 °C.', en: '8-9 °C.' },
        alsoPairs: { fr: 'Crevettes, calmars frits, sushis.', en: 'Shrimp, fried calamari, sushi.' },
        axes: { acidity: 8, body: 3, intensity: 5 },
      },
    ],
  },
  sushi: {
    label: { fr: 'sushi', en: 'sushi' },
    cave: {
      source: 'cave',
      producer: 'Pierre Gimonnet',
      cuvee: 'Champagne Blanc de Blancs',
      region: 'Champagne',
      color: 'EFFERVESCENT',
      atPeak: false,
      personality: { fr: 'Fin, ciselé, crayeux.', en: 'Fine, chiselled, chalky.' },
      why: {
        fr: 'Vous servez des sushis, et votre palais aime la tension fine : les bulles nettoient le palais entre deux bouchées crues, le Blanc de Blancs souligne la délicatesse du poisson sans jamais l’écraser. Même le wasabi s’incline.',
        en: 'You’re serving sushi, and your palate loves a fine tension: the bubbles cleanse the palate between bites of raw fish, the Blanc de Blancs lifts the fish’s delicacy without crushing it. Even the wasabi bows.',
      },
      tasting: {
        fr: 'Fleur blanche, citron, brioche légère, craie. Mousse fine et crémeuse.',
        en: 'White flowers, lemon, light brioche, chalk. A fine, creamy mousse.',
      },
      window: {
        fr: 'Prêt et radieux ; il tiendra plusieurs années si la patience vous gagne.',
        en: 'Ready and radiant; it will keep for years if patience wins out.',
      },
      windowFrom: 2022,
      windowPeak: 2026,
      windowTo: 2031,
      serving: { fr: '8-9 °C, dans un verre tulipe.', en: '8-9 °C, in a tulip glass.' },
      alsoPairs: { fr: 'Huîtres, tempura, fromage vieilli.', en: 'Oysters, tempura, aged cheese.' },
      axes: { acidity: 8, body: 4, intensity: 6 },
    },
    saq: [
      {
        source: 'saq',
        producer: 'Trimbach',
        cuvee: 'Riesling',
        region: 'Alsace',
        color: 'BLANC',
        priceCad: 23.95,
        available: true,
        personality: { fr: 'Sec, citronné, droit.', en: 'Dry, citrusy, focused.' },
        why: {
          fr: 'Pour vos sushis, selon votre goût pour le sec et tranchant : son acidité épouse le poisson cru, dompte le soja et rafraîchit le gingembre. Le Riesling alsacien est le secret le mieux gardé du sushi.',
          en: 'For your sushi, and your taste for dry, incisive wines: its acidity meets raw fish, tames the soy and refreshes the ginger. Alsatian Riesling is sushi’s best-kept secret.',
        },
        tasting: {
          fr: 'Citron, lime, une note pétrolée naissante, finale minérale.',
          en: 'Lemon, lime, a budding petrol note, a mineral finish.',
        },
        window: { fr: 'Excellent maintenant ; les amateurs le gardent dix ans.', en: 'Excellent now; connoisseurs cellar it for ten years.' },
        windowFrom: 2024,
        windowPeak: 2028,
        windowTo: 2034,
        serving: { fr: '9-10 °C.', en: '9-10 °C.' },
        alsoPairs: { fr: 'Cuisine thaïe, tarte à l’oignon, truite.', en: 'Thai food, onion tart, trout.' },
        axes: { acidity: 9, body: 4, intensity: 6 },
      },
    ],
  },
  boeuf: {
    label: { fr: 'bœuf braisé', en: 'braised beef' },
    cave: {
      source: 'cave',
      producer: 'Pio Cesare',
      cuvee: 'Barolo',
      region: 'Piémont',
      color: 'ROUGE',
      vintage: 2013,
      atPeak: true,
      personality: { fr: 'Puissant, noble, tannique.', en: 'Powerful, noble, tannic.' },
      why: {
        fr: 'Vous mijotez un bœuf braisé, et votre palais aime la structure profonde : le Nebbiolo répond avec ses tanins fermes, et les heures passées en cocotte font écho aux années passées en cave. Une grande rencontre, à votre mesure.',
        en: 'You’re braising beef, and your palate loves deep structure: Nebbiolo answers with firm tannins, and the hours in the pot echo the years in the cellar. A great meeting, cut to your measure.',
      },
      tasting: {
        fr: 'Rose, goudron, cerise séchée, truffe. Tanins puissants mais nobles, finale interminable.',
        en: 'Rose, tar, dried cherry, truffle. Powerful yet noble tannins, an endless finish.',
      },
      window: {
        fr: 'Il est à son apogée : ses tanins se sont fondus, à ouvrir ce soir sans tarder.',
        en: 'It’s at its peak: its tannins have softened, open it tonight without delay.',
      },
      windowFrom: 2022,
      windowPeak: 2027,
      windowTo: 2035,
      serving: { fr: '17-18 °C, carafé une heure.', en: '17-18 °C, decanted for an hour.' },
      alsoPairs: { fr: 'Gibier, risotto à la truffe, fromages affinés.', en: 'Game, truffle risotto, aged cheeses.' },
      axes: { acidity: 7, body: 9, intensity: 9 },
    },
    saq: [
      {
        source: 'saq',
        producer: 'E. Guigal',
        cuvee: 'Côtes-du-Rhône',
        region: 'Rhône',
        color: 'ROUGE',
        vintage: 2022,
        priceCad: 24.5,
        available: true,
        personality: { fr: 'Épicé, charnu, chaleureux.', en: 'Spicy, fleshy, warming.' },
        why: {
          fr: 'Pour votre bœuf braisé, selon votre goût pour le charnu et l’épicé : il soutient le plat sans l’écraser, avec juste ce qu’il faut de fraîcheur pour relancer l’appétit. Le rapport plaisir-prix du soir.',
          en: 'For your braised beef, and your taste for fleshy, spicy wines: it supports the dish without crushing it, with just enough freshness to reawaken the appetite. Tonight’s best value for pleasure.',
        },
        tasting: {
          fr: 'Mûre, poivre, garrigue. Bouche ronde, tanins souples.',
          en: 'Blackberry, pepper, garrigue. A round palate, supple tannins.',
        },
        window: { fr: 'À boire dans les deux prochaines années.', en: 'Drink within the next two years.' },
        windowFrom: 2024,
        windowPeak: 2026,
        windowTo: 2030,
        serving: { fr: '16-17 °C.', en: '16-17 °C.' },
        alsoPairs: { fr: 'Agneau aux herbes, merguez, ratatouille.', en: 'Herb-crusted lamb, merguez, ratatouille.' },
        axes: { acidity: 6, body: 7, intensity: 7 },
      },
    ],
  },
};

export const DEMO_MEALS: DemoMeal[] = ['lasagne', 'sushi', 'huitres', 'boeuf'];

export function mealLabel(meal: DemoMeal, locale: Locale): string {
  return localiser(DATA[meal].label, locale);
}

/** Cartes pour un plat + une source. Ordre : cave d'abord, puis hors-cave ('saq'). */
export function getDemoCards(meal: DemoMeal, source: DemoSource): DemoCard[] {
  const m = DATA[meal];
  if (source === 'cave') return [m.cave];
  if (source === 'saq') return m.saq;
  return [m.cave, ...m.saq]; // « Les deux » : le meilleur de chaque source
}
