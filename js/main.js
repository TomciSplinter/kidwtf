// kid — the hill. One real place at the end of a day: a hill of long grass, a path round it, old stones, and a small goat walking.
// The goat, the stones, the arch, the tree and the boulders are 3D models; the sky is one 360 degree photograph that also lights everything.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Sound } from './audio.js';

const B = window.KID_BOOT, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const canvas = $('#gl'), reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, coarse = matchMedia('(pointer: coarse)').matches;
const sat = x => Math.min(1, Math.max(0, x)), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t, smooth = x => { x = sat(x); return x * x * (3 - 2 * x); }, damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const h2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
function vn(x, y) { const ix = Math.floor(x), iy = Math.floor(y); let fx = x - ix, fy = y - iy; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); return lerp(lerp(h2(ix, iy), h2(ix + 1, iy), fx), lerp(h2(ix, iy + 1), h2(ix + 1, iy + 1), fx), fy); }
const fbm = (x, y) => vn(x, y) * .55 + vn(x * 2.1 + 5, y * 2.1 + 9) * .28 + vn(x * 4.3 + 1, y * 4.3 + 7) * .17;

let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); if (!renderer.capabilities.isWebGL2) throw new Error('no WebGL2'); }
catch (e) { window.KID_FAILED = true; B.fail('gl'); throw e; }
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(42, 1, .15, 900), sound = new Sound(); sound.loadMusic('audio/day.mp3');
const HAZE = new THREE.Color(0xb59676); scene.fog = new THREE.FogExp2(HAZE, .0062);

/* ---------- the ground ---------- */
// the path is a loop round the hill; everything is placed along it
const LOOP = [[0, 40], [-24, 27], [-35, -4], [-19, -30], [9, -35], [32, -15], [34, 12], [15, 33]].map(p => new THREE.Vector3(p[0], 0, p[1]));
const curve = new THREE.CatmullRomCurve3(LOOP, true, 'centripetal'), LEN = curve.getLength(), PTS = curve.getSpacedPoints(480);
function ground(x, z) { const r = Math.hypot(x, z), hill = 10.5 * Math.exp(-(r * r) / (2 * 21 * 21)), roll = (fbm(x * .028 + 3, z * .028 + 8) - .45) * 5.5, rim = smooth((r - 62) / 60) * 16 * (.4 + fbm(x * .02, z * .02)), drop = -smooth((x - 44) / 22) * smooth(1 - Math.abs(z) / 60) * 26;
  return hill + roll + rim * (1 - smooth((x - 30) / 20)) + drop; }
function pathDist(x, z) { let m = 1e9; for (let i = 0; i < PTS.length; i += 2) { const p = PTS[i], d = (p.x - x) * (p.x - x) + (p.z - z) * (p.z - z); if (d < m) m = d; } return Math.sqrt(m); }
const SIZE = 320, SEG = 220, tg = new THREE.PlaneGeometry(SIZE, SIZE, SEG, SEG); tg.rotateX(-Math.PI / 2);
{ const p = tg.attributes.position, ap = new Float32Array(p.count); for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, ground(x, z)); ap[i] = 1 - smooth((pathDist(x, z) - .5) / 1.5); } tg.setAttribute('aPath', new THREE.BufferAttribute(ap, 1)); tg.computeVertexNormals(); }
const TL = new THREE.TextureLoader(); let done = 0; const total = 12, tick = m => B.set(.15 + .8 * (++done / total), m);
const tex = (url, rep) => new Promise(r => TL.load(url, t => { t.colorSpace = THREE.SRGBColorSpace; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; } tick('laying the ground'); r(t); }, undefined, () => { tick(); r(null); }));
const gltf = new GLTFLoader();
// each model is one JSON file (the glTF, with its geometry as base64 text) plus ordinary image files; it is put back together in memory
const glb = async url => { try { const j = await (await fetch(url)).json(), raw = atob(j._bin), bin = new Uint8Array((raw.length + 3) & ~3); for (let i = 0; i < raw.length; i++) bin[i] = raw.charCodeAt(i); delete j._bin;
    let js = new TextEncoder().encode(JSON.stringify(j)); const pad = (4 - js.length % 4) % 4, out = new Uint8Array(12 + 8 + js.length + pad + 8 + bin.length), dv = new DataView(out.buffer);
    dv.setUint32(0, 0x46546C67, true); dv.setUint32(4, 2, true); dv.setUint32(8, out.length, true); dv.setUint32(12, js.length + pad, true); dv.setUint32(16, 0x4E4F534A, true); out.set(js, 20); out.fill(32, 20 + js.length, 20 + js.length + pad);
    const o = 20 + js.length + pad; dv.setUint32(o, bin.length, true); dv.setUint32(o + 4, 0x004E4942, true); out.set(bin, o + 8);
    const g = await new Promise((res, rej) => gltf.parse(out.buffer, 'glb/', res, rej)); tick('setting the stones'); return g; } catch (e) { console.error(url, e); tick(); return null; } };
