/* Feed the Fire, three.js edition.
 *
 * A port of the DS game (nds/src/main.c). The room, the throwables, their icons and the tray
 * layout come straight from the DS build (tools/export_web.py -> data/scene_data.js); the rules
 * (heat, hold, decay, the fairies' coloured boosts, the loose fairy and the bottle) are the same.
 *
 * The hearth: tap a thing in the tray to toss it in, or drag it and flick it (or drop it over
 * the fire) to throw it where you aim. Keys: arrows + Enter/Space, P holds the fire, M sound.
 */
(() => {
'use strict';
const S = window.SCENE;
const $ = id => document.getElementById(id);

// ------------------------------------------------------------------ rules (as on the DS)
const HOLD = 5, DECAY = .025, FEED = .55;
const BOOST_BLUE = 20, BOOST_PURPLE = 25, BOOST_START = .7, BOOST_END = .25, UNLOCK = .995;
const LOOSE_TIME = 12, G = -260, HEARTH = 10;
const OPENING = [[-42, 10], [-34, 58], [-18, 75], [0, 79], [18, 75], [34, 58], [42, 10]];
const SLOT_X = [-34, -17, 0, 17, 34];
const COLS = [21, 64, 107, 149, 192, 235];   // DS tray columns (bottom-screen px): where hidden things fly in from
const FAIRY_TYPES = ['fairy', 'fairy_blue', 'fairy_purple'];
const isFairy = t => FAIRY_TYPES.includes(t);
const earned = t => t === 'fairy_blue' || t === 'fairy_purple' || t === 'bottle';

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const rand = Math.random;

let heat = .3, shown = .3, barShown = .3, lastFeed = 0, now = 0;
let boostKind = 0;     // 0 none, 1 blue, 2 purple
let tintT = 0, blueT = 0, paused = false;
const tint3 = (a, b, c) => tintT < 1 ? a + (b - a) * tintT : b + (c - b) * (tintT - 1);
const c15 = (r, g, b) => new THREE.Color(r / 31, g / 31, b / 31);
const wispCol = k => k === 1 ? c15(12, 22, 31) : c15(24, 12, 31);
const WHITE = new THREE.Color(1, 1, 1);

// ------------------------------------------------------------------ renderer, scene, lights
const stage = $('stage');
const renderer = new THREE.WebGLRenderer({antialias: false, powerPreference: 'high-performance'});
renderer.setPixelRatio(1);
stage.prepend(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0d0b2a);
const camera = new THREE.PerspectiveCamera(40, 1, 4, 1200);
const ambient = new THREE.AmbientLight(0x7070b8, .45); scene.add(ambient);
const fill = new THREE.DirectionalLight(0xffffff, 1); fill.position.set(0, 80, 200);
fill.color.setRGB(.5 * .25, .565 * .25, .25); scene.add(fill);
const fireLight = new THREE.PointLight(0xffa040, 1.6, 300, 1); fireLight.position.set(4, 34, -6); scene.add(fireLight);
const mantelLight = new THREE.PointLight(0xffb070, .9, 110, 1); mantelLight.position.set(0, 112, 26); scene.add(mantelLight);

// ------------------------------------------------------------------ textures
function pixTex(src, repeat){
  const t = new THREE.TextureLoader().load(src);
  t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
const TEX = S.textures.map(t => pixTex(t.src, t.repeat));
function canvasTex(size, draw, nearest = true){
  const c = document.createElement('canvas'); c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c);
  if (nearest) t.magFilter = THREE.NearestFilter;
  return t;
}
function radial(size, stops){
  return canvasTex(size, (x, s) => {
    const g = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    for (const [k, c] of stops) g.addColorStop(k, c);
    x.fillStyle = g; x.fillRect(0, 0, s, s);
  });
}
const emberTex = radial(32, [[0, 'rgba(255,255,255,1)'], [.3, 'rgba(255,255,255,1)'], [.36, 'rgba(255,190,90,.55)'], [1, 'rgba(255,120,30,0)']]);
const glowTex = radial(64, [[0, 'rgba(255,255,255,1)'], [.28, 'rgba(255,255,255,1)'], [.34, 'rgba(250,250,250,.9)'], [.5, 'rgba(230,230,230,.35)'], [1, 'rgba(210,210,210,0)']]);
const wingTex = canvasTex(32, (x, s) => { x.fillStyle = '#fff'; x.beginPath(); x.ellipse(s / 2, s / 2, s * .22, s * .48, 0, 0, 7); x.fill(); }, false);
const heartTex = canvasTex(16, (x, s) => { x.fillStyle = '#fff'; x.fillRect(2, 2, s - 4, s - 4); });
function puffTex(fillCol){
  return canvasTex(128, x => {
    const cream = '#f6dfb6', lobes = [[64, 66, 40]];
    for (let i = 0; i < 6; i++){ const t = i / 6 * Math.PI * 2 + .4; lobes.push([64 + Math.cos(t) * 34, 66 + Math.sin(t) * 30, 15 + (i % 2) * 4]); }
    x.fillStyle = cream; for (const [a, b, r] of lobes){ x.beginPath(); x.arc(a, b, r + 7, 0, 7); x.fill(); }
    x.fillStyle = fillCol; for (const [a, b, r] of lobes){ x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); }
    x.strokeStyle = cream; x.lineWidth = 8; x.lineCap = 'round'; x.beginPath();
    for (let t = 0; t < 10.5; t += .15){ const rr = 3 + t * 3.2; x.lineTo(60 + Math.cos(t + 2.5) * rr, 64 + Math.sin(t + 2.5) * rr * .9); }
    x.stroke();
  });
}
const PUFF = [puffTex('#e7a0b0'), puffTex('#8a58b0'), puffTex('#f2a046')];   // pink, purple, orange

// ------------------------------------------------------------------ the room (static)
function geometry(pos, uv, nrm, col){
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  if (uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  if (nrm) g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3)); else g.computeVertexNormals();
  if (col) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}
const glowMats = [], decorMats = [];
for (const b of S.static){
  const opts = {side: THREE.DoubleSide};
  if (b.tex >= 0){ opts.map = TEX[b.tex]; if (S.textures[b.tex].cut) opts.alphaTest = .5; }
  if (b.col) opts.vertexColors = true; else opts.color = new THREE.Color(...b.color);
  if (b.alpha < 31){ opts.transparent = true; opts.opacity = b.alpha / 31; opts.depthWrite = false; }
  let m;
  if (b.mode === 'lit') m = new THREE.MeshLambertMaterial(opts);
  else if (b.mode === 'glow'){ m = new THREE.MeshLambertMaterial(opts); m.emissiveMap = opts.map || null; glowMats.push(m); }
  else { m = new THREE.MeshBasicMaterial(opts); if (b.mode === 'decor'){ m.userData.base = m.color.clone(); decorMats.push(m); } }
  scene.add(new THREE.Mesh(geometry(b.pos, b.tex >= 0 ? b.uv : null, b.nrm, b.col), m));
}

