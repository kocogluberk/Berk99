// Not kartı modeli: ayak üzerinde duran, metni kanvasta çizilmiş renkli kart.
import * as THREE from 'three';
import { mat, cyl } from './common.js';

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
  ctx.font = '30px sans-serif';
  const lines = wrap(ctx, c.props.text || '', canvas.width - 40).slice(0, 7);
  lines.forEach((l, i) => ctx.fillText(l, 20, 46 + i * 36));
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

export const MODELS = {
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