const [tGrass, tDirt, tRock, sky, env, gKid, gIdle, gStone, gArch, gTree, gRock] = await Promise.all([tex('img/grass.jpg', 1), tex('img/dirt.jpg', 1), tex('img/rock.jpg', 1), tex('img/sky.jpg'), tex('img/env.jpg'),
  glb('glb/kid.json'), glb('glb/kid_idle.json'), glb('glb/stone.json'), glb('glb/arch.json'), glb('glb/tree.json'), glb('glb/boulder.json')]);
env.mapping = THREE.EquirectangularReflectionMapping; sky.wrapS = THREE.RepeatWrapping; sky.minFilter = THREE.LinearFilter;
// the sky is the photograph, but its colours will not hold still: the hue turns slowly and ripples through the clouds in bands
const skyU = { tS: { value: sky }, uT: { value: 0 }, uH: { value: 0 } };
{ const m = new THREE.Mesh(new THREE.SphereGeometry(700, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyU,
    vertexShader: 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * viewMatrix * vec4(position + cameraPosition, 1.); gl_Position = p.xyww; }',
    fragmentShader: `uniform sampler2D tS; uniform float uT, uH; varying vec3 vD;
      vec3 hue(vec3 c, float a){ const vec3 k = vec3(.57735); float ca = cos(a), sa = sin(a); return c * ca + cross(k, c) * sa + k * dot(k, c) * (1. - ca); }
      void main(){ vec3 d = normalize(vD); vec2 uv = vec2(atan(d.z, d.x) / 6.2831853 + .5, asin(clamp(d.y, -1., 1.)) / 3.14159265 + .5); vec3 c = texture2D(tS, uv).rgb;
        float w = sin(d.y * 9. - uT * 1.7 + sin(uv.x * 25. + uT * .9) * 1.2) * .5 + sin(uv.x * 37.7 + d.y * 5. + uT * 2.3) * .3 + sin(uT * 7.) * .12;
        float l = dot(c, vec3(.3, .55, .15)); c = hue(c, uH + w * 1.5 * smoothstep(-.05, .25, d.y)); c = mix(vec3(l), c, 1.25 + .35 * sin(uT * 3.1 + d.y * 14.)); c *= 1. + .1 * sin(uT * 5.3 + uv.x * 50.);
        gl_FragColor = vec4(max(c, 0.) * 1.15, 1.); }` }));
  m.frustumCulled = false; m.renderOrder = -10; scene.add(m); }
const HAZE0 = HAZE.clone(), SUN0 = new THREE.Color(0xffcf9a);
{ const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromEquirectangular(env).texture; scene.environmentIntensity = .85; pm.dispose(); }
// the sun is where it is in the photograph
const SUN_A = (.55 - .5) * Math.PI * 2, SUN_E = 14.5 * Math.PI / 180, sunDir = new THREE.Vector3(Math.cos(SUN_A) * Math.cos(SUN_E), Math.sin(SUN_E), Math.sin(SUN_A) * Math.cos(SUN_E));
const sun = new THREE.DirectionalLight(0xffcf9a, 3.8); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); { const c = sun.shadow.camera; c.left = c.bottom = -16; c.right = c.top = 16; c.near = 1; c.far = 120; } sun.shadow.bias = -.0004; sun.shadow.normalBias = .06; scene.add(sun, sun.target);

