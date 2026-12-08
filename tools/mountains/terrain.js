// 3D-GelÃ¤nde fÃ¼r Mountains: echte HÃ¶hendaten (Terrarium-Kacheln, AWS Open Data) + Satellitenbild
// (Sentinel-2 cloudless, EOX) oder Relief-FÃ¤rbung. Wird mit esbuild nach apps/mountains/terrain.js gebÃ¼ndelt:
//   npm run build:mountains
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

const DEM_Z = 12;          // Zoomstufe der HÃ¶hendaten (~26 m pro Pixel in den Alpen)
const IMG_Z = 13;          // Zoomstufe des Satellitenbilds (doppelte AuflÃ¶sung)
const CROP = 384;          // Ausschnitt in DEM-Pixeln (~10 km)
const GRID = 193;          // Gitterpunkte pro Seite
const EXAG = 1.12;         // leichte ÃœberhÃ¶hung, wirkt natÃ¼rlicher als 1.0
const DEM_URL = (z, x, y) => `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${x}/${y}.png`;
const IMG_URL = (z, x, y) => `https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2020_3857/default/g/${z}/${y}/${x}.jpg`;

const tileCache = new Map();
function loadTile(url) {
  if (!tileCache.has(url)) {
    tileCache.set(url, fetch(url, { mode: "cors" }).then((r) => {
      if (!r.ok) throw new Error(`Kachel ${r.status}`);
      return r.blob();
    }).then((b) => createImageBitmap(b)).catch((e) => { tileCache.delete(url); throw e; }));
  }
  return tileCache.get(url);
}

const worldPx = (lat, lon, z) => {
  const n = 256 * 2 ** z;
  const s = Math.sin((lat * Math.PI) / 180);
  return { x: ((lon + 180) / 360) * n, y: (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * n };
};

// Setzt einen quadratischen Ausschnitt (size px, Mitte = Gipfel) aus Kacheln zusammen
async function mosaic(urlFn, z, cx, cy, size) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d", { willReadFrequently: true });
  const x0 = cx - size / 2, y0 = cy - size / 2;
  const jobs = [];
  for (let tx = Math.floor(x0 / 256); tx <= Math.floor((x0 + size - 1) / 256); tx++) {
    for (let ty = Math.floor(y0 / 256); ty <= Math.floor((y0 + size - 1) / 256); ty++) {
      jobs.push(loadTile(urlFn(z, tx, ty)).then((img) => g.drawImage(img, tx * 256 - x0, ty * 256 - y0)));
    }
  }
  await Promise.all(jobs);
  return c;
}

async function heights(lat, lon) {
  const p = worldPx(lat, lon, DEM_Z);
  const c = await mosaic(DEM_URL, DEM_Z, Math.round(p.x), Math.round(p.y), CROP);
  const d = c.getContext("2d").getImageData(0, 0, CROP, CROP).data;
  const h = new Float32Array(CROP * CROP);
  for (let i = 0; i < h.length; i++) h[i] = d[i * 4] * 256 + d[i * 4 + 1] + d[i * 4 + 2] / 256 - 32768;
  return h;
}

const sample = (h, x, y) => {
  x = Math.min(CROP - 1.001, Math.max(0, x)); y = Math.min(CROP - 1.001, Math.max(0, y));
  const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0, i = y0 * CROP + x0;
  return (h[i] * (1 - fx) + h[i + 1] * fx) * (1 - fy) + (h[i + CROP] * (1 - fx) + h[i + CROP + 1] * fx) * fy;
};

// Gipfel einrasten: hÃ¶chster Punkt im Umkreis von ~900 m um die Koordinate
function findSummit(h, mpp) {
  const r = Math.round(900 / mpp), c = CROP / 2;
  let best = { x: c, y: c, h: -1e9 };
  for (let y = c - r; y <= c + r; y++) for (let x = c - r; x <= c + r; x++) {
    if ((x - c) ** 2 + (y - c) ** 2 > r * r) continue;
    const v = h[y * CROP + x];
    if (v > best.h) best = { x, y, h: v };
  }
  return best;
}

