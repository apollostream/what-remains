// rigs.js : the four named lighting setups of the kerb world, and the mix between two of them.
// A rig is light only: scene-linear values, no geometry. Colours that are tokens come from tokens.json through
// rigs(tokens, hexLin); the rest are luminances with a small declared tint (the sky's grey-blue is kept under the
// chroma of the ground token, so that no pixel reads as the blue of the sound car).
const unit = c => { const y = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; return c.map(x => x / y); };   // a colour at luminance 1
const mul = (c, k) => c.map(x => x * k);
const norm = a => { const l = Math.hypot(...a); return a.map(x => x / l); };
// a direction from a compass: azimuth in degrees from the car's nose (+x) toward the road (+z), elevation above the horizon
export const dirFrom = (az, el) => { const a = az * Math.PI / 180, e = el * Math.PI / 180; return [Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)]; };

export function makeRigs(tokens, hexLin) {
  const lamp = unit(hexLin(tokens.objects.lamp.value));                // neutral white, about 5000 K (ruling 3)
  const key = unit(hexLin(tokens.firstTelling.key.value));             // peach-rose low sun
  const cool = unit([0.88, 0.97, 1.14]);                               // dusk: grey-blue, low chroma
  const cooler = unit([0.89, 0.97, 1.12]);
  const DUSK = {
    skyZen: mul(cooler, 0.005), skyHor: mul(cool, 0.007), skyGlow: mul(cool, 0.16), glowDir: norm([0.25, 0, 0.97]),                  // the last of the day is behind the camera: the frame looks into the dark east
    sunDir: norm([0.80, 0.12, 0.60]), sunCol: [0, 0, 0],
    lampCol: mul(lamp, 300), lampCone: [Math.cos(38 * Math.PI / 180), Math.cos(21 * Math.PI / 180)], lampSpill: 0.37,   // a beam down, and an old lantern's glare sideways
    lampHead: 0.02, lampGlare: 0.5, glow: 1.6,                   // the lantern's glass (radiance per unit of lampCol), its image in the wet road, its halo in the haze
    sunSize: 0, bounce: [0, 0, 0], skyline: 0, trees: 0, dapple: 0, dappleShift: 0, aureole: 0,
    fog: 0.024, haze: 0.0135, wet: 1, carLamp: 1, near: 0.32,
    carFlag: 0.12,                                               // the lantern's skirt is flagged off the paint, as a gaffer would: the car keeps the line of the glass, not a lit roof
    // opt-in fields; at these values nothing is drawn differently (world.js gives the same defaults to a rig without them)
    carGlare: 1, streak: 1, pool: 0, street: 0, worn: 0, sheen: 0, wisp: 0,
  };
  // S11: the sky closes; the lantern's skirt goes and its beam draws in a little, until only its pool on the kerb
  // is left. The car leaves all light (carLamp 0): a declared cheat, since a real lamp would still rim it.
  const NIGHT = { ...DUSK,
    skyZen: [0, 0, 0], skyHor: [0, 0, 0], skyGlow: [0, 0, 0],
    lampCone: [Math.cos(26 * Math.PI / 180), Math.cos(14 * Math.PI / 180)], lampSpill: 0, carLamp: 0,
  };
  // The first telling: low sun, nine degrees up, long shadows, no lamp (director's ruling 14).
  // The key is the token's hue pushed to a stronger chroma, because the dome's neutral fill dilutes it on the paint.
  const warm = unit(key.map(x => Math.pow(x, 1.4)));
  const pale2 = unit(key.map(x => Math.pow(x, 0.7)));
  const shade = unit([0.86, 0.97, 1.16]);                              // open shade and the sky away from the sun: a grey that leans cool, under the chroma of any hue
  const sunDir = dirFrom(140, 9);                                       // over the road and behind the car's tail: 65 degrees off the lens of a three-quarter front view, so the flank is raked and holds the sun as a line along its shoulder
  const LOW_SUN = {
    // Two colours (ruling 24): the key is warm; everything the sun does not reach is lit by a dome that is a grey
    // leaning cool, twice as strong as it was, and only the sky next to the sun keeps a paler warmth.
    skyZen: mul(shade, 0.22), skyHor: mul(cool, 0.20), skyGlow: mul(pale2, 0.32), glowDir: norm([sunDir[0], 0, sunDir[2]]),
    sunDir, sunCol: mul(warm, 3.8),
    lampCol: [0, 0, 0], lampCone: DUSK.lampCone, lampSpill: 0, lampHead: 0.02, lampGlare: 0, glow: 0, sunSize: 0.02, bounce: mul(warm, 0.035), skyline: 1, trees: 1, dapple: 0.9, dappleShift: 0, aureole: 2.5,
    fog: 0.005, haze: 0, wet: 0.25, carLamp: 1, near: 0.11, carFlag: 1,
  };
  // The regraded reuses and the keys of S10: the same sun without its colour and without its promise.
  const NEUTRAL = { ...LOW_SUN,
    skyZen: [0.10, 0.10, 0.10], skyHor: [0.12, 0.12, 0.12], skyGlow: [0.40, 0.40, 0.40], sunCol: [2.4, 2.4, 2.4], bounce: [0.03, 0.03, 0.03], dapple: 0,
  };
  // The bonnet set (bonnet.js). A gaffer's cheat, declared: for the table-top shots the sun is brought round to the
  // side of the car and up four degrees, so that it rakes the bonnet (which otherwise lies edge-on to it) and
  // things laid there throw long shadows toward the kerb. Nothing else changes.
  const table = { sunDir: dirFrom(100, 13), glowDir: norm([dirFrom(100, 13)[0], 0, dirFrom(100, 13)[2]]) };
  const LOW_SUN_TABLE = { ...LOW_SUN, ...table }, NEUTRAL_TABLE = { ...NEUTRAL, ...table };
  // The wide shots of the first telling (kA_open, kA_shadows; rulings 14 and 24 after dailies). LOW_SUN's sun, with:
  // a key that is a pale peach, not a rose (the token's lightness, hue 50, chroma kept under what the meter reads as a hue);
  // a dome half as strong and cooler, so that a shadow on level ground is a third of the light beside it and not a half;
  // a sky that is warm low on the sun's side and cool and darker overhead; the road still wet from Shot K;
  // the far side of the street standing (street), the pavement worn (worn), the car polished (sheen).
  const peach = unit([1.0, 0.585, 0.45]);                             // OKLCH hue 41 at the token's lightness: between the token's rose (35) and the gold the dailies asked for
  const GOLDEN = { ...LOW_SUN,
    sunCol: mul(peach, 5.2), bounce: mul(peach, 0.03),
    skyZen: mul(unit([0.50, 0.80, 1.0]), 0.075), skyHor: mul(unit([0.55, 0.82, 1.0]), 0.11), skyGlow: mul(unit([1.0, 0.59, 0.42]), 0.10), aureole: 0.6,
    wet: 1, fog: 0.008, near: 0.085, street: 1, worn: 1, sheen: 1,
  };
  return { DUSK, NIGHT, LOW_SUN, NEUTRAL, LOW_SUN_TABLE, NEUTRAL_TABLE, GOLDEN };
}

// mixRig(a, b, u): every light of a goes to b in linear light; directions are turned, not cross-faded.
export function mixRig(a, b, u) {
  const o = {};
  for (const k in a) {
    const x = a[k], y = b[k];
    o[k] = Array.isArray(x) ? x.map((v, i) => v + (y[i] - v) * u) : x + (y - x) * u;
  }
  o.glowDir = norm(o.glowDir); o.sunDir = norm(o.sunDir);
  return o;
}
