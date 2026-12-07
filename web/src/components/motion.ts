import type { Transition } from 'framer-motion';

export const APPLE_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export const APPLE_SPRING: Transition = {
  type: 'spring',
  stiffness: 460,
  damping: 36,
  mass: 0.85,
};

export const APPLE_SOFT_SPRING: Transition = {
  type: 'spring',
  stiffness: 340,
  damping: 32,
  mass: 0.9,
};

export const PAGE_TRANSITION: Transition = {
  duration: 0.22,
  ease: APPLE_EASE,
};

export const DISCLOSURE_TRANSITION: Transition = {
  duration: 0.24,
  ease: APPLE_EASE,
};
