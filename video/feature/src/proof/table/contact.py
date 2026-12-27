"""PROOF "table": contact sheets from the engine's half-size stills.  contact.py <out.png> <cols> <in1.png> <in2.png> ..."""
import sys, numpy as np
from PIL import Image
out, cols, files = sys.argv[1], int(sys.argv[2]), sys.argv[3:]
im = [np.asarray(Image.open(f).convert('RGB')) for f in files]
h, w = im[0].shape[:2]; gap = 8; rows = -(-len(im) // cols)
S = np.full((rows * h + (rows - 1) * gap, cols * w + (cols - 1) * gap, 3), 20, np.uint8)
for k, a in enumerate(im):
    y, x = (k // cols) * (h + gap), (k % cols) * (w + gap); S[y:y + h, x:x + w] = a
Image.fromarray(S).save(out); print(out, S.shape)
