// river.js : the river world, S04 to S09. One scene for the whole of it: local time IS film time (every shot
// that uses it sets offset = start), so the lot, the gates and the water are one continuous take that the cut
// only looks at. The work is in src/river/ (state.js: where everything is; render.js: how it is drawn).
export const id = 'river';
export { duration, init, draw, type } from '../river/render.js';
