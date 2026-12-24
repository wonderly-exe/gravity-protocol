import { useEffect, useRef } from 'react'

const readers = new Set<() => void>()
let frame = 0
let last = 0

const tick = (now: number) => {
  frame = requestAnimationFrame(tick)
  if (now - last < 50) return
  last = now
  for (const read of readers) read()
}

/** Text that follows a mutable value about 20 times per second without re-rendering React. */
export function Live({ read, className }: { read: () => string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const latest = useRef(read)
  latest.current = read
  useEffect(() => {
    const update = () => {
      const text = latest.current()
      if (ref.current && ref.current.textContent !== text) ref.current.textContent = text
    }
    update()
    readers.add(update)
    if (readers.size === 1) frame = requestAnimationFrame(tick)
    return () => {
      readers.delete(update)
      if (readers.size === 0) cancelAnimationFrame(frame)
    }
  }, [])
  return <span ref={ref} className={className} />
}

/** Runs a callback on the same shared ticker, for bars and dials. */
export function useLive(update: () => void) {
  const latest = useRef(update)
  latest.current = update
  useEffect(() => {
    const run = () => latest.current()
    readers.add(run)
    if (readers.size === 1) frame = requestAnimationFrame(tick)
    return () => {
      readers.delete(run)
      if (readers.size === 0) cancelAnimationFrame(frame)
    }
  }, [])
}
