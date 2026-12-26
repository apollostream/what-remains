# The sampler: how to write for it

`src/music/orchestra.py`. Run with `out/venv/bin/python`. Proof and measurements: `src/music/proof.py`,
`out/music/tests/report.md`. Credits owed: `ATTRIBUTION.md`. Everything is deterministic: same notes and seed,
same bytes (checked by SHA-256 on the three proof excerpts).

## API

```python
from orchestra import Orchestra
orch = Orchestra(sr=48000, seed=20261225)            # sso=True adds Sonatina (off: director's ruling 8)
orch.note("solo_viola", 62, 11.0, 5.0, 0.35, "sus", vib=0, legato=False, voice="q")
stems = orch.render(length_s=30.0, start_s=0.0)      # dict of float32 arrays (n, 2) at 48 kHz
Orchestra.write("out/music/x", stems)                # float WAV per stem
```

- `note(instrument, pitch, start_s, dur_s, dyn, art="sus", **expression)`. Pitch is sounding MIDI (C4 = 60,
  A4 = 69 = 440 Hz), fractions allowed. Times are seconds of film time. Notes are stored; nothing sounds until
  `render`. A wrong range, a missing articulation or a hole in the library raises at `note`, not later.
- `dyn`: 0..1, or a name, or breakpoints `[(seconds from note start, 0..1), ...]`.
  ppp 0.10, pp 0.20, p 0.35, mp 0.50, mf 0.60, f 0.75, ff 0.90, fff 1.00. Level in dB is
  `ref + range * (dyn - 0.75) / 0.7`; tone darkens and brightens with it, and recorded layers change with it.
- `render(length_s, start_s=0, hall=True)` returns `strings`, `brass`, `woodwinds`, `harp_keys_percussion` (each
  with its early reflections and its share of the hall), `mix` (their sum) and `hall` (the hall return alone,
  already inside the others). It renders the window `[start_s, start_s + length_s)` of the same absolute note
  list, so a film can be rendered cue by cue and the pieces abut exactly (tested: difference 7e-9). Levels are
  absolute; nothing is normalised. Ten minutes in one call needs about 2 GB: render by sequence.
- `orch.range(instrument, art)` gives (low, high). `orch.instruments()` lists what is playable. `orch.log`
  after a render lists the file, the repitch in semitones and the desk of every player of every note.

Expression keywords:

| Keyword | Meaning |
|---|---|
| `vib=0..1` | Added vibrato depth for the dry solo instruments (solo_viola, solo_cello, bass_clarinet): delayed onset, 5.2 to 5.9 Hz, about 20 cents at 1. `vib=0` is senza vibrato. Default 0.7 on solo viola and cello. Other instruments have vibrato or not by articulation (`sus` or `vib`). |
| `legato=True`, `voice=...` | Joins this note to the previous note of the same instrument and voice (which must end within 0.3 s of this start): no new attack, a 45 to 90 ms crossfade, a small scoop from the old pitch, a dip of 1 to 3 dB. Give each melodic line its own `voice`. |
| `players=n` | How many of a section play (default: all). Level follows 10 log10(n / all). Several notes on one pitch with different `voice` are different players, so desks can join one by one. |
| `attack=s`, `release=s` | Extra fade-in; length of the release. |
| `hit=True` | For hit points: every player's attack falls 10 to 28 ms after `start_s`, never before. |
| `damp=s` | Stop a ringing instrument (harp, vibraphone, tam-tam, timpani) at `dur_s` over `s` seconds. Without it they ring out and `dur_s` is ignored. The piano always damps at `dur_s`. |
| `gain_db`, `pan`, `cents`, `tight=True`, `flat=True` | Trim; seat override (-1..1); detune; no timing humanisation; no automatic swell. |

What the performance adds without being asked: 3 to 5 virtual desks per section, each from a different file
where one exists, detuned (5 cents standard deviation, 2 to 3 for soloists), offset in time (12 ms strings, 8 ms
winds and brass, 4 ms percussion; back rows later), starting at a different point of the bow; a slow drift of
pitch, level and tone on every held note; a slight swell and fall on any held note with a plain `dyn`
(`flat=True` removes it); round robin on struck and short notes.

## Instruments

Ranges are what the samples reach (repitched at most 3 semitones; 2 for horn and soloists; 4 for timpani and
mallets). `ref` is dBFS RMS at forte before the master trim of -12 dB, `range` the dB from pp-ish to ff-ish.

