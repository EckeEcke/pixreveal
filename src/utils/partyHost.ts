/** Mindestbreite, ab der ein Party-Raum gehostet werden kann (TV / Laptop). */
export const PARTY_HOST_MIN_WIDTH = 1400;

export const canHostParty = (): boolean =>
  window.innerWidth >= PARTY_HOST_MIN_WIDTH;