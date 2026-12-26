// set.js : where the camera stands for the door, and the lights of the home set. Kerb team C.
import { HOUSE } from './house.js';

// The door framing: 25 mm from the far side of the road, 1.25 m up and all but level (verticals stay vertical),
// square to the house as an architectural photographer would stand. The wet road has the foot of the frame, the
// car the left half, the house the right; the lit window sits just right of centre, clear of the car's nose.
export const DOOR_CAM = { eye: [1.9, 1.25, 11.0], target: [1.9, 1.65, -4.3], focal: 25, fstop: 2.8, focusAt: [0.5, 0.8, 0.9] };

// What the room's light is: the first telling's own warmth (tokens.json firstTelling.key, hue 35: a peach-rose that sits
// away from amber), a little fuller than the key because it is a lamp and not a sky. Not #ffc9a0: the tokens forbid it.
export const WINDOW_HEX = '#ffc1af';

// The lights the plates are baked under. Each is a whole rig of the kerb world (src/world/rigs.js): the seasons
// are four states of light, dissolved in the compositor exactly as the script asks.
export function homeRigs(world) {
  const R = world.rigs, unit = c => { const y = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; return c.map(x => x / y); };
  const mul = (c, k) => c.map(x => x * k), norm = a => { const l = Math.hypot(...a); return a.map(x => x / l); };
  const keyU = unit(R.LOW_SUN.sunCol), paleU = unit(R.LOW_SUN.skyGlow);          // the first telling's peach-rose, and its paler sky
  const coolU = unit([0.88, 0.97, 1.14]), greyU = unit([0.95, 0.99, 1.06]);
  const base = { ...R.DUSK, sunCol: [0, 0, 0], lampCol: [0, 0, 0], skyZen: [0, 0, 0], skyHor: [0, 0, 0], skyGlow: [0, 0, 0],
    carFlag: 1, near: 0.20, trees: 0, skyline: 1, aureole: 0, dapple: 0, bounce: [0, 0, 0], fog: 0.012, wet: 1 };
  const glowDir = norm([-0.50, 0, -0.87]);                                        // the last of the day is behind the house, toward the open sky on the left
  const sun = (az, el) => ({ sunDir: world.dirFrom(az, el), glowDir: norm([world.dirFrom(az, el)[0], 0, world.dirFrom(az, el)[2]]) });
  return {
    // the door: afterglow behind the house, a cool grey overhead (two colours: ruling 24)
    dusk:   { ...base, glowDir, skyZen: mul(coolU, 0.115), skyHor: mul(coolU, 0.095), skyGlow: mul(paleU, 0.50), fog: 0.016 },
    // the street lantern, out of frame to the left, alone
    lamp:   { ...base, glowDir, lampCol: R.DUSK.lampCol, haze: R.DUSK.haze, glow: R.DUSK.glow },
    // an even white dome: the lit pane is measured under it (mode 1 minus mode 0)
    flat:   { ...base, glowDir, skyZen: [1, 1, 1], skyHor: [1, 1, 1], fog: 0 },
    // the room's light coming out through the window: a broad soft source behind the wall, falling 20 degrees
    spill:  { ...base, ...sun(262, 20), glowDir, sunCol: [1, 1, 1], sunSize: 0.24, fog: 0 },
    // leaves: a low pale sun raking along the street from beyond the nose, eleven degrees up, through thin haze; the road half dry
    autumn: { ...base, ...sun(16, 11), sunCol: mul(unit([1.0, 0.86, 0.78]), 2.7), sunSize: 0.035, skyZen: mul(greyU, 0.15), skyHor: mul(greyU, 0.20), skyGlow: mul(paleU, 0.26),
              fog: 0.024, wet: 0.35, dapple: 0.45, dappleShift: 2.0, bounce: mul(keyU, 0.02) },
    // low snow light: a closed white sky, no sun
    winter: { ...base, glowDir, skyZen: mul(greyU, 0.42), skyHor: mul(greyU, 0.34), skyGlow: mul(coolU, 0.10), fog: 0.034, wet: 0.8 },
    // blossom: a high clear morning, the sun over the camera's right shoulder
    spring: { ...base, ...sun(72, 38), sunCol: mul(unit([1.0, 0.97, 0.93]), 2.6), sunSize: 0.03, skyZen: mul(coolU, 0.34), skyHor: mul(greyU, 0.36), skyGlow: mul(greyU, 0.25),
              fog: 0.006, wet: 0.3, bounce: [0.03, 0.03, 0.03] },
    // long evening: the first telling's own low sun (ruling 14: azimuth 140, nine degrees), through the trees across the road
    evening: { ...R.LOW_SUN, carFlag: 1, near: 0.20, dappleShift: 3.0, trees: 0 },
    // straight down: where this light lands, snow would lie
    top:    { ...base, glowDir, sunDir: norm([0.02, 1, 0.05]), sunCol: [1, 1, 1], sunSize: 0.30, fog: 0 },
  };
}

// The plates (bake.cjs draws them; home.js reads them). a: the render; minus: a second render taken away.
export const PLATES = {
  dusk:    { rig: 'dusk' },
  lamp:    { rig: 'lamp' },
  win:     { rig: 'flat', mode: 1, minus: { rig: 'flat', mode: 0 } },
  spill:   { rig: 'spill', mode: 2 },
  autumn:  { rig: 'autumn' },
  winter:  { rig: 'winter' },
  spring:  { rig: 'spring' },
  evening: { rig: 'evening' },
  top:     { rig: 'top' },
};
export { HOUSE };
