#!/usr/bin/env python3
"""
Ayla - CS 1.6 (GoldSrc) icin kadin oyuncu modeli. Blender (bpy) ile uretilir.

Is akisi (klasik oyun modeli hatti):
  1. Dusuk poligonlu oyun mesh'i + ayni formun yuksek poligonlu, detayli kopyasi kurulur.
  2. Renk ve yukseklik (detay) haritalari boyanir; yuksek poligon yukseklik haritasiyla sekillenir.
  3. Cycles ile yuksek poligondan dusuk poligona isik / ortam golgesi bake edilir.
  4. Bake + renk -> 512x512 8-bit BMP. Iskelet, agirliklar, .blend, SMD, OBJ ve render yazilir.

Calistirma:
  blender -b -P build_blender.py -- [--skeleton ref.smd] [--flip-winding]
  (veya `pip install bpy numpy` sonrasi: python3 build_blender.py ...)
"""
import argparse
import math
import os
import struct
import sys

import bpy
import numpy as np

TEX = 512
PAINT = 1024  # boyama / bake cozunurlugu
TEXNAME = "ayla.bmp"
HERE = os.path.dirname(os.path.abspath(__file__))

# ==========================================================================
# Iskelet
# ==========================================================================
DEFAULT_BONES = [  # ad, ebeveyn, konum (x ileri, y sol, z yukari; zemin 0)
    ("Bip01", None, (0, 0, 38.5)),
    ("Bip01 Pelvis", "Bip01", (0, 0, 38.5)),
    ("Bip01 Spine", "Bip01 Pelvis", (0, 0, 41.0)),
    ("Bip01 Spine1", "Bip01 Spine", (0, 0, 45.0)),
    ("Bip01 Spine2", "Bip01 Spine1", (0, 0, 49.0)),
    ("Bip01 Spine3", "Bip01 Spine2", (0, 0, 53.0)),
    ("Bip01 Neck", "Bip01 Spine3", (0, 0, 58.5)),
    ("Bip01 Head", "Bip01 Neck", (0, 0, 61.5)),
    ("Bip01 L Clavicle", "Bip01 Neck", (0, 1.5, 57.0)),
    ("Bip01 L UpperArm", "Bip01 L Clavicle", (-0.5, 6.6, 56.3)),
    ("Bip01 L Forearm", "Bip01 L UpperArm", (-0.5, 12.2, 47.0)),
    ("Bip01 L Hand", "Bip01 L Forearm", (0.6, 16.8, 38.8)),
    ("Bip01 R Clavicle", "Bip01 Neck", (0, -1.5, 57.0)),
    ("Bip01 R UpperArm", "Bip01 R Clavicle", (-0.5, -6.6, 56.3)),
    ("Bip01 R Forearm", "Bip01 R UpperArm", (-0.5, -12.2, 47.0)),
    ("Bip01 R Hand", "Bip01 R Forearm", (0.6, -16.8, 38.8)),
    ("Bip01 L Thigh", "Bip01 Pelvis", (0, 3.5, 37.5)),
    ("Bip01 L Calf", "Bip01 L Thigh", (0.4, 3.8, 20.5)),
    ("Bip01 L Foot", "Bip01 L Calf", (-0.6, 3.9, 3.5)),
    ("Bip01 L Toe0", "Bip01 L Foot", (5.0, 4.2, 0.8)),
    ("Bip01 R Thigh", "Bip01 Pelvis", (0, -3.5, 37.5)),
    ("Bip01 R Calf", "Bip01 R Thigh", (0.4, -3.8, 20.5)),
    ("Bip01 R Foot", "Bip01 R Calf", (-0.6, -3.9, 3.5)),
    ("Bip01 R Toe0", "Bip01 R Foot", (5.0, -4.2, 0.8)),
]

ALIASES = {
    "pelvis": ["Bip01 Pelvis", "Bip01"], "spine": ["Bip01 Spine"], "spine1": ["Bip01 Spine1"],
    "spine2": ["Bip01 Spine2"], "spine3": ["Bip01 Spine3"], "neck": ["Bip01 Neck"], "head": ["Bip01 Head"],
}
for _s in "LR":
    ALIASES.update({
        f"{_s}_upperarm": [f"Bip01 {_s} UpperArm", f"Bip01 {_s} Arm1", f"Bip01 {_s} Arm"],
        f"{_s}_forearm": [f"Bip01 {_s} Forearm", f"Bip01 {_s} Arm2"],
        f"{_s}_hand": [f"Bip01 {_s} Hand"],
        f"{_s}_finger": [f"Bip01 {_s} Finger1", f"Bip01 {_s} Finger0", f"Bip01 {_s} Finger01"],
        f"{_s}_thigh": [f"Bip01 {_s} Thigh", f"Bip01 {_s} Leg"],
        f"{_s}_calf": [f"Bip01 {_s} Calf", f"Bip01 {_s} Leg1"],
        f"{_s}_foot": [f"Bip01 {_s} Foot"],
        f"{_s}_toe": [f"Bip01 {_s} Toe0"],
    })
FALLBACK = {"spine3": "spine2", "spine2": "spine1", "spine1": "spine", "spine": "pelvis",
            "neck": "spine3", "L_toe": "L_foot", "R_toe": "R_foot"}


def angle_matrix(rx, ry, rz):
    """studiomdl ile ayni: R = Rz * Ry * Rx (radyan)."""
    cx, sx, cy, sy, cz, sz = math.cos(rx), math.sin(rx), math.cos(ry), math.sin(ry), math.cos(rz), math.sin(rz)
    Rx = np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]])
    Ry = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]])
    Rz = np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])
    return Rz @ Ry @ Rx


class Skeleton:
    def __init__(self):
        self.names, self.parents, self.local, self.world = [], [], [], []

    @classmethod
    def default(cls):
        sk, idx = cls(), {}
        for name, parent, pos in DEFAULT_BONES:
            p = np.array(pos, float) - np.array([0, 0, 36.0])
            pi = idx[parent] if parent else -1
            ppos = sk.world[pi] if pi >= 0 else np.zeros(3)
            idx[name] = len(sk.names)
            sk.names.append(name)
            sk.parents.append(pi)
            sk.local.append(tuple(p - ppos) + (0.0, 0.0, 0.0))
            sk.world.append(p)
        return sk

    @classmethod
    def from_smd(cls, path):
        sk = cls()
        section, nodes, frame, in_t0 = None, {}, {}, False
        with open(path, "r", errors="replace") as fh:
            for raw in fh:
                line = raw.strip()
                if not line:
                    continue
                if line in ("nodes", "skeleton", "triangles"):
                    section = line
                    if section == "triangles":
                        break
                    continue
                if line == "end":
                    section = None
                    continue
                if section == "nodes":
                    i, rest = line.split(None, 1)
                    q1, q2 = rest.index('"'), rest.rindex('"')
                    nodes[int(i)] = (rest[q1 + 1:q2], int(rest[q2 + 1:].split()[0]))
                elif section == "skeleton":
                    if line.startswith("time"):
                        in_t0 = int(line.split()[1]) == 0
                    elif in_t0:
                        t = line.split()
                        frame[int(t[0])] = tuple(float(x) for x in t[1:7])
        mats = [None] * (max(nodes) + 1)
        for i in range(len(mats)):
            name, parent = nodes[i]
            loc = frame.get(i, (0, 0, 0, 0, 0, 0))
            R, p = angle_matrix(*loc[3:]), np.array(loc[:3])
            if parent >= 0:
                PR, PP = mats[parent]
                R, p = PR @ R, PR @ p + PP
            mats[i] = (R, p)
            sk.names.append(name)
            sk.parents.append(parent)
            sk.local.append(loc)
            sk.world.append(p)
        return sk

    def find(self, role):
        low = [n.lower() for n in self.names]
        r = role
        while r:
            for cand in ALIASES[r]:
                if cand.lower() in low:
                    return low.index(cand.lower())
            r = FALLBACK.get(r)
        return None


# ==========================================================================
# Mesh
# ==========================================================================
def nrm(v):
    v = np.asarray(v, float)
    l = np.linalg.norm(v)
    return v / l if l > 1e-9 else v


RECTS = {  # 512 atlas uzerinde piksel dikdortgenleri (x0, y0, w, h)
    "torso": (0, 0, 256, 224), "head": (256, 0, 256, 160), "neck": (256, 160, 96, 48),
    "hair": (352, 160, 96, 48), "gear": (448, 160, 64, 64), "leg": (0, 224, 160, 288),
    "arm": (160, 224, 128, 192), "hand": (160, 416, 128, 96), "boot": (288, 224, 160, 96),
}


def rect_uv(rect, u, v):
    x0, y0, w, h = RECTS[rect]
    return ((x0 + 1 + u * (w - 2)) / TEX, 1.0 - (y0 + 1 + (1 - v) * (h - 2)) / TEX)


