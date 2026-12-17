/** The step of a four-part chart axis, rounded to 1, 2, 2.5, 5 or 10 times a power of ten, so labels read 25k, 50k, 75k, 1L and not 54.3k. The axis then runs 0 to 4 steps and always covers `rawMax`. */
export function niceStep(rawMax: number) {
  const want = Math.max(rawMax, 1) / 4, e = 10 ** Math.floor(Math.log10(want)), f = want / e;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * e;
}