const terrM = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 });
terrM.onBeforeCompile = s => { s.uniforms.tG = { value: tGrass }; s.uniforms.tDi = { value: tDirt }; s.uniforms.tR = { value: tRock };
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aPath; varying float vPath; varying vec3 vWp, vWn;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vPath = aPath; vWp = (modelMatrix * vec4(transformed, 1.)).xyz; vWn = normalize(mat3(modelMatrix) * normal);');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tG, tDi, tR; varying float vPath; varying vec3 vWp, vWn;')
    .replace('#include <map_fragment>', `vec3 g = texture2D(tG, vWp.xz * .21).rgb * .55 + texture2D(tG, vWp.zx * .043 + .3).rgb * .45; vec3 di = texture2D(tDi, vWp.xz * .27).rgb * vec3(.82, .78, .72); vec3 rk = texture2D(tR, vWp.xz * .11).rgb;
      float big = texture2D(tG, vWp.xz * .009).g; g *= mix(vec3(.5, .72, .34), vec3(.95, 1.05, .55), smoothstep(.2, .5, big));
      vec3 c = mix(g * .8, di * .9, smoothstep(.3, .75, vPath + (g.g - .3) * .6)); c = mix(c, rk * .8, smoothstep(.2, .42, 1. - vWn.y)); diffuseColor.rgb *= c;`); };
const terrain = new THREE.Mesh(tg, terrM); terrain.receiveShadow = true; scene.add(terrain);

/* ---------- things on the hill ---------- */
const at = u => { const p = curve.getPointAt(((u % 1) + 1) % 1); p.y = ground(p.x, p.z); return p; };
const _b = new THREE.Box3(), _s = new THREE.Vector3();
function prop(g, height, x, z, ry = 0, sink = .15, wide) { if (!g) return null; const o = g.scene.clone(true); _b.setFromObject(o); _b.getSize(_s); const k = height / (wide ? Math.max(_s.x, _s.z) : _s.y); o.scale.setScalar(k); _b.setFromObject(o);
  const w = new THREE.Group(); o.position.set(-(_b.min.x + _b.max.x) / 2, -_b.min.y, -(_b.min.z + _b.max.z) / 2); w.add(o); w.position.set(x, ground(x, z) - sink * height, z); w.rotation.y = ry;
  w.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; if (m.material) { const M = m.material; M.envMapIntensity = .9; M.metalness = 0; M.metalnessMap = null; M.roughnessMap = null; M.roughness = .95; M.emissiveMap = null; M.emissive.set(0); } } }); scene.add(w); return w; }
const R = rng(7), blocked = [];
const U = { gate: .13, stones: .30, field: .52, edge: .76 };
{ const p = at(U.gate), t = curve.getTangentAt(U.gate); prop(gArch, 4.6, p.x, p.z, Math.atan2(t.x, t.z), .06); blocked.push([p.x, p.z, .4]); }
{ const c = at(U.stones); for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2 + .3, r = 6.2 + R() * .6, x = c.x + Math.cos(a) * r, z = c.z + Math.sin(a) * r; if (pathDist(x, z) < 1.6) continue; const s = prop(gStone, 2.6 + R() * 1.6, x, z, R() * 6, .12); if (s) { s.rotation.z = (R() - .5) * .16; s.rotation.x = (R() - .5) * .12; } blocked.push([x, z, 1]); } }
prop(gTree, 9.5, 2, -1, 1.2, .04); blocked.push([2, -1, 1.4]);
// the start of the walk: waymarkers either side of the path, a fallen ring, a second tree, rocks in the grass
for (const [du, side, kind, size] of [[-.035, 2.6, 's', 3.4], [-.035, -2.6, 's', 3.1], [-.012, 4.2, 'r', 1.6], [-.005, -3.4, 'r', 1.1], [.008, 3.1, 's', 2.2], [.014, -5.5, 't', 6.2], [.022, -2.4, 'r', .9], [.03, 2.8, 'r', 2.2], [.038, -3.2, 's', 2.8], [.05, 4.6, 's', 3.8], [.058, -2.3, 'r', 1.3], [.07, 3.4, 'r', .8], [.082, -4.4, 'r', 2.6], [.09, 2.5, 's', 2.4], [-.06, -4, 'r', 2], [-.07, 3.6, 's', 2.9], [.02, 9, 'r', 3.4], [.045, -9.5, 'r', 3], [-.02, -8, 's', 4.4], [.065, 8.5, 't', 4.8]]) {
  const uu = ((du % 1) + 1) % 1, p = curve.getPointAt(uu), t = curve.getTangentAt(uu), x = p.x + t.z * side, z = p.z - t.x * side;
  const o = prop(kind === 's' ? gStone : kind === 't' ? gTree : gRock, size, x, z, R() * 6, kind === 'r' ? .3 : kind === 't' ? .04 : .12); if (o && kind === 's') { o.rotation.z = (R() - .5) * .22; o.rotation.x = (R() - .5) * .16; } blocked.push([x, z, kind === 'r' ? size * .7 : kind === 't' ? 1 : .9]); }
