/** Media uploaded by scripts/seed-illustrations.ts has this at the start of its file name. */
export const ILLUSTRATION_PREFIX = 'illustration-'

/** True for our ink drawings, false for real photos (or an unpopulated relation). */
export const isIllustration = (m: unknown): boolean =>
  typeof m === 'object' &&
  m !== null &&
  'filename' in m &&
  typeof m.filename === 'string' &&
  m.filename.startsWith(ILLUSTRATION_PREFIX)
