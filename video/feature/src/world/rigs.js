// rigs.js : the four named lighting setups of the kerb world, and the mix between two of them.
// A rig is light only: scene-linear values, no geometry. Colours that are tokens come from tokens.json through
// rigs(tokens, hexLin); the rest are luminances with a small declared tint (the sky's grey-blue is kept under the
// chroma of the ground token, so that no pixel reads as the blue of the sound car).
const unit = c => { const y = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; return c.map(x => x / y); };   // a colour at luminance 1
const mul = (c, k) => c.map(x => x * k);
const norm = a => { const l = Math.hypot(...a); return a.map(x => x / l); };

export function makeRigs(tokens, hexLin) {
  const lamp = unit(hexLin(tokens.objects.lamp.value));                // neutral white, about 5000 K (ruling 3)
  const key = unit(hexLin(tokens.firstTelling.key.value));             // peach-rose low sun
  const cool = unit([0.88, 0.97, 1.14]);                               // dusk: grey-blue, low chroma
  const cooler = unit([0.89, 0.97, 1.12]);
  const DUSK = {
    skyZen: mul(cooler, 0.005), skyHor: mul(cool, 0.007), skyGlow: mul(cool, 0.16), glowDir: norm([0.25, 0, 0.97]),                  // the last of the day is behind the camera: the frame looks into the dark east
    sunDir: norm([0.80, 0.12, 0.60]), sunCol: [0, 0, 0],
    lampCol: mul(lamp, 300), lampCone: [Math.cos(38 * Math.PI / 180), Math.cos(21 * Math.PI / 180)], lampSpill: 0.37,   // a beam down, and an old lantern's glare sideways
    fog: 0.024, haze: 0.0135, wet: 1, carLamp: 1, near: 0.32,
  };
  // S11: the sky closes; the lantern's skirt goes and its beam draws in a little, until only its pool on the kerb
  // is left. The car leaves all light (carLamp 0): a declared cheat, since a real lamp would still rim it.
  const NIGHT = { ...DUSK,
    skyZen: [0, 0, 0], skyHor: [0, 0, 0], skyGlow: [0, 0, 0],
    lampCone: [Math.cos(26 * Math.PI / 180), Math.cos(14 * Math.PI / 180)], lampSpill: 0, carLamp: 0,
  };
  // The first telling: low sun from behind the camera and to its right, nine degrees up, long shadows, no lamp.
  // The key is the token's hue pushed to a stronger chroma, because the dome's neutral fill dilutes it on the paint.
  const warm = unit(key.map(x => Math.pow(x, 1.9)));
  const sunDir = norm([0.92, 0.165, 0.37]);
  const LOW_SUN = {
    skyZen: mul(unit([0.98, 1.0, 1.03]), 0.12), skyHor: mul(unit([1.0, 1.0, 1.0]), 0.20), skyGlow: mul(warm, 0.9), glowDir: norm([sunDir[0], 0, sunDir[2]]),
    sunDir, sunCol: mul(warm, 3.2),
    lampCol: [0, 0, 0], lampCone: DUSK.lampCone, lampSpill: 0, fog: 0.016, haze: 0, wet: 0.85, carLamp: 1, near: 0,
  };
  // The regraded reuses and the keys of S10: the same sun without its colour and without its promise.
  const NEUTRAL = { ...LOW_SUN,
    skyZen: [0.10, 0.10, 0.10], skyHor: [0.17, 0.17, 0.17], skyGlow: [0.40, 0.40, 0.40], sunCol: [1.8, 1.8, 1.8],
  };
  return { DUSK, NIGHT, LOW_SUN, NEUTRAL };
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