for (let i = 0; i < 26; i++) { const near = i < 10, c = near ? at(U.field + (R() - .5) * .12) : null, x = near ? c.x + (R() - .5) * 26 : (R() - .5) * 110, z = near ? c.z + (R() - .5) * 26 : (R() - .5) * 110; if (pathDist(x, z) < 2.2 || x > 38 || Math.hypot(x, z) > 58) continue; const s = .7 + R() * R() * 3.2; prop(gRock, s, x, z, R() * 6, .3); blocked.push([x, z, s * .7]); }

/* ---------- grass: every blade is real, and the wind goes through it in waves ---------- */
const NB = coarse ? 70000 : 130000;
{ const blade = new THREE.BufferGeometry(), bp = [], bi = []; for (let k = 0; k < 3; k++) { const o = k * 5, ox = (k - 1) * 1.6, ca = Math.cos(k * 2.1), sa = Math.sin(k * 2.1), hk = 1 - k * .22; for (let i = 0; i <= 1; i++) { const y = i * .5 * hk, w = .5 * (1 - i * .35); bp.push(ox - w * ca, y, k - 1 - w * sa, ox + w * ca, y, k - 1 + w * sa); } bp.push(ox, hk, k - 1); bi.push(o, o + 1, o + 2, o + 1, o + 3, o + 2, o + 2, o + 3, o + 4); }
  blade.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3)); blade.setIndex(bi);
  const g = new THREE.InstancedBufferGeometry(); g.index = blade.index; g.setAttribute('position', blade.attributes.position); const off = new Float32Array(NB * 3), rnd = new Float32Array(NB * 4), q = rng(21); let n = 0, tries = 0;
  while (n < NB && tries++ < NB * 6) { const a = q() * Math.PI * 2, r = Math.sqrt(q()) * 78, x = Math.cos(a) * r, z = Math.sin(a) * r, pd = pathDist(x, z); if (pd < .7 || x > 47) continue; if (pd > 5 && q() < smooth((pd - 5) / 22) * .93) continue;
    let ok = true; for (const b of blocked) if ((b[0] - x) * (b[0] - x) + (b[1] - z) * (b[1] - z) < b[2] * b[2]) { ok = false; break; } if (!ok) continue;
    const patch = fbm(x * .09 + 40, z * .09 + 11); off[n * 3] = x; off[n * 3 + 1] = ground(x, z); off[n * 3 + 2] = z; rnd[n * 4] = q() * 6.28; rnd[n * 4 + 1] = (.16 + q() * .26 + patch * .42) * smooth((pd - .7) / 1.6 + .3) * (1 + smooth((pd - 6) / 20) * .9); rnd[n * 4 + 2] = q(); rnd[n * 4 + 3] = patch; n++; }
  g.instanceCount = n; g.setAttribute('aOff', new THREE.InstancedBufferAttribute(off, 3)); g.setAttribute('aRnd', new THREE.InstancedBufferAttribute(rnd, 4));
  var grassU = { uT: { value: 0 }, uKid: { value: new THREE.Vector3() }, uSun: { value: sunDir }, uFog: { value: HAZE }, uFogD: { value: scene.fog.density } };
  const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: grassU,
    vertexShader: `attribute vec3 aOff; attribute vec4 aRnd; uniform float uT; uniform vec3 uKid; varying float vY, vTint, vD; varying vec3 vW;
      void main(){ float y = position.y, h = aRnd.y, c = cos(aRnd.x), s = sin(aRnd.x); vec3 p = vec3(position.x * .034, y * h, position.z * .05);
        float gust = sin(uT * 1.1 + aOff.x * .16 + aOff.z * .11) * .5 + .5; float w = (sin(uT * 2.3 + aOff.x * .9 + aOff.z * .7 + aRnd.z * 6.) * .1 + gust * gust * .55 + .12) * h;
        vec2 away = aOff.xz - uKid.xz; float kd = length(away); float push = smoothstep(.9, .15, kd) * step(abs(aOff.y - uKid.y), 1.5) * .5;
        vec3 wp = vec3(p.x * c - p.z * s, p.y, p.x * s + p.z * c) + aOff; float b = y * y; wp.xz += (vec2(.85, .5) * w + normalize(away + 1e-4) * push) * b; wp.y -= b * (w * .35 + push * .5) ;
        vY = y; vTint = aRnd.w; vW = wp; vec4 mv = viewMatrix * vec4(wp, 1.); vD = -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 uSun, uFog; uniform float uFogD; varying float vY, vTint, vD; varying vec3 vW;
      void main(){ vec3 base = mix(vec3(.02, .032, .008), vec3(.04, .05, .014), vTint), tip = mix(vec3(.12, .17, .04), vec3(.3, .25, .08), smoothstep(.3, .8, vTint)); float y = clamp(vY, 0., 1.2); vec3 c = mix(base, tip, y * y);
        vec3 v = normalize(cameraPosition - vW); float back = pow(max(dot(-v, uSun), 0.), 3.); c *= .6 + y * .8; c += vec3(1., .6, .22) * back * y * .9; c += vec3(1., .75, .4) * pow(y, 6.) * .06; c = max(c, 0.);
        float f = 1. - exp(-uFogD * uFogD * vD * vD); gl_FragColor = vec4(mix(c, uFog, f), 1.); }` });
  const grass = new THREE.Mesh(g, m); grass.frustumCulled = false; scene.add(grass); }

