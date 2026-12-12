// Zimmer 11 – Nachtschule (Erinnerung: Druck).
// Endlose, leere Flure im Neonlicht. Die Spinde atmen. Ein Lehrer aus Kreide wird beim Reden kleiner.
// Regel: Der Flur wird länger, wenn man rennt, und kürzer, wenn man geht.
// Am Ende liegt der Prüfungsraum. Auf dem Pult: ein Blatt ohne Fragen. Wer es leer abgibt, bekommt die Ziffer 11.
import { Geo, BOX, cyl, sphere, QUAD } from '../../core/geometry.js';
import { T, compose } from '../../core/math.js';
import { mulberry32 } from '../../core/rng.js';
import { drawSign, drawClock } from '../../core/textures.js';
import { Scene } from '../scene.js';
import { kitTextures, addItems, addSand, addDigit, exitDoorGeo, faceBillboards, addReturnSpot, addThing, digitText } from '../roomKit.js';

const W = 3, H = 3.4, SEG = 8, NSEG = 64, MAXL = 500, MINL = 24, ROOM = 12;
const FLOOR_A = [0.62, 0.64, 0.6], FLOOR_B = [0.42, 0.46, 0.44];
const LOCKER = [0.32, 0.42, 0.5];

function segmentGeo(rand) {
  const g = new Geo(rand);
  for (let z = 0; z < SEG; z++) for (let x = -W; x < W; x++) g.add(BOX, T(x + 0.5, -0.02, -z - 0.5, 0, 0, 0, 0.98, 0.04, 0.98), (x + z) % 2 ? FLOOR_A : FLOOR_B, 0, { jitter: 0.04 });
  g.add(BOX, T(0, H + 0.05, -SEG / 2, 0, 0, 0, W * 2, 0.1, SEG), [0.75, 0.76, 0.72]);
  for (const z of [-2, -6]) {
    g.add(BOX, T(0, H - 0.04, z, 0, 0, 0, 0.25, 0.06, 2.4), [0.85, 0.95, 1], 2.4);
    g.add(BOX, T(0, H - 0.01, z, 0, 0, 0, 0.35, 0.04, 2.6), [0.6, 0.62, 0.6]);
  }
  for (const s of [-1, 1]) {
    for (let k = 0; k < 13; k++) {
      const z = -0.31 - k * 0.615, x = s * (W - 0.3);
      const c = LOCKER.map((v) => v * (0.92 + rand() * 0.12));
      g.add(BOX, T(x, 0.95, z, 0, 0, 0, 0.55, 1.9, 0.6), c);
      g.add(BOX, T(x - s * 0.28, 0.95, z, 0, 0, 0, 0.02, 1.8, 0.54), c.map((v) => v * 1.1));
      for (let v = 0; v < 3; v++) g.add(BOX, T(x - s * 0.295, 1.65 - v * 0.07, z, 0, 0, 0, 0.01, 0.025, 0.36), [0.12, 0.14, 0.16]);
      g.add(BOX, T(x - s * 0.3, 1.0, z + 0.18, 0, 0, 0, 0.03, 0.14, 0.04), [0.75, 0.75, 0.72], 0.2);
    }
    g.add(BOX, T(s * (W - 0.02), 2.65, -SEG / 2, 0, 0, 0, 0.04, 1.5, SEG), [0.82, 0.8, 0.7]);
  }
  return g;
}

function chalkTeacherGeo() {
  const g = new Geo();
  const C = [0.95, 0.95, 0.92];
  // Kreidestriche: dünne Kanten, als hätte ihn jemand an die Tafel gezeichnet und dann herausgelassen
  const line = (x0, y0, x1, y1, z = 0) => {
    const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy);
    g.add(BOX, T((x0 + x1) / 2, (y0 + y1) / 2, z, 0, 0, Math.atan2(dy, dx), l, 0.035, 0.035), C, 0.8);
  };
  line(-0.12, 0, -0.1, 0.9); line(0.12, 0, 0.1, 0.9);
  line(-0.22, 0.9, 0.22, 0.9); line(-0.22, 0.9, -0.24, 1.55); line(0.22, 0.9, 0.24, 1.55); line(-0.24, 1.55, 0.24, 1.55);
  line(-0.24, 1.5, -0.45, 1.0); line(0.24, 1.5, 0.5, 1.75);
  for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2, b = ((k + 1) / 10) * Math.PI * 2; line(Math.cos(a) * 0.17, 1.8 + Math.sin(a) * 0.2, Math.cos(b) * 0.17, 1.8 + Math.sin(b) * 0.2); }
  line(-0.07, 1.84, -0.03, 1.84, 0.02); line(0.03, 1.84, 0.07, 1.84, 0.02); line(-0.05, 1.72, 0.05, 1.72, 0.02);
  // Brille
  line(-0.12, 1.86, -0.02, 1.86, 0.03); line(0.02, 1.86, 0.12, 1.86, 0.03);
  return g;
}

