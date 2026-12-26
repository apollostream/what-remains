#!/usr/bin/env node
// render.cjs : render a range of the film to lossless chunks. Resumable: a chunk whose inputs have not changed is skipped.
//   node tools/render.cjs                         the whole film, full size, into out/render/full/
//   node tools/render.cjs --from 1:55 --to 2:40   a range (seconds, m:ss or f<frame>; chunk boundaries are kept)
//   node tools/render.cjs --scale 0.5             a draft (960 by 402), into out/render/s0.5/
//   --workers N   parallel Chromium processes (default 3; each takes about 0.75 GB)
//   --chunk N     frames per chunk (default 48)        --force   re-render even if a chunk is up to date
//   --out DIR     where the chunks go                  --hash    also write each frame's hash into the chunk's .json
//   --timeline FILE   another cut than src/timeline.json (give it its own --out)
//   --deps        list what each scene's key covers
//   --dry         say what would be rendered and copied, and stop (--dry all: every chunk's key)
// Then: node tools/assemble.cjs [--scale 0.5] [--audio mix.wav]
// A chunk is out/render/<tag>/c<first frame>.mkv (libx264rgb, lossless, active picture only) with a .json beside it.
// Its key is a hash of what its picture depends on and nothing else: the scale, its frames, the shots that touch it,
// the engine (src/engine/, the fonts), and for each of those shots' scenes the scene file with everything it leans
// on, followed from file to file: imports (anywhere, src/ or truth/), ctx.use('id'), and every data file or folder
// a followed file names in a string (events.json, tokens.json, a bake's folder under out/). Change a scene, or a
// module or data file it reads, and only the chunks that show it are rendered again; edit the engine and
// everything is; edit the music, the sound, a check or another team's scene and nothing is.
// Identical shots (same scene, offset, speed, opts and length, entered and left by cuts: Shot K's four uses) are
// chunked from their own first frame and keyed without their place in the film, so they are rendered once and the
// file is copied to the other uses (ruling 30).
'use strict';
const path = require('path'), fs = require('fs'), crypto = require('crypto'), { spawn } = require('child_process');
const { ROOT, FPS, timelinePath, parseArgs, toFrame, startServer, launch } = require('./lib.cjs');