/* ---------- him ---------- */
const kid = new THREE.Group(); scene.add(kid); let mixer = null, walkA = null, idleA = null;
if (gKid) { const o = gKid.scene; _b.setFromObject(o); _b.getSize(_s); const k = 1.25 / _s.y; o.scale.setScalar(k); _b.setFromObject(o); o.position.y = -_b.min.y; kid.add(o);
  o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.frustumCulled = false; if (m.material) { const M = m.material; M.metalness = 0; M.metalnessMap = null; M.roughnessMap = null; M.roughness = 1; M.emissiveMap = null; M.emissive.set(0); M.envMapIntensity = 1.1; } } });
  mixer = new THREE.AnimationMixer(o); const strip = c => { for (const t of c.tracks) if (/\.position$/.test(t.name)) { const v = t.values; for (let i = 3; i < v.length; i += 3) { v[i] = v[0]; v[i + 2] = v[2]; } } return c; };   // walk on the spot: the path moves him
  if (gKid.animations[0]) { walkA = mixer.clipAction(strip(gKid.animations[0])); walkA.play(); walkA.setEffectiveWeight(0); }
  if (gIdle && gIdle.animations[0]) { idleA = mixer.clipAction(strip(gIdle.animations[0])); idleA.play(); } }
// pollen in the low sun
const NP = 400, pp = new Float32Array(NP * 3), ps = new Float32Array(NP); for (let i = 0; i < NP; i++) { pp[i * 3] = (Math.random() - .5) * 24; pp[i * 3 + 1] = Math.random() * 5; pp[i * 3 + 2] = (Math.random() - .5) * 24; ps[i] = Math.random(); }
const pgeo = new THREE.BufferGeometry(); pgeo.setAttribute('position', new THREE.BufferAttribute(pp, 3)); pgeo.setAttribute('aS', new THREE.BufferAttribute(ps, 1));
const pollen = new THREE.Points(pgeo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 }, uPx: { value: 1 }, uC: { value: new THREE.Vector3() } },
  vertexShader: 'attribute float aS; uniform float uT, uPx; uniform vec3 uC; varying float vA; void main(){ vec3 p = position; p.x += uT * .5 + sin(uT * .4 + aS * 30.) * .5; p.z += uT * .25; p.y += sin(uT * .3 + aS * 50.) * .4; p.xz = mod(p.xz - uC.xz + 12., 24.) - 12. + uC.xz; p.y += uC.y - 1.; vec4 mv = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mv; gl_PointSize = uPx * (.6 + aS) / -mv.z; vA = (.25 + .5 * aS) * smoothstep(.4, 2., -mv.z) * smoothstep(14., 8., -mv.z); }',
  fragmentShader: 'varying float vA; void main(){ float d = length(gl_PointCoord - .5); gl_FragColor = vec4(vec3(1., .78, .45) * vA * smoothstep(.5, .1, d) * 1.6, 1.); }' })); pollen.frustumCulled = false; scene.add(pollen);