// ------------------------------------------------------------------ the cartoon flame (the page's shader; the DS ran it on the CPU)
const FIRE_KEYS = [   // highlight, ring, body, glow: orange, blue, purple
  [[1, .95, .62], [1, .74, .22], [1, .9, .56], [1, .42, .08]],
  [[24, 30, 31], [8, 20, 31], [18, 27, 31], [2, 8, 28]].map(c => c.map(v => v / 31)),
  [[31, 24, 31], [22, 8, 31], [28, 18, 31], [14, 2, 24]].map(c => c.map(v => v / 31))];
const fireMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false,
  uniforms: {uTime: {value: 0}, uHeat: {value: .3}, uC: {value: [0, 1, 2, 3].map(() => new THREE.Vector3())}},
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `
    varying vec2 vUv; uniform float uTime, uHeat; uniform vec3 uC[4];
    float rnd(float n){ return fract(sin(n)*43758.5453); }
    float noise(vec2 x){   // value noise
      vec2 i = floor(x), f = fract(x); f = f*f*(3. - 2.*f);
      float n = i.x + i.y*57.;
      return mix(mix(rnd(n), rnd(n + 1.), f.x), mix(rnd(n + 57.), rnd(n + 58.), f.x), f.y);
    }
    float fbm(vec2 x){ return noise(x)*.6 + noise(x*2.1 + 7.3)*.3 + noise(x*4.3 + 1.7)*.1; }
    float field(vec2 p){
      float g = .6 + .5*uHeat, H = 14. + 32.*uHeat, F = 0.;
      // the whole flame licks and sways, more the higher it goes, never the same way twice
      float h = clamp(p.y/(8. + H), 0., 1.4);
      p.x += (fbm(vec2(p.y*.07 - uTime*1.7, uTime*.45)) - .5)*18.*h*g;
      p.y += (noise(vec2(p.x*.15, uTime*2.3)) - .5)*3.*h;
      // a lumpy bed resting on the logs, each lump breathing at its own pace
      for (int i = 0; i < 4; i++){
        float fi = float(i);
        vec2 c = vec2((fi - 1.5)*4.6*g + (noise(vec2(fi*3.1, uTime*1.3)) - .5)*4.,
                      7. + mod(fi, 2.)*3. + (noise(vec2(fi*5.7, uTime*1.9)) - .5)*4.);
        float r = (5. - abs(fi - 1.5)*.8)*g*(.8 + .4*noise(vec2(fi*1.3, uTime*2.2)));
        vec2 d = (p - c)*vec2(1.25, .85); F += r*r/(dot(d, d) + .01);
      }
      // tongues: each rise is new, with its own start, speed, height, wobble and size; some die early, some break off
      for (int i = 0; i < 9; i++){
        float fi = float(i);
        float sp = (.35 + .3*rnd(fi*7.1))*(.8 + .5*uHeat);
        float t = uTime*sp + rnd(fi*3.3), k = fract(t), seed = fi*13.7 + floor(t)*3.1;
        float life = .5 + .5*rnd(seed + 1.);
        float y = 7. + k*H*(.55 + .6*rnd(seed + 2.));
        float x = (rnd(seed) - .5)*12.*g + sin(k*6.2832*(.5 + rnd(seed + 3.)) + rnd(seed + 4.)*6.2832)*3.5*g*k;
        float r = mix(4.4*(.7 + .5*rnd(seed + 5.)), 1., min(1., k/life))*g;
        r *= 1. - smoothstep(life - .12, life, k);
        vec2 d = (p - vec2(x, y))*vec2(1.4, .7); F += r*r/(dot(d, d) + .01);
      }
      return F*(1.15 - .4*h);   // thinner toward the top, so it breaks into tongues
    }
    void main(){
      if (uHeat < .01) discard;
      vec2 p = vec2((vUv.x - .5)*56., vUv.y*64.);
      float F = field(p);
      vec3 col; float a = 1.;
      if (F > 1.3) col = field(p + vec2(1.2, -1.6)) > 3. ? uC[0] : uC[1];
      else if (F > 1.25) col = uC[1];
      else if (F > 1.) col = uC[2];
      else { col = uC[3]; a = pow(smoothstep(.12, 1., F), 1.6)*.75*min(1., uHeat*2.); }
      if (a < .01) discard;
      gl_FragColor = vec4(col, a);
    }`
});
const firePlane = new THREE.Mesh(new THREE.PlaneGeometry(56, 64), fireMat);
firePlane.position.set(4, 54, -12); firePlane.renderOrder = 1; scene.add(firePlane);

// ------------------------------------------------------------------ particles: embers, sparks, smoke puffs
function pool(n, map, additive){
  return Array.from({length: n}, () => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({map, depthWrite: false, transparent: true,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending}));
    s.visible = false; s.life = 0; s.v = new THREE.Vector3(); s.renderOrder = 3; scene.add(s); return s;
  });
}
const embers = pool(40, emberTex, true), sparks = pool(80, emberTex, true), puffs = pool(14, PUFF[0], false);
function emit(list, set){ const s = list.find(p => p.life <= 0); if (s){ set(s); s.visible = true; } }
const fireSpark = () => new THREE.Color(tint3(1, .55, .95), tint3(.8, .85, .55), tint3(.3, 1, 1));
function ember(){
  emit(embers, s => {
    s.position.set(4 + (rand() - .5) * 64, 26 + rand() * 36, -20 + rand() * 6);
    s.v.set((rand() - .5) * 2, 2 + rand() * 4 + 4 * shown, 0);
    s.max = s.life = 4 + rand() * 3; s.size = 2.4 + rand() * 1.4; s.ph = rand() * 6;
    const a = rand() < .5;
    s.material.color.copy(tintT > 1.5 ? (a ? c15(24, 12, 31) : c15(30, 22, 31))
      : tintT > .5 ? (a ? c15(10, 22, 31) : c15(20, 28, 31)) : (a ? c15(31, 20, 5) : c15(31, 24, 7)));
  });
}
function spark(x, y, z, power, col){
  emit(sparks, s => {
    s.position.set(x, y, z); s.material.color.copy(col || fireSpark());
    s.v.set((rand() - .5) * 50 * power, 30 + rand() * 70 * power, (rand() - .3) * 20);
    s.max = s.life = .6 + rand() * .8; s.size = 1.3 + rand() * 1.2;
  });
}
function puff(){
  emit(puffs, s => {
    s.material.map = PUFF[shown > .8 ? 2 : rand() < .3 ? 1 : 0];
    s.position.set(4 + (rand() < .5 ? -1 : 1) * (4 + rand() * 8), 52 + 6 * shown, -24);
    s.v.set((rand() - .5) * 2, 3 + 3 * shown, 0);
    s.max = s.life = 3.4; s.size = 12 + 7 * shown + rand() * 3;
    s.material.rotation = (rand() - .5) * .8; s.spin = (rand() - .5) * .3;
  });
}
function updateParticles(dt){
  for (const s of embers) if (s.life > 0){
    s.life -= dt; s.position.addScaledVector(s.v, dt); s.position.x += Math.sin(now * 2 + s.ph) * dt * 4;
    s.scale.setScalar(s.size * (.85 + .15 * Math.sin(now * 5 + s.ph)));
    s.material.opacity = Math.min(1, s.life / (s.max * .35), (s.max - s.life) / .4);
    if (s.life <= 0) s.visible = false;
  }
  for (const s of sparks) if (s.life > 0){
    s.life -= dt; s.v.y -= 50 * dt; s.position.addScaledVector(s.v, dt);
    s.scale.setScalar(s.size); s.material.opacity = s.life / s.max;
    if (s.life <= 0) s.visible = false;
  }
  const puffCol = new THREE.Color(tint3(1, .6, .9), tint3(1, .8, .6), tint3(1, 1, 1));
  for (const s of puffs) if (s.life > 0){
    s.life -= dt; const k = 1 - s.life / s.max;
    s.position.addScaledVector(s.v, dt); s.material.rotation += s.spin * dt;
    s.scale.setScalar(s.size * (.45 + .7 * k));
    s.material.opacity = Math.max(0, Math.min(k / .15, 1, (1 - k) / .45));
    s.material.color.copy(puffCol);
    if (s.life <= 0) s.visible = false;
  }
}

