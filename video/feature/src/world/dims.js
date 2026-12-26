// dims.js : every length of the kerb world, in metres. One car, one kerb, one lamp (out/crew/production-design.md 4.2).
// The car is drawn in wheel diameters, the car designer's unit: length 6.6, wheelbase 4.1, height 2.3, front
// overhang 1.3, rear overhang 1.2. World axes: the car stands at the origin with its nose toward +x, y is up, the
// kerb runs along x on the car's -z side, the road and the camera are on +z.
export const WHEEL = 0.62;                                  // one wheel diameter (tyre included)
export const CAR = {
  L: 6.6 * WHEEL, H: 2.3 * WHEEL, wheelbase: 4.1 * WHEEL, front: 1.3 * WHEEL, rear: 1.2 * WHEEL,
  halfW: 0.885,                                             // 2.85 wheels wide
  track: 0.735,                                             // wheel centre plane, from the centre line: the tyre wall sits inside the arch
  tyreHalfW: 0.1025, rimR: 0.212,
};
CAR.xFront = CAR.L / 2 - CAR.front;                         // axle positions along x
CAR.xRear = CAR.xFront - CAR.wheelbase;

// A closed control polygon is cut three times at its corners (Chaikin): the curve touches the middle of every
// side, so a long side is a flat panel and two points close together are a crisp edge.
const chaikin = (pts, n) => {
  for (let k = 0; k < n; k++) {
    const o = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      o.push([0.75 * a[0] + 0.25 * b[0], 0.75 * a[1] + 0.25 * b[1]], [0.25 * a[0] + 0.75 * b[0], 0.25 * a[1] + 0.75 * b[1]]);
    }
    pts = o;
  }
  return pts;
};

// Side elevation: [distance back from the nose, height]. A five-door hatchback of about 2012: short bonnet, the
// screen well forward at 31 degrees, the roof highest over the front seats, a tailgate raked 38 degrees from the
// vertical under a small lip, a nearly upright tail. The curve is then fitted to the proportions exactly.
const PROFILE_CTRL = [
  [0.22, 0.185], [0.035, 0.20], [-0.012, 0.40], [0.0, 0.60], [0.04, 0.725],        // chin, bumper, leading edge
  [0.30, 0.805], [0.95, 0.918], [1.07, 0.94],                                         // bonnet, cowl
  [1.72, 1.345], [2.02, 1.425], [2.56, 1.44], [3.22, 1.392],                          // screen, header, roof
  [3.50, 1.352], [3.535, 1.325],                                                      // the lip over the tailgate
  [3.80, 0.985], [3.985, 0.905], [4.085, 0.70], [4.10, 0.45], [4.05, 0.235], [3.86, 0.185],   // glass, tail, bumper, chin
];
export const PROFILE = (() => {
  const c = chaikin(PROFILE_CTRL, 4);          // four cuts: sixteen facets to a corner, short enough that the lacquer's reflections do not step
  const u0 = Math.min(...c.map(p => p[0])), u1 = Math.max(...c.map(p => p[0])), y1 = Math.max(...c.map(p => p[1]));
  return c.map(([u, y]) => [(u - u0) / (u1 - u0) * CAR.L, y / y1 * CAR.H]);
})();

// The daylight opening (side glass), same coordinates: two door windows and a thick rear pillar, no third light.
// The belt line rises to the tail.
export const DLO = chaikin([
  [1.21, 0.952], [1.52, 1.135], [1.84, 1.318], [2.46, 1.368], [3.02, 1.338], [3.33, 1.235], [3.41, 1.022], [2.4, 0.985],
], 2);
export const PILLAR_B = 2.36;                                // centre of the B pillar, distance back from the nose
// The baked side elevation covers this rectangle of [distance back from the nose, height].
export const PROF_BOX = { u0: -0.3, u1: 4.4, y0: -0.1, y1: 1.7, w: 2048, h: 784 };

export const STREET = {
  kerbZ: -1.15,                                              // the kerb face; the pavement is beyond it (z smaller)
  kerbH: 0.125, kerbW: 0.15,
  hedgeZ: -4.5, hedgeH: 1.22, hedgeD: 1.2,
  slab: 0.6,
};
export const LAMP = {
  x: -6.5, postZ: -1.6, postR: 0.07,                         // 4.45 m behind the car's tail: its pool reaches the car
  headZ: -0.75, headY: 4.2,                                  // the luminaire, on an arm over the gutter: a side-street column
  planY: 5.0,                                                // the height the plan of the lot (S04) is drawn with: its pool is the bar chart's unit and does not change
};

// One kerb cell of the lot (S04), seen from straight above: 96 by 160.8 pixels at lot scale (ruling 1). The lamp's
// pool is in the upper half with a clear margin above it, the car below with its tail in the pool's skirt.
// Screen up is -x, right is -z.
export const CELL = { w: 8.4, h: 8.4 * 160.8 / 96, cx: -3.2, cz: -0.45, pxW: 96, pxH: 160.8 };
