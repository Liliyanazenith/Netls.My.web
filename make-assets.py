import wave
import numpy as np
from PIL import Image, ImageDraw

import os
# bikin ulang ikon, suara notif, dan musik latar.
# jalanin dari folder netls:  pip install pillow numpy  &&  python tools/make-assets.py
OUT = 'assets'
os.makedirs(f'{OUT}/sounds', exist_ok=True)
os.makedirs(f'{OUT}/music', exist_ok=True)
BLUE = (47, 107, 255, 255)
YEL = (255, 200, 61, 255)
WHITE = (255, 255, 255, 255)
CLEAR = (0, 0, 0, 0)

# ---------------- ikon ----------------
def logo(size, bg=None, scale=1.0, mono=False):
    """gelembung chat putih + huruf N + gelembung kuning kecil"""
    S = size * 4
    img = Image.new('RGBA', (S, S), bg if bg else CLEAR)
    d = ImageDraw.Draw(img)
    cx = S / 2
    w, h = S * 0.58 * scale, S * 0.50 * scale
    x0, x1 = cx - w / 2, cx + w / 2
    y0 = S / 2 - h / 2 - S * 0.04 * scale
    y1 = y0 + h
    d.rounded_rectangle([x0, y0, x1, y1], radius=h * 0.32, fill=WHITE)
    d.polygon([(x0 + w * 0.10, y1 - h * 0.10), (x0 - w * 0.02, y1 + h * 0.30), (x0 + w * 0.36, y1 - h * 0.10)], fill=WHITE)
    lw, lh = w * 0.34, h * 0.46
    lx0, lx1 = cx - lw / 2, cx + lw / 2
    ly0 = y0 + h / 2 - lh / 2
    ly1 = ly0 + lh
    t = lw * 0.26
    col = CLEAR if mono else BLUE
    d.rectangle([lx0, ly0, lx0 + t, ly1], fill=col)
    d.rectangle([lx1 - t, ly0, lx1, ly1], fill=col)
    d.polygon([(lx0, ly0), (lx0 + t * 1.15, ly0), (lx1, ly1), (lx1 - t * 1.15, ly1)], fill=col)
    if not mono:
        r = h * 0.21
        px, py = x1 - w * 0.01, y1 - h * 0.02
        d.ellipse([px - r - S * 0.012, py - r - S * 0.012, px + r + S * 0.012, py + r + S * 0.012], fill=bg if bg else CLEAR)
        d.ellipse([px - r, py - r, px + r, py + r], fill=YEL)
    return img.resize((size, size), Image.LANCZOS)

icon = logo(1024, bg=BLUE, scale=1.0)
icon.save(f'{OUT}/icon.png')
logo(1024, bg=None, scale=0.9).save(f'{OUT}/adaptive-icon.png')

# splash: ikon dengan sudut membulat
sp = logo(512, bg=BLUE, scale=1.0)
mask = Image.new('L', (512, 512), 0)
ImageDraw.Draw(mask).rounded_rectangle([0, 0, 511, 511], radius=120, fill=255)
sp.putalpha(mask)
sp.save(f'{OUT}/splash-icon.png')

logo(96, bg=None, scale=1.55, mono=True).save(f'{OUT}/notif-icon.png')

# ---------------- suara ----------------
SR = 22050

def save_wav(path, x):
    x = np.clip(x, -1, 1)
    pcm = (x * 32767).astype('<i2')
    with wave.open(path, 'wb') as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())

def env_ad(n, a=0.005, decay=6.0):
    t = np.arange(n) / SR
    return np.minimum(1, t / a) * np.exp(-decay * t)

def ding():
    n = int(0.7 * SR); t = np.arange(n) / SR
    x = (np.sin(2 * np.pi * 1318.5 * t) + 0.45 * np.sin(2 * np.pi * 2637 * t) + 0.2 * np.sin(2 * np.pi * 3951 * t)) * env_ad(n, decay=6.5)
    return x * 0.4

