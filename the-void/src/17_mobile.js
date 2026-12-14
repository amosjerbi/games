// =====================================================================================
//  TOUCH CONTROLS (portrait and landscape) and the responsive HUD
//  A floating stick appears under the left thumb; strike / dash / guard sit under the right.
//  Nothing shows until the screen is touched, and the autopilot resumes when the thumbs lift.
// =====================================================================================
const TOUCH_DEV = (navigator.maxTouchPoints || 0) > 0 && !!window.matchMedia && matchMedia('(pointer: coarse)').matches;
const Touch = {
  used: false, stickId: -1, ox: 0, oy: 0, sx: 0, sy: 0, atkIds: new Set(), atk: false, dash: false, guard: false, mag: false, last: 0, el: null, stick: null, knob: null,
  wake() { if (!this.used) { this.used = true; this.el.classList.add('on'); } this.last = performance.now(); this.el.classList.remove('idle'); },
  place() { this.stick.style.left = this.ox + 'px'; this.stick.style.top = this.oy + 'px'; },
  buzz(ms) { if (this.used && navigator.vibrate) { try { navigator.vibrate(ms); } catch (e) { } } },
  init() {
    this.el = document.getElementById('touch'); this.stick = document.getElementById('stick'); this.knob = document.getElementById('knob');
    const isT = e => e.pointerType === 'touch' || e.pointerType === 'pen', RAD = 52;
    window.addEventListener('pointerdown', e => {
      if (!isT(e)) return; this.wake(); if (e.target && e.target.closest && e.target.closest('.tb')) return;
      if (e.clientX < window.innerWidth * .5 && this.stickId < 0) { this.stickId = e.pointerId; this.ox = e.clientX; this.oy = e.clientY; this.sx = this.sy = 0; this.place(); this.stick.style.opacity = 1; this.knob.style.transform = 'translate(0px,0px)'; }
      else this.atkIds.add(e.pointerId);
    }, { passive: true });
    window.addEventListener('pointermove', e => {
      if (e.pointerId !== this.stickId) return; let dx = e.clientX - this.ox, dy = e.clientY - this.oy; const l = Math.hypot(dx, dy);
      if (l > RAD) { const k = 1 - RAD / l; this.ox += dx * k; this.oy += dy * k; dx *= RAD / l; dy *= RAD / l; this.place(); }      // the stick follows a thumb that drifts
      const m = Math.min(1, l / RAD), dead = l < 8; this.sx = dead ? 0 : dx / RAD; this.sy = dead ? 0 : -dy / RAD; this.knob.style.transform = 'translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px)'; this.last = performance.now();
    }, { passive: true });
    const up = e => { if (e.pointerId === this.stickId) { this.stickId = -1; this.sx = this.sy = 0; this.stick.style.opacity = 0; } this.atkIds.delete(e.pointerId); };
    window.addEventListener('pointerup', up, { passive: true }); window.addEventListener('pointercancel', up, { passive: true });
    for (const [id, key] of [['bAtk', 'atk'], ['bDash', 'dash'], ['bGuard', 'guard'], ['bMag', 'mag'], ['bShoot', 'shoot'], ['bStorm', 'storm']]) {
      const b = document.getElementById(id), off = () => { this[key] = false; b.classList.remove('down'); };
      b.addEventListener('pointerdown', e => { this.wake(); this[key] = true; if (key === 'shoot' || key === 'storm') Input.tap[key] = true; b.classList.add('down'); try { b.setPointerCapture(e.pointerId); } catch (x) { } e.preventDefault(); });
      b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('lostpointercapture', off);
    }
    // the page is the game: no scrolling, pinch-zoom, long-press menus or double-tap zoom
    const stop = e => { if (e.cancelable) e.preventDefault(); };
    for (const ev of ['touchstart', 'touchmove', 'gesturestart', 'gesturechange', 'contextmenu', 'dblclick']) document.addEventListener(ev, stop, { passive: false });
    for (const ev of ['pointerup', 'touchend']) window.addEventListener(ev, () => AudioSys.enable(), { passive: true });
  },
  poll() { if (this.used && performance.now() - this.last > 4500 && this.stickId < 0 && !this.atkIds.size) this.el.classList.add('idle'); return this.stickId >= 0 || this.atkIds.size > 0 || this.atk || this.dash || this.guard || this.mag; }
};
{
  const resize0 = HUD.resize;
  HUD.resize = function () {
    resize0.call(this); const cs = getComputedStyle(document.getElementById('safe')), k = this.w / Math.max(1, window.innerWidth), f = v => Math.ceil((parseFloat(v) || 0) * k);
    this.it = f(cs.paddingTop); this.ir = f(cs.paddingRight); this.ib = f(cs.paddingBottom); this.il = f(cs.paddingLeft); if (deck) deck.exploredDirty = true;
  };
  HUD.drawMap = function () {
    const d = deck, W = d.W, H = d.H, ms = this.w >= 760 ? 2 : 1; this.mapMs = ms; const mw = (W + H) * ms + 4, mh = Math.ceil((W + H) * ms / 2) + 4;
    if (this.map.width !== mw || this.map.height !== mh) { this.map.width = mw; this.map.height = mh; this.mapG = this.map.getContext('2d'); }
    const g = this.mapG; g.clearRect(0, 0, mw, mh); const ex = d.explored;
    for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) {
      const i = z * W + x; if (!ex[i]) continue; let col; const v = d.voidc[i];
      if (d.solid[i]) col = d.wallH[i] ? '#2a3040' : null; else if (d.doorAt[i]) col = d.doors[d.doorAt[i] - 1].locked ? '#c0392b' : '#c9a24b'; else if (v) col = v === 2 || v === 4 ? '#c8641e' : '#141926'; else col = d.region[i] === CORR ? '#566076' : '#7f8aa3';
      if (!col) continue; g.fillStyle = col; g.fillRect((x - z + H) * ms, Math.floor((x + z) * ms / 2), 2 * ms, ms);
    }
    d.exploredDirty = false;
  };
  // Keep the route on the deck so a descent discards all cached waypoints.
  HUD.compass = function (d, h, cx, cy) {
    if (h.dead || game.state !== 'play') return;
    const boss = d.boss && d.boss.alive, exit = h.hasKey;
    const goal = boss ? d.boss : exit ? d : d.pickups.find(p => p.kind === 'key' && !p.dead);
    if (!goal) return;
    const tx = exit ? d.exitX : goal.x, tz = exit ? d.exitZ : goal.z;
    const cell = cellOf(h.z) * d.W + cellOf(h.x);
    let route = d.compassRoute;
    if (!route || route.goal !== goal || route.cell !== cell || game.t >= route.refresh) {
      route = d.compassRoute = { cell, goal, refresh: game.t + .35,
        points: Nav.path(h.x, h.z, tx, tz, exit) };
    }
    // Aim along the corridor, turning at corners instead of pointing through walls.
    const pts = route.points;
    let dx = tx - h.x, dz = tz - h.z;
    if (pts && pts.length > 1 && (pts.length > 5 || !Nav.clear(h.x, h.z, tx, tz, exit))) {
      let i = Math.min(5, pts.length - 1);
      while (i > 1 && !Nav.clear(h.x, h.z, pts[i].x, pts[i].z, exit)) i--;
      dx = pts[i].x - h.x; dz = pts[i].z - h.z;
    }
    const angle = Math.atan2(dx * CAM.right.x + dz * CAM.right.z, dx * CAM.up.x + dz * CAM.up.z);
    const g = this.g, color = boss ? '#ff8976' : exit ? '#83f3ef' : '#ffda86';
    const label = boss ? 'BOSS' : exit ? 'EXIT' : 'KEY';
    g.save(); g.translate(cx, cy);
    g.beginPath(); g.arc(0, 0, 16, 0, TAU); g.fillStyle = '#070912de'; g.fill();
    g.strokeStyle = '#9a8260'; g.lineWidth = 1; g.stroke();
    for (let i = 0; i < 16; i++) {
      g.fillStyle = i % 4 ? '#8b7658' : '#f7dfab';
      g.fillRect(-.5, -15, 1, i % 4 ? 1 : 3); g.rotate(TAU / 16);
    }
    g.rotate(angle);
    g.fillStyle = color; g.beginPath(); g.moveTo(0, -12); g.lineTo(6, 7);
    g.lineTo(0, 3); g.lineTo(-6, 7); g.closePath(); g.fill();
    g.fillStyle = '#493629'; g.fillRect(-1, -1, 2, 2); g.restore();
    drawTextShadow(g, label, cx, cy + 20, color, 1, 1);
  };
  HUD.draw = function (raw) {
    const g = this.g, w = this.w, h = this.h; if (!g) return; this.t += raw; g.clearRect(0, 0, w, h); g.globalAlpha = 1;
    const amber = '#ffb347', bone = '#e6dcc6', dim = '#b6ad96', acc = this.accent, compact = w < 330, touch = Touch.used || TOUCH_DEV;
    const L = 8 + (this.il | 0), T = 8 + (this.it | 0), RR = w - 8 - (this.ir | 0), BB = h - 8 - (this.ib | 0);
    if (Epi.portal && Epi.portal.entered >= 0) {
      // stepping through the window: the world washes out to white
      g.globalAlpha = sat((Epi.portal.t - Epi.portal.entered) / .8); g.fillStyle = '#fbfaf6'; g.fillRect(0, 0, w, h); g.globalAlpha = 1; return;
    }
    if (Epi.portal && Epi.portal.entered < 0 && Epi.portal.t > .3 && Epi.portal.t < 2.1) {
      // a startled "!" pops up above her as the portal opens
      const pt = Epi.portal.t - .3, al = sat((2.1 - Epi.portal.t) / .25);
      worldToScreen(hero.x, hero.y + 2.15, hero.z, _v1);
      const x = Math.round(_v1.x * w), y = Math.round((1 - _v1.y) * h) - Math.round(Math.sin(Math.min(pt, .35) / .35 * PI) * 7), sc = 2;
      const bw = 6 * sc + 6, bh = 7 * sc + 6;
      g.globalAlpha = al; g.fillStyle = '#1a1206'; g.fillRect(x - bw / 2 - 1, y - bh - 1, bw + 2, bh + 2);
      g.fillStyle = '#fff3d6'; g.fillRect(x - bw / 2, y - bh, bw, bh); g.fillRect(x - 2, y, 4, 2); g.fillRect(x - 1, y + 2, 2, 2);
      g.fillStyle = '#e8402a'; g.fillRect(x - sc, y - bh + 3, sc * 2, sc * 4); g.fillRect(x - sc, y - bh + 3 + sc * 5, sc * 2, sc * 2 - 1);
      g.globalAlpha = 1;
    }
    if (game.state === 'epilogue' || (game.state === 'victory' && Epi.on)) {
      // white hold with a quiet line in small letters, then the meadow fades in
      const et = Epi.t, wa = 1 - sat((et - 3.4) / 1.6);
      if (wa > 0) {
        g.globalAlpha = wa; g.fillStyle = '#fbfaf6'; g.fillRect(0, 0, w, h);
        g.globalAlpha = sat((et - .5) / .7) * sat((3.2 - et) / .6); if (g.globalAlpha > 0) drawText(g, 'YOU DEFEATED THE VOID', w / 2, Math.round(h / 2 - 3), '#5a5368', 1, 1);
      }
      g.globalAlpha = 1;
      if (game.state === 'victory') {
        // a small run summary tucked into the bottom-right corner
        const a = sat(game.winT * 1.5), gold = '#ffe6a5', bw = 122, bh = 76, x0 = RR - bw, y0 = BB - bh;
        g.globalAlpha = a * .78; g.fillStyle = '#091b28'; g.fillRect(x0, y0, bw, bh); g.globalAlpha = a;
        g.fillStyle = gold; g.fillRect(x0, y0, bw, 1); g.fillRect(x0, y0 + bh - 1, bw, 1); g.fillRect(x0, y0, 1, bh); g.fillRect(x0 + bw - 1, y0, 1, bh);
        drawTextShadow(g, 'WELL DONE!', x0 + bw / 2, y0 + 6, gold, 1, 1);
        const secs = Math.floor(game.runT), time = Math.floor(secs / 60) + ':' + pad(secs % 60, 2);
        [['DEPTHS', String(FINAL_DEPTH)], ['FOES SLAIN', String(game.slain)], ['CREDITS', String(hero.credits)], ['TIME', time]]
          .forEach(([k, v], i) => { const y = y0 + 20 + i * 10; drawTextShadow(g, k, x0 + 7, y, dim, 1); drawTextShadow(g, v, x0 + bw - 7, y, bone, 1, 2); });
        if (game.winT > 1.5 && Math.sin(this.t * 4) > -.3) drawTextShadow(g, touch ? 'TAP TO PLAY AGAIN' : 'ENTER TO PLAY AGAIN', x0 + bw / 2, y0 + bh - 11, amber, 1, 1);
        g.globalAlpha = 1;
      }
      return;
    }
    if (game.state === 'victory') {
      // Keep the camp visible below the run summary.
      const a = sat(game.winT * 1.4), cy = Math.round(h * .215), gold = '#ffe6a5';
      const rw = Math.min(w - 16, 248), left = Math.round((w-rw)/2);
      g.globalAlpha = a * .78; g.fillStyle = '#091b28'; g.fillRect(left,cy-52,rw,104);
      g.globalAlpha = a;
      g.fillStyle = gold;
      for (const side of [-1,1]) {
        g.fillRect(left,cy+side*52,rw,1);
        g.fillRect(left+rw/2-2,cy+side*52-1,5,3);
      }
      const head = 'WELL DONE!', big = textW(head, 3) < rw - 8 ? 3 : 2;
      drawTextShadow(g, head, w / 2, cy - 43, gold, big, 1);
      drawTextShadow(g, 'YOU DEFEATED THE VOID', w / 2, cy - 15, '#a6dfef', 1, 1);
      const secs = Math.floor(game.runT), time = Math.floor(secs / 60) + ':' + pad(secs % 60, 2);
      const rows = [['DEPTHS CLEARED', String(FINAL_DEPTH)], ['FOES SLAIN', String(game.slain)], ['CREDITS', String(hero.credits)], ['TIME', time]];
      rows.forEach(([k, v], i) => { const y = cy + 2 + i * 11; drawTextShadow(g, k, w / 2 - 6, y, bone, 1, 2); drawTextShadow(g, v, w / 2 + 6, y, bone, 1); });
      if (game.winT > 1.5 && Math.sin(this.t * 4) > -.3) drawTextShadow(g, touch ? 'TAP TO PLAY AGAIN' : 'PRESS ENTER TO PLAY AGAIN', w / 2, BB - 14, gold, 1, 1);
      g.globalAlpha = 1;
      return;
    }
    if (game.state === 'ride') {
      const c = this.card;
      if (c && Flow.phase) {
        g.globalAlpha = sat((Flow.rideT-.28)*2) * game.fade;
        drawTextShadow(g, c.big, w/2, T+5, bone, 1, 1);
        drawTextShadow(g, c.name, w/2, T+18, acc, textW(c.name,2) < w-20 ? 2 : 1, 1);
        if (c.sub && textW(c.sub,1) < w-12) drawTextShadow(g,c.sub,w/2,BB-6,dim,1,1);
        if (c.extra) drawTextShadow(g,c.extra,w/2,BB-15,amber,1,1);
        g.globalAlpha = 1;
      }
      return;
    }
    if (hero) {
      const hr = hero, d = deck;
      const healthRed = '#a2303a';
      const meter = (x, y, width, amount, color, pointer = false) => {
        g.fillStyle = '#967d66';
        g.fillRect(x, y, width, 5);
        if (pointer) {
          const center = x + Math.floor(width / 2);
          g.fillRect(center - 2, y + 5, 5, 1);
          g.fillRect(center - 1, y + 6, 3, 1);
        }
        g.fillStyle = '#130d12';
        g.fillRect(x + 1, y + 1, width - 2, 3);
        g.fillStyle = color;
        g.fillRect(x + 2, y + 2, Math.ceil((width - 4) * sat(amount)), 2);
      };
      meter(L, T, compact ? 51 : 72, hr.hp / hr.maxHp, hr.hp <= 2 ? '#ff3844' : healthRed);
      meter(L, T + 10, compact ? 58 : 81, hr.mana / hr.manaMax, '#609b62');
      if (!compact) {
        drawTextShadow(g, hr.reload > 0 ? 'RELOADING' : 'CROSSBOW', L, T + 53, hr.reload > 0 ? dim : bone, 1);
        if (hr.stormUnlocked) drawTextShadow(g, hr.electric ? 'ELECTRIC ON' : 'ELECTRIC OFF', L, T + 62, hr.electric ? '#89d8ff' : dim, 1);
      }
      if (hr.hasKey) { const x = L + 2, y = T + 24; g.fillStyle = acc; g.fillRect(x, y, 4, 4); g.fillStyle = '#04050a'; g.fillRect(x + 1, y + 1, 2, 2); g.fillStyle = acc; g.fillRect(x + 4, y + 1, 6, 2); g.fillRect(x + 7, y + 3, 1, 2); g.fillRect(x + 9, y + 3, 1, 2); }
      if (!compact) { drawTextShadow(g, hr.wpn.name + ' ' + '*'.repeat(hr.wpn.pw), L, T + 35, dim, 1); drawTextShadow(g, SHIELD_LV[hr.shieldLv].name, L, T + 44, dim, 1); }
      if (d) {
        const th = d.theme;
        // The compass stays fixed at top centre; the right-hand labels shorten rather than run into it.
        const cx = Math.round(w / 2), room = RR - cx - 22;
        this.compass(d, hr, cx, T + 17);
        const title = th.nordic ? th.name : pad(d.depth, 2) + ' ' + th.name;
        const goal = game.won ? 'THE VOID IS SILENCED' : d.boss && d.boss.alive ? 'DEFEAT THE GUARDIAN' : hr.hasKey ? (dist2(hr.x, hr.z, d.exitX, d.exitZ) < 49 ? 'TAKE THE STAIRS' : 'REACH THE EXIT') : th.nordic ? 'FIND THE RUNE KEY' : 'FIND THE COMMAND KEY';
        drawTextShadow(g, textW(title) > room ? 'DECK ' + pad(d.depth, 2) : title, RR, T, '#f3d893', 1, 2);
        drawTextShadow(g, textW(goal) > room ? (hr.hasKey ? 'DESCEND' : d.boss && d.boss.alive ? 'DEFEAT BOSS' : 'FIND KEY') : goal, RR, T + 12, bone, 1, 2);
        for (const enemy of d.monsters) {
          if (!enemy.alive || !enemy.aware || !enemy.root.visible || enemy.sub) continue;
          worldToScreen(enemy.x, enemy.y + (d.theme.nordic ? (enemy.kind === 'captain' ? 2.6 : 2.3) : 2.1) * enemy.scale, enemy.z, _v1);
          const x = Math.round(_v1.x * w), y = Math.round((1 - _v1.y) * h) - 7;
          if (y < T + 24 || y > BB - 25 || x < 28 || x > w - 22) continue;
          meter(x - 19, y, 38, enemy.hp / enemy.maxHp, enemy.elite ? amber : healthRed, true);
          drawTextShadow(g, String(d.depth), x - 22, y - 1, bone, 1, 2);
        }
        // minimap: a window on the explored deck, centred on the knight
        if (d.exploredDirty) this.drawMap();
        const mw = compact ? 52 : (w >= 760 ? 94 : 72), mh = Math.round(mw * .58), mx = touch ? RR - mw : L, my = touch ? T + 30 : BB - mh - 32, hp = this.mapPt(hr.x, hr.z), ox = Math.round(hp[0] - mw / 2), oy = Math.round(hp[1] - mh / 2);
        g.globalAlpha = .13; g.fillStyle = '#05060b'; g.fillRect(mx - 2, my - 2, mw + 4, mh + 4); g.globalAlpha = 1;
        g.save(); g.beginPath(); g.rect(mx, my, mw, mh); g.clip(); g.drawImage(this.map, mx - ox, my - oy); g.restore();

        const blink = Math.sin(this.t * 8) > 0, dot = (wx, wz, col, s = 2) => { const p = this.mapPt(wx, wz); g.fillStyle = col; g.fillRect(Math.round(clamp(mx + p[0] - ox, mx, mx + mw - s) - s / 2 + 1), Math.round(clamp(my + p[1] - oy, my + 1, my + mh - s)), s, s); };
        const lr = d.rooms[d.L.lift]; if (lr.seen || hr.hasKey) dot(d.exitX, d.exitZ, acc, 3);
        if (d.keyPos && !hr.hasKey && d.rooms[d.L.keyRoom] && d.rooms[d.L.keyRoom].seen && blink) dot(d.keyPos.x, d.keyPos.z, '#ffe08a', 3);
        if (d.boss && d.boss.alive && d.boss.seen) dot(d.boss.x, d.boss.z, '#ff4d3a', 3);
        for (const p of d.pickups) if (p.kind === 'relic' && !p.dead && Brain.known(p.x, p.z)) dot(p.x, p.z, '#8fd6ff', 2);
        dot(hr.x, hr.z, blink ? '#ffffff' : amber, 3);
        drawTextShadow(g, 'CR ' + pad(hr.credits, 5), RR, T + (touch ? mh + 36 : 27), dim, 1, 2);
        if (!compact) drawTextShadow(g, 'SLAIN ' + pad(game.slain, 4), RR, T + (touch ? mh + 46 : 37), dim, 1, 2);
        const b = d.boss;
        if (b && b.alive && b.state !== 'dormant') {
          const bw = Math.min(260, Math.round(w * (compact ? .8 : .5))), bx = Math.round((w - bw) / 2), by = touch ? T + (compact ? 104 : 60) : BB - 32;
          if (!this.bcard || w < 420 || touch) drawTextShadow(g, b.def.name, w / 2, by - 11, b.rage ? '#ff5a3c' : bone, 1, 1);
          g.fillStyle = '#05060b'; g.fillRect(bx - 2, by - 2, bw + 4, 9); g.fillStyle = '#3a1512'; g.fillRect(bx, by, bw, 5); g.fillStyle = b.flash > .5 ? '#ffffff' : (b.rage ? '#ff5a3c' : '#d6402b'); g.fillRect(bx, by, Math.round(bw * b.hp / b.maxHp), 5); g.fillStyle = '#c9a24b'; g.fillRect(bx - 2, by - 2, 2, 9); g.fillRect(bx + bw, by - 2, 2, 9); g.fillRect(bx + Math.round(bw / 2), by - 1, 1, 7);
        }
      }
      const manual = game.real < game.manualUntil && game.manualUntil > 2;
      if (touch) { if (!manual) drawTextShadow(g, compact ? 'TOUCH TO TAKE OVER' : 'AUTOPILOT - TOUCH TO TAKE OVER', w / 2, BB - 6, dim, 1, 1); }
      else { drawTextShadow(g, manual ? (hr.state === 'charge' ? (hr.charge >= 1 ? 'FULLY CHARGED - RELEASE!' : 'CHARGING...') : hr.state === 'guard' ? (hr.parryTime > 0 ? 'PARRY' : 'BLOCKING') : 'E BLOCK / PARRY   C SHOOT   V ELECTRIC') : 'AUTOPILOT', L, BB - 14, manual ? (hr.state === 'charge' && hr.charge >= 1 ? '#bfe3ff' : amber) : dim, 1); drawTextShadow(g, manual ? (compact ? 'WASD SPACE E F SHIFT C V' : 'WASD MOVE  SPACE STRIKE / HOLD  F SPELL  SHIFT DASH') : 'WASD OR ARROWS TO TAKE OVER', L, BB - 4, dim, 1); }
      let ty = touch ? Math.round(h * .62) : BB - 54;
      for (let i = this.toasts.length - 1; i >= 0; i--) { const t = this.toasts[i]; t.t += raw; if (t.t > t.dur) { this.toasts.splice(i, 1); continue; } g.globalAlpha = sat(Math.min(t.t / .15, (t.dur - t.t) / .4)); const tw = textW(t.text) + 16; g.fillStyle = '#050407e0'; g.fillRect(Math.round((w - tw) / 2), ty - 4, tw, 15); drawTextShadow(g, t.text, w / 2, ty, i === this.toasts.length - 1 ? bone : dim, 1, 1); ty -= 16; }
      g.globalAlpha = 1;
      if (hr.dead) { this.fell += raw; g.globalAlpha = sat(this.fell / .6); drawTextShadow(g, compact ? 'THE KNIGHT FALLS' : 'THE STAR-KNIGHT FALLS', w / 2, h * .4, '#ff5a3c', 2, 1); drawTextShadow(g, 'THE SHIELD WILL SHINE AGAIN', w / 2, h * .4 + 22, dim, 1, 1); g.globalAlpha = 1; } else this.fell = 0;
      const bc = this.bcard;
      if (bc) { bc.t += raw; const a = sat(Math.min(bc.t / .3, (bc.dur - bc.t) / .6)); if (bc.t > bc.dur) this.bcard = null; else if (w >= 420 && !touch) { g.globalAlpha = a; const by = T + 7, s = textW(bc.name, 2) < w - 275 ? 2 : 1, hw = Math.min(110, w / 2 - 132); g.fillStyle = '#ff5a3c'; g.fillRect(w / 2 - hw, by - 6, hw * 2, 1); drawTextShadow(g, bc.name, w / 2, by, bone, s, 1); if (textW(bc.sub, 1) <= w - 260) drawTextShadow(g, bc.sub, w / 2, by + s * 7 + 6, '#ff8a6a', 1, 1); g.globalAlpha = 1; } }
    }
    const sx = touch ? w / 2 : RR, sa = touch ? 1 : 2, sy = touch ? BB - 18 : (w < 460 ? BB - 26 : BB - 4);
    if (this.sndHint) { g.globalAlpha = .8 + .2 * Math.sin(this.t * 2.2); drawTextShadow(g, touch ? 'TAP FOR SOUND' : 'CLICK FOR SOUND', sx, sy, '#e0c88c', 1, sa); g.globalAlpha = 1; }
    else if (this.sndT > 0) { this.sndT -= raw; g.globalAlpha = sat(this.sndT); drawTextShadow(g, touch ? 'SOUND ON' : 'SOUND ON - M MUTES', sx, sy, '#e0c88c', 1, sa); g.globalAlpha = 1; }
  };
}
