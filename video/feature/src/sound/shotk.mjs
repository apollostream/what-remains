// shotk.mjs : Shot K's lens, read from src/world/world.js as text (that module only loads in the render page).
import { readFileSync } from 'node:fs';
const text = readFileSync(new URL('../world/world.js', import.meta.url), 'utf8');
const m = text.match(/export const SHOT_K = \{ eye: \[([^\]]+)\], target: \[([^\]]+)\]/);
if (!m) throw new Error('shotk.mjs: cannot read SHOT_K from src/world/world.js');
export const SHOT_K_EYE = m[1].split(',').map(Number), SHOT_K_TARGET = m[2].split(',').map(Number);
