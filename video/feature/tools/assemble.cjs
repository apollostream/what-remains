#!/usr/bin/env node
// assemble.cjs : join rendered chunks, letterbox to 16:9 with bars at code 0, add the sound, encode the film.
//   node tools/assemble.cjs                           out/render/full/ -> out/film.mp4 (H.264, CRF 17, tune grain, yuv420p, BT.709)
//   --scale 0.5 | --in DIR    which chunks            --audio FILE   the mix (48 kHz stereo); silent film without it
//   --from 1:55 --to 2:40     part of the film        --out FILE     --preset medium (default slow)   --crf 17
'use strict';
const path = require('path'), fs = require('fs'), { spawnSync } = require('child_process');
const { ROOT, FPS, timelinePath, parseArgs, toFrame } = require('./lib.cjs');

const a = parseArgs(), scale = +(a.scale || 1);
const dir = path.resolve(ROOT, a.in || `out/render/${scale === 1 ? 'full' : 's' + scale}`);
const total = Math.round(JSON.parse(fs.readFileSync(timelinePath(a.timeline), 'utf8')).duration * FPS);
const from = a.from ? toFrame(a.from) : 0, to = a.to ? Math.min(total, toFrame(a.to)) : total;
const metas = fs.readdirSync(dir).filter(f => /^c\d+\.json$/.test(f)).map(f => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'))).sort((x, y) => x.first - y.first);
const use = metas.filter(m => m.first < to && m.first + m.frames > from);
let at = use.length ? use[0].first : -1;               // the chunks must cover the range with no gap
for (const m of use) { if (m.first !== at) { console.error(`missing chunk at frame ${at}: run render.cjs first`); process.exit(1); } at += m.frames; }
if (!use.length || use[0].first > from || at < to) { console.error(`chunks cover ${use.length ? use[0].first : '-'}..${at}, need ${from}..${to}: run render.cjs first`); process.exit(1); }
const list = path.join(dir, 'concat.txt');
fs.writeFileSync(list, use.map(m => `file '${path.join(dir, 'c' + String(m.first).padStart(6, '0') + '.mkv')}'`).join('\n') + '\n');
const out = path.resolve(ROOT, a.out || (scale === 1 ? 'out/film.mp4' : `out/film_s${scale}.mp4`));
const W = Math.round(1920 * scale), H = Math.round(804 * scale), FH = Math.round(W * 9 / 16), skip = from - use[0].first, n = to - from;
const vf = [`trim=start_frame=${skip}:end_frame=${skip + n}`, 'setpts=PTS-STARTPTS', `pad=${W}:${FH}:0:${(FH - H) / 2}:black`,
  'scale=out_color_matrix=bt709:out_range=tv:flags=accurate_rnd+full_chroma_int', 'format=yuv420p', 'setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709:range=tv'].join(',');
const args = ['-loglevel', 'error', '-stats', '-y', '-f', 'concat', '-safe', '0', '-r', String(FPS), '-i', list];
if (a.audio) args.push('-ss', String(from / FPS), '-i', path.resolve(a.audio));
args.push('-vf', vf, '-c:v', 'libx264', '-preset', a.preset || 'slow', '-crf', String(a.crf || 17), '-tune', 'grain', '-pix_fmt', 'yuv420p',
  '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-r', String(FPS));
if (a.audio) args.push('-c:a', 'aac', '-b:a', '320k', '-ar', '48000', '-t', String(n / FPS));
args.push('-movflags', '+faststart', out);
const r = spawnSync('ffmpeg', args, { stdio: 'inherit' });
if (r.status) process.exit(r.status);
console.log(out, `${n} frames`, `${(fs.statSync(out).size / 1e6).toFixed(1)} MB`);