// ------------------------------------------------------------------ fairies: in a bottle, and loose in the room
const FAIRY_LOOK = {   // halo, wings
  fairy: [c15(31, 19, 30), c15(31, 25, 30)],
  fairy_blue: [c15(12, 22, 31), c15(22, 28, 31)],
  fairy_purple: [c15(24, 12, 31), c15(28, 22, 31)],
};
function bottleFairy(type){
  // inside the bottle body: bob about and beat four wings (bottle-local units)
  const body = new THREE.Group(); body.rotation.z = -.35; body.scale.setScalar(1.45);
  const f = new THREE.Group(); body.add(f);
  f.add(new THREE.Mesh(new THREE.SphereGeometry(.8, 6, 4), new THREE.MeshBasicMaterial({color: 0xffffff})));
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({map: glowTex, color: FAIRY_LOOK[type][0], blending: THREE.AdditiveBlending,
    depthWrite: false, transparent: true}));
  halo.scale.setScalar(7); halo.renderOrder = 4; f.add(halo);
  const wingMat = new THREE.MeshBasicMaterial({color: FAIRY_LOOK[type][1], transparent: true, opacity: .8, side: THREE.DoubleSide, depthWrite: false});
  const wings = [];
  for (const [sx, sy, len] of [[1, .5, 2.4], [1, -.4, 1.6], [-1, .5, 2.4], [-1, -.4, 1.6]]){
    const w = new THREE.Mesh(new THREE.PlaneGeometry(len * .5, len), wingMat); w.geometry.translate(0, len / 2, 0);
    w.position.set(sx * .6, sy * .4, .1); w.rotation.z = -sx * (sy > 0 ? .8 : 2.2); w.userData.sx = sx; w.renderOrder = 4;
    f.add(w); wings.push(w);
  }
  return {body, f, halo, wings, wingMat, t0: rand() * 10};
}
function poseBottleFairy(bf, burn){
  const t = now + bf.t0;
  bf.f.position.set(Math.sin(t * 1.7) * .9, -.4 + Math.sin(t * 2.3) * 1.1, Math.cos(t * 1.3) * .6);
  for (const w of bf.wings) w.rotation.y = w.userData.sx * Math.sin(t * 28) * .9;
  bf.halo.material.opacity = (.84 + .16 * Math.sin(t * 6)) * burn;
  bf.wingMat.opacity = .8 * burn;
}
// a fairy out of its bottle: a halo, four beating wings and a white heart, facing the camera
function fairyRig(){
  const add = (map, blend) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({map, transparent: true, depthWrite: false, blending: blend})); s.renderOrder = 5; g.add(s); return s; };
  const g = new THREE.Group(); g.visible = false; scene.add(g);
  const halo = add(glowTex, THREE.AdditiveBlending);
  const wings = [0, 1, 2, 3].map(() => add(wingTex, THREE.NormalBlending));
  const heart = add(heartTex, THREE.NormalBlending);
  return {g, halo, wings, heart};
}
function poseRig(rig, x, y, z, kind, s){
  rig.g.visible = true; rig.g.position.set(x, y, z);
  rig.halo.material.color.copy(wispCol(kind)); rig.halo.material.opacity = (26 + 4 * Math.sin(now * 9)) / 31;
  rig.halo.scale.setScalar(18 * s);
  const beat = .55 + .35 * Math.sin(now * 30);
  rig.wings.forEach((w, i) => {
    const sx = i < 2 ? 1 : -1, up = i & 1 ? -.5 : 1, len = (up > 0 ? 4.5 : 3.1) * s;
    w.position.set(sx * len * .7, up * len * .5, -.2);
    w.material.rotation = -sx * (up > 0 ? .7 : 2.1) * beat;
    w.material.color.copy(kind === 1 ? c15(22, 28, 31) : c15(28, 22, 31)); w.material.opacity = .72;
    w.scale.set(len * .5, len, 1);
  });
  rig.heart.position.set(0, 0, .3); rig.heart.scale.setScalar(2.6 * s); rig.heart.material.rotation = .785;
}
const wispRig = fairyRig(), looseRig = fairyRig();

// ------------------------------------------------------------------ throwables
function buildItem(type){
  const d = S.items[type], obj = new THREE.Group(), mats = [];
  for (const p of d.parts){
    const opts = {color: new THREE.Color(...p.color),
      side: p.cull === 'back' ? THREE.FrontSide : p.cull === 'front' ? THREE.BackSide : THREE.DoubleSide};
    if (p.tex >= 0){ opts.map = TEX[p.tex]; if (S.textures[p.tex].cut) opts.alphaTest = .5; }
    if (p.alpha < 31){ opts.transparent = true; opts.opacity = p.alpha / 31; opts.depthWrite = false; }
    let m;
    if (p.lit){ opts.emissive = new THREE.Color(...p.emis); m = new THREE.MeshLambertMaterial(opts); }
    else m = new THREE.MeshBasicMaterial(opts);
    m.userData.base = m.color.clone(); m.userData.emis = new THREE.Color(...p.emis);
    mats.push(m);
    const mesh = new THREE.Mesh(geometry(p.pos, p.tex >= 0 ? p.uv : null, null, null), m);
    if (p.alpha < 31) mesh.renderOrder = 2;
    obj.add(mesh);
  }
  let fairy = null;
  if (isFairy(type)){ fairy = bottleFairy(type); obj.add(fairy.body); }
  scene.add(obj);
  return {obj, mats, fairy};
}

