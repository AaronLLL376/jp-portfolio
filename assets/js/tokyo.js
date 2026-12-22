/**
 * 東京23區 3D 模型
 * 1 單位 = 1 km，高度誇張 5 倍。區界為國土數值情報實際資料；
 * 地標、車站與主要超高層大樓依實際座標配置，其餘街廓為示意。
 */
import * as T from '../vendor/three.min.js';
import { WARD_SHAPES } from './tokyo-wards.js';

const VX = 5; // 高度誇張倍率
const ll = (lat, lon) => [(lon - 139.74) * 90.42, -(lat - 35.69) * 110.95];
const { clamp, lerp, smoothstep } = T.MathUtils;

/* ---------- 地理資料 ---------- */
const YAMANOTE = [
  [35.6812, 139.7671], [35.675, 139.763], [35.6664, 139.7583], [35.6554, 139.7571], [35.6457, 139.7476],
  [35.6356, 139.7407], [35.6285, 139.7388], [35.6197, 139.7284], [35.6264, 139.7235], [35.634, 139.7158],
  [35.6467, 139.7101], [35.658, 139.7016], [35.6702, 139.7027], [35.683, 139.702], [35.6896, 139.7006],
  [35.7013, 139.7001], [35.7126, 139.7038], [35.7212, 139.7066], [35.7289, 139.711], [35.7316, 139.7288],
  [35.7334, 139.7393], [35.7365, 139.747], [35.7381, 139.7608], [35.7321, 139.7668], [35.7278, 139.771],
  [35.7206, 139.778], [35.7138, 139.7773], [35.7075, 139.7748], [35.6984, 139.7731], [35.6917, 139.7709],
];
const CHUO = [
  [35.7037, 139.5997], [35.7046, 139.6201], [35.7048, 139.6359], [35.7053, 139.6497], [35.7057, 139.6657],
  [35.7064, 139.6829], [35.7, 139.6985], [35.6896, 139.7016], [35.6834, 139.7035], [35.6813, 139.7113],
  [35.6801, 139.7203], [35.686, 139.7302], [35.6911, 139.7357], [35.702, 139.745], [35.702, 139.7535],
  [35.6996, 139.7649], [35.6918, 139.77], [35.6817, 139.766],
];
// 應徵流程 6 站 = 荻窪 → 中野 → 新宿 → 四谷 → 御茶之水 → 東京
export const STOPS = [1, 4, 7, 11, 15, 17];

const RIVERS = [
  { w: 0.16, p: [[35.785, 139.729], [35.777, 139.739], [35.764, 139.748], [35.756, 139.76], [35.748, 139.769], [35.75, 139.783], [35.742, 139.795], [35.7365, 139.81], [35.7285, 139.8085], [35.7135, 139.803], [35.7085, 139.7985], [35.6975, 139.793], [35.687, 139.7885], [35.678, 139.785], [35.669, 139.779], [35.658, 139.769]] },
  { w: 0.42, p: [[35.7965, 139.672], [35.787, 139.702], [35.7875, 139.723], [35.784, 139.745], [35.77, 139.77], [35.76, 139.79], [35.748, 139.813], [35.737, 139.824], [35.718, 139.844], [35.7, 139.85], [35.68, 139.85], [35.66, 139.848], [35.644, 139.842]] },
];
const PARKS = [
  [35.6852, 139.7528, 0.78], [35.6852, 139.71, 0.42], [35.6765, 139.698, 0.4], [35.6715, 139.6945, 0.38], [35.7155, 139.7735, 0.34],
  [35.679, 139.727, 0.4], [35.6597, 139.7635, 0.25], [35.643, 139.861, 0.42], [35.626, 139.662, 0.32], [35.785, 139.87, 0.46],
  [35.631, 139.62, 0.34], [35.759, 139.63, 0.4], [35.6735, 139.756, 0.2], [35.6746, 139.8085, 0.24], [35.7, 139.569, 0.3], [35.774, 139.76, 0.2],
];
// 超高層大樓：緯度、經度、實際高度(m)、底面寬(km, 已放大)
const TOWERS = [
  [35.6606, 139.7403, 325, 0.17], [35.6632, 139.7449, 266, 0.14], [35.6668, 139.7497, 247, 0.13], [35.6605, 139.7292, 238, 0.2], [35.6657, 139.731, 248, 0.16],
  [35.6917, 139.697, 204, 0.12], [35.6924, 139.6921, 210, 0.13], [35.6913, 139.6936, 223, 0.13], [35.6921, 139.6951, 200, 0.12], [35.6893, 139.6946, 210, 0.13], [35.6886, 139.6931, 179, 0.13],
  [35.6874, 139.6946, 170, 0.13], [35.6856, 139.6901, 235, 0.14], [35.6842, 139.7033, 240, 0.12], [35.6829, 139.6867, 234, 0.13], [35.6952, 139.7005, 225, 0.12], [35.6934, 139.6917, 170, 0.12],
  [35.6583, 139.7023, 230, 0.15], [35.6592, 139.7035, 184, 0.12], [35.6575, 139.7031, 180, 0.12], [35.6565, 139.6995, 184, 0.12], [35.6556, 139.7017, 180, 0.12],
  [35.7289, 139.7195, 240, 0.15], [35.7317, 139.7156, 189, 0.12], [35.7262, 139.7156, 189, 0.11],
  [35.6833, 139.7694, 212, 0.13], [35.6793, 139.7694, 240, 0.15], [35.6815, 139.7692, 205, 0.12], [35.6812, 139.7637, 180, 0.14], [35.6822, 139.7644, 198, 0.13], [35.6838, 139.7649, 178, 0.13],
  [35.679, 139.7637, 170, 0.13], [35.6867, 139.7655, 200, 0.13], [35.6866, 139.7628, 200, 0.12], [35.6797, 139.7648, 200, 0.12],
  [35.6655, 139.7611, 216, 0.13], [35.6648, 139.7628, 213, 0.13], [35.6635, 139.7612, 200, 0.12], [35.6622, 139.761, 172, 0.12], [35.6655, 139.7583, 160, 0.11],
  [35.6554, 139.7555, 200, 0.12], [35.6556, 139.7575, 165, 0.12], [35.6549, 139.7462, 160, 0.1], [35.6465, 139.7505, 170, 0.12], [35.6277, 139.7412, 151, 0.14], [35.6262, 139.7425, 155, 0.14], [35.6363, 139.7415, 160, 0.13],
  [35.6424, 139.7135, 167, 0.13], [35.6195, 139.7306, 144, 0.12], [35.6205, 139.7262, 143, 0.12], [35.6256, 139.7225, 120, 0.1],
  [35.6554, 139.7955, 180, 0.12], [35.6515, 139.7965, 165, 0.12], [35.656, 139.79, 160, 0.11], [35.663, 139.7845, 180, 0.11], [35.6585, 139.779, 178, 0.12], [35.6592, 139.7805, 194, 0.11], [35.6555, 139.7765, 180, 0.11],
  [35.6737, 139.7502, 156, 0.12], [35.6718, 139.7488, 176, 0.12], [35.6775, 139.7368, 180, 0.13], [35.6712, 139.7368, 191, 0.12], [35.6741, 139.7404, 194, 0.12], [35.6644, 139.7383, 201, 0.12],
  [35.7078, 139.7516, 155, 0.13], [35.7081, 139.7522, 142, 0.12], [35.6993, 139.7722, 146, 0.11], [35.7475, 139.8045, 140, 0.1], [35.6117, 139.6278, 137, 0.11], [35.7068, 139.665, 110, 0.12], [35.7022, 139.7455, 150, 0.11],
];
// 熱鬧程度（影響街廓高度與夜間光暈）
const HUBS = [
  [35.6812, 139.7655, 1, 1.5], [35.6705, 139.763, 0.8, 1.1], [35.6625, 139.744, 0.9, 1.3], [35.6605, 139.7292, 0.8, 1], [35.6905, 139.697, 1, 1.2], [35.6588, 139.7016, 0.95, 1],
  [35.7295, 139.7125, 0.85, 1], [35.6285, 139.7405, 0.8, 0.9], [35.6205, 139.728, 0.7, 0.9], [35.7105, 139.7755, 0.6, 1], [35.6985, 139.772, 0.7, 0.8], [35.6555, 139.7935, 0.7, 0.9],
  [35.7065, 139.666, 0.4, 0.7], [35.7495, 139.805, 0.45, 0.7], [35.5625, 139.716, 0.45, 0.8], [35.697, 139.813, 0.5, 0.8], [35.6115, 139.6265, 0.4, 0.6], [35.7047, 139.62, 0.35, 0.6], [35.7775, 139.7208, 0.35, 0.6], [35.71, 139.8105, 0.4, 0.6],
];

