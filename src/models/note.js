// Not kartı ve güneş paneli modelleri.
import * as THREE from 'three';
import { mat, cyl, box } from './common.js';
import { NOTE_SIZES, paperColor, inkColor, luminance, fitLines, noteKey } from '../parts/note-style.js';

const FONT = '"Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';

function drawCard(canvas, c) {
  const p = c.props;
  const ctx = canvas.getContext('2d');
  const W = canvas.width;
  const H = canvas.height;
  const paper = paperColor(p.color);
  const dark = luminance(paper) < 0.25;
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, W, H);
  // kâğıt dokusu: hafif gölgeli kenar + çizgiler (karatahtada tebeşir tozu, kraftta lif)
  const grd = ctx.createLinearGradient(0, 0, 0, H);
  grd.addColorStop(0, dark ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.35)');
  grd.addColorStop(1, 'rgba(0,0,0,0.08)');
  ctx.fillStyle = grd;
  ctx.fillRect(0, 0, W, H);
  if (p.color === 'kraft' || p.color === 'black') {
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    ctx.fillStyle = p.color === 'black' ? 'rgba(255,255,255,0.05)' : 'rgba(90,60,20,0.12)';
    for (let i = 0; i < 260; i++) ctx.fillRect(rnd() * W, rnd() * H, 2 + rnd() * 14, 1.5);
  } else {
    ctx.strokeStyle = 'rgba(30,64,175,0.08)';
    ctx.lineWidth = 2;
    for (let y = H * 0.18; y < H; y += H * 0.12) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }
  }
  ctx.strokeStyle = dark ? 'rgba(255,255,255,0.18)' : 'rgba(0,0,0,0.22)';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, W - 8, H - 8);
  // üstte yapışkan bant
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.fillRect(W / 2 - W * 0.1, 0, W * 0.2, H * 0.07);
  // metin
  const weight = p.bold === false ? '500' : '700';
  const measureAt = (px, t) => {
    ctx.font = `${weight} ${px}px ${FONT}`;
    return ctx.measureText(t).width;
  };
  const text = p.text || '';
  const r = fitLines(measureAt, text, W, H, p.fontSize || 'auto');
  ctx.font = `${weight} ${r.px}px ${FONT}`;
  ctx.fillStyle = inkColor(p.ink, p.color);
  ctx.textBaseline = 'top';
  const center = p.align === 'center';
  ctx.textAlign = center ? 'center' : 'left';
  const total = r.lines.length * r.lh;
  const y0 = center ? Math.max(H * 0.06, (H - total) / 2) : H * 0.08;
  r.lines.forEach((l, i) => ctx.fillText(l, center ? W / 2 : W * 0.06, y0 + i * r.lh));
  return r;
}

function build(c) {
  const g = new THREE.Group();
  const [cw, ch] = NOTE_SIZES[c.props.size] || NOTE_SIZES.medium;
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = Math.round((1024 * ch) / cw);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const edge = mat(0xe5e7eb);
  const face = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 });
  const card = new THREE.Mesh(new THREE.BoxGeometry(cw, ch, 0.04), [edge, edge, edge, edge, face, edge]);
  const postH = 0.35;
  card.position.set(0, postH + ch / 2 + 0.02, 0);
  card.rotation.x = -0.2;
  g.add(card);
  const post = cyl(0.04, 0.04, postH + 0.1, mat(0x6b7280, 0.6, 0.4));
  post.position.y = (postH + 0.1) / 2;
  g.add(post);
  const foot = cyl(0.3, 0.3, 0.05, mat(0x374151));
  foot.position.y = 0.025;
  g.add(foot);
  g.userData.note = { canvas, tex, key: '' };
  return g;
}


function solar() {
  const g = new THREE.Group();
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#c7ccd3';
  ctx.fillRect(0, 0, 384, 256);
  for (let i = 0; i < 6; i++)
    for (let j = 0; j < 4; j++) {
      const x = 8 + i * 62;
      const y = 8 + j * 62;
      const grd = ctx.createLinearGradient(x, y, x + 58, y + 58);
      grd.addColorStop(0, '#1e3a8a');
      grd.addColorStop(1, '#172554');
      ctx.fillStyle = grd;
      ctx.fillRect(x, y, 58, 58);
      ctx.strokeStyle = 'rgba(203,213,225,0.55)';
      ctx.lineWidth = 1;
      for (let k = 1; k < 4; k++) {
        ctx.beginPath();
        ctx.moveTo(x + (k * 58) / 4, y);
        ctx.lineTo(x + (k * 58) / 4, y + 58);
        ctx.stroke();
      }
    }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const top = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.25, metalness: 0.4, emissive: 0x1d4ed8, emissiveIntensity: 0 });
  const frame = mat(0x9ca3af, 0.8, 0.3);
  const panel = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.08, 2.4), [frame, frame, top, frame, frame, frame]);
  panel.position.set(0, 0.75, -1.6);
  panel.rotation.x = 0.45;
  g.add(panel);
  const leg1 = box(0.1, 0.7, 0.1, frame, -1.5, 0.35, -0.8);
  const leg2 = box(0.1, 0.7, 0.1, frame, 1.5, 0.35, -0.8);
  const leg3 = box(0.1, 1.2, 0.1, frame, -1.5, 0.6, -2.5);
  const leg4 = box(0.1, 1.2, 0.1, frame, 1.5, 0.6, -2.5);
  g.add(leg1, leg2, leg3, leg4);
  const jb = box(0.7, 0.3, 0.4, mat(0x111827), 0, 0.15, -0.2);
  g.add(jb);
  g.userData.solar = { top };
  return g;
}

export const MODELS = {
  solar: {
    build: solar,
    update(obj, c) {
      const s = obj.userData.solar;
      if (s) s.top.emissiveIntensity = Math.min(1, (c.props.irradiance || 0) / 1000) * 0.25;
    },
  },
  note: {
    build,
    update(obj, c) {
      const n = obj.userData.note;
      const key = noteKey(c.props);
      if (!n || n.key === key) return;
      n.key = key;
      n.fit = drawCard(n.canvas, c);
      n.tex.needsUpdate = true;
    },
  },
};
