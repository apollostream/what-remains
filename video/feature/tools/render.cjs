#!/usr/bin/env node
// render.cjs : render a range of the film to lossless chunks. Resumable: a chunk whose inputs have not changed is skipped.
//   node tools/render.cjs                         the whole film, full size, into out/render/full/
//   node tools/render.cjs --from 1:55 --to 2:40   a range (seconds, m:ss or f<frame>; chunk boundaries are kept)
//   node tools/render.cjs --scale 0.5             a draft (960 by 402), into out/render/s0.5/
//   --workers N   parallel Chromium processes (default 3; each takes about 0.75 GB)
//   --chunk N     frames per chunk (default 48)        --force   re-render even if a chunk is up to date
//   --out DIR     where the chunks go                  --hash    also write each frame's hash into the chunk's .json
//   --timeline FILE   another cut than src/timeline.json (give it its own --out)
// Then: node tools/assemble.cjs [--scale 0.5] [--audio mix.wav]
// A chunk is out/render/<tag>/c<first frame>.mkv (libx264rgb, lossless, active picture only) with a .json beside it.
// Its key is a hash of: the scale, its frames, the shots that touch it, the files those shots' scenes import, and
// every file in src/ outside src/scenes/ and in truth/. Change a scene and only its chunks are rendered again.
'use strict';
const path = require('path'), fs = require('fs'), crypto = require('crypto'), { spawn } = require('child_process');
const { ROOT, FPS, timelinePath, parseArgs, toFrame, startServer, launch } = require('./lib.cjs');

const sha = s => crypto.createHash('sha1').update(s).digest('hex');
function walk(dir, out = []) { for (const e of fs.readdirSync(dir, { withFileTypes: true })) { const f = path.join(dir, e.name); e.isDirectory() ? walk(f, out) : out.push(f); } return out; }
function sharedHash() {                              // everything a scene might lean on that is not a scene
  const files = walk(path.join(ROOT, 'src')).filter(f => !f.startsWith(path.join(ROOT, 'src', 'scenes') + path.sep) && !f.endsWith('timeline.json'))
    .concat(walk(path.join(ROOT, 'truth'))).sort();
  return sha(files.map(f => f + sha(fs.readFileSync(f))).join('\n'));
}
const sceneHashes = {};
function sceneHash(id) {                             // the scene file and whatever it imports from src/scenes, recursively
  if (sceneHashes[id]) return sceneHashes[id];
  const seen = new Set(), todo = [path.join(ROOT, 'src', 'scenes', id + '.js')];
  while (todo.length) {
    const f = todo.pop(); if (seen.has(f) || !fs.existsSync(f)) continue; seen.add(f);
    const src = fs.readFileSync(f, 'utf8');
    for (const m of src.matchAll(/(?:from|import)\s*\(?\s*['"](\.[^'"]+)['"]/g)) todo.push(path.resolve(path.dirname(f), m[1]));
    for (const m of src.matchAll(/ctx\.use\(\s*['"]([\w-]+)['"]/g)) todo.push(path.join(ROOT, 'src', 'scenes', m[1] + '.js'));
  }
  return (sceneHashes[id] = sha([...seen].sort().map(f => f + sha(fs.readFileSync(f))).join('\n')));
}

(async () => {
  const a = parseArgs(), scale = +(a.scale || 1), per = +(a.chunk || 48), K = +(a.workers || 3);
  const tl = JSON.parse(fs.readFileSync(timelinePath(a.timeline), 'utf8')), total = Math.round(tl.duration * FPS);
  const from = a.from ? toFrame(a.from) : 0, to = a.to ? Math.min(total, toFrame(a.to)) : total;
  const dir = path.resolve(ROOT, a.out || `out/render/${scale === 1 ? 'full' : 's' + scale}`);
  fs.mkdirSync(dir, { recursive: true });
  const shared = sharedHash(), shots = tl.shots.map((s, k) => ({ s, k, f0: Math.round(s.start * FPS), f1: Math.round(s.end * FPS) }));
  const chunks = [];
  for (let c = Math.floor(from / per) * per; c < to; c += per) {
    const end = Math.min(total, c + per);
    // shots that touch this chunk, and the shot before each (a dissolve draws the outgoing shot too)
    const touch = shots.filter(x => x.f0 < end && x.f1 > c), all = new Set(touch.flatMap(x => [x.k - 1, x.k]).filter(k => k >= 0));
    const key = sha(JSON.stringify([scale, c, end, shared, [...all].map(k => [tl.shots[k], sceneHash(tl.shots[k].scene)])]));
    const file = path.join(dir, `c${String(c).padStart(6, '0')}.mkv`), meta = file.replace(/\.mkv$/, '.json');
    let done = false;
    if (!a.force && fs.existsSync(file) && fs.existsSync(meta)) { try { done = JSON.parse(fs.readFileSync(meta, 'utf8')).key === key; } catch (e) {} }
    chunks.push({ c, end, key, file, meta, done });
  }
  const todo = chunks.filter(x => !x.done);
  console.log(`${chunks.length} chunks in range, ${chunks.length - todo.length} up to date, ${todo.length} to render -> ${dir}`);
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
        frames += ch.end - ch.c; renderMs += ms;
        console.log(`c${String(ch.c).padStart(6, '0')}  ${ch.end - ch.c} frames  ${(ms / (ch.end - ch.c)).toFixed(0)} ms/frame in page  ${((Date.now() - t1) / 1000).toFixed(1)} s  [worker ${id}]`);
      }
    } finally { await browser.close(); }
  }));
  server.close();
  const wall = (Date.now() - t0) / 1000;
  console.log(`${frames} frames in ${wall.toFixed(1)} s: ${(frames / wall).toFixed(2)} frames/s wall, ${(renderMs / frames).toFixed(0)} ms/frame in page, ${workers} workers x ${threads} threads`);
})().catch(e => { console.error(e.message || e); process.exit(1); });
