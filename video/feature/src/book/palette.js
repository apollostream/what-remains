// palette.js : the nine paints of the picture book (the first telling, DIRECTOR.md ruling 27). Display values
// (sRGB code, as the viewer sees them after the look). Every drawn pixel is one of these, a mix of two of them,
// or one of them under the shadow plate. Round 3 (ruling 27 as the craft jury read it: "peach-rose, cream, warm
// greys and deep umber", not pink and neutral grey): the key has moved a step from pink toward peach (hue 35 to
// 43), the paper and the cream toward cream (hue 50 to 62 and 72), and the three greys are warm greys now (chroma
// 0.019 to 0.029 at hue 48 to 60, where they were 0.005 to 0.016 at hue 30). The darks are umber: the car, the
// trunks, the post (things.js). No paint is over chroma 0.085, so none can be taken for a possibility (orange is
// hue 44 at chroma 0.177, amber 75 at 0.146): the key is a third of orange's chroma at 0.87 lightness.
export const PAL = {
  paper: '#f6ebe2',   // L 0.945 C 0.017 h 62   the page: sky, open ground, anything left unpainted
  cream: '#fdf4ea',   // L 0.972 C 0.017 h 72   the lightest paint: the sun, lit paper objects, glints, the lit window's bars
  peach: '#f8c9b6',   // L 0.872 C 0.060 h 43   the key: sunlit planes, the sky near the sun, the lit window (tokens.firstTelling.key is still #f6c8bc: for the director)
  rose:  '#e29f98',   // L 0.765 C 0.082 h 25   the accent, used small: the door, the tag's string, cloud bars, blossom
  clay:  '#a26c5e',   // L 0.585 C 0.072 h 36   the warm middle: hedge, roof tiles, brick, the far trees
  dove:  '#ccc0b7',   // L 0.815 C 0.019 h 60   light warm grey: pavement, kerb stone
  stone: '#9c8d84',   // L 0.655 C 0.023 h 55   middle warm grey: the road, walls in shade
  taupe: '#655249',   // L 0.455 C 0.029 h 48   dark warm grey: glass, trunks, the car's lit planes
  umber: '#34211c',   // L 0.270 C 0.031 h 35   the darkest (tokens.firstTelling.shadow): the car's shade, tyres, line, type on paper
};
// The shadow plate: one flat colour multiplied over whatever it falls on, never painted as a colour of its own.
export const SHADOW = { colour: '#886d6a', alpha: 0.64 };   // L 0.56 C 0.035 h 25: an umber-mauve; it was a cooler mauve (hue 10)
export const ROLES = {
  paper: 'ground', cream: 'light', peach: 'key', rose: 'accent', clay: 'warm middle', dove: 'light warm grey',
  stone: 'middle warm grey', taupe: 'dark warm grey', umber: 'dark and line',
};
// (The one exception to the nine, the ember of a stopped ending, and the cold lamp of the night drain are read
// from src/tokens.json in book.js: EMBER, LAMP_COLD. This file imports nothing, so a checker can copy it alone.)
