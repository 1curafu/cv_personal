import type { ReactNode } from 'react'
import type { Dict } from '@/i18n'

/**
 * The Fitcheck iPhone (front and back faces). The magazine fills the board while you scroll
 * (`ids` gives its parts the ids its motion code looks for); the desk passes a ready board.
 */
export default function Phone({ t, ids, board, capClass = 'cap' }: { t: Dict; ids?: boolean; board?: ReactNode; capClass?: string }) {
  return (
    <div className="phone" id={ids ? 'phone' : undefined}>
      <div className="ph3d" id={ids ? 'ph3d' : undefined}>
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
              <div className="island" />
              <div className="sbar">
                <span>9:41</span>
                <span className="ic">
                  <svg viewBox="0 0 18 12" aria-hidden="true">
                    <rect x="0" y="8" width="3" height="4" rx=".8" fill="currentColor" />
                    <rect x="5" y="5.5" width="3" height="6.5" rx=".8" fill="currentColor" />
                    <rect x="10" y="3" width="3" height="9" rx=".8" fill="currentColor" />
                    <rect x="15" y="0" width="3" height="12" rx=".8" fill="currentColor" />
                  </svg>
                  <svg viewBox="0 0 16 12" aria-hidden="true">
                    <path
                      d="M8 11.5 5.6 9a3.4 3.4 0 0 1 4.8 0zM3.4 6.8a6.5 6.5 0 0 1 9.2 0l-1.5 1.5a4.4 4.4 0 0 0-6.2 0zM1.1 4.5a9.7 9.7 0 0 1 13.8 0l-1.5 1.5a7.6 7.6 0 0 0-10.8 0z"
                      fill="currentColor"
                    />
                  </svg>
                  <svg viewBox="0 0 27 12" aria-hidden="true">
                    <rect x=".5" y=".5" width="23" height="11" rx="3.2" fill="none" stroke="currentColor" opacity=".45" />
                    <rect x="2.2" y="2.2" width="17" height="7.6" rx="1.8" fill="currentColor" />
                    <path d="M25 4v4a2 2 0 0 0 0-4z" fill="currentColor" opacity=".45" />
                  </svg>
                </span>
              </div>
              <div className="scr-top">
                fitcheck<b>.</b>
                <span className="scr-wx" data-wx-phone="">
                  {t.mag.phone.wx}
                </span>
              </div>
              <div className="board" id={ids ? 'board' : undefined}>
                {board}
              </div>
              <div className={capClass} id={ids ? 'cap' : undefined}>
                <b>{t.mag.phone.cap}</b>
                {t.mag.phone.capP}
              </div>
              <div className="homebar" />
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
