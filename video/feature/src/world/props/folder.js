// folder.js : the service folder and the card. A prop for the macro stage (stage.js), lying on the bonnet (table.js).
// A grey-board folder (never manila: ruling 3) with a cloth spine, about forty leaves of cream paper, three of
// which can turn, and a white card with one word on it. Paper has thickness, a cut edge, fibre, and lets the sun
// through; a leaf in the air is a bent sheet (a circular arc from the spine), not a hinged plank.
//   folderGLSL                         map/material pieces: vec2 folderMap(vec3 p); void folderMaterial(p, n, id, m)
//   makePrint(ctx)                     the printed matter, drawn once on a canvas: four pages and the card. -> texture
//   folderPose(t)                      S02.4's action in closed form: the fall, the cover in the breeze, the leaves
//   restPose()                         the folder as that shot leaves it (for the card's shot)
//   uniformsFor(frame, pose, card)     the uniform values
// Local axes of the folder (uFO, uFX, uFY, uFZ): a = along the page from the spine (screen right), v = up off the
// paint, z = toward the reader; the page's head is at -z.
// Nothing printed here is a figure. Where a date or a sum would stand there are lower-case letters set as figures
// are set; the words are words. The card says MECHANIC (the type kit's README: T01 is a prop inside the picture).

export const W = 0.225, LZ = 0.305, HS = 0.0058, PW_ = 0.210, PL = 0.297;

