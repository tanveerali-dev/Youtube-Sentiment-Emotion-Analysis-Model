// Three animated mascots (Negative, Neutral, Positive) drawn with three.js.
// Ported from the standalone hero demo into a function that can be started and stopped from React.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

/* ------------------------------------------------------------------ helpers */
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const win = (t, period, a, b, f) => { const x = t % period; return smooth(a, a + f, x) * (1 - smooth(b - f, b, x)); };

// Textures are drawn on small canvases, so they are created when the scene starts (not when the file loads).
const tex = {};
function canvasTex(size, draw) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function radialTex(hex, stops = [1, 0], mid = .35) {
  return canvasTex(128, (g, s) => {
    const col = new THREE.Color(hex), r = Math.round(col.r * 255), gr = Math.round(col.g * 255), b = Math.round(col.b * 255);
    const grd = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    grd.addColorStop(0, `rgba(${r},${gr},${b},${stops[0]})`);
    grd.addColorStop(.5, `rgba(${r},${gr},${b},${stops[0] * mid})`);
    grd.addColorStop(1, `rgba(${r},${gr},${b},${stops[1]})`);
    g.fillStyle = grd; g.fillRect(0, 0, s, s);
  });
}
function initTextures() {
  if (tex.star) return;
  tex.star = canvasTex(128, (g) => {
    g.shadowColor = '#fff'; g.shadowBlur = 10; g.fillStyle = '#fff'; g.beginPath();
    g.moveTo(64, 8); g.quadraticCurveTo(64, 64, 120, 64); g.quadraticCurveTo(64, 64, 64, 120);
    g.quadraticCurveTo(64, 64, 8, 64); g.quadraticCurveTo(64, 64, 64, 8); g.fill();
  });
  tex.anger = canvasTex(128, (g) => {
    g.translate(64, 64); g.strokeStyle = '#ff3b30'; g.lineWidth = 13; g.lineCap = 'round';
    for (let i = 0; i < 4; i++) { g.rotate(Math.PI / 2); g.beginPath(); g.arc(30, -30, 26, Math.PI * .5, Math.PI, false); g.stroke(); }
  });
  tex.dot = canvasTex(64, (g, s) => {
    const grd = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    grd.addColorStop(0, 'rgba(255,255,255,1)'); grd.addColorStop(.4, 'rgba(255,255,255,.6)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd; g.fillRect(0, 0, s, s);
  });
}

/* sphere with a soft top-to-bottom vertex-colour gradient (gives a painted look) */
function gradSphere(r, top, bottom, ws = 48, hs = 32) {
  const g = new THREE.SphereGeometry(r, ws, hs);
  const pos = g.attributes.position, col = new Float32Array(pos.count * 3);
  const ct = new THREE.Color(top), cb = new THREE.Color(bottom), c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const k = clamp((pos.getY(i) / r + 1) / 2, 0, 1);
    c.copy(cb).lerp(ct, k); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}
const skinMat = (tint) => new THREE.MeshPhysicalMaterial({
  vertexColors: true, roughness: .4, clearcoat: .55, clearcoatRoughness: .32,
  sheen: .7, sheenRoughness: .55, sheenColor: new THREE.Color(tint),
});
const solid = (color, rough = .4, clear = .4) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, clearcoat: clear, clearcoatRoughness: .35 });
const sph = (r, w = 24, h = 16) => new THREE.SphereGeometry(r, w, h);

const M = {
  eyeDark: new THREE.MeshPhysicalMaterial({ color: 0x1d1530, roughness: .12, clearcoat: 1, clearcoatRoughness: .05 }),
  pupil: new THREE.MeshPhysicalMaterial({ color: 0x0a0612, roughness: .1, clearcoat: 1 }),
  white: new THREE.MeshBasicMaterial({ color: 0xffffff }),
  mouth: new THREE.MeshPhysicalMaterial({ color: 0x5c1a2e, roughness: .35, clearcoat: .6, side: THREE.DoubleSide }),
  tongue: new THREE.MeshPhysicalMaterial({ color: 0xff7c9c, roughness: .4, clearcoat: .5 }),
  line: new THREE.MeshStandardMaterial({ color: 0x5a2f3a, roughness: .5 }),
  inner: new THREE.MeshStandardMaterial({ color: 0xffb3c6, roughness: .6 }),
};
const blushMat = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false });