def catmull(rows, i, t):
    n = len(rows)
    p0, p1, p2, p3 = rows[max(i - 1, 0)], rows[i], rows[min(i + 1, n - 1)], rows[min(i + 2, n - 1)]
    return 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3)


class Mesh:
    def __init__(self, res=1):
        self.res = res
        self.pos, self.bone, self.vpart, self.vuv = [], [], [], []
        self.tris, self.part_names, self.part_bake = [], [], []

    def _part(self, name, bake):
        self.part_names.append(name)
        self.part_bake.append(bake)
        return len(self.part_names) - 1

    def _v(self, p, bone, part, uv):
        self.pos.append(np.asarray(p, float))
        self.bone.append(bone)
        self.vpart.append(part)
        self.vuv.append(uv)
        return len(self.pos) - 1

    def part(self, name, rect, keys, bones, ring, vfun, n, mirror_u=False, caps=(True, True), bake=True):
        """keys: satir dizisi (ilk sutun s). ring(row, n) -> n nokta. Yuksek cozunurlukte satirlar
        Catmull-Rom ile ara degerlenir."""
        keys = np.asarray(keys, float)
        if self.res == 1:
            rows, rb = list(keys), list(bones)
        else:
            rows, rb = [], []
            for i in range(len(keys) - 1):
                for k in range(self.res):
                    rows.append(catmull(keys, i, k / self.res))
                    rb.append(bones[i])
            rows.append(keys[-1])
            rb.append(bones[-1])
        N = n * self.res
        rings = [(ring(r, N), b, vfun(r[0])) for r, b in zip(rows, rb)]
        part = self._part(name, bake)

        def uv(j, v):
            u = j / N
            return rect_uv(rect, 1 - u if mirror_u else u, v)

        ids = [[self._v(p, b, part, uv(j, v)) for j, p in enumerate(pts)] for pts, b, v in rings]
        for r in range(len(rings) - 1):
            v0, v1 = rings[r][2], rings[r + 1][2]
            for j in range(N):
                j2 = (j + 1) % N
                a, b, c, d = ids[r][j], ids[r][j2], ids[r + 1][j], ids[r + 1][j2]
                self.tris.append((a, b, d, uv(j, v0), uv(j + 1, v0), uv(j + 1, v1), part))
                self.tris.append((a, d, c, uv(j, v0), uv(j + 1, v1), uv(j, v1), part))
        for which, do in ((0, caps[0]), (-1, caps[1])):
            if not do:
                continue
            pts, b, v = rings[which]
            ci = self._v(np.mean(pts, axis=0), b, part, uv(N / 2, v))
            for j in range(N):
                j2 = (j + 1) % N
                if which == -1:
                    self.tris.append((ids[-1][j], ids[-1][j2], ci, uv(j, v), uv(j + 1, v), uv(j + 0.5, v), part))
                else:
                    self.tris.append((ids[0][j2], ids[0][j], ci, uv(j + 1, v), uv(j, v), uv(j + 0.5, v), part))

    def box(self, name, center, ax, ay, az, bone, rect, uvr):
        part = self._part("box_" + name, False)
        c = np.asarray(center, float)
        u0, v0, u1, v1 = uvr
        quv = [rect_uv(rect, u0, v0), rect_uv(rect, u1, v0), rect_uv(rect, u1, v1), rect_uv(rect, u0, v1)]
        corners = {}
        for sx in (-1, 1):
            for sy in (-1, 1):
                for sz in (-1, 1):
                    corners[(sx, sy, sz)] = self._v(c + sx * ax + sy * ay + sz * az, bone, part, quv[0])
        for axis in range(3):
            for s in (-1, 1):
                o = [i for i in range(3) if i != axis]
                q = []
                for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
                    k = [0, 0, 0]
                    k[axis], k[o[0]], k[o[1]] = s, a, b
                    q.append(corners[tuple(k)])
                self.tris.append((q[0], q[1], q[2], quv[0], quv[1], quv[2], part))
                self.tris.append((q[0], q[2], q[3], quv[0], quv[2], quv[3], part))

    def finalize(self, flip=False):
        P = np.array(self.pos)
        parts = np.array(self.vpart)
        cent = [P[parts == k].mean(axis=0) for k in range(len(self.part_names))]
        vol = np.zeros(len(self.part_names))
        for t in self.tris:
            a, b, c = P[t[0]] - cent[t[6]], P[t[1]] - cent[t[6]], P[t[2]] - cent[t[6]]
            vol[t[6]] += np.dot(a, np.cross(b, c))
        out = []
        for t in self.tris:
            k = t[6]
            if self.part_names[k].startswith("box_"):
                n = np.cross(P[t[1]] - P[t[0]], P[t[2]] - P[t[0]])
                bad = np.dot(n, (P[t[0]] + P[t[1]] + P[t[2]]) / 3 - cent[k]) < 0
            else:
                bad = vol[k] < 0
            if bad:
                t = (t[0], t[2], t[1], t[3], t[5], t[4], k)
            out.append(t)
        self.tris = out
        self.P = P
        self.recalc_normals()
        if flip:  # sadece SMD sarim yonu icin; normaller disa bakmaya devam eder
            self.tris = [(t[0], t[2], t[1], t[3], t[5], t[4], t[6]) for t in self.tris]
            self.flipped = True

    def recalc_normals(self):
        T = np.array([t[:3] for t in self.tris])
        fn = np.cross(self.P[T[:, 1]] - self.P[T[:, 0]], self.P[T[:, 2]] - self.P[T[:, 0]])
        N = np.zeros_like(self.P)
        for k in range(3):
            np.add.at(N, T[:, k], fn)
        ln = np.linalg.norm(N, axis=1, keepdims=True)
        self.normals = N / np.where(ln < 1e-9, 1, ln)


def ring_pts(c, f, side, rs, rf, rb, n, p=2.0, bump=None):
    """Super-elips kesit. th=0 arka, th=pi on; yan eksen `side`."""
    th = 2 * math.pi * np.arange(n) / n
    x, y = np.sin(th), -np.cos(th)
    sc = (np.abs(x) ** p + np.abs(y) ** p) ** (-1.0 / p)
    d = np.where(y > 0, rf, rb) * y * sc
    if bump is not None:
        d = d + bump(th)
    return list(c[None, :] + f[None, :] * d[:, None] + side[None, :] * (rs * x * sc)[:, None])


class Chain:
    def __init__(self, pts):
        self.p = [np.asarray(x, float) for x in pts]

    def pos(self, s):
        k = min(max(int(math.floor(s)), 0), len(self.p) - 2)
        return self.p[k] + (self.p[k + 1] - self.p[k]) * (s - k)

    def axis(self, s):
        n = len(self.p) - 1
        k = min(max(int(math.floor(s)), 0), n - 1)
        a = nrm(self.p[k + 1] - self.p[k])
        j = int(round(s))
        if 0 < j < n and abs(s - j) < 0.25:  # eklemde yumusak gecis
            w = 0.5 + 0.5 * (s - j) / 0.25
            a = nrm(nrm(self.p[j] - self.p[j - 1]) * (1 - w) + nrm(self.p[j + 1] - self.p[j]) * w)
        return a


def wrap(th):
    return (th + math.pi) % (2 * math.pi) - math.pi


