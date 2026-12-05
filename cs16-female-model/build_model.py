#!/usr/bin/env python3
"""
CS 1.6 (GoldSrc) icin dusuk poligonlu kadin oyuncu modeli ureticisi.

Uretir:
  output/ayla.smd   - referans mesh (studiomdl icin), kemik basina tek agirlik (GoldSrc kurali)
  output/ayla.bmp   - 512x512, 8-bit (256 renk) doku
  output/ayla.obj/.mtl/.png - Blender / MilkShape vb. icin
  output/preview.png - yazilimsal render onizleme

Kullanim:
  python3 build_model.py                      # dahili (yaklasik) iskelet ile
  python3 build_model.py --skeleton ref.smd   # decompile edilmis CS 1.6 referans SMD'sinin
                                              # iskeletine birebir oturtur (animasyon uyumu icin)
  python3 build_model.py --flip-winding       # model ters-yuz gorunurse
"""
import argparse
import math
import os
import numpy as np
from PIL import Image

TEX = 512
TEXNAME = "ayla.bmp"

# --------------------------------------------------------------------------
# Iskelet
# --------------------------------------------------------------------------
# Dahili iskelet: x = ileri, y = sol, z = yukari. Zemin z = -36 (GoldSrc oyuncu orijini govde ortasi).
DEFAULT_BONES = [
    # ad, ebeveyn, dunya konumu (zemin = 0 kabul edilip sonra -36 kaydirilir)
    ("Bip01", None, (0, 0, 38.5)),
    ("Bip01 Pelvis", "Bip01", (0, 0, 38.5)),
    ("Bip01 Spine", "Bip01 Pelvis", (0, 0, 41.0)),
    ("Bip01 Spine1", "Bip01 Spine", (0, 0, 45.0)),
    ("Bip01 Spine2", "Bip01 Spine1", (0, 0, 49.0)),
    ("Bip01 Spine3", "Bip01 Spine2", (0, 0, 53.0)),
    ("Bip01 Neck", "Bip01 Spine3", (0, 0, 58.5)),
    ("Bip01 Head", "Bip01 Neck", (0, 0, 61.5)),
    ("Bip01 L Clavicle", "Bip01 Neck", (0, 1.5, 57.0)),
    ("Bip01 L UpperArm", "Bip01 L Clavicle", (-0.5, 6.8, 56.5)),
    ("Bip01 L Forearm", "Bip01 L UpperArm", (-0.5, 13.0, 47.5)),
    ("Bip01 L Hand", "Bip01 L Forearm", (0.5, 18.0, 39.5)),
    ("Bip01 R Clavicle", "Bip01 Neck", (0, -1.5, 57.0)),
    ("Bip01 R UpperArm", "Bip01 R Clavicle", (-0.5, -6.8, 56.5)),
    ("Bip01 R Forearm", "Bip01 R UpperArm", (-0.5, -13.0, 47.5)),
    ("Bip01 R Hand", "Bip01 R Forearm", (0.5, -18.0, 39.5)),
    ("Bip01 L Thigh", "Bip01 Pelvis", (0, 3.6, 37.5)),
    ("Bip01 L Calf", "Bip01 L Thigh", (0.3, 3.9, 20.5)),
    ("Bip01 L Foot", "Bip01 L Calf", (-0.5, 4.0, 3.5)),
    ("Bip01 L Toe0", "Bip01 L Foot", (5.0, 4.2, 0.8)),
    ("Bip01 R Thigh", "Bip01 Pelvis", (0, -3.6, 37.5)),
    ("Bip01 R Calf", "Bip01 R Thigh", (0.3, -3.9, 20.5)),
    ("Bip01 R Foot", "Bip01 R Calf", (-0.5, -4.0, 3.5)),
    ("Bip01 R Toe0", "Bip01 R Foot", (5.0, -4.2, 0.8)),
]

# rol -> olasi kemik adlari (CS 1.6 ve HL1 adlandirmalari), sirayla denenir
ALIASES = {
    "pelvis": ["Bip01 Pelvis", "Bip01"],
    "spine": ["Bip01 Spine"],
    "spine1": ["Bip01 Spine1"],
    "spine2": ["Bip01 Spine2"],
    "spine3": ["Bip01 Spine3"],
    "neck": ["Bip01 Neck"],
    "head": ["Bip01 Head"],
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
    cx, sx = math.cos(rx), math.sin(rx)
    cy, sy = math.cos(ry), math.sin(ry)
    cz, sz = math.cos(rz), math.sin(rz)
    Rx = np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]])
    Ry = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]])
    Rz = np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])
    return Rz @ Ry @ Rx


class Skeleton:
    def __init__(self):
        self.names, self.parents, self.local, self.world = [], [], [], []

    @classmethod
    def default(cls):
        sk = cls()
        idx = {}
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
                    q1 = rest.index('"')
                    q2 = rest.rindex('"')
                    nodes[int(i)] = (rest[q1 + 1:q2], int(rest[q2 + 1:].split()[0]))
                elif section == "skeleton":
                    if line.startswith("time"):
                        in_t0 = int(line.split()[1]) == 0
                    elif in_t0:
                        t = line.split()
                        frame[int(t[0])] = tuple(float(x) for x in t[1:7])
        n = max(nodes) + 1
        mats = [None] * n
        for i in range(n):
            name, parent = nodes[i]
            loc = frame.get(i, (0, 0, 0, 0, 0, 0))
            R = angle_matrix(*loc[3:])
            p = np.array(loc[:3])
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


# --------------------------------------------------------------------------
# Mesh yardimcilari
# --------------------------------------------------------------------------
def nrm(v):
    v = np.asarray(v, float)
    l = np.linalg.norm(v)
    return v / l if l > 1e-9 else v


