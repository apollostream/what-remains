// palette.js : the nine paints of the picture book (the first telling, DIRECTOR.md ruling 27). Display values
// (sRGB code, as the viewer sees them after the look). Every drawn pixel is one of these, a mix of two of them,
// or one of them under the shadow plate. The paints with colour (peach, rose, clay) sit at OKLCH hue 22 to 35 with
// chroma under 0.085; the paper and the greys lean the same way at chroma under 0.025 (the two middle greys are
// almost neutral: beside the peach they read cool, the second colour of golden hour, ruling 24), so a wash from one paint to
// another never passes through the hue of a possibility (orange 44 at chroma 0.177, amber 75 at 0.146).
export const PAL = {
  paper: '#f3e9e3',   // L 0.940 C 0.014 h 50   the page: sky, open ground, anything left unpainted
  cream: '#fcf4ee',   // L 0.972 C 0.012 h 60   the lightest paint: the sun, lit paper objects, glints, the lit window's bars
  peach: '#f6c8bc',   // L 0.870 C 0.055 h 35   the key (tokens.firstTelling.key): sunlit planes, the sky near the sun, the lit window
  rose:  '#e29e9b',   // L 0.765 C 0.082 h 22   the accent, used small: the door, the tag's string, cloud bars, blossom
  clay:  '#a67069',   // L 0.600 C 0.070 h 28   the warm middle: hedge, roof tiles, brick, the far trees
  dove:  '#c6c1c0',   // L 0.815 C 0.005 h 30   light grey, a breath warm: pavement, kerb stone, the car's lit flank
  stone: '#969190',   // L 0.660 C 0.006 h 30   middle grey, a breath warm: the road, the car's body colour
  taupe: '#615553',   // L 0.460 C 0.016 h 30   dark warm grey: glass, tyres, trunks, the lamp post
  umber: '#34211c',   // L 0.270 C 0.031 h 35   the darkest (tokens.firstTelling.shadow): line, wheel arches, type on paper
};
// The shadow plate: one flat colour multiplied over whatever it falls on, never painted as a colour of its own.
export const SHADOW = { colour: '#8a7376', alpha: 0.62 };   // L 0.58 C 0.03 h 10: a grey that leans to mauve, the cool of ruling 24
export const ROLES = {
  paper: 'ground', cream: 'light', peach: 'key', rose: 'accent', clay: 'warm middle', dove: 'light grey',
  stone: 'middle grey', taupe: 'dark grey', umber: 'dark and line',
};