/* ---------- the lens: glow off bright things, film response, grain ---------- */
const rt = new THREE.WebGLRenderTarget(8, 8, { samples: 4, type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter });
const postU = { tD: { value: rt.texture }, uT: { value: 0 }, uFade: { value: 1 }, uExp: { value: 1.3 } }, postS = new THREE.Scene(), postC = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
{ const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: postU, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
  fragmentShader: `uniform sampler2D tD; uniform float uT, uFade, uExp; varying vec2 vUv;
    vec3 aces(vec3 x){ return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }
    float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    void main(){ vec2 d = (vUv - .5) * .0025; vec3 c = min(vec3(texture2D(tD, vUv + d).r, texture2D(tD, vUv).g, texture2D(tD, vUv - d).b), vec3(40.));
      vec3 g = textureLod(tD, vUv, 3.).rgb * .3 + textureLod(tD, vUv, 5.).rgb * .4 + textureLod(tD, vUv, 7.).rgb * .3; c += max(g - .7, 0.) * .55 + g * .04;
      c = aces(c * uExp * .82); c = pow(c, vec3(1. / 2.2)); c = mix(c, c * c * (3. - 2. * c), .25);
      vec2 v = vUv - .5; c *= 1. - dot(v, v) * .75; c += (hash(vUv * 1000. + uT) - .5) * .035; gl_FragColor = vec4(c * (1. - uFade), 1.); }` })); m.frustumCulled = false; postS.add(m); }
function resize() { const w = innerWidth, h = innerHeight, pr = Math.min(devicePixelRatio || 1, 2), s = pr * Math.min(1, (coarse ? 1250 : 1700) / (Math.max(w, h) * pr)); renderer.setPixelRatio(s); renderer.setSize(w, h, false); rt.setSize(Math.round(w * s), Math.round(h * s)); cam.aspect = w / h; cam.fov = w < h ? 58 : 42; cam.updateProjectionMatrix(); pollen.material.uniforms.uPx.value = h * s * .02; }
addEventListener('resize', resize); resize();

/* ---------- walking the loop ---------- */
const CH = [
  { u: 0, n: 'I', t: 'the kid', l: '2027 is the Year of the Goat. This is the goat, while he is still a kid.' },
  { u: U.gate, n: 'II', t: 'the gate', l: 'Every year comes in through a gate. His opens on 6 February 2027.' },
  { u: U.stones, n: 'III', t: 'the stones', l: 'Twelve animals take a year each. The stones are for the ones who went before him.' },
  { u: U.field, n: 'IV', t: 'the fire', l: 'A Fire Goat year, the calendar says. For now the fire is only the evening on the grass.' },
  { u: U.edge, n: 'V', t: 'the edge', l: 'From here he can see next year. It is his.' },
];
let state = 'gate', T = 0, last = 0, station = 0, u = .985, v = 0, gear = 0, chap = -1, yaw = 2.6, pitch = .16, yawT = 2.6, fade = 1, fadeTo = 0, jump = null, touched = false, enterT = 0, gateK = 1, stepPh = 0, laps = 0;
const kp = new THREE.Vector3(), tan = new THREE.Vector3(), cp = new THREE.Vector3(), look = new THREE.Vector3();
const ch = $('#ch'), ticks = $$('#ticks button');
function words(i) { chap = i; ch.classList.remove('in'); void ch.offsetWidth; $('#ch-n').textContent = CH[i].n; $('#ch-t').textContent = CH[i].t; $('#ch-l').textContent = CH[i].l; ch.classList.add('in'); ticks.forEach((b, k) => b.setAttribute('aria-current', k === i ? 'true' : 'false')); }
const used = () => $('#ui').classList.add('used');
function shift(d) { if (state !== 'live' || station) return; gear = clamp(gear + d, -1, 2); touched = true; used(); }
function goTo(i) { if (state !== 'live' || jump) return; jump = { u: CH[i].u - .012, t: 0 }; fadeTo = 1; sound.play('go'); used(); touched = true; }
ticks.forEach((b, i) => b.onclick = () => { setStation(0); goTo(i); });
function begin() { if (state !== 'gate') return; state = 'live'; enterT = T; sound.start(); $('#gate').classList.add('gone'); setTimeout(() => { $('#gate').hidden = true; }, 1300); $('#ui').hidden = false; words(0); yawT = .5; }

