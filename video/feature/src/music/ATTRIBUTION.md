# Samples used by the orchestra, and what each licence asks

The sampler (`orchestra.py`) reads recordings from `out/samples/`. Only libraries whose terms are on disk are used.
Paths are relative to `video/feature/`.

| Library | What the sampler takes from it | Terms on disk | What the terms require |
|---|---|---|---|
| VSCO-2 Community Edition, Versilian Studios (Sam Gossner and contributors) | string sections, solo violin, solo contrabass, harp, flute, piccolo, oboe, clarinet, bassoon, horn, trumpet, trombone, tuba, timpani, bass drum, snare, claves, suspended cymbal, triangle, marimba, xylophone | `out/samples/vsco2-ce/LICENSE` (CC0 1.0), `out/samples/vsco2-ce/Readme.txt` | Nothing is required. The read-me asks for credit to Versilian Studios; we give it. |
| VCSL, Versilian Community Sample Library | glockenspiel, large gong (the tam-tam) | `out/samples/vcsl/LICENSE` (CC0 1.0) | Nothing is required. Credited with VSCO. |
| Salamander Grand Piano V3, Alexander Holm | piano (velocity layers 3, 7, 11, 15) | `out/samples/salamander/LICENSE` (CC BY 3.0) | **Attribution is required**: name the author, the work and the licence. The samples are repitched and filtered, which the licence permits; the credit says so by naming it as source. |
| University of Iowa Musical Instrument Samples, Lawrence Fritts, Electronic Music Studios | horn, solo cello, solo viola, vibraphone (also the celesta substitute), bass clarinet | `out/samples/iowa/MIS.html`, the page that states the terms: "freely available on this website and may be downloaded and used for any projects, without restrictions" | Nothing is required. Credited as a courtesy. |
| Sonatina Symphonic Orchestra, Mattias Westlund | **nothing by default.** Only with `Orchestra(sso=True)`: celeste, contrabassoon | `out/samples/sso/LICENSE`, `out/samples/sso/LICENSE-CC-Sampling-Plus-1.0-legalcode.html`, `out/samples/sso/README.md` | Creative Commons Sampling Plus 1.0: attribution required; advertising use excluded. |

## Why Sonatina is off

The director's ruling 8 forbids samples of unknown origin. Sonatina's own read-me says that for some of its
sources the author does not know who made them or under what terms. Its licence file is on disk, but its
origins are not clear, so the default orchestra does not touch it. The cost: no real celesta (the Iowa
vibraphone with a shortened ring stands in, the VCSL glockenspiel above F6) and no contrabassoon. If the
director allows Sonatina, `Orchestra(sso=True)` switches both in, and the credit below gains one clause.

## Files added to the store by this department

The Iowa viola (arco, fortissimo, 100 files), vibraphone (sustained, 41 files) and bass clarinet (46 files) were
downloaded on 2026-12-25 from the same site and under the same terms page as the Iowa horn and cello already
on disk. The orchestration bible asked for them (section 5.9). Checksums: `out/samples/MANIFEST-iowa-additions.tsv`.
To fetch them again: `bash src/music/fetch_iowa_more.sh`. The existing `MANIFEST.tsv` was not changed.

## The credit line the film owes

> Orchestral samples: VSCO-2 Community Edition and VCSL, Versilian Studios (CC0). Salamander Grand Piano V3
> by Alexander Holm, licensed CC BY 3.0 (creativecommons.org/licenses/by/3.0), adapted. University of Iowa
> Musical Instrument Samples, Lawrence Fritts.

If `sso=True` is ever used for a delivered frame of sound, add: "Sonatina Symphonic Orchestra by Mattias
Westlund, Creative Commons Sampling Plus 1.0."

The Salamander clause is the only one a licence compels. It must appear wherever the film's credits appear
(end card or the repository's read-me and the film's description).

## Not used, though on disk

Sonatina's chorus, strings, brass, woodwinds, harp, vibraphone and percussion; VCSL tubular bells; the VSCO gong
hits, anvil, sleigh bells and other effects. The hall is not a recording: it is synthesised from a fixed seed
(`make_hall` in `orchestra.py`, stored as `hall.npy`).
