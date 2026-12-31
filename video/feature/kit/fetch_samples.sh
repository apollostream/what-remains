#!/usr/bin/env bash
# Download the instrument recordings the score uses into out/samples, at pinned versions, and check every file. About 2.2 GB.
#   bash kit/fetch_samples.sh [vsco2-ce] [vcsl] [salamander] [iowa]        (all four by default; files that are already there and right are kept)
# Needs git 2.25 or later and curl. Licences: src/music/ATTRIBUTION.md. Sonatina is not fetched: the film does not use it.
set -euo pipefail
KIT="$(cd "$(dirname "$0")" && pwd)"; DEST="$KIT/../out/samples"; SUMS="$KIT/samples.sha256"; UA="Mozilla/5.0 sample-fetch"
LIBS=("$@"); [ ${#LIBS[@]} -eq 0 ] && LIBS=(vsco2-ce vcsl salamander iowa); mkdir -p "$DEST"
good() { (cd "$DEST" && grep "  $1/" "$SUMS" | sha256sum -c --quiet >/dev/null 2>&1); }
sparse() { # library, repository, commit; the wanted paths on stdin
  local dir="$DEST/$1"; mkdir -p "$dir"; git -C "$dir" init -q; git -C "$dir" remote add origin "$2" 2>/dev/null || true
  git -C "$dir" config remote.origin.promisor true; git -C "$dir" config remote.origin.partialclonefilter blob:none
  git -C "$dir" sparse-checkout init --no-cone; cat > "$dir/.git/info/sparse-checkout"
  git -C "$dir" fetch -q --depth 1 --filter=blob:none origin "$3"; git -C "$dir" checkout -q -f FETCH_HEAD; rm -rf "$dir/.git"
}
get() { [ -s "$DEST/$1" ] || { mkdir -p "$(dirname "$DEST/$1")"; curl -sS -f -m 300 --retry 4 -A "$UA" -o "$DEST/$1.part" "$2" && mv "$DEST/$1.part" "$DEST/$1"; } || echo "could not fetch $1" >&2; }
export -f get; export DEST UA
for lib in "${LIBS[@]}"; do
  if good "$lib"; then echo "$lib: already complete"; continue; fi
  case "$lib" in
  vsco2-ce) printf '%s\n' /LICENSE /README.md /Readme.txt /Strings/ /Woodwinds/ '/Brass/F Horn/' '/Brass/Tenor Trombone/' /Brass/Trumpet/ /Brass/Tuba/ /Percussion/ '!/Percussion/temp/' |
      sparse vsco2-ce https://github.com/sgossner/VSCO-2-CE.git 440300901dfe9275fd84e0b7763af1f8443ae62e ;;
  vcsl) printf '%s\n' /LICENSE /README.md '/Idiophones/Struck Idiophones/Glockenspiel/' '/Idiophones/Struck Idiophones/Tubular Bells 1/' '/Idiophones/Struck Idiophones/Gong 1/' |
      sparse vcsl https://github.com/sgossner/VCSL.git c1ea7bcc3c7309650ab0da9d15c9cd1fbc4a4c7e ;;
  salamander) B=https://raw.githubusercontent.com/sfzinstruments/SalamanderGrandPiano/3382bf9496bba2486f5ab0de55a264d1dfc38404
      grep -o 'salamander/.*' "$SUMS" | while IFS= read -r f; do u="${f#salamander/}"; u="${u// /%20}"; printf '%s\0%s\0' "$f" "$B/${u//\#/%23}"; done | xargs -0 -n 2 -P 4 bash -c 'get "$0" "$1"' ;;
  iowa) B="https://theremin.music.uiowa.edu/sound%20files/MIS%20Pitches%20-%202014"; declare -A AT=([Horn]=Brass/Horn [Cello]=Strings/Cello [Viola]=Strings/Viola [Vibraphone]=Percussion/Vibraphone [BassClarinet]=Woodwinds/Bass%20Clarinet)
      get iowa/MIS.html https://theremin.music.uiowa.edu/MIS.html      # the page that states the terms
      grep -o 'iowa/.*' "$SUMS" | while IFS= read -r f; do d="${f#iowa/}"; printf '%s\0%s\0' "$f" "$B/${AT[${d%%/*}]}/${f##*/}"; done | xargs -0 -n 2 -P 4 bash -c 'get "$0" "$1"' ;;
  *) echo "unknown library: $lib" >&2; exit 2 ;;
  esac
  (cd "$DEST" && grep "  $lib/" "$SUMS" | sha256sum -c --quiet) && echo "$lib: complete, every file checked" || { echo "$lib: some files are missing or different (listed above). Run this again; if a file still differs, its maker has changed it." >&2; exit 1; }
done
