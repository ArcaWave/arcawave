import React, { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { EMAIL } from '../../lib/copyEmail'

/** Small confirmation shown after the contact address is copied. */
const CopyToast = () => {
  const [state, setState] = useState(null) // null | { ok, n }
  const timer = useRef(null)

  useEffect(() => {
    const on = (e) => {
      clearTimeout(timer.current)
      setState({ ok: e.detail?.ok !== false, n: Date.now() })
      timer.current = setTimeout(() => setState(null), 2400)
    }
    window.addEventListener('arcawave:copied', on)
    return () => {
      window.removeEventListener('arcawave:copied', on)
      clearTimeout(timer.current)
    }
  }, [])

  return (
    <div className="fixed inset-x-0 bottom-8 z-[70] flex justify-center pointer-events-none px-6" aria-live="polite">
      <AnimatePresence>
        {state && (
          <motion.div
            key={state.n}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="flex items-center gap-3 px-4 py-3 text-[13px]"
            style={{ background: 'var(--ink)', color: '#fff', border: '1px solid rgba(255,255,255,0.18)', boxShadow: '0 8px 30px rgba(0,0,0,0.25)' }}
          >
            <span aria-hidden className="block rounded-full" style={{ width: 6, height: 6, background: state.ok ? '#9AA8FF' : '#FF6B6B' }} />
            {state.ok ? (
              <span>
                Email copied <span className="mono ml-2" style={{ color: 'rgba(255,255,255,0.65)' }}>{EMAIL}</span>
              </span>
            ) : (
              <span>
                Couldn't copy. Our email is <span className="mono ml-1">{EMAIL}</span>
              </span>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export default CopyToast