/* ----------------------------------------------------------- character builder */
const HA = .88 * 1.1, HB = .88 * .96, HC = .88; // head ellipsoid semi-axes
function placeOnHead(obj, x, y, zOff = 0) {
  const v = Math.max(.02, 1 - (x / HA) ** 2 - (y / HB) ** 2);
  const z = HC * Math.sqrt(v);
  const nx = x / (HA * HA), ny = y / (HB * HB), nz = z / (HC * HC);
  obj.rotation.set(-Math.atan2(ny, Math.hypot(nx, nz)), Math.atan2(nx, nz), 0, 'YXZ');
  obj.position.set(x, y, z);
  obj.translateZ(zOff);
}

function makeChar(cfg) {
  const kind = cfg.kind;
  const root = new THREE.Group();
  const rig = new THREE.Group(); root.add(rig);
  const body = new THREE.Group(); rig.add(body); // squash and stretch pivot (at the ground)

  const torso = new THREE.Mesh(gradSphere(.62, cfg.bodyTop, cfg.bodyBot), skinMat(cfg.belly));
  torso.scale.set(1, .92, .9); torso.position.y = .62; body.add(torso);
  const belly = new THREE.Mesh(sph(.36, 32, 24), solid(cfg.belly, .5, .3));
  belly.scale.set(1, 1.1, .3); belly.position.set(0, .6, .5); body.add(belly);

  const neck = new THREE.Group(); neck.position.y = 1.0; body.add(neck);
  const headC = new THREE.Group(); headC.position.y = .62; neck.add(headC);
  const head = new THREE.Mesh(gradSphere(.88, cfg.headTop, cfg.headBot, 64, 40), skinMat(cfg.belly));
  head.scale.set(1.1, .96, 1); headC.add(head);

  /* eyes */
  const eyes = [];
  [-1, 1].forEach((s) => {
    const g = new THREE.Group(); placeOnHead(g, s * cfg.eyeX, cfg.eyeY, 0); headC.add(g);
    const base = new THREE.Mesh(sph(.2, 32, 24), M.eyeDark); base.scale.set(.88, 1.08, .5); g.add(base);
    const look = new THREE.Group(); g.add(look);
    const iris = new THREE.Mesh(sph(.15, 32, 24), solid(cfg.iris, .2, 1)); iris.scale.set(.92, 1.05, .4); iris.position.z = .06; look.add(iris);
    const pupil = new THREE.Mesh(sph(.09, 24, 16), M.pupil); pupil.scale.set(.9, 1, .4); pupil.position.z = .09; look.add(pupil);
    const h1 = new THREE.Mesh(sph(.05, 16, 12), M.white); h1.position.set(-.06, cfg.hlY + .06, .14); g.add(h1);
    const h2 = new THREE.Mesh(sph(.025, 12, 8), M.white); h2.position.set(.06, cfg.hlY - .07, .13); g.add(h2);
    let spark = null;
    if (cfg.sparkle) {
      spark = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex.star, transparent: true, depthWrite: false }));
      spark.position.set(.07, cfg.hlY + .09, .17); spark.scale.setScalar(.1); g.add(spark);
      const h3 = new THREE.Mesh(sph(.03, 12, 8), M.white); h3.position.set(-.09, cfg.hlY - .03, .13); g.add(h3);
    }
    if (cfg.lid) {
      const lidPivot = new THREE.Group(); lidPivot.rotation.z = s * cfg.lid.tilt; g.add(lidPivot);
      const lid = new THREE.Mesh(sph(.235, 28, 16), solid(cfg.headMid, .4, .4));
      lid.scale.set(1.0, .6, .6); lid.position.set(0, cfg.lid.y, .03); lidPivot.add(lid);
    }
    g.scale.setScalar(cfg.eyeScale);
    eyes.push({ g, look, spark, side: s });
  });

  /* eyebrows */
  const brows = [];
  const browMat = solid(cfg.brow, .5, .2);
  [-1, 1].forEach((s) => {
    const g = new THREE.Group(); placeOnHead(g, s * (cfg.eyeX + .01), cfg.browY, cfg.browZ); headC.add(g);
    const tilt = new THREE.Group(); g.add(tilt);
    const m = new THREE.Mesh(new THREE.CapsuleGeometry(.036, .2, 6, 14), browMat); m.rotation.z = Math.PI / 2; tilt.add(m);
    brows.push({ tilt, side: s });
  });

  /* cheeks (blush; puffed for the grumpy one) */
  const cheeks = [];
  [-1, 1].forEach((s) => {
    const g = new THREE.Group(); placeOnHead(g, s * .62, -.3, 0); headC.add(g);
    if (kind === 'neg') {
      const puff = new THREE.Mesh(sph(.2, 28, 20), solid(cfg.headMid, .4, .4)); puff.scale.set(1.05, .9, .85); g.add(puff);
      const bl = new THREE.Mesh(sph(.14, 20, 12), blushMat(0xff3d55, .5)); bl.scale.set(1, .65, .12); bl.position.z = .15; g.add(bl);
    } else {
      const bl = new THREE.Mesh(sph(.16, 24, 12), blushMat(0xff7d9a, kind === 'pos' ? .62 : .5)); bl.scale.set(1, .65, .15); g.add(bl);
    }
    cheeks.push(g);
  });

  /* mouth */
  const mouth = new THREE.Group(); headC.add(mouth);
  if (kind === 'pos') {
    placeOnHead(mouth, 0, -.34, 0);
    const shell = new THREE.Mesh(new THREE.SphereGeometry(.2, 32, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), M.mouth);
    shell.scale.set(1.2, .95, .5); mouth.add(shell);
    const tongue = new THREE.Mesh(sph(.08, 20, 12), M.tongue); tongue.scale.set(1.2, .75, .8); tongue.position.set(0, -.12, .05); mouth.add(tongue);
  } else if (kind === 'neu') {
    placeOnHead(mouth, 0, -.33, 0.01);
    const a = new THREE.Mesh(new THREE.TorusGeometry(.085, .017, 10, 32, Math.PI * .8), M.line); a.rotation.z = Math.PI * 1.1; mouth.add(a);
  } else {
    placeOnHead(mouth, 0, -.42, 0.02);
    const a = new THREE.Mesh(new THREE.TorusGeometry(.075, .019, 10, 32, Math.PI * .8), M.line); a.rotation.z = Math.PI * .1; mouth.add(a);
  }

  /* distinctive head accessories (a different silhouette for each mood) */
  const extra = {};
  if (kind === 'pos') {
    extra.ears = [-1, 1].map((s) => {
      const e = new THREE.Group(); e.position.set(s * .66, .66, -.1); headC.add(e);
      const o = new THREE.Mesh(sph(.2, 28, 20), solid(cfg.headMid)); o.scale.set(1, 1, .7); e.add(o);
      const i = new THREE.Mesh(sph(.11, 20, 14), M.inner); i.scale.set(1, 1, .4); i.position.set(0, 0, .1); e.add(i);
      return e;
    });
    const curl = new THREE.Group(); curl.position.set(.05, .8, .05); headC.add(curl);
    const c = new THREE.Mesh(new THREE.TorusGeometry(.1, .036, 12, 28, Math.PI * 1.5), solid(cfg.headBot)); c.position.y = .1; c.rotation.z = Math.PI * .25; curl.add(c);
    extra.curl = curl;
    extra.stars = [[-1.15, 2.7, .1], [1.15, 2.95, .1], [-.95, 3.2, 0], [1.0, 2.4, .2]].map(([x, y, z], i) => {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex.star, color: 0x3fe0ad, transparent: true, depthWrite: false }));
      sp.position.set(x, y, z); sp.scale.setScalar(.25); sp.userData.ph = i * 1.7; rig.add(sp); return sp;
    });
  } else if (kind === 'neu') {
    const ant = new THREE.Group(); ant.position.set(0, .8, 0); headC.add(ant);
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(.018, .022, .3, 12), solid(0xb9b4ee, .4)); stick.position.y = .15; ant.add(stick);
    const orb = new THREE.Mesh(sph(.085, 24, 16), new THREE.MeshStandardMaterial({ color: 0xe0ecff, emissive: 0x9fc4ff, emissiveIntensity: 1.1, roughness: .2 }));
    orb.position.y = .33; ant.add(orb);
    extra.ant = ant; extra.orb = orb;
    extra.ears = [-1, 1].map((s) => {
      const e = new THREE.Mesh(sph(.14, 20, 14), solid(cfg.headMid)); e.position.set(s * .7, .55, -.12); e.scale.set(1, 1, .7); headC.add(e); return e;
    });
  } else {
    extra.tufts = [-1, 0, 1].map((s) => {
      const t = new THREE.Mesh(new THREE.CapsuleGeometry(.065, .2, 6, 12), solid(cfg.headBot, .4));
      t.position.set(s * .17, .86 + (s === 0 ? .04 : 0), .02); t.rotation.z = -s * .4; headC.add(t); return t;
    });
    extra.ears = [-1, 1].map((s) => {
      const e = new THREE.Mesh(sph(.15, 20, 14), solid(cfg.headMid)); e.position.set(s * .68, .6, -.1); e.scale.set(1, 1, .7); headC.add(e); return e;
    });
    const mark = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex.anger, transparent: true, depthWrite: false }));
    mark.position.set(.68, .98, .45); mark.scale.setScalar(.36); headC.add(mark); extra.mark = mark;
  }

  /* arms and hands */
  const handMat = solid(cfg.hand, .4, .4), armMat = solid(cfg.bodyTop, .45, .3);
  const arms = [-1, 1].map((s) => {
    const p = new THREE.Group(); p.position.set(s * .62, .92, .1); body.add(p);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(.11, .2, 6, 14), armMat); arm.position.y = -.2; p.add(arm);
    const hand = new THREE.Mesh(sph(kind === 'neg' ? .19 : .17, 28, 20), handMat); hand.position.y = -.45; p.add(hand);
    if (kind === 'neg') {
      const th = new THREE.Mesh(sph(.07, 14, 10), handMat); th.position.set(-s * .08, -.4, .14); p.add(th);
    } else {
      const th = new THREE.Mesh(sph(.065, 14, 10), handMat); th.position.set(-s * .1, -.4, .08); p.add(th);
    }
    p.rotation.z = -s * .3;
    return { p, side: s };
  });

  /* feet */
  const footMat = solid(cfg.foot, .45, .3);
  const feet = [-1, 1].map((s) => {
    const f = new THREE.Mesh(sph(.2, 24, 16), footMat); f.scale.set(1, .6, 1.25); f.position.set(s * .3, .12, .22); rig.add(f); return f;
  });

  /* animation state */
  let nextBlink = 1.2 + Math.random() * 2, bp = -1;
  const cur = { x: 0, y: 0 };
  const blinkAmt = (t, dt) => {
    if (bp < 0 && t > nextBlink) bp = 0;
    if (bp >= 0) {
      bp += dt / .2;
      if (bp >= 1) { bp = -1; nextBlink = t + (Math.random() < .2 ? .25 : 2 + Math.random() * 3.2); return 0; }
      return Math.sin(Math.PI * bp);
    }
    return 0;
  };

  const out = { root, rig, h: 0 };

  out.update = (t, dt, P) => {
    /* shared face behaviour: blink and eyes follow the pointer */
    const b = blinkAmt(t, dt);
    cur.x += (P.x - cur.x) * Math.min(1, dt * 5); cur.y += (P.y - cur.y) * Math.min(1, dt * 5);
    for (const e of eyes) {
      e.g.scale.set(cfg.eyeScale, cfg.eyeScale * (1 - .92 * b), cfg.eyeScale);
      e.look.position.set(cur.x * .04, cur.y * .035, 0);
    }
    neck.rotation.y = cur.x * .18;

    if (kind === 'pos') {
      const wWave = win(t, 8, 3.2, 5.4, .5), wBig = win(t, 8, 5.6, 7.9, .4);
      const amp = lerp(.16, .72, wBig);
      const x = Math.PI * t / .9, s = Math.abs(Math.sin(x));
      const h = amp * s, ground = 1 - s;
      const sq = Math.pow(ground, 5) * (.1 + .06 * wBig);
      const sy = 1 - sq + .035 * s, sx = 1 / Math.sqrt(sy);
      rig.position.y = h; body.scale.set(sx, sy, sx);
      out.h = h;
      const base = .3 + .12 * Math.sin(x * 2);
      const jumpA = 1.2 + 1.3 * s;
      arms.forEach((a, i) => {
        let ang = base;
        ang = lerp(ang, 2.0 + .3 * Math.sin(t * 9 + i * .9), wWave);
        ang = lerp(ang, jumpA, wBig);
        a.p.rotation.z = -a.side * ang;
        a.p.rotation.x = .5 * wWave + .25 * wBig;
      });
      feet.forEach((f) => { f.position.y = .12 + s * .08 * (1 + wBig); });
      neck.rotation.z = Math.sin(t * 2.2) * .06 + wWave * .1 * Math.sin(t * 4.5);
      neck.position.y = 1.0 + .04 * Math.sin(x + 1.2);
      mouth.scale.set(1, 1 + .12 * Math.sin(x * 2 + .5) + .08 * wBig, 1);
      brows.forEach((br) => { br.tilt.rotation.z = br.side * -.22; br.tilt.position.y = .03 * s; });
      extra.ears.forEach((e, i) => { e.rotation.z = (i ? -1 : 1) * (.08 + .1 * Math.sin(x + .8)); });
      extra.curl.rotation.z = Math.sin(x * 2) * .18;
      eyes.forEach((e) => { if (e.spark) e.spark.scale.setScalar(.1 + .035 * Math.sin(t * 5 + e.side)); });
      extra.stars.forEach((st) => {
        const k = .5 + .5 * Math.sin(t * 3 + st.userData.ph);
        st.scale.setScalar(.12 + .2 * k); st.material.opacity = .35 + .65 * k; st.material.rotation = t * .6 + st.userData.ph;
      });
    } else if (kind === 'neu') {
      const f = Math.sin(t * 1.15);
      const h = .2 + .12 * f;
      rig.position.y = h; rig.rotation.z = .02 * Math.sin(t * .7); out.h = h - .08;
      const br = Math.sin(t * 1.9);
      body.scale.set(1 + .014 * br, 1 + .024 * br, 1 + .014 * br);
      arms.forEach((a) => { a.p.rotation.z = -a.side * (.3 + .05 * Math.sin(t * 1.15 + 1) + .03 * br); });
      const dir = (Math.floor(t / 7) % 2) ? 1 : -1;
      const w = win(t, 7, 2, 4.8, .9);
      neck.rotation.z = dir * .2 * w + .03 * Math.sin(t * .8);
      neck.rotation.x = .04 * Math.sin(t * .6);
      neck.position.y = 1.0 + .015 * br;
      feet.forEach((fo, i) => { fo.rotation.x = .18 * Math.sin(t * 1.15 + i * 1.3); fo.position.y = .12 + .02 * Math.sin(t * 1.15 + i); });
      brows.forEach((bw) => { bw.tilt.rotation.z = bw.side * -.06; bw.tilt.position.y = .01 * br; });
      extra.ant.rotation.z = .12 * Math.sin(t * 1.3 - .6);
      extra.orb.position.y = .33 + .03 * Math.sin(t * 2.4);
      extra.orb.material.emissiveIntensity = .9 + .5 * Math.sin(t * 2.4);
      extra.ears.forEach((e, i) => { e.rotation.z = (i ? -1 : 1) * .06 * Math.sin(t * 1.15 - .5); });
    } else { // negative / angry
      const wT = win(t, 7, 3.4, 5.6, .4);
      const om = Math.PI * 2 / .8;
      const sn = Math.sin(t * om);
      const amp = lerp(.1, .2, wT);
      const impact = Math.pow(1 - Math.abs(sn), 10);
      feet[0].position.y = .12 + Math.max(0, sn) * amp; feet[0].rotation.x = -Math.max(0, sn) * amp * 1.4;
      feet[1].position.y = .12 + Math.max(0, -sn) * amp; feet[1].rotation.x = -Math.max(0, -sn) * amp * 1.4;
      const sy = 1 - impact * (.045 + .06 * wT), sx = 1 / Math.sqrt(sy);
      body.scale.set(sx, sy, sx);
      body.rotation.z = .06 * sn;
      rig.position.x = Math.sin(t * 55) * .012 * impact * (.5 + wT);
      rig.position.y = 0; out.h = -.1 + impact * .05;
      const tw = wT * .5 * Math.sin(t * om * 2);
      arms.forEach((a, i) => {
        const ph = i ? -1 : 1;
        a.p.rotation.x = -.35 + .42 * sn * ph + tw;
        a.p.rotation.z = -a.side * (.28 + .08 * wT);
      });
      neck.rotation.x = .06; neck.rotation.z = .05 * sn;
      neck.position.y = 1.0 - .05 * impact;
      brows.forEach((bw) => { bw.tilt.rotation.z = bw.side * (.45 + .05 * Math.sin(t * 3) + .08 * wT); bw.tilt.position.y = -.02 * impact; });
      const puff = 1 + .05 * Math.sin(t * 2.2) + .12 * wT * (.5 + .5 * Math.sin(t * om * 2));
      cheeks.forEach((c) => c.scale.setScalar(puff));
      mouth.scale.x = 1 + .08 * wT * Math.sin(t * 14);
      extra.mark.scale.setScalar(.34 + .05 * Math.sin(t * 5) + .06 * wT);
      extra.mark.material.rotation = .15 * Math.sin(t * 4);
      extra.ears.forEach((e, i) => { e.rotation.z = (i ? -1 : 1) * .1 * impact; });
      extra.tufts.forEach((tf, i) => { tf.rotation.z = -(i - 1) * .4 + .06 * Math.sin(t * 3 + i); });
    }
  };

  return out;
}

