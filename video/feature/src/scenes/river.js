// river.js : the river world, S04 to S09. One scene for the whole of it: local time IS film time (every shot
// that uses it sets offset = start), so the lot, the gates and the water are one continuous take that the cut
// only looks at. The work is in src/river/ (state.js: where everything is; render.js: how it is drawn).
export const id = 'river';
export { duration, init, draw, type, liftFrame } from '../river/render.js';
// liftFrame(t): the frame this scene draws during the lift from Shot K (events.json 'lift'), as arguments for the kerb
// world's plan camera, so the kerb lead's rising camera can arrive on it (ruling 30). See src/river/state.js.