def build_character(sk, res=1):
    J, B = {}, {}
    for role in ALIASES:
        i = sk.find(role)
        if i is not None:
            J[role], B[role] = sk.world[i], i
    need = ["pelvis", "neck", "head"] + [f"{s}_{r}" for s in "LR" for r in ("upperarm", "forearm", "hand", "thigh", "calf", "foot")]
    missing = [r for r in need if r not in J]
    if missing:
        raise SystemExit("Iskelette bulunamayan kemikler: " + ", ".join(missing))

    up = np.array([0, 0, 1.0])
    left = J["L_thigh"] - J["R_thigh"]
    left = nrm(left - up * np.dot(left, up))
    fwd = np.cross(left, up)
    ankle_z = (J["L_foot"][2] + J["R_foot"][2]) / 2
    S = (J["head"][2] - ankle_z) / 58.0
    floor = ankle_z - 3.5 * S
    m = Mesh(res)
    m.frame = (fwd, left, up)

    # ---- govde: s, yan, on, arka, gogus, kalca ---------------------------
    pel, nk = J["pelvis"], J["neck"]
    span = nk - pel
    torso = [(-0.24, 2.0, 1.9, 2.2, 0, 0), (-0.14, 5.6, 3.4, 4.3, 0, .5), (-0.04, 6.5, 3.7, 4.6, 0, .6),
             (0.07, 6.4, 3.6, 4.2, 0, .2), (0.17, 5.6, 3.4, 3.6, 0, 0), (0.29, 4.7, 3.2, 3.1, 0, 0),
             (0.42, 4.8, 3.4, 3.3, 0, 0), (0.54, 5.3, 3.9, 3.6, .4, 0), (0.63, 5.7, 4.3, 3.8, 1.2, 0),
             (0.71, 5.9, 4.3, 3.9, 1.1, 0), (0.80, 6.0, 3.9, 3.9, .3, 0), (0.89, 5.9, 3.3, 3.5, 0, 0),
             (0.96, 4.6, 2.6, 3.0, 0, 0), (1.02, 2.6, 2.2, 2.5, 0, 0)]
    tb = ["pelvis"] * 4 + ["spine", "spine1", "spine1", "spine2", "spine2", "spine2", "spine3", "spine3", "spine3", "neck"]

    def torso_ring(r, n):
        f, rs, rf, rb, bu, gl = r

        def bump(th):
            a = np.abs(wrap(th - math.pi))
            b = np.abs(wrap(th))
            return S * (bu * np.exp(-((a - 0.5) / 0.36) ** 2) - gl * np.exp(-((b - 0.45) / 0.4) ** 2))
        return ring_pts(pel + span * f, fwd, left, rs * S, rf * S, rb * S, n, p=2.25, bump=bump)

    m.part("torso", "torso", torso, [B.get(b, B["pelvis"]) for b in tb], torso_ring, lambda f: (f + 0.24) / 1.26, 14)

    # ---- bacak: s, yan, on, arka ----------------------------------------
    leg = [(0.00, 3.3, 3.5, 3.7), (0.12, 3.5, 3.7, 3.9), (0.35, 3.1, 3.4, 3.4), (0.65, 2.6, 2.8, 2.8),
           (0.93, 2.2, 2.45, 2.3), (1.07, 2.1, 2.35, 2.2), (1.30, 2.1, 2.1, 2.7), (1.55, 1.8, 1.8, 2.2),
           (1.80, 1.6, 1.6, 1.75), (1.98, 1.6, 1.7, 1.7)]
    boot = [(0, -2.1, 1.3, 3.0), (1, -0.9, 1.75, 4.7), (2, 1.4, 1.85, 4.2), (3, 3.4, 2.0, 2.8),
            (4, 5.6, 1.9, 1.9), (5, 7.0, 1.5, 1.4), (6, 7.6, 0.9, 0.9)]
    for sd, sgn in (("L", 1), ("R", -1)):
        ch = Chain([J[f"{sd}_thigh"], J[f"{sd}_calf"], J[f"{sd}_foot"]])

        def leg_ring(r, n, ch=ch, sgn=sgn):
            a = ch.axis(r[0])
            f = nrm(fwd - a * np.dot(fwd, a))
            return ring_pts(ch.pos(r[0]), f, np.cross(f, a) * sgn, r[1] * S, r[2] * S, r[3] * S, n)

        lb = [B[f"{sd}_thigh"] if r[0] < 1 else B[f"{sd}_calf"] for r in leg]
        m.part(f"leg_{sd}", "leg", leg, lb, leg_ring, lambda s: 1 - s / 2, 8, mirror_u=sgn < 0,
               caps=(True, False), bake=sgn > 0)

        ank = J[f"{sd}_foot"]
        if f"{sd}_toe" in J and np.linalg.norm((J[f"{sd}_toe"] - ank)[:2]) > 0.5:
            d = J[f"{sd}_toe"] - ank
            fd = nrm(d - up * np.dot(d, up))
        else:
            fd = fwd
        fl = np.cross(up, fd) * sgn
        base = np.array([ank[0], ank[1], floor])

        def boot_ring(r, n, base=base, fd=fd, fl=fl):
            c = base + fd * r[1] * S + up * r[3] * S / 2
            pts = ring_pts(c, up, fl, r[2] * S, r[3] * S / 2, r[3] * S / 2, n, p=2.6)
            return [np.array([q[0], q[1], max(q[2], floor + 0.02 * S)]) for q in pts]

        toe_b = B.get(f"{sd}_toe", B[f"{sd}_foot"])
        m.part(f"boot_{sd}", "boot", boot, [B[f"{sd}_foot"]] * 4 + [toe_b] * 3, boot_ring, lambda s: s / 6, 8,
               mirror_u=sgn < 0, bake=sgn > 0)

    # ---- kol + el --------------------------------------------------------
    arm = [(-0.06, 1.1, 1.4), (0.03, 1.95, 2.15), (0.20, 2.0, 2.2), (0.50, 1.6, 1.8), (0.92, 1.4, 1.5),
           (1.08, 1.4, 1.5), (1.30, 1.5, 1.6), (1.70, 1.15, 1.3), (2.00, 1.0, 1.2)]
    hand = [(0.0, 0.85, 1.15), (0.25, 0.8, 1.6), (0.55, 0.75, 1.7), (0.80, 0.6, 1.5), (0.95, 0.45, 1.1), (1.0, 0.25, 0.6)]
    thumb = [(0.0, 0.5), (0.5, 0.45), (1.0, 0.22)]
    for sd, sgn in (("L", 1), ("R", -1)):
        sh, el, wr = J[f"{sd}_upperarm"], J[f"{sd}_forearm"], J[f"{sd}_hand"]
        ch = Chain([sh, el, wr])

        def arm_ring(r, n, ch=ch, sgn=sgn):
            a = ch.axis(r[0])
            f = nrm(fwd - a * np.dot(fwd, a))
            return ring_pts(ch.pos(r[0]), f, np.cross(f, a) * sgn, r[1] * S, r[2] * S, r[2] * S, n)

        ab = [B[f"{sd}_upperarm"] if r[0] < 1 else B[f"{sd}_forearm"] for r in arm]
        m.part(f"arm_{sd}", "arm", arm, ab, arm_ring, lambda s: 1 - (s + 0.06) / 2.06, 6, mirror_u=sgn < 0,
               caps=(True, False), bake=sgn > 0)

        if f"{sd}_finger" in J and np.linalg.norm(J[f"{sd}_finger"] - wr) > 0.5:
            a = nrm(J[f"{sd}_finger"] - wr)
        else:
            a = nrm(wr - el)
        f = nrm(fwd - a * np.dot(fwd, a))
        side = np.cross(f, a) * sgn

        def hand_ring(r, n, a=a, f=f, side=side, wr=wr):
            return ring_pts(wr + a * r[0] * 4.4 * S - side * 0.25 * r[0] * S, f, side, r[1] * S, r[2] * S, r[2] * S, n)

        hb = B[f"{sd}_hand"]
        m.part(f"hand_{sd}", "hand", hand, [hb] * len(hand), hand_ring, lambda h: 1 - h, 6, mirror_u=sgn < 0, bake=sgn > 0)

        t0 = wr + a * 0.9 * S + f * 1.1 * S
        td = nrm(a * 0.75 + f * 0.6 - side * 0.25)
        tf = nrm(f - td * np.dot(f, td))

        def thumb_ring(r, n, t0=t0, td=td, tf=tf, sgn=sgn):
            return ring_pts(t0 + td * r[0] * 2.3 * S, tf, np.cross(tf, td) * sgn, r[1] * S, r[1] * S, r[1] * S, n)

        m.part(f"thumb_{sd}", "hand", thumb, [hb] * 3, thumb_ring, lambda h: 0.9 - 0.5 * h, 4, mirror_u=sgn < 0, bake=False)

    # ---- boyun -----------------------------------------------------------
    hd = J["head"]
    nch = Chain([nk, hd])
    m.part("neck", "neck", [(-0.4, 2.4), (0.3, 1.85), (1.3, 1.8)], [B.get("neck", B["head"])] * 3,
           lambda r, n: ring_pts(nch.pos(r[0]) + fwd * 0.15 * S, fwd, left, r[1] * S, r[1] * S, r[1] * S, n),
           lambda s: (s + 0.4) / 1.7, 8)

    # ---- kafa: yukseklik, yan, on, arka, ileri kayma --------------------
    head = [(0.2, 1.0, 1.6, 0.6, 1.2), (0.8, 1.6, 2.5, 1.6, 0.9), (1.6, 2.3, 3.05, 2.4, 0.6), (2.5, 2.85, 3.4, 3.0, 0.4),
            (3.4, 3.25, 3.5, 3.5, 0.3), (4.4, 3.35, 3.5, 3.8, 0.3), (5.4, 3.4, 3.6, 4.0, 0.3), (6.5, 3.35, 3.5, 4.0, 0.3),
            (7.5, 2.95, 3.0, 3.6, 0.3), (8.3, 2.1, 2.2, 2.6, 0.3), (8.75, 1.0, 1.0, 1.3, 0.3)]

    def head_ring(r, n):
        zz = r[0]

        def bump(th):
            a = np.abs(wrap(th - math.pi))
            g = lambda amp, a0, aw, z0, zw: amp * np.exp(-((a - a0) / aw) ** 2 - ((zz - z0) / zw) ** 2)
            return S * (g(0.85, 0, 0.15, 3.45, 0.6) + g(0.35, 0, 0.13, 4.5, 0.9)   # burun ucu, kopru
                        + g(-0.38, 0.42, 0.17, 4.5, 0.42)                             # goz cukuru
                        + g(0.22, 0, 0.30, 2.45, 0.42) + g(0.2, 0, 0.3, 1.0, 0.5)     # dudak, cene
                        + g(0.14, 0.42, 0.3, 5.3, 0.4) + g(0.12, 0.75, 0.3, 3.4, 0.7))  # kas kemeri, elmacik
        return ring_pts(hd + up * zz * S + fwd * r[4] * S, fwd, left, r[1] * S, r[2] * S, r[3] * S, n, bump=bump)

    m.part("head", "head", head, [B["head"]] * len(head), head_ring, lambda z: (z - 0.2) / 8.55, 14)

    # ---- at kuyrugu ------------------------------------------------------
    tail = [(0, -3.5, 6.7, 0.9), (1, -5.1, 5.9, 1.2), (2, -5.8, 3.0, 1.25), (3, -5.4, -0.8, 1.0), (4, -4.9, -3.6, 0.6), (5, -4.6, -5.0, 0.2)]

    def tail_ring(r, n):
        c = hd + fwd * r[1] * S + up * r[2] * S
        i = min(int(r[0]), len(tail) - 2)
        a = nrm(fwd * (tail[i + 1][1] - tail[i][1]) + up * (tail[i + 1][2] - tail[i][2]))
        return ring_pts(c, left, np.cross(left, a), r[3] * S * 0.8, r[3] * S, r[3] * S, n)

    m.part("ponytail", "hair", tail, [B["head"]] * len(tail), tail_ring, lambda s: 1 - s / 5, 6)

    # ---- techizat (yalniz dusuk poligonda ayri geometri) ----------------
    sp1 = B.get("spine1", B["pelvis"])
    for sgn in (1, -1):
        c = pel + span * 0.36 + fwd * 3.75 * S + left * sgn * 2.3 * S
        m.box("pouch", c, left * 1.6 * S, fwd * 0.75 * S, up * 1.9 * S, sp1, "gear", (0, 0.5, 1, 1))
    ch = Chain([J["R_thigh"], J["R_calf"]])
    a = ch.axis(0.4)
    f = nrm(fwd - a * np.dot(fwd, a))
    side = np.cross(f, a) * -1
    m.box("holster", ch.pos(0.42) + side * 3.4 * S, side * 0.75 * S, f * 1.8 * S, a * 3.4 * S, B["R_thigh"], "gear", (0, 0, 1, 0.5))
    return m