const ST_REST = 0, ST_FLY = 1, ST_BURN = 2, ST_GONE = 3;
const items = S.tray.map((tr, k) => {
  const d = S.items[tr.type];
  const it = Object.assign(buildItem(tr.type), {
    k, type: tr.type, r: d.r, slot: -1, hidden: false, locked: false, state: ST_REST,
    v: new THREE.Vector3(), spin: new THREE.Vector3(), t: 0, dur: 1, scale: 1, wait: 0,
    rest: new THREE.Vector3(), home: new THREE.Vector3(), col: tr.col, row: tr.row,
  });
  if (tr.kind === 'slot'){ it.slot = tr.slot; spawnSlot(it, false); }
  else {   // waits off screen, below the hearth, in line with its place in the tray
    it.hidden = true;
    it.home.set((COLS[tr.col] - 128) / 2.7, 0, 0);
    if (earned(it.type)){ it.locked = true; it.state = ST_GONE; }
  }
  return it;
});
// the clay ocarina always sits on the mantel; the tray throws a copy of it
const mantelOcarina = buildItem('ocarina');
const OCARINA_HOME = new THREE.Vector3(...S.items.ocarina.home);
mantelOcarina.obj.position.copy(OCARINA_HOME); mantelOcarina.obj.rotation.set(0, -14 * Math.PI / 180, .08);

function spawnSlot(it, drop){
  it.state = drop ? ST_FLY : ST_REST;
  it.obj.position.set(SLOT_X[it.slot], drop ? 80 : HEARTH + it.r, 17);
  it.v.set(0, 0, 0); it.spin.set(0, 0, 0);
  it.obj.rotation.set(0, (rand() - .5) * .6, 0);
  it.scale = 1; resetLook(it);
}
function resetLook(it){
  for (const m of it.mats){ m.color.copy(m.userData.base); if (m.emissive) m.emissive.copy(m.userData.emis); }
  it.obj.scale.setScalar(1);
}