/* ------------------------------------------------------------------ the three mascots */
// Left-to-right order: Positive, Neutral, Negative.
const CONFIGS = [
  { kind: 'pos', name: 'Positive', color: '#22cc99', glow: 0x7be8c2,
    headTop: 0x66ecbd, headBot: 0x1fc98f, bodyTop: 0x35d9a4, bodyBot: 0x18bf88, belly: 0xc9f7e6, headMid: 0x2fd39c,
    hand: 0xc4f6e4, foot: 0x12a874, iris: 0x0f6b4c, brow: 0x0b6a4b,
    eyeX: .37, eyeY: -.05, eyeScale: 1.12, hlY: .02, browY: .34, browZ: .06, sparkle: true },
  { kind: 'neu', name: 'Neutral', color: '#8f94ff', glow: 0xa9a9ff,
    headTop: 0xb8b8ff, headBot: 0x8888ff, bodyTop: 0xa0a0ff, bodyBot: 0x8585f5, belly: 0xe4e4ff, headMid: 0x9a9aff,
    hand: 0xdcdcff, foot: 0x6e6ee0, iris: 0x2f2f9a, brow: 0x4a4aa0,
    eyeX: .37, eyeY: -.05, eyeScale: 1.0, hlY: .02, browY: .31, browZ: .06, lid: { y: .27, tilt: .04 } },
  { kind: 'neg', name: 'Negative', color: '#ff5a78', glow: 0xff7a96,
    headTop: 0xff809a, headBot: 0xff4f6e, bodyTop: 0xff5c7a, bodyBot: 0xff4468, belly: 0xffc9d3, headMid: 0xff5f7c,
    hand: 0xffc2cf, foot: 0xe03a5c, iris: 0x5a1530, brow: 0x7a1230,
    eyeX: .36, eyeY: -.07, eyeScale: .95, hlY: -.04, browY: .27, browZ: .13, lid: { y: .2, tilt: .38 } }
];
const SPACING = 2.0; // heads are about 1.94 wide, so they almost touch