| Instrument | Range (sus) | Articulations | ref / range | Source and note |
|---|---|---|---|---|
| violins1 (18), violins2 (16) | G3 to D#7 | sus, trem, pizz, spic | -23, -24 / 20 | VSCO section; above about E6 the solo violin layered. Recorded vibrato. Only 11 sampled pitches. |
| violas (12) | C3 to E6 | sus, trem, pizz, spic | -24 / 20 | VSCO section. One real dynamic: soft and loud differ by filter only. |
| cellos (10) | C2 to G5 | sus, trem, pizz, spic | -23 / 20 | VSCO section, two layers. |
| basses (8) | D1 to D4 | sus, trem, pizz, spic | -24 / 20 | Five layered solo basses. D1 and D#1 are E1 repitched. |
| solo_violin | G3 to D7 | sus, trem, pizz, spic | -26 / 20 | VSCO. Vibrato is in the recording: cannot play senza vibrato. |
| solo_viola | C3 to E6 | sus | -26 / 20 | Iowa, every semitone, each string, recorded ff and dry, no vibrato. |
| solo_cello | C2 to A5 | sus | -26 / 20 | Iowa, as the viola. |
| solo_bass | D1 to D4 | sus (no vibrato), vib, trem, pizz, spic | -26 / 20 | VSCO. |
| flute | C4 to D7 | sus (no vibrato), vib, stac (from E4) | -29 / 16 | VSCO. |
| piccolo | F5 to A7 | sus, stac | -29 / 12 | VSCO, 5 pitches, one dynamic. |
| oboe | A#3 to G6 | sus, vib, stac | -29 / 12 | VSCO. |
| clarinet | D3 to G#6 | sus, stac | -29 / 22 | VSCO, three true layers. The best woodwind here. |
| bass_clarinet | C#2 to F5 | sus | -29 / 20 | Iowa, ff, dry, files of 2 s (looped). |
| bassoon | A#1 to F5 | sus, vib (from D2), stac | -28 / 16 | VSCO. |
| contrabassoon | A#0 to A#3 | sus | | Sonatina only (`sso=True`). Otherwise write bassoon and tuba. |
| horn; horns (4) | B1 to F5 | sus, mute (from F#2), stac (not F4 to A4) | -25, -21 / 26 | VSCO up to about C4 and for soft notes; Iowa ff (filtered down) above. |
| trumpet; trumpets (3) | E3 to D6 | sus, vib, mute, harmon, stac | -22, -19 / 26 | VSCO, two layers. |
| trombone; trombones (3) | A#1 to G#4 | sus, stac | -22, -19 / 28 | VSCO middle and loud layers. |
| tuba | G1 to F4 | sus, stac | -22 / 20 | VSCO. Nothing usable below G1. |
| harp | C#1 to G7 | sus (rings) | -27 / 18 | VSCO, one dynamic, 23 pitches. |
| piano | A0 to C8 | sus (damps at dur) | -25 / 30 | Salamander, four layers. |
| vibraphone | F3 to F6 | sus (rings 8 to 19 s) | -28 / 20 | Iowa, motor off, hard strike. |
| celesta | C4 to C8 | sus | -30 / 14 | **Substitute**: the vibraphone with a 0.9 s ring; glockenspiel above F6. Real celeste only with `sso=True`. |
| glockenspiel | G5 to C8 | sus (rings) | -31 / 16 | VCSL, 6 pitches. |
| marimba, xylophone | F2 to C7, F4 to C8 | sus | -28 / 18 | VSCO, one dynamic. |
| timpani | D2 to A#3 | sus (rings), roll | -22 / 30 | VSCO, five drums whose principal tones measure 90, 122, 143, 170, 192 Hz. |
| bass_drum, tam_tam, snare (sus, roll), woodblock, cymbal, triangle | unpitched | sus | -20, -21, -26, -28, -27, -33 | VSCO; tam-tam is the VCSL gong (five strengths, rings 20 to 30 s); woodblock is **claves**; cymbal is a suspended cymbal. Pitch is ignored. |

Sections named in the plural are several players at once; `horn`, `trumpet`, `trombone` are single players, and
several single notes with different `voice` and `pan` make a chord of individuals (as in proof c).

## Stage and hall

Seats, distances, early-reflection and hall-send levels are the table of `out/crew/orchestration.md` 5.5
(violins left, cellos and basses right, horns left of centre, heavy brass right, timpani centre). Placement is
by level, a channel delay of at most 0.2 ms, and ten image-source reflections per seat. Below 120 Hz every seat
is drawn three quarters of the way to the centre. One hall for everything: `hall.npy`, synthesised from a fixed
seed, measured 2.3 s at 500 Hz, 2.2 s at 1 kHz, 2.3 to 2.4 s below 250 Hz, 1.5 s at 4 kHz, 1.3 s at 8 kHz.
The mixer may load the same file for voice and effects. `Orchestra(hall_db=x)` changes all sends together.

## Levels to expect

The master trim puts the loudest stroke in the film (proof c, fff brass and percussion) at -7.6 dBTP and
-16.2 LUFS momentary. On that scale a tutti chord at mp is about -31 LUFS and an unaccompanied solo viola at
piano is -52 LUFS integrated. That is an orchestra's real range (36 LU); the mix will have to raise the quiet
end. Do not compensate by writing soloists at forte: the tone changes with the dynamic.

## Weaknesses, and how to write around them

1. **Long notes on the dry soloists are loops.** Iowa files hold 1.5 to 3 s of steady tone. A 5 s viola note
   is that tone crossed into itself two or three times, at a different point each time. Measured: no clicks,
   loop autocorrelation 0.41 (limit 0.5). A listener may still hear a slow sameness. Write solo notes of
   1 to 4 s where the line allows; give long notes a moving `dyn`; prefer `vib>0` unless the script forbids it.
2. **No recorded legato.** Joins are crossfades. Slow lines (a note a beat or slower) work. Runs faster than
   about four notes a second on any sustaining instrument will sound like an organ: use `spic`, `stac`, `pizz`,
   harp, piano or mallets for motion.
3. **Soloists were recorded fortissimo** (viola, cello, bass clarinet, high horn). Soft dynamics are that
   recording filtered and turned down: the bow noise and bite of ff remain underneath. Keep exposed solo
   viola and cello between pp and mf and let the hall help; a true sul tasto pianissimo is not available.
4. **Solo violin cannot play without vibrato**, and has two layers. Do not give it the exposed senza vibrato
   line; the viola or cello can.
5. **Thin dynamics.** Violas, harp, piccolo, mallets, marimba, vibraphone and glockenspiel have one recorded
   dynamic; loud and soft differ by level and filter only (mallets do not brighten at all). Flute, bassoon
   and solo bass change tone little between p and f. Make crescendos by adding players and registers.
6. **Sparse sampling.** Strings are sampled every minor third, so neighbours share a file repitched; the
   sampler evens brightness between files, but a slow chromatic line may still show a seam. Oboe E5 to G5
   comes from a file whose octave partial is stronger than its fundamental: avoid exposed forte oboe there.
7. **Low end.** Tuba stops at G1 (its lowest file drifts by 60 cents and is not used). Timpani D2 is the
   90 Hz drum repitched 3.5 semitones down: correct in pitch, larger and slacker than a real 32 inch drum.
   The contrabass D1 is a repitched E1. For weight below D2 use basses, bass drum, piano.
8. **Clarinet above A5, and any note from a repitched soft sample, can sit 10 to 12 cents sharp** for its
   first second (measured once in 64 notes). Sections hide it; do not hang a soft solo clarinet up there.
9. **Substitutes are not the instruments.** The celesta is a shortened vibraphone (rounder, no hammer
   click); the woodblock is claves (higher, drier). The chaconne's "celesta over harmonics" and "pizzicato
   and woodblock" will read as vibraphone-like and clave-like. There is no choir, no string harmonics, no
   sul ponticello, no col legno, no flutter-tongue, no harp glissando sample (write the glissando as notes
   15 to 30 ms apart), no stopped horn (use `mute`).
10. **The tam-tam rings for 20 s and its recording has a noise floor near -67 dB below its stroke.** After
    gate three shape it with `damp`, as the music plan already asks.
11. **A single held note of one soloist can sit up to 0.15 off its seat** left or right, because the early
    reflections add coherently to a steady tone, as in a real room. Chords and moving lines average out.
12. **Brass at fff is three or four players made from one recording each, detuned.** Chords of single
    `horn`, `trumpet`, `trombone` notes sound more like a section than the plural instruments do in unison.

## Checked, and not

Checked by measurement: pitch of every sustained sample across every range (audit), every note of the three
proofs (largest error 12 cents, median 1); no clicks; tails; stereo correlation 0.54 to 0.93, above 0.83 below
120 Hz; mono loss at most 1.1 dB; belief-chord balance within 0.25 dB of 55/20/15/10; the attack begins 5 ms after contact and reaches a tenth of
its height by 7 ms (percussion) and 13 ms (brass); loud brighter than soft (8 dB and 15% centroid) on 13 of 28 instruments; seats within 0.1 on 24 of 28.
Not checked: anything by ear. Depth order by direct-to-hall ratio (set by the table, not verified on
audio). Comb filtering inside sections. The short articulations' tuning beyond what a 0.25 s note allows
(about 30 cents). The audit sheets and the lint of the bible are not built.
