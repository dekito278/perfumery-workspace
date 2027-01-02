# Shared post for the realistic re-renders (see realkit.py): load a rendered picture, the photographic finish (contrast,
# highlight roll-off, bloom, vignette, a hair of chromatic aberration, fine grain), the cream ending and the bottle cut
# from Dekito's own photo (nothing of it is drawn), and WebP encoding inside the page budget the build guard checks
# (designedPages: a phone picture < 30 KB and a phone film < 4 MB; laptop < 60 KB and < 8 MB).
# A page's post script: P = Post('name', 'bottle_x.png' or None); def frame(i): x = P.load(i); …; return P.end(x, i); P.main(frame)
import os, sys, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates
sst = lambda a, b, x: (lambda k: k * k * (3 - 2 * k))(np.clip((x - a) / (b - a), 0, 1))
CREAM = np.array([241, 230, 210]) / 255.

class Post:
    def __init__(self, name, bottle=None, nb=200, n=226, cream=(166, 202), rise=(184, 210)):
        self.WIDE = bool(os.environ.get('WIDE')); suf = '_w' if self.WIDE else ''
        self.SRC = f'f_{name}{suf}'; self.OUT = f"{'jw' if self.WIDE else 'j'}_{name}"
        self.W, self.H = (1280, 720) if self.WIDE else (540, 1172); self.NB, self.N = nb, n; self.cream, self.rise = cream, rise
        yy, xx = np.mgrid[0:self.H, 0:self.W]; self.yy, self.xx = yy, xx; self.X = xx / self.W; self.Y = yy / self.H
        self.CX = .6 if self.WIDE else .5; self.BOT = None
        if bottle:
            im = Image.open(bottle).convert('RGBA'); H, W = self.H, self.W
            bh = int(H * (.62 if self.WIDE else .42)); bw = int(im.width * bh / im.height)
            self.BOT = np.asarray(im.resize((bw, bh), Image.LANCZOS)).astype(float) / 255; self.bw, self.bh = bw, bh
            self.BX = int(W * (.68 if self.WIDE else .5)) - bw // 2; self.BY0 = int(H * (.5 if self.WIDE else .40)) - bh // 2

    def p(self, i): return min(i, self.NB - 1) / (self.NB - 1)

    def load(self, i):
        i = min(i, self.NB - 1); p = f'{self.SRC}/{i:04d}.png'
        if not os.path.exists(p):
            have = sorted(int(f[:4]) for f in os.listdir(self.SRC) if f[:4].isdigit()); p = f'{self.SRC}/{min(have, key=lambda k: abs(k - i)):04d}.png'
        return np.asarray(Image.open(p).convert('RGB').resize((self.W, self.H), Image.LANCZOS)).astype(float) / 255

    def look(self, x, contrast=1.12, gamma=1.06, bloom=.5, bloom_at=.78, vig=.26, warm=None):
        """The photographic finish: deeper shade with the same highlights, highlights rolling off, light blooming, a lens."""
        H, W, X, Y = self.H, self.W, self.X, self.Y
        x = np.clip(x, 0, None); x = .5 + (x - .5) * contrast; x = np.clip(x, 0, None) ** gamma
        if bloom: x = x + gaussian_filter(np.clip(x - bloom_at, 0, None), (H / 60, H / 60, 0)) * bloom
        x = np.where(x > .8, .8 + (x - .8) * .6, x)
        if warm is not None: x = x * np.array(warm)
        v = ((X - self.CX) / (1.1 if self.WIDE else 1.35)) ** 2 + ((Y - .45) / 1.1) ** 2; x = x * (1 - vig * np.clip(v * 1.5, 0, 1)[..., None])
        if self.WIDE: x = x * (1 - .18 * sst(.45, 0, X)[..., None])                      # the words stand on the left
        ca = (H / 1172) * .9; r2 = (X - .5) ** 2 + (Y - .5) ** 2
        for c, sg in ((0, 1), (2, -1)):
            sc = 1 + sg * ca * 1e-3 * r2 * 4
            x[..., c] = map_coordinates(x[..., c], [np.clip(H / 2 + (self.yy - H / 2) * sc, 0, H - 1), np.clip(W / 2 + (self.xx - W / 2) * sc, 0, W - 1)], order=1, mode='nearest')
        return x

    def end(self, x, i, grain=.018):
        """The cream, the bottle rising onto it with a soft contact shadow, the grain; returns the picture."""
        k = float(sst(*self.cream, i)); x = x * (1 - k) + CREAM * k
        a = float(sst(*self.rise, i))
        if a > 0 and self.BOT is not None:
            X, Y, H, W, bw, bh = self.X, self.Y, self.H, self.W, self.bw, self.bh
            y0 = self.BY0 + int((1 - a) * H * .035)
            sh = np.exp(-(((X - (self.BX + bw / 2) / W) / (bw / W * .42)) ** 2 + ((Y - (y0 + bh * .985) / H) / (.012 if self.WIDE else .008)) ** 2))
            x = x * (1 - .22 * a * sh[..., None]); y1, y2 = max(0, y0), min(H, y0 + bh); x1, x2 = max(0, self.BX), min(W, self.BX + bw)
            tile = self.BOT[y1 - y0:y2 - y0, x1 - self.BX:x2 - self.BX]; al = tile[..., 3:4] * a; x[y1:y2, x1:x2] = x[y1:y2, x1:x2] * (1 - al) + tile[..., :3] * al
        x = np.clip(x, 0, 1)
        g = gaussian_filter(np.random.default_rng(i).normal(0, 1, (self.H, self.W)), .6)[..., None]; lum = x.mean(2, keepdims=True)
        x = x + g * grain * (1 - np.abs(lum * 2 - 1) * .6)
        return Image.fromarray((np.clip(x, 0, 1) * 255).astype(np.uint8))

    def main(self, frame):
        """run [procs]  |  look i i …  (a strip into look.png)"""
        if sys.argv[1] == 'look':
            a = [frame(int(i)) for i in sys.argv[2:]]; th = 488; w = int(self.W * th / self.H)
            o = Image.new('RGB', ((w + 4) * len(a), th)); [o.paste(x.resize((w, th)), (k * (w + 4), 0)) for k, x in enumerate(a)]; o.save('look.png'); return
        os.makedirs(self.OUT, exist_ok=True); from multiprocessing import Pool
        with Pool(int(sys.argv[2]) if len(sys.argv) > 2 else 4) as pool: pool.starmap(_draw, [(frame, self.OUT, i) for i in range(self.N)])
        cap, budget = (58, 7.8 * 1024) if self.WIDE else (29, 3.9 * 1024)
        for q in ((62, 56, 50, 44) if self.WIDE else (40, 36, 32, 28, 24)):
            with Pool(int(sys.argv[2]) if len(sys.argv) > 2 else 4) as pool: sizes = pool.starmap(_enc, [(self.OUT, i, q, cap) for i in range(self.N)])
            if sum(sizes) / 1024 < budget: break
        print(self.N, 'frames', int(sum(sizes) / 1024), 'KB largest', max(sizes) // 1024, 'q', q)

def _draw(frame, out, i): frame(i).save(f'{out}/.{i:03d}.png')          # frame lives in the page script (picklable by name)
def _enc(out, i, q, cap):
    im = Image.open(f'{out}/.{i:03d}.png'); f = f'{out}/{i:03d}.webp'
    while True:
        im.save(f, quality=q, method=5)
        if os.path.getsize(f) < cap * 1024 or q <= 16: return os.path.getsize(f)
        q -= 4