# doku atlasi dikdortgenleri (piksel: x0, y0, w, h)
RECTS = {
    "torso": (0, 0, 256, 224),
    "head": (256, 0, 256, 160),
    "neck": (256, 160, 96, 48),
    "hair": (352, 160, 96, 48),
    "gear": (448, 160, 64, 64),
    "leg": (0, 224, 160, 288),
    "arm": (160, 224, 128, 192),
    "hand": (160, 416, 128, 96),
    "boot": (288, 224, 160, 96),
}


def rect_uv(rect, u, v):
    x0, y0, w, h = RECTS[rect]
    px = x0 + 1 + u * (w - 2)
    py = y0 + 1 + (1 - v) * (h - 2)
    return (px / TEX, 1.0 - py / TEX)


class Mesh:
    def __init__(self):
        self.pos, self.bone, self.part = [], [], []
        self.tris = []  # (i0,i1,i2, uv0,uv1,uv2, part_id)
        self.nparts = 0
        self.part_names = []

    def new_part(self, name):
        self.part_names.append(name)
        self.nparts += 1
        return self.nparts - 1

    def add_v(self, p, bone, part):
        self.pos.append(np.asarray(p, float))
        self.bone.append(bone)
        self.part.append(part)
        return len(self.pos) - 1

    def loft(self, name, rings, rect, mirror_u=False, cap_start=True, cap_end=True):
        """rings: [(noktalar[N], kemik, v)] -> kapali tup."""
        part = self.new_part(name)
        N = len(rings[0][0])
        ids = [[self.add_v(p, b, part) for p in pts] for pts, b, _ in rings]

        def uv(j, v):
            u = j / N
            return rect_uv(rect, 1 - u if mirror_u else u, v)

        for r in range(len(rings) - 1):
            v0, v1 = rings[r][2], rings[r + 1][2]
            for j in range(N):
                j2 = (j + 1) % N
                a, b = ids[r][j], ids[r][j2]
                c, d = ids[r + 1][j], ids[r + 1][j2]
                self.tris.append((a, b, d, uv(j, v0), uv(j + 1, v0), uv(j + 1, v1), part))
                self.tris.append((a, d, c, uv(j, v0), uv(j + 1, v1), uv(j, v1), part))
        for which, do in ((0, cap_start), (-1, cap_end)):
            if not do:
                continue
            pts, b, v = rings[which]
            ci = self.add_v(np.mean(pts, axis=0), b, part)
            for j in range(N):
                j2 = (j + 1) % N
                t = (ids[which][j], ids[which][j2], ci) if which == -1 else (ids[which][j2], ids[which][j], ci)
                uvs = (uv(j, v), uv(j + 1, v), uv(j + 0.5, v)) if which == -1 else (uv(j + 1, v), uv(j, v), uv(j + 0.5, v))
                self.tris.append(t + uvs + (part,))
        return part

    def box(self, name, center, ax, ay, az, bone, rect, uvr=(0, 0, 1, 1)):
        """ax, ay, az: yari-eksen vektorleri."""
        part = self.new_part(name)
        c = np.asarray(center, float)
        corners = {}
        for sx in (-1, 1):
            for sy in (-1, 1):
                for sz in (-1, 1):
                    corners[(sx, sy, sz)] = self.add_v(c + sx * ax + sy * ay + sz * az, bone, part)
        u0, v0, u1, v1 = uvr
        quv = [rect_uv(rect, u0, v0), rect_uv(rect, u1, v0), rect_uv(rect, u1, v1), rect_uv(rect, u0, v1)]
        faces = []
        for axis in range(3):
            for s in (-1, 1):
                o = [i for i in range(3) if i != axis]
                q = []
                for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
                    k = [0, 0, 0]
                    k[axis], k[o[0]], k[o[1]] = s, a, b
                    q.append(corners[tuple(k)])
                faces.append(q)
        for q in faces:
            self.tris.append((q[0], q[1], q[2], quv[0], quv[1], quv[2], part))
            self.tris.append((q[0], q[2], q[3], quv[0], quv[2], quv[3], part))
        return part

    def finalize(self, flip=False):
        """Her parcayi disa bakacak sekilde yonlendir, puruzsuz normalleri hesapla."""
        P = np.array(self.pos)
        tris = self.tris
        # kutu yuzleri ayri ayri yonlendirilir (parca merkezine gore), tupler hacim isaretine gore
        cent = [P[[i for i, p in enumerate(self.part) if p == k]].mean(axis=0) for k in range(self.nparts)]
        vol = np.zeros(self.nparts)
        for t in tris:
            a, b, c = P[t[0]] - cent[t[6]], P[t[1]] - cent[t[6]], P[t[2]] - cent[t[6]]
            vol[t[6]] += np.dot(a, np.cross(b, c))
        out = []
        for t in tris:
            k = t[6]
            if self.part_names[k].startswith("box"):
                n = np.cross(P[t[1]] - P[t[0]], P[t[2]] - P[t[0]])
                bad = np.dot(n, (P[t[0]] + P[t[1]] + P[t[2]]) / 3 - cent[k]) < 0
            else:
                bad = vol[k] < 0
            if bad != flip:
                t = (t[0], t[2], t[1], t[3], t[5], t[4], k)
            out.append(t)
        self.tris = out
        N = np.zeros_like(P)
        for t in out:
            n = np.cross(P[t[1]] - P[t[0]], P[t[2]] - P[t[0]])
            if flip:
                n = -n
            for i in t[:3]:
                N[i] += n
        ln = np.linalg.norm(N, axis=1, keepdims=True)
        self.normals = N / np.where(ln < 1e-9, 1, ln)
        self.P = P


def ellipse_ring(c, f, side, rs, rf_front, rf_back=None, n=8, bump=None):
    rf_back = rf_front if rf_back is None else rf_back
    pts = []
    for j in range(n):
        th = 2 * math.pi * j / n
        fw = -math.cos(th)
        d = fw * (rf_front if fw > 0 else rf_back)
        if bump:
            d += bump(th)
        pts.append(c + f * d + side * math.sin(th) * rs)
    return pts


