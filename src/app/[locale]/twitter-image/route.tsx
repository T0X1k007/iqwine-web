// La carte Twitter/X est la même image que la carte Open Graph.
export { GET, generateStaticParams } from '../opengraph-image/route';
// Une option de segment se déclare littéralement, elle ne se réexporte pas.
export const dynamic = 'force-static';
