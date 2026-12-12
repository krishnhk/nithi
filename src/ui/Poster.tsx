/** Colours for the green brand card on More (and anything else drawn on a green block): white text on a deep green or amber. */
export function usePosterColors(tone: 'green' | 'amber' = 'green') {
  // The same deep colour in light and dark mode, so the poster never looks washed out; text on it is always white.
  const amber = tone === 'amber';
  return {
    bg: amber ? '#8A5A2B' : '#17705E',
    ink: '#FFFFFF',
    soft: 'rgba(255,255,255,0.8)',
    chip: 'rgba(255,255,255,0.16)',
  };
}
