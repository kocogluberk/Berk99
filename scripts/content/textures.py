#!/usr/bin/env python3
"""Arcyra yüksek çözünürlüklü PBR doku paketi üreticisi (yalnız numpy + Pillow).

Her malzeme için döşenebilir (dikişsiz) albedo (sRGB), normal (OpenGL +Y), pürüz (gri) ve isteğe bağlı
oyuk gölgesi (AO) haritası üretir. Bütün gürültüler periyodiktir (FFT ile süzülmüş beyaz gürültü, sarmalı
hücre gürültüsü, tam sayı periyotlu desenler); normal haritası yükseklik alanından sarmalı Sobel ile türetilir.
Ölçüler metre cinsindendir: doku bir tekrarda `tile_m` metre kaplar, çözünürlükten bağımsız aynı görünür.

Kullanım:
  python3 -I scripts/content/textures.py --out content/textures [--size 2048] [--only floor/oak] [--jobs 3]

Çıktı: <out>/<grup>/<ad>/{albedo,normal,rough,ao}.jpg ve <out>/index.json
  index.json = { <grup>: { <ad>: { albedo, normal, rough, ao?, size, tile_m, ver } } }  (yollar content/ köküne göre)
Artımlı: dosyalar varsa ve index'teki sürüm (ver) ile boyut aynıysa malzeme atlanır.
"""
import argparse
import json
import math
import os
import sys
import time
import zlib
from multiprocessing import Pool

import numpy as np
from PIL import Image, ImageFile

ImageFile.MAXBLOCK = 1 << 26  # büyük JPEG'de optimize kodlama tamponu yetmesin diye

VER = 2  # üretici sürümü: desen değişince artır (eski dosyalar yeniden üretilir)
F = np.float32


# ====================================================================== temel araçlar


class Ctx:
    """Bir malzemenin üretim bağlamı: N piksel = tile metre, sabit tohumlu rastgele üreteç."""

    def __init__(self, N, tile, seed):
        self.N = N
        self.tile = tile
        self.px = tile / N  # piksel başına metre
        self.rng = np.random.default_rng(seed)
        self.fy = np.fft.fftfreq(N, d=self.px).astype(F)[:, None]  # devir / m
        self.fx = np.fft.rfftfreq(N, d=self.px).astype(F)[None, :]
        c = (np.arange(N, dtype=F) + 0.5) * self.px
        self.x = c[None, :]  # m (satır vektörü)
        self.y = c[:, None]  # m (sütun vektörü)

    # --- periyodik gürültü
    def noise(self, lo, hi, beta=1.0, ax=1.0, ay=1.0, rot=0.0):
        """Bant sınırlı periyodik gürültü: dalga boyu hi (en iri) … lo (en ince) metre, ortalama 0, std 1.
        ax > 1: x yönünde uzamış desen (lif); rot: desen yönü (radyan)."""
        w = self.rng.standard_normal((self.N, self.N), dtype=F)
        W = np.fft.rfft2(w)
        fx, fy = self.fx, self.fy
        if rot:
            cr, sr = math.cos(rot), math.sin(rot)
            fx, fy = fx * cr + fy * sr, -fx * sr + fy * cr
        f = np.sqrt((fx * ax) ** 2 + (fy * ay) ** 2)
        flo = 1.0 / hi
        fhi = 1.0 / max(lo, 1e-9)
        amp = np.maximum(f, flo * 0.5) ** (-beta) * (1 - np.exp(-((f / flo) ** 2))) * np.exp(-((f / fhi) ** 2))
        amp[0, 0] = 0
        out = np.fft.irfft2(W * amp.astype(np.complex64), s=(self.N, self.N)).astype(F)
        s = out.std()
        return out / s if s > 0 else out

    def blur(self, a, sigma):
        """Periyodik Gauss bulanıklaştırma (sigma metre)."""
        if sigma <= 0:
            return a
        g = np.exp(-2 * (math.pi * sigma) ** 2 * (self.fx**2 + self.fy**2)).astype(F)
        return np.fft.irfft2(np.fft.rfft2(a) * g, s=a.shape).astype(F)

    def cells(self, nx, ny=None, jitter=0.85):
        """Sarmalı hücre (Voronoi) gürültüsü, nx × ny hücre: (F1, F2 metre, hücre kimliği, hücre merkezine göre dx, dy)."""
        ny = ny or nx
        N = self.N
        cw, ch = N / nx, N / ny
        jx = self.rng.random((ny, nx)).astype(F) * jitter + (1 - jitter) / 2
        jy = self.rng.random((ny, nx)).astype(F) * jitter + (1 - jitter) / 2
        xs = np.arange(N, dtype=F) + 0.5
        ci = np.floor(xs / cw).astype(np.int32)
        cj = np.floor(xs / ch).astype(np.int32)
        F1 = np.full((N, N), np.inf, F)
        F2 = np.full((N, N), np.inf, F)
        ID = np.zeros((N, N), np.int32)
        DX = np.zeros((N, N), F)
        DY = np.zeros((N, N), F)
        for dj in (-1, 0, 1):
            jj = cj + dj
            jm = (jj % ny)[:, None]
            for di in (-1, 0, 1):
                ii = ci + di
                im = (ii % nx)[None, :]
                px_ = (ii[None, :] + jx[jm, im]) * cw
                py_ = (jj[:, None] + jy[jm, im]) * ch
                dx = xs[None, :] - px_
                dy = xs[:, None] - py_
                d = np.sqrt(dx * dx + dy * dy)
                closer = d < F1
                F2 = np.where(closer, F1, np.minimum(F2, d))
                F1 = np.where(closer, d, F1)
                ID = np.where(closer, jm * nx + im, ID)
                DX = np.where(closer, dx, DX)
                DY = np.where(closer, dy, DY)
        p = self.px
        return F1 * p, F2 * p, ID, DX * p, DY * p


