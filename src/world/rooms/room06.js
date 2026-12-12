// Zimmer 6 – Uhrwerkwüste. Hier kippt die Geschichte (erste Verdrehung).
// Kupferfarbene Dünen, Sanduhren als Kakteen, am Horizont ein riesiges Rad.
// Regel: Die Zeit läuft nur, wenn du dich bewegst. Stehst du still, steht alles still.
// Ziffer 6 sitzt in der Nabe des Rades. Hinauf geht es nur mit einer Gondel – und die fährt nur,
// solange du dich bewegst. Danach erscheint die Regenschirmfrau.
import { Geo, BOX, cyl, cone, sphere, torus, grid } from '../../core/geometry.js';
import { T, compose } from '../../core/math.js';
import { mulberry32 } from '../../core/rng.js';
import { Scene } from '../scene.js';
import { kitTextures, addItems, addSand, addDigit, exitDoorGeo, exitDoor, faceBillboards, wrapPlayer, addReturnSpot, addThing, digitText } from '../roomKit.js';
import { buildUmbrellaWomanGeo } from '../../npc/umbrellaWoman.js';

const WRAP = 150, AMP = 0.6;
export const dune = (x, z) => 1.4 * Math.sin(x * 0.08 + z * 0.03) + 0.9 * Math.sin(z * 0.11 - x * 0.05 + 1.3) + 0.5 * Math.sin((x + z) * 0.17);
const H = (x, z) => dune(x, z) * AMP;
const WHEEL = [0, 15.2, -62], WHEEL_R = 14, GONDOLAS = 8, PLAZA_TOP = 1.2;
const COPPER = [0.72, 0.42, 0.22], BRASS = [0.82, 0.62, 0.3], IRON = [0.28, 0.24, 0.22];

function gearGeo(g, m, R, teeth, col) {
  g.add(torus(R, R * 0.12, Math.max(16, teeth * 2), 5), m, col, 0.05);
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * Math.PI * 2;
    const tm = new Float32Array(m);
    const local = T(Math.cos(a) * R * 1.12, 0, Math.sin(a) * R * 1.12, 0, -a, 0, R * 0.16, R * 0.12, R * 0.12);
    // m * local
    const out = new Float32Array(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) out[c * 4 + r] = tm[r] * local[c * 4] + tm[4 + r] * local[c * 4 + 1] + tm[8 + r] * local[c * 4 + 2] + tm[12 + r] * local[c * 4 + 3];
    g.add(BOX, out, col);
  }
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI;
    const out = new Float32Array(16);
    const local = T(0, 0, 0, 0, a, 0, R * 2, R * 0.08, R * 0.1);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) out[c * 4 + r] = m[r] * local[c * 4] + m[4 + r] * local[c * 4 + 1] + m[8 + r] * local[c * 4 + 2] + m[12 + r] * local[c * 4 + 3];
    g.add(BOX, out, col);
  }
}

// Kollision für ein stehendes Zahnrad: kleine Säulen entlang des sichtbaren Kranzes und der Speichen
function gearColliders(scene, m, R) {
  const W = (lx, lz) => [m[0] * lx + m[8] * lz + m[12], m[1] * lx + m[9] * lz + m[13], m[2] * lx + m[10] * lz + m[14]];
  const pts = [];
  for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2; pts.push(W(Math.cos(a) * R * 1.05, Math.sin(a) * R * 1.05)); }
  for (let k = 1; k < 4; k++) for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { const a = (i / 2) * Math.PI; pts.push(W(Math.cos(a) * R * k / 4 * s, Math.sin(a) * R * k / 4 * s)); }
  for (const p of pts) {
    const ground = H(p[0], p[2]);
    if (p[1] < ground + 0.15) continue;
    scene.cyl(p[0], p[2], R * 0.13 + 0.12, ground - 0.5, p[1] + R * 0.12);
  }
}