# ==========================================================================
# Boyama: renk + yukseklik haritalari
# ==========================================================================
SKIN = np.array([214, 164, 134.0])
SKIN_SH = np.array([168, 116, 96.0])
SKIN_RED = np.array([214, 132, 118.0])
HAIR = np.array([50, 30, 22.0])
HAIR_HI = np.array([112, 70, 46.0])
VEST = np.array([52, 56, 58.0])
SHIRT = np.array([84, 96, 70.0])
PANTS = np.array([124, 118, 98.0])
BLACK = np.array([34, 33, 34.0])
BELT = np.array([66, 50, 36.0])
STRAP = np.array([74, 78, 68.0])


def sstep(a, b, x):
    t = np.clip((x - a) / (b - a + 1e-9), 0, 1)
    return t * t * (3 - 2 * t)


def mix(a, b, t):
    t = np.asarray(t, float)
    return a * (1 - t[..., None]) + b * t[..., None]


def band(x, a, b, soft=0.01):
    return sstep(a - soft, a + soft, x) * (1 - sstep(b - soft, b + soft, x))


def noise(rng, h, w, fx, fy):
    fx, fy = max(1, fx), max(1, fy)
    g = rng.random((fy + 2, fx + 2))
    y, x = np.linspace(0, fy, h, endpoint=False), np.linspace(0, fx, w, endpoint=False)
    y0, x0 = y.astype(int), x.astype(int)
    ty, tx = sstep(0, 1, y - y0)[:, None], sstep(0, 1, x - x0)[None, :]
    return (g[y0][:, x0] * (1 - ty) * (1 - tx) + g[y0 + 1][:, x0] * ty * (1 - tx)
            + g[y0][:, x0 + 1] * (1 - ty) * tx + g[y0 + 1][:, x0 + 1] * ty * tx)