const sheets = [null, $('#about'), $('#pics')], keys = $$('[data-st]');
function setStation(i) { station = i; sheets.forEach((s, k) => { if (!s) return; const on = k === i; s.classList.toggle('open', on); s.setAttribute('aria-hidden', on ? 'false' : 'true'); s.inert = !on; }); keys.forEach(b => b.setAttribute('aria-pressed', +b.dataset.st === i ? 'true' : 'false')); $('#ui').classList.toggle('under', i > 0); }
keys.forEach(b => b.onclick = () => { sound.play('key'); setStation(+b.dataset.st === station ? 0 : +b.dataset.st); });
$$('[data-close]').forEach(b => b.onclick = () => { sound.play('key'); setStation(0); });
const snd = $('#snd'), showMute = () => { snd.setAttribute('aria-pressed', sound.muted ? 'false' : 'true'); snd.textContent = sound.muted ? 'sound off' : 'sound on'; }; showMute(); snd.onclick = () => { sound.setMuted(!sound.muted); showMute(); };
const roll = $('#roll'); ['the first morning.', 'the room.', 'the crossing.', 'the shore.', 'the road.'].forEach((c, i) => { const f = document.createElement('figure'), im = document.createElement('img'), cpn = document.createElement('figcaption'); im.src = `img/k${i + 1}.webp`; im.alt = 'Kid, ' + c; im.loading = 'lazy'; im.decoding = 'async'; cpn.textContent = c; f.append(im, cpn); roll.appendChild(f); });

let wAcc = 0, wLock = 0;
addEventListener('wheel', e => { if (station || e.target.closest('.sheet')) return; const now = performance.now(); if (now < wLock) { wAcc = 0; return; } wAcc += e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY; if (Math.abs(wAcc) > 40) { shift(Math.sign(wAcc)); wAcc = 0; wLock = now + 420; } }, { passive: true });
addEventListener('keydown', e => { if (state !== 'live') return; if (e.key === 'Escape') { setStation(0); return; } if (station || (e.target.closest && e.target.closest('button, a'))) return;
  if (['ArrowUp', 'w', 'W', 'PageDown'].includes(e.key)) { e.preventDefault(); shift(1); } else if (['ArrowDown', 's', 'S', 'PageUp'].includes(e.key)) { e.preventDefault(); shift(-1); } else if (e.key === 'ArrowLeft' || e.key === 'a') yawT -= .3; else if (e.key === 'ArrowRight' || e.key === 'd') yawT += .3; });
let down = null;
canvas.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, moved: 0, axis: 0 }; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointermove', e => { if (!down || state !== 'live') return; const dx = e.clientX - down.x, dy = e.clientY - down.y; down.moved = Math.max(down.moved, Math.hypot(dx, dy)); if (!down.axis && down.moved > 12) down.axis = (e.pointerType === 'touch' && Math.abs(dy) > Math.abs(dx)) ? 2 : 1;
  if (down.axis === 1) { yawT -= (e.clientX - down.lx) * .006; pitch = clamp(pitch + (e.clientY - down.ly) * .003, -.05, .7); used(); } down.lx = e.clientX; down.ly = e.clientY; });
canvas.addEventListener('pointerup', e => { const d = down; down = null; if (!d || state !== 'live') return; const dy = d.y - e.clientY; if (d.axis === 2 && Math.abs(dy) > 36) shift(Math.sign(dy)); });
canvas.addEventListener('pointercancel', () => { down = null; });