export const folderGLSL = `
uniform vec3 uFO, uFX, uFY, uFZ; uniform float uCov, uCovK; uniform vec3 uPg, uPk; uniform vec4 uCard; uniform vec3 uCardT;
uniform sampler2D uPrint; uniform vec3 uBoard, uCream;
vec3 folderLocal(vec3 p){ vec3 d = p - uFO; return vec3(dot(d, uFX) + ${(W / 2).toFixed(4)}, dot(d, uFY), dot(d, uFZ)); }
// A bent sheet in section: from h, setting off at angle th, curvature k (1/m, + bends counter-clockwise), length L.
// s: how far along the sheet the nearest point is. side: + on the face that is up when the sheet lies unturned.
float sdArc(vec2 p, vec2 h, float th, float k, float L, out float s, out float side){
  vec2 q = p - h; float c = cos(th), sn = sin(th); q = vec2(c * q.x + sn * q.y, -sn * q.x + c * q.y);
  if (abs(k) < 0.08) { s = clamp(q.x, 0.0, L); side = q.y; return length(q - vec2(s, 0.0)); }
  float sg = sign(k), R = 1.0 / abs(k); q.y *= sg;
  vec2 d = q - vec2(0.0, R);
  float ph = atan(d.x, -d.y), top = L / R;
  if (ph < 0.5 * top - 3.14159265) ph += 6.2831853;
  ph = clamp(ph, 0.0, top); s = ph * R; side = (R - length(d)) * sg;
  return length(d - R * vec2(sin(ph), -cos(ph)));
}
vec3 cardLocal(vec3 q){
  vec3 c = q - vec3(uCard.x, ${HS.toFixed(4)} + 0.00075 + uCard.w, uCard.y);
  float cs = cos(uCard.z), sn = sin(uCard.z); c = vec3(cs * c.x + sn * c.z, c.y, -sn * c.x + cs * c.z);
  c.xy = rot(uCardT.x) * c.xy; c.zy = rot(uCardT.y) * c.zy;
  return c;
}
vec2 folderMap(vec3 p){
  vec3 q = folderLocal(p);
  float s, side;
  // the back board and the cloth spine
  float d = sdBox(q - vec3(${(W / 2).toFixed(4)} - 0.001, 0.00075, 0.0), vec3(${(W / 2).toFixed(4)} + 0.001, 0.00075, ${(LZ / 2).toFixed(4)})) - 0.0003;
  d = min(d, sdBox(q - vec3(-0.0012, ${(HS / 2).toFixed(4)} + 0.0004, 0.0), vec3(0.0010, ${(HS / 2).toFixed(4)}, ${(LZ / 2).toFixed(4)})) - 0.0006);
  vec2 r = vec2(d, 10.0);
  // the leaves that stay
  d = sdBox(q - vec3(0.004 + ${(PW_ / 2).toFixed(4)}, 0.0015 + ${((HS - 0.0020) / 2).toFixed(5)}, 0.0), vec3(${(PW_ / 2).toFixed(4)}, ${((HS - 0.0020) / 2).toFixed(5)}, ${(PL / 2).toFixed(4)})) - 0.00015;      // its top is half a millimetre under the three loose leaves
  if (d < r.x) r = vec2(d, 11.0);
  // the cover: board, hinged on the spine
  d = max(sdArc(q.xy, vec2(-0.0012, ${HS.toFixed(4)} + 0.0011), uCov, uCovK, ${(W + 0.003).toFixed(4)}, s, side) - 0.00045, abs(q.z) - ${(LZ / 2).toFixed(4)}) - 0.00015;
  if (d < r.x) r = vec2(d, 12.0);
  // three leaves that can turn
  for (int i = 0; i < 3; i++) {
    d = max(sdArc(q.xy, vec2(0.004, ${HS.toFixed(4)} + 0.00020 - 0.00011 * float(i)), uPg[i], uPk[i], ${PW_.toFixed(4)}, s, side) - 0.00007, abs(q.z) - ${(PL / 2).toFixed(4)}) - 0.00006;
    if (d < r.x) r = vec2(d, 13.0 + float(i));
  }
  // the card
  if (uCard.w < 0.5) {
    d = sdBox(cardLocal(q), vec3(0.045, 0.00016, 0.0275)) - 0.00010;
    if (d < r.x) r = vec2(d, 16.0);
  }
  return r;
}
float grainPaper(vec2 u){ return 0.55 * fbm(u * 260.0) + 0.45 * vnoise(u * vec2(2600.0, 420.0)); }
vec4 printAt(float page, vec2 uv){                           // the atlas: four pages side by side, then the card
  uv = clamp(uv, 0.002, 0.998);
  return texture(uPrint, vec2((page * 900.0 + uv.x * 900.0) / 4096.0, 1.0 - uv.y * 1273.0 / 1400.0));
}
void sheet(float page, vec2 uv, bool front, inout Mat m){     // a printed leaf: the face, or its back with the print showing through
  vec4 k = printAt(page, front ? uv : vec2(uv.x, uv.y));
  float g = grainPaper(uv * vec2(${PW_.toFixed(3)}, ${PL.toFixed(3)}));
  vec3 paper = uCream * (0.93 + 0.10 * g);
  paper = mix(paper, vec3(0.80, 0.80, 0.79) * (0.95 + 0.08 * g), k.b * (front ? 1.0 : 0.15));           // the receipt is a whiter paper, pasted in
  float inkK = k.r * (0.80 + 0.35 * g), inkS = k.g * (0.55 + 0.6 * fbm(uv * 90.0));                     // ink takes the grain; a rubber stamp never inks evenly
  if (front) { paper = mix(paper, vec3(dot(paper, vec3(0.2126, 0.7152, 0.0722))), clamp(inkK * 3.0, 0.0, 1.0));      // thin ink greys the paper before it darkens it: small type must not read as brown
    paper = mix(paper, vec3(0.035, 0.035, 0.04), clamp(inkK, 0.0, 1.0)); paper = mix(paper, uBoard * vec3(0.36, 0.30, 0.34), clamp(inkS, 0.0, 1.0) * 0.8); }
  else paper *= 1.0 - 0.10 * k.r - 0.06 * k.g;
  m.alb = paper; m.rough = 0.66; m.F0 = 0.035;
  m.thin = 0.42 * (1.0 - 0.5 * k.r) * (1.15 - 0.3 * g); gThin = mix(vec3(1.0), vec3(1.0, 0.85, 0.80), uWarm);
}
void folderMaterial(vec3 p, vec3 n, float id, inout Mat m){
  vec3 q = folderLocal(p);
  vec3 nl = vec3(dot(n, uFX), dot(n, uFY), dot(n, uFZ));
  float s, side;
  if (id < 10.5) {                                            // board; the spine is bookcloth
    float g = grainPaper(q.xz * 1.7);
    m.alb = uBoard * (0.86 + 0.20 * g); m.rough = 0.8; m.F0 = 0.03;
    if (q.x < 0.0008) { float weave = 0.5 + 0.25 * sin(q.z * 9000.0) + 0.25 * sin(q.y * 9000.0 + q.x * 9000.0); m.alb = vec3(0.045, 0.047, 0.052) * (0.7 + 0.6 * weave); m.fuzz = 0.4; }
  } else if (id < 11.5) {
    if (nl.y > 0.7) sheet(3.0, vec2((q.x - 0.004) / ${PW_.toFixed(4)}, (q.z + ${(PL / 2).toFixed(4)}) / ${PL.toFixed(4)}), true, m);
    else { float leaf = 0.5 + 0.5 * sin(q.y * 52000.0 + 3.0 * vnoise(q.xz * vec2(60.0, 900.0))); m.alb = uCream * (0.62 + 0.36 * leaf) * (0.9 + 0.1 * vnoise(q.xz * 300.0)); m.rough = 0.8; }   // the cut edges of forty leaves
    m.thin = 0.0;
  } else if (id < 12.5) {
    sdArc(q.xy, vec2(-0.0012, ${HS.toFixed(4)} + 0.0011), uCov, uCovK, ${(W + 0.003).toFixed(4)}, s, side);
    float g = grainPaper(vec2(s, q.z) * 1.7);
    m.alb = uBoard * (0.86 + 0.20 * g); m.rough = 0.8; m.F0 = 0.03;
    if (side > 0.0) {                                         // outside: a paper label, ruled, with a line of writing
      vec2 l = vec2(s - 0.118, q.z + 0.060);
      float lab = smoothstep(0.0004, -0.0004, sdBox2(l, vec2(0.062, 0.030)) - 0.002);
      float rules = smoothstep(0.00035, 0.00012, abs(fract(l.y / 0.011 + 0.5) - 0.5) * 0.011) * step(abs(l.x), 0.054) * step(abs(l.y), 0.024);
      float words = step(0.45, vnoise(vec2(l.x * 420.0, 3.0))) * smoothstep(0.0012, 0.0006, abs(l.y + 0.0128)) * step(abs(l.x + 0.012), 0.036);
      m.alb = mix(m.alb, vec3(0.74, 0.735, 0.72) * (0.95 + 0.08 * g), lab);
      m.alb = mix(m.alb, vec3(0.10, 0.10, 0.12), lab * clamp(0.45 * rules + 0.85 * words, 0.0, 1.0));
    } else {                                                  // inside: a lining paper pasted to the board, turned in 6 mm short of the edges; nothing on it
      float lin = smoothstep(0.0003, -0.0003, sdBox2(vec2(s - 0.114, q.z), vec2(0.106, 0.1445)));
      m.alb = mix(m.alb * 1.04, uCream * (0.90 + 0.08 * g), lin);
    }
    if (abs(nl.y) < 0.4 && abs(side) < 0.0004) m.alb = uBoard * 0.7;
  } else if (id < 15.5) {
    int i = int(id - 12.5);
    sdArc(q.xy, vec2(0.004, ${HS.toFixed(4)} + 0.00020 - 0.00011 * float(i)), uPg[i], uPk[i], ${PW_.toFixed(4)}, s, side);
    sheet(float(i), vec2(s / ${PW_.toFixed(4)}, (q.z + ${(PL / 2).toFixed(4)}) / ${PL.toFixed(4)}), side > 0.0, m);
  } else {                                                    // the card: white board, one word
    vec3 c = cardLocal(q);
    vec2 uv = vec2(c.x / 0.090 + 0.5, c.z / 0.055 + 0.5);
    float k = texture(uPrint, vec2((3620.0 + clamp(uv.x, 0.0, 1.0) * 460.0) / 4096.0, 1.0 - clamp(uv.y, 0.0, 1.0) * 281.0 / 1400.0)).r;
    float g = grainPaper(c.xz * 2.0);
    m.alb = mix(vec3(0.83, 0.83, 0.815) * (0.96 + 0.06 * g), vec3(0.03, 0.03, 0.035), k * step(0.0, c.y) * (0.9 + 0.2 * g));
    m.rough = 0.5; m.F0 = 0.04; m.thin = 0.06;
  }
}`;

