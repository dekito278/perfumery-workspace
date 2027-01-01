# Cut the Pantura bottle out of his photo 1-depan.webp: fit the grey studio backdrop, keep what differs from it, fill the glass.
import sys, numpy as np
from PIL import Image
from scipy import ndimage as nd
im = np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(float) / 255; H, W, _ = im.shape
yy, xx = np.mgrid[0:H, 0:W] / max(H, W)
edge = np.zeros((H, W), bool); edge[:int(H*.2)] = edge[-int(H*.12):] = True; edge[:, :int(W*.2)] = edge[:, -int(W*.2):] = True
A = np.stack([np.ones_like(xx), xx, yy, xx*xx, yy*yy, xx*yy], -1)
bg = np.stack([A @ np.linalg.lstsq(A[edge], im[..., c][edge], rcond=None)[0] for c in range(3)], -1)
d = np.abs(im - bg).max(2)
m = nd.binary_opening(d > .09, iterations=2)
lab, n = nd.label(m); sizes = nd.sum(m, lab, range(1, n + 1)); m = lab == (1 + int(np.argmax(sizes)))
m = nd.binary_fill_holes(nd.binary_closing(m, iterations=6))
# the studio shadow and the backdrop seen at the rim: grey, a little darker than the backdrop, touching the outside -> drop
ratio = im.mean(2) / np.clip(bg.mean(2), 1e-3, None); sat = im.max(2) - im.min(2)
grey = m & (sat < .05) & (ratio > .55) & (ratio < 1.04)
lab, n = nd.label(grey); outside = nd.binary_dilation(~m, iterations=2)
drop = np.isin(lab, np.unique(lab[outside & grey])) & (lab > 0)
m = nd.binary_opening(m & ~drop, iterations=2)
lab, n = nd.label(m); sizes = nd.sum(m, lab, range(1, n + 1)); m = nd.binary_fill_holes(lab == (1 + int(np.argmax(sizes))))
ys, xs = np.where(m); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
a = nd.gaussian_filter(m.astype(float), 1.2)[y0:y1, x0:x1]
out = np.dstack([im[y0:y1, x0:x1], a]); Image.fromarray((out * 255).astype(np.uint8), 'RGBA').save(sys.argv[2])
print('cut', x1 - x0, 'x', y1 - y0)
