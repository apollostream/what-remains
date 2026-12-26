"""Voice direction tools: the controls the voice director actually has over a Kokoro voice.

  blend(k, weights)            weighted sum of voice style tables (the casting control)
  pin(style, row)              fix the style row. Kokoro picks the style vector by the number of
                               phoneme tokens in the line (table row = tokens - 1), so a three-word
                               line and a twenty-word line are spoken by measurably different
                               "people". Pinning one row for the whole film keeps one narrator.
  say(k, text, style, speed, lang, row)   one line, trimmed, 24 kHz mono float32
  assemble(k, cues, ...)       a list of (text, speed, pause_after_seconds) -> one track and a cue sheet

The cue sheet (start and end of every line in seconds) is what picture, music and the mix cut to.
"""
import numpy as np

SR = 24000
PIN_ROW = 120  # the style row used for every line of the film unless a cue says otherwise


def blend(k, weights):
    tot = float(sum(weights.values()))
    return sum(k.get_voice_style(n) * (w / tot) for n, w in weights.items()).astype(np.float32)


def pin(style, row=PIN_ROW):
    """Return a one-row table, so that every line length maps to the same style vector."""
    return style[row:row + 1].copy()


def _edge_fade(x, head_ms=20, tail_ms=40):
    h, t = int(SR * head_ms / 1000), int(SR * tail_ms / 1000)
    if len(x) > h + t:
        x = x.copy()
        x[:h] *= np.linspace(0, 1, h, dtype=np.float32)
        x[-t:] *= np.linspace(1, 0, t, dtype=np.float32)
    return x


FRICATIVE_ENDS = ("s", "x", "z", "sh", "ch", "f", "th", "ce", "se", "ge", "ve")


def tame_tail(x, text, cut_db=-14.0, min_ms=70):
    """Turn down the breath the model exhales after the last voiced sound of a line.

    Measured in the auditions: lines that end in a vowel, nasal or "l" ("running.", "improbable,")
    are followed by 150 to 200 ms of noise centred near 5 kHz, only 9 to 13 dB below the line's peak.
    A recogniser hears it as a plural ("runnings", "improbables"); a listener would hear a hiss.
    Lines whose last word really ends in a fricative are left alone.
    """
    word = "".join(ch for ch in text.lower() if ch.isalpha() or ch == " ").split()[-1]
    if word.endswith(FRICATIVE_ENDS):
        return x
    fr = int(SR * 0.010)
    n = len(x) // fr
    if n < 20:
        return x
    frames = x[:n * fr].reshape(n, fr)
    rms = np.sqrt((frames ** 2).mean(1))
    zc = (np.abs(np.diff(np.sign(frames), axis=1)) > 0).mean(1) * SR / 2  # rough centre frequency, Hz
    voiced = (zc < 2500) & (rms > rms.max() * 10 ** (-30 / 20))
    idx = np.where(voiced)[0]
    if not len(idx):
        return x
    last = idx[-1] + 1
    if (n - last) * 10 < min_ms:
        return x
    y = x.copy()
    g = 10 ** (cut_db / 20)
    ramp = int(SR * 0.030)
    a = last * fr
    y[a:a + ramp] *= np.linspace(1, g, ramp, dtype=np.float32)[:len(y[a:a + ramp])]
    y[a + ramp:] *= g
    return y


def say(k, text, style, speed=0.88, lang="en-gb", row=PIN_ROW, is_phonemes=False, tame=True):
    st = pin(style, row) if row is not None else style
    audio, sr = k.create(text, voice=st, speed=speed, lang=lang, is_phonemes=is_phonemes)
    assert sr == SR
    audio = audio.astype(np.float32)
    if tame and not is_phonemes:
        audio = tame_tail(audio, text)
    return _edge_fade(audio)


def assemble(k, cues, style, lang="en-gb", row=PIN_ROW, lead=0.3, tail=0.5):
    """cues: list of (text, speed, pause_after_s). Returns (track, sheet)."""
    parts = [np.zeros(int(lead * SR), np.float32)]
    t = lead
    sheet = []
    for text, speed, pause in cues:
        a = say(k, text, style, speed, lang, row)
        sheet.append({"text": text, "speed": speed, "start": round(t, 3), "end": round(t + len(a) / SR, 3),
                      "pause_after": pause})
        parts += [a, np.zeros(int(pause * SR), np.float32)]
        t += len(a) / SR + pause
    parts.append(np.zeros(int(tail * SR), np.float32))
    return np.concatenate(parts), sheet
