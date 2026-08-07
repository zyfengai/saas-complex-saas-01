import { useReducedMotion } from 'framer-motion'
import type { MotionProps } from 'framer-motion'

const EASE = [0.22, 0.61, 0.36, 1] as const

/**
 * Entrance animation props that degrade to "no animation at all" when the user
 * asks for reduced motion — never to an invisible element.
 */
export function useEnter(delay = 0, distance = 12): MotionProps {
  const reduce = useReducedMotion()
  if (reduce) return {}
  return {
    initial: { opacity: 0, y: distance },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.42, delay, ease: EASE },
  }
}

export function useOverlayMotion(): { scrim: MotionProps; panel: MotionProps } {
  const reduce = useReducedMotion()
  if (reduce) return { scrim: {}, panel: {} }
  return {
    scrim: {
      initial: { opacity: 0 },
      animate: { opacity: 1 },
      exit: { opacity: 0 },
      transition: { duration: 0.18 },
    },
    panel: {
      initial: { opacity: 0, y: 18, scale: 0.985 },
      animate: { opacity: 1, y: 0, scale: 1 },
      exit: { opacity: 0, y: 12, scale: 0.99 },
      transition: { duration: 0.24, ease: EASE },
    },
  }
}

export function useDropdownMotion(): MotionProps {
  const reduce = useReducedMotion()
  if (reduce) return {}
  return {
    initial: { opacity: 0, y: -6 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: -6 },
    transition: { duration: 0.16, ease: 'easeOut' },
  }
}
