/** Icon / photo for a house whose page has no preview picture (picked in the house form).
 * Each avatar is a small carton drawing from assets/demo-photos/carton/.
 * Images are imported so Vite bundles them into the native app.
 * Only the id is stored/synced to the server; the image path is resolved via the imported asset.
 */
import a01 from '../../assets/demo-photos/carton/01.png';
import a02 from '../../assets/demo-photos/carton/02.png';
import a03 from '../../assets/demo-photos/carton/03.png';
import a04 from '../../assets/demo-photos/carton/04.png';
import a05 from '../../assets/demo-photos/carton/05.png';
import a06 from '../../assets/demo-photos/carton/06.png';
import a07 from '../../assets/demo-photos/carton/07.png';
import a08 from '../../assets/demo-photos/carton/08.png';
import a09 from '../../assets/demo-photos/carton/09.png';
import a10 from '../../assets/demo-photos/carton/10.png';
import a11 from '../../assets/demo-photos/carton/11.png';
import a12 from '../../assets/demo-photos/carton/12.png';
import a13 from '../../assets/demo-photos/carton/13.png';
import a14 from '../../assets/demo-photos/carton/14.png';
import a15 from '../../assets/demo-photos/carton/15.png';
import a16 from '../../assets/demo-photos/carton/16.png';

export type HouseAvatar = { id: string; image: string };

export const HOUSE_AVATARS: HouseAvatar[] = [
  { id: '01', image: a01 },
  { id: '02', image: a02 },
  { id: '03', image: a03 },
  { id: '04', image: a04 },
  { id: '05', image: a05 },
  { id: '06', image: a06 },
  { id: '07', image: a07 },
  { id: '08', image: a08 },
  { id: '09', image: a09 },
  { id: '10', image: a10 },
  { id: '11', image: a11 },
  { id: '12', image: a12 },
  { id: '13', image: a13 },
  { id: '14', image: a14 },
  { id: '15', image: a15 },
  { id: '16', image: a16 },
] as const;

export function avatarImage(id: string | null | undefined): string {
  return HOUSE_AVATARS.find((a) => a.id === id)?.image ?? HOUSE_AVATARS[0].image;
}