// ---- the printed matter. R: black ink. G: stamp ink. B: the receipt's own paper.
// Words are words. Where a date, a reading or a sum would stand there is a hand (a line of pen strokes that are
// not letters) or a bar of ink the width of a sum: no glyph here is a figure or could be taken for one.
export function makePrint(ctx) {
  const L = ctx.layer(4096, 1400), g = L.g, rnd = ctx.math.mulberry32(1887);
  g.globalCompositeOperation = 'source-over'; g.fillStyle = '#000'; g.fillRect(0, 0, 4096, 1400);
  g.globalCompositeOperation = 'lighter';
  const K = '#f00', S = '#0f0', P = '#00f';
  const WORK = ['OIL AND FILTER', 'BRAKE FLUID', 'TIMING BELT', 'AIR FILTER', 'SPARK PLUGS', 'COOLANT', 'CABIN FILTER', 'FRONT BRAKE PADS', 'TYRES ROTATED', 'ANNUAL INSPECTION', 'WIPER BLADES', 'BATTERY CHECKED', 'INTERIM SERVICE', 'MAJOR SERVICE', 'REAR BRAKE SHOES', 'DRIVE BELT'];
  let wi = 0; const work = () => WORK[(wi++ * 5 + 3) % WORK.length];
  const mono = (px, w = 500) => { g.font = `${w} ${px}px "Spline Sans Mono"`; };
  const sans = (px, w = 500) => { g.font = `${w} ${px}px "Hanken Grotesk"`; };
  const text = (s, x, y, col = K) => { g.fillStyle = col; g.fillText(s, x, y); };
  const line = (x0, y0, x1, y1, w = 1.2, col = K, a = 1) => { g.globalAlpha = a; g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.globalAlpha = 1; };
  // a hand: joined pen strokes in groups the length of words, slanted, with humps, loops, ascenders and tails as
  // writing has, drawn from seeded chance: it is the look of writing; no stroke is a letter or a figure
  const hand = (x, y, w, h, col = K, groups = 2, a = 0.78) => {
    g.save(); g.strokeStyle = col; g.lineWidth = 1.3; g.lineJoin = 'round'; g.lineCap = 'round'; g.globalAlpha = a;
    g.transform(1, 0, -0.28, 1, 0.28 * y, 0);                 // the slant of a right hand
    const xh = h * 0.55, gw = w / (groups + 0.4 * (groups - 1));
    for (let k = 0; k < groups; k++) {
      const len = gw * (0.6 + 0.5 * rnd()), n = Math.max(2, Math.round(len / (xh * 0.95)));
      let px = x + k * gw * 1.4 + gw * 0.1 * rnd(), by = y + h * 0.08 * (rnd() - 0.5);
      g.beginPath(); g.moveTo(px, by - xh * 0.2 * rnd());
      for (let i = 0; i < n; i++) {
        const lw = len / n * (0.7 + 0.6 * rnd()), r = rnd();
        if (r < 0.30) { g.bezierCurveTo(px + 0.1 * lw, by - xh, px + 0.6 * lw, by - xh * (0.9 + 0.3 * rnd()), px + 0.65 * lw, by - 0.1 * xh); g.lineTo(px + lw, by); }
        else if (r < 0.55) { g.bezierCurveTo(px + 0.95 * lw, by - 1.1 * xh, px - 0.15 * lw, by - xh, px + 0.35 * lw, by - 0.05 * xh); g.quadraticCurveTo(px + 0.7 * lw, by + 0.1 * xh, px + lw, by - 0.15 * xh); }
        else if (r < 0.74) { g.bezierCurveTo(px + 0.55 * lw, by - 2.0 * xh, px + 0.1 * lw, by - 2.1 * xh, px + 0.3 * lw, by); g.lineTo(px + lw, by - 0.1 * xh); }
        else if (r < 0.87) { g.lineTo(px + 0.4 * lw, by - 0.6 * xh); g.bezierCurveTo(px + 0.5 * lw, by + 1.3 * xh, px - 0.2 * lw, by + 1.2 * xh, px + 0.25 * lw, by + 0.2 * xh); g.moveTo(px + 0.75 * lw, by - 0.4 * xh); g.lineTo(px + lw, by); }
        else { g.lineTo(px + 0.3 * lw, by - 0.7 * xh); g.lineTo(px + 0.42 * lw, by); g.lineTo(px + lw, by - 0.05 * xh); }
        px += lw;
      }
      g.stroke();
    }
    g.restore(); g.globalAlpha = 1;
  };
  // a bar of ink where a sum stood: what a figure column looks like to a lens that cannot read it
  const bar = (xr, y, w, h, col = K, a = 0.62) => { g.globalAlpha = a; g.fillStyle = col; g.beginPath(); g.roundRect(xr - w, y - h, w, h, h / 2); g.fill(); g.globalAlpha = 1; };
  const stamp = (x, y, w, h, rotv, top = 'STATION ROAD', mid = 'GARAGE') => {       // a garage's rubber stamp: a box, a name, a hand under it
    g.save(); g.translate(x, y); g.rotate(rotv); g.strokeStyle = S; g.fillStyle = S; g.lineWidth = 3.2; g.globalAlpha = 0.55 + 0.4 * rnd();
    g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 10); g.stroke();
    sans(h * 0.21, 700); g.textAlign = 'center'; g.fillText(top, 0, -h * 0.14); g.fillText(mid, 0, h * 0.10);
    g.textAlign = 'left'; hand(-w * 0.30, h * 0.36, w * 0.6, h * 0.10, S, 3, 0.6);
    g.restore(); g.globalAlpha = 1;
  };
  g.filter = 'blur(0.7px)';                                   // ink spreads in paper
  // page 0: the service record. A column of dates down the left (written), what was done (printed), who signed.
  { const x0 = 0;
    sans(34, 700); text('SERVICE RECORD', x0 + 70, 120);
    line(x0 + 70, 142, x0 + 830, 142, 3);
    mono(15, 500); text('DATE', x0 + 74, 186); text('READING', x0 + 236, 186); text('WORK CARRIED OUT', x0 + 400, 186); text('SIGNED', x0 + 726, 186);
    line(x0 + 70, 200, x0 + 830, 200, 1.5);
    for (let i = 0; i < 19; i++) {
      const y = 246 + i * 52;
      hand(x0 + 78, y, 112 + 16 * rnd(), 15, K, 3); hand(x0 + 240, y, 92 + 20 * rnd(), 15, K, 2);
      sans(19, 500); text(work() + (rnd() < 0.45 ? ', ' + work() : ''), x0 + 400, y);
      if (i < 15) hand(x0 + 728, y - 2, 60 + 30 * rnd(), 13, K, 1, 0.8);
      line(x0 + 70, y + 16, x0 + 830, y + 16, 0.8, K, 0.5);
    }
    for (const x of [222, 386, 712]) line(x0 + x, 160, x0 + x, 246 + 18 * 52 + 16, 0.8, K, 0.5);
  }
  // page 1: the stamps. Six boxes, a stamp in each but the last, a date written under it.
  { const x0 = 900;
    sans(26, 700); text('SCHEDULED SERVICES', x0 + 70, 110);
    for (let j = 0; j < 3; j++) for (let i = 0; i < 2; i++) {
      const bx = x0 + 70 + i * 390, by = 150 + j * 360;
      g.globalAlpha = 0.6; g.strokeStyle = K; g.lineWidth = 1.2; g.strokeRect(bx, by, 365, 330); g.globalAlpha = 1;
      mono(14, 500); text(['FIRST', 'SECOND', 'THIRD', 'FOURTH', 'FIFTH', 'SIXTH'][j * 2 + i] + ' SERVICE', bx + 12, by + 26);
      if (j * 2 + i < 5) { stamp(bx + 182 + 30 * (rnd() - 0.5), by + 150 + 24 * (rnd() - 0.5), 250, 120, 0.22 * (rnd() - 0.5)); hand(bx + 60, by + 286, 150, 16, K, 3); }
    }
  }
  // page 2: a receipt pasted to the leaf: narrow, whiter, a column of work and a column of sums, a heavy line at its foot
  { const x0 = 1800, rx = x0 + 105, ry = 110, rw = 310, rh = 690;
    g.filter = 'none'; g.fillStyle = P; g.fillRect(rx, ry, rw, rh); g.filter = 'blur(0.7px)';
    sans(25, 700); g.textAlign = 'center'; text('STATION ROAD GARAGE', rx + rw / 2, ry + 70); g.textAlign = 'left';
    mono(13, 500); g.textAlign = 'center'; text('SERVICING AND REPAIRS', rx + rw / 2, ry + 100); g.textAlign = 'left';
    line(rx + 24, ry + 124, rx + rw - 24, ry + 124, 1.5);
    for (let i = 0; i < 10; i++) {
      const y = ry + 165 + i * 38;
      sans(17, 500); text(work(), rx + 26, y);
      g.filter = 'blur(1.6px)'; bar(rx + rw - 26, y, 34 + 22 * rnd(), 9); g.filter = 'blur(0.7px)';
    }
    line(rx + 24, ry + 540, rx + rw - 24, ry + 540, 1.5);
    sans(22, 700); text('TOTAL', rx + 26, ry + 582); g.filter = 'blur(1.8px)'; bar(rx + rw - 26, ry + 584, 78, 13, K, 0.8); g.filter = 'blur(0.7px)';
    stamp(rx + rw / 2 + 20, ry + 636, 200, 64, -0.12, 'PAID', 'WITH THANKS');
    for (let i = 0; i < 4; i++) hand(x0 + 108, 905 + i * 40, 250 + 180 * rnd(), 17, K, 3 + Math.floor(rnd() * 3), 0.7);   // a note in pen on the leaf under it
    hand(x0 + 600, 1180, 170, 22, K, 2, 0.8);
  }
  // page 3: the leaf under that: an invoice, its head and a table
  { const x0 = 2700;
    sans(30, 700); text('INVOICE', x0 + 70, 120); hand(x0 + 660, 118, 150, 16, K, 2);
    sans(17, 500); text('STATION ROAD GARAGE', x0 + 70, 176); text('SERVICING AND REPAIRS', x0 + 70, 206); hand(x0 + 70, 242, 260, 15, K, 4, 0.7); hand(x0 + 70, 274, 190, 15, K, 3, 0.7);
    line(x0 + 70, 320, x0 + 830, 320, 2.2);
    for (let i = 0; i < 16; i++) {
      const y = 366 + i * 48;
      sans(18, 500); text(work(), x0 + 74, y); g.filter = 'blur(1.6px)'; bar(x0 + 600, y, 16, 9); bar(x0 + 826, y, 40 + 24 * rnd(), 9); g.filter = 'blur(0.7px)';
      line(x0 + 70, y + 15, x0 + 830, y + 15, 0.8, K, 0.45);
    }
  }
  // the card: one word, mono, on white
  g.filter = 'blur(0.35px)';
  g.font = '600 58px "Spline Sans Mono"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = K;
  if ('letterSpacing' in g) g.letterSpacing = '7px';
  g.fillText('MECHANIC', 3620 + 230 + 3, 141);
  if ('letterSpacing' in g) g.letterSpacing = '0px';
  g.filter = 'none'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.globalCompositeOperation = 'source-over';
  L.upload();
  return L;
}