def paint(seed=7):
    rng = np.random.default_rng(seed)
    sc = PAINT // TEX
    C = np.zeros((PAINT, PAINT, 3)) + 90.0
    Hm = np.zeros((PAINT, PAINT))

    def grid(name):
        x0, y0, w, h = [k * sc for k in RECTS[name]]
        U, V = np.meshgrid((np.arange(w) + 0.5) / w, 1 - (np.arange(h) + 0.5) / h)
        return h, w, U, V

    def put(name, col, hgt):
        x0, y0, w, h = [k * sc for k in RECTS[name]]
        C[y0:y0 + h, x0:x0 + w] = np.clip(col, 0, 255)
        Hm[y0:y0 + h, x0:x0 + w] = hgt

    def cloth(base, h, w, amount=0.10, weave=0.05):
        n = noise(rng, h, w, 10, 10) * 0.5 + noise(rng, h, w, 40, 40) * 0.5
        wv = rng.random((h, w))
        return base[None, None, :] * (1 - amount + 2 * amount * n + weave * (wv - 0.5))[..., None]

    def skin_tex(h, w):
        n = noise(rng, h, w, 7, 7)
        return mix(np.broadcast_to(SKIN, (h, w, 3)) * (0.96 + 0.06 * noise(rng, h, w, 30, 30))[..., None],
                   np.broadcast_to(SKIN_RED, (h, w, 3)), n * 0.12)

    full = lambda c, h, w: np.broadcast_to(np.asarray(c, float), (h, w, 3))

    # ---- govde ----
    h, w, U, V = grid("torso")
    F, du = V * 1.26 - 0.24, np.abs(U - 0.5)
    folds = noise(rng, h, w, 5, 18) - 0.5
    col = cloth(PANTS, h, w) * (1 + 0.12 * folds)[..., None]
    hg = 0.10 * folds
    belt = band(F, 0.115, 0.175, 0.004)
    col = mix(col, cloth(BELT, h, w, 0.06, 0.02), belt)
    hg = hg * (1 - belt) + 0.2 * belt
    buckle = band(F, 0.12, 0.17, 0.003) * band(U, 0.47, 0.53, 0.003)
    col = mix(col, full([150, 142, 118], h, w), buckle)
    hg += 0.08 * buckle
    sh = sstep(0.176, 0.184, F)
    col = mix(col, cloth(SHIRT, h, w, 0.07) * (1 + 0.08 * folds)[..., None], sh)
    vest = cloth(VEST, h, w, 0.08, 0.07)
    molle = sstep(0.25, 0.75, 0.5 + 0.5 * np.sin(F * 2 * math.pi * 15))
    stitch = (0.5 + 0.5 * np.sin(U * 2 * math.pi * 24)) > 0.12
    vest = vest * (0.86 + 0.14 * molle * stitch)[..., None]
    armhole = 0.86 - 0.17 * np.exp(-((du - 0.25) / 0.075) ** 2)
    vmask = band(F, 0.265, 1.2, 0.006) * (1 - sstep(armhole - 0.01, armhole + 0.01, F))
    col = mix(col, vest, vmask)
    zipm = vmask * band(du, 0.0, 0.006, 0.003)
    col = mix(col, vest * 0.5, zipm)
    trim = vmask * band(F, 0.268, 0.295, 0.004)
    col = mix(col, cloth(STRAP, h, w, 0.05), trim)
    strap = band(du, 0.095, 0.175, 0.006) * sstep(0.80, 0.84, F)
    col = mix(col, vest, strap)
    vm = np.maximum(vmask, strap)
    hg = hg * (1 - vm) + vm * (0.38 + 0.06 * molle * stitch) - 0.12 * zipm + 0.05 * trim
    neckline = 0.905 + 0.85 * du
    sk = sstep(neckline - 0.008, neckline + 0.008, F) * (1 - strap)
    col = mix(col, skin_tex(h, w), sk)
    collar = band(F, neckline - 0.022, neckline - 0.002, 0.004) * (1 - vm)
    col = mix(col, col * 0.78, collar)
    hg = hg * (1 - sk)
    put("torso", col, hg)

    # ---- bacak ----
    h, w, U, V = grid("leg")
    s, du = (1 - V) * 2, np.abs(U - 0.5)
    wr = noise(rng, h, w, 3, 16) - 0.5
    knee_w = np.exp(-((s - 1.0) / 0.22) ** 2) + np.exp(-((s - 0.08) / 0.15) ** 2) + np.exp(-((s - 1.5) / 0.1) ** 2)
    fold = wr * (0.5 + 1.2 * knee_w) + 0.35 * np.sin(s * 40 + 6 * noise(rng, h, w, 4, 4)) * knee_w * 0.5
    col = cloth(PANTS, h, w) * (1 + 0.10 * fold)[..., None]
    hg = 0.14 * fold
    seam = band(U, 0.245, 0.255, 0.002) + band(U, 0.745, 0.755, 0.002)
    col = mix(col, col * 0.8, seam * 0.7)
    pk = band(s, 0.42, 0.80, 0.008) * band(U, 0.13, 0.37, 0.006)
    pk_in = band(s, 0.435, 0.785, 0.004) * band(U, 0.14, 0.36, 0.004)
    flap = band(s, 0.42, 0.52, 0.004) * band(U, 0.13, 0.37, 0.004)
    col = mix(col, col * 0.90, pk)
    col = mix(col, col * 0.62, pk * (1 - pk_in))
    col = mix(col, col * 0.72, band(s, 0.515, 0.527, 0.003) * pk)
    hg = hg * (1 - 0.5 * pk) + 0.2 * pk + 0.06 * flap
    knee = band(s, 0.86, 1.22, 0.012) * band(U, 0.30, 0.70, 0.012)
    cap = band(s, 0.93, 1.15, 0.012) * band(U, 0.37, 0.63, 0.012)
    col = mix(col, cloth(BLACK + 16, h, w, 0.07, 0.06), knee)
    col = mix(col, cloth(BLACK + 40, h, w, 0.04, 0.02), cap)
    kstrap = band(s, 0.98, 1.06, 0.006) * (1 - band(U, 0.30, 0.70, 0.012))
    col = mix(col, cloth(BLACK + 10, h, w, 0.05), kstrap)
    hg = hg * (1 - knee) + 0.28 * knee + 0.16 * cap + 0.08 * kstrap
    bt = sstep(1.57, 1.60, s)
    bootc = cloth(BLACK, h, w, 0.10, 0.03)
    tongue = band(du, 0.0, 0.055, 0.004)
    lace = tongue * ((0.5 + 0.5 * np.sin(s * 2 * math.pi * 17)) > 0.6)
    eyelet = band(du, 0.05, 0.066, 0.003) * ((0.5 + 0.5 * np.sin(s * 2 * math.pi * 17)) > 0.7)
    bootc = mix(bootc, bootc * 0.7, tongue)
    bootc = mix(bootc, full([92, 88, 80], h, w), lace)
    bootc = mix(bootc, full([120, 116, 108], h, w), eyelet)
    col = mix(col, bootc, bt)
    cuff = band(s, 1.50, 1.60, 0.01)
    hg = hg * (1 - bt) + bt * (0.22 + 0.06 * lace - 0.04 * tongue) + 0.12 * cuff * (1 - bt)
    dirt = sstep(1.1, 1.6, s) * noise(rng, h, w, 9, 9) * (1 - bt)
    col = mix(col, col * np.array([0.86, 0.82, 0.74]), dirt * 0.6)
    put("leg", col, hg)

    # ---- bot ----
    h, w, U, V = grid("boot")
    du = np.abs(U - 0.5)
    col = cloth(BLACK, h, w, 0.10, 0.03)
    sole = sstep(0.42, 0.44, du)
    col = mix(col, full([58, 52, 46], h, w), sole)
    welt = band(du, 0.39, 0.425, 0.004)
    col = mix(col, full([20, 20, 20], h, w), welt)
    toecap = band(V, 0.60, 0.615, 0.004) * (1 - sole)
    col = mix(col, col * 0.6, toecap)
    lace = band(du, 0.0, 0.06, 0.004) * band(V, 0.12, 0.52, 0.01)
    col = mix(col, full([92, 88, 80], h, w), lace * ((0.5 + 0.5 * np.sin(V * 2 * math.pi * 14)) > 0.6))
    col = mix(col, col * 1.5 + 8, band(V, 0.68, 0.95, 0.04) * band(du, 0, 0.1, 0.04) * 0.45)
    put("boot", col, 0.05 * lace - 0.05 * welt - 0.03 * toecap)

    # ---- kol ----
    h, w, U, V = grid("arm")
    s = (1 - V) * 2.06 - 0.06
    col = skin_tex(h, w)
    col = mix(col, full(SKIN_RED, h, w), np.exp(-((s - 1.0) / 0.12) ** 2) * (np.abs(wrap((U - 0.0) * 2 * math.pi)) < 1.2) * 0.25)
    slv = sstep(0.36, 0.34, s)
    wr = noise(rng, h, w, 4, 10) - 0.5
    col = mix(col, cloth(SHIRT, h, w, 0.07) * (1 + 0.1 * wr)[..., None], slv)
    hem = band(s, 0.30, 0.345, 0.004)
    col = mix(col, col * 0.8, hem)
    hg = slv * (0.12 + 0.08 * wr) + 0.05 * hem
    back = (np.abs(wrap(U * 2 * math.pi)) < 1.9).astype(float)
    pad = band(s, 0.84, 1.18, 0.012) * back
    col = mix(col, cloth(BLACK + 16, h, w, 0.06, 0.05), pad)
    pstrap = band(s, 0.97, 1.05, 0.006) * (1 - back)
    col = mix(col, cloth(BLACK + 10, h, w, 0.05), pstrap)
    gl = sstep(1.60, 1.63, s)
    col = mix(col, cloth(BLACK + 6, h, w, 0.10, 0.05), gl)
    cuff = band(s, 1.63, 1.73, 0.005)
    col = mix(col, cloth(STRAP, h, w, 0.05), cuff)
    hg = hg + 0.2 * pad + 0.07 * pstrap + 0.1 * gl + 0.07 * cuff
    put("arm", col, hg)

    # ---- el ----
    h, w, U, V = grid("hand")
    du = np.abs(U - 0.5)
    col = cloth(BLACK + 6, h, w, 0.10, 0.05)
    # el ayasi/ustu genis yuzler u=.5 (on) ve u=0/1 (arka) cevresinde; parmak cizgileri
    fing = ((0.5 + 0.5 * np.cos(U * 2 * math.pi * 8)) > 0.93) * sstep(0.5, 0.42, V)
    col = mix(col, col * 0.35, fing)
    kn = band(V, 0.50, 0.72, 0.02) * (band(du, 0.0, 0.14, 0.02) + sstep(0.36, 0.38, du))
    col = mix(col, cloth(BLACK + 44, h, w, 0.04, 0.02), np.clip(kn, 0, 1))
    put("hand", col, 0.08 * np.clip(kn, 0, 1) - 0.1 * fing)

    # ---- boyun ----
    h, w, U, V = grid("neck")
    du = np.abs(U - 0.5)
    col = skin_tex(h, w)
    col = mix(col, full(SKIN_SH, h, w), sstep(0.55, 1.0, V) * 0.45)
    nh = sstep(0.34, 0.38, du) * sstep(0.35, 0.55, V)
    st = noise(rng, h, w, 50, 2)
    col = mix(col, mix(full(HAIR, h, w) * 0.7, full(HAIR_HI, h, w), st), nh)
    put("neck", col, nh * (0.15 + 0.1 * st))

    # ---- at kuyrugu ----
    h, w, U, V = grid("hair")
    st = noise(rng, h, w, 60, 2) * 0.7 + noise(rng, h, w, 14, 2) * 0.3
    col = mix(full(HAIR, h, w) * 0.7, full(HAIR_HI, h, w), st)
    col = col * (0.8 + 0.4 * np.exp(-((V - 0.55) / 0.2) ** 2))[..., None]  # parlama bandi
    tie = band(V, 0.80, 0.87, 0.008)
    col = mix(col, full(BLACK + 8, h, w), tie)
    put("hair", col, 0.14 * (st - 0.5) * (1 - tie) + 0.08 * tie)

    # ---- techizat ----
    h, w, U, V = grid("gear")
    col = cloth(VEST + 8, h, w, 0.08, 0.07)
    top = V > 0.5
    vv = np.where(top, (V - 0.5) * 2, V * 2)
    e = np.minimum(np.minimum(U, 1 - U), np.minimum(vv, 1 - vv))
    col = col * (0.55 + 0.45 * sstep(0.0, 0.16, e))[..., None]  # kenar golgesi
    col = mix(col, col * 0.6, top * band(vv, 0.60, 0.64, 0.01))
    col = mix(col, col * 1.12, top * sstep(0.64, 0.66, vv) * 1.0)
    col = mix(col, full([128, 124, 114], h, w), top * band(vv, 0.50, 0.59, 0.01) * band(U, 0.45, 0.55, 0.01))
    grip = (~top) * band(U, 0.28, 0.72, 0.02) * band(vv, 0.10, 0.90, 0.02)
    col = mix(col, cloth(BLACK - 8, h, w, 0.08), grip)
    col = mix(col, col * 1.5, grip * band(U, 0.30, 0.36, 0.01))
    put("gear", col, np.zeros((h, w)))

    # ---- kafa ----
    h, w, U, V = grid("head")
    du = np.abs(U - 0.5)
    zz = V * 8.55 + 0.2
    ang = du * 2 * math.pi
    col = skin_tex(h, w)
    hg = np.zeros((h, w))
    col = mix(col, full(SKIN_SH, h, w), sstep(1.3, 0.2, zz) * 0.55)
    col = mix(col, full(SKIN_SH, h, w), sstep(0.7, 1.3, ang) * 0.25)
    col = mix(col, full(SKIN_RED, h, w), np.exp(-(((ang - 0.62) / 0.28) ** 2 + ((zz - 3.2) / 0.6) ** 2)) * 0.40)
    col = mix(col, full(SKIN_RED, h, w), np.exp(-((ang / 0.14) ** 2 + ((zz - 3.4) / 0.4) ** 2)) * 0.22)
    # burun
    col = mix(col, full(SKIN_SH, h, w), band(ang, 0.11, 0.17, 0.04) * band(zz, 3.2, 4.2, 0.3) * 0.35)
    col = mix(col, full([92, 52, 44], h, w), np.exp(-(((ang - 0.085) / 0.04) ** 2 + ((zz - 3.12) / 0.09) ** 2)) * 0.85)
    col = mix(col, col * 1.07, np.exp(-((ang / 0.06) ** 2 + ((zz - 3.75) / 0.45) ** 2)) * 0.7)
    # gozler
    ea, ez, ew, eh = 0.42, 4.47, 0.185, 0.21
    ex = (ang - ea) / ew
    lid_top = ez + eh * np.sqrt(np.clip(1 - ex ** 2, 0, 1)) * 0.95
    lid_bot = ez - eh * np.sqrt(np.clip(1 - ex ** 2, 0, 1)) * 0.70
    inside = (np.abs(ex) < 1) * band(zz, lid_bot, lid_top, 0.015)
    e2 = ex ** 2 + ((zz - ez) / (eh * 1.9)) ** 2
    col = mix(col, full(SKIN_SH * 0.9, h, w), sstep(2.4, 0.9, e2) * 0.45)
    col = mix(col, full([226, 220, 214], h, w), inside)
    ir = ((ang - ea + 0.01) / 0.085) ** 2 + ((zz - ez - 0.01) / 0.185) ** 2
    col = mix(col, full([70, 98, 84], h, w), sstep(1.05, 0.85, ir) * inside)
    col = mix(col, full([40, 60, 54], h, w), band(ir, 0.75, 1.05, 0.05) * inside)
    col = mix(col, full([12, 10, 10], h, w), sstep(0.26, 0.16, ir) * inside)
    gl = ((ang - ea + 0.045) / 0.022) ** 2 + ((zz - ez - 0.07) / 0.045) ** 2
    col = mix(col, full([250, 250, 250], h, w), sstep(1.0, 0.5, gl) * inside)
    col = mix(col, col * 0.72, inside * sstep(lid_top - 0.09, lid_top, zz) * 0.8)  # kapak golgesi
    lash = band(zz, lid_top - 0.012, lid_top + 0.07, 0.015) * (np.abs(ex) < 1.12)
    col = mix(col, full([26, 18, 16], h, w), lash)
    wing = band(zz, lid_top - 0.01 + (ex - 1) * 0.12, lid_top + 0.05 + (ex - 1) * 0.12, 0.015) * band(ex, 0.95, 1.3, 0.05)
    col = mix(col, full([26, 18, 16], h, w), wing * 0.9)
    col = mix(col, full([96, 60, 52], h, w), band(zz, lid_bot - 0.035, lid_bot + 0.005, 0.012) * (np.abs(ex) < 0.95) * 0.6)
    crease = band(zz, lid_top + 0.13, lid_top + 0.17, 0.02) * (np.abs(ex) < 0.95)
    col = mix(col, full(SKIN_SH * 0.9, h, w), crease * 0.5)
    hg -= 0.05 * inside
    # kaslar
    bx = np.clip((ang - 0.20) / 0.50, 0, 1)
    bz = 5.12 + 0.20 * np.sin(bx * math.pi * 0.75) - 0.10 * bx
    bth = 0.085 * (1 - 0.65 * bx)
    brow = band(zz, bz - bth, bz + bth, 0.03) * band(ang, 0.20, 0.70, 0.03)
    col = mix(col, full(HAIR * 0.9, h, w), brow * (0.7 + 0.3 * noise(rng, h, w, 60, 4)))
    hg += 0.03 * brow
    # dudaklar
    lw, lc = 0.33, 2.45
    lx = np.clip(ang / lw, 0, 1)
    prof = np.sqrt(np.clip(1 - lx ** 2, 0, 1))
    up_h = (0.17 + 0.05 * np.exp(-((ang - 0.07) / 0.06) ** 2) - 0.03 * np.exp(-(ang / 0.04) ** 2)) * prof
    upper = band(zz, lc, lc + up_h, 0.02) * (ang < lw)
    lower = band(zz, lc - 0.25 * prof, lc, 0.02) * (ang < lw)
    col = mix(col, full([164, 86, 84], h, w), upper * 0.92)
    col = mix(col, full([186, 104, 98], h, w), lower * 0.92)
    col = mix(col, full([214, 140, 130], h, w), lower * np.exp(-((ang / 0.14) ** 2 + ((zz - lc + 0.12) / 0.06) ** 2)) * 0.6)
    mline = band(zz, lc - 0.022, lc + 0.022, 0.012) * (ang < lw * 1.04)
    col = mix(col, full([88, 40, 42], h, w), mline)
    col = mix(col, full(SKIN_SH, h, w), np.exp(-((ang / 0.2) ** 2 + ((zz - 1.95) / 0.13) ** 2)) * 0.35)
    hg += 0.05 * (upper + lower) - 0.07 * mline
    # sac
    hl = np.where(ang < 0.85, 6.9 - 0.75 * (ang / 0.85) ** 2,
                  np.where(ang < 1.5, 6.15 - (ang - 0.85) / 0.65 * 3.6, 2.55 - sstep(1.5, 1.9, ang) * 2.6))
    st = noise(rng, h, w, 90, 3) * 0.6 + noise(rng, h, w, 24, 3) * 0.4
    hl = hl + 0.10 * np.sin(U * 2 * math.pi * 26) + 0.25 * (noise(rng, h, w, 40, 1) - 0.5)
    hair = mix(full(HAIR, h, w) * 0.7, full(HAIR_HI, h, w), st)
    hair = hair * (0.82 + 0.40 * np.exp(-((zz - 7.2) / 0.9) ** 2))[..., None]
    hm = sstep(hl - 0.1, hl + 0.1, zz)
    col = mix(col, col * 0.72, sstep(hl - 0.6, hl, zz) * (1 - hm) * 0.7)
    col = mix(col, hair, hm)
    hg = hg * (1 - hm) + hm * (0.26 + 0.14 * (st - 0.5))
    put("head", col, hg)
    return C, Hm


