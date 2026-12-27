// registration.mjs : where the things a drawing must register to stand in Shot K's frame (README section 10). node src/world/registration.mjs
import { camera } from '../engine/math.js';
import { SHOT_K } from './world.js';
import { STREET, LAMP, CAR } from './dims.js';
const cam = camera({ eye: SHOT_K.eye, target: SHOT_K.target, focal: SHOT_K.focal });
const P = { 'lamp post, foot': [LAMP.x, 0.125, LAMP.postZ], 'lamp post, top': [LAMP.x, LAMP.headY + 0.2, LAMP.postZ], 'lantern (glass)': [LAMP.x, LAMP.headY, LAMP.headZ],
  'kerb edge (top, road side), at x -12': [-12, STREET.kerbH, STREET.kerbZ], 'kerb edge, at x 0': [0, STREET.kerbH, STREET.kerbZ], 'kerb edge, at x +6': [6, STREET.kerbH, STREET.kerbZ],
  'front wheel on the road (road side)': [CAR.xFront, 0, CAR.track], 'rear wheel on the road (road side)': [CAR.xRear, 0, CAR.track],
  'nose, leading edge': [CAR.L / 2, 0.60, 0], 'tail, upper': [-CAR.L / 2, 0.90, 0], 'roof, highest (centre line)': [CAR.L / 2 - 2.56 / 4.1 * CAR.L, CAR.H, 0] };
for (const k in P) { const p = cam.project(P[k]); console.log('| ' + k + ' | ' + P[k].map(x => +x.toFixed(3)).join(', ') + ' | ' + p[0].toFixed(1) + ', ' + p[1].toFixed(1) + ' | ' + p[2].toFixed(2) + ' |'); }