export function buildRoom11(game) {
  const r = game.renderer;
  const scene = new Scene(r, 'room11');
  scene.music = 'room11';
  scene.drainsClarity = true;
  const rand = mulberry32(1111);
  const kit = kitTextures(scene);
  const S = game.save;
  const g = new Geo(rand);

  // Flur-Abschnitte (ein Mesh, viele Plätze)
  const segMesh = scene.mesh(segmentGeo(rand));
  const segs = [];
  for (let k = 0; k < NSEG; k++) segs.push(scene.add(segMesh, {}));
  scene.box(-W - 1, -1, -MAXL - 40, W + 1, 0, 6);
  scene.box(-W - 0.5, 0, -MAXL - 40, -W + 0.6, H, 6);
  scene.box(W - 0.6, 0, -MAXL - 40, W + 0.5, H, 6);
  scene.box(-W, H, -MAXL - 40, W, H + 0.4, 6);
  // Anfang: Wand mit Ausgang, Schild „Bitte nicht rennen“
  g.add(BOX, T(0, H / 2, 4.2, 0, 0, 0, W * 2, H, 0.2), [0.78, 0.77, 0.7]);
  g.add(BOX, T(0, -0.02, 2, 0, 0, 0, W * 2, 0.04, 4), FLOOR_B);
  g.add(BOX, T(0, H + 0.05, 2, 0, 0, 0, W * 2, 0.1, 4), [0.75, 0.76, 0.72]);
  for (const s of [-1, 1]) g.add(BOX, T(s * (W - 0.1), H / 2, 2, 0, 0, 0, 0.2, H, 4), [0.78, 0.77, 0.7]);
  scene.box(-W, 0, 4.1, W, H, 4.5);
  exitDoorGeo(g, (x, y, z, rx, ry, rz, sx, sy, sz) => T(x, y, 4.05 + z, rx, ry + Math.PI, rz, sx, sy, sz));
  scene.interact({ pos: [0, 1.3, 3.8], r: 0.8, range: 2.6, label: 'E – aufwachen', use: () => game.wake('door') });
  const runSign = scene.tex(drawSign(['BITTE NICHT RENNEN', 'Wer rennt, kommt nie an.'], { w: 512, h: 160, bg: '#f2efe4', border: '#b02a2a', sizes: [52, 26], color: '#a01e1e' }));
  scene.add(new Geo().add(QUAD, T(-W + 0.05, 2.4, 1.6, 0, Math.PI / 2, 0, 1.6, 0.5, 1), [1, 1, 1]), { tex: runSign });
  addThing(scene, game, [W - 0.5, 1.2, -5.5], 'spind');
  scene.add(g, {});

  // Prüfungsraum: wandert mit dem Ende des Flurs
  const er = new Geo(rand);
  er.add(BOX, T(-2, H / 2, -0.15, 0, 0, 0, 2.0, H, 0.3), [0.78, 0.77, 0.7]);
  er.add(BOX, T(2, H / 2, -0.15, 0, 0, 0, 2.0, H, 0.3), [0.78, 0.77, 0.7]);
  er.add(BOX, T(0, 2.85, -0.15, 0, 0, 0, 2.0, 1.1, 0.3), [0.78, 0.77, 0.7]);
  for (const s of [-1, 1]) er.add(BOX, T(s * 1.02, 1.15, -0.15, 0, 0, 0, 0.08, 2.3, 0.34), [0.3, 0.32, 0.3]);
  er.add(BOX, T(0, -0.01, -ROOM / 2, 0, 0, 0, W * 2, 0.04, ROOM), [0.55, 0.42, 0.3]);
  for (const s of [-1, 1]) er.add(BOX, T(s * (W - 0.05), H / 2, -ROOM / 2, 0, 0, 0, 0.1, H, ROOM), [0.42, 0.55, 0.48]);
  er.add(BOX, T(0, H / 2, -ROOM, 0, 0, 0, W * 2, H, 0.2), [0.42, 0.55, 0.48]);
  er.add(BOX, T(0, 1.75, -ROOM + 0.12, 0, 0, 0, 4.2, 1.4, 0.04), [0.12, 0.2, 0.16]);
  for (const [x, z] of [[-1.6, -4], [0, -4], [1.6, -4], [-1.6, -6.2], [0, -6.2], [1.6, -6.2]]) {
    er.add(BOX, T(x, 0.72, z, 0, 0, 0, 0.9, 0.05, 0.6), [0.6, 0.48, 0.32]);
    for (const dx of [-0.4, 0.4]) er.add(BOX, T(x + dx, 0.36, z, 0, 0, 0, 0.04, 0.72, 0.5), [0.3, 0.3, 0.32]);
    er.add(BOX, T(x, 0.42, z + 0.55, 0, 0, 0, 0.45, 0.04, 0.4), [0.5, 0.36, 0.22]);
    er.add(BOX, T(x, 0.7, z + 0.76, 0, 0, 0, 0.45, 0.5, 0.04), [0.5, 0.36, 0.22]);
  }
  // Pult mit dem leeren Blatt
  er.add(BOX, T(0, 0.5, -9.2, 0, 0, 0, 1.8, 1.0, 0.8), [0.45, 0.32, 0.2]);
  er.add(BOX, T(0, 1.02, -9.15, 0, 0.1, 0, 0.3, 0.005, 0.42), [0.98, 0.98, 0.96], 0.6);
  er.add(BOX, T(-0.4, 1.04, -9.1, 0, 0.6, 0, 0.14, 0.01, 0.01), [0.1, 0.1, 0.4]);
  for (const z of [-3, -8]) er.add(BOX, T(0, H - 0.04, z, 0, 0, 0, 0.25, 0.06, 2.4), [0.85, 0.95, 1], 2.4);
  const exam = scene.add(er, {});
  const sign = scene.add(new Geo().add(QUAD, T(0, 2.75, 0.02, 0, 0, 0, 1.7, 0.45, 1), [1, 1, 1]), { tex: scene.tex(drawSign(['PRÜFUNGSRAUM', 'Ruhe bitte'], { w: 512, h: 150, bg: '#1c2a24', border: '#d8e0d4', sizes: [56, 26], color: '#e8efe6' })), unlit: true });
  const clockCanvas = drawClock([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], 0);
  const clockTex = scene.tex(clockCanvas);
  const clockD = scene.add(new Geo().add(QUAD, T(0, 2.95, -ROOM + 0.13, 0, 0, 0, 0.6, 0.6, 1), [1, 1, 1]), { tex: clockTex, transparent: true });
  // Relative Kollider des Prüfungsraums
  const rel = [
    [-W, 0, -0.3, -1.0, H, 0], [1.0, 0, -0.3, W, H, 0], [-1.0, 2.3, -0.3, 1.0, H, 0],
    [-W, 0, -ROOM - 0.3, W, H, -ROOM + 0.05], [-0.9, 0, -9.6, 0.9, 1.02, -8.8],
  ].map((b) => { const c = { type: 'box', min: [0, 0, 0], max: [0, 0, 0], rel: b }; scene.colliders.push(c); return c; });
  const teacher = scene.add(chalkTeacherGeo(), {});
  let teacherScale = 1;

  // Flurlänge: rennen verlängert, gehen verkürzt
  let L = 110, reached = false;
  const place = () => {
    const z0 = -L;
    compose(exam.model, 0, 0, z0);
    compose(sign.model, 0, 0, z0);
    compose(clockD.model, 0, 0, z0);
    for (const c of rel) {
      c.min = [c.rel[0], c.rel[1], z0 + c.rel[2]];
      c.max = [c.rel[3], c.rel[4], z0 + c.rel[5]];
    }
  };
  place();

  // Ziffer 11 auf dem Pult, nach dem Abgeben
  const digitPos = [0, 1.6, 0];
  const digit = addDigit(scene, kit, 11, digitPos, ['#1d3a2a', '#ffffff'], 'cool', 0.3);
  const digitAvailable = () => !S.carrying && !S.clockDigits.includes(11) && !!S.flags.r11_abgegeben;
  scene.interact({ pos: digitPos, r: 0.6, range: 2.8, label: `E – Ziffer ${digitText(11)} nehmen`, enabled: () => digitAvailable() && reached, use: () => game.takeDigit(11, game.dialogue.get('room11.digitTake')) });
  addReturnSpot(scene, game, 11, digitPos, () => reached);
  const sheetPos = [0, 1.1, 0];
  scene.interact({
    pos: sheetPos, r: 0.5, range: 2.6, label: 'E – das Blatt leer abgeben',
    enabled: () => reached && !S.flags.r11_abgegeben,
    use: () => {
      S.flags.r11_abgegeben = true;
      game.persist();
      game.sfx.schoolBell();
      game.talk(game.dialogue.get('room11.handIn'), '');
    },
  });
  const teacherPos = [-1.8, 0, 0];
  scene.interact({
    pos: [0, 1.4, 0], r: 0.6, range: 3, label: 'E – mit dem Kreidelehrer reden',
    enabled: () => reached,
    use: () => {
      const book = game.dialogue;
      if (game.giveGift('lehrer')) return;
      if (game.isFaded(11)) return game.talk([book.get('faded.lehrer')], book.get('room11.teacherName'));
      const n = S.quests.lehrer || 0;
      S.quests.lehrer = n + 1;
      game.talk(n === 0 ? book.get('room11.teacherFirst') : book.pickVariant('room11.teacher'), book.get('room11.teacherName'));
    },
  });
  const teacherTalk = scene.interactables[scene.interactables.length - 1];

  // Fundstücke (feste Orte im Flur, einige im Prüfungsraum)
  const examItems = { r11_kreide: [-2.2, 0.8, -11], r11_note: [1.6, 0.8, -4], r11_pausenbrot: [-1.6, 0.8, -6.2] };
  const fixed = {
    r11_zettel: [1.5, 0.3, -6],
    r11_spindschluessel: [-W + 0.6, 2.05, -20],
    r11_turnbeutel: [W - 0.6, 2.05, -34],
    r11_lineal: [0, 0.3, -48],
    r11_entschuldigung: [-1.8, 0.3, -62],
    r11_handschrift: [W - 0.6, 2.05, -76],
    r11_stundenplan: [-W + 0.6, 2.05, -90],
  };
  const positions = { ...fixed };
  for (const [id, p] of Object.entries(examItems)) positions[id] = p.slice();
  const items = addItems(scene, game, 11, positions, kit, rand, (pos, it) => (examItems[it.id] ? reached : -pos[2] < L));

  const nightRand = game.nightRand();
  const spots = [];
  for (let i = 0; i < 26; i++) spots.push([(nightRand() - 0.5) * 3.5, 0.9, -4 - i * 3.6]);
  const sand = addSand(scene, game, spots, rand);

  scene.env = () => ({
    fog: { color: [0.62, 0.68, 0.66], near: 10, far: 60 },
    light: { dir: [0.1, -1, 0.05], color: [0.84, 0.88, 0.88], skyAmb: [0.47, 0.51, 0.52], groundAmb: [0.28, 0.3, 0.3] },
    sky: { zenith: [0.6, 0.66, 0.64], horizon: [0.62, 0.68, 0.66], nadir: [0.5, 0.55, 0.54], sunDir: [0, 1, 0], sunCol: [0, 0, 0], stars: 0 },
    points: [
      { pos: [0, H - 0.3, game.cam.pos[2] - 3], color: [0.75, 0.85, 0.95], range: 12 },
      { pos: [0, H - 0.3, -L - 6], color: [0.8, 0.9, 1.0], range: 12 },
    ],
  });

  scene.onEnter = () => { game.toastOnce('r11enter', game.dialogue.get('room11.enter')); setTimeout(() => game.sfx.schoolBell(), 900); };
  let paT = 25, runT = 0, walkT = 0, clockT = 0, echoT = 0.5, echoNear = 0;
  scene.update = (dt, t, cam) => {
    const pl = game.player;
    const f = pl.feetWorld();
    const rm = S.settings.reduceMotion;
    const sp = Math.hypot(pl.vel[0], pl.vel[2]);
    const busy = game.uiBlocking();
    // Steht man vor der Tür, hält der Flur still
    const atDoor = L + f[2] < 3;
    if (!reached && !busy && !atDoor) {
      if (sp > 5.4 && !game.findEffect('bell')) { L += sp * 1.35 * dt; runT += dt; if (runT > 1.5) game.toastOnce('r11run', game.dialogue.get('room11.run')); }
      else if (sp > 0.5) { L = Math.max(L - (game.save.gifts && game.save.gifts.g11 ? 4.5 : 2.6) * (game.findEffect('bell') && sp > 5.4 ? 2 : 1) * dt, -f[2] + 1.5); walkT += dt; if (walkT > 6) game.toastOnce('r11walk', game.dialogue.get('room11.walk')); }
      // Das Ende kommt nie hinter dich: Es bleibt vor dir stehen, bis du hindurchgehst.
      L = Math.max(MINL, Math.min(MAXL, L));
    }
    if (!reached && f[2] < -L - 0.6) { reached = true; game.toastOnce('r11exam', game.dialogue.get('room11.exam')); game.director.stinger('release'); }
    // Regie: Hinter dir ein Schritt, der stoppt, wenn du stoppst. Er wird mit der Zeit näher.
    if (!reached && !busy && f[2] < -8 && !(S.gifts && S.gifts.g6)) {
      if (sp > 0.5) {
        echoT -= dt;
        echoNear = Math.min(1, echoNear + dt * 0.012);
        if (echoT <= 0) {
          echoT = sp > 5.4 ? 0.34 : 0.56;
          const back = 14 - echoNear * (S.settings.grusel === 'sanft' ? 4 : S.settings.grusel === 'voll' ? 11 : 8);
          const at = [f[0] + (Math.random() - 0.5) * 0.4, 0, f[2] + back];
          setTimeout(() => { if (game.scene === scene) game.director.step(at, 0.8 + echoNear); }, 140);
        }
        game.director.pushTension(0.35 + echoNear * 0.4, 0.6);
      } else echoT = 0.25;
    }
    place();
    // Sichtbare Flur-Abschnitte: nur bis zum Ende und in Sichtweite
    for (let k = 0; k < NSEG; k++) {
      const z0 = -k * SEG;
      const vis = z0 > -L && Math.abs(z0 - SEG / 2 - cam.pos[2]) < 70;
      segs[k].visible = vis;
      if (vis) compose(segs[k].model, 0, 0, z0, 0, 0, 0, rm ? 1 : 1 + Math.sin(t * 0.9 + k * 0.7) * 0.012, 1, 1);
      segs[k].emiBoost = Math.random() < 0.004 ? 0.3 : 1;
    }
    // Kreidelehrer: wird beim Reden kleiner, wächst danach langsam nach
    const talking = game.dlg.active && game.dlg.speaker.textContent === game.dialogue.get('room11.teacherName');
    teacherScale = talking ? Math.max(0.25, 1 - (game.dlg.i + 1) * 0.18) : Math.min(1, teacherScale + dt * 0.02);
    const ts = talking ? Math.max(0.25, teacherScale) : teacherScale;
    compose(teacher.model, teacherPos[0], 0, -L - 10.6, 0, 0.3 + Math.sin(t * 0.5) * 0.1, 0, ts);
    teacherTalk.pos[0] = teacherPos[0]; teacherTalk.pos[1] = 1.2 * ts; teacherTalk.pos[2] = -L - 10.6;
    sheetPos[2] = -L - 9.15;
    digitPos[2] = -L - 9.1;
    for (const [id, p] of Object.entries(examItems)) positions[id][2] = -L + p[2];
    // Die Uhr im Prüfungsraum läuft zu schnell
    clockT += dt;
    if (clockT > 0.5) { clockT = 0; drawClock([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], Math.floor(t * 6) % 720, clockCanvas); r.texFromCanvas(clockCanvas, clockTex); }
    // Durchsagen
    paT -= dt;
    if (paT <= 0 && !busy) { paT = 35 + Math.random() * 20; game.hud.toast(game.dialogue.pickVariant('room11.pa')[0], 4); }

    digit.visible = (digitAvailable() || (S.returnDigit === 11 && S.carrying === 11)) && reached;
    digit.update(t);
    items.update(t);
    sand.update(t, pl.toWorld([pl.pos[0], pl.pos[1] + 0.9, pl.pos[2]]));
    faceBillboards(scene, cam);
  };

  scene.spawn = { pos: [0, 0, 2], yaw: 0 };
  return scene;
}
