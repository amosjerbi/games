// =====================================================================================
//  HUD (crisp pixel font on its own canvas), game flow, lift rides, camera direction, main loop
// =====================================================================================
const css = (c, k = 1) => 'rgb(' + Math.round(clamp(c[0] * k, 0, 1) * 255) + ',' + Math.round(clamp(c[1] * k, 0, 1) * 255) + ',' + Math.round(clamp(c[2] * k, 0, 1) * 255) + ')';
const HUD = {
  cv: document.getElementById('hud'), g: null, w: 0, h: 0, toasts: [], card: null, bcard: null, map: document.createElement('canvas'), mapG: null, mapMs: 1, sndHint: true, sndT: 0, boot: 0, accent: '#ffb347', t: 0, fell: 0,
  resize() { this.cv.width = this.w = VIEW.hudW; this.cv.height = this.h = VIEW.hudH; this.g = this.cv.getContext('2d'); this.g.imageSmoothingEnabled = false; },
  toast(text, dur = 2.2) { if (this.toasts.length && this.toasts[this.toasts.length - 1].text === text) return; this.toasts.push({ text, t: 0, dur }); if (this.toasts.length > 4) this.toasts.shift(); },
  title(big, name, sub, extra) { this.card = { big, name, sub, extra, t: 0, hold: true }; },
  bossIntro(name, sub) { this.bcard = { name, sub, t: 0, dur: 3.4 }; },
  soundOn() { this.sndHint = false; this.sndT = 3; },
  pip(g, x, y, col, hollow) { g.fillStyle = col; if (hollow) { g.fillRect(x + 2, y, 2, 1); g.fillRect(x + 1, y + 1, 1, 1); g.fillRect(x + 4, y + 1, 1, 1); g.fillRect(x, y + 2, 1, 2); g.fillRect(x + 5, y + 2, 1, 2); g.fillRect(x + 1, y + 4, 1, 1); g.fillRect(x + 4, y + 4, 1, 1); g.fillRect(x + 2, y + 5, 2, 1); } else { g.fillRect(x + 2, y, 2, 6); g.fillRect(x + 1, y + 1, 4, 4); g.fillRect(x, y + 2, 6, 2); } },
  mapPt(wx, wz) { const d = deck, ms = this.mapMs, x = wx / TILE, z = wz / TILE; return [(x - z + d.H) * ms, (x + z) * ms / 2]; }
};
// ------------------------------------------------------------------ camera direction
const Cine = { mode: null, t: 0, dur: 1, ax: 0, az: 0, ah: 18, start(mode, x, z, h, dur) { this.mode = mode; this.t = 0; this.dur = dur; this.ax = x; this.az = z; this.ah = h; }, stop() { this.mode = null; } };
function updateCamera(raw) {
  const h = hero; let tx = h.x + h.vx * .32, tz = h.z + h.vz * .32, th = VIEW.h, k = 5, focusHeight = .58;
  if (Epi.on) { const e = easeInOut(sat(Epi.t / 10)); tx = Epi.x - .2 + Math.sin(game.real * .08) * .35; tz = Epi.z - .9 + Math.cos(game.real * .06) * .25; th = lerp(10.6, 7.9, e); focusHeight = 1.78; k = 1.6; }
  else if (game.state === 'ride') { tx = h.x; tz = h.z; if (Flow.phase) { const sc = stairCam(); tx = sc[0]; tz = sc[1]; focusHeight = sc[2]; th = sc[3]; k = 3; } }
  else if (deck && deck.boss && deck.boss.alive && deck.boss.state !== 'dormant') { const b = deck.boss;
    tx = lerp(tx, b.x, .42); tz = lerp(tz, b.z, .42);
    const depth = (h.x-b.x)*CAM.up.x + (h.z-b.z)*CAM.up.z;
    const across = Math.abs((h.x-b.x)*CAM.right.x + (h.z-b.z)*CAM.right.z);
    th = Math.max(13.6, 10 - depth*1.12, (across*1.22+6)/VIEW.aspect/VIEW.fit);
    focusHeight = clamp(2.35 - depth*.24, 1.3, 4.2); }
  else if (Brain.tgt && game.real >= game.manualUntil) th = 8.6;
  if (Epi.portal) { const p = Epi.portal, e = easeInOut(sat(p.t / 1.2)), d = Math.hypot(p.x - h.x, p.z - h.z);
    // frame her and the opening window together
    tx = lerp(tx, (h.x + p.x) / 2, e); tz = lerp(tz, (h.z + p.z) / 2, e); th = lerp(th, clamp(d * .75 + 5, 8, 14), e); focusHeight = lerp(focusHeight, 1, e); k = 3; }
  if (Cine.mode) {
    Cine.t += raw; const p = sat(Cine.t / Cine.dur);
    if (Cine.mode === 'arrive') { const e = easeInOut(p); tx = lerp(Cine.ax, tx, e); tz = lerp(Cine.az, tz, e); th = lerp(Cine.ah, th, e); k = 40; CAM.h = th * VIEW.fit; }
    else { const wv = Math.pow(Math.sin(p * PI), .6); tx = lerp(tx, Cine.ax, wv * .8); tz = lerp(tz, Cine.az, wv * .8); th = lerp(th, Cine.ah, wv); k = 7; }
    if (p >= 1) Cine.mode = null;
  }
  CAM.x = damp(CAM.x, tx, k, raw); CAM.z = damp(CAM.z, tz, k, raw); CAM.h = damp(CAM.h, th * VIEW.fit, 4.5, raw); CAM.y = damp(CAM.y, focusHeight, 6, raw);
  game.trauma = Math.max(0, game.trauma - raw * 1.7); const sh = game.trauma * game.trauma, t = game.real;
  CAM.shx = (vnoise(t * 27, 1.3) - .5) * .9 * sh; CAM.shy = (vnoise(t * 27, 7.7) - .5) * .9 * sh;
  applyCamera();
  worldToScreen(h.x, h.y + 1, h.z, _v1); Post.focusZ = damp(Post.focusZ, _v1.z, 14, raw); Post.focusY = damp(Post.focusY, clamp(_v1.y, .22, .78), 9, raw);
}
// The stairwell sits outside the level so the next map can load during the walk.
const Stairs = { x: -400, z: -400, count: 20, tread: .48, rise: .18, group: null, progress: 0 };
function buildStairs() {
  const g = Stairs.group = new Group();
  g.position.set(Stairs.x, 0, Stairs.z); g.visible = false; scene.add(g);
  const {count, tread, rise} = Stairs;
  g.add(partObj(buildPart(k => {
    for (let i = -8; i <= count + 9; i++) {
      const x = i * tread, y = (count - clamp(i, 0, count)) * rise;
      k.tint(i%3 ? .85 : 1).box('stone', x,y-.38,0,tread,.74,3.6)
       .box('stone',x,y-.065,0,tread-.012,.13,3.64).tint(1);
      if (i >= 0 && i < count) k.box('bronze',x+.185,y+.004,0,.036,.012,3.36);
      for (const side of [-1,1]) {
        k.box('stone',x,y-.28,side*1.86,tread-.012,1.17,.32)
         .box('bronze',x,y+.326,side*1.86,tread-.012,.045,.37);
      }
      if (i % 2 === 0) {
        for (let r=0; r<9; r++)
          k.tint(.52 + .065*((i+10+r)%4)).box('stone', x+(r%2)*tread,y-1.1+r*.57,-2.24,tread*2-.025,.55,.56);
        k.tint(1);
      }
      if (i % 4 === 0) {
        k.box('stone',x,y+1.68,-1.84,.41,3.5,.42)
         .box('bronze',x,y+1.78,-1.58,.26,.34,.34)
         .cyl('iron',x,y+1.83,-1.34,.19,.17,8)
         .sph('gHot',x,y+2.12,-1.34,.115,.23,.115)
         .cone('gHot',x,y+2.4,-1.34,.09,.26,6)
         .box('stone',x,y+.09,1.87,.44,1.12,.44)
         .box('bronze',x,y+.66,1.87,.51,.09,.51)
         .geo(G.oct,'gAccent',x,y+.81,1.87,.09,.16,.09);
      }
    }
  })));
}
// Hold the camera on the flight, drifting only slightly with her, so the descent reads on screen.
function stairCam() {
  const s = Stairs, mid = s.count * s.tread / 2, x = lerp(s.x + mid, hero.x, .45);
  return [x, s.z, lerp(s.count * s.rise / 2, hero.y, .45) + 1, 10];
}
function walkStairs(time) {
  const s = Stairs, p = clamp((time - .2) / .18, 0, s.count + 1);
  if (Math.floor(p) > Math.floor(s.progress)) SFX.play('step_marble',hero.x,hero.z,.78,.78);
  s.progress = p;
  const distance = clamp(p - .5, 0, s.count);
  hero.x = s.x + distance * s.tread;
  hero.y = (s.count - distance) * s.rise;
}
// Height of the exit stairwell under a point: 0 on the landing, stepping down along the exit direction.
const EXIT_PIT = { top: -1.4, tread: .425, rise: .2, steps: 8 };
function exitPitAt(d, x, z) {
  if (!d || !d.exitDir) return null;
  const dx = x - d.exitX, dz = z - d.exitZ, u = dx * d.exitDir[0] + dz * d.exitDir[1], v = dx * d.exitDir[1] - dz * d.exitDir[0];
  if (Math.abs(u) > 2 || Math.abs(v) > 2) return null;
  return u;
}
function exitPitY(d, x, z) {
  const u = exitPitAt(d, x, z); if (u === null) return 0;
  return -EXIT_PIT.rise * clamp(Math.floor((u - EXIT_PIT.top) / EXIT_PIT.tread) + 1, 0, EXIT_PIT.steps);
}
// The stairwell's side walls and far end are solid from both sides; only its top edge is open.
function exitPitCollide(e) {
  const d = deck; if (!d || !d.exitDir) return false;
  const ax = d.exitDir[0], az = d.exitDir[1], r = e.r, dx = e.x - d.exitX, dz = e.z - d.exitZ;
  let u = dx * ax + dz * az, v = dx * az - dz * ax, hit = false;
  const fresh = e.pitU === undefined, pu = fresh ? u : e.pitU, pv = fresh ? v : e.pitV;
  for (const s of [-1, 1]) {
    if (u < -2 || u > 2 + r) continue;
    const was = pv * s < 2, now = v * s < 2;
    if (Math.abs(v * s - 2) < r || was !== now) { v = s * (was ? 2 - r : 2 + r); hit = true; }
  }
  if (Math.abs(v) < 2 + r) {
    const was = pu < 2, now = u < 2;
    if (Math.abs(u - 2) < r || was !== now) { u = was ? 2 - r : 2 + r; hit = true; }
  }
  if (hit) { e.x = d.exitX + u * ax + v * az; e.z = d.exitZ + u * az - v * ax; }
  e.pitU = u; e.pitV = v;
  return hit;
}
const _exitWalk = { mx: 0, mz: 0, attack: false, dash: false, deflect: false, cast: false, face: null, aim: null, castAim: null };
// ------------------------------------------------------------------ epilogue
// After the final guardian falls a portal opens where it stood; she walks through into a sunlit meadow and rests by a fire.
const Epi = { x: 400, z: -400, group: null, portal: null, on: false, t: 0, px: 0, pz: 0 };
const PORTAL_U = { uTime, uOpen: { value: 0 } };
const _portalI = { mx: 0, mz: 0, attack: false, attackHeld: false, dash: false, deflect: false, cast: false, face: null, aim: null, castAim: null };
function openPortal() {
  // opens inside the arena's round window (or where the guardian fell, if the arena has none)
  const w = deck && deck.portalWin, nx = w ? Math.sin(w.rot) : 0, nz = w ? Math.cos(w.rot) : 0;
  const x = w ? w.x + nx * .08 : Epi.px, z = w ? w.z + nz * .08 : Epi.pz, sc = w ? .75 : 1;
  const g = new Group(); g.position.set(x, w ? 1.35 : 1.6, z); g.rotation.y = w ? w.rot : PI / 4; g.scale.setScalar(.01);
  const disc = new Mesh(G.plane, new ShaderMaterial(Object.assign({ uniforms: PORTAL_U, side: DoubleSide,
    vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.); }',
    fragmentShader: `uniform float uTime, uOpen; varying vec2 vU;
      void main(){ vec2 p = (vU - .5)*2.; float r = length(p); if (r > 1.) discard; float a = atan(p.y, p.x);
        float sw = sin(a*5. + r*10. - uTime*4.)*.5 + .5, sw2 = sin(a*3. - r*7. + uTime*2.6)*.5 + .5;
        vec3 sky = mix(vec3(.85, .95, 1.), vec3(.25, .55, 1.), r);
        vec3 col = sky*(.45 + .5*(1. - r)) + vec3(.55, .85, 1.)*sw*.45*r + vec3(.85, .6, 1.)*sw2*.22*r;
        float rim = smoothstep(.78, .97, r)*smoothstep(1., .95, r);
        gl_FragColor = vec4((col + vec3(1.)*rim*1.4)*uOpen, 1.); }`
  }, ADD_BLEND)));
  disc.scale.setScalar(2.9); disc.frustumCulled = false; g.add(disc);
  g.add(partObj(buildPart(k => {
    k.ring('brass', 0, 0, 0, 1.5, true, 0, 0, 0, .08).ring('gCyan', 0, 0, .03, 1.56, false, 0, 0, 0, .03);
    for (let i = 0; i < 8; i++) { const a = i * TAU / 8; k.geo(G.oct, 'gCyan', Math.cos(a) * 1.62, Math.sin(a) * 1.62, 0, .07, .15, .07, 0, 0, a - HPI); }
  })));
  scene.add(g);
  Epi.portal = { g, x, z, sc, tx: x + nx * .55, tz: z + nz * .55, t: 0, light: Lights.add(x, 1.6, z, .5, .8, 1.2, 0, 11, .08), entered: -1 };
  SFX.play('unseal', x, z, 1, .6); FX.shake(.3); hero.yaw = Math.atan2(x - hero.x, z - hero.z);
}
function portalInput() {
  const p = Epi.portal, h = hero, I = _portalI, dx = p.tx - h.x, dz = p.tz - h.z, d = Math.hypot(dx, dz);
  I.mx = I.mz = 0; I.face = Math.atan2(dx, dz);
  if (p.t > 2.1 && d > .05) { const k = p.entered < 0 ? 1 : .6; I.mx = dx / d * k; I.mz = dz / d * k; }
  return I;
}
function updatePortal(raw) {
  const p = Epi.portal, h = hero; p.t += raw; const open = sat(p.t / 1.2), e = 1 - (1 - open) * (1 - open);
  PORTAL_U.uOpen.value = open; p.g.scale.setScalar((.05 + .95 * e) * p.sc); p.light.i = 34 * open;
  if (R() < raw * 40) { const a = R(TAU), rr = R(1.6, 2.6); FX.add.spawn(p.x + Math.cos(a) * rr, R(.4, 2.8), p.z + Math.sin(a) * rr, -Math.cos(a) * rr * 1.6, 0, -Math.sin(a) * rr * 1.6, .5, R(.04, .08), 2.5, 4.5, 8, 0, 0); }
  if (p.entered < 0 && (dist2(h.x, h.z, p.tx, p.tz) < .45 * .45 || p.t > 12)) { p.entered = p.t; SFX.play('unseal', p.x, p.z, 1.2, 1.4); FX.burst(p.x, 1.4, p.z, 40, 2.5, 4.5, 8, 5, .9, .16); }
  if (p.entered >= 0 && p.t - p.entered > 1.1) startEpilogue();
}
function buildEpilogue() {
  const g = Epi.group = new Group(); g.position.set(Epi.x, 0, Epi.z); scene.add(g); const r = new RNG(7);
  g.add(partObj(buildPart(k => {
    // a sunlit meadow on an island in the sky
    // the island is centred toward the camera so its far rim sits just past the tent and the sky shows beyond it
    const IC = 2.4, IR = 8.6;
    // Project both texture axes onto the grass at the same scale.
    k.at(IC, 0, IC, 0).tint(.85,1,.85).geo(G.cyl16,'floor',0,-.5,0,IR,.5,IR,0,0,0,1).tint(.45, .36, .28).cone('stone', 0, -.5, 0, IR - .2, 6, 16, PI).tint(1);
    for (let i = 0; i < 30; i++) {
      const a = i / 30 * TAU + r.range(-.06, .06), far = -(Math.cos(a) + Math.sin(a)) / Math.SQRT2, R0 = IR - r.range(.6, 1.4);
      // tall pines frame the sides; the far rim gets low brush so it never hides the sky
      pineBank(k, { x: IC + Math.cos(a) * R0, z: IC + Math.sin(a) * R0, rot: r.range(0, TAU) }, r, far > .55 || far < -.5);
    }
    // Keep the campsite clear and gather flowers in irregular drifts.
    const open = (x,z) => Math.hypot(x-IC,z-IC)<IR-.35 &&
      Math.hypot(x,z)>1.22 && Math.hypot(x+2.4,z+.72)>1.65 &&
      Math.hypot(x-1.88,z+.55)>1.55 && Math.hypot(x+1.6,z-1.1)>.72;
    for (let i=0; i<2200; i++) {
      const x=r.range(-6,7), z=r.range(-6,7);
      if (!open(x,z)) continue;
      const lush = vnoise(x*.76,z*.76,15);
      const size = (.08 + lush*.23)*r.range(.55,1.15);
      k.at(x,0,z,r.range(0,TAU)).tint(.18+lush*.3,.56+lush*.6,.09+lush*.08);
      for (let j=-1;j<=1;j++)
        k.geo(G.cone4,'cloth',j*.033,0,0,.028,size*r.range(.65,1.25),.016,.22,j,-j*.58);
      k.tint(1);
    }
    const flowers = [[2.6,2.3,1.7],[2.6,1.12,.065],[.88,.53,2.5],[2.4,.32,.43]];
    for (let i=0;i<78;i++) {
      const cx=r.range(-5.5,5.5), cz=r.range(-5.5,5.5);
      if (!open(cx,cz)) continue;
      if (i%3===0) fern(k,cx,cz,r);
      for (let j=0;j<5;j++) {
        const x=cx+r.range(-.4,.4), z=cz+r.range(-.4,.4), h=r.range(.14,.33);
        if (!open(x,z)) continue;
        k.at(x,0,z,r.range(0,TAU)).tint(.13,.5,.07).box('cloth',0,h/2,0,.018,h,.018)
         .tint(...flowers[i%4]);
        for (let petal=0;petal<4;petal++)
          k.geo(G.oct,'cloth',.039*Math.cos(petal*HPI),h,.039*Math.sin(petal*HPI),.04,.024,.04);
        k.tint(2.5,1,.03).geo(G.oct,'cloth',0,h+.018,0,.029,.026,.029).tint(1);
      }
    }
    // A patch of warm bare earth beneath the fire.
    for (let j=0;j<16;j++) {
      const a=j*TAU/16;
      k.at(0,0,0).tint(.68,.4,.2).geo(G.disc,'stone',.5*Math.cos(a),.008+j*.0003,.5*Math.sin(a),r.range(.38,.57),1,.43,0,a);
    }
    k.tint(1);
    // tent, pitched facing the fire
    k.at(-3.3, 0, -1.28, .93);
    k.tint(.17,.11,.075).box('cloth',0,.024,1.1,2.32,.04,2.24);
    for (const side of [-1,1]) {
      k.tint(.24,.11,.055).beam('wood',side*1.25,0,2.24,0,1.64,2.24,.052,6)
       .tint(1.35,.8,.35).beam('cloth',side*1.84,0,1.55,side*.51,1,1.54,.016,5)
       .tint(.5,.3,.13).cyl('wood',side*1.84,0,1.55,.044,.29,6);
    }
    for (const side of [-1, 1]) k.tint(.78, .35, .115).box('cloth', side * .59, .78, 1.16, .04, 1.96, 2.1, 0, 0, side * .66).tint(.23, .13, .07).beam('cloth', side * 1.21, 0, 2.23, 0, 1.57, 2.23, .045, 6);
    k.beam('cloth', 0, 0, 2.24, 0, 1.88, 2.24, .037, 6).tint(1).beam('wood', 0, 1.57, -.1, 0, 1.57, 2.47, .065, 6);
    // campfire: stone ring, crossed logs and flames
    k.at(0, 0, 0, 0);
    for (let i = 0; i < 11; i++) { const a = i * TAU / 11; k.geo(G.ico, 'stone', .49 * Math.sin(a), .07, .49 * Math.cos(a), .18, r.range(.1, .2), .16, .3, a); }
    for (let i = -1; i <= 1; i++) { k.tint(.24, .13, .08).beam('cloth', i * .29, .1, -.33, -i * .29, .19, .33, .09, 6).tint(1); k.flame(i * .18, .15, 0, .72, i ? .82 : 1.32, 10, 1.7, .18); }
    // the rock she sits on
    k.at(1.3, 0, -.6, .7).tint(.72, .7, .66).geo(G.dod, 'stone', 0, .2, 0, .44, .32, .4).geo(G.ico, 'stone', .3, .06, .25, .18, .12, .16).tint(1);
    // a little woodpile
    for (let i = 0; i < 5; i++) k.at(-1.5, 0, 1.2, .5).cyl('wood', -(i % 3) * .19, .1 + Math.floor(i / 3) * .18, 0, .09, .9, 6, HPI);
    // her shield laid on the grass and the sword beside it
    k.at(2.35, 0, -1.25, .4);
    k.tint(.34, .24, .17).cyl('wood', 0, .01, 0, .42, .05, 16).tint(1);
    for (let i = 0; i < 4; i++) k.geo(shieldPanel(i * HPI - PI / 4), i % 2 ? 'ivoryPaint' : 'indigoPaint', 0, .02, 0, 1, 1, 1, 0, 0, -HPI);
    k.ring('steel', 0, .065, 0, .4, true, HPI, 0, 0, .03).ring('brass', 0, .11, 0, .092, true, HPI, 0, 0, .015).sph('bronze', 0, .115, 0, .064, .05, .064);
    k.at(2.03, 0, .42, -.06).box('steel', .55, .035, 0, 1.05, .022, .075).box('gCyan', .55, .048, 0, .98, .006, .022)
      .box('brass', 0, .045, 0, .05, .05, .32).tint(.12, .08, .06).box('cloth', -.16, .045, 0, .27, .05, .05).tint(1).sph('brass', -.31, .045, 0, .045);
  })));
}
function startEpilogue() {
  const p = Epi.portal; if (p) { scene.remove(p.g); Epi.portal = null; }
  if (deck) deck.group.visible = false; FX.clearDeck(); Lights.clear(); Post.hazes = [];
  const th = Object.assign({}, northernRealm(1), {
    sky: [.62, .78, 1], gnd: [.32, .45, .2], hemiI: 1.15, moonI: 1.55, exposure: 1.2, mist: .05, mistCol: [.75, .88, 1], dens: .006,
    floorTint: [.54, 1.22, .6], wallTint: [.6, .7, .6], accent: [1, .75, .4],
    ambient: { rate: 6, y0: .3, yr: 2.5, vx: .25, vy: .08, vz: .05, j: .2, s0: .02, s1: .04, r: 1.8, g: 1.7, b: .9, grav: 0 } });
  applyTheme(th); SKYP.uDay.value = 1;
  FINU.uVig.value = .42; FINU.uBloom.value = .11;
  moon.color.setRGB(1,.91,.68); FX.wreck.visible = false;
  if (!Epi.group) buildEpilogue();
  Epi.group.visible = true; Epi.on = true; Epi.t = 0;
  Lights.add(Epi.x, .9, Epi.z, 1, .36, .075, 13, 5, .28);
  hero.root.scale.setScalar(1); hero.place(Epi.x + 1.3, Epi.z - .6, Math.atan2(-1.3, .6)); hero.y = 0; hero.state = 'rest'; hero.st = 0; hero.iT = 0; hero.vx = hero.vz = 0;
  game.state = 'epilogue'; game.fade = game.fadeTo = 1; game.flash = 0; HUD.toasts.length = 0; HUD.bcard = null; Cine.stop();
  CAM.x = Epi.x + .6; CAM.z = Epi.z - .3; CAM.y = 1.78; CAM.h = 10 * VIEW.fit;
  Music.boss = false; Music.target = 0;
}
function updateEpilogue(dt, raw) {
  Epi.t += raw; hero.st += dt; hero.update(dt, _portalI);
  if (R() < dt * 9) FX.embers(Epi.x, .45, Epi.z, 1);
  if (R() < dt * 2.5) FX.smoke(Epi.x, 1.2, Epi.z, 1, .45, 1.1, 1, 2.4, .15);
  if (game.state === 'epilogue' && Epi.t > 8) { game.state = 'victory'; game.winT = 0; }
}
// ------------------------------------------------------------------ flow
// The run ends at this depth: its guardian is the final boss, and beating it shows the victory screen.
const FINAL_DEPTH = 12;
function finalRealm() {
  return Object.assign({}, THEMES.find(t => t.id === 'breach'), { boss: 'final', final: true, name: 'THE HEART OF THE VOID', sub: 'THE LAST DEPTH' });
}
const Flow = { gen: null, built: null, warm: null, rideT: 0, phase: 0, theme: null, first: true, deathT: -1, respawning: false, flowT: 0, seenT: 0, gateFx: null };
function startRide() {
  if (game.state === 'ride') return;
  game.state = 'ride'; Flow.rideT = 0; Flow.phase = 0; Flow.built = null; Flow.gen = null; Flow.warm = null; game.deckNo++; Flow.theme = game.deckNo === FINAL_DEPTH ? finalRealm() : game.deckNo <= 3 && !ThemeBag.force ? northernRealm(game.deckNo) : ThemeBag.next();
  Cine.stop(); Tele.clear(); Dangers.clear();
  // From a level, she keeps walking down the exit stairwell while the screen fades.
  if (Flow.first || !deck || !deck.exitDir) { hero.state = 'ride'; hero.vx = hero.vz = hero.kx = hero.kz = 0; }
  else if (hero.state !== 'free') { hero.state = 'free'; hero.st = 0; }
}
function enterStairs() {
  const th = Flow.theme; disposeDeck(deck); deck = null; FX.clearDeck(); Coins.clear(); Bolts.mesh.count = 0; Lights.clear(); Post.hazes = [];
  applyTheme(th); HUD.accent = css([.32 + th.accent[0] * .68, .32 + th.accent[1] * .68, .32 + th.accent[2] * .68], 1); Music.setTheme(th.id); Music.boss = false; Music.target = 0; Music.fanfare();
  Stairs.group.visible = true; Stairs.progress = 0; HUD.toasts.length = 0;
  hero.place(Stairs.x, Stairs.z, HPI); hero.state = 'ride'; hero.hasKey = false;
  walkStairs(0); hero.root.position.y = hero.y; hero.root.updateMatrixWorld(true); hero.resetCloak();
  { const sc = stairCam(); CAM.x = sc[0]; CAM.z = sc[1]; CAM.y = sc[2]; CAM.h = sc[3] * VIEW.fit; }
  for (let i=0; i<=Stairs.count; i+=4)
    Lights.add(Stairs.x + i*Stairs.tread, (Stairs.count-i)*Stairs.rise+2.1, Stairs.z-1.16, 1,.42,.13, 9,5,.18);
  const boss = game.deckNo % 3 === 0;
  HUD.title((th.nordic ? 'DEPTH ' : 'DECK ') + pad(game.deckNo, 2), th.name, th.sub, boss ? (th.final ? 'THE FINAL GUARDIAN WAITS BELOW' : 'A COLOSSUS WAITS BELOW') : null);
  Flow.gen = buildDeck(((Date.now() & 0xffffff) * 31 + game.deckNo * 7919 + (rnd.next() * 1e6 | 0)) >>> 0, game.deckNo, th);
  game.fadeTo = 1; AudioSys.setRoom(.55); Flow.phase = 1; Flow.rideT = 0;
}
function* warmDeck(d) {
  scene.add(d.group); for (const m of d.monsters) m.root.visible = true; yield;
  const sx = CAM.x, sz = CAM.z, sh = CAM.h;
  const step = 22, span = d.W * TILE;
  for (let z = step / 2; z < span; z += step) for (let x = step / 2; x < span; x += step) {
    const gx = cellOf(x), gz = cellOf(z); let any = false; for (let dz = -6; dz <= 6 && !any; dz += 3) for (let dx = -6; dx <= 6; dx += 3) { const cx = gx + dx, cz = gz + dz; if (cx >= 0 && cz >= 0 && cx < d.W && cz < d.H && (d.fill[cz * d.W + cx] || !d.solid[cz * d.W + cx])) { any = true; break; } }
    if (!any) continue;
    CAM.x = x; CAM.z = z; CAM.h = 26; applyCamera(); Post.warm();
    CAM.x = sx; CAM.z = sz; CAM.h = sh; yield;
  }
  for (const m of d.monsters) m.root.visible = false;
}
function arriveDeck() {
  const first = Flow.first, d = Flow.built; activateDeck(d); hero.applyUpgrades(); Stairs.group.visible = false; hero.y = 0; CAM.y = .58; Flow.built = null; Flow.first = false;
  const sr = d.rooms[d.L.start]; hero.place(d.startX, d.startZ, first ? 1.86 : Math.atan2(sr.cx * TILE - d.startX + .01, sr.cz * TILE - d.startZ + 1)); hero.state = 'free'; hero.st = 0; hero.wind.set(0, 0, 0); hero.iT = 1.5;
  if (d.bossSpec) { d.boss = new Boss(d, d.bossSpec); }
  Brain.reset(); Nav.flow(hero.x, hero.z); markSeen(true);
  const cx = d.W * TILE / 2, cz = d.H * TILE / 2, dx = cx - hero.x, dz = cz - hero.z, l = Math.hypot(dx, dz) || 1, off = Math.min(13, l);
  if (first) {
    CAM.x = hero.x; CAM.z = hero.z; CAM.h = VIEW.h * VIEW.fit;
    game.state = 'play'; game.fade = game.fadeTo = 1;
    game.manualUntil = game.real + 2;
    return;
  }
  Cine.start('arrive', hero.x + dx / l * off, hero.z + dz / l * off, 28, 3); CAM.x = Cine.ax; CAM.z = Cine.az; CAM.h = 28 * VIEW.fit;
  game.state = 'play'; game.fadeTo = 1; game.fade = 0; HUD.card = null; FX.puff(hero.x, .2, hero.z, 12, .2, 3, .9, .9);
  if (!d.boss) HUD.toast(d.theme.nordic ? 'FIND THE RUNE KEY' : 'FIND THE COMMAND KEY', 3);
}
function updateRide(dt, raw) {
  Flow.rideT += raw; const th = Flow.theme;
  if (Flow.phase === 0) {
    const walking = !Flow.first && deck && deck.exitDir, u = walking ? (hero.x - deck.exitX) * deck.exitDir[0] + (hero.z - deck.exitZ) * deck.exitDir[1] : null;
    if (walking) {
      const go = u !== null && u > -4 && u < 1.7;
      // Walk down the middle of the flight: forward along the stairs, steering back to the centre line.
      const ax = deck.exitDir[0], az = deck.exitDir[1], v = (hero.x - deck.exitX) * az - (hero.z - deck.exitZ) * ax, side = clamp(-v * 1.6, -1.2, 1.2);
      const wx = ax + az * side, wz = az - ax * side, wl = Math.hypot(wx, wz);
      _exitWalk.mx = go ? wx / wl * .8 : 0; _exitWalk.mz = go ? wz / wl * .8 : 0;
      hero.y = damp(hero.y, exitPitY(deck, hero.x, hero.z), 18, raw);
      if (Flow.rideT > .85) game.fadeTo = 0;
    }
    if ((game.fade < .03 && Flow.rideT > (walking ? .85 : 0)) || Flow.rideT > 1.8) enterStairs();
    return;
  }
  walkStairs(Flow.rideT);
  // Stream the next level while the heroine descends.
  const t0 = performance.now();
  if (Flow.gen) { while (performance.now() - t0 < 6.5) { const r = Flow.gen.next(); if (r.done) { Flow.built = r.value; Flow.gen = null; Flow.warm = warmDeck(Flow.built); break; } } }
  else if (Flow.warm) { let n = 0; while (n++ < 2 && performance.now() - t0 < 7) { if (Flow.warm.next().done) { Flow.warm = null; break; } } }
  else if (Flow.built && Stairs.progress >= Stairs.count + 1) {
    if (Flow.phase === 1) { Flow.phase = 2; game.fadeTo = 0; Flow.outT = 0; }
    else { Flow.outT += raw; if (game.fade < .03 || Flow.outT > .8) arriveDeck(); }
  }
}
function markSeen(force) {
  const d = deck, h = hero, W = d.W, rg = regionAt(h.x, h.z);
  const rev = (i) => { if (d.explored[i]) return; d.explored[i] = 1; d.exploredDirty = true; };
  if (rg >= 0) {
    const r = d.rooms[rg];
    if (!r.seen) { r.seen = true; r.seenT = game.t; d.roomsSeen++; for (const i of r.cells) for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) rev(i + dz * W + dx); if (r.tags.vault) HUD.toast('A SEALED VAULT: SOMETHING GLEAMS'); else if (r.tags.key && !h.hasKey) HUD.toast(d.theme.nordic ? 'THE RUNE KEY IS HERE' : 'THE COMMAND KEY IS HERE'); AudioSys.setRoom(clamp(r.cells.length / 95, .12, 1)); }
    else if (force) AudioSys.setRoom(clamp(r.cells.length / 95, .12, 1));
    Flow.lastReg = rg;
  } else {
    if (Flow.lastReg !== -2) { Flow.lastReg = -2; AudioSys.setRoom(.16); }
    const gx = cellOf(h.x), gz = cellOf(h.z); for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) { const x = gx + dx, z = gz + dz; if (x < 1 || z < 1 || x >= W - 1 || z >= d.H - 1) continue; const i = z * W + x; if (d.region[i] >= 0 && !d.rooms[d.region[i]].seen) continue; rev(i); }
  }
}
function setGates(on) {
  const d = deck; if (!d || !d.L.arenaGates.length) return; d.gatesOn = on;
  for (const i of d.L.arenaGates) d.doorBlock[i] = on ? 1 : 0;
  if (on && !d.gateFx) {
    const a = d.theme.accent, parts = B_own(d, buildPart(k => { k.tint(a[0] * 2, a[1] * 2, a[2] * 2); for (const i of d.L.arenaGates) { const x = cellC(i % d.W), z = cellC((i / d.W) | 0); k.geo(G.plane, 'field', x, 1.3, z, 2, 2.6, 1).geo(G.plane, 'field', x, 1.3, z, 2, 2.6, 1, 0, HPI, 0); } }));
    d.gateFx = partObj(parts); d.group.add(d.gateFx);
  }
  if (d.gateFx) d.gateFx.visible = on;
}
function B_own(d, parts) { for (const p of parts) d.ownGeoms.push(p.geometry); return parts; }
function onBossAwake(b) { setGates(true); b.seen = true; Music.boss = true; HUD.bossIntro(b.def.name, b.def.sub); if (game.real >= game.manualUntil) Cine.start('boss', b.x, b.z, 15.5, 2.4); SFX.play('unseal', b.x, b.z, .7); }
function onBossDying(b) { Music.boss = false; Music.target = 0; if (game.real >= game.manualUntil) Cine.start('boss', b.x, b.z, 14, 2.6); }
function onBossDead(b) { setGates(false); HUD.toast(b.def.name + ' IS DESTROYED', 4); Music.sting(true); if (b.def.final) { game.won = true; game.winT = 0; Epi.px = b.homeX; Epi.pz = b.homeZ; } }
function onHeroFall() { Flow.deathT = 0; Flow.respawning = false; Music.sting(false); }
function updateDeath(raw) {
  if (Flow.deathT < 0) return; Flow.deathT += raw; const d = deck, h = hero;
  if (!Flow.respawning && Flow.deathT > 2.3) { Flow.respawning = true; game.fadeTo = 0; }
  if (Flow.respawning && (game.fade < .03 || Flow.deathT > 3.2)) {
    d.projectiles.length = 0; d.zones.length = 0; Tele.clear(); Dangers.clear(); if (d.boss && d.boss.alive) { d.boss.calm(); if (d.boss.seen) d.boss.hp = Math.max(1, d.boss.hp - d.boss.maxHp * .08); } setGates(false); Music.boss = false;
    h.place(d.startX, d.startZ, PI * .25); h.hp = h.maxHp; h.dead = false; h.state = 'rise'; h.st = 0; h.iT = 3; h.chill = 0; CAM.x = h.x; CAM.z = h.z; Brain.reset(); Nav.flow(h.x, h.z);
    FX.burst(h.x, 1, h.z, 40, 6, 4, 1.6, 5, 1.2, .16); Lights.flash(h.x, 1.5, h.z, 1, .7, .4, 50, .8, 12); SFX.play('rise', h.x, h.z, 1); HUD.toast('THE SHIELD SHINES AGAIN', 3);
    game.fadeTo = 1; Flow.deathT = -1;
  }
}
function updatePlay(dt, raw) {
  const d = deck, h = hero;
  const manualNow = Input.poll(); if (manualNow) { game.manualUntil = game.real + 4; Cine.stop(); }
  const manual = game.real < game.manualUntil, I = manual ? Input.I : Brain.update(dt);
  Flow.flowT -= dt; if (Flow.flowT <= 0) { Flow.flowT = .2; Nav.flow(h.x, h.z); }
  h.y = damp(h.y, exitPitY(d, h.x, h.z), 18, dt);
  h.update(dt, Epi.portal ? portalInput() : I);
  updateMonsters(dt); if (d.boss) { if (d.boss.alive) d.boss.update(dt); else d.boss = null; }
  resolveBodies(); updateWorld(dt);
  Flow.seenT -= dt; if (Flow.seenT <= 0) { Flow.seenT = .2; markSeen(false); }
  // adaptive music: tension when hunted, full battle when blades are out
  let near = 9e9; for (const m of d.monsters) if (m.alive && m.aware) { const dd = dist2(m.x, m.z, h.x, h.z); if (dd < near) near = dd; }
  Music.target = (d.boss && d.boss.alive && d.boss.state !== 'dormant') ? 1 : near < 49 ? 1 : near < 196 ? .42 : 0;
  updateDeath(raw);
  if (game.won) { game.winT += raw; if (!Epi.portal && game.winT > 1.8) openPortal(); if (Epi.portal && Epi.portal.t < .3 && Epi.portal.t + raw >= .3) SFX.play('pickup', hero.x, hero.z, .7, 1.6); if (Epi.portal) updatePortal(raw); }
  // take the stairs once the blast door stands open
  const pitU = exitPitAt(d, h.x, h.z), atStairs = d.exitDir ? (pitU !== null && pitU > -1.6) || dist2(h.x, h.z, d.exitInX, d.exitInZ) < .8 : dist2(h.x, h.z, d.exitX, d.exitZ) < 1.2 * 1.2;
  if (!h.dead && h.state !== 'ride' && !d.L.exitDoor.lockedNow && atStairs) { const dr = d.doors.find(x => x.exit); if (dr && !dr.locked && !(d.boss && d.boss.alive)) startRide(); }
}
// ------------------------------------------------------------------ boot + main loop
// Title art is rendered once at pixel resolution. The game clock stays stopped here.
const intro = document.getElementById('intro'), guide = document.getElementById('guide'), notes = document.getElementById('notes'), begin = document.getElementById('begin');
// Title art: everything is painted at a low resolution and scaled up with hard pixels.
const TITLE_H = 200;
const _BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
function paintVista() {
  const cv = document.getElementById('vista'), g = cv.getContext('2d'), s = TITLE_H / 440;
  const H = cv.height = TITLE_H, W = cv.width = Math.round(H * window.innerWidth / window.innerHeight); g.imageSmoothingEnabled = false;
  const sky = g.createImageData(W, H), R0 = Math.min(118 * s, W * .31), my = 176 * s;
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const u = (x - W / 2) / R0, v = (y - my) / R0, d = Math.hypot(u, v);
    const noise = vnoise(x / (81 * s), y / (48 * s), 2) * .5 + vnoise(x / (31 * s), y / (22 * s), 3) * .3 + vnoise(x / (12 * s), y / (8 * s), 5) * .2;
    const dust = hash2i(x, y, 9), rim = Math.abs(d - 1);
    const glow = d < 1 ? .035 * d : (.18 + noise * noise * 1.8) * Math.exp(-rim * 1.9);
    const mist = Math.exp(-Math.abs(y - 291 * s) / (46 * s)) * (.35 + noise) * Math.exp(-Math.abs(u) * .46);
    // quantise the light into bands with an ordered dither so the sky reads as pixel art
    let light = glow + mist + Math.exp(-rim * 31 * s * 2) * (.32 + noise);
    light = Math.floor(light * 7 + _BAYER[(y & 3) * 4 + (x & 3)] / 16) / 7;
    const star = d > 1 && dust > .996 ? 180 * hash2i(x, y, 4) : 0;
    const edge = rim < .02 ? 90 : 0, grain = star;
    sky.data[i++] = 2 + light * 48 + grain + edge;
    sky.data[i++] = 6 + light * 112 + grain + edge;
    sky.data[i++] = 14 + light * 139 + grain + edge;
    sky.data[i++] = 255;
  }
  g.putImageData(sky, 0, 0);
  const rng = new RNG(89);
  for (let layer = 0; layer < 4; layer++) {
    for (let x = 0; x < W; x++) {
      const u = Math.abs(x * 2 / W - 1), ridge = (vnoise(x / (37 * s), layer, 7) * 38 + vnoise(x / (9 * s), layer, 8) * 14) * s + rng.range(0, 1.4);
      const y = Math.round((290 + layer * 29) * s - ridge - u * u * (95 + 33 * layer) * s);
      g.fillStyle = ['#173141', '#0f2334', '#091522', '#040b13'][layer]; g.fillRect(x, y, 1, H - y);
      if (u > .4 && rng.chance(.03)) {
        const tall = rng.int(5, 22), wide = rng.int(2, 5);
        g.fillRect(x, y - tall, wide, tall + 5);
        for (let j = 0; j < tall * .6; j++) g.fillRect(x + Math.round(j * wide / tall * .8), y - tall - j, Math.max(1, Math.round(wide * (1 - j / tall * 1.6))), 1);
        if (layer > 0 && rng.chance(.45)) { g.fillStyle = '#cd8953'; g.fillRect(x + 1, y - tall + 2, 1, 2); }
      }
    }
  }
  for (let y = Math.round(300 * s); y < H; y++) { const t = sat((y - 300 * s) / ((H - 300 * s) * .68)); g.fillStyle = 'rgba(2,5,11,' + (Math.round(t * 5) / 5) + ')'; g.fillRect(0, y, W, 1); }
  for (let i = 0; i < 60; i++) { g.fillStyle = i % 3 ? '#ffa34d88' : '#ffda96'; g.fillRect(rng.int(0, W), rng.int(Math.round(234 * s), H - 2), 1, 1); }
  paintTitleArms(g, W, H);
  paintTitleLogo(g, W, H);
}
// "THE VOID" in the game's pixel font: dark outline, drop shadow and stepped gold bands.
function paintTitleLogo(g, W, H) {
  const sc = Math.max(3, Math.min(5, Math.floor(W * .5 / textW('VOID', 1)))), word = 'VOID', ww = textW(word, sc), wh = 7 * sc;
  const x = Math.round(W / 2 - ww / 2), y = Math.round(H * .2), pad = 4;
  const c = document.createElement('canvas'); c.width = ww + pad * 2; c.height = wh + pad * 2; const k = c.getContext('2d'); k.imageSmoothingEnabled = false;
  drawText(k, word, pad, pad, '#fff', sc);
  k.globalCompositeOperation = 'source-atop';
  const bands = ['#fff6d4', '#fbe9bd', '#f3d38f', '#e2b56c', '#c88d4a', '#a86d34', '#e9bf78'];
  for (let i = 0; i < bands.length; i++) { k.fillStyle = bands[i]; k.fillRect(0, pad + Math.round(i * wh / bands.length), c.width, Math.ceil(wh / bands.length) + 1); }
  k.fillStyle = '#fffbe9'; for (let i = 0; i < word.length; i++) k.fillRect(pad + i * 6 * sc, pad, 5 * sc, Math.max(1, sc >> 2));
  for (let dy = -2; dy <= 3; dy++) for (let dx = -2; dx <= 2; dx++) if (Math.abs(dx) + Math.abs(dy) <= 3) drawText(g, word, x + dx, y + dy, dy === 3 ? '#010307' : '#05070c', sc);
  g.drawImage(c, x - pad, y - pad);
  // "THE" between two pixel rules with diamond ends
  const ts = sc >= 5 ? 2 : 1, ty = y - ts * 7 - 7, tw = textW('THE', ts);
  drawTextShadow(g, 'THE', W / 2, ty, '#f9dea7', ts, 1, '#05070c');
  for (const side of [-1, 1]) {
    const x0 = Math.round(W / 2 + side * (tw / 2 + 6)), len = Math.round(Math.min(60, W * .14, W / 2 - tw / 2 - 12));
    g.fillStyle = '#05070c'; const my = ty + Math.round(ts * 3.5) - 1; g.fillRect(side < 0 ? x0 - len : x0, my - 1, len, 3);
    g.fillStyle = '#d9b06c'; g.fillRect(side < 0 ? x0 - len : x0, my, len, 1);
    const dx = side < 0 ? x0 - len - 2 : x0 + len + 2;
    g.fillStyle = '#f9dea7'; g.fillRect(dx - 1, my - 1, 3, 3); g.fillRect(dx, my - 2, 1, 5); g.fillRect(dx - 2, my, 5, 1);
  }
}
// The heroine's arms in front: a glowing sword crossed behind her painted round shield.
function paintTitleArms(g, W, H) {
  const cx = Math.round(W / 2), cy = Math.round(H * .66), r = Math.round(Math.min(H * .135, W * .19));
  const px = (x, y, col) => { g.fillStyle = col; g.fillRect(x, y, 1, 1); };
  const dith = (x, y, v, n) => Math.max(0, Math.min(n - 1, Math.floor(v * n + _BAYER[(y & 3) * 4 + (x & 3)] / 16 - .5)));
  // warm light pooled on the ground below
  for (let y = cy + r - 6; y < cy + r + 10; y++) for (let x = cx - r * 2; x < cx + r * 2; x++) {
    const e = 1 - Math.hypot((x - cx) / (r * 2), (y - cy - r - 2) / 9); if (e > 0 && dith(x, y, e * .9, 3) > 0) px(x, y, dith(x, y, e, 3) > 1 ? '#5a3a24' : '#2e2028');
  }
  // sword: pommel at lower left, tip at upper right
  const ax = cx - r * 1.45, ay = cy + r * 1.25, bx = cx + r * 1.7, by = cy - r * 1.9, len = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / len, uy = (by - ay) / len, nx = -uy, ny = ux;
  const hilt = r * .62, guard = r * .78;
  for (let t = -4; t <= len + 4; t += .5) for (let o = -6; o <= 6; o += .5) {
    const x = Math.round(ax + ux * t + nx * o), y = Math.round(ay + uy * t + ny * o), ao = Math.abs(o);
    if (t > hilt + 2 && t < len) {
      const taper = t > len - 8 ? (len - t) / 8 : 1, half = 1.6 * taper + .2;
      if (ao <= half) px(x, y, ao < .6 ? '#ffffff' : '#bfe3ff');
      else if (ao <= half + 1.1) px(x, y, '#5fa8ee');
      else if (ao <= half + 4 * taper && dith(x, y, 1 - (ao - half - 1.1) / (3 * taper + .01), 3) > 1) px(x, y, '#2b5f9e');
    } else if (t >= hilt && t <= hilt + 2 && ao <= guard / 2) px(x, y, ao > guard / 2 - 1 ? '#7a4f24' : o < 0 ? '#f3d893' : '#c89548');
    else if (t >= 4 && t < hilt && ao <= 1.3) px(x, y, (Math.floor(t / 2) % 2) ? '#3a2418' : '#5c3a24');
    else if (t >= 0 && t < 4 && ao <= 2.2 - Math.abs(t - 2) * .5) px(x, y, t < 2 && o < 0 ? '#f3d893' : '#b07c3a');
  }
  // shield: dark outline, steel rim, painted quarters, bronze boss and brass rivets, lit from the top left
  const IND = ['#10173f', '#1d2a6e', '#2f43a0', '#4a63c4'], IVO = ['#7d725c', '#b9ab8a', '#e2d6b8', '#f6eedb'], STL = ['#2e3742', '#5d6a7a', '#9aa7b6', '#e1e8ef'], BRZ = ['#4a2e16', '#8a5c2a', '#c88d48', '#f3c77e'];
  for (let y = cy - r - 2; y <= cy + r + 2; y++) for (let x = cx - r - 2; x <= cx + r + 2; x++) {
    const dx = x - cx + .5, dy = y - cy + .5, d = Math.hypot(dx, dy);
    if (d > r + 1.2) continue;
    if (d > r) { px(x, y, '#05070c'); continue; }
    const lit = sat(.62 - (dx + dy * 1.3) / r * .32 - d / r * .12);
    let pal;
    if (d > r - 3) pal = STL;
    else if (d < r * .26) { pal = BRZ; const l2 = sat(.7 - (dx + dy) / (r * .26) * .45); px(x, y, d > r * .26 - 1 ? '#2a1a0c' : pal[dith(x, y, l2, 4)]); continue; }
    else if (d < r * .26 + 1.5) pal = STL;
    else { const a = (Math.atan2(dy, dx) + PI / 4 + TAU) % TAU; pal = Math.floor(a / HPI) % 2 ? IVO : IND; if (Math.abs(((a + HPI / 2) % HPI) - HPI / 2) * d < .8) { px(x, y, '#2a2018'); continue; } }
    px(x, y, pal[dith(x, y, lit, 4)]);
  }
  for (let i = 0; i < 8; i++) { const a = i * PI / 4 + PI / 8, x = Math.round(cx + Math.cos(a) * (r - 1.5)), y = Math.round(cy + Math.sin(a) * (r - 1.5)); px(x, y + 1, '#2a1a0c'); px(x, y, '#f3d893'); }
  px(cx - Math.round(r * .1), cy - Math.round(r * .12), '#fff7e0');
}
function showGuide(open) {
  notes.hidden = !open;
  if (!open) guide.blur();
  guide.setAttribute('aria-expanded', String(open));
}
guide.addEventListener('click', () => showGuide(notes.hidden));
function beginPlay() {
  if (game.state !== 'title') return;
  AudioSys.enable(); intro.remove(); game.state = 'play'; _last = performance.now();
  Input.init(); Touch.init();
}
begin.addEventListener('click', beginPlay);
// Victory screen: Enter, Space, a click or a tap starts a new run.
const _again = e => { if (game.state === 'victory' && game.winT > 1.5 && (e.type !== 'keydown' || e.key === 'Enter' || e.key === ' ')) location.reload(); };
window.addEventListener('keydown', _again); window.addEventListener('pointerdown', _again);
window.addEventListener('keydown', e => {
  if (game.state !== 'title' && game.state !== 'boot') return;
  if (e.key === 'Escape') showGuide(false);
  if (e.key === '?' && !e.repeat) showGuide(notes.hidden);
  if (e.key === 'Enter' && e.target !== guide && !e.repeat) { e.preventDefault(); beginPlay(); }
});
function* bootSeq() {
  const n = TEX_JOBS.length;
  for (let i = 0; i < n; i++) { TEX_JOBS[i](); HUD.boot = (i + 1) / n * .8; yield; }
  initGeoms(); initPropGeoms(); initMaterials(); initMaterials2(); yield;
  FX.init(); Coins.init(); Bolts.init(); Post.resize(); Post.applyQuality(); HUD.boot = .9; yield;
  buildStairs(); hero = new Hero(); HUD.boot = .95; yield;
  // Build directly under the loading screen. Later descents stream during the descent.
  game.deckNo = 1;
  const th = Flow.theme = northernRealm(1);
  applyTheme(th); HUD.accent = '#f3d893'; Music.setTheme(th.id);
  Flow.built = yield* buildDeck(Date.now() >>> 0, game.deckNo, th);
  arriveDeck();
  game.state = 'title';
  begin.disabled = false; begin.textContent = 'Enter the Void';
}
let _boot = bootSeq(), _last = performance.now(), _errSeen = new Set(), _resize = true;
window.addEventListener('resize', () => { _resize = true; });
window.addEventListener('pointerdown', () => { if (game.state === 'play' || game.state === 'ride') AudioSys.enable(); });
document.getElementById('snd').addEventListener('click', () => AudioSys.enable());
function tick(raw) {
    game.real += raw;
    let ts = 1; if (game.hitStop > 0) { game.hitStop -= raw; ts = .04; } else if (game.slowT > 0) { game.slowT -= raw; ts = lerp(1, game.slowK, sat(game.slowT / .25)); }
    const dt = Math.min(1 / 30, raw) * ts; game.dt = dt; game.t += dt; uTime.value += dt;
    Arcs.begin();
    if (game.state === 'play' || game.state === 'ride') game.runT += raw;
    if (game.state === 'victory') { game.winT += raw; if (game.winT > 1.5) { const pads = navigator.getGamepads ? navigator.getGamepads() : []; for (const p of pads) if (p && ((p.buttons[9] && p.buttons[9].pressed) || (p.buttons[0] && p.buttons[0].pressed))) location.reload(); } }
    if (game.state === 'epilogue' || (game.state === 'victory' && Epi.on)) updateEpilogue(dt, raw);
    if (game.state === 'ride') { updateRide(dt, raw); hero.update(dt, Flow.phase === 0 && deck && deck.exitDir && !Flow.first ? _exitWalk : Brain.I); }
    else if (game.state === 'play') updatePlay(dt, raw);
    Arcs.end();
    updateCamera(raw); Lights.update(dt, CAM.x, CAM.z); FX.update(dt, CAM.x, CAM.z); SFX.update(raw);
    game.fade = damp(game.fade, game.fadeTo, game.fadeTo > game.fade ? 5 : 9, raw); game.hurt = Math.max(0, game.hurt - raw * 2.2); game.flash = Math.max(0, game.flash - raw * 2.5);
    game.desat = damp(game.desat, hero.dead ? .85 : 0, 4, raw);
    FINU.uFade.value = game.fade; FINU.uHurt.value = game.hurt * .8 + (hero.hp <= 2 && !hero.dead ? .1 + .08 * Math.sin(game.real * 5) : 0); FINU.uFlash.value = game.flash; FINU.uDesat.value = game.desat;
}
function frame(now) {
  requestAnimationFrame(frame);
  const rawFull = (now - _last) / 1000; _last = now; const raw = clamp(rawFull, 0, .1);
  try {
    if (_resize) { _resize = false; Post.resize(); if (_boot || game.state === 'title') paintVista(); }
    if (_boot) { const t0 = performance.now(); while (_boot && performance.now() - t0 < 14) { if (_boot.next().done) _boot = null; } if (_boot) { begin.textContent = 'Loading ' + Math.floor(HUD.boot * 100) + '%'; return; } }
    if (game.state === 'title') {
      const pads = navigator.getGamepads ? navigator.getGamepads() : [];
      for (const pad of pads) if (pad && pad.buttons[9] && pad.buttons[9].pressed) { beginPlay(); break; }
      return;
    }
    Post.tickQuality(rawFull); tick(raw); Post.render(); HUD.draw(raw);
  } catch (e) { const k = String(e && e.stack || e); if (!_errSeen.has(k)) { _errSeen.add(k); console.error(e); } }
}
// small inspection hooks (used for testing; harmless otherwise)
window.__vd = { game, Q, VIEW, Flow, Brain, Post, CAM, THEMES, Nav, Coins, Lights, FX, FINU, VOLU, DOFU, SKYP, AOU, RESU, BLU, hemi, moon, lantern, scene, get deck() { return deck; }, get hero() { return hero; }, get errors() { return [..._errSeen]; }, GX,
  fast(n) { let e = null; for (let i = 0; i < n; i++) { try { tick(1 / 60); } catch (x) { e = String(x && x.stack || x); _errSeen.add(e); break; } } return e; },
  descend() { startRide(); },
  // test only: jump to the last depth, wake the final guardian, then fell it so the ending plays
  ending() { game.deckNo = FINAL_DEPTH - 1; startRide(); let step = 0;
    const iv = setInterval(() => { const d = deck, h = hero; if (!d || game.state !== 'play') return;
      if (step === 0 && d.depth === FINAL_DEPTH && d.boss) { step = 1; h.iT = 1e9; for (const m of d.monsters) { m.alive = false; m.root.visible = false; }
        h.place(d.boss.x + 4.5, d.boss.z + 4.5, 0); CAM.x = h.x; CAM.z = h.z; Brain.reset(); d.boss.awaken(); }
      else if (step === 1 && d.boss.alive && d.boss.state !== 'intro' && d.boss.state !== 'dormant') { step = 2; setTimeout(() => { d.boss.hurt(99999, h.x, h.z); clearInterval(iv); }, 4000); } }, 100); },
  room(pred) { const r = deck.rooms.find(pred); if (!r) return false; hero.place((r.ax + 1) * TILE, (r.az + 1) * TILE, 0); CAM.x = hero.x; CAM.z = hero.z; Brain.reset(); return true; },
  async go(theme, ticks = 600) { if (theme) ThemeBag.force = theme; if (game.state === 'play') startRide(); for (let i = 0; i < 400 && (game.state !== 'play' || i < 3); i++) { this.fast(30); await new Promise(r => setTimeout(r, 20)); } this.fast(ticks); if (HUD.card) HUD.card = null; return game.state + ' ' + (deck && deck.theme.id) + ' d' + game.deckNo + ' ' + JSON.stringify([..._errSeen]).slice(0, 500); }, theme(id) { ThemeBag.force = id; }, lockQ(n) { Q.lock = true; Post.setLevel(n); } };
requestAnimationFrame(frame);