// Relief-FÃ¤rbung: Wald, Wiese, Fels, Schnee â€“ nach HÃ¶he und Steilheit
const C = {
  forest: new THREE.Color("#2c4a33"), meadow: new THREE.Color("#6b8a4e"), alp: new THREE.Color("#9aa06a"),
  rock: new THREE.Color("#8d8780"), dark: new THREE.Color("#5d5955"), snow: new THREE.Color("#f3f6fb"),
};
function reliefColor(out, e, slope, n) {
  const t = (a, b, v) => Math.min(1, Math.max(0, (v - a) / (b - a)));
  out.copy(C.forest).lerp(C.meadow, t(1100, 1700, e)).lerp(C.alp, t(1800, 2300, e));
  out.lerp(C.rock, Math.max(t(0.45, 0.9, slope), t(2300, 2700, e)));
  out.lerp(C.dark, t(1.0, 1.6, slope) * 0.8);
  const snowLine = 2750 + n * 120;
  out.lerp(C.snow, t(snowLine, snowLine + 250, e) * (1 - t(0.7, 1.1, slope)));
  return out;
}

export async function createTerrain(container, opts) {
  // shift: Bild seitlich verschieben (Anteil der Breite, z. B. 0.2 = Berg rechts neben dem Text); zoom: >1 = weiter weg
  const { lat, lon, name, h: official, interactive = true, autoRotate = true, intro = true, shift = 0 } = opts;
  const zoom = typeof opts.zoom === "function" ? opts.zoom(container.clientWidth) : opts.zoom || 1;
  let mode = opts.mode || "sat";
  const mpp = (156543.03392 * Math.cos((lat * Math.PI) / 180)) / 2 ** DEM_Z;
  const W = (CROP * mpp) / 1000;           // Breite in km (Szenen-Einheit = 1 km)

  // Renderer & Szene
  const mobile = matchMedia("(max-width: 760px), (pointer: coarse)").matches;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.75 : 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = !mobile;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.domElement.className = "terrain__canvas";
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(new THREE.Color("#0b1426"), W * 1.4, W * 3.2);
  const camera = new THREE.PerspectiveCamera(38, 1, 0.05, W * 10);

  scene.add(new THREE.HemisphereLight("#cfe6ff", "#1b2233", 1.1));
  const sun = new THREE.DirectionalLight("#fff1dc", 2.6);
  sun.position.set(-W * 0.8, W * 0.75, W * 0.55);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -W * 0.7, right: W * 0.7, top: W * 0.7, bottom: -W * 0.7, near: 0.1, far: W * 4 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.02;
  scene.add(sun);
  const rim = new THREE.DirectionalLight("#7aa8ff", 0.6);
  rim.position.set(W, W * 0.3, -W);
  scene.add(rim);

  const label = document.createElement("div");
  label.className = "terrain__pin";
  label.innerHTML = `<span class="terrain__dot"></span><span class="terrain__tag"><b></b><small></small></span>`;
  label.querySelector("b").textContent = name || "";
  label.querySelector("small").textContent = official ? `${official.toLocaleString("de-DE")} m` : "";
  label.hidden = true;
  container.appendChild(label);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.autoRotate = autoRotate;
  controls.autoRotateSpeed = 0.35;
  controls.enablePan = false;
  controls.minDistance = W * 0.22;
  controls.maxDistance = W * 1.6;
  controls.maxPolarAngle = Math.PI * 0.46;
  // Nicht bedienbar = Seite lÃ¤sst sich auf dem Handy Ã¼ber dem 3D-Bild weiter scrollen
  const setInteractive = (on) => {
    controls.enabled = on;
    renderer.domElement.style.touchAction = on ? "none" : "pan-y";
    renderer.domElement.style.cursor = on ? "grab" : "";
  };
  setInteractive(interactive);
  controls.addEventListener("start", () => { controls.autoRotate = false; });

  let disposed = false, visible = true, raf = 0, ready = false;
  const group = new THREE.Group();
  scene.add(group);

  const resize = () => {
    const w = container.clientWidth || 1, hgt = container.clientHeight || 1;
    renderer.setSize(w, hgt, false);
    camera.aspect = w / hgt;
    const s = typeof shift === "function" ? shift(w, hgt) : shift;
    const [sx, sy] = Array.isArray(s) ? s : [s || 0, 0];
    if (sx || sy) camera.setViewOffset(w, hgt, -sx * w, sy * hgt, w, hgt); else camera.clearViewOffset();
    camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(container);
  resize();
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && ready && !raf) loop(); });
  io.observe(container);

  // Daten laden
  const pDem = heights(lat, lon);
  const center = worldPx(lat, lon, IMG_Z);
  const pImg = mosaic(IMG_URL, IMG_Z, Math.round(center.x), Math.round(center.y), CROP * 2).catch(() => null);
  const hmap = await pDem;
  if (disposed) return null;

  let min = Infinity;
  for (let i = 0; i < hmap.length; i++) if (hmap[i] < min) min = hmap[i];
  const base = min - 150;
  const summit = findSummit(hmap, mpp);
  const toY = (e) => ((e - base) / 1000) * EXAG;
  const toX = (px) => (px / (CROP - 1) - 0.5) * W;

  // OberflÃ¤che
  const N = GRID, step = (CROP - 1) / (N - 1);
  const pos = new Float32Array(N * N * 3), uv = new Float32Array(N * N * 2), col = new Float32Array(N * N * 3);
  const elev = new Float32Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const k = j * N + i, e = sample(hmap, i * step, j * step);
    elev[k] = e;
    pos.set([toX(i * step), toY(e), toX(j * step)], k * 3);
    uv.set([i / (N - 1), 1 - j / (N - 1)], k * 2);
  }
  const idx = [];
  for (let j = 0; j < N - 1; j++) for (let i = 0; i < N - 1; i++) {
    const a = j * N + i, b = a + 1, c = a + N, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();

  // Relief-Farben aus HÃ¶he + Steilheit (Normale)
  const nrm = geo.getAttribute("normal"), tmp = new THREE.Color();
  for (let k = 0; k < N * N; k++) {
    const ny = nrm.getY(k), slope = Math.sqrt(1 - ny * ny) / Math.max(ny, 0.05);
    const noise = Math.sin(k * 12.9898) * 0.5;
    reliefColor(tmp, elev[k], slope, noise);
    col.set([tmp.r, tmp.g, tmp.b], k * 3);
  }
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3));

  const matRelief = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0, flatShading: false });
  let matSat = null;
  const surface = new THREE.Mesh(geo, matRelief);
  surface.castShadow = surface.receiveShadow = true;
  group.add(surface);

  // SeitenwÃ¤nde: macht das GelÃ¤nde zum â€žModell-Blockâ€œ
  const skirtY = -0.35;
  const wallGeo = new THREE.BufferGeometry();
  const wp = [], wc = [], wi = [];
  const top = new THREE.Color("#22324f"), bottom = new THREE.Color("#070b14");
  const addWall = (getK) => {
    const start = wp.length / 3;
    for (let t = 0; t < N; t++) {
      const k = getK(t);
      wp.push(pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2], pos[k * 3], skirtY, pos[k * 3 + 2]);
      wc.push(top.r, top.g, top.b, bottom.r, bottom.g, bottom.b);
      if (t) { const a = start + (t - 1) * 2, b = a + 2; wi.push(a, a + 1, b, b, a + 1, b + 1); }
    }
  };
  addWall((t) => t);                     // Nord
  addWall((t) => (N - 1) * N + t);       // SÃ¼d
  addWall((t) => t * N);                 // West
  addWall((t) => t * N + N - 1);         // Ost
  wallGeo.setAttribute("position", new THREE.Float32BufferAttribute(wp, 3));
  wallGeo.setAttribute("color", new THREE.Float32BufferAttribute(wc, 3));
  wallGeo.setIndex(wi);
  const wall = new THREE.Mesh(wallGeo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  group.add(wall);

  // Leuchtende Grundplatte unter dem Block
  const glow = new THREE.Mesh(
    new THREE.PlaneGeometry(W * 1.6, W * 1.6),
    new THREE.MeshBasicMaterial({ map: glowTexture(), transparent: true, depthWrite: false, opacity: 0.9 })
  );
  glow.rotation.x = -Math.PI / 2;
  glow.position.y = skirtY - 0.01;
  scene.add(glow);

  // Gipfelmarke
  const sx = toX(summit.x), sz = toX(summit.y), sy = toY(summit.h);
  const pinPos = new THREE.Vector3(sx, sy + 0.12, sz);
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.006, 0.006, 0.5, 6),
    new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.8 })
  );
  pole.position.set(sx, sy + 0.25, sz);
  group.add(pole);
  label.style.setProperty("--d", "0");

  // Satellitenbild nachladen
  async function applySat() {
    const img = await pImg;
    if (!img || disposed) return false;
    if (!matSat) {
      const tex = new THREE.CanvasTexture(img);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
      matSat = new THREE.MeshStandardMaterial({ map: tex, roughness: 1, metalness: 0 });
    }
    return true;
  }
  async function setMode(m) {
    mode = m;
    if (m === "sat" && (await applySat())) surface.material = matSat;
    else surface.material = matRelief;
    container.dataset.mode = surface.material === matSat ? "sat" : "relief";
  }
  await setMode(mode);

  // Kamera: Einflug von oben, GelÃ¤nde wÃ¤chst hoch
  const target = new THREE.Vector3(sx * 0.6, sy * 0.55, sz * 0.6);
  controls.target.copy(target);
  const endPos = new THREE.Vector3(target.x + W * 0.32 * zoom, target.y + W * 0.42 * zoom, target.z + W * 0.78 * zoom);
  const startPos = new THREE.Vector3(target.x - W * 0.2, target.y + W * 1.5, target.z + W * 1.3);
  camera.position.copy(intro ? startPos : endPos);
  const t0 = performance.now();
  const ease = (t) => 1 - Math.pow(1 - t, 4);
  group.scale.y = intro ? 0.001 : 1;
  container.classList.add("is-ready");

  const v = new THREE.Vector3();
  function loop() {
    raf = 0;
    if (disposed || !visible || document.hidden) return;
    const t = Math.min(1, (performance.now() - t0) / 2600);
    if (intro && t < 1) {
      const e = ease(t);
      camera.position.lerpVectors(startPos, endPos, e);
      group.scale.y = Math.max(0.001, ease(Math.min(1, t * 1.25)));
      pole.visible = false;
    } else {
      group.scale.y = 1;
      pole.visible = true;
    }
    controls.update();
    renderer.render(scene, camera);
    // Beschriftung am Gipfel
    v.copy(pinPos); v.y *= group.scale.y; v.project(camera);
    const show = (!intro || t >= 0.85) && v.z < 1;
    label.hidden = !show;
    if (show) {
      const w = container.clientWidth, hh = container.clientHeight;
      const x = ((v.x + 1) / 2) * w;
      label.classList.toggle("is-flip", x > w - 190);
      label.style.transform = `translate(${x}px, ${((1 - v.y) / 2) * hh}px)`;
    }
    raf = requestAnimationFrame(loop);
  }
  document.addEventListener("visibilitychange", onVis);
  function onVis() { if (!document.hidden && ready && !raf) loop(); }
  ready = true;
  loop();

  return {
    summit: { lat, lon, demHeight: Math.round(summit.h), offsetM: Math.round(Math.hypot(summit.x - CROP / 2, summit.y - CROP / 2) * mpp) },
    setMode,
    get mode() { return container.dataset.mode; },
    setAutoRotate(on) { controls.autoRotate = on; },
    setInteractive,
    dispose() {
      disposed = true;
      cancelAnimationFrame(raf);
      ro.disconnect(); io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      controls.dispose();
      scene.traverse((o) => { o.geometry?.dispose(); [].concat(o.material || []).forEach((m) => { m.map?.dispose(); m.dispose(); }); });
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
      label.remove();
    },
  };
}

function glowTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d");
  const grd = g.createRadialGradient(128, 128, 10, 128, 128, 128);
  grd.addColorStop(0, "rgba(59,130,246,0.55)");
  grd.addColorStop(0.45, "rgba(168,85,247,0.18)");
  grd.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = grd;
  g.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