/* ---------- 一天的光線 ---------- */
const C = (h) => new T.Color(h);
const DAY = [
  { h: 0, top: '#070c22', hor: '#1a2450', sun: '#7f93d8', si: 0.55, sky: '#3a4a8c', gnd: '#141a34', hi: 0.7, water: '#111a3c', glow: 1 },
  { h: 4.2, top: '#1c2656', hor: '#5b5f92', sun: '#a9b2ee', si: 0.6, sky: '#5a68a8', gnd: '#262c4c', hi: 0.9, water: '#39406e', glow: 0.9 },
  { h: 5.4, top: '#7fa6d2', hor: '#f8cdb0', sun: '#ffb98c', si: 2.5, sky: '#c4d2ec', gnd: '#b9a6a8', hi: 1.45, water: '#d3bfc4', glow: 0.32 },
  { h: 8, top: '#8fc0e4', hor: '#e4eef2', sun: '#fff0d8', si: 2.7, sky: '#d8e8f6', gnd: '#c3c0b4', hi: 1.6, water: '#b4d2de', glow: 0 },
  { h: 12, top: '#7ab6e2', hor: '#e6f0f4', sun: '#fffaf0', si: 2.7, sky: '#dcebf8', gnd: '#c8c6ba', hi: 1.7, water: '#a9cedd', glow: 0 },
  { h: 15.5, top: '#84b2da', hor: '#f3e2c4', sun: '#ffdda8', si: 2.9, sky: '#d6e2f0', gnd: '#c4b8a4', hi: 1.45, water: '#bccdd2', glow: 0 },
  { h: 17.2, top: '#6d88bc', hor: '#fbb983', sun: '#ffa768', si: 2.8, sky: '#b7bfe0', gnd: '#a98c84', hi: 1.15, water: '#c79c92', glow: 0.35 },
  { h: 18.4, top: '#26316c', hor: '#e08a68', sun: '#ff7a4a', si: 1.5, sky: '#6a74b4', gnd: '#4c4260', hi: 0.95, water: '#594f7c', glow: 0.9 },
  { h: 20, top: '#0c1434', hor: '#2c3569', sun: '#8b9cdc', si: 0.65, sky: '#43539a', gnd: '#181e3c', hi: 0.8, water: '#161f48', glow: 1 },
  { h: 24, top: '#070c22', hor: '#1a2450', sun: '#7f93d8', si: 0.55, sky: '#3a4a8c', gnd: '#141a34', hi: 0.7, water: '#111a3c', glow: 1 },
].map((k) => ({ ...k, top: C(k.top), hor: C(k.hor), sun: C(k.sun), sky: C(k.sky), gnd: C(k.gnd), water: C(k.water) }));

/* ---------- 小工具 ---------- */
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function inRing(r, x, z) {
  let c = false;
  for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
    if (r[i + 1] > z !== r[j + 1] > z && x < ((r[j] - r[i]) * (z - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) c = !c;
  }
  return c;
}
function distPoly(pts, x, z) {
  let m = 1e9;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], dx = b.x - a.x, dz = b.z - a.z;
    const t = clamp(((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1), 0, 1);
    const ex = x - a.x - dx * t, ez = z - a.z - dz * t;
    m = Math.min(m, ex * ex + ez * ez);
  }
  return Math.sqrt(m);
}
const toCurve = (pts, y, closed) =>
  new T.CatmullRomCurve3(pts.map((p) => { const [x, z] = ll(...p); return new T.Vector3(x, y, z); }), closed, 'centripetal');