def sample_bilinear(img, u, v):
    """img: (H,W[,k]) ustten alta; u,v atlas koordinati (v yukari)."""
    Hh, Ww = img.shape[:2]
    x = np.clip(u * Ww - 0.5, 0, Ww - 1.001)
    y = np.clip((1 - v) * Hh - 0.5, 0, Hh - 1.001)
    x0, y0 = x.astype(int), y.astype(int)
    tx, ty = x - x0, y - y0
    if img.ndim == 3:
        tx, ty = tx[:, None], ty[:, None]
    return (img[y0, x0] * (1 - tx) * (1 - ty) + img[y0, x0 + 1] * tx * (1 - ty)
            + img[y0 + 1, x0] * (1 - tx) * ty + img[y0 + 1, x0 + 1] * tx * ty)


# ==========================================================================
# Goruntu yardimcilari (PIL gerektirmez)
# ==========================================================================
def downsample(img, f):
    h, w = img.shape[0] // f, img.shape[1] // f
    return img[:h * f, :w * f].reshape(h, f, w, f, -1).mean(axis=(1, 3))


def median_cut(img, ncol=256):
    px = img.reshape(-1, 3).astype(np.int32)
    boxes = [np.arange(len(px))]

    def score(ix):
        p = px[ix]
        r = p.max(axis=0) - p.min(axis=0)
        return (float(r.max()) * len(ix), int(r.argmax()))

    scores = [score(boxes[0])]
    while len(boxes) < ncol:
        i = max(range(len(boxes)), key=lambda k: scores[k][0])
        if scores[i][0] <= 0:
            break
        ix, ch = boxes[i], scores[i][1]
        vals = px[ix, ch]
        med = np.median(vals)
        lo = ix[vals <= med]
        hi = ix[vals > med]
        if len(hi) == 0:
            lo, hi = ix[vals < med], ix[vals >= med]
        if len(lo) == 0 or len(hi) == 0:
            scores[i] = (0, 0)
            continue
        boxes[i], scores[i] = lo, score(lo)
        boxes.append(hi)
        scores.append(score(hi))
    pal = np.zeros((256, 3), np.uint8)
    idx = np.zeros(len(px), np.uint8)
    for k, ix in enumerate(boxes):
        pal[k] = np.round(px[ix].mean(axis=0))
        idx[ix] = k
    return pal, idx.reshape(img.shape[:2])


