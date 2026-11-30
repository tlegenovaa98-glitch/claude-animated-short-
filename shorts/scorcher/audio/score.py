# Score + SFX + mix for "Башня-жарилка". Uses the bridge short's dsp.py / instruments.py.
# usage: python audio/score.py <cues.json> <voice.wav|-> <out_dir>
# Music: an original sneaky pizzicato + glockenspiel tune at 112 bpm (grey bars thin out, Vegas adds brass), ducked under the voice.
import json, sys, os, subprocess
import numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "lib"))
from dsp import SR, ns, rng, lp, hp, bp, place, fades, pan, colored, write_wav, read_wav, integrated, st
import instruments as I

C = json.load(open(sys.argv[1])); VOICE = sys.argv[2]; OUT = sys.argv[3]
os.makedirs(OUT, exist_ok=True)
DUR = C["end"] + 8 / 30 + 0.05
N = ns(DUR)
R = rng(7)

# ---------------- music ----------------
BPM = 112; BEAT = 60 / BPM; BAR = 4 * BEAT
mus = np.zeros((2, N))
def put(x, t, g=1.0, p=0.0):
    if t < 0 or t >= DUR: return
    place(mus, pan(x, p) if x.ndim == 1 else x, t, g)
# A minor sneaky walk: bass line per bar (midi), melody motif (beat, midi, dur beats)
BASS = [[45, 52, 45, 52], [41, 48, 41, 48], [43, 50, 43, 50], [40, 47, 44, 47]]
MOTIF = [(0, 69, .5), (.5, 72, .5), (1, 76, 1), (2.5, 74, .5), (3, 72, .5), (3.5, 71, .5),
         (4, 69, .5), (4.5, 71, .5), (5, 72, 1), (6.5, 67, .5), (7, 68, .5), (7.5, 69, .5)]
nbars = int(DUR / BAR) + 1
grey0, grey1, vegas = C["s7"], C["s8"], C["s13"]
for b in range(nbars):
    t0 = b * BAR
    grey = grey0 - 0.2 <= t0 < grey1
    for k, m in enumerate(BASS[b % 4]):
        put(I.pluck(I.m2f(m), vel=0.75 if k % 2 == 0 else 0.55, r=R, dur=0.5, bright=0.35), t0 + k * BEAT, 0.9, -0.15)
    if not grey:
        for k in range(8):  # brushes on the off-beats
            if k % 2: put(I.brush(vel=0.35, r=R), t0 + k * BEAT / 2, 0.6, 0.25)
    if b % 2 == 0 and not grey:
        tr = 12 if t0 >= vegas else 0
        for (bt, m, d) in MOTIF:
            tt_ = t0 + bt * BEAT
            if tt_ < DUR: put(I.glock(I.m2f(m + tr), vel=0.55, r=R, dur=1.2), tt_, 0.55, 0.2)
    if grey:
        put(I.pad([I.m2f(57), I.m2f(60), I.m2f(64)], BAR, vel=0.35, r=R), t0, 0.5)
    if t0 >= vegas:
        for k, m in enumerate([57, 60, 64, 60]):
            put(I.brass(I.m2f(m - 12), BEAT * 0.9, vel=0.6, r=R, kind="tuba"), t0 + k * BEAT, 0.35, -0.1)


# ---------------- sfx ----------------
sfx = np.zeros((2, N))
def sp(x, t, g=1.0, p=0.0):
    if 0 <= t < DUR: place(sfx, pan(x, p), t, g)
def noise(d, r=R): return colored(ns(d), r, 0.0)
def env(n, a, r_):
    e = np.ones(n); na, nr = ns(a), ns(r_)
    e[:na] = np.linspace(0, 1, na); e[-nr:] *= np.linspace(1, 0, nr); return e
def sizzle(d): x = hp(noise(d), 3500) * (0.6 + 0.4 * np.abs(np.sin(np.arange(ns(d)) / SR * 37))); return x * env(len(x), 0.15, 0.4)
def whoosh(d=0.45): x = bp(noise(d), 500, 3000); e = np.sin(np.linspace(0, np.pi, len(x))) ** 2; return x * e
def click():
    x = bp(noise(0.06), 1500, 7000) * np.exp(-np.arange(ns(0.06)) / (SR * 0.008)); return x
def drip(f0=900):
    n = ns(0.18); tt_ = np.arange(n) / SR; f = f0 * (1 + 1.5 * np.exp(-tt_ / 0.03))
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt_ / 0.05)
def shimmer(d=1.0):
    x = np.zeros(ns(d))
    for k in range(10):
        g = I.glock(I.m2f(84 + [0, 3, 7, 10, 12][k % 5]), vel=0.3, r=R, dur=0.5)
        i = ns(k * d / 12); x[i:i + len(g)] += g[: len(x) - i]
    return x
