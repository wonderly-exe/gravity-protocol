import { motion } from 'framer-motion'
import { useEffect, useRef, type ReactNode } from 'react'

/** Native modal dialog: focus trapping, Escape and inert background come from the browser. */
export function Modal({ label, onClose, children }: { label: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current!
    if (!dialog.open) dialog.showModal()
    return () => dialog.close()
  }, [])
  return (
    <dialog ref={ref} className="modal scroll-thin overflow-y-auto" aria-label={label} onCancel={(e) => { e.preventDefault(); onClose() }}>
      <motion.div className="flex min-h-full items-center px-[8vw] py-10" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}>
        {children}
      </motion.div>
    </dialog>
  )
}