const sha = s => crypto.createHash('sha1').update(s).digest('hex');
function walk(dir, out = []) { for (const e of fs.readdirSync(dir, { withFileTypes: true })) { const f = path.join(dir, e.name); e.isDirectory() ? walk(f, out) : out.push(f); } return out; }
const stamp = f => { const st = fs.statSync(f); return `${f} ${st.size} ${Math.round(st.mtimeMs)}`; };
const fileHash = f => fs.statSync(f).size > 4e6 ? stamp(f) : f + sha(fs.readFileSync(f));         // big bakes: by size and date
function engineHash() {                              // what every picture passes through
  return sha(walk(path.join(ROOT, 'src', 'engine')).sort().map(fileHash).concat(walk(path.join(ROOT, 'src', 'type', 'fonts')).sort().map(stamp)).join('\n'));
}
const sceneHashes = {};
function sceneHash(id) {                             // the scene file and whatever it leans on, recursively
  if (sceneHashes[id]) return sceneHashes[id];
  const seen = new Set(), data = new Set(), todo = [path.join(ROOT, 'src', 'scenes', id + '.js')];
  while (todo.length) {
    const f = todo.pop(); if (seen.has(f) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) continue; seen.add(f);
    if (!/\.(js|mjs)$/.test(f)) continue;
    const dir = path.dirname(f), src = fs.readFileSync(f, 'utf8');
    for (const m of src.matchAll(/(?:from|import)\s*\(?\s*['"](\.[^'"]+)['"]/g)) todo.push(path.resolve(dir, m[1]));
    for (const m of src.matchAll(/ctx\.use\(\s*['"]([\w-]+)['"]/g)) todo.push(path.join(ROOT, 'src', 'scenes', m[1] + '.js'));
    // data named in a string: './x.json', '../tokens.json', '/out/credits/shots.json', `../../out/cache/shotK/s${scale}/` (cut at the ${)
    for (const m of src.matchAll(/['"`]((?:\.{1,2}\/|\/(?:out|src|truth)\/)[^'"`\s]*)/g)) {
      const lit = m[1].split('${')[0]; let g = lit[0] === '/' ? path.join(ROOT, lit) : path.resolve(dir, lit);
      if (!fs.existsSync(g)) g = path.dirname(g);
      if (!g.startsWith(ROOT + path.sep) || !fs.existsSync(g)) continue;
      if (!fs.statSync(g).isDirectory()) { /\.(js|mjs)$/.test(g) ? todo.push(g) : seen.add(g); }
      else if (g.startsWith(path.join(ROOT, 'out') + path.sep) || /plates|fonts|data|bake/.test(path.relative(ROOT, g))) data.add(g);   // a folder of baked data; never a source folder
    }
  }
  const baked = [...data].sort().flatMap(d => walk(d).sort().map(stamp));
  if (process.argv.includes('--deps')) console.log(`${id}: ${[...seen].sort().map(f => path.relative(ROOT, f)).join(' ')}${data.size ? ' | folders: ' + [...data].map(d => path.relative(ROOT, d) + ' (' + walk(d).length + ' files)').join(' ') : ''}`);
  return (sceneHashes[id] = sha([...seen].sort().map(fileHash).concat(baked).join('\n')));
}

(async () => {
  const a = parseArgs(), scale = +(a.scale || 1), per = +(a.chunk || 48), K = +(a.workers || 3);
  const tl = JSON.parse(fs.readFileSync(timelinePath(a.timeline), 'utf8')), total = Math.round(tl.duration * FPS);
  const from = a.from ? toFrame(a.from) : 0, to = a.to ? Math.min(total, toFrame(a.to)) : total;
  const dir = path.resolve(ROOT, a.out || `out/render/${scale === 1 ? 'full' : 's' + scale}`);
  fs.mkdirSync(dir, { recursive: true });
  const engine = engineHash(), shots = tl.shots.map((s, k) => ({ s, k, f0: Math.round(s.start * FPS), f1: Math.round(s.end * FPS) }));
  // shots that are the same picture: same scene, local times, opts and length, with a cut at each end
  const cutIn = k => !tl.shots[k].transition || tl.shots[k].transition.type === 'cut' || !tl.shots[k].transition.type;
  const same = x => { const { id, start, end, ...r } = x.s; return JSON.stringify([r, x.f1 - x.f0]); };
  const groups = {};
  for (const x of shots) if (cutIn(x.k) && !x.s.fadeOut && (x.k + 1 >= shots.length || cutIn(x.k + 1))) (groups[same(x)] = groups[same(x)] || []).push(x);
  const twins = Object.values(groups).filter(g => g.length > 1).flat();
  // chunk edges: the grid, but inside a twin its own grid from its first frame
  const edges = new Set(); for (let c = 0; c < total; c += per) if (!twins.some(x => c > x.f0 && c < x.f1)) edges.add(c);
  for (const x of twins) { for (let c = x.f0; c < x.f1; c += per) edges.add(c); edges.add(x.f1); }
  edges.add(total); const E = [...edges].filter(c => c <= total).sort((p, q) => p - q);
  const chunks = [], known = new Set();
  for (let i = 0; i + 1 < E.length; i++) {
    const c = E[i], end = E[i + 1], name = `c${String(c).padStart(6, '0')}`; known.add(name);
    if (end <= from || c >= to) continue;
    // shots that touch this chunk, and the shot before each (a dissolve draws the outgoing shot too)
    const touch = shots.filter(x => x.f0 < end && x.f1 > c), all = new Set(touch.flatMap(x => [x.k - 1, x.k]).filter(k => k >= 0));
    const tw = twins.find(x => x.f0 <= c && x.f1 >= end);
    const key = tw ? sha(JSON.stringify([scale, 'twin', same(tw), c - tw.f0, end - c, engine, sceneHash(tw.s.scene)]))
      : sha(JSON.stringify([scale, c, end, engine, [...all].map(k => [tl.shots[k], sceneHash(tl.shots[k].scene)])]));
    const file = path.join(dir, name + '.mkv'), meta = file.replace(/\.mkv$/, '.json');
    let done = false;
    if (!a.force && fs.existsSync(file) && fs.existsSync(meta)) { try { done = JSON.parse(fs.readFileSync(meta, 'utf8')).key === key; } catch (e) {} }
    chunks.push({ c, end, key, file, meta, done, twin: !!tw });
  }
  // chunks left from another chunking of the film would overlap these when the film is joined
  if (!a.dry) for (const f of fs.readdirSync(dir)) { const m = /^(c\d{6})\.(mkv|json)$/.exec(f); if (m && !known.has(m[1])) fs.unlinkSync(path.join(dir, f)); }
  // a twin chunk is rendered once: the others are copies of the file (already here, or made in this run)
  const copyTo = (src, ch) => { fs.copyFileSync(src.file, ch.file); fs.writeFileSync(ch.meta, JSON.stringify({ ...JSON.parse(fs.readFileSync(src.meta, 'utf8')), first: ch.c, copyOf: path.basename(src.file) })); ch.done = true;
    console.log(`c${String(ch.c).padStart(6, '0')}  ${ch.end - ch.c} frames  copied from ${path.basename(src.file)} (the same shot)`); };
  const first = {}, followers = {}; let waiting0 = 0;
  for (const ch of chunks.filter(x => x.twin && x.done)) first[ch.key] = first[ch.key] || ch;
  for (const ch of chunks.filter(x => x.twin && !x.done)) { if (first[ch.key] && first[ch.key].done) { if (a.dry) waiting0++; else copyTo(first[ch.key], ch); } else if (!first[ch.key]) first[ch.key] = ch; else (followers[ch.key] = followers[ch.key] || []).push(ch); }
  const waiting = new Set(Object.values(followers).flat());
  const todo = chunks.filter(x => !x.done && !waiting.has(x));
  console.log(`${chunks.length} chunks in range, ${chunks.length - todo.length - waiting.size} up to date, ${todo.length} to render, ${waiting.size} to copy -> ${dir}`);
  if (a.dry) { for (const ch of chunks) if (ch.twin || a.dry === 'all') console.log(`c${String(ch.c).padStart(6, '0')} ${ch.end - ch.c} ${ch.key.slice(0, 10)} ${ch.twin ? 'twin' : ''} ${ch.done ? 'done' : waiting.has(ch) ? 'copy' : 'render'}`); return; }
  if (!todo.length) return;

  const sinks = {};                                   // worker id -> the ffmpeg stdin its frames go to
  const onPost = (id, req, res) => { req.pipe(sinks[id], { end: false }); req.on('end', () => { res.writeHead(200); res.end('ok'); }); };
  onPost.stream = true;
  const { server, base } = await startServer(onPost);
  const workers = Math.min(K, todo.length), threads = Math.max(1, Math.floor(6 / workers)), t0 = Date.now();
  let frames = 0, renderMs = 0, next = 0;
  await Promise.all(Array.from({ length: workers }, async (_, id) => {
    const { browser, page, info } = await launch(base, { scale, threads, timeline: a.timeline });
    try {
      while (next < todo.length) {
        const ch = todo[next++], part = ch.file.replace(/\.mkv$/, '.part.mkv'), hashes = [], t1 = Date.now(); let ms = 0;
        const ff = spawn('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${info.W}x${info.H}`, '-r', String(FPS), '-i', '-',
          '-c:v', 'libx264rgb', '-preset', 'ultrafast', '-qp', '0', '-threads', '1', part], { stdio: ['pipe', 'inherit', 'inherit'] });
        const closed = new Promise((res, rej) => ff.on('close', code => code ? rej(new Error('ffmpeg exit ' + code)) : res()));
        sinks[id] = ff.stdin;
        for (let i = ch.c; i < ch.end; i++) {
          const r = await page.evaluate(([i, u, h]) => window.film.grab({ frame: i }, { post: u, hash: h }), [i, `${base}/sink/${id}`, !!a.hash]);
          ms += r.ms; if (a.hash) hashes.push(r.hash);
        }
        ff.stdin.end(); await closed;
        fs.renameSync(part, ch.file);
        fs.writeFileSync(ch.meta, JSON.stringify({ key: ch.key, first: ch.c, frames: ch.end - ch.c, scale, renderer: info.renderer,
          msPerFrame: +(ms / (ch.end - ch.c)).toFixed(1), hashes: a.hash ? hashes : undefined }));
        frames += ch.end - ch.c; renderMs += ms; ch.done = true;
        for (const f of followers[ch.key] || []) if (ch.twin) copyTo(ch, f);
        console.log(`c${String(ch.c).padStart(6, '0')}  ${ch.end - ch.c} frames  ${(ms / (ch.end - ch.c)).toFixed(0)} ms/frame in page  ${((Date.now() - t1) / 1000).toFixed(1)} s  [worker ${id}]`);
      }
    } finally { await browser.close(); }
  }));
  server.close();
  const wall = (Date.now() - t0) / 1000;
  console.log(`${frames} frames in ${wall.toFixed(1)} s: ${(frames / wall).toFixed(2)} frames/s wall, ${(renderMs / frames).toFixed(0)} ms/frame in page, ${workers} workers x ${threads} threads`);
})().catch(e => { console.error(e.message || e); process.exit(1); });