class Chain:
    """Eklem noktalarindan gecen kirik cizgi; s parametresi segment indeksi + oran."""

    def __init__(self, pts):
        self.p = [np.asarray(x, float) for x in pts]

    def pos(self, s):
        k = min(max(int(math.floor(s)), 0), len(self.p) - 2)
        return self.p[k] + (self.p[k + 1] - self.p[k]) * (s - k)

    def axis(self, s):
        n = len(self.p) - 1
        k = min(max(int(math.floor(s)), 0), n - 1)
        a = nrm(self.p[k + 1] - self.p[k])
        j = round(s)
        if 0 < j < n and abs(s - j) < 0.2:
            a = nrm(nrm(self.p[j] - self.p[j - 1]) + nrm(self.p[j + 1] - self.p[j]))
        return a


# --------------------------------------------------------------------------
# Karakter
# --------------------------------------------------------------------------
def build_character(sk):
    J = {}
    B = {}
    for role in ALIASES:
        i = sk.find(role)
        if i is not None:
            J[role], B[role] = sk.world[i], i
    need = ["pelvis", "neck", "head", "L_upperarm", "L_forearm", "L_hand", "R_upperarm", "R_forearm",
            "R_hand", "L_thigh", "L_calf", "L_foot", "R_thigh", "R_calf", "R_foot"]
    missing = [r for r in need if r not in J]
    if missing:
        raise SystemExit("Iskelette bulunamayan kemikler: " + ", ".join(missing))

    up = np.array([0, 0, 1.0])
    left = J["L_thigh"] - J["R_thigh"]
    left = nrm(left - up * np.dot(left, up))
    fwd = np.cross(left, up)
    ankle_z = (J["L_foot"][2] + J["R_foot"][2]) / 2
    S = (J["head"][2] - ankle_z) / 58.0  # dahili olcuye gore olcek
    floor = ankle_z - 3.5 * S

    m = Mesh()

    # ---- govde -----------------------------------------------------------
    pel, nk = J["pelvis"], J["neck"]
    span = nk - pel

    def bust(amount):
        return lambda th: amount * S * math.exp(-(((abs(th - math.pi)) - 0.52) / 0.36) ** 2)

    torso = [  # f, yan, on, arka, kemik, gogus
        (-0.22, 2.2, 2.0, 2.2, "pelvis", 0),
        (-0.10, 6.3, 3.6, 4.4, "pelvis", 0),
        (0.03, 6.5, 3.7, 4.5, "pelvis", 0),
        (0.15, 5.8, 3.5, 3.8, "spine", 0),
        (0.30, 4.7, 3.2, 3.1, "spine1", 0),
        (0.45, 4.9, 3.5, 3.3, "spine1", 0),
        (0.58, 5.5, 4.4, 3.6, "spine2", 0.5),
        (0.70, 5.9, 4.9, 3.8, "spine2", 1.1),
        (0.80, 6.1, 4.5, 3.8, "spine3", 0.4),
        (0.90, 6.0, 3.4, 3.4, "spine3", 0),
        (0.98, 3.9, 2.4, 2.7, "spine3", 0),
    ]
    rings = []
    for f, rs, rf, rb, role, bu in torso:
        c = pel + span * f
        b = B[role if role in B else "pelvis"]
        rings.append((ellipse_ring(c, fwd, left, rs * S, rf * S, rb * S, n=12, bump=bust(bu) if bu else None),
                      b, (f + 0.22) / 1.2))
    m.loft("torso", rings, "torso")

    # ---- bacaklar + botlar ----------------------------------------------
    leg_rings = [(0.0, 3.6, 3.9, "thigh"), (0.25, 3.3, 3.6, "thigh"), (0.6, 2.7, 2.9, "thigh"),
                 (0.92, 2.2, 2.4, "thigh"), (1.06, 2.1, 2.3, "calf"), (1.35, 2.2, 2.45, "calf"),
                 (1.7, 1.75, 1.85, "calf"), (1.97, 1.6, 1.7, "calf")]
    for sd, sgn in (("L", 1), ("R", -1)):
        ch = Chain([J[f"{sd}_thigh"], J[f"{sd}_calf"], J[f"{sd}_foot"]])
        rings = []
        for s, rs, rf, role in leg_rings:
            a = ch.axis(s)
            f = nrm(fwd - a * np.dot(fwd, a))
            side = np.cross(f, a) * sgn
            rings.append((ellipse_ring(ch.pos(s), f, side, rs * S, rf * S, n=8), B[f"{sd}_{role}"], 1 - s / 2))
        m.loft(f"leg_{sd}", rings, "leg", mirror_u=(sgn < 0), cap_end=False)

        ank = J[f"{sd}_foot"]
        if f"{sd}_toe" in J and np.linalg.norm((J[f"{sd}_toe"] - ank)[:2]) > 0.5:
            d = J[f"{sd}_toe"] - ank
            fd = nrm(d - up * np.dot(d, up))
        else:
            fd = fwd
        fl = np.cross(up, fd) * sgn
        base = np.array([ank[0], ank[1], floor])
        toe_b = B.get(f"{sd}_toe", B[f"{sd}_foot"])
        boot = [(-2.0, 1.3, 3.2, "foot"), (-0.6, 1.7, 4.6, "foot"), (1.6, 1.8, 3.9, "foot"),
                (3.6, 1.95, 2.5, "foot"), (5.8, 1.8, 1.7, "toe"), (7.2, 1.2, 1.1, "toe")]
        rings = []
        for i, (x, w, top, role) in enumerate(boot):
            c = base + fd * x * S + up * top * S / 2
            # halka (yan, yukari) duzleminde; ellipse_ring'in "ileri" ekseni olarak yukari kullanilir
            pts = ellipse_ring(c, up, fl, w * S, top * S / 2, n=8)
            pts = [np.array([p[0], p[1], max(p[2], floor + 0.02 * S)]) for p in pts]
            rings.append((pts, toe_b if role == "toe" else B[f"{sd}_foot"], i / (len(boot) - 1)))
        m.loft(f"boot_{sd}", rings, "boot", mirror_u=(sgn < 0))

    # ---- kollar + eller --------------------------------------------------
    arm_rings = [(0.0, 1.9, 2.0, "upperarm"), (0.15, 2.0, 2.1, "upperarm"), (0.55, 1.6, 1.7, "upperarm"),
                 (0.93, 1.4, 1.5, "upperarm"), (1.07, 1.4, 1.5, "forearm"), (1.35, 1.5, 1.55, "forearm"),
                 (1.8, 1.15, 1.25, "forearm"), (2.0, 1.0, 1.15, "forearm")]
    hand_rings = [(0.0, 0.8, 1.1), (0.3, 0.75, 1.5), (0.65, 0.7, 1.55), (0.9, 0.55, 1.2), (1.0, 0.3, 0.6)]
    for sd, sgn in (("L", 1), ("R", -1)):
        sh, el, wr = J[f"{sd}_upperarm"], J[f"{sd}_forearm"], J[f"{sd}_hand"]
        ch = Chain([sh, el, wr])
        rings = []
        for s, rs, rf, role in arm_rings:
            a = ch.axis(s)
            f = nrm(fwd - a * np.dot(fwd, a))
            side = np.cross(f, a) * sgn
            rings.append((ellipse_ring(ch.pos(s), f, side, rs * S, rf * S, n=6), B[f"{sd}_{role}"], 1 - s / 2))
        m.loft(f"arm_{sd}", rings, "arm", mirror_u=(sgn < 0), cap_end=False)

        if f"{sd}_finger" in J and np.linalg.norm(J[f"{sd}_finger"] - wr) > 0.5:
            a = nrm(J[f"{sd}_finger"] - wr)
        else:
            a = nrm(wr - el)
        f = nrm(fwd - a * np.dot(fwd, a))
        side = np.cross(f, a) * sgn
        rings = []
        for h, rs, rf in hand_rings:
            rings.append((ellipse_ring(wr + a * h * 4.3 * S, f, side, rs * S, rf * S, n=6), B[f"{sd}_hand"], 1 - h))
        m.loft(f"hand_{sd}", rings, "hand", mirror_u=(sgn < 0))

    # ---- boyun -----------------------------------------------------------
    hd = J["head"]
    ch = Chain([nk, hd])
    rings = []
    for s, r in ((-0.35, 2.3), (0.45, 1.85), (1.25, 1.8)):
        rings.append((ellipse_ring(ch.pos(s), fwd, left, r * S, r * S, n=8), B.get("neck", B["head"]), (s + 0.35) / 1.6))
    m.loft("neck", rings, "neck")

    # ---- kafa ------------------------------------------------------------
    head = [  # yukseklik, yan, on, arka, ileri kayma
        (0.3, 1.3, 2.0, 0.8, 0.9), (1.2, 2.4, 3.0, 2.0, 0.5), (2.4, 3.0, 3.5, 2.9, 0.3),
        (3.8, 3.3, 3.7, 3.5, 0.3), (5.2, 3.4, 3.7, 3.8, 0.3), (6.6, 3.3, 3.5, 3.8, 0.3),
        (7.8, 2.7, 2.8, 3.2, 0.3), (8.6, 1.5, 1.6, 1.9, 0.3)]
    rings = []
    for zz, rs, rf, rb, off in head:
        c = hd + up * zz * S + fwd * off * S
        nose = 0.75 if zz == 3.8 else (0.2 if zz == 2.4 else 0)
        bump = (lambda th, n_=nose: n_ * S if abs(th - math.pi) < 0.01 else 0) if nose else None
        rings.append((ellipse_ring(c, fwd, left, rs * S, rf * S, rb * S, n=12, bump=bump), B["head"], (zz - 0.3) / 8.3))
    m.loft("head", rings, "head")

    # ---- at kuyrugu ------------------------------------------------------
    tail = [((-3.3, 6.6), 0.9), ((-4.9, 5.6), 1.15), ((-5.5, 2.4), 1.2), ((-5.0, -1.6), 0.9), ((-4.5, -4.2), 0.3)]
    pts = [hd + fwd * x * S + up * z * S for (x, z), _ in tail]
    ch = Chain(pts)
    rings = []
    for i, (_, r) in enumerate(tail):
        a = ch.axis(float(i) if i < len(tail) - 1 else i - 0.001)
        f = nrm(left)
        side = np.cross(f, a)
        rings.append((ellipse_ring(pts[i], f, side, r * S * 0.8, r * S, n=5), B["head"], 1 - i / (len(tail) - 1)))
    m.loft("ponytail", rings, "hair")

    # ---- teçhizat --------------------------------------------------------
    sp1 = B.get("spine1", B["pelvis"])
    for sgn in (1, -1):  # yelek on cepleri
        c = pel + span * 0.37 + fwd * 3.7 * S + left * sgn * 2.3 * S
        m.box("box_pouch", c, left * 1.7 * S, fwd * 0.8 * S, up * 2.0 * S, sp1, "gear", (0, 0.5, 1, 1))
    ch = Chain([J["R_thigh"], J["R_calf"]])  # sag bacak tabanca kilifi
    a = ch.axis(0.4)
    f = nrm(fwd - a * np.dot(fwd, a))
    side = np.cross(f, a) * -1
    m.box("box_holster", ch.pos(0.42) + side * 3.5 * S, side * 0.8 * S, f * 1.9 * S, a * 3.6 * S,
          B["R_thigh"], "gear", (0, 0, 1, 0.5))
    return m