// ---- the action
const ss = (a, b, x) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };
const OPEN = Math.PI + 0.024;                                 // the cover lying open on the paint, a little below the spine
// a leaf turning: u 0..1. The breeze takes its free edge first (it bends forward), it stands, it falls with its edge trailing.
function turn(u, rest) {
  if (u <= 0) return [0.0012, 0.0];
  if (u >= 1) return [rest, -0.02];
  const th = rest * (u * u * (3 - 2 * u) * 0.75 + 0.25 * u * u * u);                               // slow off the stack, quick over the top, down under its own weight
  return [th, 5.2 * Math.sin(2 * Math.PI * u) * (1 - 0.45 * u) + 0.05 * (1 - u)];
}
export function folderPose(t) {
  // the fall: it comes in already falling, tilted (the corner by the spine nearest the lens is lowest), that corner
  // touches at TC, the board slaps flat at TL (the sound), rocks back once on the air under it and is still by 0.9
  const TL = 0.46, TC = TL - 0.085, f = Math.max(TC - t, 0);
  const drop = 0.34 * f + 1.2 * f * f;                                                             // metres between the lowest corner and the paint
  const b = Math.max(t - TL, 0), after = t > TL ? 1 : 0, flat = 1 - ss(TC, TL, t);
  const roll = 0.058 * flat * (1 + 0.5 * f) - after * 0.016 * Math.exp(-b * 13) * Math.sin(b * 34);   // about the spine's line
  const pitch = 0.040 * flat * (1 + 0.5 * f) + after * 0.007 * Math.exp(-b * 11) * Math.sin(b * 27 + 0.6);     // about the page's width
  const lift_ = drop + Math.abs(roll) * 0.114 + Math.abs(pitch) * 0.154;                              // the lowest corner rides on the paint while the rest comes down
  const slide = 0.012 * (1 - Math.exp(-b * 7)) * after;                                             // and it slides a finger's width as it lands
  // the cover in the breeze. Board bows: the gust gets under its free edge first, so it lifts bent (covK, 1/m),
  // falls back, and at the second gust goes up and over, its edge fluttering, and slaps down open with one bounce.
  const first = Math.sin(Math.PI * ss(1.35, 2.35, t));
  let cov = 0.26 * first * (1 + 0.12 * Math.sin(t * 23)), covK = 1.5 * first * (1 + 0.3 * Math.sin(t * 31));
  if (t > 2.7) {
    const u = (t - 2.7) / 1.15, e = Math.min(u, 1);
    const rise = 0.42 * e * e + 0.58 * e * e * e * e;                                              // slow off the pages, quick over the top, and it comes down on its own weight
    cov = u < 1 ? OPEN * rise : OPEN - 0.075 * Math.exp(-(t - 3.85) * 6.5) * Math.abs(Math.sin((t - 3.85) * 12));
    const air = Math.sin(Math.PI * Math.min(rise * 1.02, 1));
    covK = u < 1 ? air * (1.7 * (1 - 1.9 * e) + 0.55 * Math.sin(t * 37)) : -0.5 * Math.exp(-(t - 3.85) * 7);       // its free edge leads going up, and is held back by the air coming down
  }
  // the leaves. As the cover leaves, the first is drawn up after it a little and drops back.
  const follow = 0.09 * Math.sin(Math.PI * ss(3.2, 4.3, t));
  const p0 = turn((t - 4.75) / 1.25, Math.PI - 0.030), p1 = turn((t - 6.35) / 1.25, Math.PI - 0.042);
  if (t < 4.75) { p0[0] += follow; p0[1] += 2.2 * follow; }
  // the third leaf starts, and the breeze lets it go
  const g = Math.sin(Math.PI * ss(7.9, 9.15, t)), p2 = [0.0012 + 0.50 * g, 3.4 * g * (1 - 0.5 * ss(8.5, 9.15, t))];
  // whichever leaf is uppermost trembles
  const trem = 0.012 * Math.sin(t * 5.3) + 0.008 * Math.sin(t * 8.9 + 1);
  const lift = (p, k, w) => { p[1] += w * Math.max(0.03 + k * trem, 0); p[0] += 0.004 * w; };            // a free leaf never lies quite flat
  if (t > 4.15 && t < 4.75) lift(p0, 14, ss(4.15, 4.4, t));
  if (t > 6.0 && t < 6.35) lift(p1, 14, ss(6.0, 6.2, t));
  if (t > 7.6) lift(p2, 12 * (1 - g), ss(7.6, 7.8, t));
  return { lift: lift_, roll, pitch, slide, cov, covK, pg: [p0[0], p1[0], p2[0]], pk: [p0[1], p1[1], p2[1]] };
}
export const restPose = t => ({ lift: 0, roll: 0, pitch: 0, slide: 0.012, cov: OPEN, covK: 0, pg: [Math.PI - 0.030, Math.PI - 0.042, 0.002], pk: [-0.02, -0.02, 0.012 + 0.006 * Math.sin(t * 5.3) + 0.004 * Math.sin(t * 8.9 + 1)] });