function inOpening(x, y, pad){
  if (y < HEARTH - 1) return false;
  let inside = false;
  for (let i = 0, j = 6; i < 7; j = i++){
    const [xi, yi] = OPENING[i], [xj, yj] = OPENING[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
  }
  return inside && Math.abs(x) < 42 - pad && y < 75 - pad;
}

function throwAt(it, tx){
  const p = it.obj.position;
  let T = .75, gx = clamp(tx, -60, 60), gy = 30, gz = -6;
  if (p.y > 60){ p.z = 14; T = .9; gz = -4; gx = clamp(tx, -20, 24); }   // from the mantel: hop out, drop in through the arch
  it.v.set((gx - p.x) / T, (gy - p.y) / T - .5 * G * T, (gz - p.z) / T);
  it.spin.set(rand() * 8 - 4, rand() * 8 - 4, rand() * 8 - 4);
  it.state = ST_FLY;
  whoosh();
}

// the blue or purple fairy, out of its bottle: rises, loops round the arch, dives into the fire
const WISP_RISE = .6, WISP_LOOP = 2.4, WISP_DIVE = .5;
const wisp = {active: false, kind: 0, t: 0, x: 0, y: 0, z: 0, x0: 0, y0: 0, z0: 0};
function wispPath(t){
  const a = Math.PI / 2 + (t / WISP_LOOP) * Math.PI * 2 * 1.25;
  return [4 + Math.cos(a) * 50, 52 + Math.sin(a) * 34, 16 + Math.sin(a * 2) * 4];
}
function tickWisp(dt){
  if (!wisp.active) return;
  wisp.t += dt;
  const t = wisp.t; let x, y, z;
  if (t < WISP_RISE){
    const k = t / WISP_RISE, e = k * k * (3 - 2 * k), [tx, ty, tz] = wispPath(0);
    x = wisp.x0 + (tx - wisp.x0) * e; y = wisp.y0 + (ty - wisp.y0) * e + Math.sin(k * Math.PI) * 8; z = wisp.z0 + (tz - wisp.z0) * e;
  } else if (t < WISP_RISE + WISP_LOOP) [x, y, z] = wispPath(t - WISP_RISE);
  else if (t < WISP_RISE + WISP_LOOP + WISP_DIVE){
    const k = (t - WISP_RISE - WISP_LOOP) / WISP_DIVE, e = k * k, [sx, sy, sz] = wispPath(WISP_LOOP);
    x = sx + (4 - sx) * e; y = sy + (36 - sy) * e; z = sz + (-12 - sz) * e;
  } else {   // in: the fire takes its colour
    wisp.active = false;
    if (wisp.kind >= boostKind) boostKind = wisp.kind;
    heat = BOOST_START; lastFeed = now;
    for (let i = 0; i < 70; i++) spark(4, 36, -12, 1.6, rand() < .6 ? wispCol(wisp.kind) : WHITE);
    for (let i = 0; i < 12; i++) ember();
    crackle(8);
    toast(wisp.kind === 1 ? 'Blue flames! Keep feeding to fill the bar' : 'Purple flames! The brightest fire');
    return;
  }
  wisp.x = x; wisp.y = y; wisp.z = z;
  if (rand() < dt * 40) spark(x, y, z, .12, rand() < .5 ? wispCol(wisp.kind) : WHITE);
}

// now and then during a boost the fairy slips out of the fire: the fire goes back to red and the
// fairy floats round the room. An empty bottle thrown into the fire catches it; miss it and it flies away.
const loose = {active: false, catching: false, kind: 0, t: 0, x: 0, y: 0, z: 0, ph: 0, tx: 0, ty: 0, tz: 0, ct: 0, saved: 0};
let looseWait = 10;
function tickLoose(dt){
  if (!loose.active){
    if (!boostKind || wisp.active || paused) return;
    if ((looseWait -= dt) > 0) return;
    looseWait = 12 + rand() * 8;
    if (rand() < .5) return;   // not every time
    Object.assign(loose, {active: true, catching: false, t: 0, ph: rand() * 6, kind: boostKind, saved: heat, x: 4, y: 38, z: -10});
    boostKind = 0;   // its colour leaves with it
    unlock('bottle');
    for (let i = 0; i < 30; i++) spark(4, 40, -10, .7, wispCol(loose.kind));
    crackle(4);
    toast('A fairy got loose! Throw the empty bottle to catch it', 4);
    return;
  }
  loose.t += dt;
  const kind = loose.kind;
  if (loose.catching){
    loose.ct += dt;
    const k = Math.min(1, loose.ct / .6), e = k * k;
    loose.x += (loose.tx - loose.x) * e; loose.y += (loose.ty - loose.y) * e; loose.z += (loose.tz - loose.z) * e;
    if (k >= 1){   // caught, and back in the fire: its colour returns
      loose.active = false;
      boostKind = kind;
      heat = Math.max(loose.saved, BOOST_START); lastFeed = now;
      for (let i = 0; i < 60; i++) spark(loose.tx, loose.ty, loose.tz, 1.4, rand() < .6 ? wispCol(kind) : WHITE);
      for (let i = 0; i < 10; i++) ember();
      crackle(8);
      toast('Caught it!');
    }
    return;
  }
  const t = loose.t, ph = loose.ph;
  const wx = 4 + 72 * Math.sin(t * .37 + ph), wy = 64 + 24 * Math.sin(t * .61 + ph * 1.7), wz = 18 + 8 * Math.sin(t * .5 + ph);
  if (t < 1){
    const e = t * t * (3 - 2 * t);
    loose.x = 4 + (wx - 4) * e; loose.y = 38 + (wy - 38) * e; loose.z = -10 + (wz + 10) * e;
  } else if (t < LOOSE_TIME){ loose.x = wx; loose.y = wy; loose.z = wz; }
  else {   // uncaught: off it goes, up and out of the room
    loose.y += dt * 60; loose.x += dt * 25 * (loose.x > 4 ? 1 : -1);
    if (loose.y > 150){ loose.active = false; lockType('bottle'); toast('The fairy flew away…'); return; }
  }
  if (rand() < dt * 25) spark(loose.x, loose.y, loose.z, .08, rand() < .5 ? wispCol(kind) : WHITE);
}

function ignite(it){
  const p = it.obj.position;
  it.state = ST_BURN; it.t = 0; it.dur = S.items[it.type].burn;
  it.rest.set(clamp(p.x, -16, 22), 28 + it.r * .5, -14 + rand() * 4);
  if (!earned(it.type)) heat = Math.min(1, heat + S.items[it.type].fuel * FEED);
  lastFeed = now;
  const {x, y, z} = it.rest;
  for (let i = 0; i < 26; i++) spark(x, y, z, 1);
  for (let i = 0; i < 8; i++) ember();
  if (it.type === 'bottle' && loose.active && !loose.catching){   // the loose fairy is drawn into the bottle
    loose.catching = true; loose.ct = 0; loose.tx = x; loose.ty = y; loose.tz = z + 4;
  }
  if (isFairy(it.type)){
    const fc = it.type === 'fairy_blue' ? c15(12, 22, 31) : it.type === 'fairy_purple' ? c15(24, 12, 31) : c15(31, 17, 29);
    for (let i = 0; i < 50; i++) spark(x, y, z, 1.3, rand() < .6 ? fc : WHITE);
    const k = it.type === 'fairy_blue' ? 1 : it.type === 'fairy_purple' ? 2 : 0;
    if (k) Object.assign(wisp, {active: true, kind: k, t: 0, x0: x, y0: y, z0: z + 6, x, y, z: z + 6});
  }
  if (it.type === 'bomb'){   // a big bang: the bomb is gone at once
    for (let i = 0; i < 90; i++) spark(x, y, z, 2.2, rand() < .5 ? c15(31, 31, 20) : c15(31, 14, 4));
    for (let i = 0; i < 16; i++) ember();
    it.dur = .15; crackle(14); shake = .35;
  }
  crackle(5);
}
function recycle(it){
  it.state = ST_GONE;
  it.wait = it.slot >= 0 || it.hidden ? 1.2 : 6;
  if (earned(it.type)) it.locked = true;   // used up: earn it again
}
const BURNT = new THREE.Color(0x140806);
function step(it, dt){
  const p = it.obj.position, r = it.obj.rotation;
  if (it.state === ST_FLY){
    const pz = p.z;
    it.v.y += G * dt; p.addScaledVector(it.v, dt);
    r.x += it.spin.x * dt; r.y += it.spin.y * dt; r.z += it.spin.z * dt;
    const wallZ = Math.abs(p.x) <= 64 ? 0 : -18;
    if (pz >= wallZ && p.z < wallZ && !(wallZ === 0 && inOpening(p.x, p.y, it.r * .6))){
      p.z = wallZ + .5; it.v.z = Math.abs(it.v.z) * .35; it.v.x *= .6; crackle(1);
    }
    if (p.z < -3 && Math.abs(p.x) < 42){
      if (p.z < -30){ p.z = -30; it.v.z *= -.3; }
      if (p.y < 34 || p.z < -24) return ignite(it);
    }
    if (p.z > -36 && p.z <= 24 && Math.abs(p.x) < 96 && p.y - it.r < HEARTH && it.v.y < 0){
      p.y = HEARTH + it.r; it.v.y *= -.3; it.v.x *= .6; it.v.z *= .6; it.spin.multiplyScalar(.5);
      if (it.v.length() < 12){ it.state = ST_REST; it.v.set(0, 0, 0); }
    }
    if (p.y < -80) recycle(it);
  } else if (it.state === ST_BURN){
    it.t += dt;
    const k = Math.min(1, it.t / it.dur), a = Math.min(1, dt * 8);
    p.lerp(it.rest, a);
    it.scale = k < .6 ? 1 : 1 - (k - .6) / .4 * .95;
    if (rand() < dt * 20) spark(p.x, p.y, p.z, .5);
    if (k >= 1) recycle(it);
  }
}
function tickItems(raw){
  for (const it of items){
    if (it.state !== ST_GONE || it.locked) continue;
    it.wait -= raw;
    if (it.wait > 0) continue;
    if (it.slot >= 0) spawnSlot(it, true);
    else { it.state = ST_REST; it.scale = 1; resetLook(it); }
  }
  const st = Math.min(.25, raw), sub = Math.max(1, Math.ceil(st / .02));
  for (let k = 0; k < sub; k++) for (const it of items) step(it, st / sub);
}
function drawItems(){
  for (const it of items){
    const show = !(it.state === ST_GONE || (it.hidden && it.state === ST_REST));
    it.obj.visible = show;
    if (!show) continue;
    it.obj.scale.setScalar(it.scale);
    let burn = 1;
    if (it.state === ST_BURN){
      const k = Math.min(1, it.t / it.dur), ck = Math.min(1, k * 1.6), fl = .6 + .4 * rand();
      burn = 1 - k;
      for (const m of it.mats){
        m.color.copy(m.userData.base).lerp(BURNT, ck);
        if (m.emissive) m.emissive.copy(m.userData.emis).add(new THREE.Color(1, .35, .05).multiplyScalar((1 - k) * fl));
      }
    }
    if (it.fairy) poseBottleFairy(it.fairy, burn);
  }
  if (mantelOcarina.fairy) poseBottleFairy(mantelOcarina.fairy, 1);
  if (wisp.active) poseRig(wispRig, wisp.x, wisp.y, wisp.z, wisp.kind, 1); else wispRig.g.visible = false;
  if (loose.active) poseRig(looseRig, loose.x, loose.y, loose.z, loose.kind, .55); else looseRig.g.visible = false;
}

function unlock(type){
  let n = 0;
  for (const it of items){
    if (it.type !== type || !it.locked) continue;
    it.locked = false; it.state = ST_REST; it.scale = 1; resetLook(it); n++;
    fresh.add(it.k);
  }
  if (n){
    crackle(3);
    if (type === 'fairy_blue') toast('A blue fairy appeared in the tray!');
    if (type === 'fairy_purple') toast('A purple fairy appeared in the tray!');
  }
}
function lockType(type){
  for (const it of items) if (it.type === type && it.state === ST_REST){ it.locked = true; it.state = ST_GONE; }
}

function toss(k, tx){
  const it = items[k];
  if (!it || it.state !== ST_REST || it.locked) return false;
  const p = it.obj.position;
  if (it.hidden && it.type === 'ocarina'){   // lifts off from where the mantel one sits
    p.copy(OCARINA_HOME); it.obj.rotation.set(0, -14 * Math.PI / 180, .08);
  } else if (it.hidden){                       // comes up from below the bottom of the picture
    p.set(it.home.x, -4, 62); it.obj.rotation.set(0, (rand() - .5) * .6, 0);
  }
  it.scale = 1; resetLook(it);
  throwAt(it, tx);
  dismissHint();
  return true;
}

// ------------------------------------------------------------------ sound: the fire recording, plus generated crackles and whooshes
let ac = null, bed = null, soundOn = localStorage.getItem('ftf-sound') !== 'off';
function startAudio(){
  if (ac){ if (ac.state === 'suspended' && soundOn) ac.resume(); return; }
  if (!soundOn) return;
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    bed = ac.createGain(); bed.gain.value = 0; bed.connect(ac.destination);
    if (S.sound){
      const bin = atob(S.sound.split(',')[1]), bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const play = buf => {   // crossfade its end into its start (half a second) so it loops cleanly
        const X = Math.floor(buf.sampleRate / 2), n = buf.length - X;
        const out = ac.createBuffer(buf.numberOfChannels, n, buf.sampleRate);
        for (let c = 0; c < buf.numberOfChannels; c++){
          const s = buf.getChannelData(c), d = out.getChannelData(c);
          d.set(s.subarray(X));
          for (let i = 0; i < X; i++){ const f = i / X; d[n - X + i] = s[buf.length - X + i] * (1 - f) + s[i] * f; }
        }
        const src = ac.createBufferSource(); src.buffer = out; src.loop = true; src.connect(bed); src.start();
      };
      const p = ac.decodeAudioData(bytes.buffer, play, () => {});
      if (p && p.catch) p.catch(() => {});
    }
  } catch (err) { ac = null; }
}
function noiseBurst(len, freq, vol, type = 'bandpass'){
  if (!ac || !soundOn || ac.state !== 'running') return;
  const n = Math.floor(ac.sampleRate * len), buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (rand() * 2 - 1) * Math.pow(1 - i / n, 3);
  const s = ac.createBufferSource(); s.buffer = buf;
  const f = ac.createBiquadFilter(); f.type = type; f.frequency.value = freq;
  const g = ac.createGain(); g.gain.value = vol;
  s.connect(f).connect(g).connect(ac.destination); s.start();
}
function crackle(n){ for (let i = 0; i < n; i++) setTimeout(() => noiseBurst(.02 + rand() * .03, 1500 + rand() * 2500, .35 + rand() * .3), i * 40 * rand()); }
function whoosh(){ noiseBurst(.35, 600, .35, 'lowpass'); }
function setSound(on, user = true){
  soundOn = on; localStorage.setItem('ftf-sound', on ? 'on' : 'off');
  if (on){ if (user) startAudio(); } else if (ac && ac.state === 'running') ac.suspend();
  $('sound').innerHTML = on
    ? '<svg viewBox="0 0 20 20" fill="currentColor"><path d="M3 7h3l4-4v14l-4-4H3z"/><path d="M13 6.5c1.2 1 1.8 2.2 1.8 3.5s-.6 2.5-1.8 3.5" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round"/><path d="M15.5 4c2 1.6 3 3.6 3 6s-1 4.4-3 6" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round"/></svg>'
    : '<svg viewBox="0 0 20 20" fill="currentColor"><path d="M3 7h3l4-4v14l-4-4H3z"/><path d="M13 7l5 6m0-6l-5 6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
  $('sound').setAttribute('aria-label', on ? 'Sound on' : 'Sound off');
  $('sound').classList.toggle('on', !on);
}
// mobile browsers unlock audio on the release of a tap, not on touch-down
for (const ev of ['pointerup', 'touchend', 'click']) document.addEventListener(ev, () => startAudio(), {passive: true});
document.addEventListener('visibilitychange', () => {
  if (!ac) return;
  if (document.hidden) ac.suspend(); else if (soundOn) ac.resume();
});