def pop():
    n = int(0.16 * SR); t = np.arange(n) / SR
    f = 160 + 700 * np.exp(-t * 28)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * env_ad(n, a=0.002, decay=22) * 0.7

def kring():
    out = np.zeros(int(1.0 * SR))
    for start, f in [(0.0, 880), (0.22, 1175), (0.5, 880), (0.72, 1175)]:
        n = int(0.18 * SR); t = np.arange(n) / SR
        seg = (np.sin(2 * np.pi * f * t) + 0.3 * np.sin(2 * np.pi * 2 * f * t)) * env_ad(n, a=0.004, decay=9)
        i = int(start * SR)
        out[i:i + n] += seg
    return out * 0.4

save_wav(f'{OUT}/sounds/ding.wav', ding())
save_wav(f'{OUT}/sounds/pop.wav', pop())
save_wav(f'{OUT}/sounds/kring.wav', kring())

# ---------------- musik latar (loop 16 detik) ----------------
def midi(n):
    return 440.0 * 2 ** ((n - 69) / 12)

def pad(freqs, dur, atk, rel, trem=0.0):
    n = int(dur * SR); t = np.arange(n) / SR
    x = np.zeros(n)
    for f in freqs:
        for det, amp in ((0.0, 1.0), (0.6, 0.5), (-0.5, 0.5)):
            x += amp * np.sin(2 * np.pi * (f + det) * t + f)
        x += 0.15 * np.sin(2 * np.pi * 2 * f * t)
    env = np.minimum(1, t / atk) * np.minimum(1, (dur - t) / rel)
    if trem:
        env = env * (0.75 + 0.25 * np.sin(2 * np.pi * trem * t))
    return x * env / len(freqs)

def pluck(f, dur=1.2):
    n = int(dur * SR); t = np.arange(n) / SR
    return (np.sin(2 * np.pi * f * t) + 0.3 * np.sin(2 * np.pi * 2 * f * t)) * np.exp(-4.5 * t) * np.minimum(1, t / 0.004)

def build(chords, bar, step=None, pattern=None, atk=1.0, rel=1.2, trem=0.0, pl=0.5, gain=0.5):
    n = int(bar * len(chords) * SR)
    mix = np.zeros(n)
    def add(sig, start):
        idx = (int(start * SR) + np.arange(len(sig))) % n   # wrap biar loopnya mulus
        np.add.at(mix, idx, sig)
    for i, ch in enumerate(chords):
        add(pad([midi(m) for m in ch], bar + rel, atk, rel, trem), i * bar)
        if step:
            for b in range(int(bar / step)):
                note = ch[pattern[b % len(pattern)] % len(ch)] + 12 + (12 if (b % 8) == 7 else 0)
                add(pluck(midi(note)) * pl, i * bar + b * step)
    return mix / np.max(np.abs(mix)) * gain

santai = build([[48, 52, 55, 59], [45, 52, 55, 60], [41, 48, 52, 57], [43, 50, 52, 59]], 4, step=0.5, pattern=[0, 2, 1, 3, 2, 1, 3, 2], atk=1.0, rel=1.2, pl=0.45)
malam = build([[45, 52, 57, 60], [41, 48, 52, 57], [48, 55, 60, 64], [47, 50, 55, 62]], 4, atk=1.6, rel=1.6, trem=0.25, gain=0.45)
semangat = build([[48, 55, 60, 64], [43, 50, 55, 59], [45, 52, 57, 60], [41, 48, 53, 57]], 4, step=0.25, pattern=[0, 1, 2, 3, 2, 1, 3, 2], atk=0.3, rel=0.6, pl=0.5)
save_wav(f'{OUT}/music/santai.wav', santai)
save_wav(f'{OUT}/music/malam.wav', malam)
save_wav(f'{OUT}/music/semangat.wav', semangat)
print('beres')