def write_bmp8(path, pal, idx):
    h, w = idx.shape
    pad = (4 - w % 4) % 4
    rows = b"".join(idx[y].tobytes() + b"\0" * pad for y in range(h - 1, -1, -1))
    off = 14 + 40 + 1024
    with open(path, "wb") as f:
        f.write(b"BM" + struct.pack("<IHHI", off + len(rows), 0, 0, off))
        f.write(struct.pack("<IiiHHIIiiII", 40, w, h, 1, 8, 0, len(rows), 2835, 2835, 256, 256))
        f.write(b"".join(bytes((int(c[2]), int(c[1]), int(c[0]), 0)) for c in pal))
        f.write(rows)


def save_png(path, rgb):
    """rgb: (H,W,3) uint8, ustten alta."""
    h, w = rgb.shape[:2]
    im = bpy.data.images.new("tmp_save", w, h, alpha=False)
    px = np.ones((h, w, 4), np.float32)
    px[..., :3] = rgb[::-1].astype(np.float32) / 255.0
    im.pixels.foreach_set(px.ravel())
    im.filepath_raw, im.file_format = path, "PNG"
    im.save()
    bpy.data.images.remove(im)


def load_pixels(path):
    im = bpy.data.images.load(path)
    w, h = im.size
    a = np.empty(w * h * 4, np.float32)
    im.pixels.foreach_get(a)
    bpy.data.images.remove(im)
    return a.reshape(h, w, 4)[::-1]


# ==========================================================================
# Blender
# ==========================================================================
def to_object(name, m, tri_filter=None):
    tris = [t for t in m.tris if tri_filter is None or tri_filter(t)]
    if getattr(m, "flipped", False):
        tris = [(t[0], t[2], t[1], t[3], t[5], t[4], t[6]) for t in tris]
    used = sorted({i for t in tris for i in t[:3]})
    remap = {i: k for k, i in enumerate(used)}
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(m.P[i]) for i in used], [], [tuple(remap[i] for i in t[:3]) for t in tris])
    uvl = me.uv_layers.new(name="UVMap")
    uvl.data.foreach_set("uv", np.array([c for t in tris for uv in t[3:6] for c in uv], np.float32))
    me.polygons.foreach_set("use_smooth", [True] * len(tris))
    me.update()
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    return ob, used


def node_material(name):
    mat = bpy.data.materials.new(name)
    try:
        mat.use_nodes = True
    except Exception:
        pass
    nt = mat.node_tree
    nt.nodes.clear()
    return mat, nt


def diffuse_material(name, image=None, color=(0.8, 0.8, 0.8, 1)):
    mat, nt = node_material(name)
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfDiffuse")
    bsdf.inputs["Color"].default_value = color
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    if image is not None:
        tex = nt.nodes.new("ShaderNodeTexImage")
        tex.image = image
        nt.links.new(tex.outputs["Color"], bsdf.inputs["Color"])
        nt.nodes.active = tex
    return mat


def setup_world(top, bottom):
    world = bpy.data.worlds.new("world")
    try:
        world.use_nodes = True
    except Exception:
        pass
    nt = world.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputWorld")
    bg = nt.nodes.new("ShaderNodeBackground")
    geo = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    mr = nt.nodes.new("ShaderNodeMapRange")
    mr.inputs["From Min"].default_value, mr.inputs["From Max"].default_value = -1, 1
    mr.inputs["To Min"].default_value, mr.inputs["To Max"].default_value = bottom, top
    nt.links.new(geo.outputs["Generated"], sep.inputs[0])  # dunya icin: isin yonu
    nt.links.new(sep.outputs["Z"], mr.inputs["Value"])
    nt.links.new(mr.outputs["Result"], bg.inputs["Strength"])
    nt.links.new(bg.outputs["Background"], out.inputs["Surface"])
    bpy.context.scene.world = world


def bake_lighting(low, high, hmap):
    """Yuksek poligondan dusuk poligona isik bake'i. Doner: (PAINT,PAINT) golgeleme, maske."""
    scn = bpy.context.scene
    scn.render.engine = "CYCLES"
    scn.cycles.device = "CPU"
    scn.cycles.samples = 96
    scn.cycles.use_denoising = False
    setup_world(1.25, 0.30)

    # yuksek poligon: yukseklik haritasiyla sekillendir
    uv = np.array(high.vuv)
    high.P = high.P + high.normals * sample_bilinear(hmap, uv[:, 0], uv[:, 1])[:, None]
    high.recalc_normals()
    hob, _ = to_object("ayla_high", high)
    hob.data.materials.append(diffuse_material("high_white", color=(0.8, 0.8, 0.8, 1)))

    tob, _ = to_object("bake_target", low, lambda t: low.part_bake[t[6]])
    img = bpy.data.images.new("bake", PAINT, PAINT, alpha=True, float_buffer=True)
    img.colorspace_settings.name = "Non-Color"
    px = np.zeros((PAINT, PAINT, 4), np.float32)
    img.pixels.foreach_set(px.ravel())
    tob.data.materials.append(diffuse_material("bake_mat", image=img))

    for o in bpy.context.scene.objects:
        o.select_set(False)
    hob.select_set(True)
    tob.select_set(True)
    bpy.context.view_layer.objects.active = tob
    bk = scn.render.bake
    bk.use_selected_to_active = True
    bk.cage_extrusion = 0.9
    bk.max_ray_distance = 2.2
    bk.margin = 12
    bk.use_clear = False
    bk.use_pass_direct, bk.use_pass_indirect, bk.use_pass_color = True, True, False
    bpy.ops.object.bake(type="DIFFUSE", pass_filter={"DIRECT", "INDIRECT"}, use_selected_to_active=True,
                        cage_extrusion=0.9, max_ray_distance=2.2, margin=12, use_clear=False)
    a = np.empty(PAINT * PAINT * 4, np.float32)
    img.pixels.foreach_get(a)
    a = a.reshape(PAINT, PAINT, 4)[::-1]
    bpy.data.objects.remove(tob)
    hob.hide_render = True
    hob.hide_viewport = True
    return a[..., :3].mean(axis=2), a[..., 3] > 0.5, hob


def build_armature(sk, scale_hint):
    arm = bpy.data.armatures.new("ayla_skeleton")
    ob = bpy.data.objects.new("ayla_skeleton", arm)
    bpy.context.scene.collection.objects.link(ob)
    bpy.context.view_layer.objects.active = ob
    bpy.ops.object.mode_set(mode="EDIT")
    children = {}
    for i, p in enumerate(sk.parents):
        children.setdefault(p, []).append(i)
    ebs = []
    for i, name in enumerate(sk.names):
        eb = arm.edit_bones.new(name)
        head = np.array(sk.world[i])
        kids = [k for k in children.get(i, []) if np.linalg.norm(np.array(sk.world[k]) - head) > 0.2]
        tail = np.array(sk.world[kids[0]]) if len(kids) == 1 else head + np.array([0, 0, 1.5 * scale_hint])
        if len(kids) == 0 and sk.parents[i] >= 0:
            d = head - np.array(sk.world[sk.parents[i]])
            if np.linalg.norm(d) > 0.2:
                tail = head + nrm(d) * 2.0 * scale_hint
        eb.head, eb.tail = tuple(head), tuple(tail)
        ebs.append(eb)
    for i, p in enumerate(sk.parents):
        if p >= 0:
            ebs[i].parent = ebs[p]
    bpy.ops.object.mode_set(mode="OBJECT")
    return ob