// ------------------------------------------------------------------ messages
let toastTimer = 0;
function toast(msg, secs = 2.6){
  const el = $('toast'); el.textContent = msg; el.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), secs * 1000);
}
let hintShown = true;
function dismissHint(){ if (hintShown){ hintShown = false; $('hint').classList.add('gone'); } }

// ------------------------------------------------------------------ the toss tray
const grid = $('grid'), ghost = $('ghost');
const cells = [];   // [row*6+col] -> element
for (let row = 0; row < 3; row++) for (let col = 0; col < 6; col++){
  const c = document.createElement('div'); c.className = 'cell'; grid.appendChild(c); cells.push(c);
}
const fresh = new Set();
for (const it of items){
  const img = new Image(); img.src = S.icons[it.type]; img.alt = it.type.replace(/_/g, ' '); img.draggable = false;
  img.dataset.k = it.k; img.tabIndex = -1;
  cells[it.row * 6 + it.col].appendChild(img); it.img = img;
}
$('tray').style.backgroundImage = `linear-gradient(rgba(10,6,20,.6),rgba(10,6,20,.6)),url(${S.hearthTex})`;

let sel = 2, kbd = false, held = null;
let lastTrayKey = '';
function updateTray(){
  let key = '';
  for (const it of items){
    const st = it.locked ? 'L' : it.state === ST_REST ? 'R' : 'B';
    key += st + (it.k === sel && kbd ? 's' : '') + (held && held.it === it ? 'h' : '');
  }
  if (key === lastTrayKey) return;
  lastTrayKey = key;
  for (const it of items){
    const c = it.img.classList;
    c.toggle('lock', it.locked);
    c.toggle('busy', !it.locked && it.state !== ST_REST);
    c.toggle('sel', kbd && it.k === sel && it.state === ST_REST && !held);
    c.toggle('held', !!held && held.it === it);
    if (fresh.has(it.k)){ c.remove('fresh'); void it.img.offsetWidth; c.add('fresh'); fresh.delete(it.k); }
  }
  for (const cell of cells) cell.classList.toggle('empty', ![...cell.children].some(e => !e.classList.contains('lock')));
}

