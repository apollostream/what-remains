// glsl.js : GLSL that scenes may paste into their shaders with ${NOISE}. Integer hashes only, so the same
// bits come out on every run. (No sin-based hashes: their low bits are not portable.)

export const NOISE = `
uint hashu(uint x){ x ^= x >> 16; x *= 0x7feb352dU; x ^= x >> 15; x *= 0x846ca68bU; x ^= x >> 16; return x; }
float hash11(float n){ return float(hashu(uint(int(n))) >> 8) / 16777216.0; }                        // integer n -> [0,1)
float hash21(vec2 p){ return float(hashu(uint(int(p.x)) + hashu(uint(int(p.y)))) >> 8) / 16777216.0; } // integer lattice -> [0,1)
float hash31(vec3 p){ return float(hashu(uint(int(p.x)) + hashu(uint(int(p.y)) + hashu(uint(int(p.z))))) >> 8) / 16777216.0; }
float vnoise(vec2 p){                                   // value noise, one feature per unit, [0,1)
  vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash21(i), hash21(i + vec2(1, 0)), u.x), mix(hash21(i + vec2(0, 1)), hash21(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p){                                      // 5 octaves, [0,1)
  float s = 0.0, a = 0.5;
  for (int k = 0; k < 5; k++) { s += a * vnoise(p); p = p * 2.02 + vec2(37.0, 17.0); a *= 0.5; }
  return s / 0.96875;
}
`;

// A texture made from a canvas or an image holds sRGB code values. To use it as light, linearise it.
export const SRGB = `
vec3 toLinear(vec3 c){ return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c)); }
vec3 toCode(vec3 c){ return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
`;