def thud(): n = ns(0.3); return lp(noise(0.3), 180) * np.exp(-np.arange(n) / (SR * 0.06)) * 3
def rain(d): return bp(noise(d), 1500, 9000) * 0.5
def bus(d): tt_ = np.arange(ns(d)) / SR; return lp(noise(d), 300) * 1.5 + 0.15 * np.sin(2 * np.pi * 55 * tt_)
def babble(d):
    x = bp(noise(d), 300, 2500); m = lp(R.standard_normal(ns(d)), 6); return x * (0.5 + np.clip(m * 4, 0, 1))
def engine(d): tt_ = np.arange(ns(d)) / SR; return (lp(noise(d), 200) * 2 + 0.3 * np.sin(2 * np.pi * (40 + 10 * np.exp(-tt_)) * tt_)) * np.linspace(1, 0, ns(d)) ** 0.5

sp(shimmer(1.2), C["s0"], 0.25, 0.1); sp(sizzle(3.0), 0.2, 0.25); sp(drip(700), C["rasplavil"], 0.4)
sp(whoosh(0.5), C["s1"] - 0.25, 0.5)
sp(bus(5.5), C["s1"] + 0.3, 0.25, 0.4)
sp(engine(2.0), C["s2"], 0.6, -0.3); sp(thud(), C["s2"] + 2.6, 0.4)  # car door
for k, w in enumerate(["zerkalo", "znachok", "bok"]): sp(drip(900 - 120 * k), C[w] - 0.03, 0.5); sp(whoosh(0.25), C[w] - 0.12, 0.25)
sp(sizzle(2.0), C["zerkalo"], 0.15)
sp(babble(C["s5"] - C["s4"] + 0.3), C["s4"], 0.18)
for k in range(9): sp(click(), C["s4"] + 0.25 + k * 0.23 + 0.05 * (k % 3), 0.5, (k % 3 - 1) * 0.4)
sp(drip(500), C["yaichnitsu"] - 0.95, 0.4); sp(sizzle(3.2), C["yaichnitsu"] - 0.9, 0.55)
sp(whoosh(0.4), C["zharilkoy"] - 0.3, 0.6); sp(shimmer(1.0), C["zharilkoy"], 0.3)
sp(rain(C["s8"] - C["s7"] + 0.3), C["s7"], 0.35)
sp(shimmer(1.2), C["bylo"] - 0.3, 0.3)
sp(shimmer(1.5), C["s9"] + 0.3, 0.25); sp(sizzle(1.5), C["parkovku"] - 0.5, 0.2)
sp(sizzle(1.5), C["dymitsya"] - 0.4, 0.3)
for k in range(10): sp(thud() * 0.5, C["kozyrek"] - 1.1 + k * 0.2, 0.3)
sp(whoosh(0.6), C["s13"] - 0.3, 0.5); sp(sizzle(2.5), C["vegas"] - 0.5, 0.3); sp(drip(1200), C["bassein"], 0.5)

# ---------------- mix ----------------
def norm_lufs(x, target):
    l = integrated(x); return x * 10 ** ((target - l) / 20) if np.isfinite(l) else x
if VOICE != "-":
    v = st(read_wav(VOICE)[0])[:, :N]; v = np.pad(v, ((0, 0), (0, N - v.shape[1])))
    v = norm_lufs(v, -16.0)
    # duck music/sfx under speech (short-term envelope)
    e = np.abs(v[0]); k = ns(0.12)
    sm = np.convolve(e, np.ones(k) / k, "same"); speaking = sm > 0.02
    duck = np.where(speaking, 10 ** (-7 / 20), 1.0); duck = np.convolve(duck, np.ones(ns(0.15)) / ns(0.15), "same")[None, :]
else:
    v = np.zeros((2, N)); duck = 1.0
m = norm_lufs(mus, -26.0) * 10 ** (3 / 20)   # user rule: music +3 dB
s = norm_lufs(sfx, -26.0) * 10 ** (-6 / 20)  # user rule: SFX -6 dB
mix = v + (m + s) * duck
mix = norm_lufs(mix, -14.0)
peak = np.max(np.abs(mix)); mix = mix / max(1.0, peak / 0.95)
write_wav(os.path.join(OUT, "mix.wav"), mix)
write_wav(os.path.join(OUT, "music.wav"), m); write_wav(os.path.join(OUT, "sfx.wav"), s)
print("mix", round(integrated(mix), 1), "LUFS", round(DUR, 2), "s")