// world x on the fireplace's front (z = 0) under a point on the screen
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), front = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), hit = new THREE.Vector3();
function worldX(cx, cy){
  const r = renderer.domElement.getBoundingClientRect();
  ndc.set((cx - r.left) / r.width * 2 - 1, -(cy - r.top) / r.height * 2 + 1);
  ray.setFromCamera(ndc, camera);
  return ray.ray.intersectPlane(front, hit) ? hit.x : 4;
}
const inStage = (x, y) => { const r = stage.getBoundingClientRect(); return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom; };
const portrait = () => !matchMedia('(min-aspect-ratio: 5/4)').matches;
const aimRandom = () => 4 + (rand() - .5) * 24;

grid.addEventListener('pointerdown', e => {
  startAudio();
  const img = e.target.closest('img'); if (!img) return;
  const it = items[+img.dataset.k];
  if (it.state !== ST_REST || it.locked) return;
  e.preventDefault();
  kbd = false; sel = it.k;
  held = {it, id: e.pointerId, x0: e.clientX, y0: e.clientY, hist: [{x: e.clientX, y: e.clientY, t: performance.now()}], moved: false};
  grid.setPointerCapture(e.pointerId);
  ghost.src = img.src;
  const size = Math.max(56, Math.min(96, img.getBoundingClientRect().width * 1.15));
  ghost.style.width = ghost.style.height = size + 'px'; ghost.style.margin = `${-size / 2}px 0 0 ${-size / 2}px`;
  moveGhost(e.clientX, e.clientY);
});
function moveGhost(x, y){ ghost.style.transform = `translate(${x}px,${y}px)`; }
grid.addEventListener('pointermove', e => {
  if (!held || e.pointerId !== held.id) return;
  const h = held;
  h.hist.push({x: e.clientX, y: e.clientY, t: performance.now()}); if (h.hist.length > 8) h.hist.shift();
  if (!h.moved && Math.hypot(e.clientX - h.x0, e.clientY - h.y0) > 8){ h.moved = true; ghost.style.display = 'block'; }
  if (h.moved) moveGhost(e.clientX, e.clientY);
  // portrait: dragged well up into the room, straight in, toward where the finger is
  if (h.moved && portrait() && inStage(e.clientX, e.clientY) && e.clientY < stage.getBoundingClientRect().bottom - 36){
    endDrag(); toss(h.it.k, worldX(e.clientX, e.clientY) + velocityX(h) * .25);
  }
});
function velocityX(h){   // finger speed sideways, in world units a second (as the DS: tray px / 2.7)
  const a = h.hist.find(s => performance.now() - s.t < 120) || h.hist[0], b = h.hist[h.hist.length - 1];
  const dt = Math.max(.016, (b.t - a.t) / 1000), k = 256 / grid.getBoundingClientRect().width / 2.7;
  return (b.x - a.x) / dt * k;
}
function velocityY(h){
  const a = h.hist.find(s => performance.now() - s.t < 120) || h.hist[0], b = h.hist[h.hist.length - 1];
  return (b.y - a.y) / Math.max(.016, (b.t - a.t) / 1000);
}
function endDrag(){ ghost.style.display = 'none'; held = null; lastTrayKey = ''; }
function release(e){
  if (!held || e.pointerId !== held.id) return;
  const h = held; endDrag();
  if (e.type === 'pointercancel') return;
  if (!h.moved) return void toss(h.it.k, aimRandom());
  if (inStage(e.clientX, e.clientY)) return void toss(h.it.k, worldX(e.clientX, e.clientY));
  const vy = velocityY(h), vx = velocityX(h);
  // flicked up (or toward the hearth in landscape): an arc toward where it was aimed
  if (vy < -450) toss(h.it.k, h.it.obj.position.x + (portrait() ? vx * .35 : 0) + (h.it.hidden ? 4 - h.it.home.x : 0) * .5);
  else if (!portrait() && e.clientX < h.x0 - 60) toss(h.it.k, aimRandom());
  // otherwise it just goes back in the tray
}
grid.addEventListener('pointerup', release);
grid.addEventListener('pointercancel', release);
grid.addEventListener('contextmenu', e => e.preventDefault());

// tap the hearth: toss the selected thing (or the next one there is)
stage.addEventListener('pointerdown', e => {
  startAudio();
  const order = [sel, ...items.map((_, i) => (sel + 1 + i) % items.length)];
  const k = order.find(i => items[i].state === ST_REST && !items[i].locked);
  if (k !== undefined && kbd) toss(k, worldX(e.clientX, e.clientY));
});

// keyboard: arrows pick, Enter/Space toss, P hold, M sound, X pixel look
addEventListener('keydown', e => {
  startAudio();
  const k = e.key;
  if (k === 'm' || k === 'M') return setSound(!soundOn);
  if (k === 'p' || k === 'P' || k === 'Escape') return setPaused(!paused);
  if (k === 'x' || k === 'X') return setPixel(!pixel);
  const dir = {ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1]}[k];
  if (dir){
    e.preventDefault(); kbd = true;
    const cols = getComputedStyle(grid).gridTemplateColumns.split(' ').length;
    const pos = it => { const i = it.row * 6 + it.col; return [i % cols, Math.floor(i / cols)]; };
    const [sx, sy] = pos(items[sel]);
    let best = -1, bestD = 1e9;
    for (const it of items){
      if (it.k === sel || it.locked) continue;
      const [x, y] = pos(it), ox = x - sx, oy = y - sy;
      const along = ox * dir[0] + oy * dir[1], across = dir[0] ? Math.abs(oy) : Math.abs(ox);
      if (along <= 0 || across > along) continue;
      const d = along + across * 3;
      if (d < bestD){ bestD = d; best = it.k; }
    }
    if (best >= 0) sel = best;
    lastTrayKey = '';
  } else if (k === 'Enter' || k === ' '){
    e.preventDefault(); kbd = true;
    toss(sel, aimRandom());
  }
});

// ------------------------------------------------------------------ hold (pause), sound, pixel look
function setPaused(p, user = true){
  paused = p;
  const b = $('pause');
  b.innerHTML = p
    ? '<svg viewBox="0 0 20 20" fill="currentColor"><path d="M6 4l10 6-10 6z"/></svg>'
    : '<svg viewBox="0 0 20 20" fill="currentColor"><rect x="5" y="4" width="3.4" height="12" rx="1"/><rect x="11.6" y="4" width="3.4" height="12" rx="1"/></svg>';
  b.classList.toggle('on', p);
  b.setAttribute('aria-label', p ? 'Let the fire burn down again' : 'Hold the fire');
  if (p && user) toast('The fire holds its strength');
}
let pixel = localStorage.getItem('ftf-pixel') !== 'off';
function setPixel(on){
  pixel = on; localStorage.setItem('ftf-pixel', on ? 'on' : 'off');
  $('pixel').classList.toggle('on', on); stage.classList.toggle('smooth', !on);
  resize();
}
$('pause').addEventListener('click', () => { startAudio(); setPaused(!paused); });
$('sound').addEventListener('click', () => setSound(!soundOn));
$('pixel').addEventListener('click', () => setPixel(!pixel));

