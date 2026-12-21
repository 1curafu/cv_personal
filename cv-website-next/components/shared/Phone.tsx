import Image, { type StaticImageData } from 'next/image'
import type { Dict } from '@/i18n'
import add from './fitcheck/add.webp'
import closet from './fitcheck/closet.webp'
import look from './fitcheck/look.webp'
import today from './fitcheck/today.webp'

/** Real screens of the Fitcheck iOS app, in the order of the three steps. `today` is the one that stays. */
const SCREENS: [string, StaticImageData][] = [
  ['closet', closet],
  ['add', add],
  ['today', today],
  ['look', look],
]

/**
 * The Fitcheck iPhone (front and back faces) with the real app on it. The magazine walks through
 * all screens while you scroll (`story` gives the parts the ids its motion code looks for);
 * the desk shows today's looks.
 */
export default function Phone({ t, story }: { t: Dict; story?: boolean }) {
  const shown = story ? SCREENS : SCREENS.filter(([k]) => k === 'today')
  return (
    <div className="phone" id={story ? 'phone' : undefined} role="img" aria-label={t.mag.phone.alt}>
      <div className="ph3d" id={story ? 'ph3d' : undefined}>
        <div className="face front">
          <span className="btnside l b-act" />
          <span className="btnside l b-vu" />
          <span className="btnside l b-vd" />
          <span className="btnside r b-pw" />
          <span className="btnside r b-cam" />
          <span className="antenna a1" />
          <span className="antenna a2" />
          <span className="antenna a3" />
          <span className="antenna a4" />
          <div className="bezel">
            <div className="screen">
              {shown.map(([k, src]) => (
                <Image key={k} src={src} alt="" className="scr" data-scr={k} sizes="(max-width: 860px) 44vw, 320px" draggable={false} />
              ))}
              <div className="island" />
              <div className="glare" />
            </div>
          </div>
        </div>
        <div className="face back" aria-hidden="true">
          <div className="plateau">
            <span className="lens lz1" />
            <span className="lens lz2" />
            <span className="lens lz3" />
            <span className="flash" />
            <span className="lidar" />
          </div>
        </div>
      </div>
    </div>
  )
}
