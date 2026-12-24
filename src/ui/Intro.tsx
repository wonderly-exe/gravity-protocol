import { AnimatePresence, motion } from 'framer-motion'
import { SkipForward } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { playOpening } from './opening'

const captions = [
  'Deep Level 9. Generator hall.',
  'Eleven hours ago, the gravity experiment failed.',
  'Nothing down here has a weight anymore.',
]

export function Intro() {
  const [caption, setCaption] = useState(-1)
  const opening = useRef<ReturnType<typeof playOpening>>(null)

  useEffect(() => {
    opening.current = playOpening(setCaption)
    const key = (e: KeyboardEvent) => {
      if (['Escape', 'Enter', 'Space'].includes(e.code)) {
        e.preventDefault()
        opening.current?.skip()
      }
    }
    window.addEventListener('keydown', key)
    return () => {
      opening.current?.stop()
      window.removeEventListener('keydown', key)
    }
  }, [])

  return (
    <motion.main className="pointer-events-none fixed inset-0" exit={{ opacity: 0 }} transition={{ duration: 0.4 }}>
      {['top-0', 'bottom-0'].map((edge) => (
        <motion.div key={edge} className={`absolute inset-x-0 ${edge} bg-void`} initial={{ height: '11vh' }} animate={{ height: '11vh' }} exit={{ height: 0 }} transition={{ duration: 0.5 }} />
      ))}
      <div className="absolute bottom-[14vh] left-[6vw] right-[6vw]" aria-live="polite">
        <AnimatePresence mode="wait">
          {caption >= 0 && (
            <motion.p key={caption} className="max-w-xl text-xl font-medium sm:text-2xl"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.7 }}>
              {captions[caption]}
            </motion.p>
          )}
        </AnimatePresence>
      </div>
      <button className="btn-quiet pointer-events-auto absolute bottom-[calc(5.5vh-1.375rem)] right-[6vw]" onClick={() => opening.current?.skip()}>
        Skip intro <SkipForward size={17} />
      </button>
    </motion.main>
  )
}
