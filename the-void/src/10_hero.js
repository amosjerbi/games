// =====================================================================================
//  THE SHIELDMAIDEN: rig, procedural animation, verlet hair, shield light, blade combat
// =====================================================================================
const faceTo = (ax, az, bx, bz) => Math.atan2(bx - ax, bz - az);
const BLADE_LV = [
  { name: 'EMBER EDGE', c: [5.4, 5.8, 9], len: 1 }, { name: 'TEMPERED STARSTEEL', c: [7.5, 5, 2.2], len: 1.1 }, { name: 'COLDFIRE EDGE', c: [2.4, 5.5, 8], len: 1.2 },
  { name: 'VOIDGLASS BLADE', c: [7, 2.2, 7.5], len: 1.3 }, { name: 'THE DAWNBRAND', c: [9, 8, 6], len: 1.42 }
];
const SHIELD_LV = [
  { name: 'EMBER SHIELD', c: [.36, .69, 1], i: 16, r: 8.8 }, { name: 'STOKED SHIELD', c: [1, .72, .42], i: 21, r: 18.5 }, { name: 'TWIN-CORE SHIELD', c: [1, .78, .52], i: 23, r: 20 },
  { name: 'HALOED SHIELD', c: [1, .82, .6], i: 25, r: 21.5 }, { name: 'STARSHIELD', c: [1, .88, .7], i: 27.5, r: 23 }
];
// collectible weapons: dmg / speed / reach / arc / knockback are multipliers on the base sword; pw = strength stars
const WEAPONS = {
  sword: { name: 'KNIGHT SWORD', pw: 2, dmg: 1, speed: 1, reach: 1, arc: 1, kb: 1, len: 1, w: 1, minD: 99 },
  dagger: { name: 'TWIN DAGGER', pw: 1, dmg: .7, speed: 1.65, reach: .72, arc: .9, kb: .6, len: .55, w: .8, minD: 1 },
  spear: { name: 'LONG SPEAR', pw: 3, dmg: 1.2, speed: .92, reach: 1.45, arc: .55, kb: 1.1, len: 1.75, w: .6, minD: 1 },
  axe: { name: 'WAR AXE', pw: 3, dmg: 1.65, speed: .74, reach: 1.05, arc: 1.25, kb: 1.6, len: 1, w: .7, minD: 1 },
  maul: { name: 'STAR MAUL', pw: 4, dmg: 2.4, speed: .56, reach: 1.1, arc: 1.4, kb: 2.5, len: 1.1, w: .8, minD: 2 },
  rune: { name: 'RUNEBLADE', pw: 5, dmg: 2, speed: 1.12, reach: 1.22, arc: 1.15, kb: 1.3, len: 1.25, w: 1.25, minD: 3 }
};
// weapon head geometry; z runs along the weapon from its tip (z = 0) back toward the hilt
function weaponHead(k, id) {
  if (id === 'axe') k.box('steel', .15, 0, -.1, .26, .03, .2).box('steel', .27, 0, -.1, .05, .035, .36).box('brass', 0, 0, -.1, .07, .06, .12);
  else if (id === 'maul') k.cyl('steel', .2, 0, -.12, .12, .4, 8, 0, HPI).ring('brass', .14, 0, -.12, .125, true, 0, HPI, 0, .03).ring('brass', -.14, 0, -.12, .125, true, 0, HPI, 0, .03);
  else if (id === 'spear') k.cone('steel', 0, 0, -.04, .055, .3, 6, HPI).ring('brass', 0, 0, -.05, .05, true, 0, 0, 0, .025);
  else if (id === 'rune') for (let i = 0; i < 3; i++) k.geo(G.oct, 'gViolet', 0, .05, -.2 - i * .3, .035, .035, .08);
  else if (id === 'dagger') k.box('steel', 0, 0, -.02, .05, .012, .1);
}
// A fluted wool skirt, cut higher over the boots and longer behind the knees.
function skirtMesh() {
  const g = new BufferGeometry(), p = [], uv = [], indices = [], n = 40;
  for (let row=0; row<=5; row++) {
    const t = row / 5;
    for (let i=0; i<=n; i++) {
      const a = TAU * i / n, fold = Math.cos(a*10);
      const radius = .153 + Math.pow(t,1.35)*(.315 + fold*.026);
      p.push(Math.sin(a)*radius, .095 - t*(.606 - .048*Math.cos(a) + .012*fold), Math.cos(a)*radius*.76 - t*t*.065);
      uv.push(i/n*2, t);
      if (row && i) {
        const j = row*(n+1)+i;
        indices.push(j-n-2,j-1,j,j-n-2,j,j-n-1);
      }
    }
  }
  g.setAttribute('position',new Float32BufferAttribute(p,3));
  g.setAttribute('uv',new Float32BufferAttribute(uv,2)); g.setIndex(indices); g.computeVertexNormals();
  return g;
}
// Each painted quadrant lies on the same shallow dome as the shield boss.
function shieldPanel(start) {
  const g = new BufferGeometry(), p = [-.092,0,0], uv = [.5,.5], indices = [];
  for (let i=0;i<=10;i++) {
    const a = start + HPI*i/10, y = Math.cos(a), z = Math.sin(a);
    p.push(-.046,.371*y,.371*z); uv.push(.5+.5*y,.5+.5*z);
    if (i) indices.push(0,i+1,i);
  }
  g.setAttribute('position',new Float32BufferAttribute(p,3));
  g.setAttribute('uv',new Float32BufferAttribute(uv,2)); g.setIndex(indices); g.computeVertexNormals();
  return g;
}
function heroTemplate() {
  return rigTemplate('hero', add => {
    const gown = k => k.tint(.055,.142,.33), leather = k => k.tint(.049,.041,.065);
    add('hips', null, 0, .92, 0, k => {
      leather(k).cyl('cloth',0,.035,0,.172,.075,12).tint(1)
        .box('brass',0,.068,.171,.103,.07,.019).geo(G.oct,'gDim',0,.067,.188,.023,.026,.011);
    });
    add('skirt','hips',0,0,0,k => {
      gown(k).geo(skirtMesh(),'cloth',0,0,0);
    });
    add('torso','hips',0,.1,0,k => {
      gown(k).cyl('cloth',0,-.018,0,.149,.424,12,0,0,1.25);
      k.tint(.12,.38,.47).cyl('cloth',0,.338,0,.202,.107,10,0,0,.83);
      k.tint(.046,.08,.16).cyl('cloth',0,.433,0,.163,.088,10,0,0,.78);
      k.tint(1).cyl('skin',0,.49,0,.061,.107,8);
      for (const side of [-1,1]) {
        k.beam('brass',side*.164,.438,.112,0,.306,.188,.012,5);
        k.beam('steel',side*.128,.13,.099,side*.046,.045,.15,.009,5);
      }
      k.geo(G.oct,'gCyan',0,.303,.193,.031,.049,.017);
    });
    add('head','torso',0,.56,0,k => {
      k.sph('skin',0,.106,.037,.111,.137,.112)
       .sph('skin',0,.059,.056,.09,.092,.09);
      for (const side of [-1,1]) {
        k.box('black',side*.048,.111,.141,.031,.015,.013,0,0,side*.14)
         .sph('copperHair',side*.114,.046,-.012,.045,.182,.104)
         .geo(G.oct,'copperHair',side*.132,-.102,.034,.043,.17,.059,-.17,0,side*.09)
         .sph('brass',side*.137,-.012,.088,.017);
      }
      k.sph('copperHair',0,.147,-.035,.153,.163,.152)
       .geo(G.dod,'copperHair',-.054,.222,.071,.112,.076,.086,0,0,.45)
       .geo(G.dod,'copperHair',.078,.21,.056,.086,.072,.078,0,0,-.57)
       .sph('copperHair',0,.036,-.11,.131,.175,.069);
    });
    for (const [s, sx] of [['L',-1],['R',1]]) {
      add('arm'+s,'torso',.21*sx,.42,0,k => {
        gown(k).cyl('cloth',0,-.3,0,.054,.3,8,0,0,1.23);
        k.tint(.47,.76,.88).sph('steel',0,0,0,.094,.082,.095)
         .tint(1).cyl('bronze',0,-.061,0,.089,.021,8);
      });
      add('fore'+s,'arm'+s,0,-.3,0,k => {
        leather(k).cyl('cloth',0,-.29,0,.045,.29,8,0,0,1.32)
         .sph('cloth',0,-.302,0,.057,.069,.058).tint(1);
        k.cyl('steel',0,-.245,0,.056,.159,8,0,0,1.13)
         .cyl('brass',0,-.26,0,.06,.023,8);
      });
      add('leg'+s,'hips',.113*sx,-.06,0,k => leather(k).cyl('cloth',0,-.42,0,.067,.42,8,0,0,1.2));
      add('shin'+s,'leg'+s,0,-.42,0,k => {
        leather(k).cyl('cloth',0,-.4,0,.056,.4,8,0,0,1.28).tint(1)
          .cyl('steel',0,-.061,0,.076,.028,8);
        for (let i=0;i<3;i++) k.geo(G.oct,'gWhite',0,-.114-i*.094,.063,.014,.017,.012);
      });
      // the boot is its own part, pivoted at the sole, so it can be resized without sinking into the floor
      add('foot'+s,'shin'+s,0,-.448,0,k => leather(k).box('cloth',0,.045,.039,.126,.09,.208).tint(1));
    }
    add('shield','foreL',-.105,-.22,0,k => {
      k.tint(.34,.24,.17).cyl('wood',0,0,0,.378,.044,40,0,HPI,.996).tint(1);
      for (let i=0;i<4;i++) {
        const panel = shieldPanel(i*HPI-PI/4);
        k.geo(panel,i%2 ? 'ivoryPaint' : 'indigoPaint',0,0,0);
      }
      k.ring('steel',-.044,0,0,.373,true,0,HPI,0,.03)
        .ring('gWhite',-.059,0,0,.374,false,0,HPI,0,.014)
        .ring('brass',-.091,0,0,.092,true,0,HPI,0,.015)
        .sph('bronze',-.096,0,0,.064,.085,.085);
      for (let i=0;i<8;i++) k.sph('brass',-.062,.337*Math.cos(i*PI/4),.337*Math.sin(i*PI/4),.014);
    });
    add('blade','foreR',0,-.32,0,k => {
      leather(k).cyl('cloth',0,0,-.1,.029,.2,6,HPI).tint(1)
        .box('brass',0,0,.11,.29,.034,.05).geo(G.oct,'bronze',0,0,-.127,.042,.042,.056);
    });
  });
}
const CL_C = 7, CL_R = 8;
const STORM_COLOR = [1.5, 5.5, 12];
const DASH_DURATION = .17;
// Live tuning for the character studio page (character.html). Off in the game.
// stance: base values of the idle pose; speed >= 0 forces the walk/run cycle in place.
// Her build: proportions applied to the rig every frame (tuned in character.html).
const HERO_PROPS = { height: 1, head: .68, torsoL: 1.23, torsoW: 1.02, shoulders: .84, hipsW: .9, armL: .94, armW: .83, legL: 1.6, legW: 1, feet: .56, sword: 1, shield: 1 };
// props: overrides HERO_PROPS while tuning.
const HERO_TUNE = { on: false, stance: null, speed: -1, props: null };
class Hero {
  constructor() {
    this.x = 0; this.z = 0; this.y = 0; this.yaw = 0; this.vx = 0; this.vz = 0; this.kx = 0; this.kz = 0; this.r = .38; this.mass = 3;
    this.maxHp = 8; this.hp = 8; this.mana = 3; this.manaMax = 3; this.castDone = false; this.weapon = 'sword'; this.credits = 0; this.hasKey = false; this.bladeLv = 0; this.shieldLv = 0; this.kills = 0; this.charge = 0; this.chargedAtk = 0; this.holdT = 0;
    this.state = 'free'; this.st = 0; this.atk = 0; this.struck = false; this.queued = false; this.comboT = 0; this.dashCd = 0; this.parryCd = 0; this.parryTime = 0; this.iT = 0; this.chill = 0; this.dead = false;
    this.ph = 0; this.move = 0; this.run = 0; this.flashV = 0; this.aim = 0; this.dashX = 0; this.dashZ = 1; this.lastStep = 0; this.speedNow = 0;
    this.rig = rigInstance(heroTemplate(), true); const b = this.rig.b; this.root = this.rig.root; scene.add(this.root);
    for (const n of ['armL', 'armR', 'torso', 'head', 'blade']) b[n].rotation.order = 'YXZ';
    this.rig.mats.cloth.side = DoubleSide;
    // energy blade: a thin white-hot core and a wider glow sheath
    this.bladeMat = new MeshBasicMaterial(); this.bladeGlow = new MeshBasicMaterial(Object.assign({}, ADD_BLEND));
    this.bladeMesh = new Mesh(new BoxGeometry(.045, .025, 1).translate(0, 0, .5), this.bladeMat); this.bladeMesh.position.z = .15;
    this.bladeSheath = new Mesh(new BoxGeometry(.11, .05, 1.04).translate(0, 0, .5), this.bladeGlow); this.bladeSheath.position.z = .14;
    this.prongs = partObj(buildPart(k => { k.box('brass', -.12, 0, .2, .03, .03, .2, 0, .5).box('brass', .12, 0, .2, .03, .03, .2, 0, -.5); })); this.prongs.visible = false;
    b.blade.add(this.bladeMesh, this.bladeSheath, this.prongs);
    this.wHeads = {}; for (const id in WEAPONS) { const o = partObj(buildPart(k => weaponHead(k, id))); o.visible = false; for (const m of o.children) m.castShadow = false; this.wHeads[id] = o; b.blade.add(o); }
    this.electric = true; this.stormUnlocked = true; this.reload = 0;   // electric weapons are on from the start
    this.crossbow = partObj(buildPart(k => {
      k.box('wood', 0, 0, .19, .095, .105, .81)
       .box('brass', 0, 0, .48, .15, .14, .12)
       .box('steel', 0, .065, .32, .035, .035, .76);
      for (const side of [-1, 1]) {
        k.beam('bronze', 0,.01,.49, side*.32,.01,.44,.043,6)
         .beam('steel', side*.32,.01,.44, side*.51,.01,.26,.027,6)
         .beam('gWhite', side*.51,.01,.26, 0,.04,.02,.009,4)
         .sph('brass', side*.51,.01,.26,.04);
      }
    }));
    this.crossbow.visible = false;
    b.foreR.add(this.crossbow);
    this.crossbow.position.y = -.32;
    // Set a luminous stone into the bronze shield boss.
    this.shieldGem = new Mesh(G.sph, new MeshBasicMaterial());
    this.shieldGem.position.set(-.157, 0, 0);
    this.shieldGem.scale.set(.035, .064, .064);
    b.shield.add(this.shieldGem);
    // blade arc: one full ring; the shader reveals the swept sector
    const ag = new BufferGeometry(), seg = 48, ap = [], au = [], ai = [];
    for (let i = 0; i <= seg; i++) { const th = -PI + i / seg * TAU; for (let j = 0; j < 2; j++) { const rr = j ? 1 : .42; ap.push(Math.sin(th) * rr, 0, Math.cos(th) * rr); au.push(th, j); } }
    for (let i = 0; i < seg; i++) { const a = i * 2; ai.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    ag.setAttribute('position', new Float32BufferAttribute(ap, 3)); ag.setAttribute('uv', new Float32BufferAttribute(au, 2)); ag.setIndex(ai);
    this.arcU = { uTail: { value: 0 }, uHead: { value: 0 }, uAlpha: { value: 0 }, uCol: { value: new Color() } };
    this.arc = new Mesh(ag, new ShaderMaterial(Object.assign({
      uniforms: this.arcU, side: DoubleSide,
      vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.); }',
      fragmentShader: `uniform float uTail, uHead, uAlpha; uniform vec3 uCol; varying vec2 vU;
        void main(){ float t = (vU.x - uTail)/(uHead - uTail + 1e-5); if (t < 0. || t > 1.) discard;
          // crescent: wide and bright at the blade, thinning to a sliver at the tail
          float w = .12 + .7*t*t, band = smoothstep(1. - w, 1. - w + .22*w + .02, vU.y)*smoothstep(1., .9, vU.y);
          float edge = smoothstep(.84, .97, vU.y)*smoothstep(1., .97, vU.y);
          float tip = smoothstep(.8, 1., t);
          gl_FragColor = vec4(uCol*(band*(.03 + .24*t*t) + edge*(.08 + .55*t) + band*tip*.25)*uAlpha, 1.); }`
    }, ADD_BLEND)));
    this.arc.frustumCulled = false; this.arc.renderOrder = 14; this.arc.position.y = 1.05; this.root.add(this.arc); this.arcA = 0; this.arcFrom = 0; this.arcTo = 0;
    // cloak
    const n = CL_C * CL_R; this.cp = new Float32Array(n * 3); this.cq = new Float32Array(n * 3);
    const cg = new BufferGeometry(), cu = [], ci = [];
    for (let r = 0; r < CL_R; r++) for (let c = 0; c < CL_C; c++) cu.push(c / (CL_C - 1) * 1.5, r / (CL_R - 1) * 2);
    for (let r = 0; r < CL_R - 1; r++) for (let c = 0; c < CL_C - 1; c++) { const a = r * CL_C + c; ci.push(a, a + CL_C, a + 1, a + 1, a + CL_C, a + CL_C + 1); }
    this.cPos = new BufferAttribute(new Float32Array(n * 3), 3).setUsage();
    cg.setAttribute('position', this.cPos); cg.setAttribute('uv', new Float32BufferAttribute(cu, 2)); cg.setAttribute('color', new Float32BufferAttribute(new Float32Array(n * 3).fill(1), 3)); cg.setIndex(ci);
    this.cloakMat = cloneMat(MATS.copperHair.m); this.cloakMat.side = DoubleSide;
    this.cloak = new Mesh(cg, this.cloakMat); this.cloak.frustumCulled = false; this.cloak.castShadow = true; this.cloak.receiveShadow = true; scene.add(this.cloak);
    this.wind = V3();
    this.applyUpgrades(); this.resetCloak();
  }
  get wpn() { return WEAPONS[this.weapon]; }
  get reach() { return (1.85 + this.bladeLv * .13) * this.wpn.reach; }
  setWeapon(id) { this.weapon = id; this.applyUpgrades(); }
  atkT(a) { const s = this.wpn.speed; if (this.chargedAtk) return [.07 / s, .26 / s, .34 / s]; return [(a === 2 ? .13 : .07) / s, (a === 2 ? .14 : .1) / s, (a === 2 ? .3 : .17) / s]; }
  unlockStorm() {
    if (this.stormUnlocked) return;
    this.stormUnlocked = this.electric = true;
    HUD.toast('ELECTRIC WEAPONS UNLOCKED', 3);
  }
  startShot(mx, mz) {
    const facing = Math.hypot(mx, mz) > .1 ? Math.atan2(mx, mz) : this.yaw;
    const target = nearestFoe(this.x, this.z, 16, facing, 1.22, true);
    this.yaw = target ? Math.atan2(target.x - this.x, target.z - this.z) : facing;
    this.state = 'shoot'; this.st = 0; this.fired = false;
  }
  shoot() {
    this.fired = true; this.reload = .53;
    const dx = Math.sin(this.yaw), dz = Math.cos(this.yaw);
    const bolt = spawnBolt(deck, this.x, 1.15, this.z, dx * 18, dz * 18,
      { kind: 'quarrel', col: this.electric ? STORM_COLOR : [6, 3.6, 1.4] });
    bolt.team = 0; bolt.deflectable = false; bolt.r = .13;
    bolt.electric = this.electric;
    bolt.dmg = (1.35 + this.bladeLv * .5) * (this.electric ? 1.3 : 1);
    SFX.play('laser', this.x, this.z, .45, 1.8);
    Touch.buzz(10);
  }
  applyUpgrades() {
    const bl = BLADE_LV[this.bladeLv], ll = SHIELD_LV[this.shieldLv];
    const tint = this.electric ? STORM_COLOR : bl.c;
    this.bladeMat.color.setRGB(tint[0] * .2 + .5, tint[1] * .2 + .5, tint[2] * .2 + .5); this.bladeGlow.color.setRGB(tint[0] * .045, tint[1] * .045, tint[2] * .045);
    const W = this.wpn, L = .95 * bl.len * W.len; this.bladeMesh.scale.set((1 + this.bladeLv * .12) * W.w, 1, L); this.bladeSheath.scale.set((1 + this.bladeLv * .2) * W.w, 1, L); this.prongs.visible = this.bladeLv >= 2 && this.weapon !== 'dagger';
    for (const id in this.wHeads) { const o = this.wHeads[id]; o.visible = id === this.weapon; o.position.z = .15 + L; }
    this.arcU.uCol.value.setRGB(tint[0], tint[1], tint[2]);
    if (deck && deck.theme.forest) {
      lantern.color.setRGB(.68,.46,.29); lantern.distance = 7.6;
    } else {
      lantern.color.setRGB(ll.c[0], ll.c[1], ll.c[2]); lantern.distance = ll.r;
    }
    this.shieldGem.material.color.copy(lantern.color).multiplyScalar(5);
  }
  // Scale each part of the rig; children are counter-scaled so a longer torso or arm does not stretch the head, sword or shield.
  applyProps(p) {
    const b = this.rig.b;
    if (!this._bp) { this._bp = {}; for (const n of ['armL', 'armR', 'legL', 'legR']) this._bp[n] = b[n].position.x; }
    b.torso.scale.set(p.torsoW, p.torsoL, p.torsoW);
    b.head.scale.set(p.head / p.torsoW, p.head / p.torsoL, p.head / p.torsoW);
    for (const s of ['L', 'R']) {
      const a = b['arm' + s]; a.scale.set(p.armW / p.torsoW, p.armL / p.torsoL, p.armW / p.torsoW); a.position.x = this._bp['arm' + s] * p.shoulders;
      const l = b['leg' + s]; l.scale.set(p.legW, p.legL, p.legW); l.position.x = this._bp['leg' + s] * p.hipsW;
      b['foot' + s].scale.set(p.feet / p.legW, p.feet / p.legL, p.feet / p.legW);
    }
    b.blade.scale.set(p.sword / p.armW, p.sword / p.armL, p.sword / p.armW);
    b.shield.scale.set(p.shield / p.armW, p.shield / p.armL, p.shield / p.armW);
    b.skirt.scale.set(p.hipsW, 1, p.hipsW);
    this.root.scale.setScalar(p.height);
  }
  place(x, z, yaw = 0) { this.pitU = undefined; this.x = x; this.z = z; this.yaw = yaw; this.vx = this.vz = this.kx = this.kz = 0; this.root.position.set(x, 0, z); this.root.rotation.y = yaw; this.root.updateMatrixWorld(true); this.resetCloak(); }
  pin(c, out) { const u = c / (CL_C - 1) * 2 - 1; return out.set(u * .13, .17 - Math.abs(u) * .045, -.086 - (1 - u * u) * .068).applyMatrix4(this.rig.b.head.matrixWorld); }
  resetCloak() {
    this.root.updateMatrixWorld(true);
    for (let r = 0; r < CL_R; r++) for (let c = 0; c < CL_C; c++) {
      const u = c / (CL_C - 1) * 2 - 1, i = (r * CL_C + c) * 3; _v1.set(u * (.1 + r * .012), 1.74 - Math.abs(u) * .06 - r * .1, -.08 - (1 - u * u) * .05 - r * .02).applyMatrix4(this.root.matrixWorld);
      this.cp[i] = this.cq[i] = _v1.x; this.cp[i + 1] = this.cq[i + 1] = Math.max(.06, _v1.y); this.cp[i + 2] = this.cq[i + 2] = _v1.z;
    }
  }
  simCloak(dt) {
    const p = this.cp, q = this.cq, n = CL_C * CL_R, t = uTime.value, fx = Math.sin(this.yaw), fz = Math.cos(this.yaw);
    const h = Math.min(dt, 1 / 40), damp_ = .965, wx = this.wind.x + Math.sin(t * 1.7) * .6, wy = this.wind.y, wz = this.wind.z + Math.cos(t * 1.3) * .6;
    for (let i = CL_C; i < n; i++) {
      const j = i * 3, nx = p[j] + (p[j] - q[j]) * damp_ + (wx + Math.sin(t * 5 + i) * .8) * h * h, ny = p[j + 1] + (p[j + 1] - q[j + 1]) * damp_ + (-7.5 + wy) * h * h, nz = p[j + 2] + (p[j + 2] - q[j + 2]) * damp_ + (wz + Math.cos(t * 4 + i * 1.3) * .8) * h * h;
      q[j] = p[j]; q[j + 1] = p[j + 1]; q[j + 2] = p[j + 2]; p[j] = nx; p[j + 1] = ny; p[j + 2] = nz;
    }
    for (let c = 0; c < CL_C; c++) { this.pin(c, _v1); const j = c * 3; p[j] = q[j] = _v1.x; p[j + 1] = q[j + 1] = _v1.y; p[j + 2] = q[j + 2] = _v1.z; }
    for (let it = 0; it < 3; it++) {
      for (let r = 0; r < CL_R; r++) for (let c = 0; c < CL_C; c++) {
        const i = r * CL_C + c;
        if (c < CL_C - 1) this.link(i, i + 1, .043 + r * .001 - .018 * sat((r - 4) / 3), r === 0 ? 2 : 0);
        if (r < CL_R - 1) this.link(i, i + CL_C, .1, r === 0 ? 1 : 0);
      }
      for (let i = CL_C; i < n; i++) {       // keep the cloth behind the back plane, off the body, above the deck
        const j = i * 3, dx = p[j] - this.x, dz = p[j + 2] - this.z, lz = dx * fx + dz * fz;
        const lim = p[j + 1] > 1.5 ? -.13 : -.19; if (lz > lim && p[j + 1] < 1.8) { const push = lz - lim; p[j] -= fx * push; p[j + 2] -= fz * push; }
        if (p[j + 1] < .06) p[j + 1] = .06;
      }
    }
    // hair keeps its shape: each strand point is gently drawn back toward its rest spot down the back
    for (let r = 1; r < CL_R; r++) for (let c = 0; c < CL_C; c++) {
      const u = c / (CL_C - 1) * 2 - 1, j = (r * CL_C + c) * 3, k = .13 + r * .004 - .055 * sat((r - 4) / 3);
      _v1.set(u * k, 1.74 - Math.abs(u) * .06 - r * .1, -.12 - (1 - u * u) * .05 - r * .045).applyMatrix4(this.root.matrixWorld);
      const w = .06 + r * .012; p[j] += (_v1.x - p[j]) * w; p[j + 1] += (_v1.y - p[j + 1]) * w * .5; p[j + 2] += (_v1.z - p[j + 2]) * w;
      // Limit stretch from the rapid head displacement during a dash.
      if (this.state === 'dash') {
        const prev = j - CL_C * 3;
        if (Math.hypot(p[j] - p[prev], p[j+1] - p[prev+1], p[j+2] - p[prev+2]) > .13)
          this.link(r * CL_C + c - CL_C, r * CL_C + c, .13, 1);
      }
    }
    const a = this.cPos.array; a.set(p); this.cPos.needsUpdate = true; this.cloak.geometry.computeVertexNormals();
  }
  link(a, b, rest, pinA) {
    const p = this.cp, ja = a * 3, jb = b * 3, dx = p[jb] - p[ja], dy = p[jb + 1] - p[ja + 1], dz = p[jb + 2] - p[ja + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-4, f = (d - rest) / d;
    if (pinA === 2) return; if (pinA === 1) { p[jb] -= dx * f; p[jb + 1] -= dy * f; p[jb + 2] -= dz * f; return; }
    const h = f * .5; p[ja] += dx * h; p[ja + 1] += dy * h; p[ja + 2] += dz * h; p[jb] -= dx * h; p[jb + 1] -= dy * h; p[jb + 2] -= dz * h;
  }
  // ---------------------------------------------------------------- actions
  startAttack(aim) {
    if (this.comboT <= 0) this.atk = 0; else this.atk = Math.min(2, this.atk + 1);
    this.state = 'attack'; this.st = 0; this.struck = false; this.queued = false; this.chargedAtk = 0;
    if (aim !== null && aim !== undefined) this.yaw = aim;
    const dir = this.atk === 1 ? -1 : 1, wide = Math.min(2.9, (this.atk === 2 ? 2.25 : 1.35) * this.wpn.arc); this.arcFrom = -wide * dir; this.arcTo = wide * dir; this.arcA = 1;
    this.arc.rotation.z = this.atk === 2 ? 0 : .22 * dir; this.arc.scale.setScalar(this.reach * (this.atk === 2 ? 1.12 : 1));
  }
  startCharge() {
    this.state = 'charge'; this.st = 0; this.charge = 0; this.chargedAtk = 0; this.queued = false;
    SFX.play('charge', this.x, this.z, .45, .7);
  }
  // Released charge: a near full-circle slash; power (0.3..1) scales reach, damage and knockback.
  startChargedAttack(aim) {
    const power = this.charge; this.chargedAtk = power; this.atk = 2;
    this.state = 'attack'; this.st = 0; this.struck = false; this.queued = false;
    if (aim !== null && aim !== undefined) this.yaw = aim;
    this.arcFrom = -2.95; this.arcTo = 2.95; this.arcA = 1;
    this.arc.rotation.z = 0; this.arc.scale.setScalar(this.reach * (1.12 + .45 * power));
  }
  startDash(dx, dz) {
    this.chargedAtk = 0; this.charge = 0;
    const l = Math.hypot(dx, dz); if (l > .1) { this.dashX = dx / l; this.dashZ = dz / l; } else { this.dashX = Math.sin(this.yaw); this.dashZ = Math.cos(this.yaw); }
    this.state = 'dash'; this.st = 0; this.dashCd = .7; this.iT = Math.max(this.iT, .26); this.yaw = Math.atan2(this.dashX, this.dashZ);
    SFX.play('dash', this.x, this.z, .6); FX.puff(this.x, .2, this.z, 5, .16, 2, .5, .4);
  }
  startCast(aim) {
    if (this.mana < 1) { if (!this.manaMsgT || game.t > this.manaMsgT) { HUD.toast('NO MANA'); this.manaMsgT = game.t + 1.5; } return false; }
    this.mana -= 1; this.state = 'cast'; this.st = 0; this.castDone = false; if (aim !== null && aim !== undefined) this.yaw = aim;
    SFX.play('zap', this.x, this.z, .4, 1.6); return true;
  }
  castBolt() {       // chain lightning from the outstretched hand
    const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw), x = this.x + fx * .55 - fz * .15, z = this.z + fz * .55 + fx * .15, y = 1.25;
    chainLightning(x, y, z, this.yaw, 3.5 + this.bladeLv * .8, 3);
    FX.burst(x, y, z, 12, 3.5, 5.5, 9, 3, .35, .08); Lights.flash(x, y, z, .55, .75, 1, 20, .18, 7);
  }
  startDeflect(aim) { this.state = 'deflect'; this.st = 0; if (aim !== null && aim !== undefined) this.yaw = aim; }
  strike() {
    const d = deck, heavy = this.atk === 2, cp = this.chargedAtk || 0, W = this.wpn, bc = this.electric ? STORM_COLOR : BLADE_LV[this.bladeLv].c;
    const reach = this.reach * (heavy ? 1.12 : 1) * (1 + .45 * cp), half = cp ? PI : Math.min(PI, (heavy ? 1.9 : 1.15) * W.arc);
    const dmg = (heavy ? 2 : 1) * (1 + this.bladeLv * .4) * W.dmg * (this.electric ? 1.3 : 1) * (cp ? 1 + 2 * cp : 1), kb = (heavy ? 8.5 : 4.2) * W.kb * (cp ? 1.4 + .9 * cp : 1);
    if (cp) this.chargeImpact(reach, cp, bc);
    let hits = 0;
    const tryHit = (m) => {
      if (!m.alive || m.untouchable) return; const dx = m.x - this.x, dz = m.z - this.z, dd = Math.hypot(dx, dz); if (dd > reach + m.r) return;
      if (dd > .3 && Math.abs(angDiff(this.yaw, Math.atan2(dx, dz))) > half) return;
      m.hurt(dmg, this.x, this.z, kb, heavy);
      if (this.electric && !hits) stormHit(m);
      hits++;
      const px = m.x - dx / (dd || 1) * m.r * .6, pz = m.z - dz / (dd || 1) * m.r * .6;
      FX.sparkDir(px, 1 + R(.4), pz, dx, dz, 9, bc[0], bc[1], bc[2], 8); FX.glow(px, 1.1, pz, 1.2, bc[0], bc[1], bc[2], .12);
    };
    for (const m of d.monsters) tryHit(m); if (d.boss) tryHit(d.boss);
    for (const b of d.breakables) { if (!b.alive) continue; const dx = b.x - this.x, dz = b.z - this.z, dd = Math.hypot(dx, dz); if (dd > reach + b.r || Math.abs(angDiff(this.yaw, Math.atan2(dx, dz))) > half) continue; b.hit(dmg, this.x, this.z); hits++; }
    for (const h of d.hazards) if (h.strikable && h.alive) { const dx = h.x - this.x, dz = h.z - this.z; if (Math.hypot(dx, dz) < reach + .5 && Math.abs(angDiff(this.yaw, Math.atan2(dx, dz))) < half) { h.struck(); hits++; } }
    hits += this.deflectBolts(reach + .3, half + .2);
    if (hits) { const wt = Math.sqrt(W.dmg); Touch.buzz(heavy ? 18 : 9); FX.hitStop((heavy ? .085 : .045) * wt); FX.shake((heavy ? .3 : .13) * wt); Lights.flash(this.x + Math.sin(this.yaw), 1.2, this.z + Math.cos(this.yaw), bc[0] / 7, bc[1] / 7, bc[2] / 7, 26, .12, 8); }
  }
  chargeImpact(reach, cp, bc) {
    const x = this.x, z = this.z;
    FX.shake(.3 + .35 * cp); FX.hitStop(.05 + .06 * cp); Touch.buzz(26); game.flash = Math.max(game.flash, .15 + .2 * cp);
    SFX.play('slam', x, z, .8 + .4 * cp, 1.1); SFX.play('swingBig', x, z, 1, .8);
    Tele.ring(x, z, reach, .35, bc[0] * .5, bc[1] * .5, bc[2] * .5);
    for (let i = 0; i < 28; i++) { const a = i / 28 * TAU; FX.sparkDir(x + Math.sin(a) * reach * .55, .3, z + Math.cos(a) * reach * .55, Math.sin(a), Math.cos(a), 2, bc[0], bc[1], bc[2], 9 + 5 * cp); }
    FX.puff(x, .15, z, 14 + 10 * cp, .25, 4 + 3 * cp, 1, .8); FX.burn(x, z, reach * .55);
    Lights.flash(x, 1.2, z, bc[0] / 6, bc[1] / 6, bc[2] / 6, 50 + 40 * cp, .3, 10 + 4 * cp);
  }
  deflectBolts(reach, half) {
    let n = 0;
    for (const p of deck.projectiles) {
      if (p.dead || p.team !== 1 || !p.deflectable) continue; const dx = p.x - this.x, dz = p.z - this.z, dd = Math.hypot(dx, dz);
      if (dd > reach || Math.abs(angDiff(this.yaw, Math.atan2(dx, dz))) > half) continue;
      p.deflect(this); n++; FX.spark(p.x, p.y, p.z, 10, 8, 7, 4, 6, .35, .1); FX.glow(p.x, p.y, p.z, 1.6, 6, 6, 5, .1); SFX.play('deflect', p.x, p.z, .8);
    }
    return n;
  }
  // Only direct strikes and bolts call this. Ground hazards bypass the shield.
  shieldHit(sx, sz, attacker, bolt) {
    if (this.state !== 'guard') return false;
    const dx = sx - this.x, dz = sz - this.z;
    if (dx * Math.sin(this.yaw) + dz * Math.cos(this.yaw) <= 0) return false;
    const perfect = this.parryTime > 0;
    const x = this.x + .52 * Math.sin(this.yaw), z = this.z + .52 * Math.cos(this.yaw);
    FX.spark(x, 1.1, z, perfect ? 16 : 6, 3, 6, 9, 4, .28, .075);
    SFX.play('deflect', x, z, perfect ? 1 : .55, perfect ? 1.2 : .8);
    Touch.buzz(perfect ? 28 : 12);
    if (perfect) {
      if (bolt) bolt.deflect(this);
      if (attacker && attacker !== deck.boss) {
        attacker.cancelTele(); attacker.state = 'stagger'; attacker.st = 0;
        const push = 6 / (Math.hypot(dx, dz) || 1);
        attacker.kx = dx * push; attacker.kz = dz * push;
      }
      FX.hitStop(.065); Lights.flash(x, 1.1, z, .35, .8, 1, 12, .18, 4);
      HUD.toast('PARRY', .65);
    } else if (bolt) bolt.dead = true;
    return true;
  }
  hurt(dmg, sx, sz, opts) {
    if (opts && opts.attacker && this.shieldHit(sx, sz, opts.attacker)) return false;
    if (this.dead || this.iT > 0 || this.state === 'ride' || game.state !== 'play') return false;
    this.hp -= dmg; Touch.buzz(45); this.iT = 1.1; this.flashV = 1; game.hurt = 1; FX.shake(.35); FX.hitStop(.07);
    const dx = this.x - sx, dz = this.z - sz, l = Math.hypot(dx, dz) || 1; this.kx = dx / l * 7; this.kz = dz / l * 7;
    FX.spark(this.x, 1.1, this.z, 12, 6, 1.2, .6, 5, .4, .1); SFX.play('hurt', this.x, this.z, .9);
    if (opts && opts.chill) this.chill = 2.2;
    if (this.hp <= 0) { this.hp = 0; this.die(); return true; }
    this.state = 'flinch'; this.st = 0; return true;
  }
  die() { this.dead = true; this.state = 'dead'; this.st = 0; SFX.play('fall', this.x, this.z, 1); FX.slowmo(.9, .35); FX.burst(this.x, 1, this.z, 20, 5, 2, .6, 4, .9, .14); onHeroFall(); }
  heal(n) { this.hp = Math.min(this.maxHp, this.hp + n); FX.burst(this.x, 1, this.z, 16, .6, 5, 1.6, 2.2, .8, .13); Lights.flash(this.x, 1.2, this.z, .3, 1, .5, 16, .35, 7); }
  // ---------------------------------------------------------------- per-frame
  update(dt, I) {
    this.reload = Math.max(0, this.reload - dt);
    if (I.storm && !this.dead) {
      if (!this.stormUnlocked) HUD.toast('FIND A WEAPON UPGRADE FIRST', 2);
      else {
        this.electric = !this.electric;
        this.applyUpgrades();
        HUD.toast(this.electric ? 'ELECTRIC ON' : 'ELECTRIC OFF', 1.4);
      }
    }
    this.holdT = I.attackHeld ? (this.holdT || 0) + dt : 0;
    this.st += dt; this.iT -= dt; this.dashCd -= dt; this.comboT -= dt; this.chill -= dt; this.mana = Math.min(this.manaMax, this.mana + dt * .3); this.flashV = Math.max(0, this.flashV - dt * 5);
    const slow = this.chill > 0 ? .6 : 1; let tvx = 0, tvz = 0, acc = 14; const ml = Math.hypot(I.mx, I.mz);
    this.parryCd = Math.max(0, this.parryCd - dt);
    this.parryTime = Math.max(0, this.parryTime - dt);
    if (this.state === 'guard' && (I.dash || (!I.guard && (!this.parryTime || I.attack || I.cast)))) {
      this.state = 'free'; this.st = 0;
    }
    if (this.state === 'free' && I.guard && !I.dash) {
      this.state = 'guard'; this.st = 0; this.parryTime = 0;
      if (ml > .05) this.yaw = Math.atan2(I.mx, I.mz);
    }
    if (this.state === 'guard') {
      if (I.raiseShield && !this.parryCd) { this.parryTime = .2; this.parryCd = .45; }
      if (ml > .05) this.yaw = angDamp(this.yaw, Math.atan2(I.mx, I.mz), 18, dt);
      tvx = I.mx * 1.9 * slow; tvz = I.mz * 1.9 * slow; acc = 24;
    } else if (this.state === 'free') {
      if (ml > .05) { const sp = 4.7 * slow * Math.min(1, ml); tvx = I.mx / ml * sp; tvz = I.mz / ml * sp; this.yaw = angDamp(this.yaw, I.face !== null && I.face !== undefined ? I.face : Math.atan2(I.mx, I.mz), 14, dt); }
      else if (I.face !== null && I.face !== undefined) this.yaw = angDamp(this.yaw, I.face, 12, dt);
      if (I.attackHeld && this.holdT > .3 && !I.dash) this.startCharge();
      else if (I.dash && this.dashCd <= 0) this.startDash(I.mx, I.mz); else if (I.deflect) this.startDeflect(I.face); else if (I.cast) this.startCast(I.castAim !== undefined && I.castAim !== null ? I.castAim : I.face); else if (I.attack) this.startAttack(I.aim);
      else if (I.shoot && !this.reload) this.startShot(I.mx, I.mz);
    } else if (this.state === 'shoot') {
      if (I.dash && this.dashCd <= 0) this.startDash(I.mx, I.mz);
      else {
        if (!this.fired && this.st >= .11) this.shoot();
        if (this.st >= .32) { this.state = 'free'; this.st = 0; }
      }
    } else if (this.state === 'attack') {
      const a = this.atk, [wind, act, rec] = this.atkT(a), T = wind + act + rec, t = this.st;
      const lunge = t < wind + act ? (a === 2 ? 5 : 2.4) * (1 - t / (wind + act) * .6) : 0; tvx = Math.sin(this.yaw) * lunge; tvz = Math.cos(this.yaw) * lunge; acc = 30;
      if (t < wind && I.aim !== null && I.aim !== undefined) this.yaw = angDamp(this.yaw, I.aim, 25, dt);
      if (!this.struck && t >= wind) { this.struck = true; this.strike(); }
      if (I.attack && t > wind * .5) this.queued = true;
      this.comboT = .5;
      if (t > wind + act + rec * .4) { if (I.dash && this.dashCd <= 0) this.startDash(I.mx, I.mz); else if (!this.chargedAtk && I.attackHeld && this.holdT > .3) this.startCharge(); else if (this.queued && a < 2 && !this.chargedAtk) this.startAttack(I.aim); }
      if (this.state === 'attack' && t >= T) { this.state = 'free'; this.st = 0; if (a === 2) this.comboT = 0; if (this.chargedAtk) { this.chargedAtk = 0; this.comboT = 0; } }
    } else if (this.state === 'charge') {
      // Hold to charge: slow walk, energy spirals into the blade; release to unleash.
      const was = this.charge; this.charge = Math.min(1, this.charge + dt / .85);
      if (ml > .05) { tvx = I.mx * 1.6 * slow; tvz = I.mz * 1.6 * slow; this.yaw = angDamp(this.yaw, Math.atan2(I.mx, I.mz), 10, dt); }
      acc = 20; const bc = this.electric ? STORM_COLOR : BLADE_LV[this.bladeLv].c;
      if (R() < dt * (20 + 50 * this.charge)) { const a = R(TAU), rr = R(1.1, 1.9); FX.add.spawn(this.x + Math.cos(a) * rr, R(.3, 1.6), this.z + Math.sin(a) * rr, -Math.cos(a) * rr * 2.6, R(-.3, .6), -Math.sin(a) * rr * 2.6, .38, R(.04, .08), bc[0], bc[1], bc[2], 0, 0); }
      if (was < 1 && this.charge >= 1) { SFX.play('unseal', this.x, this.z, .5, 1.8); FX.burst(this.x, 1.1, this.z, 22, bc[0], bc[1], bc[2], 4, .5, .12); Lights.flash(this.x, 1.4, this.z, bc[0] / 7, bc[1] / 7, bc[2] / 7, 30, .25, 7); Touch.buzz(12); }
      if (this.charge >= 1 && R() < dt * 10) FX.glow(this.x, .12, this.z, 1.6, bc[0] * .4, bc[1] * .4, bc[2] * .4, .14);
      if (I.dash && this.dashCd <= 0) { this.charge = 0; this.startDash(I.mx, I.mz); }
      else if (!I.attackHeld) { if (this.charge >= .3) this.startChargedAttack(I.aim); else { this.state = 'free'; this.st = 0; } this.charge = 0; }
    } else if (this.state === 'dash') {
      tvx = this.dashX * 15.5; tvz = this.dashZ * 15.5; acc = 80;
      if (R() < dt * 48) FX.glow(this.x - this.dashX * .55, .68 + RS(.16), this.z - this.dashZ * .55, .14, .55, 1.2, 2, .16);
      if (this.st >= DASH_DURATION) { this.state = 'free'; this.st = 0; }
    } else if (this.state === 'deflect') {
      if (this.st > .04 && this.st < .24) { if (this.deflectBolts(this.reach * .95, 1.9)) { FX.hitStop(.05); FX.shake(.12); } }
      if (this.st >= .3) { this.state = 'free'; this.st = 0; }
    } else if (this.state === 'cast') {
      if (!this.castDone && this.st >= .12) { this.castDone = true; this.castBolt(); }
      if (this.st < .12 && R() < .8) { const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw); FX.add.spawn(this.x + fx * .55 + RS(.15), 1.2 + RS(.15), this.z + fz * .55 + RS(.15), RS(.6), R(.2, .8), RS(.6), .2, .05, 3.5, 5.5, 9, 0, .5); if (R() < .5) { const hx = this.x + fx * .55, hz = this.z + fz * .55; Arcs.bolt(hx, 1.25, hz, hx + RS(.35), 1.25 + RS(.35), hz + RS(.35), 3, 5, 9, .12, 3); } }
      if (this.st >= .3) { this.state = 'free'; this.st = 0; }
    } else if (this.state === 'flinch') { if (this.st >= .26) { this.state = 'free'; this.st = 0; } }
    else if (this.state === 'rise') { if (this.st >= 1) { this.state = 'free'; this.st = 0; } }
    this.vx = damp(this.vx, tvx, acc, dt); this.vz = damp(this.vz, tvz, acc, dt); this.kx = damp(this.kx, 0, 7, dt); this.kz = damp(this.kz, 0, 7, dt);
    const mvx = this.vx + this.kx, mvz = this.vz + this.kz, dist = Math.hypot(mvx, mvz) * dt, steps = Math.max(1, Math.ceil(dist / .22)), ox = this.x, oz = this.z;
    if (this.state !== 'dead' && this.state !== 'ride' && this.state !== 'rest') for (let s = 0; s < steps; s++) { this.x += mvx * dt / steps; this.z += mvz * dt / steps; collideWorld(this, false); }
    this.speedNow = Math.hypot(this.x - ox, this.z - oz) / Math.max(dt, 1e-4);
    this.animate(dt);
  }
  animate(dt) {
    const b = this.rig.b, t = uTime.value, st = this.st, S = this.state;
    const sp = S === 'free' || S === 'guard' ? (HERO_TUNE.on && HERO_TUNE.speed >= 0 ? HERO_TUNE.speed : Math.min(this.speedNow, 6)) : 0; this.move = damp(this.move, sat(sp / 3.2), 12, dt); this.run = damp(this.run, sat((sp - 2.6) / 1.6), 8, dt);
    const m = this.move, run = this.run; this.ph += sp * dt * 2.35; const ph = this.ph, s1 = Math.sin(ph), c1 = Math.cos(ph);
    const stepN = Math.floor(ph / PI);
    if (stepN !== this.lastStep && m > .35) { this.lastStep = stepN; SFX.step(this.x, this.z); if (deck && deck.theme.water) { FX.spark(this.x, .2, this.z, 4, .5, .8, 1, 2, .4, .07, 9); } else if (R() < .5) FX.puff(this.x, .08, this.z, 1, .12, .7, .35, .5); }
    const A = (.5 + .35 * run) * m, Bk = (.9 + .5 * run) * m;
    let hipY = .92 - .04 * m + Math.abs(c1) * .06 * m, torX = .1 * m + .15 * run + Math.sin(t * 1.6) * .015, torY = 0, headX = -.08 * m, headY = (1 - m) * Math.sin(t * .6) * .25;
    const TS = HERO_TUNE.on && HERO_TUNE.stance;
    let aLx = (TS ? TS.aLx : -.94) + s1 * .2 * m, aLz = TS ? TS.aLz : -.24, fLx = TS ? TS.fLx : -1.2, aRx = (TS ? TS.aRx : -.27) - s1 * .3 * m, aRy = 0, aRz = TS ? TS.aRz : .63, fRx = (TS ? TS.fRx : -1.5) - Math.max(0, -s1) * .2 * m, blX = (TS ? TS.blX : .4) - .3 * m, blY = TS ? TS.blY : .32;
    if (TS) { hipY += TS.hipY - .92; torX += TS.torX; headX += TS.headX; headY += TS.headY; }   // sword hand held up by the chest, blade raised
    let lLx = -s1 * A, sLx = Math.max(0, c1) * Bk, lRx = s1 * A, sRx = Math.max(0, -c1) * Bk, bank = 0, skirtLift = 0, shieldYaw = TS ? TS.shieldYaw : 1.01, k = 18;
    if (S === 'attack') {
      // Three beats: coil back past the start of the arc, whip through with the torso leading the arm,
      // then overshoot and settle. The trail's tail chases the blade so the swoosh streams off and thins out.
      const a = this.atk, [wind, act, rec] = this.atkT(a), dir = Math.sign(this.arcTo - this.arcFrom) || 1, heavy = a === 2;
      const pw = sat(st / wind), pa = sat((st - wind) / act), pr = sat((st - wind - act) / rec);
      const coil = 1 - (1 - pw) * (1 - pw), whip = 1 - Math.pow(1 - pa, 3), lead = 1 - Math.pow(1 - sat(pa * 1.35), 3), settle = pr * pr * (3 - 2 * pr);
      const from = this.arcFrom * 1.15, over = this.arcTo + dir * (heavy ? .4 : .28);
      let phi, body;
      if (st < wind) { phi = lerp(this.arcFrom * .35, from, coil); body = phi; }
      else if (pa < 1) { phi = lerp(from, over, whip); body = lerp(from, over, lead); }
      else { phi = lerp(over, this.arcTo * .82, settle); body = phi; }
      const strike = st >= wind && pa < 1 ? Math.sin(PI * pa) : 0;
      aRx = (heavy ? -1.62 : -1.5) + .18 * coil * (st < wind ? 1 : 0) + strike * .12 + (pa >= 1 ? .35 * settle : 0);
      aRy = phi * .82; aRz = -.12 * coil * (st < wind ? 1 : 0); fRx = -.3 + .22 * whip - (st < wind ? .18 * coil : 0);
      blX = HPI + (st < wind ? -.25 * coil : .1 * strike); blY = phi * .15 + dir * (st < wind ? -.35 * coil : .45 * strike - .1 * settle);
      torY = body * (heavy ? .55 : .42); torX = .12 + (heavy ? .14 : .08) + .16 * strike - (st < wind ? .06 * coil : 0); headY = -torY * .35; headX = -.05;
      bank = -dir * (.1 * strike + (st < wind ? -.05 * coil : 0));
      // weight: the front foot plants on the swing, the back leg drives
      lLx = -.45 - .3 * strike - (heavy ? .15 : 0); sLx = .25 + .2 * strike; lRx = .4 + .22 * strike; sRx = .45 + .15 * strike;
      hipY = .86 - .05 * coil * (st < wind ? 1 : 0) - .06 * strike + .03 * settle; skirtLift = .1 + .18 * strike;
      aLx = -.55 - .25 * strike; aLz = .25;
      k = st < wind + act ? 70 : 26;
      const head = clamp(phi, -3.1, 3.1), span = (this.arcTo - this.arcFrom) * (heavy ? .75 : .62);
      const tailLag = st < wind ? 0 : pa < 1 ? span * sat(pa * 2.2) : span * (1 - settle);
      this.arcU.uHead.value = head; this.arcU.uTail.value = clamp(head - tailLag - dir * .001, -3.1, 3.1);
      this.arcA = st < wind ? 0 : pa < 1 ? 1 : 1 - settle * .85;
      this.spinY = 0; this.arc.rotation.y = 0;
      if (this.chargedAtk) {
        // Charged release: the whole body turns a full circle with the blade held out to the side.
        // The trail is counter-rotated so it stays put in the world and the spin draws a complete ring.
        const arm = 1.15, spin = st < wind ? -.35 * coil : pa < 1 ? lerp(-.35, TAU + .25, whip) : lerp(TAU + .25, TAU, settle);
        this.spinY = spin; phi = arm;
        aRy = arm * .82; aRx = -1.55 + .1 * strike; fRx = -.1; blX = HPI; blY = .2 + .3 * strike;
        torY = .25 - .2 * coil * (st < wind ? 1 : 0); torX = .18 + .12 * strike; headY = -.15; bank = -.16 * strike;
        lLx = -.35 - .2 * strike; lRx = .35 + .2 * strike; sLx = .3; sRx = .35; hipY = .82 - .06 * strike + .04 * settle; skirtLift = .2 + .5 * strike;
        const c = arm + PI - .06, local = clamp(arm + spin - c, -3.1, 3.1), lag = st < wind ? 0 : pa < 1 ? Math.min(TAU - .2, (spin + .35) * .85) : (TAU - .2) * (1 - settle);
        this.arc.rotation.y = -spin + c;
        this.arcU.uHead.value = local; this.arcU.uTail.value = clamp(local - lag - .001, -3.1, 3.1);
      }
    } else { this.arcA = Math.max(0, this.arcA - dt * 5); this.spinY = 0; }
    if (S === 'rest') {
      // Epilogue: sitting on the grass by the fire, knees up, arms loosely around them, breathing slowly.
      const br = Math.sin(t * 1.3);
      // sitting on a rock: thighs level, shins down, forearms resting on the knees
      hipY = .5; torX = .12 + br * .025; torY = .12; headX = .1 + Math.sin(t * .4) * .05; headY = .25 + Math.sin(t * .23) * .2;
      lLx = -1.5; sLx = 1.45; lRx = -1.35; sRx = 1.3; skirtLift = .9; bank = 0;
      aLx = -.55; aLz = .05; fLx = -.75; aRx = -.5 + br * .02; aRy = 0; aRz = -.05; fRx = -.8; blX = 0; blY = 0; k = 4;
    }
    if (S === 'charge') {
      // Coiled low with the blade drawn back over the trailing shoulder; trembles as the charge fills.
      const c = this.charge, shake = Math.sin(t * 61) * .035 * c;
      torY = -.62 - .12 * c; torX = .22 + .08 * c; headY = .3; headX = -.05; hipY = .8 - .05 * c;
      aRx = -1.25 - .2 * c + shake; aRy = -1.85; aRz = -.15; fRx = -.55; blX = HPI - .3; blY = -.45 + shake;
      aLx = -.9; aLz = .25; lLx = -.55; sLx = .45; lRx = .5; sRx = .55; skirtLift = .12; bank = .06 * c; k = 30;
    }
    if (S === 'dash') {
      // Compress, drive the shield forward, then reach for the ground.
      // Normal pose damping takes over on landing, even if an attack interrupts.
      const phase = sat(st / DASH_DURATION);
      const drive = Math.sin(PI * phase);
      const plant = sat((phase - .56) / .44);
      hipY = .69 + .15 * drive - .035 * plant;
      torX = .54 + .53 * drive - .19 * plant;
      torY = .18 + .32 * drive - .25 * plant;
      bank = .08 + .15 * drive;
      headX = -.76 * torX; headY = 0;
      // Brace the shield ahead of the shoulder and sweep the blade behind.
      aLx = -1.47 - .8 * drive; fLx = -.91 + .55 * drive;
      aLz = .22; shieldYaw = 1.05 - .22 * drive;
      aRx = .45 + .35 * drive; aRz = -.52; fRx = -.35 + .21 * drive;
      blX = 2.84 - torX - aRx - fRx; blY = .12;
      // Tuck the leading knee and extend the pushing leg through the stride.
      lLx = -.96 - .52 * drive + .14 * plant;
      sLx = 1.54 - .74 * plant;
      lRx = .08 + .94 * drive + .17 * plant;
      sRx = .86 - .55 * drive + .48 * plant;
      skirtLift = .18 + .54 * drive + .16 * plant;
      k = 78;
    }
    else if (S === 'ride' && Flow.phase && Stairs.group.visible) {
      // Alternate support feet. Each swinging boot clears the stair edge before dropping.
      const p = Stairs.progress, i = Math.floor(p), u = p - i;
      const body = clamp(p - .5, 0, Stairs.count);
      const swing = Math.sin(PI*u), stride = Math.sin(PI*p);
      hipY = .796 + .034 * swing;
      const leg = left => {
        const moving = (i % 2 === 0) === left;
        const from = clamp(i - 1, 0, Stairs.count), to = Math.min(i + 1, Stairs.count);
        const foot = moving ? lerp(from, to, easeInOut(u)) : Math.min(i, Stairs.count);
        const drop = (foot - body) * Stairs.rise;
        const forward = (foot - body) * Stairs.tread;
        const down = hipY - .105 + drop - (moving ? .135*swing : 0);
        const knee = 2 * Math.acos(clamp(Math.hypot(down,forward)/.82, 0, 1));
        return [-Math.atan2(forward,down) - knee*.5, knee];
      };
      [lLx,sLx] = leg(true); [lRx,sRx] = leg(false);
      torX = .09; torY = .1*stride; headX = .2; headY = 0;
      aLx = -.38 + .23*stride; aRx = -.27 - .27*stride; blX = 1.06;
      skirtLift = .14 + .07*swing; k = 92;
    }
    else if (S === 'shoot') {
      const recoil = st < .11 ? 0 : Math.exp(-22 * (st - .11));
      torX = .12 - recoil * .19; torY = -.22; headX = -.08; hipY = .83;
      aRx = -1.48 + recoil * .26; fRx = -.24; aRz = -.12;
      aLx = -.45; fLx = -.65; lLx = -.48; lRx = .43; sRx = .42; k = 44;
      this.crossbow.rotation.set(-torX - aRx - fRx + recoil * -.18, -torY, 0);
    }
    else if (S === 'cast') { aLx = -1.55; aLz = -.15; fLx = -.1; torY = -.35; torX = .15; aRx = -.1; k = 55; }
    else if (S === 'guard') {
      torY = .28; torX = .12; aLx = -1.32; aLz = .1; fLx = -.62;
      aRx = -.45; aRz = -.35; hipY -= .08; k = 40;
    }
    else if (S === 'deflect') { aLx = -1.25; aLz = -.25; fLx = -.7; aRx = -1.5; aRy = .55; fRx = -1; blX = HPI + .95; blY = -.9; torY = .3; k = 55; }
    else if (S === 'flinch') { torX = -.4; headX = -.35; aRx = .5; aRz = -.8; aLx = -1.1; k = 45; hipY = .86; }
    else if (S === 'dead' || S === 'rise') { const p = S === 'dead' ? sat(st / .9) : 1 - sat(st / .9), e = p * p * (3 - 2 * p); hipY = lerp(.92, .34, e); torX = e * 1.25; headX = e * .5; aLx = lerp(-.35, -.6, e); aRx = lerp(-.3, .3, e); lLx = -1.3 * e; sLx = 2.2 * e; lRx = -.2 * e; sRx = 1.6 * e; k = 30; }
    // Her proportions. Longer legs lift the hips in every standing pose; seated, the shins angle forward
    // so the feet still reach the ground; falling, the extra height fades as she drops.
    const PR = (HERO_TUNE.on && HERO_TUNE.props) || HERO_PROPS; this.applyProps(PR);
    const legX = (PR.legL - 1) * .86;
    if (S === 'rest') {
      // knees up just enough that the shins drop straight to the ground (the original pose when legL = 1)
      const L = .42 * PR.legL, th = Math.asin(clamp((L + .06 - hipY) / L, -1, 1)) + .05;
      lLx -= th; lRx -= th; sLx += th; sRx += th;
    }
    else if (S === 'dead' || S === 'rise') hipY += legX * clamp((hipY - .34) / .58, 0, 1);
    else hipY += legX;
    const f = 1 - Math.exp(-k * dt), L = (o, key, v) => { o.rotation[key] += (v - o.rotation[key]) * f; };
    b.hips.position.y += (hipY - b.hips.position.y) * f; L(b.torso, 'x', torX); L(b.torso, 'y', torY); L(b.head, 'x', headX); L(b.head, 'y', headY - torY * .6);
    // Counter the forearm bend so the painted quarters stay upright.
    L(b.torso, 'z', bank);
    L(b.shield, 'x', -aLx - fLx - (S === 'dash' ? torX : 0));
    L(b.shield, 'y', S === 'guard' ? 1.29 : shieldYaw);
    L(b.skirt, 'x', .12*m + skirtLift);
    L(b.skirt, 'z', .062*s1*m - bank);
    L(b.skirt, 'y', torY*.58 + .09*s1*m);
    L(b.armL, 'x', aLx); L(b.armL, 'z', aLz); L(b.foreL, 'x', fLx); L(b.armR, 'x', aRx); L(b.armR, 'y', aRy); L(b.armR, 'z', aRz); L(b.foreR, 'x', fRx); L(b.blade, 'x', blX); L(b.blade, 'y', blY);
    L(b.legL, 'z', -.263 + .2 * m); L(b.legR, 'z', .263 - .2 * m);
    L(b.legL, 'x', lLx); L(b.shinL, 'x', sLx); L(b.legR, 'x', lRx); L(b.shinR, 'x', sRx);
    this.arcU.uAlpha.value = this.arcA * .75;
    this.root.position.set(this.x, this.y, this.z); this.root.rotation.y = this.yaw + (this.spinY || 0); this.root.visible = !(this.iT > 0 && this.flashV > 0 && this.state !== 'dash' && !this.dead && Math.sin(t * 50) > .55);
    this.root.updateMatrixWorld(true);
    rigFlash(this.rig, this.flashV, 1, .25, .2);
    const ranged = S === 'shoot';
    this.crossbow.visible = ranged;
    b.blade.visible = !ranged && S !== 'rest'; b.shield.visible = S !== 'rest';
    if (this.electric && !this.dead && S !== 'rest') {
      const matrix = (ranged ? this.crossbow : b.blade).matrixWorld;
      const a = _v1.set(0, .025, .08).applyMatrix4(matrix);
      const tip = _v2.set(0, .025, ranged ? .72 : .15 + this.bladeMesh.scale.z).applyMatrix4(matrix);
      Arcs.bolt(a.x,a.y,a.z,tip.x,tip.y,tip.z, 1.5,5,12,.11);
      FX.glow(tip.x,tip.y,tip.z,.26,.25,1,4,.06);
    }
    // blade shimmer
    const hum = 1 + .1 * Math.sin(t * 43) + (S === 'attack' || S === 'deflect' ? .6 : 0); this.bladeSheath.scale.x = (1 + this.bladeLv * .2) * hum * (S === 'charge' ? 1 + 1.6 * this.charge : 1);
    if (S !== 'rest' && this.bladeLv >= 3 && R() < .5) { b.blade.getWorldPosition(_v1); const bc = this.electric ? STORM_COLOR : BLADE_LV[this.bladeLv].c; _v2.set(0, 0, R(.3, 1.2)).applyQuaternion(b.blade.getWorldQuaternion(_q1)); FX.add.spawn(_v1.x + _v2.x, _v1.y + _v2.y, _v1.z + _v2.z, RS(.2), R(.2, .7), RS(.2), R(.3, .6), .06, bc[0], bc[1], bc[2], -.4, 1); }
    // Place the light just outside the painted face, following the guard pose.
    lantern.position.set(-.26, 0, 0).applyMatrix4(b.shield.matrixWorld);
    let li = SHIELD_LV[this.shieldLv].i * (1 + .045 * Math.sin(t * 3));
    if (S === 'guard') li *= 1.15;
    if (S === 'dead') li *= lerp(1, .12, sat(st / 1)); else if (S === 'rise') li *= lerp(.12, 1.5, sat(st / .8));
    lantern.intensity = S === 'rest' ? 0 : li;
    this.cloak.visible = this.root.visible; this.simCloak(dt);
  }
}
let hero = null;