/* ---------------------------------------------- floating 3D "comment" bubbles */
// Glossy speech bubbles that float around the mascots: "!" (negative), "..." (neutral), heart (positive).
function heartGeometry() {
  const s = new THREE.Shape();
  s.moveTo(.25, .25);
  s.bezierCurveTo(.25, .25, .2, 0, 0, 0);
  s.bezierCurveTo(-.3, 0, -.3, .35, -.3, .35);
  s.bezierCurveTo(-.3, .55, -.1, .77, .25, .95);
  s.bezierCurveTo(.6, .77, .8, .55, .8, .35);
  s.bezierCurveTo(.8, .35, .8, 0, .5, 0);
  s.bezierCurveTo(.35, 0, .25, .25, .25, .25);
  const g = new THREE.ExtrudeGeometry(s, { depth: .12, bevelEnabled: true, bevelThickness: .08, bevelSize: .08, bevelSegments: 5, curveSegments: 20 });
  g.rotateZ(Math.PI); // the curve above is drawn upside down
  g.center();
  return g;
}

function makeBubble(color, icon, [x, y, z], scale, ph) {
  const g = new THREE.Group();
  const mat = new THREE.MeshPhysicalMaterial({
    color, roughness: .22, clearcoat: 1, clearcoatRoughness: .12, sheen: .6, sheenRoughness: .4, sheenColor: new THREE.Color(color),
  });
  const white = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .2, clearcoat: 1, clearcoatRoughness: .1 });
  const body = new THREE.Mesh(sph(.5, 40, 28), mat); body.scale.set(1.25, .85, .6); g.add(body);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(.15, .3, 24), mat);
  tail.position.set(-.36, -.42, 0); tail.rotation.z = Math.PI - .5; g.add(tail);

  if (icon === 'dots') {
    [-.26, 0, .26].forEach((dx) => { const d = new THREE.Mesh(sph(.075, 20, 14), white); d.position.set(dx, 0, .28); g.add(d); });
  } else if (icon === 'bang') {
    const bar = new THREE.Mesh(new THREE.CapsuleGeometry(.055, .18, 6, 12), white); bar.position.set(0, .08, .28); g.add(bar);
    const dot = new THREE.Mesh(sph(.065, 20, 14), white); dot.position.set(0, -.2, .28); g.add(dot);
  } else {
    const heart = new THREE.Mesh(heartGeometry(), white); heart.scale.setScalar(.3); heart.position.set(0, .01, .3); g.add(heart);
  }
  g.position.set(x, y, z); g.scale.setScalar(scale);
  return { g, base: y, ph };
}