// frame: bonnet.frame(x, z, yaw) with yaw about 190 (the spine to the reader's left, the page's head away from them)
export function uniformsFor(ctx, frame, pose, card, print, neutral) {
  const { v3 } = ctx.math, hexLin = ctx.colour.hexLin;
  // the fall and its roll: the folder's frame, lifted along the normal and turned a little about its long (z) axis
  const c = Math.cos(pose.roll), s = Math.sin(pose.roll), cp = Math.cos(pose.pitch || 0), sp = Math.sin(pose.pitch || 0);
  const ux = v3.add(v3.scale(frame.ux, c), v3.scale(frame.uy, s)), uy0 = v3.add(v3.scale(frame.uy, c), v3.scale(frame.ux, -s));
  const uy = v3.add(v3.scale(uy0, cp), v3.scale(frame.uz, sp)), uz = v3.add(v3.scale(frame.uz, cp), v3.scale(uy0, -sp));
  const o = v3.add(v3.add(frame.o, v3.scale(frame.uy, pose.lift)), v3.scale(frame.uz, pose.slide));
  const grey = c3 => { const y = 0.2126 * c3[0] + 0.7152 * c3[1] + 0.0722 * c3[2]; return [y, y, y]; };
  const board = hexLin('#b8b4ac'), cream = hexLin('#e9e2d0');
  return { uFO: o, uFX: ux, uFY: uy, uFZ: uz, uCov: pose.cov, uCovK: pose.covK || 0, uPg: pose.pg, uPk: pose.pk,
    uCard: card ? [card.a, card.z, card.rot, card.lift] : [0, 0, 0, 9], uCardT: card ? [card.tiltA || 0, card.tiltZ || 0, 0] : [0, 0, 0],
    uPrint: print.tex, uBoard: neutral ? grey(board) : board, uCream: neutral ? grey(cream) : cream };
}