# --------------------------------------------------------------------------
# Doku (prosedurel boyama)
# --------------------------------------------------------------------------
SKIN = np.array([222, 172, 140.0])
SKIN_SH = np.array([176, 122, 100.0])
HAIR = np.array([58, 32, 24.0])
HAIR_HI = np.array([104, 58, 38.0])
VEST = np.array([44, 48, 54.0])
SHIRT = np.array([78, 92, 62.0])
PANTS = np.array([112, 108, 92.0])
BLACK = np.array([28, 28, 30.0])
BELT = np.array([58, 44, 32.0])
STRAP = np.array([64, 68, 60.0])


def sstep(a, b, x):
    t = np.clip((x - a) / (b - a + 1e-9), 0, 1)
    return t * t * (3 - 2 * t)


def mix(a, b, t):
    return a * (1 - t[..., None]) + b * t[..., None]


def band(x, a, b, soft=0.01):
    return sstep(a - soft, a + soft, x) * (1 - sstep(b - soft, b + soft, x))


def noise(rng, h, w, fx, fy):
    small = rng.random((max(2, fy), max(2, fx))).astype(np.float32)
    return np.asarray(Image.fromarray((small * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC), float) / 255


def fabric(rng, base, h, w, amount=0.12):
    n = noise(rng, h, w, w // 3, h // 3) * 0.6 + noise(rng, h, w, 8, 8) * 0.4
    return base[None, None, :] * (1 - amount + 2 * amount * n[..., None])


def paint_texture(scale=2, seed=7):
    rng = np.random.default_rng(seed)
    T = TEX * scale
    img = np.zeros((T, T, 3))
    img[:] = (90, 90, 90)

    def grid(name):
        x0, y0, w, h = [k * scale for k in RECTS[name]]
        u = (np.arange(w) + 0.5) / w
        v = 1 - (np.arange(h) + 0.5) / h
        U, V = np.meshgrid(u, v)
        return x0, y0, w, h, U, V

    def put(name, col):
        x0, y0, w, h = [k * scale for k in RECTS[name]]
        img[y0:y0 + h, x0:x0 + w] = np.clip(col, 0, 255)

    def side_shade(col, U, strength=0.22):
        # on (u=.5) ve arka (u=0/1) aydinlik, yanlar hafif koyu: hacim hissi
        s = 1 - strength * (0.5 - 0.5 * np.cos(4 * math.pi * U)) ** 1.5
        return col * s[..., None]

    # ---- govde ----
    x0, y0, w, h, U, V = grid("torso")
    F = V * 1.2 - 0.22
    du = np.abs(U - 0.5)
    col = fabric(rng, PANTS, h, w)
    col = mix(col, fabric(rng, BELT, h, w, 0.08), band(F, 0.115, 0.175, 0.004))
    col = mix(col, np.broadcast_to(np.array([150, 140, 110.0]), col.shape), band(F, 0.125, 0.165, 0.003) * band(U, 0.47, 0.53, 0.003))
    shirt = fabric(rng, SHIRT, h, w, 0.08)
    col = mix(col, shirt, sstep(0.172, 0.18, F))
    vest = fabric(rng, VEST, h, w, 0.10)
    molle = 0.5 + 0.5 * np.sin(F * 2 * math.pi * 14)
    vest = vest * (0.88 + 0.12 * sstep(0.2, 0.6, molle))[..., None]
    armhole = 0.84 - 0.16 * np.exp(-((du - 0.25) / 0.07) ** 2)  # kol oyuntusu
    vmask = band(F, 0.27, 1.0, 0.006) * (1 - sstep(armhole - 0.01, armhole + 0.01, F))
    col = mix(col, vest, vmask)
    col = mix(col, vest * 0.55, vmask * band(du, 0.0, 0.006, 0.003))  # fermuar
    col = mix(col, fabric(rng, STRAP, h, w, 0.05), vmask * band(F, 0.275, 0.30, 0.004))  # alt bant
    # omuz askilari
    strap = band(du, 0.10, 0.17, 0.006) * sstep(0.80, 0.84, F)
    col = mix(col, vest, strap)
    # dekolte / boyun: ten
    neckline = 0.90 + 0.9 * du
    skin = SKIN[None, None, :] * (0.93 + 0.07 * noise(rng, h, w, 6, 6))[..., None]
    col = mix(col, skin, sstep(neckline - 0.008, neckline + 0.008, F) * (1 - strap))
    # govde altinda golge (gogus alti, bel)
    col = col * (1 - 0.14 * band(F, 0.50, 0.58, 0.03) * (du < 0.2))[..., None]
    put("torso", side_shade(col, U, 0.25))

    # ---- bacak ----
    x0, y0, w, h, U, V = grid("leg")
    s = (1 - V) * 2
    du = np.abs(U - 0.5)
    col = fabric(rng, PANTS, h, w)
    wr = noise(rng, h, w, 3, 14)  # kirisiklik
    col = col * (0.9 + 0.16 * wr)[..., None]
    pocket = band(s, 0.42, 0.78, 0.008) * band(U, 0.14, 0.36, 0.006)
    col = mix(col, col * 0.84, pocket)
    col = mix(col, col * 0.6, band(s, 0.42, 0.78, 0.008) * band(U, 0.14, 0.36, 0.006) * (1 - band(s, 0.435, 0.765, 0.004) * band(U, 0.15, 0.35, 0.004)))
    col = mix(col, col * 0.7, band(s, 0.50, 0.515, 0.003) * band(U, 0.14, 0.36, 0.004))
    knee = band(s, 0.88, 1.20, 0.012) * band(U, 0.31, 0.69, 0.012)
    col = mix(col, fabric(rng, BLACK + 14, h, w, 0.08), knee)
    col = mix(col, fabric(rng, BLACK + 40, h, w, 0.05), band(s, 0.94, 1.14, 0.01) * band(U, 0.38, 0.62, 0.01))
    bootc = fabric(rng, BLACK, h, w, 0.10)
    lace = band(du, 0.0, 0.05, 0.004) * (0.5 + 0.5 * np.sin(s * 2 * math.pi * 16) > 0.55)
    bootc = mix(bootc, bootc * 0 + 95.0, lace * 1.0)
    col = mix(col, bootc, sstep(1.58, 1.60, s))
    col = mix(col, col * 0.6, band(s, 1.555, 1.585, 0.004))  # paca golgesi
    col = mix(col, col * 0.75, sstep(0.10, 0.0, s))  # kalca ustu
    put("leg", side_shade(col, U, 0.28))

    # ---- bot ----
    x0, y0, w, h, U, V = grid("boot")
    col = fabric(rng, BLACK, h, w, 0.10)
    sole = (np.abs(U - 0.5) > 0.36)  # halkanin alti (u=0/1 cevresi = zemin tarafi)
    col = mix(col, col * 0 + np.array([52, 46, 40.0]), sole * 1.0)
    col = mix(col, col * 1.6 + 10, band(V, 0.72, 1.0, 0.02) * band(U, 0.40, 0.60, 0.02) * 0.5)  # burun parlamasi
    put("boot", col)

    # ---- kol ----
    x0, y0, w, h, U, V = grid("arm")
    s = (1 - V) * 2
    skin = SKIN[None, None, :] * (0.92 + 0.08 * noise(rng, h, w, 5, 9))[..., None]
    col = skin
    col = mix(col, fabric(rng, SHIRT, h, w, 0.08), sstep(0.34, 0.32, s))  # kisa kol
    col = mix(col, col * 0.7, band(s, 0.32, 0.36, 0.006))
    col = mix(col, fabric(rng, BLACK + 16, h, w, 0.06), band(s, 0.86, 1.16, 0.012) * (np.abs(U - 0.0) < 0.3) + band(s, 0.86, 1.16, 0.012) * (U > 0.7))  # dirseklik
    glove = fabric(rng, BLACK + 6, h, w, 0.10)
    col = mix(col, glove, sstep(1.60, 1.63, s))
    col = mix(col, fabric(rng, STRAP, h, w, 0.05), band(s, 1.63, 1.72, 0.005))
    put("arm", side_shade(col, U, 0.30))

    # ---- el ----
    x0, y0, w, h, U, V = grid("hand")
    col = fabric(rng, BLACK + 6, h, w, 0.10)
    fingers = (0.5 + 0.5 * np.sin(U * 2 * math.pi * 4)) < 0.08
    col = mix(col, col * 0.45, fingers * sstep(0.55, 0.45, V))
    col = mix(col, fabric(rng, BLACK + 44, h, w, 0.05), band(V, 0.55, 0.78, 0.02) * band(np.abs(U - 0.5), 0.0, 0.13, 0.02))
    put("hand", col)

    # ---- boyun ----
    x0, y0, w, h, U, V = grid("neck")
    col = SKIN[None, None, :] * (0.90 + 0.06 * noise(rng, h, w, 5, 4))[..., None]
    col = mix(col, np.broadcast_to(SKIN_SH, col.shape), sstep(0.6, 1.0, V) * 0.7)  # cene golgesi
    col = mix(col, fabric(rng, HAIR, h, w, 0.2), (np.abs(U - 0.5) > 0.36) * sstep(0.45, 0.6, V))  # ensede sac
    put("neck", side_shade(col, U, 0.25))

    # ---- sac (at kuyrugu) ----
    x0, y0, w, h, U, V = grid("hair")
    strands = noise(rng, h, w, 40, 2)
    col = mix(np.broadcast_to(HAIR, (h, w, 3)) * 0.75, np.broadcast_to(HAIR_HI, (h, w, 3)), strands)
    col = mix(col, np.broadcast_to(BLACK + 10, col.shape), band(V, 0.80, 0.88, 0.01))  # toka
    put("hair", col)

    # ---- teçhizat ----
    x0, y0, w, h, U, V = grid("gear")
    col = fabric(rng, VEST + 10, h, w, 0.10)
    top = V > 0.5
    vv = np.where(top, (V - 0.5) * 2, V * 2)
    edge = (np.minimum(np.minimum(U, 1 - U), np.minimum(vv, 1 - vv)) < 0.07)
    col = mix(col, col * 0.55, edge * 1.0)
    col = mix(col, col * 0.7, top * band(vv, 0.60, 0.66, 0.01))  # cep kapagi
    col = mix(col, col * 0 + 130.0, top * band(vv, 0.50, 0.60, 0.01) * band(U, 0.44, 0.56, 0.01))  # citcit
    col = mix(col, fabric(rng, BLACK, h, w, 0.08), (~top) * band(U, 0.25, 0.75, 0.02) * band(vv, 0.12, 0.88, 0.02))  # tabanca
    put("gear", col)

    # ---- kafa ----
    x0, y0, w, h, U, V = grid("head")
    du = np.abs(U - 0.5)
    skin = SKIN[None, None, :] * (0.95 + 0.05 * noise(rng, h, w, 8, 6))[..., None]
    col = skin
    col = mix(col, np.broadcast_to(SKIN_SH, col.shape), sstep(0.16, 0.0, V) * 0.8)  # cene alti
    col = mix(col, np.broadcast_to(SKIN_SH, col.shape), sstep(0.10, 0.19, du) * 0.35)  # yanak yan golge
    blush = np.exp(-(((du - 0.085) / 0.04) ** 2 + ((V - 0.36) / 0.07) ** 2))
    col = mix(col, np.broadcast_to(np.array([226, 138, 124.0]), col.shape), blush * 0.35)
    # burun
    col = mix(col, np.broadcast_to(SKIN_SH, col.shape), band(du, 0.016, 0.026, 0.006) * band(V, 0.36, 0.50, 0.03) * 0.45)
    col = mix(col, col * 0.45, np.exp(-(((du - 0.014) / 0.007) ** 2 + ((V - 0.365) / 0.012) ** 2)) * 0.8)
    col = mix(col, col * 1.08, np.exp(-((du / 0.01) ** 2 + ((V - 0.42) / 0.05) ** 2)) * 0.6)
    # gozler
    ex, ey = 0.078, 0.515
    e = ((du - ex) / 0.034) ** 2 + ((V - ey) / 0.026) ** 2
    col = mix(col, np.broadcast_to(SKIN_SH * 0.85, col.shape), sstep(2.6, 1.0, e) * 0.55)  # goz cukuru
    white = sstep(1.05, 0.9, e)
    col = mix(col, np.broadcast_to(np.array([236, 232, 226.0]), col.shape), white)
    iris = ((du - ex + 0.002) / 0.014) ** 2 + ((V - ey) / 0.024) ** 2
    col = mix(col, np.broadcast_to(np.array([62, 96, 78.0]), col.shape), sstep(1.05, 0.85, iris) * white)
    col = mix(col, np.broadcast_to(np.array([14, 12, 12.0]), col.shape), sstep(0.30, 0.2, iris) * white)
    glint = ((du - ex + 0.007) / 0.004) ** 2 + ((V - ey - 0.010) / 0.007) ** 2
    col = mix(col, col * 0 + 250.0, sstep(1.0, 0.6, glint) * white)
    lash_y = ey + 0.026 * np.sqrt(np.clip(1 - ((du - ex) / 0.036) ** 2, 0, 1))
    lash = band(V, lash_y - 0.004, lash_y + 0.010, 0.003) * band(du, ex - 0.037, ex + 0.040, 0.003)
    col = mix(col, np.broadcast_to(np.array([24, 16, 14.0]), col.shape), lash)
    low_y = ey - 0.026 * np.sqrt(np.clip(1 - ((du - ex) / 0.034) ** 2, 0, 1))
    col = mix(col, np.broadcast_to(np.array([70, 40, 34.0]), col.shape), band(V, low_y - 0.005, low_y + 0.001, 0.003) * band(du, ex - 0.03, ex + 0.034, 0.003) * 0.7)
    # kaslar
    by = 0.605 + 0.02 * np.sin(np.clip((du - 0.04) / 0.085, 0, 1) * math.pi * 0.8)
    brow = band(V, by - 0.010, by + 0.010, 0.005) * band(du, 0.036, 0.128, 0.008)
    col = mix(col, np.broadcast_to(HAIR * 0.8, col.shape), brow * 0.9)
    # dudaklar
    lw = np.sqrt(np.clip(1 - (du / 0.052) ** 2, 0, 1))
    lip_c = 0.262
    upper = band(V, lip_c, lip_c + 0.022 * lw + 0.006 * np.exp(-((du - 0.012) / 0.012) ** 2), 0.004) * (du < 0.052)
    lower = band(V, lip_c - 0.030 * lw, lip_c, 0.004) * (du < 0.052)
    col = mix(col, np.broadcast_to(np.array([158, 70, 72.0]), col.shape), upper)
    col = mix(col, np.broadcast_to(np.array([186, 92, 90.0]), col.shape), lower)
    col = mix(col, np.broadcast_to(np.array([84, 34, 38.0]), col.shape), band(V, lip_c - 0.004, lip_c + 0.004, 0.002) * (du < 0.050))
    col = mix(col, np.broadcast_to(SKIN_SH, col.shape), band(V, 0.185, 0.215, 0.012) * (du < 0.04) * 0.4)  # dudak alti
    # sac
    hl = np.where(du < 0.13, 0.80 - 0.07 * (du / 0.13) ** 2,
                  np.where(du < 0.24, 0.73 - (du - 0.13) / 0.11 * 0.45, 0.28 - sstep(0.24, 0.30, du) * 0.30))
    hl = hl + 0.012 * np.sin(U * 2 * math.pi * 22)
    strands = noise(rng, h, w, 70, 3)
    hair = mix(np.broadcast_to(HAIR, (h, w, 3)) * 0.72, np.broadcast_to(HAIR_HI, (h, w, 3)), strands)
    hair = hair * (0.82 + 0.3 * sstep(0.55, 0.95, V))[..., None]
    hmask = sstep(hl - 0.012, hl + 0.012, V)
    col = mix(col, col * 0.7, sstep(hl - 0.06, hl, V) * (1 - hmask) * 0.8)  # sacin golgesi
    col = mix(col, hair, hmask)
    put("head", col)

    im = Image.fromarray(np.clip(img, 0, 255).astype(np.uint8))
    return im.resize((TEX, TEX), Image.LANCZOS)


# --------------------------------------------------------------------------
# Cikti
# --------------------------------------------------------------------------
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
        k = 1
        faces = []
        for t in m.tris:
            for j in range(3):
                f.write(f"vt {t[3 + j][0]:.5f} {t[3 + j][1]:.5f}\n")
            faces.append(" ".join(f"{t[j] + 1}/{k + j}/{t[j] + 1}" for j in range(3)))
            k += 3
        f.write(f"usemtl {base}\n")
        for fc in faces:
            f.write("f " + fc + "\n")


def render(m, tex, yaw_deg, W=440, H=880, ss=2, wire=False):
    W2, H2 = W * ss, H * ss
    texa = np.asarray(tex.convert("RGB"), float)
    yaw = math.radians(yaw_deg)
    view = np.array([math.cos(yaw), math.sin(yaw), 0.0])  # kameradan modele bakis yonu
    up = np.array([0, 0, 1.0])
    right = np.cross(view, up)
    P = m.P
    lo, hi = P[:, 2].min(), P[:, 2].max()
    sc = (H2 * 0.92) / (hi - lo)
    cx = (P[:, :2].min(axis=0) + P[:, :2].max(axis=0)) / 2
    C = np.array([cx[0], cx[1], (lo + hi) / 2])
    sx = (P - C) @ right * sc + W2 / 2
    sy = H2 / 2 - (P - C) @ up * sc
    sz = (P - C) @ view
    light = nrm(-view + right * 0.5 + up * 0.6)
    color = np.zeros((H2, W2, 3))
    color[:] = (38, 42, 50)
    zb = np.full((H2, W2), 1e9)
    for t in m.tris:
        i0, i1, i2 = t[:3]
        x0, y0, x1, y1, x2, y2 = sx[i0], sy[i0], sx[i1], sy[i1], sx[i2], sy[i2]
        area = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0)
        fn = np.cross(P[i1] - P[i0], P[i2] - P[i0])
        if np.dot(fn, view) >= 0 or abs(area) < 1e-9:
            continue
        xa, xb = int(max(0, math.floor(min(x0, x1, x2)))), int(min(W2 - 1, math.ceil(max(x0, x1, x2))))
        ya, yb = int(max(0, math.floor(min(y0, y1, y2)))), int(min(H2 - 1, math.ceil(max(y0, y1, y2))))
        if xa > xb or ya > yb:
            continue
        X, Y = np.meshgrid(np.arange(xa, xb + 1) + 0.5, np.arange(ya, yb + 1) + 0.5)
        w0 = ((x1 - X) * (y2 - Y) - (x2 - X) * (y1 - Y)) / area
        w1 = ((x2 - X) * (y0 - Y) - (x0 - X) * (y2 - Y)) / area
        w2 = 1 - w0 - w1
        inside = (w0 >= 0) & (w1 >= 0) & (w2 >= 0)
        z = w0 * sz[i0] + w1 * sz[i1] + w2 * sz[i2]
        sub = zb[ya:yb + 1, xa:xb + 1]
        ok = inside & (z < sub)
        if not ok.any():
            continue
        u = w0 * t[3][0] + w1 * t[4][0] + w2 * t[5][0]
        v = w0 * t[3][1] + w1 * t[4][1] + w2 * t[5][1]
        tx = np.clip((u * TEX).astype(int), 0, TEX - 1)
        ty = np.clip(((1 - v) * TEX).astype(int), 0, TEX - 1)
        n = w0[..., None] * m.normals[i0] + w1[..., None] * m.normals[i1] + w2[..., None] * m.normals[i2]
        n /= np.maximum(np.linalg.norm(n, axis=-1, keepdims=True), 1e-9)
        sh = 0.62 + 0.42 * np.clip(n @ light, 0, 1)
        c = texa[ty, tx] * sh[..., None]
        if wire:
            e = np.minimum(np.minimum(w0, w1), w2) * abs(area) ** 0.5
            c = np.where((e < 0.6)[..., None], np.array([235, 235, 240.0]), np.array([92, 104, 122.0]) * sh[..., None])
        csub = color[ya:yb + 1, xa:xb + 1]
        csub[ok] = c[ok]
        sub[ok] = z[ok]
    im = Image.fromarray(np.clip(color, 0, 255).astype(np.uint8))
    return im.resize((W, H), Image.LANCZOS)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--skeleton", help="decompile edilmis CS 1.6 referans SMD dosyasi")
    ap.add_argument("--out", default=os.path.join(os.path.dirname(os.path.abspath(__file__)), "output"))
    ap.add_argument("--flip-winding", action="store_true")
    ap.add_argument("--no-preview", action="store_true")
    a = ap.parse_args()
    os.makedirs(a.out, exist_ok=True)

    sk = Skeleton.from_smd(a.skeleton) if a.skeleton else Skeleton.default()
    m = build_character(sk)
    m.finalize(flip=a.flip_winding)
    tex = paint_texture()

    tex.save(os.path.join(a.out, "ayla.png"))
    tex.quantize(256, method=Image.MEDIANCUT, dither=Image.NONE).save(os.path.join(a.out, "ayla.bmp"))
    write_smd(os.path.join(a.out, "ayla.smd"), sk, m)
    write_obj(os.path.join(a.out, "ayla.obj"), m)

    ext = m.P.max(axis=0) - m.P.min(axis=0)
    print(f"ucgen: {len(m.tris)}  vertex: {len(m.P)}  kemik: {len(sk.names)}")
    print(f"boyut (birim): {ext[0]:.1f} x {ext[1]:.1f} x {ext[2]:.1f}  z: {m.P[:,2].min():.1f}..{m.P[:,2].max():.1f}")
    assert len(m.P) <= 2048, "GoldSrc vertex siniri (2048) asildi"

    if not a.no_preview:
        # ileri yon: sol x yukari
        li, ri = sk.find("L_thigh"), sk.find("R_thigh")
        l = sk.world[li] - sk.world[ri]
        f = np.cross(nrm([l[0], l[1], 0]), [0, 0, 1])
        base = math.degrees(math.atan2(-f[1], -f[0]))  # kamera onden bakar
        qtex = Image.open(os.path.join(a.out, "ayla.bmp"))
        views = [render(m, qtex, base + d) for d in (0, -40, -90, 180)]
        views.append(render(m, qtex, base - 40, wire=True))
        sheet = Image.new("RGB", (sum(v.width for v in views), views[0].height))
        x = 0
        for v in views:
            sheet.paste(v, (x, 0))
            x += v.width
        sheet.save(os.path.join(a.out, "preview.png"))


if __name__ == "__main__":
    main()