// ------------------------------------------------------------------ layout: the DS's framing, fitted to any shape of screen
let shake = 0;
function resize(){
  const r = stage.getBoundingClientRect(), w = Math.max(1, r.width), h = Math.max(1, r.height), a = w / h;
  const div = pixel ? Math.max(1, Math.round(h / 300)) : 1 / Math.min(2, devicePixelRatio || 1);
  renderer.setSize(Math.max(1, Math.round(w / div)), Math.max(1, Math.round(h / div)), false);
  camera.aspect = a;
  const t = Math.tan(20 * Math.PI / 180);
  camera.userData.d = Math.max(74 / t, (a < 1 ? 66 : 60) / (t * a)) * 1.06 + 10;   // tall screens: a little more of the hearth
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
if (window.ResizeObserver) new ResizeObserver(resize).observe(stage);

// ------------------------------------------------------------------ main loop
let prev = performance.now() / 1000, puffClock = 0;
const heatFill = $('heatFill'), heatEl = $('heat');
let lastBar = '';
function frame(){
  const t = performance.now() / 1000, raw = Math.min(1, Math.max(1 / 240, t - prev)), dt = Math.min(.05, raw); prev = t;
  now += raw;

  // the fire holds for a while after each feed, then dies down
  if (paused) lastFeed = now;
  else if (now - lastFeed > HOLD) heat = Math.max(0, heat - DECAY * raw);
  if (boostKind){   // a fairy's colour: the fire burns full while its bar drains (feeding fills it)
    lastFeed = now;
    if (!paused) heat -= (BOOST_START - BOOST_END) / (boostKind === 2 ? BOOST_PURPLE : BOOST_BLUE) * raw;
    if (heat <= BOOST_END){ heat = BOOST_END; boostKind = 0; }
  }
  // a maxed red bar earns the blue fairy; a maxed blue bar, the purple one
  if (heat >= UNLOCK && boostKind < 2) unlock(boostKind ? 'fairy_purple' : 'fairy_blue');
  barShown += (heat - barShown) * Math.min(1, raw * 3);
  shown += ((boostKind ? 1 : heat) - shown) * Math.min(1, raw * 3);
  tintT += (boostKind - tintT) * Math.min(1, raw * 1.5);
  blueT = tintT * .5;
  const fl = 1 + Math.sin(now * 13) * .05 + Math.sin(now * 29) * .04 + (rand() - .5) * .05;
  if (rand() < (.6 + 5 * shown) * dt) ember();
  puffClock -= raw;
  if (puffClock <= 0 && shown > .05){ puff(); puffClock = 1.7 - shown; }
  updateParticles(dt);
  tickItems(raw);
  tickWisp(dt);
  tickLoose(dt);
  if (bed && ac) bed.gain.value = soundOn ? (14 + shown * 100) / 127 * .7 : 0;

  // light: the fire lights the room, blue fire lights it blue
  const fireInt = (.15 + 2.6 * shown) * fl * (1 + .7 * blueT);
  const fc = new THREE.Color().setHSL(.07 + shown * .03, 1, .55);
  fireLight.color.setRGB(tint3(fc.r, .18, .7), tint3(fc.g, .36, .18), tint3(fc.b, 1, 1));
  fireLight.intensity = fireInt;
  const ambInt = .22 + .3 * shown + .18 * blueT;
  ambient.color.setRGB(tint3(.44, .3, .5), tint3(.44, .42, .3), tint3(.72, .85, .85)); ambient.intensity = ambInt;
  const mantelInt = (.35 + .9 * shown * fl) * (1 + .5 * blueT);
  mantelLight.color.setRGB(tint3(1, .3, .75), tint3(.69, .45, .3), tint3(.44, 1, 1)); mantelLight.intensity = mantelInt;
  const glow = Math.max(.12 + .05 * Math.sin(now * 2), shown * .55 * fl);
  for (const m of glowMats) m.emissive.setRGB(tint3(1.2, .3, .9) * glow, tint3(.36, .36, .3) * glow, tint3(.06, 1.3, 1.1) * glow);
  const decor = (.1 + .9 * Math.min(1, shown * 1.6)) * (.92 + .08 * fl);
  for (const m of decorMats) m.color.copy(m.userData.base).multiplyScalar(decor);

  // the flame
  fireMat.uniforms.uTime.value = now;
  fireMat.uniforms.uHeat.value = shown * (.96 + .04 * fl);
  for (let i = 0; i < 4; i++){
    const a = FIRE_KEYS[0][i], b = FIRE_KEYS[1][i], c = FIRE_KEYS[2][i];
    fireMat.uniforms.uC.value[i].set(tint3(a[0], b[0], c[0]), tint3(a[1], b[1], c[1]), tint3(a[2], b[2], c[2]));
  }

  drawItems();
  updateTray();

  // the heat bar takes the fire's colour: ember red -> amber -> cream (blue or purple during a fairy's boost)
  const pct = Math.round(barShown * 1000) / 10;
  const r0 = tint3(1, .15, .6), g0 = tint3(.35, .45, .2), b0 = tint3(.08, 1, 1);
  const r1 = tint3(1, .6, 1), g1 = tint3(.9, .9, .7), b1 = tint3(.63, 1, 1);
  const css = c => Math.round(clamp(c, 0, 1) * 255);
  const bar = `${pct}|${css(r0)},${css(g0)},${css(b0)}|${css(r1)},${css(g1)},${css(b1)}`;
  if (bar !== lastBar){
    lastBar = bar;
    heatFill.style.width = pct + '%';
    heatFill.style.background = `linear-gradient(90deg,rgb(${css(r0)},${css(g0)},${css(b0)}),rgb(${css(r1)},${css(g1)},${css(b1)}) ${Math.max(1, 100 / Math.max(.01, barShown))}%)`;
    heatEl.setAttribute('aria-valuenow', Math.round(pct));
  }

  // camera: fixed, as on the DS (a little shake when a bomb goes off)
  const d = camera.userData.d || 230;
  shake = Math.max(0, shake - raw);
  const sx = shake ? (rand() - .5) * shake * 6 : 0, sy = shake ? (rand() - .5) * shake * 6 : 0;
  camera.position.set(sx, 80 + sy, d);
  camera.lookAt(sx * .5, 73 + sy * .5, -10);
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}

// a peek for testing from the console: FTF.heat, FTF.items[k].state (0 rest, 1 flying, 2 burning, 3 gone)
window.FTF = {items, toss, get heat(){ return heat; }, get boost(){ return boostKind; }, get loose(){ return loose.active; }, get wisp(){ return wisp.active; }};
setSound(soundOn, false);
setPaused(false, false);
setPixel(pixel);
resize();
lastFeed = now;
requestAnimationFrame(() => { $('load').remove(); requestAnimationFrame(frame); });
})();
