// Güncelleme denetiminin saf kısmı (Electron'a bağlı değil, test edilir).

/** "v1.10.2" → [1, 10, 2]; ön sürüm etiketi (-beta) varsa pre: true */
function parseVersion(v) {
  const m = /^v?(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?/.exec(String(v || '').trim());
  if (!m) return null;
  return { nums: [Number(m[1]), Number(m[2]), Number(m[3])], pre: m[4] || null };
}

/** latest, current'tan yeni mi? (ön sürümler kararlı sürümden eski sayılır) */
function isNewer(latest, current) {
  const a = parseVersion(latest);
  const b = parseVersion(current);
  if (!a || !b) return false;
  for (let i = 0; i < 3; i++) if (a.nums[i] !== b.nums[i]) return a.nums[i] > b.nums[i];
  if (a.pre && !b.pre) return false;
  if (!a.pre && b.pre) return true;
  return false;
}

/** GitHub "latest release" yanıtından taşınabilir sürüm bilgisini çıkarır */
function portableInfo(release, current) {
  if (!release || release.draft || release.prerelease) return null;
  const version = String(release.tag_name || '').replace(/^v/, '');
  if (!isNewer(version, current)) return null;
  const assets = Array.isArray(release.assets) ? release.assets : [];
  const exe = assets.find((a) => /portable\.exe$/i.test(a.name)) || assets.find((a) => /\.exe$/i.test(a.name));
  const safe = (u) => (typeof u === 'string' && /^https:\/\/github\.com\//.test(u) ? u : null);
  return {
    version,
    notes: String(release.body || '').slice(0, 2000),
    page: safe(release.html_url),
    download: safe(exe?.browser_download_url),
    size: exe?.size || 0,
  };
}

module.exports = { parseVersion, isNewer, portableInfo };