def sstep(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def hexc(h):
    h = h.lstrip('#')
    return np.array([int(h[i : i + 2], 16) / 255 for i in (0, 2, 4)], F)


def mix(a, b, t):
    """a, b: renk (3,) ya da (…,3); t: (…) karışım."""
    t = np.asarray(t, F)[..., None]
    return a * (1 - t) + b * t


def shade(col, k):
    """Renk × parlaklık çarpanı (k: N×N)."""
    return col * np.asarray(k, F)[..., None]


def frac(x):
    return x - np.floor(x)


def normal_map(h, px, strength=1.0):
    """Yükseklik (m) → teğet uzayı normal (OpenGL: yeşil yukarı). Sarmalı Sobel."""
    def r(a, dy, dx):
        return np.roll(np.roll(a, dy, 0), dx, 1)

    gx = (r(h, 1, -1) + 2 * r(h, 0, -1) + r(h, -1, -1) - r(h, 1, 1) - 2 * r(h, 0, 1) - r(h, -1, 1)) / (8 * px)
    gy = (r(h, -1, 1) + 2 * r(h, -1, 0) + r(h, -1, -1) - r(h, 1, 1) - 2 * r(h, 1, 0) - r(h, 1, -1)) / (8 * px)
    gx *= strength
    gy *= strength
    # satırlar aşağı iner, v yukarı çıkar: dh/dv = -gy
    n = np.stack([-gx, gy, np.ones_like(gx)], -1)
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    return n * 0.5 + 0.5


def cavity(c, h, radius, k):
    """Yükseklikten oyuk gölgesi: çevresinden alçak yerler kararır (1 = açık)."""
    d = c.blur(h, radius) - h
    return np.clip(1 - np.maximum(d, 0) * k, 0, 1)


# ====================================================================== desen yapı taşları


def plank_layout(c, rows, plen, jit=0.35, ends=True):
    """Tahta dizilimi: satır başına rastgele kaymalı, toplamı tam bir tekrar olan tahta boyları.
    Dönüş: (pid, lx, ly, L, W) — tahta kimliği, tahta içi x/y (m), tahta boyu, genişliği."""
    N, T = c.N, c.tile
    W = T / rows
    yi = np.arange(N)
    row = np.minimum((yi * rows) // N, rows - 1)
    ly = ((yi + 0.5) * c.px - row * W).astype(F)
    xm = ((np.arange(N) + 0.5) * c.px).astype(F)
    pid = np.zeros((N, N), np.int32)
    lx = np.zeros((N, N), F)
    L = np.zeros((N, N), F)
    k = max(1, round(T / plen)) if ends else 1
    for r in range(rows):
        sel = row == r
        lens = c.rng.uniform(1 - jit, 1 + jit, k) if k > 1 else np.ones(1)
        lens = lens / lens.sum() * T
        cum = np.concatenate([[0], np.cumsum(lens)[:-1]])
        off = c.rng.uniform(0, T) if ends else 0.0
        rel = (xm - off) % T
        idx = np.clip(np.searchsorted(cum, rel, 'right') - 1, 0, k - 1)
        pid[sel] = (r * 64 + idx)[None, :]
        lx[sel] = (rel - cum[idx])[None, :]
        L[sel] = lens[idx][None, :]
    return pid, lx, np.broadcast_to(ly[:, None], (N, N)).astype(F), L, F(W)


def wood(c, p):
    """Ahşap tahta zemin / lambri: yıllık halkalar (katedral deseni), lif, gözenek, budak, tahta derzi."""
    N, px = c.N, c.px
    pid, lx, ly, L, W = plank_layout(c, p['rows'], p.get('plen', 0.7), ends=p.get('ends', True))
    nP = int(pid.max()) + 1
    rr = c.rng
    tone = rr.normal(0, 1, nP).astype(F)
    hue = rr.normal(0, 1, nP).astype(F)
    cen = rr.uniform(-0.8, 1.8, nP).astype(F) * W
    d0 = rr.uniform(0.01, 0.09, nP).astype(F)
    slope = (rr.uniform(-0.035, 0.035, nP) if p.get('ends', True) else np.zeros(nP)).astype(F)
    ringf = (p.get('ringf', 250) * rr.uniform(0.75, 1.3, nP)).astype(F)
    # budak: tahta başına en çok bir tane
    has_k = rr.random(nP) < p.get('knots', 0.15)
    kx = (rr.random(nP) * 0.8 + 0.1).astype(F)
    ky = (rr.random(nP) * 0.6 + 0.2).astype(F) * W
    kr = np.where(has_k, rr.uniform(0.004, 0.012, nP), 0).astype(F)

    warp = c.noise(0.01, 0.6, 1.2, ax=6)
    warp2 = c.noise(0.006, 0.08, 1.2, ax=10)
    kxx = kx[pid] * L
    dkx = (lx - kxx) / 1.7
    dky = ly - ky[pid]
    dk = np.sqrt(dkx**2 + dky**2)
    krr = kr[pid]
    kinf = np.where(krr > 0, np.exp(-((dk / np.maximum(krr * 2.6, 1e-6)) ** 2)), 0).astype(F)
    depth = d0[pid] + slope[pid] * lx + 0.0025 * warp + kinf * 0.012
    rad = np.sqrt((ly - cen[pid]) ** 2 + depth**2)
    t = frac(rad * ringf[pid] + 0.07 * warp2 + kinf * 2.5)
    late = sstep(0.5, 0.9, t) * (1 - sstep(0.93, 1.0, t))
    late = late * p.get('ringc', 1.0)
    fiber = c.noise(px * 1.2, 0.006, 0.6, ax=30)
    streak = c.noise(0.004, 0.25, 1.0, ax=12)
    pores = sstep(p.get('pore_t', 2.0), p.get('pore_t', 2.0) + 0.6, c.noise(px, 0.002, 0.3, ax=14)) * p.get('pores', 0.6)
    pores *= 1 - 0.5 * late
    knot = np.where(krr > 0, sstep(1.0, 0.55, dk / np.maximum(krr, 1e-6)), 0).astype(F)

    e, l = hexc(p['early']), hexc(p['late'])
    col = mix(e, l, np.clip(late + 0.18 * streak, 0, 1))
    k = 1 + p.get('tone', 0.06) * np.clip(tone[pid], -1.8, 1.8) + 0.025 * fiber + 0.04 * streak * p.get('streak', 1.0)
    col = shade(col, k)
    huev = (p.get('hue', 0.012) * np.clip(hue[pid], -1.5, 1.5))[..., None] * np.array([1, 0.35, -0.5], F)
    col = col + huev
    col = mix(col, hexc(p.get('pore_col', p['late'])) * 0.8, np.clip(pores, 0, 1) * 0.7)
    col = mix(col, hexc(p.get('knot_col', '#3a2415')), knot * 0.85)
    # derz: tahta kenarına uzaklık
    if p.get('ends', True):
        de = np.minimum(np.minimum(lx, L - lx), np.minimum(ly, W - ly))
    else:
        de = np.minimum(ly, W - ly)
    bw = p.get('bevel', 0.0015)
    bev = 1 - sstep(0, bw, de)
    seam = 1 - sstep(0, max(px * 0.8, 0.0003), de)
    col = mix(col, hexc(p.get('seam_col', '#2a1a10')), seam * 0.75)
    col = shade(col, 1 - 0.12 * bev)

    h = (-0.00004 * late + 0.000015 * fiber - 0.00012 * pores - p.get('bevel_d', 0.0008) * bev ** 1.5 + kinf * 0.00005).astype(F)
    rough = p.get('rough', 0.38) + 0.12 * pores + 0.02 * fiber + 0.04 * late + 0.35 * seam - 0.05 * knot
    ao = np.clip(1 - 0.55 * seam - 0.25 * bev - 0.15 * pores, 0, 1) * cavity(c, h, 0.002, 400)
    return dict(albedo=col, height=h, rough=rough, ao=ao)


def grid_tiles(c, nx, ny, grout, bevel=0.002, jitter_px=0):
    """Karo ızgarası: (tile_id, de: kenara uzaklık m, u, v: karo içi m, cw, ch)."""
    N = c.N
    cw, ch = c.tile / nx, c.tile / ny
    u = (c.x / cw)
    v = (c.y / ch)
    i = np.floor(u).astype(np.int32)
    j = np.floor(v).astype(np.int32)
    fu = (u - i) * cw
    fv = (v - j) * ch
    de = np.minimum(np.minimum(fu, cw - fu), np.minimum(fv, ch - fv))
    tid = (j % ny) * nx + (i % nx)
    shape = (N, N)
    return np.broadcast_to(tid, shape), np.broadcast_to(de, shape).astype(F), np.broadcast_to(fu, shape), np.broadcast_to(fv, shape), cw, ch


def ceramic(c, p):
    """Seramik / porselen / mermer / terrakota karo: derz, karo başına renk farkı, sır dalgası, damar."""
    nx = p['n']
    tid, de, fu, fv, cw, ch = grid_tiles(c, nx, p.get('ny', nx), p['grout'])
    rr = c.rng
    nT = nx * p.get('ny', nx)
    tv = rr.normal(0, 1, nT).astype(F)
    tilt_x = rr.normal(0, 1, nT).astype(F) * 0.0002
    tilt_y = rr.normal(0, 1, nT).astype(F) * 0.0002
    base = hexc(p['color'])
    k = 1 + p.get('var', 0.03) * tv[tid]
    mott = c.noise(0.004, 0.3, 1.2)
    k = k + p.get('mott', 0.02) * mott
    col = shade(np.broadcast_to(base, de.shape + (3,)), k)
    kind = p.get('kind', 'glaze')
    vein = np.zeros_like(de)
    if p.get('veins', 0) > 0:
        # karo başına kaydırılmış damar alanı (her karo ayrı damar)
        n1 = c.noise(0.08, 2.0, 2.4)
        wv = np.sin(2 * math.pi * (3 * c.x + c.y) / c.tile + 1.3 * n1)  # akan, çapraz damar (periyodik)
        sh = rr.integers(0, c.N, (nT, 2))
        yy = (np.arange(c.N)[:, None] + sh[tid, 0]) % c.N
        xx = (np.arange(c.N)[None, :] + sh[tid, 1]) % c.N
        f = np.broadcast_to(wv, n1.shape)[yy, xx]
        vein = np.exp(-((f / p.get('vein_w', 0.06)) ** 2))
        fine = np.sin(2 * math.pi * (-3 * c.x + 5 * c.y) / c.tile + 1.0 * c.noise(0.06, 1.5, 2.4))
        vein = np.maximum(vein, 0.4 * np.exp(-((np.broadcast_to(fine, n1.shape)[yy, xx] / 0.025) ** 2)))
        vein *= p['veins']
        col = mix(col, hexc(p.get('vein_col', '#8b8a86')), vein)
        cloud = c.noise(0.02, 0.6, 1.2)[yy, xx]
        col = shade(col, 1 + 0.025 * cloud)
    if p.get('speck', 0) > 0:
        sp = c.noise(c.px, 0.002, 0.2)
        col = mix(col, hexc(p.get('speck_col', '#ffffff')), sstep(1.6, 2.4, sp) * p['speck'])
        col = mix(col, hexc(p.get('speck_col2', '#000000')), sstep(1.8, 2.6, -sp) * p['speck'])
    pits = 0
    if kind == 'clay':
        cl = c.noise(0.002, 0.08, 1.0)
        col = shade(col, 1 + 0.06 * cl)
        pits = sstep(2.2, 2.8, c.noise(c.px, 0.0015, 0.2))
        col = shade(col, 1 - 0.25 * pits)
        edge = 1 - sstep(0.0, 0.03, de)
        col = shade(col, 1 - 0.08 * edge)
    g = p['grout'] / 2
    bev = p.get('bevel', 0.0015)
    gm = 1 - sstep(g - c.px * 0.5, g + c.px * 0.5, de)
    edge = 1 - sstep(g, g + bev, de)
    gn = c.noise(c.px, 0.003, 0.5)
    gcol = shade(np.broadcast_to(hexc(p['grout_col']), de.shape + (3,)), 1 + 0.08 * gn)
    col = mix(col, gcol, gm)
    col = shade(col, 1 - 0.1 * edge * (1 - gm))
    wave = c.noise(0.02, 0.4, 1.5)
    h = (tilt_x[tid] * (fu - cw / 2) / cw + tilt_y[tid] * (fv - ch / 2) / ch + 0.00003 * wave).astype(F)
    if kind == 'clay':
        h = h + 0.0001 * c.noise(0.0008, 0.02, 0.8) - 0.0004 * pits
    h = h - 0.0012 * np.sqrt(np.clip(edge, 0, 1)) - 0.002 * gm + 0.0001 * gn * gm
    rough = p['rough'] + 0.03 * mott + (0.9 - p['rough']) * gm + 0.15 * vein * p.get('vein_rough', 0)
    if kind == 'clay':
        rough = rough + 0.1 * pits
    ao = np.clip(1 - 0.45 * gm - 0.2 * edge, 0, 1) * cavity(c, h, 0.003, 300)
    return dict(albedo=col, height=h, rough=rough, ao=ao)


def concrete(c, p):
    """Beton: büyük ölçekli leke, kum taneleri, gözenek, kenarı yuvarlak derz kesiği (isteğe bağlı)."""
    base = hexc(p['color'])
    a = c.noise(0.15, 3.0, 1.4)
    b = c.noise(0.01, 0.2, 1.1)
    s = c.noise(c.px, 0.002, 0.3)
    col = shade(np.broadcast_to(base, a.shape + (3,)), 1 + 0.05 * a + 0.035 * b + 0.03 * s)
    # sıcak/soğuk ton lekeleri
    tint = c.noise(0.2, 2.0, 1.3)
    col = col + (0.005 * tint)[..., None] * np.array([1, 0.5, -0.4], F)
    agg = sstep(1.5, 2.3, c.noise(0.002, 0.012, 0.6))
    col = mix(col, base * 1.15, agg * p.get('agg', 0.4))
    pore_n = c.noise(c.px * 0.8, 0.0025, 0.2)
    pores = sstep(2.4, 3.0, pore_n) * p.get('pores', 1.0)
    col = shade(col, 1 - 0.45 * pores)
    stain = sstep(1.2, 2.2, c.noise(0.05, 1.0, 1.4)) * p.get('stain', 0.5)
    col = shade(col, 1 - 0.12 * stain)
    h = (0.00025 * b + 0.00006 * s - 0.0008 * pores + 0.0001 * agg).astype(F)
    rough = p['rough'] + 0.05 * b + 0.1 * pores - 0.08 * stain * p.get('stain_gloss', 0) + 0.03 * s
    if p.get('joint'):
        d = np.minimum(np.minimum(c.x, c.tile - c.x), np.minimum(c.y, c.tile - c.y))
        d = np.broadcast_to(d, a.shape)
        jw = 0.003
        jm = 1 - sstep(jw, jw + c.px, d)
        col = mix(col, base * 0.35, jm)
        h = h - 0.004 * jm
        rough = rough + 0.3 * jm
    if p.get('broom'):
        br = c.noise(c.px, 0.004, 0.5, ay=25)  # x yönünde süpürge çizgileri (y'ye dik)
        h = h + 0.00025 * br
        col = shade(col, 1 + 0.02 * br)
    ao = cavity(c, h, 0.002, 600)
    return dict(albedo=col, height=h, rough=rough, ao=ao)


def carpet(c, p):
    """Halıfleks: ilmek sıraları (tufting), ilmek başına iplik tonu, ince lif."""
    g = p.get('gauge', 0.0026)
    nx = max(1, round(c.tile / g))
    ny = max(1, round(c.tile / (g * 1.15)))
    u = c.x / (c.tile / nx)
    v = c.y / (c.tile / ny)
    shift = (np.floor(v) % 2) * 0.5
    uu = u + shift
    iu = np.floor(uu).astype(np.int32) % nx
    iv = np.floor(v).astype(np.int32) % ny
    lid = iv * nx + iu
    loop = (np.sin(math.pi * frac(uu)) * np.sin(math.pi * frac(v))) ** 0.7
    rr = c.rng
    tones = rr.normal(0, 1, nx * ny).astype(F)
    pal = [hexc(x) for x in p['yarns']]
    pick = rr.integers(0, len(pal), nx * ny)
    pal_a = np.stack(pal)
    col = pal_a[pick[lid]]
    fib = c.noise(c.px * 0.8, 0.002, 0.4, ax=3, rot=0.6)
    big = c.noise(0.05, 1.0, 1.2)
    col = shade(col, (1 + 0.05 * tones[lid]) * (0.72 + 0.28 * loop) * (1 + 0.04 * fib + 0.025 * big))
    h = (0.0018 * loop + 0.00015 * fib).astype(F)
    rough = 0.93 + 0.04 * fib
    ao = np.clip(0.55 + 0.45 * loop, 0, 1)
    return dict(albedo=col, height=h, rough=rough, ao=ao, nstr=0.6)


def plaster(c, p):
    """Sıva / boya (boyanabilir: açık gri, renk uygulamada çarpılır): yumuşak dalga, serpme sıva tepecikleri."""
    base = hexc(p['color'])
    lo = c.noise(0.1, 1.5, 1.4)
    blobs = c.noise(0.0015, 0.03, 0.9)
    knock = sstep(0.4, 1.1, blobs)
    sand = c.noise(c.px, 0.0012, 0.2)
    col = shade(np.broadcast_to(base, lo.shape + (3,)), 1 + 0.012 * lo + 0.012 * knock + 0.01 * sand)
    h = (0.0006 * knock + 0.00004 * sand + 0.0002 * lo).astype(F)
    rough = p.get('rough', 0.9) - 0.06 * knock + 0.03 * sand
    return dict(albedo=col, height=h, rough=rough, ao=None)


def brick(c, p):
    """Tuğla duvar: yarım kaydırmalı sıralar, harç, tuğla başına ton, kırık kenar."""
    nx, ny = p['nx'], p['ny']
    cw, ch = c.tile / nx, c.tile / ny
    v = c.y / ch
    row = np.floor(v).astype(np.int32)
    shift = (row % 2) * 0.5
    u = c.x / cw + shift
    i = np.floor(u).astype(np.int32)
    fu = (u - i) * cw
    fv = (v - row) * ch
    N = c.N
    bid = np.broadcast_to((row % ny) * nx + (i % nx), (N, N))
    rough_edge = c.noise(0.004, 0.05, 1.1) * 0.0008
    de = np.minimum(np.minimum(fu, cw - fu), np.minimum(fv, ch - fv)) + rough_edge
    m = p['mortar'] / 2
    rr = c.rng
    nb = nx * ny
    pal = np.stack([hexc(x) for x in p['colors']])
    bc = pal[rr.integers(0, len(pal), nb)]
    bt = rr.normal(0, 1, nb).astype(F)
    col = bc[bid] * (1 + 0.07 * bt[bid])[..., None]
    sp = c.noise(0.001, 0.03, 0.9)
    col = shade(col, 1 + 0.07 * sp)
    burn = sstep(1.0, 2.0, c.noise(0.01, 0.12, 1.0))
    col = shade(col, 1 - 0.18 * burn)
    mm = 1 - sstep(m - c.px, m + c.px, de)
    mcol = shade(np.broadcast_to(hexc(p['mortar_col']), mm.shape + (3,)), 1 + 0.08 * c.noise(c.px, 0.004, 0.4))
    col = mix(col, mcol, mm)
    edge = 1 - sstep(m, m + 0.004, de)
    h = (0.0004 * sp - 0.006 * mm - 0.002 * edge * (1 - mm)).astype(F)
    h = h + 0.0002 * c.noise(c.px, 0.003, 0.4)
    rough = 0.85 + 0.05 * sp + 0.05 * mm
    ao = np.clip(1 - 0.5 * mm - 0.2 * edge, 0, 1) * cavity(c, h, 0.004, 120)
    return dict(albedo=col, height=h, rough=rough, ao=ao)


def table(c, p):
    """Tezgâh masası: antistatik mat yüzey (ince tanecik) + uygulamadaki noktalı CAD ızgarası (0,5 birim)."""
    unit = 0.00508
    pebble = c.noise(0.00008, 0.0006, 0.8)
    mott = c.noise(0.003, 0.08, 1.2)
    h = (0.000012 * pebble + 0.000004 * mott).astype(F)
    rough = 0.9 + 0.04 * pebble
    out = {}
    hu = unit / 2
    gx = c.x / hu - 0.5
    gy = c.y / hu - 0.5
    ix = np.round(gx)
    iy = np.round(gy)
    d = np.sqrt((gx - ix) ** 2 + (gy - iy) ** 2) * hu  # m
    major = ((ix.astype(np.int64) % 2 == 0) & (iy.astype(np.int64) % 2 == 0))
    r = np.where(major, 1.6, 1.1) / 64 * unit
    dot = 1 - sstep(r - c.px * 0.7, r + c.px * 0.7, d)
    for name, bg, dc, am, an in (
        ('dark', '#161a36', '#c8cdff', 0.18, 0.08),
        ('light', '#f5f5fc', '#1e1b4b', 0.22, 0.10),
    ):
        col = shade(np.broadcast_to(hexc(bg), h.shape + (3,)), 1 + 0.03 * mott + 0.015 * pebble)
        a = np.where(major, am, an) * dot
        out[name] = mix(col, hexc(dc), a)
    rough = rough - 0.15 * dot
    return dict(albedo=out['dark'], variants=out, height=h, rough=rough, ao=None, nstr=1.0)


def cutting_mat(c, p):
    """Yeşil kesme matı: 1 cm ince, 5 cm kalın ızgara çizgisi; matlaştırılmış kendini onaran yüzey."""
    base = hexc('#2f6b45')
    ln = hexc('#d8eed9')
    g = c.noise(0.0002, 0.003, 0.6)
    col = shade(np.broadcast_to(base, g.shape + (3,)), 1 + 0.03 * g + 0.02 * c.noise(0.01, 0.2, 1.2))
    def lines(step, w):
        dx = np.abs(((c.x + step / 2) % step) - step / 2)
        dy = np.abs(((c.y + step / 2) % step) - step / 2)
        lx = 1 - sstep(w / 2 - c.px * 0.6, w / 2 + c.px * 0.6, dx)
        ly = 1 - sstep(w / 2 - c.px * 0.6, w / 2 + c.px * 0.6, dy)
        return np.maximum(lx, ly)
    l1 = lines(0.01, 0.00025)
    l5 = lines(0.05, 0.0006)
    ln_m = np.broadcast_to(np.maximum(l1 * 0.75, l5), g.shape)
    col = mix(col, ln, ln_m)
    # kesik izleri
    cuts = sstep(2.6, 3.2, np.abs(c.noise(c.px, 0.004, 0.3, ax=40, rot=0.3))) * 0.5
    col = shade(col, 1 - 0.12 * cuts)
    h = (0.000015 * g - 0.00004 * cuts).astype(F)
    rough = 0.62 + 0.05 * g - 0.08 * ln_m
    return dict(albedo=col, height=h, rough=rough, ao=None)


def rubber_mat(c, p):
    """Antistatik (ESD) kauçuk mat: homojen, ince damgalı doku, iletken lif benekleri."""
    base = hexc(p['color'])
    st = c.noise(0.0003, 0.002, 0.8)
    m = c.noise(0.02, 0.5, 1.3)
    col = shade(np.broadcast_to(base, st.shape + (3,)), 1 + 0.03 * st + 0.03 * m)
    fib = sstep(2.2, 2.8, c.noise(c.px, 0.003, 0.3, ax=8, rot=1.1))
    col = mix(col, base * 0.6, fib * 0.6)
    h = (0.00004 * st).astype(F)
    rough = 0.82 + 0.05 * st
    return dict(albedo=col, height=h, rough=rough, ao=None)


def leather(c, p):
    """Deri: hücresel tanecik (kırışık oluklar), hafif parlak tepecikler."""
    nx = max(2, round(c.tile / p.get('grain', 0.0018)))
    F1, F2, ID, _, _ = c.cells(nx)
    crease = 1 - sstep(0, 0.00035, F2 - F1)
    base = hexc(p['color'])
    t = c.rng.normal(0, 1, nx * nx).astype(F)
    m = c.noise(0.01, 0.3, 1.2)
    col = shade(np.broadcast_to(base, F1.shape + (3,)), (1 + 0.025 * t[ID] + 0.05 * m) * (1 - 0.12 * crease))
    h = (-0.00015 * crease - 0.00004 * (F1 / (c.tile / nx))).astype(F)
    rough = 0.5 + 0.2 * crease + 0.04 * m
    ao = np.clip(1 - 0.4 * crease, 0, 1)
    return dict(albedo=col, height=h, rough=rough, ao=ao)


def grass(c, p):
    """Çim: binlerce ince yaprak (tepeden bakış), yaprak başına ton, uçlar açık/kuru; arada toprak."""
    N, px = c.N, c.px
    soil = soil_like(c, '#4a3b28', 0.08)
    density = p.get('density', 17000)  # yaprak / m²
    nb = int(density * c.tile * c.tile)
    rr = c.rng
    cov = np.zeros(N * N, np.float64)
    acc = [np.zeros(N * N, np.float64) for _ in range(3)]
    hacc = np.zeros(N * N, np.float64)
    greens = np.stack([hexc(x) for x in p['greens']])
    dry = hexc(p.get('dry', '#b5a46a'))
    clump = c.noise(0.05, 0.8, 1.2)
    chunk = 20000
    for s0 in range(0, nb, chunk):
        n = min(chunk, nb - s0)
        x0 = rr.random(n) * c.tile
        y0 = rr.random(n) * c.tile
        # öbekleşme: seyrek yerlerdeki yaprakların bir kısmı atılır
        ci = np.clip((y0 / px).astype(int), 0, N - 1), np.clip((x0 / px).astype(int), 0, N - 1)
        keep = rr.random(n) < 0.55 + 0.25 * np.tanh(clump[ci])
        x0, y0 = x0[keep], y0[keep]
        n = len(x0)
        if n == 0:
            continue
        ang = rr.uniform(0, 2 * math.pi, n)
        ln = rr.uniform(0.015, 0.06, n)  # yatay izdüşüm uzunluğu
        wd = rr.uniform(0.0015, 0.004, n)
        gi = rr.integers(0, len(greens), n)
        isdry = rr.random(n) < p.get('dry_p', 0.08)
        bc = greens[gi] * rr.uniform(0.8, 1.15, (n, 1))
        bc = np.where(isdry[:, None], dry * rr.uniform(0.85, 1.1, (n, 1)), bc)
        S = max(2, int(math.ceil(0.06 / px)) + 1)
        t = np.linspace(0, 1, S)[None, :]
        ca, sa = np.cos(ang)[:, None], np.sin(ang)[:, None]
        for off in (-0.5, 0.0, 0.5):
            # yaprak eni: dik yönde kaydırılmış örnekler (uca doğru incelir)
            o = off * wd[:, None] * (1 - 0.8 * t)
            xs = x0[:, None] + ca * ln[:, None] * t - sa * o
            ys = y0[:, None] + sa * ln[:, None] * t + ca * o
            ix = np.floor(xs / px).astype(np.int64) % N
            iy = np.floor(ys / px).astype(np.int64) % N
            idx = (iy * N + ix).ravel()
            w = np.broadcast_to((0.3 + t) * (1.0 if off == 0 else 0.6), xs.shape).ravel()
            # ton: dipte koyu, uçta açık
            k = (0.55 + 0.6 * t)
            for ch in range(3):
                acc[ch] += np.bincount(idx, (w * np.broadcast_to(bc[:, ch : ch + 1] * k, xs.shape).ravel()), minlength=N * N)
            cov += np.bincount(idx, w, minlength=N * N)
            hacc += np.bincount(idx, w * np.broadcast_to(t, xs.shape).ravel(), minlength=N * N)
    cov = cov.reshape(N, N).astype(F)
    bl = np.stack([a.reshape(N, N) for a in acc], -1).astype(F) / np.maximum(cov, 1e-6)[..., None]
    hgt = (hacc.reshape(N, N) / np.maximum(cov, 1e-6)).astype(F)
    # piksel boyuna göre örtü (çözünürlükten bağımsız)
    cover = np.clip(1 - np.exp(-0.6 * cov), 0, 1)
    col = mix(soil['albedo'], bl, cover)
    col = shade(col, 1 + 0.05 * clump)
    h = (0.006 * cover * (0.5 + 0.5 * hgt) + soil['height'] * (1 - cover)).astype(F)
    h = c.blur(h, px * 0.5)
    rough = 0.8 + 0.12 * (1 - cover)
    ao = np.clip(0.45 + 0.55 * (cover * (0.4 + 0.6 * hgt)) + 0.2 * (1 - cover), 0, 1)
    return dict(albedo=col, height=h, rough=rough, ao=ao, nstr=0.35)


def soil_like(c, color, stones=0.1):
    base = hexc(color)
    a = c.noise(0.05, 1.5, 1.3)
    b = c.noise(0.003, 0.05, 1.0)
    f = c.noise(c.px, 0.002, 0.3)
    col = shade(np.broadcast_to(base, a.shape + (3,)), 1 + 0.12 * a + 0.08 * b + 0.06 * f)
    h = (0.003 * a + 0.0015 * b + 0.0002 * f).astype(F)
    return dict(albedo=col, height=h)


def dirt(c, p):
    """Toprak yol: nemli/kuru lekeler, topak, seyrek çakıl, ince çatlak."""
    s = soil_like(c, p['color'])
    col, h = s['albedo'], s['height']
    wet = sstep(0.6, 1.6, c.noise(0.1, 1.5, 1.3))
    col = shade(col, 1 - 0.22 * wet)
    nx = max(2, round(c.tile / 0.018))
    F1, F2, ID, _, _ = c.cells(nx)
    rr = c.rng
    on = rr.random(nx * nx) < p.get('stones', 0.07)
    sz = rr.uniform(0.002, 0.007, nx * nx).astype(F)
    st = on[ID] & (F1 < sz[ID])
    dome = np.where(st, np.sqrt(np.clip(1 - (F1 / sz[ID]) ** 2, 0, 1)), 0).astype(F)
    sc = np.stack([hexc(x) for x in ('#7f7466', '#93856f', '#6a6157', '#a29580')])
    stc = sc[rr.integers(0, 4, nx * nx)][ID]
    col = mix(col, stc * (0.7 + 0.3 * dome[..., None]), sstep(0, 0.35, dome))
    crack = np.exp(-((c.noise(0.003, 0.15, 1.1) / 0.03) ** 2)) * sstep(0.3, 1.2, c.noise(0.05, 0.5, 1.2))
    col = shade(col, 1 - 0.35 * crack)
    h = h + 0.004 * dome - 0.002 * crack
    rough = 0.92 - 0.12 * wet + 0.03 * c.noise(c.px, 0.003, 0.3) - 0.15 * (dome > 0)
    ao = cavity(c, h, 0.004, 90)
    return dict(albedo=col, height=h, rough=rough, ao=ao, nstr=0.6)


def aggregate(c, p):
    """Asfalt / çakıl / parke taşı benzeri taneli yüzey (hücre gürültüsü)."""
    nx = max(2, round(c.tile / p['cell']))
    F1, F2, ID, _, _ = c.cells(nx, jitter=0.95)
    rr = c.rng
    cell = c.tile / nx
    gap = F2 - F1
    pal = np.stack([hexc(x) for x in p['stones']])
    sc = pal[rr.integers(0, len(pal), nx * nx)] * rr.uniform(0.85, 1.15, (nx * nx, 1)).astype(F)
    tex = c.noise(c.px, 0.003, 0.4)
    ratio = gap / np.maximum(F2 + F1, 1e-9)  # 0 sınırda, 1 merkezde: yuvarlak taş biçimi
    g0 = p.get('gap', 0.12)
    stone = sstep(g0, g0 + 0.12, ratio)
    exp_ = rr.random(nx * nx) < p.get('exposed', 1.0)
    stone = stone * exp_[ID]
    dome = np.sqrt(np.clip((ratio - g0) / (1 - g0), 0, 1))
    binder = shade(np.broadcast_to(hexc(p['binder']), F1.shape + (3,)), 1 + 0.08 * tex + 0.06 * c.noise(0.05, 1.0, 1.2))
    col = mix(binder, sc[ID] * (0.62 + 0.38 * dome[..., None] + 0.1 * tex[..., None]), stone)
    big = c.noise(0.1, 2.0, 1.3)
    col = shade(col, 1 + p.get('big', 0.06) * big)
    hs = p.get('relief', 0.004)
    h = (hs * stone * (0.4 + 0.6 * dome) + 0.0002 * tex).astype(F)
    rough = p['rough'] + 0.06 * tex - p.get('stone_gloss', 0.08) * stone
    ao = np.clip(0.5 + 0.5 * (stone * 0.6 + 0.4 * dome), 0, 1) * cavity(c, h, cell * 0.3, 0.6 / max(hs, 1e-6))
    return dict(albedo=col, height=h, rough=rough, ao=ao, nstr=p.get('nstr', 0.7))


def pavers(c, p):
    """Parke taşı: düzenli ızgarada köşeleri yuvarlak taşlar, kumlu derz, taş başına ton."""
    n = p['n']
    tid, de, fu, fv, cw, ch = grid_tiles(c, n, n, p['joint'])
    rr = c.rng
    pal = np.stack([hexc(x) for x in p['stones']])
    sc = pal[rr.integers(0, len(pal), n * n)] * rr.uniform(0.85, 1.12, (n * n, 1)).astype(F)
    sp = c.noise(c.px, 0.002, 0.3)
    m = c.noise(0.01, 0.1, 1.3)
    de2 = de + 0.002 * c.noise(0.008, 0.06, 1.3)
    g = p['joint'] / 2
    stone = sstep(g, g + 0.006, de2)
    col = sc[tid] * (1 + 0.06 * sp + 0.05 * m)[..., None]
    sand = shade(np.broadcast_to(hexc('#8a7f6c'), de.shape + (3,)), 1 + 0.1 * sp)
    col = mix(sand, col, stone)
    h = (0.008 * stone ** 0.5 + 0.0004 * m + 0.0001 * sp).astype(F)
    rough = 0.8 + 0.05 * sp + 0.1 * (1 - stone)
    ao = np.clip(0.45 + 0.55 * stone, 0, 1) * cavity(c, h, 0.01, 60)
    return dict(albedo=col, height=h, rough=rough, ao=ao, nstr=0.8)


def sand(c, p):
    """Kum: ince tane + rüzgâr dalgacıkları (tam sayı periyotlu, hafif kıvrımlı)."""
    base = hexc(p['color'])
    g = c.noise(c.px * 0.8, 0.0015, 0.1)
    m = c.noise(0.05, 1.5, 1.3)
    kx, ky = p.get('k', (22, 5))
    warp = c.noise(0.05, 0.8, 1.3)
    ph = 2 * math.pi * (kx * c.x + ky * c.y) / c.tile + 1.2 * warp
    rip = frac(ph / (2 * math.pi))
    prof = np.where(rip < 0.7, rip / 0.7, (1 - rip) / 0.3)  # asimetrik dalgacık
    h = (0.004 * prof * (0.6 + 0.4 * sstep(-1, 1, m)) + 0.00008 * g + 0.002 * m).astype(F)
    col = shade(np.broadcast_to(base, g.shape + (3,)), 1 + 0.04 * g + 0.05 * m + 0.12 * (prof - 0.5))
    dark = sstep(2.0, 2.6, c.noise(c.px, 0.002, 0.2))
    col = mix(col, base * 0.45, dark * 0.6)
    rough = 0.9 + 0.04 * g
    return dict(albedo=col, height=h, rough=rough, ao=cavity(c, h, 0.01, 60), nstr=0.8)


def vinyl(c, p):
    """Robot pisti vinil matı (açık renk, uygulamada tonlanır): ince kabartmalı yüzey."""
    base = hexc(p['color'])
    st = c.noise(0.0002, 0.0015, 0.7)
    m = c.noise(0.02, 0.6, 1.3)
    col = shade(np.broadcast_to(base, st.shape + (3,)), 1 + 0.012 * st + 0.02 * m)
    h = (0.00002 * st).astype(F)
    rough = 0.6 + 0.06 * st + 0.03 * m
    return dict(albedo=col, height=h, rough=rough, ao=None)


def metal(c, p):
    """Fırçalanmış metal (alüminyum, paslanmaz, bakır, pirinç): x yönünde fırça izi, oksit lekesi."""
    base = hexc(p['color'])
    s1 = c.noise(c.px, 0.08, 0.6, ax=p.get('ax', 120))
    s2 = c.noise(c.px, 0.01, 0.3, ax=p.get('ax', 120) / 3)
    sm = c.noise(0.01, 0.4, 1.3)
    col = shade(np.broadcast_to(base, s1.shape + (3,)), 1 + 0.035 * s1 + 0.015 * s2 + 0.02 * sm)
    if p.get('patina', 0):
        pt = sstep(0.8, 2.0, c.noise(0.005, 0.25, 1.2))
        col = mix(col, hexc(p.get('patina_col', '#6b4a35')), pt * p['patina'])
    else:
        pt = 0
    h = (0.000004 * s1 + 0.000002 * s2).astype(F)
    rough = p['rough'] + 0.06 * s1 + 0.03 * sm + 0.25 * pt
    return dict(albedo=col, height=h, rough=rough, ao=None)


def galvanized(c, p):
    """Galvaniz sac: çinko kristal benekleri (hücre başına parlaklık ve pürüz)."""
    nx = max(2, round(c.tile / 0.02))
    F1, F2, ID, _, _ = c.cells(nx, jitter=0.95)
    rr = c.rng
    k = rr.uniform(0.82, 1.12, nx * nx).astype(F)
    rg = rr.uniform(-0.1, 0.12, nx * nx).astype(F)
    fd = c.noise(c.px, 0.004, 0.4, ax=4, rot=0.0)
    base = hexc('#bfc4c8')
    col = shade(np.broadcast_to(base, F1.shape + (3,)), k[ID] * (1 + 0.02 * fd))
    edge = 1 - sstep(0, 0.0003, F2 - F1)
    col = shade(col, 1 - 0.08 * edge)
    h = (0.000005 * fd - 0.00001 * edge).astype(F)
    rough = 0.32 + rg[ID] + 0.03 * fd
    return dict(albedo=col, height=h, rough=rough, ao=None)


def pcb(c, p):
    """Lehim maskesi: altta FR4 cam elyaf örgüsü (ince), maske dalgası ve parlaklık farkı."""
    n = max(2, round(c.tile / 0.0005))  # 0,5 mm iplik aralığı
    u = c.x * n / c.tile
    v = c.y * n / c.tile
    iu = np.floor(u).astype(np.int32)
    iv = np.floor(v).astype(np.int32)
    over = ((iu + iv) % 2 == 0)
    wu = np.sin(math.pi * frac(v)) ** 0.6  # atkı (x yönünde uzanan) ipliğin kesiti
    wv = np.sin(math.pi * frac(u)) ** 0.6
    weave = np.where(over, wu, wv).astype(F)
    fib = c.noise(c.px, 0.0003, 0.3, ax=6)
    weave = weave + 0.15 * np.where(over, fib, fib.T)
    base = hexc(p['color'])
    peel = c.noise(0.0003, 0.004, 1.0)
    big = c.noise(0.003, 0.05, 1.2)
    col = shade(np.broadcast_to(base, weave.shape + (3,)), 1 + p.get('wc', 0.05) * (weave - 0.5) + 0.02 * big + 0.01 * peel)
    h = (0.000006 * weave + 0.000002 * peel).astype(F)
    rough = p.get('rough', 0.32) + 0.05 * peel + 0.04 * big + 0.03 * (weave - 0.5)
    return dict(albedo=col, height=h, rough=rough, ao=None)


# ====================================================================== malzeme listesi

S2, S4 = 2048, 4096
WOOD_P = dict(plen=0.7)
SPECS = {
    # ---- floor: room-props.js FLOORS anahtarları; tile_m = FLOOR_SIZE (UV ölçeği aynen kalır)
    'floor/oak': (wood, 2.0, S4, dict(WOOD_P, rows=10, early='#c99d6c', late='#97673f', pore_col='#6e4a2a', ringf=150, pores=0.8, knots=0.12)),
    'floor/walnut': (wood, 2.0, S4, dict(WOOD_P, rows=10, early='#7f553a', late='#4c2f1f', pore_col='#3a2416', ringf=130, pores=0.6, hue=0.03, tone=0.1, rough=0.42)),
    'floor/lightwood': (wood, 2.0, S4, dict(WOOD_P, rows=12, early='#e0c49a', late='#c9a274', ringf=170, pores=0.25, ringc=0.7, knots=0.08, rough=0.48)),
    'floor/whitewood': (wood, 2.0, S4, dict(WOOD_P, rows=10, early='#e8dfd1', late='#cdbfa9', pore_col='#a3957f', ringf=150, pores=0.7, ringc=0.8, tone=0.04, rough=0.5)),
    'floor/greywood': (wood, 2.0, S4, dict(rows=10, plen=1.0, early='#a7a39b', late='#878279', pore_col='#6c6860', ringf=150, pores=0.5, tone=0.05, hue=0.005, rough=0.5, bevel=0.001, bevel_d=0.0005)),
    'floor/ebony': (wood, 2.0, S4, dict(WOOD_P, rows=10, early='#4d3f37', late='#2c231e', pore_col='#1f1814', ringf=150, pores=0.5, tone=0.08, rough=0.4, seam_col='#120c08')),
    'floor/tile': (ceramic, 2.4, S4, dict(n=4, grout=0.003, color='#d4d1cb', var=0.025, grout_col='#aaa79f', rough=0.22, veins=0.25, vein_col='#9c9a95', vein_w=0.05)),
    'floor/tiledark': (ceramic, 2.4, S4, dict(n=4, grout=0.003, color='#606268', var=0.03, grout_col='#323336', rough=0.28, speck=0.5, speck_col='#8a8c92', speck_col2='#3c3d42')),
    'floor/tileblue': (ceramic, 2.4, S4, dict(n=4, grout=0.003, color='#79a1bf', var=0.04, mott=0.035, grout_col='#d8d8d2', rough=0.16)),
    'floor/marble': (ceramic, 3.2, S4, dict(n=4, grout=0.0015, color='#efede8', var=0.015, grout_col='#d8d5cf', rough=0.1, veins=0.75, vein_col='#8a8984', vein_w=0.07, vein_rough=0.5, bevel=0.0008)),
    'floor/terracotta': (ceramic, 1.6, S4, dict(n=4, grout=0.008, color='#b0623f', var=0.07, mott=0.05, grout_col='#9a9184', rough=0.72, kind='clay', bevel=0.004)),
    'floor/concrete': (concrete, 3.0, S4, dict(color='#8f9297', rough=0.5, joint=True, stain=0.6, stain_gloss=1)),
    'floor/carpet': (carpet, 1.5, S4, dict(yarns=['#cdb99b', '#c2ad8c', '#d6c5aa', '#b9a283'])),
    'floor/carpetgrey': (carpet, 1.5, S4, dict(yarns=['#7d8087', '#6f7279', '#8b8e95', '#5f6268'])),
    # ---- wall
    'wall/plaster': (plaster, 1.5, S2, dict(color='#efeeeb')),
    'wall/tile': (ceramic, 1.2, S2, dict(n=4, grout=0.002, color='#e2e7e9', var=0.012, grout_col='#c8ccce', rough=0.1, bevel=0.002)),
    'wall/brick': (brick, 1.2, S2, dict(nx=5, ny=16, mortar=0.01, mortar_col='#b9b2a4', colors=['#9c4a32', '#a65638', '#8a3f2b', '#b0603f', '#7e3a28'])),
    'wall/wood_panel': (wood, 1.0, S2, dict(rows=10, ends=False, early='#d9b88a', late='#b48552', ringf=120, pores=0.2, knots=0.25, rough=0.5, bevel=0.003, bevel_d=0.003, vertical=True)),
    'wall/concrete': (concrete, 2.4, S2, dict(color='#a9aaa8', rough=0.75, pores=1.6, stain=0.4)),
    # ---- bench (tezgâh): masa (koyu/açık tema albedosu, ortak normal/pürüz), kesme matı, antistatik mat, deri altlık
    'bench/table': (table, 0.2032, S4, dict()),
    'bench/cutting_mat': (cutting_mat, 0.3, S2, dict()),
    'bench/esd_mat': (rubber_mat, 0.5, S2, dict(color='#56687a')),
    'bench/leather': (leather, 0.5, S2, dict(color='#5a3a28')),
    'bench/plywood': (wood, 1.2, S2, dict(rows=3, ends=False, early='#dcc39b', late='#c19f70', ringf=60, pores=0.15, knots=0.3, rough=0.55, bevel=0.0001, bevel_d=0.00005, seam_col='#b89a70')),
    # ---- world (robot / drone dünyaları; textures.js türleriyle aynı adlar)
    'world/grass': (grass, 4.0, S2, dict(density=26000, dry_p=0.04, greens=['#5f9a3a', '#6fa443', '#4f8432', '#7fae4c', '#669a3e'])),
    'world/dirt': (dirt, 3.0, S2, dict(color='#8a6e4f')),
    'world/asphalt': (aggregate, 3.0, S2, dict(cell=0.008, stones=['#5d5e60', '#6e6d6a', '#4a4b4d', '#7d7b76'], binder='#2f3032', rough=0.88, gap=0.25, exposed=0.7, relief=0.0015, stone_gloss=0.1)),
    'world/concrete': (concrete, 3.0, S2, dict(color='#a4a6a7', rough=0.8, broom=True, stain=0.5)),
    'world/sand': (sand, 2.0, S2, dict(color='#d6c296')),
    'world/gravel': (aggregate, 2.0, S2, dict(cell=0.022, stones=['#9b968c', '#b3ab9c', '#837d73', '#c2b8a6', '#6f6a63'], binder='#3d382f', rough=0.82, gap=0.1, relief=0.012, nstr=0.6)),
    'world/cobble': (pavers, 2.0, S2, dict(n=20, joint=0.012, stones=['#7b7a78', '#8c8884', '#6a6866', '#9a948b'])),
    'world/vinyl': (vinyl, 1.0, S2, dict(color='#f4f5f6')),
    # ---- metal
    'metal/brushed_alu': (metal, 0.5, S2, dict(color='#d3d5d8', rough=0.34)),
    'metal/stainless': (metal, 0.5, S2, dict(color='#c3c6c9', rough=0.27, ax=200)),
    'metal/copper': (metal, 0.5, S2, dict(color='#d98b62', rough=0.33, patina=0.35, patina_col='#7a4630')),
    'metal/brass': (metal, 0.5, S2, dict(color='#d1b064', rough=0.31, patina=0.25, patina_col='#8a7440')),
    'metal/galvanized': (galvanized, 0.6, S2, dict()),
    # ---- pcb (lehim maskesi)
    'pcb/green': (pcb, 0.05, S2, dict(color='#106b3b')),
    'pcb/blue': (pcb, 0.05, S2, dict(color='#1d4f9e')),
    'pcb/black': (pcb, 0.05, S2, dict(color='#18191b', wc=0.12, rough=0.38)),
    'pcb/red': (pcb, 0.05, S2, dict(color='#a8241f')),
    'pcb/white': (pcb, 0.05, S2, dict(color='#ecebe6', wc=0.03, rough=0.36)),
}


# ====================================================================== çıktı


def to8(a):
    return (np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8)


def save_rgb(path, a, q=90, sub=2):
    Image.fromarray(to8(a), 'RGB').save(path, 'JPEG', quality=q, subsampling=sub, optimize=True)


def save_gray(path, a, q=90):
    Image.fromarray(to8(a), 'L').save(path, 'JPEG', quality=q, optimize=True)


def seed_of(key):
    return zlib.crc32(key.encode()) ^ (VER * 7919)


def build(job):
    key, size, out, root = job
    fn, tile, _, params = SPECS[key]
    t0 = time.time()
    c = Ctx(size, tile, seed_of(key))
    r = fn(c, params)
    vertical = params.get('vertical')
    def orient(a):
        return None if a is None else (np.ascontiguousarray(np.swapaxes(a, 0, 1)) if vertical else a)
    h = orient(np.asarray(r['height'], F))
    nrm = normal_map(h, c.px, r.get('nstr', 1.0))
    if vertical:
        # dikey lambri: x ↔ y yer değiştirdi; Sobel zaten döndürülmüş alandan hesaplandı
        pass
    group, name = key.split('/')
    d = os.path.join(out, group, name)
    os.makedirs(d, exist_ok=True)
    rel = lambda f: os.path.relpath(os.path.join(d, f), root).replace(os.sep, '/')
    save_rgb(os.path.join(d, 'normal.jpg'), nrm, q=92, sub=0)
    save_gray(os.path.join(d, 'rough.jpg'), orient(np.broadcast_to(np.asarray(r['rough'], F), (size, size))))
    entry = dict(normal=rel('normal.jpg'), rough=rel('rough.jpg'), size=size, tile_m=tile, ver=VER)
    if r.get('ao') is not None:
        save_gray(os.path.join(d, 'ao.jpg'), orient(np.broadcast_to(np.asarray(r['ao'], F), (size, size))))
        entry['ao'] = rel('ao.jpg')
    entries = {}
    if r.get('variants'):
        for vn, alb in r['variants'].items():
            vd = os.path.join(out, group, f'{name}_{vn}')
            os.makedirs(vd, exist_ok=True)
            save_rgb(os.path.join(vd, 'albedo.jpg'), orient(alb))
            entries[(group, f'{name}_{vn}')] = dict(entry, albedo=os.path.relpath(os.path.join(vd, 'albedo.jpg'), root).replace(os.sep, '/'))
    else:
        save_rgb(os.path.join(d, 'albedo.jpg'), orient(r['albedo']))
        entries[(group, name)] = dict(entry, albedo=rel('albedo.jpg'))
    return key, entries, time.time() - t0


def entry_ok(e, root, size):
    if not e or e.get('ver') != VER or e.get('size') != size:
        return False
    return all(os.path.isfile(os.path.join(root, e[k])) for k in ('albedo', 'normal', 'rough', 'ao') if k in e)


def main(argv=None):
    # Windows'ta boruya yazarken cp1252 kullanılır, 'ş' ve '→' hata verir
    for st in (sys.stdout, sys.stderr):
        st.reconfigure(encoding='utf-8')
    ap = argparse.ArgumentParser(description='Arcyra HD PBR doku üreticisi')
    ap.add_argument('--out', default='content/textures')
    ap.add_argument('--size', type=int, default=0, help='bütün malzemeler için tek boyut (varsayılan: malzemeye göre 2048 / 4096)')
    ap.add_argument('--only', action='append', default=[], help='grup/ad ya da grup (birden çok verilebilir)')
    ap.add_argument('--jobs', type=int, default=max(1, min(3, (os.cpu_count() or 2) - 1)))
    ap.add_argument('--force', action='store_true')
    ap.add_argument('--list', action='store_true')
    a = ap.parse_args(argv)
    if a.list:
        for k, (fn, tile, size, _) in SPECS.items():
            print(f'{k:22s} {fn.__name__:12s} tile={tile} m size={size}')
        return 0
    out = os.path.abspath(a.out)
    root = os.path.dirname(out)
    os.makedirs(out, exist_ok=True)
    idx_path = os.path.join(out, 'index.json')
    try:
        with open(idx_path, encoding='utf-8') as f:
            index = json.load(f)
    except (OSError, ValueError):
        index = {}
    keys = [k for k in SPECS if not a.only or any(k == o or k.split('/')[0] == o for o in a.only)]
    if a.only and not keys:
        print('eşleşen malzeme yok:', a.only, file=sys.stderr)
        return 2
    jobs = []
    for k in keys:
        size = a.size or SPECS[k][2]
        g, n = k.split('/')
        names = [f'{n}_dark', f'{n}_light'] if SPECS[k][0] is table else [n]
        if not a.force and all(entry_ok(index.get(g, {}).get(nm), root, size) for nm in names):
            continue
        jobs.append((k, size, out, root))
    t0 = time.time()
    print(f'{len(keys)} malzeme, {len(jobs)} üretilecek ({len(keys) - len(jobs)} güncel)', flush=True)

    def write_index():
        tmp = idx_path + '.tmp'
        with open(tmp, 'w', encoding='utf-8') as f:
            json.dump(index, f, indent=1, sort_keys=True)
        os.replace(tmp, idx_path)

    def take(res):
        key, entries, dt = res
        for (g, n), e in entries.items():
            index.setdefault(g, {})[n] = e
        write_index()
        print(f'  {key:22s} {dt:6.1f} s', flush=True)

    if a.jobs > 1 and len(jobs) > 1:
        with Pool(a.jobs, maxtasksperchild=1) as pool:
            for res in pool.imap_unordered(build, jobs):
                take(res)
    else:
        for j in jobs:
            take(build(j))
    write_index()
    print(f'bitti: {time.time() - t0:.1f} s → {idx_path}')
    return 0


if __name__ == '__main__':
    sys.exit(main())