def render_views(ob, fwd, tex_img, out_path, tris):
    scn = bpy.context.scene
    scn.render.engine = "CYCLES"
    scn.cycles.samples = 48
    try:
        scn.cycles.use_denoising = True
    except Exception:
        pass
    scn.render.film_transparent = True
    scn.render.resolution_x, scn.render.resolution_y, scn.render.resolution_percentage = 500, 1000, 100
    scn.view_settings.view_transform = "Standard"
    setup_world(1.0, 0.85)

    mat, nt = node_material("ayla_preview")
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    em = nt.nodes.new("ShaderNodeBsdfDiffuse")
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = tex_img
    nt.links.new(tex.outputs["Color"], em.inputs["Color"])
    nt.links.new(em.outputs["BSDF"], out.inputs["Surface"])

    wmat, wnt = node_material("ayla_wire")
    wout = wnt.nodes.new("ShaderNodeOutputMaterial")
    wem = wnt.nodes.new("ShaderNodeEmission")
    wire = wnt.nodes.new("ShaderNodeWireframe")
    wire.use_pixel_size = True
    wire.inputs["Size"].default_value = 1.4
    mixn = wnt.nodes.new("ShaderNodeMix")
    mixn.data_type = "RGBA"
    mixn.inputs["A"].default_value = (0.13, 0.17, 0.24, 1)
    mixn.inputs["B"].default_value = (0.95, 0.96, 1.0, 1)
    wnt.links.new(wire.outputs["Fac"], mixn.inputs["Factor"])
    wnt.links.new(mixn.outputs["Result"], wem.inputs["Color"])
    wnt.links.new(wem.outputs["Emission"], wout.inputs["Surface"])

    P = np.array([v.co[:] for v in ob.data.vertices])
    lo, hi = P.min(axis=0), P.max(axis=0)
    C = (lo + hi) / 2
    cam = bpy.data.cameras.new("cam")
    cam.type = "ORTHO"
    cam.ortho_scale = (hi[2] - lo[2]) * 1.06
    cam.sensor_fit = "VERTICAL"
    cob = bpy.data.objects.new("cam", cam)
    scn.collection.objects.link(cob)
    scn.camera = cob
    sun = bpy.data.lights.new("sun", "SUN")
    sun.energy, sun.angle = 2.2, math.radians(25)
    sob = bpy.data.objects.new("sun", sun)
    scn.collection.objects.link(sob)

    from mathutils import Vector
    base = math.atan2(fwd[1], fwd[0])
    shots = [(0, mat), (40, mat), (90, mat), (180, mat), (40, wmat)]
    tmp = os.path.join(os.path.dirname(out_path), "_view.png")
    tiles = []
    for deg, mt in shots:
        a = base + math.radians(deg)
        d = Vector((math.cos(a), math.sin(a), 0.0))  # modelden kameraya
        cob.location = Vector(C) + d * 200
        cob.rotation_euler = (-d).to_track_quat("-Z", "Y").to_euler()
        ld = (d + Vector((-d.y, d.x, 0)) * 0.5 + Vector((0, 0, 0.9))).normalized()
        sob.rotation_euler = (-ld).to_track_quat("-Z", "Y").to_euler()
        ob.data.materials.clear()
        ob.data.materials.append(mt)
        scn.render.filepath = tmp
        scn.render.image_settings.file_format = "PNG"
        scn.render.image_settings.color_mode = "RGBA"
        bpy.ops.render.render(write_still=True)
        px = load_pixels(tmp)
        bg = np.array([0.135, 0.15, 0.18]) * (0.8 + 0.4 * np.linspace(1, 0, px.shape[0]))[:, None, None]
        tiles.append(px[..., :3] * px[..., 3:4] + bg * (1 - px[..., 3:4]))
    os.remove(tmp)
    sheet = np.concatenate(tiles, axis=1)
    save_png(out_path, np.clip(sheet * 255, 0, 255).astype(np.uint8))
    ob.data.materials.clear()
    ob.data.materials.append(mat)
    bpy.data.objects.remove(cob)
    bpy.data.objects.remove(sob)


# ==========================================================================
# Disa aktarim
# ==========================================================================
def write_smd(path, sk, m):
    with open(path, "w", newline="\r\n") as f:
        f.write("version 1\nnodes\n")
        for i, (n, p) in enumerate(zip(sk.names, sk.parents)):
            f.write(f'{i} "{n}" {p}\n')
        f.write("end\nskeleton\ntime 0\n")
        for i, loc in enumerate(sk.local):
            f.write(f"{i} " + " ".join(f"{x:.6f}" for x in loc) + "\n")
        f.write("end\ntriangles\n")
        for t in m.tris:
            f.write(TEXNAME + "\n")
            for k in range(3):
                i = t[k]
                p, n, uv = m.P[i], m.normals[i], t[3 + k]
                f.write(f"{m.bone[i]:3d} {p[0]:.4f} {p[1]:.4f} {p[2]:.4f} {n[0]:.4f} {n[1]:.4f} {n[2]:.4f} {uv[0]:.5f} {uv[1]:.5f}\n")
        f.write("end\n")


def write_obj(path, m):
    base = os.path.splitext(os.path.basename(path))[0]
    with open(os.path.splitext(path)[0] + ".mtl", "w") as f:
        f.write(f"newmtl {base}\nKa 1 1 1\nKd 1 1 1\nmap_Kd {base}.png\n")
    with open(path, "w") as f:
        f.write(f"mtllib {base}.mtl\no {base}\n")
        for p in m.P:
            f.write(f"v {p[0]:.4f} {p[1]:.4f} {p[2]:.4f}\n")
        for n in m.normals:
            f.write(f"vn {n[0]:.4f} {n[1]:.4f} {n[2]:.4f}\n")
        faces, k = [], 1
        for t in m.tris:
            for j in range(3):
                f.write(f"vt {t[3 + j][0]:.5f} {t[3 + j][1]:.5f}\n")
            faces.append(" ".join(f"{t[j] + 1}/{k + j}/{t[j] + 1}" for j in range(3)))
            k += 3
        f.write(f"usemtl {base}\n")
        for fc in faces:
            f.write("f " + fc + "\n")


def main():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:]
    ap = argparse.ArgumentParser()
    ap.add_argument("--skeleton", help="decompile edilmis CS 1.6 referans SMD dosyasi")
    ap.add_argument("--out", default=os.path.join(HERE, "output"))
    ap.add_argument("--flip-winding", action="store_true")
    ap.add_argument("--no-render", action="store_true")
    a = ap.parse_known_args(argv)[0]
    os.makedirs(a.out, exist_ok=True)

    bpy.ops.wm.read_factory_settings(use_empty=True)
    sk = Skeleton.from_smd(a.skeleton) if a.skeleton else Skeleton.default()
    low = build_character(sk, 1)
    low.finalize(flip=a.flip_winding)
    high = build_character(sk, 4)
    high.finalize()
    fwd = low.frame[0]

    color, hmap = paint()
    light, mask, hob = bake_lighting(low, high, hmap)

    # bake edilen isigi renge uygula
    ref = np.percentile(light[mask], 80)
    shade = np.where(mask, np.clip(light / ref, 0.42, 1.35), 1.0)
    shade = 0.30 + 0.70 * shade ** 0.75
    final = np.clip(downsample(color * shade[..., None], PAINT // TEX), 0, 255).astype(np.uint8)
    png = os.path.join(a.out, "ayla.png")
    save_png(png, final)
    pal, idx = median_cut(final)
    write_bmp8(os.path.join(a.out, TEXNAME), pal, idx)
    write_smd(os.path.join(a.out, "ayla.smd"), sk, low)
    write_obj(os.path.join(a.out, "ayla.obj"), low)

    # Blender sahnesi: oyun mesh'i + iskelet + agirliklar
    ob, used = to_object("ayla", low)
    for name in sk.names:
        ob.vertex_groups.new(name=name)
    for k, i in enumerate(used):
        ob.vertex_groups[low.bone[i]].add([k], 1.0, "REPLACE")
    scale_hint = (low.P[:, 2].max() - low.P[:, 2].min()) / 70.0
    arm = build_armature(sk, scale_hint)
    ob.parent = arm
    ob.modifiers.new("Armature", "ARMATURE").object = arm
    tex_img = bpy.data.images.load(png)
    tex_img.pack()
    ob.data.materials.append(diffuse_material("ayla", image=tex_img))

    if not a.no_render:
        arm.hide_render = True
        render_views(ob, fwd, bpy.data.images.load(os.path.join(a.out, TEXNAME)), os.path.join(a.out, "preview.png"), low.tris)
        ob.data.materials.clear()
        ob.data.materials.append(bpy.data.materials["ayla"])
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(a.out, "ayla.blend"))

    ext = low.P.max(axis=0) - low.P.min(axis=0)
    print(f"[ayla] ucgen: {len(low.tris)}  vertex: {len(low.P)}  kemik: {len(sk.names)}  (yuksek poligon: {len(high.tris)} ucgen)")
    print(f"[ayla] boyut: {ext[0]:.1f} x {ext[1]:.1f} x {ext[2]:.1f}  z: {low.P[:, 2].min():.1f}..{low.P[:, 2].max():.1f}")
    assert len(low.P) <= 2048, "GoldSrc vertex siniri (2048) asildi"


if __name__ == "__main__":
    main()
