'use client'

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { snd } from '@/lib/sound'

type Show = (message: string, ms?: number) => void
const ToastContext = createContext<Show>(() => {})

/** `const toast = useToast(); toast('Link copied')` shows a paper slip under the header. */
export const useToast = () => useContext(ToastContext)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [slip, setSlip] = useState<{ id: number; text: string } | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)

  const show = useCallback<Show>((text, ms = 2600) => {
    clearTimeout(timer.current)
    snd.tape()
    setSlip({ id: Date.now(), text })
    timer.current = setTimeout(() => setSlip(null), ms)
  }, [])
  useEffect(() => () => clearTimeout(timer.current), [])

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div role="status" aria-live="polite" className="contents">
        {slip && (
          <div key={slip.id} className="slip">
            {slip.text}
          </div>
        )}
      </div>
    </ToastContext.Provider>
  )
}