function step(dt, quiet) {
  T += dt; const live = state === 'live';
  if (jump) { jump.t += dt; if (fade > .97 && !jump.done) { u = ((jump.u % 1) + 1) % 1; v = 0; gear = 1; jump.done = true; fadeTo = 0; yaw = yawT = .5; } if (jump.done && fade < .05) jump = null; }
  fade = damp(fade, fadeTo, 5, dt); if (live && !touched && T - enterT > 6) { gear = 1; touched = true; }
  v = damp(v, live ? [-1.1, 0, 1.25, 3.1][gear + 1] : 0, 2.4, dt); if (gear === 0 && Math.abs(v) < .02) v = 0;
  const u0 = u; u = (((u + v * dt / LEN) % 1) + 1) % 1; if (u0 > .9 && u < .1) laps++;
  curve.getPointAt(u, kp); curve.getTangentAt(u, tan); kp.y = ground(kp.x, kp.z); kid.position.copy(kp);
  const fy = Math.atan2(tan.x, tan.z) + (v < -.05 ? Math.PI : 0); let dy = fy - kid.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); kid.rotation.y += dy * (1 - Math.exp(-6 * dt));
  if (mixer) { const sp = Math.abs(v), w = sat(sp / .8); if (walkA) { walkA.setEffectiveWeight(idleA ? w : 1); walkA.setEffectiveTimeScale(idleA ? .55 + sp * .5 : sp * .85); } if (idleA) idleA.setEffectiveWeight(1 - w); mixer.update(dt); }
  if (Math.abs(v) > .3) { stepPh += dt * (1.5 + Math.abs(v) * 1.3); if (stepPh > 1) { stepPh = 0; if (live) sound.play('step'); } }
  // which part of the walk he is on
  let ci = 0; for (let i = 0; i < CH.length; i++) if (u >= CH[i].u - .03) ci = i; if (u > .955) ci = 0; if (live && ci !== chap && !jump) words(ci);
  // camera: round him at arm's length, never under the ground
  gateK = damp(gateK, live ? 0 : 1, 1.2, dt); if (!live && !reduce) yawT += dt * .05; yaw = damp(yaw, yawT, 5, dt);
  const tall = cam.aspect < 1, dist = lerp(tall ? 4.6 : 3.7, tall ? 5.6 : 4.4, gateK) + Math.abs(v) * .25, ty = Math.atan2(tan.x, tan.z) + Math.PI + yaw, pt = pitch + gateK * .06;
  cp.set(kp.x + Math.sin(ty) * Math.cos(pt) * dist, kp.y + .9 + Math.sin(pt) * dist, kp.z + Math.cos(ty) * Math.cos(pt) * dist); cp.y = Math.max(cp.y, ground(cp.x, cp.z) + .45);
  if (quiet === 'snap' || cam.position.lengthSq() < 1) cam.position.copy(cp); else cam.position.lerp(cp, 1 - Math.exp(-4.5 * dt));
  look.set(kp.x, kp.y + (tall ? 1.05 : .9) + gateK * .2, kp.z); cam.lookAt(look); cam.position.y += Math.sin(T * .7) * .012;
  sun.position.copy(kp).addScaledVector(sunDir, 60); sun.target.position.copy(kp);
  { const h = reduce ? Math.sin(T * .05) * .6 : T * .22 + Math.sin(T * .9) * .5; skyU.uT.value = reduce ? T * .15 : T; skyU.uH.value = h; const k = ((h / 6.2831853) % 1 + 1) % 1; HAZE.copy(HAZE0).offsetHSL(k, .05, 0).lerp(HAZE0, .45); }
  grassU.uT.value = T; grassU.uKid.value.copy(kp); pollen.material.uniforms.uT.value = T; pollen.material.uniforms.uC.value.copy(cam.position);
  postU.uT.value = T % 50; postU.uFade.value = fade; sound.tick(dt, WIND, Math.abs(v), 'foot');
  if (quiet !== true) { renderer.setRenderTarget(rt); renderer.render(scene, cam); renderer.setRenderTarget(null); renderer.render(postS, postC); }
}
const WIND = new Float32Array([.25, 0, 0, 1, 0]);
function frame(now) { const dt = Math.min(.05, (now - last) / 1000 || .016); last = now; step(dt); if (!window.PG_MANUAL) requestAnimationFrame(frame); }
renderer.compile(scene, cam); step(.016, 'snap'); fadeTo = 0; B.set(1); B.ready(begin);
$('#hint').textContent = coarse ? 'swipe up to walk, again to run. drag sideways to look.' : 'scroll to walk, again to run. drag to look round.';
window.PG = { THREE, scene, cam, kid, sound, get state() { return state; }, get u() { return u; }, begin, step, goTo,
  shot(o = {}) { if (o.T != null) T = o.T; if (!o.gate && state === 'gate') { begin(); $('#gate').hidden = true; gateK = 0; } if (o.u != null) u = o.u; gear = o.gear ?? 1; touched = true; yaw = yawT = o.yaw ?? .5; pitch = o.pitch ?? .16; fade = fadeTo = 0; v = [-1.1, 0, 1.25, 3.1][gear + 1]; for (let i = 0; i < (o.n ?? 20); i++) { const k = u; step(1 / 30, true); u = k; } const k = u; step(1e-3, 'snap'); u = k; return [u, chap, renderer.info.render.triangles]; } };
if (!window.PG_MANUAL) requestAnimationFrame(frame);