export function buildRoom06(game) {
  const r = game.renderer;
  const scene = new Scene(r, 'room6');
  scene.music = 'room6';
  scene.drainsClarity = true;
  const rand = mulberry32(606);
  const g = new Geo(rand);
  const kit = kitTextures(scene);

  // Dünen: Gitter folgt dem Spieler, Höhe im Shader und in der Physik
  const sandPlane = scene.add(new Geo().add(grid(220, 220, 110, 110), null, [0.74, 0.46, 0.26]), { pattern: 2, terrain: AMP });
  scene.colliders.terrain = (x, z) => H(x, z);

  // Sanduhr-Kakteen
  for (let i = 0; i < 34; i++) {
    const a = rand() * Math.PI * 2, d = 6 + rand() * 50;
    const x = Math.cos(a) * d, z = -20 + Math.sin(a) * d;
    if (Math.hypot(x - WHEEL[0], z - WHEEL[2] - 4) < 14 || Math.hypot(x, z - 10) < 5 || Math.abs(x) < 4 && z < -10 && z > -50) continue;
    const y = H(x, z), s = 0.6 + rand() * 0.9;
    g.add(cone(8, 0.5 * s, 0.9 * s), T(x, y + 0.9 * s, z, Math.PI, 0, 0), [0.85, 0.9, 1], 0.1);
    g.add(cone(8, 0.5 * s, 0.9 * s), T(x, y + 0.9 * s, z), [0.85, 0.9, 1], 0.1);
    g.add(cone(8, 0.32 * s, 0.4 * s), T(x, y + 0.05, z), [1, 0.75, 0.4], 0.8);
    g.add(cyl(8, 0.55 * s, 0.55 * s, 0.08), T(x, y + 1.8 * s, z), BRASS);
    scene.cyl(x, z, 0.5 * s, y, y + 1.8 * s);
  }
  // Halb versunkene Zahnräder
  for (let i = 0; i < 9; i++) {
    const a = rand() * Math.PI * 2, d = 12 + rand() * 40;
    const x = Math.cos(a) * d, z = -25 + Math.sin(a) * d;
    if (Math.hypot(x - WHEEL[0], z - WHEEL[2]) < 16 || Math.abs(x) < 6 && z < -10) continue;
    const R = 2 + rand() * 3;
    const gm = T(x, H(x, z) + R * 0.3, z, Math.PI / 2 - 0.3 + rand() * 0.6, rand() * 6, 0);
    gearGeo(g, gm, R, 12 + Math.floor(R * 3), [0.62 + rand() * 0.15, 0.38, 0.2]);
    gearColliders(scene, gm, R);
  }
  // Liegendes Zahnrad als Plattform
  const GP = [14, -14];
  const gpy = H(GP[0], GP[1]) + 0.8;
  g.add(cyl(24, 3, 3, 0.3), T(GP[0], gpy - 0.3, GP[1]), [0.66, 0.42, 0.22]);
  gearGeo(g, T(GP[0], gpy - 0.15, GP[1]), 3, 16, BRASS);
  scene.cyl(GP[0], GP[1], 3, gpy - 3, gpy);

  // Platz vor dem Rad, Steg und Nabe
  g.add(cyl(32, 10, 10.5, 3), T(WHEEL[0], PLAZA_TOP - 3, WHEEL[2] + 4), [0.55, 0.36, 0.22], 0, { jitter: 0.03 });
  scene.cyl(WHEEL[0], WHEEL[2] + 4, 10, -3, PLAZA_TOP);
  g.add(BOX, T(6.8, WHEEL[1] - 0.15, WHEEL[2], 0, 0, 0, 11.2, 0.3, 1.4), [0.5, 0.36, 0.22]);
  scene.box(1.2, WHEEL[1] - 0.3, WHEEL[2] - 0.7, 12.4, WHEEL[1], WHEEL[2] + 0.7);
  g.add(cyl(16, 1.6, 1.6, 0.4), T(WHEEL[0], WHEEL[1] - 0.4, WHEEL[2]), BRASS, 0.1);
  scene.cyl(WHEEL[0], WHEEL[2], 1.6, WHEEL[1] - 0.4, WHEEL[1]);
  for (const s of [-1, 1]) g.add(cyl(8, 0.5, 0.8, WHEEL[1] + 3), T(WHEEL[0] + s * 3, PLAZA_TOP, WHEEL[2] - 2.2, 0, 0, s * 0.18), IRON);
  // Ausgang
  const dy = H(0, 13);
  exitDoor(scene, g, game, (x, y, z, rx, ry, rz, sx, sy, sz) => T(x, dy + y, 13 + z, rx, ry, rz, sx, sy, sz));
  // Zweite Tür oben am Ende des Stegs: Wer die Ziffer hat, muss nicht wieder hinunter.
  exitDoor(scene, g, game, (x, y, z, rx, ry, rz, sx, sy, sz) => T(11.9 + z, WHEEL[1] + y, WHEEL[2] + x, rx, ry + Math.PI / 2, rz, sx, sy, sz));

  // Das Rad: Kranz und Speichen drehen sich, Gondeln hängen gerade
  const wheelGeo = new Geo(rand);
  gearGeo(wheelGeo, T(0, 0, 0, Math.PI / 2, 0, 0), WHEEL_R, 40, COPPER);
  for (let i = 0; i < GONDOLAS; i++) {
    const a = (i / GONDOLAS) * Math.PI * 2;
    wheelGeo.add(BOX, T(Math.cos(a) * WHEEL_R / 2, Math.sin(a) * WHEEL_R / 2, 0, 0, 0, a, WHEEL_R, 0.3, 0.3), IRON);
  }
  const wheel = scene.add(wheelGeo, {});
  const gondolaGeo = new Geo();
  gondolaGeo.add(BOX, T(0, -0.15, 0, 0, 0, 0, 2.2, 0.3, 2.2), [0.55, 0.2, 0.18]);
  gondolaGeo.add(BOX, T(0, 0.45, -1.05, 0, 0, 0, 2.2, 0.9, 0.1), [0.6, 0.24, 0.2]);
  gondolaGeo.add(cyl(5, 0.04, 0.04, 2.2), T(0, 0, -1.1), IRON);
  gondolaGeo.add(sphere(5, 3), T(0, 2.2, -1.1, 0, 0, 0, 0.12), [1, 0.8, 0.45], 2);
  const gMesh = scene.mesh(gondolaGeo);
  const gondolas = [];
  for (let i = 0; i < GONDOLAS; i++) {
    const floor = { type: 'box', min: [0, 0, 0], max: [0, 0, 0] };
    const back = { type: 'box', min: [0, 0, 0], max: [0, 0, 0] };
    scene.colliders.push(floor, back);
    gondolas.push({ d: scene.add(gMesh, {}), floor, back, pos: [0, 0, 0] });
  }

  // Drehende Arme (bewegen sich nur, wenn du dich bewegst)
  const arms = [[0, -18], [-4, -30], [3, -42]].map(([x, z], i) => {
    const base = H(x, z);
    g.add(cyl(8, 0.5, 0.6, 2.2), T(x, base - 0.2, z), IRON);
    const d = scene.add(new Geo().add(BOX, T(3.6, 0, 0, 0, 0, 0, 7.2, 0.35, 0.35), BRASS, 0.15).add(sphere(6, 4), T(7.2, 0, 0, 0, 0, 0, 0.35), [1, 0.75, 0.4], 1.5), {});
    scene.cyl(x, z, 0.55, base, base + 2.2);
    const cols = [];
    for (let k = 0; k < 5; k++) { const c = { type: 'cyl', x: 0, z: 0, r: 0.45, y0: base, y1: base + 2.0 }; scene.colliders.push(c); cols.push(c); }
    return { x, z, base, d, cols, a: i * 2.1, speed: 0.75 - i * 0.12 };
  });
  scene.add(g, {});

  // Ziffer 6 in der Nabe
  const digitPos = [WHEEL[0], WHEEL[1] + 1.2, WHEEL[2] + 0.4];
  const digit = addDigit(scene, kit, 6, digitPos, ['#5a2a08', '#ffe0a0'], 'warm', 0.3);
  const digitAvailable = () => !game.save.carrying && !game.save.clockDigits.includes(6);
  scene.interact({
    pos: digitPos, r: 0.6, range: 2.8, label: `E – Ziffer ${digitText(6)} nehmen`, enabled: () => digitAvailable() && !scene.cutsceneRunning,
    use: () => {
      game.takeDigit(6, game.dialogue.get('room6.digitTake'), 'rewind');
      if (!game.save.flags.act2) setTimeout(startTwist, 1800);
    },
  });
  addReturnSpot(scene, game, 6, digitPos);
  addThing(scene, game, [arms[0].x, arms[0].base + 1.4, arms[0].z], 'zahnrad');

  // Fundstücke
  const minutePos = [0, 0, 0];
  const items = addItems(scene, game, 6, {
    r6_zahnrad: [1.5, H(1.5, 6) + 0.5, 6],
    r6_sanduhr: [-8, H(-8, -6) + 0.6, -6],
    r6_feder: [2, H(2, -24) + 0.7, -24],
    r6_wecker: [GP[0], gpy + 0.6, GP[1]],
    r6_minute: minutePos,
    r6_schraube: [3, PLAZA_TOP + 0.5, WHEEL[2] + 6],
    r6_kompass: [-14, H(-14, -36) + 0.6, -36],
    r6_sand: [10, H(10, -30) + 0.5, -30],
    r6_ticket: [6.5, WHEEL[1] + 0.6, WHEEL[2]],
    r6_herz: [WHEEL[0] - 0.9, WHEEL[1] + 0.6, WHEEL[2] + 0.4],
  }, kit, rand);

  // Schlafsand
  const nightRand = game.nightRand();
  const spots = [];
  for (let i = 0; i < 30; i++) {
    const a = nightRand() * Math.PI * 2, d = 4 + nightRand() * 40;
    const x = Math.cos(a) * d, z = -20 + Math.sin(a) * d;
    if (Math.hypot(x - WHEEL[0], z - WHEEL[2]) < 12) continue;
    spots.push([x, H(x, z) + 0.9, z]);
  }
  for (let k = 0; k < 4; k++) spots.push([2 + k * 2.6, WHEEL[1] + 0.9, WHEEL[2]]);
  const sand = addSand(scene, game, spots, rand);

  // Umgebung
  let fade = 1;
  scene.shadow = { range: 40 };
  scene.env = () => ({
    fog: { color: [0.78, 0.52, 0.34], near: 20, far: 85 },
    light: { dir: [-0.6, -0.45, -0.66], color: [0.85, 0.6, 0.4], skyAmb: [0.48, 0.38, 0.36], groundAmb: [0.44, 0.3, 0.2] },
    sky: {
      zenith: [0.2, 0.32, 0.42], horizon: [0.95, 0.62, 0.38], nadir: [0.5, 0.32, 0.2],
      sunDir: [0.6, 0.12, 0.79], sunCol: [1.0, 0.7, 0.42], stars: 0.15,
    },
    points: [{ pos: [WHEEL[0], WHEEL[1] + 1.5, WHEEL[2] + 1], color: [1.1, 0.8, 0.45], range: 10 }],
  });
  scene.envOverride = (env) => { if (fade < 0.999) env.sat = (env.sat ?? 1) * fade; };
  scene.onEnter = () => game.toastOnce('r6enter', game.dialogue.get('room6.enter'));

  // Regie: Am Horizont steht eine Gestalt. Sie kommt nur näher, wenn die Zeit läuft, also wenn du gehst.
  // Bei der Ziffer löst sie sich auf: Es war die Regenschirmfrau.
  const farGeo = buildUmbrellaWomanGeo();
  for (let i = 0; i < farGeo.c.length; i += 4) { farGeo.c[i] *= 0.12; farGeo.c[i + 1] *= 0.1; farGeo.c[i + 2] *= 0.12; farGeo.c[i + 3] = 0; }
  const far = { d: scene.add(farGeo, { unlit: true }), x: -38, z: -150 };
  far.d.visible = !game.save.flags.act2;
  const FAR_MIN = { sanft: 40, normal: 18, voll: 11 };

  // ---------- Die Szene mit der Regenschirmfrau ----------
  let woman = null, twistLine = -1;
  function startTwist() {
    if (scene.disposed) return;
    scene.cutsceneRunning = true;
    game.cutscene = true;
    game.music.stop();
    far.d.visible = false;
    game.director.silence(1.0);
    game.sfx.rain(true);
    const f = game.player.feetWorld();
    const fw = game.player.forwardWorld();
    const l = Math.hypot(fw[0], fw[2]) || 1;
    const wx = f[0] + fw[0] / l * 2.6, wz = f[2] + fw[2] / l * 2.6;
    woman = scene.add(buildUmbrellaWomanGeo(), { model: T(wx, f[1], wz, 0, Math.atan2(f[0] - wx, f[2] - wz), 0) });
    game.post.params.flash = 0.6;
    game.sfx.chime();
    game.player.pitch = 0.05;
    game.talk(game.dialogue.get('umbrella.twist'), game.dialogue.get('umbrella.name'), () => {
      game.post.params.flash = 0.8;
      game.sfx.rain(false);
      if (woman) woman.visible = false;
      game.director.stinger('release');
      fade = 1;
      game.save.flags.act2 = true;
      game.persist();
      game.cutscene = false;
      scene.cutsceneRunning = false;
      game.music.play(scene.music);
      setTimeout(() => game.hud.toast(game.dialogue.get('act2.title'), 5), 600);
    });
  }
  scene.onDispose = () => { scene.disposed = true; game.cutscene = false; };

  // Fluss der Zeit: 0 = Stillstand, 1 = läuft
  let flow = 0, wheelA = -Math.PI / 2 - 0.05;
  scene.update = (dt, t, cam) => {
    const pl = game.player;
    const moving = Math.hypot(pl.vel[0], pl.vel[2]) > 0.4 || !pl.onGround;
    flow += ((moving && !game.cutscene ? 1 : 0) - flow) * Math.min(1, dt * 6);
    const tdt = dt * flow;
    scene.clarityScale = flow;
    if (game.music.current && game.music.current.setFlow) game.music.current.setFlow(flow);

    compose(sandPlane.model, Math.round(cam.pos[0] / 2) * 2, 0, Math.round(cam.pos[2] / 2) * 2);

    // Gestalt am Horizont
    if (far.d.visible) {
      const f = pl.feetWorld(), dx = f[0] - far.x, dz = f[2] - far.z, d = Math.hypot(dx, dz);
      const minD = FAR_MIN[game.save.settings.grusel] ?? 18;
      if (d > minD) { const sp = 0.9 * tdt; far.x += dx / d * sp; far.z += dz / d * sp; }
      compose(far.d.model, far.x, H(far.x, far.z), far.z, 0, Math.atan2(dx, dz), 0);
      if (d < 60) game.director.pushTension(Math.min(0.5, (60 - d) / 80), 1);
    }

    // Rad und Gondeln
    wheelA += tdt * 0.12;
    compose(wheel.model, WHEEL[0], WHEEL[1], WHEEL[2] - 1.2, 0, 0, wheelA);
    for (let i = 0; i < GONDOLAS; i++) {
      const go = gondolas[i];
      const a = wheelA + (i / GONDOLAS) * Math.PI * 2;
      const x = WHEEL[0] + Math.cos(a) * WHEEL_R, y = WHEEL[1] + Math.sin(a) * WHEEL_R, z = WHEEL[2];
      const dx = x - go.pos[0], dy = y - go.pos[1], dz = z - go.pos[2];
      go.pos = [x, y, z];
      compose(go.d.model, x, y, z);
      go.floor.min = [x - 1.1, y - 0.3, z - 1.1]; go.floor.max = [x + 1.1, y, z + 1.1];
      go.back.min = [x - 1.1, y, z - 1.15]; go.back.max = [x + 1.1, y + 0.9, z - 0.95];
      if (pl.groundCol === go.floor && pl.onGround) { pl.pos[0] += dx; pl.pos[1] += dy; pl.pos[2] += dz; }
      if (i === 4) { minutePos[0] = x; minutePos[1] = y + 0.7; minutePos[2] = z + 0.3; }
    }
    // Arme
    for (const arm of arms) {
      arm.a += tdt * arm.speed;
      compose(arm.d.model, arm.x, arm.base + 1.4, arm.z, 0, arm.a, 0);
      arm.cols.forEach((c, k) => {
        const rr = 1.2 + k * 1.45;
        c.x = arm.x + Math.cos(arm.a) * rr;
        c.z = arm.z - Math.sin(arm.a) * rr;
      });
    }

    // Szene: Farbe weicht, während sie spricht, und kehrt zurück
    if (scene.cutsceneRunning && game.dlg.active) {
      twistLine = game.dlg.i;
      const target = twistLine >= 2 && twistLine <= 4 ? 0.2 : 1;
      fade += (target - fade) * Math.min(1, dt * 1.2);
    } else if (!scene.cutsceneRunning) fade += (1 - fade) * Math.min(1, dt * 2);

    digit.visible = digitAvailable();
    digit.update(t);
    items.update(t);
    sand.update(t, pl.toWorld([pl.pos[0], pl.pos[1] + 0.9, pl.pos[2]]));
    faceBillboards(scene, cam);
    wrapPlayer(pl, WRAP);
  };

  scene.spawn = { pos: [0, H(0, 9.5), 9.5], yaw: 0 };
  return scene;
}
