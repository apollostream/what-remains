"""Draws screenshots/network-and-rivers.png: the used-car example as a naive Bayes network, and as three rivers,
one for each of three orders of the same clues. Numbers are those of video/feature/truth/facts.mjs. Needs matplotlib."""
import math, os, matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
from matplotlib.patches import Ellipse
INK, INK2, PAPER = '#14171b', '#454c54', '#ffffff'
pri = [.55, .20, .15, .10]
L = {'price': [.20, .60, .55, .60], 'folder': [.70, .35, .40, .25], 'mechanic': [.08, .60, .50, .45]}
names = ['Sound car', 'Known fault', 'Hidden damage', 'Something else']; col = ['#257de0', '#f47230', '#00b894', '#f2a600']
ORDERS = [('The film: jolt last', ('price', 'folder', 'mechanic')),
          ('Jolt in the middle', ('folder', 'mechanic', 'price')),
          ('Jolt first, then a fade', ('mechanic', 'folder', 'price'))]

def run(order):
    p, stages, waists = pri, [pri], []
    for c in order:
        j = [a * b for a, b in zip(p, L[c])]; w = sum(j); p = [x / w for x in j]; stages.append(p); waists.append(w)
    return stages, waists

fig, axs = plt.subplots(1, 4, figsize=(15.5, 7.2), dpi=130, gridspec_kw={'width_ratios': [1.4, 1, 1, 1], 'wspace': .24})
for a in axs: a.axis('off')

# the network: shaded nodes are observed, by the usual convention
ax = axs[0]; ax.set_xlim(0, 1.13); ax.set_ylim(4.05, -.75)
ax.text(0, -.52, 'The network', fontsize=12.5, fontweight='bold', color=INK)
ax.text(0, -.3, 'No order: three clues hang from one cause', fontsize=9.5, color=INK2)
top = (.575, .62)
kids = [(.17, 'price'), (.44, 'folder'), (.71, 'mechanic'), (.98, 'a check\nnot made')]
for i, (x, t) in enumerate(kids):
    seen = i < 3; y = 2.2
    ax.annotate('', xy=(x, y - .27), xytext=top, arrowprops=dict(arrowstyle='-|>', color=INK if seen else INK2, lw=1.3, ls='-' if seen else (0, (4, 3)), shrinkA=0, shrinkB=0), zorder=1)
    ax.add_patch(Ellipse((x, y), 0.265, .54, fc='#d5dad2' if seen else PAPER, ec=INK if seen else INK2, lw=1.3, ls='-' if seen else (0, (4, 3)), zorder=2))
    ax.text(x, y, t, ha='center', va='center', fontsize=9, color=INK, zorder=3)
ax.add_patch(Ellipse(top, .56, .66, fc=PAPER, ec=INK, lw=1.6, zorder=2))
ax.text(*top, 'Which car\nis it?', ha='center', va='center', fontsize=10.5, fontweight='bold', color=INK, zorder=3)
ax.text(0, 2.78, 'Shaded: observed. Dashed: still to look for.', fontsize=9, color=INK2)
for i, n in enumerate(names):
    ax.add_patch(plt.Rectangle((0, 3.02 + i * .2), .05, .12, color=col[i])); ax.text(.08, 3.08 + i * .2, n, va='center', fontsize=9.5, color=INK)

# the rivers: width at each gate is the probability of that clue, given the clues above it
ease = lambda t: t * t * (3 - 2 * t)
for ax, (title, order) in zip(axs[1:], ORDERS):
    S, W = run(order); assert all(abs(a - b) < 1e-12 for a, b in zip(S[-1], run(ORDERS[0][1])[0][-1]))
    bits = [-math.log2(w) for w in W]; big = bits.index(max(bits))
    print(order, 'waists', [round(w, 4) for w in W], 'bits', [round(b, 2) for b in bits], 'total', round(sum(bits), 2), 'sound', [round(s[0], 3) for s in S])
    ax.set_xlim(0, 1.0); ax.set_ylim(4.05, -.75)
    ax.text(0, -.52, title, fontsize=12.5, fontweight='bold', color=INK)
    ax.text(0, -.3, ', '.join(order).capitalize(), fontsize=9.5, color=INK2)
    ys = [i * 3.5 / 700 for i in range(701)]; gate = lambda k: .55 + k * 1.1; half = .42
    def width(y):
        for k in range(3):
            d = abs(y - gate(k))
            if d < half: return W[k] + (1 - W[k]) * ease(d / half)
        return 1
    # above a gate the bands are the beliefs before it; below, the beliefs after. At the gate the mix is the joint.
    def split(y):
        for k in range(3):
            if y <= gate(k):
                t = ease(max(0, 1 - (gate(k) - y) / half)); return [a + (b - a) * t for a, b in zip(S[k], S[k + 1])]
        return S[3]
    R = [(width(y), split(y)) for y in ys]
    for i in range(4):
        lo = [.5 + w * (sum(s[:i]) - .5) for w, s in R]; hi = [.5 + w * (sum(s[:i + 1]) - .5) for w, s in R]
        ax.fill_betweenx(ys, lo, hi, color=col[i], lw=0)
        if i: ax.plot(lo, ys, color=PAPER, lw=1.4)
    for k in range(3):
        x = .5 + W[k] / 2 + .025; f = 'bold' if k == big else 'normal'
        ax.text(x, gate(k) - .075, order[k], fontsize=9, color=INK, va='center', fontweight=f)
        ax.text(x, gate(k) + .075, f'{W[k]*100:.0f}%, {bits[k]:.2f} bits', fontsize=9, color=INK, va='center', fontweight=f)
    acc = 0
    for v in S[3]: ax.text(acc + v / 2, 3.6, f'{v*100:.0f}%', ha='center', va='center', fontsize=9.5, color=INK); acc += v
    ax.text(.5, 3.85, f'Total surprise {sum(bits):.2f} bits', ha='center', va='center', fontsize=10, color=INK, fontweight='bold')
fig.savefig(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'screenshots', 'network-and-rivers.png'), bbox_inches='tight', facecolor=PAPER)