/** 沿曲線的帶狀幾何（河川、軌道） */
function ribbon(curve, n, w, y0, y1) {
  const pos = [], idx = [], P = curve.getSpacedPoints(n);
  for (let i = 0; i <= n; i++) {
    const a = P[Math.max(0, i - 1)], b = P[Math.min(n, i + 1)];
    let nx = -(b.z - a.z), nz = b.x - a.x;
    const l = Math.hypot(nx, nz) || 1; nx = (nx / l) * w; nz = (nz / l) * w;
    const { x, z } = P[i];
    pos.push(x + nx, y1, z + nz, x - nx, y1, z - nz, x + nx, y0, z + nz, x - nx, y0, z - nz);
    if (i < n) {
      const k = i * 4;
      idx.push(k, k + 4, k + 1, k + 1, k + 4, k + 5);
      if (y0 < y1) idx.push(k + 2, k + 6, k, k, k + 6, k + 4, k + 1, k + 5, k + 3, k + 3, k + 5, k + 7);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  const flat = g.toNonIndexed();
  flat.computeVertexNormals();
  return flat;
}

/** 以細桿組成的鋼構（東京鐵塔、晴空塔、彩虹大橋） */
function struts(list, color, emissive) {
  const g = new T.BoxGeometry(1, 1, 1);
  const m = new T.MeshLambertMaterial({ color, emissive, emissiveIntensity: 0 });
  const mesh = new T.InstancedMesh(g, m, list.length);
  const o = new T.Object3D();
  list.forEach(([a, b, t], i) => {
    o.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
    o.lookAt(b[0], b[1], b[2]);
    o.scale.set(t, t, Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) + t * 0.5);
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
  });
  mesh.castShadow = true;
  mesh.frustumCulled = false;
  return mesh;
}
function lattice(sides, levels, width, x, z, thick, rot = Math.PI / 4) {
  const out = [];
  const pt = (i, y) => { const a = rot + (i / sides) * Math.PI * 2, w = width(y); return [x + Math.cos(a) * w, y, z + Math.sin(a) * w]; };
  for (let l = 0; l < levels.length - 1; l++) {
    const y0 = levels[l], y1 = levels[l + 1];
    for (let i = 0; i < sides; i++) {
      out.push([pt(i, y0), pt(i, y1), thick]);
      out.push([pt(i, y1), pt(i + 1, y1), thick * 0.6]);
      if (l > 0 || sides > 4) {
        out.push([pt(i, y0), pt(i + 1, y1), thick * 0.5]);
        out.push([pt(i + 1, y0), pt(i, y1), thick * 0.5]);
      }
    }
  }
  return out;
}

/* ---------- 主體 ---------- */
export function createTokyo(canvas, opts = {}) {
  const low = opts.low ?? false;
  const still = opts.still ?? false;
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.toneMapping = T.NoToneMapping;

  const scene = new T.Scene();
  scene.fog = new T.Fog('#ffffff', 26, 95);
  const camera = new T.PerspectiveCamera(35, 1, 0.08, 240);
  const rand = rng(23);

  /* 天空 */
  const skyU = { uTop: { value: C('#fff') }, uHor: { value: C('#fff') }, uSun: { value: C('#fff') }, uDir: { value: new T.Vector3(0, 1, 0) }, uNight: { value: 0 } };
  const sky = new T.Mesh(
    new T.SphereGeometry(200, 32, 24),
    new T.ShaderMaterial({
      uniforms: skyU, side: T.BackSide, depthWrite: false, fog: false,
      vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
      fragmentShader: `varying vec3 vD; uniform vec3 uTop,uHor,uSun,uDir; uniform float uNight;
        float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
        void main(){ vec3 d = normalize(vD); float t = pow(clamp(d.y,0.,1.), .62);
          vec3 c = mix(uHor,uTop,smoothstep(0.,mix(.6,.72,uHor.b),t));
          float s = max(dot(d,uDir),0.); c += uSun*(pow(s,12.)*.12 + pow(s,220.)*.35)*(1.-uNight*.8);
          vec2 g = vec2(atan(d.z,d.x)*90., d.y*110.); vec2 f = fract(g)-.5; float r = h(floor(g));
          c += uNight*step(.965,r)*smoothstep(.16,0.,length(f))*smoothstep(.06,.4,d.y)*.75;
          c += (h(gl_FragCoord.xy)-.5)/255.;
          gl_FragColor = vec4(c,1.);
          #include <colorspace_fragment>
        }`,
    }),
  );
  sky.renderOrder = -2;
  scene.add(sky);

  /* 光 */
  const sun = new T.DirectionalLight('#fff', 2);
  sun.castShadow = true;
  const sm = low ? 2048 : 4096;
  sun.shadow.mapSize.set(sm, sm);
  Object.assign(sun.shadow.camera, { left: -19, right: 19, top: 19, bottom: -19, near: 1, far: 90 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.012;
  scene.add(sun, sun.target);
  const hemi = new T.HemisphereLight('#fff', '#888', 1);
  scene.add(hemi);

  /* 海 */
  const waterMat = new T.MeshLambertMaterial({ color: '#fff' });
  const sea = new T.Mesh(new T.PlaneGeometry(460, 460).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#fff' }));
  sea.position.y = -0.36;
  scene.add(sea);

  /* 富士山 */
  const fujiU = { uHor: skyU.uHor, uTop: skyU.uTop, uSun: skyU.uSun, uNight: skyU.uNight };
  {
    const g = new T.BufferGeometry(), pos = [], idx = [], N = 72, M = 14;
    for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) {
      const t = j / M, a = (i / N) * Math.PI * 2;
      const r = 0.9 + 17 * Math.pow(t, 1.55);
      const ridge = (Math.sin(a * 9) * 0.5 + Math.sin(a * 23 + 1) * 0.3) * t * (1 - t);
      pos.push(Math.cos(a) * (r + ridge), 7.2 * (1 - t) + (j === 0 ? Math.sin(a * 5) * 0.09 : 0), Math.sin(a) * (r + ridge));
      if (j < M && i < N) { const k = j * (N + 1) + i; idx.push(k, k + 1, k + N + 1, k + 1, k + N + 2, k + N + 1); }
    }
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const fuji = new T.Mesh(g, new T.ShaderMaterial({
      uniforms: fujiU, side: T.DoubleSide,
      vertexShader: 'varying vec3 vP; varying vec3 vN; void main(){ vP=position; vN=normal; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec3 vP; varying vec3 vN; uniform vec3 uHor,uTop,uSun; uniform float uNight;
        void main(){ float a = atan(vP.z,vP.x); float line = 4.7 + sin(a*11.)*.35 + sin(a*27.)*.22;
          float snow = smoothstep(line-.12,line+.12,vP.y); vec3 rock = mix(uTop,uHor,.32)*.82;
          vec3 c = mix(rock, mix(vec3(1.),uSun,.35)*mix(1.,.32,uNight), snow*.86); float l = .86+.14*normalize(vN).x;
          c = mix(c*l,uHor,1.-smoothstep(-.4,5.2,vP.y)*.8); gl_FragColor=vec4(c,1.);
          #include <colorspace_fragment>
        }`,
    }));
    fuji.position.set(-73, -0.6, 31);
    scene.add(fuji);
  }

  /* 23 區底板 */
  const lifts = new Float32Array(23), liftTo = new Float32Array(23);
  const wardMeshes = [], wards = [];
  const outline = [];
  const landA = C('#e4e5dc'), landB = C('#d9dcd3');
  WARD_SHAPES.forEach((w, i) => {
    const shapes = w.rings.map((r) => {
      const s = new T.Shape();
      for (let k = 0; k < r.length; k += 2) k ? s.lineTo(r[k], -r[k + 1]) : s.moveTo(r[0], -r[1]);
      return s;
    });
    const g = new T.ExtrudeGeometry(shapes, { depth: 0.34, bevelEnabled: false });
    g.rotateX(-Math.PI / 2);
    g.translate(0, -0.34, 0);
    const base = landA.clone().lerp(landB, rand());
    const m = new T.Mesh(g, new T.MeshLambertMaterial({ color: base }));
    m.receiveShadow = true;
    m.userData = { i, base };
    scene.add(m);
    wardMeshes.push(m);
    const r = w.rings[0];
    let cx = 0, cz = 0, A = 0;
    for (let k = 0, j = r.length - 2; k < r.length; j = k, k += 2) {
      const f = r[j] * r[k + 1] - r[k] * r[j + 1];
      A += f; cx += (r[j] + r[k]) * f; cz += (r[j + 1] + r[k + 1]) * f;
    }
    wards.push({ name: w.name, center: new T.Vector3(cx / (3 * A), 0, cz / (3 * A)) });
    w.rings.forEach((q) => { for (let k = 0, j = q.length - 2; k < q.length; j = k, k += 2) outline.push(q[j], 0.006, q[j + 1], q[k], 0.006, q[k + 1]); });
  });
  const outG = new T.BufferGeometry();
  outG.setAttribute('position', new T.Float32BufferAttribute(outline, 3));
  const outM = new T.LineBasicMaterial({ color: '#8d97a3', transparent: true, opacity: 0.55 });
  scene.add(new T.LineSegments(outG, outM));

  /* 河川 */
  const riverCurves = RIVERS.map((r) => toCurve(r.p, 0, false));
  riverCurves.forEach((c, i) => {
    const m = new T.Mesh(ribbon(c, 120, RIVERS[i].w, 0.008, 0.008), waterMat);
    waterMat.side = T.DoubleSide;
    m.receiveShadow = true;
    scene.add(m);
  });

  /* 鐵道 */
  const yama = toCurve(YAMANOTE, 0.1, true), chuo = toCurve(CHUO, 0.2, false);
  yama.arcLengthDivisions = 900; chuo.arcLengthDivisions = 900;
  const yLen = yama.getLength(), cLen = chuo.getLength();
  const deckMat = new T.MeshLambertMaterial({ color: '#c9ccd0', side: T.DoubleSide });
  const lineMats = [];
  [[yama, 420, '#80c241', 0.1], [chuo, 300, '#ff6600', 0.2]].forEach(([c, n, col, y]) => {
    const d = new T.Mesh(ribbon(c, n, 0.058, 0, y), deckMat);
    d.castShadow = d.receiveShadow = true;
    const m = new T.MeshLambertMaterial({ color: col, emissive: col, emissiveIntensity: 0.12, side: T.DoubleSide });
    lineMats.push(m);
    scene.add(d, new T.Mesh(ribbon(c, n, 0.046, y + 0.004, y + 0.004), m));
  });
  const yPts = yama.getSpacedPoints(420), cPts = chuo.getSpacedPoints(240);

  /* 車站屋頂 */
  {
    const list = [...YAMANOTE.map((p) => [p, yama, 0.1]), ...CHUO.slice(0, -1).map((p) => [p, chuo, 0.2])];
    const roofs = new T.InstancedMesh(new T.BoxGeometry(0.15, 0.012, 0.34), new T.MeshLambertMaterial({ color: '#fbfbf8' }), list.length);
    const o = new T.Object3D();
    list.forEach(([p, c, y], i) => {
      const [x, z] = ll(...p); let best = 0, bd = 1e9;
      const S = c === yama ? yPts : cPts;
      for (let k = 0; k < S.length; k++) { const q = S[k], d = (q.x - x) ** 2 + (q.z - z) ** 2; if (d < bd) { bd = d; best = k / (S.length - 1); } }
      const q = c.getPointAt(best), t = c.getTangentAt(best);
      o.position.set(q.x, y + 0.15, q.z); o.rotation.set(0, Math.atan2(t.x, t.z), 0); o.updateMatrix(); roofs.setMatrixAt(i, o.matrix);
    });
    roofs.castShadow = true;
    scene.add(roofs);
  }

  /* 街廓 */
  const hubs = HUBS.map(([a, b, s, r]) => { const [x, z] = ll(a, b); return { x, z, s, r }; });
  const parks = PARKS.map(([a, b, r]) => { const [x, z] = ll(a, b); return { x, z, r }; });
  const towers = TOWERS.map(([a, b, h, w]) => { const [x, z] = ll(a, b); return { x, z, h: (h / 1000) * VX, w }; });
  const ST = ll(35.7101, 139.8107), TT = ll(35.6586, 139.7454), TC = ll(35.6896, 139.6917);
  const blocks = [];
  const boxes = WARD_SHAPES.map((w) => { let a = 99, b = 99, c = -99, d = -99; w.rings.forEach((r) => { for (let k = 0; k < r.length; k += 2) { a = Math.min(a, r[k]); c = Math.max(c, r[k]); b = Math.min(b, r[k + 1]); d = Math.max(d, r[k + 1]); } }); return [a, b, c, d]; });
  const wardAt = (x, z) => { for (let i = 0; i < 23; i++) { const b = boxes[i]; if (x > b[0] && z > b[1] && x < b[2] && z < b[3] && WARD_SHAPES[i].rings.some((r) => inRing(r, x, z))) return i; } return -1; };
  const heat = (x, z) => hubs.reduce((s, h) => s + h.s * Math.exp(-((x - h.x) ** 2 + (z - h.z) ** 2) / (h.r * h.r)), 0);
  // 遮罩：鐵道、河川、公園與地標周邊不蓋房子
  const MN = 720, MC = 0.05, mask = new Uint8Array(MN * MN), mi = (v) => Math.round(v / MC) + MN / 2;
  const stamp = (x, z, r) => {
    const n = Math.ceil(r / MC), cx = mi(x), cz = mi(z);
    for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) if (i * i + j * j <= (r / MC) ** 2) { const a = cx + i, b = cz + j; if (a >= 0 && b >= 0 && a < MN && b < MN) mask[b * MN + a] = 1; }
  };
  yPts.concat(cPts).forEach((p) => stamp(p.x, p.z, 0.17));
  riverCurves.forEach((c, i) => c.getSpacedPoints(300).forEach((p) => stamp(p.x, p.z, RIVERS[i].w + 0.07)));
  parks.forEach((p) => stamp(p.x, p.z, p.r + 0.04));
  stamp(ST[0], ST[1], 0.32); stamp(TT[0], TT[1], 0.36); stamp(TC[0], TC[1], 0.22);
  towers.forEach((t) => stamp(t.x, t.z, t.w * 0.5 + 0.05));
  const step = low ? 0.34 : 0.235;
  const wardAng = WARD_SHAPES.map(() => (rand() - 0.5) * 0.9);
  const put = (x, z, s, ht) => {
    if (mask[mi(z) * MN + mi(x)]) return;
    const w = wardAt(x, z);
    if (w < 0) return;
    const r = rand(), a = s * (0.5 + rand() * 0.34), b = s * (0.5 + rand() * 0.34);
    const h = 0.03 + r * r * 0.09 + (rand() > 0.96 ? 0.12 : 0) + ht * (0.05 + Math.pow(rand(), 2.6) * 0.5);
    blocks.push([x, z, a, h, b, wardAng[w] + (rand() - 0.5) * 0.06, w]);
  };
  for (let x = -17; x < 17; x += step) for (let z = -15; z < 19; z += step) {
    const px = x + (rand() - 0.5) * step * 0.3, pz = z + (rand() - 0.5) * step * 0.3, ht = heat(px, pz);
    if (ht > 0.2) { const q = step / 2; for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) put(px + (i - 0.5) * q, pz + (j - 0.5) * q, q, ht); }
    else if (rand() > 0.07) put(px, pz, step, ht);
  }
  towers.forEach((t) => { const w = wardAt(t.x, t.z); if (w >= 0) blocks.push([t.x, t.z, t.w, t.h, t.w * (0.8 + rand() * 0.3), wardAng[w], w, 1]); });
  // 東京都廳：雙塔
  for (const s of [-1, 1]) blocks.push([TC[0], TC[1] + s * 0.055, 0.075, 1.215, 0.075, 0, 3, 1]);
  blocks.push([TC[0], TC[1], 0.09, 0.8, 0.2, 0, 3, 1]);

  const bU = { uCut: { value: 0 }, uSeg: { value: new T.Vector4(0, 0, 1, 1) }, uLift: { value: lifts }, uGlow: { value: 0 }, uActive: { value: -1 } };
  const bGeo = new T.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  const aData = new Float32Array(blocks.length * 2);
  const bMat = new T.MeshLambertMaterial({ color: '#ffffff' });
  // uCut：鏡頭與列車之間的樓群自動降低，讓視線通過
  const vHead = `attribute vec2 aData; uniform float uLift[23]; uniform float uCut; uniform vec4 uSeg;\n`;
  const liftChunk = `#include <begin_vertex>
    float sy = length(instanceMatrix[1].xyz);
    if (uCut > .001) { vec2 q = instanceMatrix[3].xz, ab = uSeg.zw - uSeg.xy; float tt = clamp(dot(q-uSeg.xy,ab)/max(dot(ab,ab),1e-4),-.4,1.);
      float dd = length(q - uSeg.xy - ab*tt); float lim = mix(.11, 3., smoothstep(.6,1.7,dd)); transformed.y *= mix(1., min(1., lim/sy), uCut); }
    float cutY = transformed.y;
    transformed.y += uLift[int(aData.x + .5)] / sy;`;
  bMat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, bU);
    s.vertexShader = vHead + 'varying vec3 vBP; varying vec3 vBN; varying float vSeed;\n' + s.vertexShader.replace(
      '#include <begin_vertex>',
      liftChunk + '\n vBP = vec3(position.x, cutY, position.z) * vec3(length(instanceMatrix[0].xyz), sy, length(instanceMatrix[2].xyz)); vBN = normal; vSeed = aData.y;');
    s.fragmentShader = `uniform float uGlow; varying vec3 vBP; varying vec3 vBN; varying float vSeed;
      float bh(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*45758.5453); }\n` + s.fragmentShader.replace(
      '#include <color_fragment>',
      `#include <color_fragment>
       float side = 1. - step(.5, abs(vBN.y));
       float uu = abs(vBN.x) > .5 ? vBP.z : vBP.x;
       vec2 wg = vec2(uu / .021 + 200.5, vBP.y / .02); vec2 wf = fract(wg); vec2 wi = floor(wg);
       float aa = max(fwidth(wg.x), fwidth(wg.y));
       float far = smoothstep(.3, 1.1, aa);
       float win = smoothstep(.12,.2,wf.x)*(1.-smoothstep(.8,.88,wf.x))*smoothstep(.2,.28,wf.y)*(1.-smoothstep(.72,.8,wf.y));
       win = mix(win, .36, far) * side;
       diffuseColor.rgb *= 1. - win * .3;
       diffuseColor.rgb *= mix(.7, 1., smoothstep(0., .12, vBP.y) * side + (1.-side));`)
      .replace('#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>
       float r1 = bh(wi + vSeed * 91.), r2 = bh(wi.yx + vSeed * 37.);
       float lit = mix(step(.5, r1), .5, far);
       vec3 warm = mix(vec3(1.,.62,.27), vec3(1.,.87,.66), r2);
       totalEmissiveRadiance += warm * win * lit * uGlow * (.55 + .9 * r2 + smoothstep(.25,.8,vBP.y)*.4);`);
  };
  const buildings = new T.InstancedMesh(bGeo, bMat, blocks.length);
  {
    const o = new T.Object3D(), c = new T.Color(), pal = ['#f6f4ee', '#ebeae4', '#e2e5e6', '#f3ece1', '#dfe3e8'].map(C);
    blocks.forEach(([x, z, w, h, d, r, ward, tall], i) => {
      o.position.set(x, 0, z); o.rotation.y = r; o.scale.set(w, h, d); o.updateMatrix();
      buildings.setMatrixAt(i, o.matrix);
      aData[i * 2] = ward; aData[i * 2 + 1] = rand();
      buildings.setColorAt(i, c.copy(pal[(rand() * pal.length) | 0]).multiplyScalar(tall ? 0.95 : 0.93 + rand() * 0.07));
    });
    bGeo.setAttribute('aData', new T.InstancedBufferAttribute(aData, 2));
  }
  const dMat = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking });
  dMat.onBeforeCompile = (s) => { Object.assign(s.uniforms, { uLift: bU.uLift, uCut: bU.uCut, uSeg: bU.uSeg }); s.vertexShader = vHead + s.vertexShader.replace('#include <begin_vertex>', liftChunk); };
  buildings.customDepthMaterial = dMat;
  buildings.castShadow = buildings.receiveShadow = true;
  buildings.frustumCulled = false;
  scene.add(buildings);

  /* 公園樹木 */
  {
    const list = [], n = low ? 60 : 170;
    parks.forEach((p) => { for (let i = 0; i < n * p.r * 2.4; i++) { const a = rand() * 6.283, r = Math.sqrt(rand()) * p.r; const x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r; if (wardAt(x, z) >= 0 && distPoly(cPts, x, z) > 0.12 && distPoly(yPts, x, z) > 0.12) list.push([x, z, 0.026 + rand() * 0.034]); } });
    const trees = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), new T.MeshLambertMaterial({ color: '#c6dcb4' }), list.length), o = new T.Object3D(), c = new T.Color();
    list.forEach(([x, z, s], i) => { o.position.set(x, s * 0.7, z); o.scale.set(s, s * 1.1, s); o.updateMatrix(); trees.setMatrixAt(i, o.matrix); trees.setColorAt(i, c.setHSL(0.28 + rand() * 0.05, 0.2, 0.62 + rand() * 0.16)); });
    trees.castShadow = true; trees.receiveShadow = true;
    scene.add(trees);
    const pm = new T.MeshLambertMaterial({ color: '#c3d1b2' });
    parks.forEach((p) => { if (wardAt(p.x, p.z) < 0) return; const m = new T.Mesh(new T.CircleGeometry(p.r, 28).rotateX(-Math.PI / 2), pm); m.position.set(p.x, 0.005, p.z); m.receiveShadow = true; scene.add(m); });
  }

  /* 地標 */
  const landmarks = [];
  {
    const H = 0.333 * VX * 1.15, k = H / 333;
    const lv = [0, 40, 75, 105, 125, 145, 165, 185, 205, 222, 240, 255].map((v) => v * k);
    const w = (y) => 0.27 * Math.pow(1 - y / (H * 1.02), 2.6) + 0.013;
    const L = lattice(4, lv, w, TT[0], TT[1], 0.017);
    L.push([[TT[0], lv.at(-1), TT[1]], [TT[0], H, TT[1]], 0.014]);
    const m = struts(L, '#ff5a1f', '#ff5410');
    const deck = new T.Mesh(new T.BoxGeometry(0.115, 0.05, 0.115), new T.MeshLambertMaterial({ color: '#ffffff', emissive: '#ffd9a8', emissiveIntensity: 0 }));
    deck.position.set(TT[0], 135 * k, TT[1]); deck.rotation.y = 0; deck.castShadow = true;
    const deck2 = new T.Mesh(new T.CylinderGeometry(0.026, 0.022, 0.04, 12), deck.material);
    deck2.position.set(TT[0], 245 * k, TT[1]);
    scene.add(m, deck, deck2);
    landmarks.push([m.material, 1.05, 0.12], [deck.material, 0.9, 0]);
  }
  {
    const H = 0.634 * VX, k = H / 634, lv = [];
    for (let y = 0; y <= 350; y += 25) lv.push(y * k);
    const w = (y) => lerp(0.17, 0.062, Math.pow(clamp(y / (350 * k), 0, 1), 0.75));
    const m = struts([...lattice(9, lv, w, ST[0], ST[1], 0.012, 0), [[ST[0], 0, ST[1]], [ST[0], 497 * k, ST[1]], 0.05], [[ST[0], 497 * k, ST[1]], [ST[0], H, ST[1]], 0.022]], '#f1f4f8', '#9fc4ff');
    const dm = new T.MeshLambertMaterial({ color: '#dfe6ee', emissive: '#cfe0ff', emissiveIntensity: 0 });
    for (const [y, r1, r2, h] of [[355, 0.105, 0.07, 0.11], [450, 0.075, 0.05, 0.07]]) { const d = new T.Mesh(new T.CylinderGeometry(r1, r2, h, 24), dm); d.position.set(ST[0], y * k, ST[1]); d.castShadow = true; scene.add(d); }
    scene.add(m);
    landmarks.push([m.material, 0.5, 0], [dm, 0.75, 0]);
  }
  {
    const a = ll(35.6405, 139.7568), b = ll(35.6315, 139.774), dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), nx = -dz / l, nz = dx / l, L = [], ty = 0.52, dy = 0.2;
    const at = (t, y, s = 0) => [a[0] + dx * t + nx * s, y, a[1] + dz * t + nz * s];
    for (let i = -2; i <= 2; i++) L.push([at(-0.1, dy, i * 0.02), at(1.1, dy, i * 0.02), 0.022]);
    const cable = (t) => (t < 0.27 ? lerp(dy, ty, clamp((t + 0.06) / 0.33, 0, 1) ** 1.5) : t > 0.73 ? lerp(dy, ty, clamp((1.06 - t) / 0.33, 0, 1) ** 1.5) : dy + 0.03 + (ty - dy - 0.03) * ((t - 0.5) / 0.23) ** 2);
    for (const s of [-0.055, 0.055]) {
      for (const t of [0.27, 0.73]) L.push([at(t, -0.36, s), at(t, ty + 0.02, s), 0.026]);
      for (let i = 0; i < 48; i++) { const t0 = -0.06 + (i / 48) * 1.12, t1 = -0.06 + ((i + 1) / 48) * 1.12; L.push([at(t0, cable(t0), s), at(t1, cable(t1), s), 0.009]); if (i % 2) L.push([at(t0, dy, s), at(t0, cable(t0), s), 0.004]); }
    }
    for (const t of [0.27, 0.73]) for (const y of [ty, 0.36]) L.push([at(t, y, -0.055), at(t, y, 0.055), 0.018]);
    const m = struts(L, '#f7f7f4', '#dfe8ff');
    scene.add(m);
    landmarks.push([m.material, 0.7, 0]);
  }

  /* 列車 */
  const winMat = new T.MeshBasicMaterial({ color: '#28324a' });
  function makeTrain(color, cars) {
    const L = 0.2, g = new T.Group(), parts = [
      [new T.BoxGeometry(0.078, 0.088, L * 0.95), new T.MeshLambertMaterial({ color: '#f2f4f6' })],
      [new T.BoxGeometry(0.081, 0.026, L * 0.84), winMat],
      [new T.BoxGeometry(0.0815, 0.018, L * 0.952), new T.MeshLambertMaterial({ color, emissive: color, emissiveIntensity: 0.25 })],
    ];
    parts[1][0].translate(0, 0.014, 0); parts[2][0].translate(0, -0.018, 0);
    const ms = parts.map(([geo, mat], i) => { const m = new T.InstancedMesh(geo, mat, cars); m.frustumCulled = false; m.castShadow = i === 0; g.add(m); return m; });
    scene.add(g);
    const o = new T.Object3D(), p = new T.Vector3(), t = new T.Vector3();
    return (curve, len, head, dir, side) => {
      for (let i = 0; i < cars; i++) {
        let u = head - (dir * (i + 0.5) * L) / len;
        u = curve.closed ? ((u % 1) + 1) % 1 : clamp(u, 0, 1);
        curve.getPointAt(u, p); curve.getTangentAt(u, t);
        o.position.set(p.x - t.z * side, p.y + 0.055, p.z + t.x * side);
        o.rotation.set(0, Math.atan2(t.x, t.z), 0); o.updateMatrix();
        ms.forEach((m) => m.setMatrixAt(i, o.matrix));
      }
      ms.forEach((m) => (m.instanceMatrix.needsUpdate = true));
    };
  }
  const yTrains = [0, 0.27, 0.55, 0.8].map((o, i) => ({ draw: makeTrain('#80c241', 9), o, dir: i % 2 ? -1 : 1 }));
  const cTrain = makeTrain('#ff6600', 10);
  // 各站在曲線上的位置（列車停在月台中央）
  const stopU = STOPS.map((s) => { const [x, z] = ll(...CHUO[s]); let b = 0, bd = 1e9; for (let k = 0; k < cPts.length; k++) { const q = cPts[k], d = (q.x - x) ** 2 + (q.z - z) ** 2; if (d < bd) { bd = d; b = k / (cPts.length - 1); } } return Math.min(1, b + 1 / cLen); });

  /* 飛機：台灣 → 羽田 */
  const plane = new T.Group();
  {
    const m = new T.MeshLambertMaterial({ color: '#ffffff', emissive: '#ffffff', emissiveIntensity: 0.15 }), o = new T.MeshLambertMaterial({ color: '#ff6600', emissive: '#ff6600', emissiveIntensity: 0.3 });
    const add = (g, mat, x, y, z) => { const q = new T.Mesh(g, mat); q.position.set(x, y, z); plane.add(q); };
    add(new T.CapsuleGeometry(0.05, 0.56, 6, 12).rotateX(Math.PI / 2), m, 0, 0, 0);
    const wing = (sp, ch, sw) => { const s = new T.Shape(); s.moveTo(0, 0); s.lineTo(sp, -sw); s.lineTo(sp, -sw - ch * 0.35); s.lineTo(0, -ch); s.lineTo(-sp, -sw - ch * 0.35); s.lineTo(-sp, -sw); return new T.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: false }).rotateX(Math.PI / 2); };
    add(wing(0.36, 0.17, 0.15), m, 0, -0.01, 0.1);
    add(wing(0.13, 0.08, 0.06), m, 0, 0.02, -0.23);
    const f = new T.Shape(); f.moveTo(0, 0); f.lineTo(-0.13, 0); f.lineTo(-0.15, 0.14); f.lineTo(-0.1, 0.14);
    add(new T.ExtrudeGeometry(f, { depth: 0.012, bevelEnabled: false }).rotateY(-Math.PI / 2), o, 0.006, 0.03, -0.17);
    scene.add(plane);
  }
  let flight = null, trail = null;
  const trailMat = new T.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { uT: { value: 0 }, uC: { value: C('#ff6600') } },
    vertexShader: 'varying float vU; void main(){ vU = uv.x; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'varying float vU; uniform float uT; uniform vec3 uC; void main(){ float a = step(vU,uT)*smoothstep(uT-.55,uT,vU); if(a<.01) discard; gl_FragColor=vec4(uC,a*.9);\n#include <colorspace_fragment>\n}',
  });
  function setFlight(pts, scale = 1) {
    flight = new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p)));
    if (trail) { scene.remove(trail); trail.geometry.dispose(); }
    trail = new T.Mesh(new T.TubeGeometry(flight, 140, 0.014 * scale, 6), trailMat);
    scene.add(trail);
    plane.scale.setScalar(scale);
  }

  /* 夜間光暈 */
  const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,.32)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new T.CanvasTexture(c); })();
  const glows = [];
  const addGlow = (x, y, z, s, col, o) => { const m = new T.SpriteMaterial({ map: glowTex, color: col, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, fog: false }); const q = new T.Sprite(m); q.position.set(x, y, z); q.scale.set(s, s * 0.62, 1); q.visible = false; scene.add(q); glows.push([q, o]); };
  hubs.forEach((h) => addGlow(h.x, 0.28, h.z, h.r * 3.1 * (0.6 + h.s * 0.5), '#ff9a4a', 0.24 * h.s + 0.06));
  addGlow(TT[0], 0.8, TT[1], 3, '#ff6a20', 0.5);
  addGlow(ST[0], 1.75, ST[1], 2.4, '#7fb0ff', 0.34);

  /* ---------- 時間 ---------- */
  const mix = {}; let hour = -1;
  function setHour(h) {
    h = clamp(h, 0, 24);
    if (Math.abs(h - hour) < 0.004) return;
    hour = h;
    let i = 0; while (i < DAY.length - 2 && DAY[i + 1].h <= h) i++;
    const a = DAY[i], b = DAY[i + 1], t = (h - a.h) / (b.h - a.h);
    for (const k of ['top', 'hor', 'sun', 'sky', 'gnd', 'water']) (mix[k] ||= new T.Color()).lerpColors(a[k], b[k], t);
    const glow = lerp(a.glow, b.glow, t), night = smoothstep(glow, 0.5, 1);
    skyU.uTop.value.copy(mix.top); skyU.uHor.value.copy(mix.hor); skyU.uSun.value.copy(mix.sun); skyU.uNight.value = night;
    scene.fog.color.copy(mix.hor);
    sea.material.color.copy(mix.water); waterMat.color.copy(mix.water).multiplyScalar(0.92);
    waterMat.emissive.copy(mix.water); waterMat.emissiveIntensity = 0.35; waterMat.color.multiplyScalar(0.45);
    sun.color.copy(mix.sun); sun.intensity = lerp(a.si, b.si, t);
    hemi.color.copy(mix.sky); hemi.groundColor.copy(mix.gnd); hemi.intensity = lerp(a.hi, b.hi, t);
    // 太陽東升西落；夜間改為高角度月光
    const f = clamp((h - 4.6) / (18.9 - 4.6), 0, 1), az = Math.PI * f;
    const day = h > 4.6 && h < 18.9, el = day ? 0.2 + 0.72 * Math.sin(az) : 0.8;
    const dx = day ? Math.cos(az) : 0.4, dz = day ? 0.35 + 0.35 * Math.sin(az) : 0.5;
    skyU.uDir.value.set(dx, el * 0.72, dz).normalize();
    sun.position.copy(skyU.uDir.value).multiplyScalar(42);
    bU.uGlow.value = Math.pow(glow, 1.4) * 1.2;
    winMat.color.set('#28324a').lerp(C('#ffe2ad'), smoothstep(glow, 0.1, 0.8));
    landmarks.forEach(([m, on, off]) => (m.emissiveIntensity = lerp(off, on, glow)));
    lineMats.forEach((m) => (m.emissiveIntensity = lerp(0.12, 0.95, glow)));
    glows.forEach(([s, o]) => { s.material.opacity = o * night; s.visible = night > 0.02; });
    outM.opacity = lerp(0.55, 0.2, night);
    renderer.shadowMap.needsUpdate = true;
  }

  /* ---------- 鏡頭 ---------- */
  const cur = { pos: new T.Vector3(10, 6, 10), look: new T.Vector3(), fov: 35, sx: 0, sy: 0, hour: 6, cut: 0 };
  const want = { pos: new T.Vector3(10, 6, 10), look: new T.Vector3(), fov: 35, sx: 0, sy: 0, hour: 6, cut: 0 };
  const orbit = { yaw: 0, pitch: 0, tyaw: 0, tpitch: 0 };
  const par = { x: 0, y: 0, tx: 0, ty: 0 };
  let tick = 0, W = 1, H = 1, aspect = 1, trainU = 0.2, trainTo = null, first = true, active = -1, time = 0, plT = 0;
  const v = new T.Vector3(), u3 = new T.Vector3();

  function resize() {
    W = canvas.clientWidth || innerWidth; H = canvas.clientHeight || innerHeight; aspect = W / H;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, low ? 1.5 : 1.75));
    renderer.setSize(W, H, false);
    camera.aspect = aspect;
  }

  function frame(dt) {
    time += still ? 0 : dt;
    const k = first || still ? 1 : 1 - Math.exp(-dt * 4.2), k2 = first || still ? 1 : 1 - Math.exp(-dt * 6);
    cur.pos.lerp(want.pos, k); cur.look.lerp(want.look, k);
    for (const p of ['fov', 'sx', 'sy', 'hour', 'cut']) cur[p] = lerp(cur[p], want[p], k);
    orbit.yaw = lerp(orbit.yaw, orbit.tyaw, k2); orbit.pitch = lerp(orbit.pitch, orbit.tpitch, k2);
    par.x = lerp(par.x, par.tx, k2 * 0.4); par.y = lerp(par.y, par.ty, k2 * 0.4);
    setHour(cur.hour);

    // 區塊升降
    let moving = false;
    for (let i = 0; i < 23; i++) {
      const d = liftTo[i] - lifts[i];
      if (Math.abs(d) > 0.0005) { lifts[i] += d * k2; moving = true; wardMeshes[i].position.y = lifts[i]; }
      const f = clamp(lifts[i] / 0.5, 0, 1);
      wardMeshes[i].material.color.copy(wardMeshes[i].userData.base).lerp(ORANGE, f * 0.92);
      wardMeshes[i].material.emissive.copy(ORANGE).multiplyScalar(f * Math.min(1, bU.uGlow.value) * 0.6);
    }
    if (moving) renderer.shadowMap.needsUpdate = true;

    // 列車
    if (trainTo == null) { if (!still) trainU = (trainU + (dt * 0.55) / cLen) % 1.08; }
    else trainU = first || still ? trainTo : lerp(trainU, trainTo, 1 - Math.exp(-dt * 3.2));
    cTrain(chuo, cLen, trainU, 1, 0);
    yTrains.forEach((t) => t.draw(yama, yLen, t.o + (t.dir * time * 0.42) / yLen, t.dir, t.dir * 0.0));

    // 飛機
    if (flight) {
      plT = still ? 0.62 : (time * 0.062 + (opts.planeStart ?? 0.1)) % 1.25;
      const p = clamp(plT, 0, 1), show = plT < 1.25;
      flight.getPointAt(p, plane.position); flight.getTangentAt(p, u3);
      plane.lookAt(v.copy(plane.position).add(u3));
      plane.visible = show && plT < 1;
      trailMat.uniforms.uT.value = plT * 1.0 + (plT > 1 ? (plT - 1) * 2.2 : 0);
      trail.visible = show;
    }

    // 鏡頭：直式畫面自動後退
    const back = aspect < 1 ? clamp(0.78 / aspect, 1, 1.75) : aspect < 1.35 ? lerp(1.18, 1, (aspect - 1) / 0.35) : 1;
    v.copy(cur.pos).sub(cur.look).multiplyScalar(want.follow ? lerp(1, back, 0.45) : back);
    const r = v.length(); let yaw = Math.atan2(v.x, v.z) + orbit.yaw + par.x * 0.05, pit = Math.asin(clamp(v.y / r, -1, 1)) + orbit.pitch + par.y * 0.022;
    pit = clamp(pit, 0.05, 1.5);
    camera.position.set(Math.sin(yaw) * Math.cos(pit) * r, Math.sin(pit) * r, Math.cos(yaw) * Math.cos(pit) * r).add(cur.look);
    camera.lookAt(cur.look);
    camera.fov = cur.fov;
    bU.uCut.value = cur.cut; bU.uSeg.value.set(camera.position.x, camera.position.z, cur.look.x, cur.look.z);
    if (cur.cut > 0.01 && !(low && (tick & 1))) renderer.shadowMap.needsUpdate = true;
    tick++;
    scene.fog.near = 13 + camera.position.y * 1.7; scene.fog.far = 48 + camera.position.y * 4.2;
    const wide = aspect > 1.05;
    camera.setViewOffset(W, H, (wide ? -cur.sx : 0) * W, (wide ? 0 : cur.sy) * H, W, H);
    camera.updateMatrixWorld();
    sky.position.copy(camera.position);
    renderer.render(scene, camera);
    first = false;
  }
  const ORANGE = C('#ff6a0a');

  let raf = 0, last = 0, on = false;
  const loop = (t) => { if (!on) return; raf = requestAnimationFrame(loop); const dt = Math.min(0.05, (t - last) / 1000 || 0.016); last = t; api.onFrame?.(dt); frame(dt); };
  const ray = new T.Raycaster(), m2 = new T.Vector2();

  const api = {
    wards, stopU, onFrame: null, onLost: null, blocks: blocks.length, renderer,
    get hour() { return cur.hour; },
    get trainU() { return trainU; },
    setView(o) { want.pos.set(...o.pos); want.look.set(...o.look); want.fov = o.fov ?? 35; want.sx = o.sx ?? 0; want.sy = o.sy ?? 0; want.hour = o.hour ?? 12; want.follow = !!o.follow; want.cut = o.cut ?? 0; },
    setTrain(p) { trainTo = p; },
    /** 取得跟隨列車的鏡頭 */
    trainView(u, off = {}) {
      const { back = 2.2, up = 1.25, right = 1.7, ahead = 0.5 } = off;
      const p = chuo.getPointAt(clamp(u - 0.9 / cLen, 0, 1)), a = chuo.getPointAt(clamp(u - 2.4 / cLen, 0, 1)), b = chuo.getPointAt(clamp(u + 1.4 / cLen, 0, 1));
      const tx = b.x - a.x, tz = b.z - a.z, l = Math.hypot(tx, tz) || 1, x = tx / l, z = tz / l;
      return { pos: [p.x - x * back - z * right, up, p.z - z * back + x * right], look: [p.x + x * ahead, 0.24, p.z + z * ahead] };
    },
    setFlight,
    setWard(i) { active = i; liftTo.fill(0); if (i >= 0) liftTo[i] = 0.5; },
    get ward() { return active; },
    pick(nx, ny) { m2.set(nx, ny); ray.setFromCamera(m2, camera); const h = ray.intersectObjects(wardMeshes, false)[0]; return h ? h.object.userData.i : -1; },
    project(i, y = 0.9) { v.copy(wards[i].center); v.y = y; v.project(camera); return [((v.x + 1) / 2) * W, ((1 - v.y) / 2) * H]; },
    orbitBy(dx, dy) { orbit.tyaw -= dx; orbit.tpitch = clamp(orbit.tpitch + dy, -0.35, 0.55); },
    resetOrbit() { orbit.tyaw = Math.atan2(Math.sin(orbit.tyaw), Math.cos(orbit.tyaw)) * 0; orbit.tpitch = 0; },
    parallax(x, y) { par.tx = x; par.ty = y; },
    resize() { resize(); if (!on) frame(0.016); },
    snap() { first = true; },
    render(dt = 0.016) { frame(dt); },
    start() { if (on) return; on = true; last = performance.now(); raf = requestAnimationFrame(loop); },
    stop() { on = false; cancelAnimationFrame(raf); },
    get running() { return on; },
  };
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); api.stop(); api.onLost?.(); });
  resize();
  return api;
}