/**
 * Start the scene inside `host`. Returns { dispose } which stops everything and frees the GPU memory.
 * With reducedMotion the scene is drawn once as a still picture.
 */
export function createMascots(host, { reducedMotion = false } = {}) {
  initTextures();
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  // pointer-events:none so the transparent canvas never blocks clicks on the page behind it
  renderer.domElement.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:pan-y;pointer-events:none';
  host.prepend(renderer.domElement);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTexture = pmrem.fromScene(new RoomEnvironment(), .04).texture;
  scene.environment = envTexture;
  scene.environmentIntensity = .6;
  const camera = new THREE.PerspectiveCamera(30, 1, .1, 60);

  /* lighting: soft key, cool fill and two coloured rims (no shadow maps, so it stays fast) */
  scene.add(new THREE.HemisphereLight(0xffffff, 0xdfe6ff, .7));
  const key = new THREE.DirectionalLight(0xfff1e0, 2.3); key.position.set(3, 6, 6); scene.add(key);
  const fill = new THREE.DirectionalLight(0xbcd0ff, .8); fill.position.set(-5, 3, 4); scene.add(fill);
  const rimA = new THREE.DirectionalLight(0xffb8d0, 1.4); rimA.position.set(4, 4, -5); scene.add(rimA);
  const rimB = new THREE.DirectionalLight(0xb8c8ff, 1.4); rimB.position.set(-4, 4, -5); scene.add(rimB);

  /* characters, pastel glows and soft ground shadows */
  const glowGeo = new THREE.PlaneGeometry(1, 1);
  const chars = CONFIGS.map((cfg, i) => {
    const c = makeChar(cfg);
    const x = (i - 1) * SPACING;
    c.root.position.x = x; scene.add(c.root);
    const bg = new THREE.Mesh(glowGeo, new THREE.MeshBasicMaterial({ map: radialTex(cfg.glow, [.85, 0], .2), transparent: true, depthWrite: false, opacity: .8 }));
    bg.scale.setScalar(5.4); bg.position.set(x, 1.35, -1.3); scene.add(bg);
    const floorGlow = new THREE.Mesh(glowGeo, new THREE.MeshBasicMaterial({ map: radialTex(cfg.glow, [.9, 0], .2), transparent: true, depthWrite: false, opacity: .85 }));
    floorGlow.rotation.x = -Math.PI / 2; floorGlow.scale.set(3.8, 3.1, 1); floorGlow.position.set(x, .004, .1); scene.add(floorGlow);
    const shadow = new THREE.Mesh(glowGeo, new THREE.MeshBasicMaterial({ map: radialTex(0x2a2550, [.55, 0]), transparent: true, depthWrite: false, opacity: .55 }));
    shadow.rotation.x = -Math.PI / 2; shadow.position.set(x, .01, .08); scene.add(shadow);
    c.bg = bg; c.shadow = shadow; c.x = x;
    return c;
  });

  /* floating 3D comment bubbles around the mascots */
  const bubbles = [
    makeBubble(0xff5a78, 'bang', [3.0, 2.7, .35], .55, 0),
    makeBubble(0x8f94ff, 'dots', [-.1, 4.0, -.2], .46, 1.9),
    makeBubble(0x22cc99, 'heart', [-3.0, 2.8, .35], .55, 3.7),
  ];
  bubbles.forEach((b) => scene.add(b.g));

  /* little glossy candy spheres (depth and sparkle) */
  const candyMat = (c) => new THREE.MeshPhysicalMaterial({ color: c, roughness: .2, clearcoat: 1, clearcoatRoughness: .1 });
  const candies = [
    [3.25, 1.0, .6, .13, 0xff5a78], [-3.3, 1.1, .5, .12, 0x22cc99], [-1.15, 3.6, -.3, .1, 0x8f94ff],
    [1.35, 3.65, 0, .11, 0xffc857], [2.0, 3.55, -.2, .08, 0xff9fb5], [-2.1, 3.7, -.3, .08, 0x7be8c2],
  ].map(([x, y, z, r, c], i) => {
    const m = new THREE.Mesh(sph(r, 24, 16), candyMat(c)); m.position.set(x, y, z); scene.add(m);
    return { m, base: y, ph: i * 1.3 };
  });

  /* floating decorative particles (kept inside the picture so nothing is cut at the edge) */
  const N = 56, pPos = new Float32Array(N * 3), pCol = new Float32Array(N * 3), pSpd = new Float32Array(N);
  const palette = [0x22cc99, 0x8f94ff, 0xff5a78, 0xbfe0ff, 0xffffff].map((h) => new THREE.Color(h));
  for (let i = 0; i < N; i++) {
    pPos[i * 3] = (Math.random() - .5) * 7; pPos[i * 3 + 1] = Math.random() * 4.4; pPos[i * 3 + 2] = -2.2 + Math.random() * 3.4;
    const c = palette[i % palette.length]; pCol.set([c.r, c.g, c.b], i * 3); pSpd[i] = .12 + Math.random() * .22;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3)); pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
  scene.add(new THREE.Points(pGeo, new THREE.PointsMaterial({ size: .22, map: tex.dot, vertexColors: true, transparent: true, opacity: .85, depthWrite: false, sizeAttenuation: true })));

  /* text labels under each mascot */
  const labels = CONFIGS.map((cfg) => {
    const el = document.createElement('div'); el.className = 'mascot-label';
    const dot = document.createElement('i'); dot.style.background = cfg.color;
    el.append(dot, document.createTextNode(cfg.name)); host.appendChild(el); return el;
  });

  const P = { x: 0, y: 0 };
  let visible = true, last = performance.now(), time = 0, raf = 0, disposed = false;
  const v = new THREE.Vector3();

  function step(dt) {
    chars.forEach((c, i) => {
      c.update(time + i * 1.3, dt, P); // each mascot runs its own timeline
      const h = Math.max(0, c.h);
      const k = 1 - Math.min(h, 1) * .5;
      c.shadow.scale.set(2.5 * k, 2.2 * k, 1);
      c.shadow.material.opacity = .55 * (1 - Math.min(h, 1) * .55);
      c.bg.material.opacity = .72 + .12 * Math.sin(time * 1.2 + i * 2);
    });
    bubbles.forEach((b) => {
      b.g.position.y = b.base + Math.sin(time * 1.1 + b.ph) * .13;
      b.g.rotation.y = Math.sin(time * .8 + b.ph) * .35;
      b.g.rotation.z = Math.sin(time * .9 + b.ph) * .07;
    });
    candies.forEach((c) => { c.m.position.y = c.base + Math.sin(time * 1.4 + c.ph) * .1; });
    const a = pGeo.attributes.position.array;
    for (let i = 0; i < N; i++) {
      a[i * 3 + 1] += pSpd[i] * dt; a[i * 3] += Math.sin(time * .6 + i) * .0025;
      if (a[i * 3 + 1] > 4.6) { a[i * 3 + 1] = .1; a[i * 3] = (Math.random() - .5) * 7; }
    }
    pGeo.attributes.position.needsUpdate = true;
    renderer.render(scene, camera);
  }

  function resize() {
    const w = Math.max(1, host.clientWidth), h = Math.max(1, host.clientHeight);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    // 5.3 tall x 7.8 wide fits the mascots, the jumping and the floating bubbles, with room for the glow to fade out
    const dist = Math.max((5.3 / 2) / t, (7.8 / 2) / (t * camera.aspect));
    camera.position.set(0, 2.0, dist); camera.lookAt(0, 1.6, 0); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    chars.forEach((c, i) => {
      v.set(c.x, -.05, .45).project(camera);
      labels[i].style.left = ((v.x * .5 + .5) * w) + 'px';
      labels[i].style.top = ((-v.y * .5 + .5) * h + 6) + 'px';
    });
    if (reducedMotion) renderer.render(scene, camera);
  }
  const resizeObserver = new ResizeObserver(resize); resizeObserver.observe(host); resize();

  const onPointer = (e) => { P.x = (e.clientX / innerWidth) * 2 - 1; P.y = -((e.clientY / innerHeight) * 2 - 1); };
  let intersectionObserver = null;

  if (reducedMotion) {
    time = 1.05; step(0.016); // one still frame, no loop
  } else {
    addEventListener('pointermove', onPointer, { passive: true });
    intersectionObserver = new IntersectionObserver((entries) => { visible = entries[0].isIntersecting; }, { threshold: 0 });
    intersectionObserver.observe(host);
    const frame = (now) => {
      if (disposed) return;
      raf = requestAnimationFrame(frame);
      if (!visible || document.hidden) { last = now; return; }
      const dt = Math.min(.05, (now - last) / 1000); last = now; time += dt;
      step(dt);
    };
    raf = requestAnimationFrame(frame);
  }

  return {
    dispose() {
      disposed = true;
      cancelAnimationFrame(raf);
      removeEventListener('pointermove', onPointer);
      resizeObserver.disconnect();
      intersectionObserver?.disconnect();
      scene.traverse((o) => {
        o.geometry?.dispose();
        const materials = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
        materials.forEach((m) => { for (const k in m) { if (m[k]?.isTexture && m[k] !== envTexture) m[k].dispose(); } m.dispose(); });
      });
      envTexture.dispose(); pmrem.dispose(); renderer.dispose(); renderer.forceContextLoss?.();
      renderer.domElement.remove(); labels.forEach((el) => el.remove());
    },
  };
}