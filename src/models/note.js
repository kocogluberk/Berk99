// Not kartı ve güneş paneli modelleri.
import * as THREE from 'three';
import { mat, cyl, box } from './common.js';

const COLORS = { yellow: '#fde68a', blue: '#bfdbfe', green: '#bbf7d0', pink: '#fbcfe8' };

function wrap(ctx, text, maxW) {
  const lines = [];
  for (const para of String(text).split('\n')) {
    let line = '';
    for (const word of para.split(/\s+/)) {
      const t = line ? `${line} ${word}` : word;
      if (ctx.measureText(t).width > maxW && line) {
        lines.push(line);
        line = word;
      } else line = t;
    }
    lines.push(line);
  }
  return lines;
}

function drawCard(canvas, c) {
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = COLORS[c.props.color] || COLORS.yellow;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, canvas.width - 6, canvas.height - 6);
  ctx.fillStyle = '#1f2937';
  ctx.font = 'bold 38px sans-serif';
  const lines = wrap(ctx, c.props.text || '', canvas.width - 40).slice(0, 6);
  lines.forEach((l, i) => ctx.fillText(l, 20, 52 + i * 44));
}

function build(c) {
  const g = new THREE.Group();
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 288;
  drawCard(canvas, c);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const card = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.35, 0.04), [mat(0xe5e7eb), mat(0xe5e7eb), mat(0xe5e7eb), mat(0xe5e7eb), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 }), mat(0xe5e7eb)]);
  card.position.set(0, 0.95, 0);
  card.rotation.x = -0.35;
  g.add(card);
  const post = cyl(0.04, 0.04, 0.4, mat(0x6b7280, 0.6, 0.4));
  post.position.y = 0.2;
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
      const key = `${c.props.text}|${c.props.color}`;
      if (!n || n.key === key) return;
      n.key = key;
      drawCard(n.canvas, c);
      n.tex.needsUpdate = true;
    },
  },
};
