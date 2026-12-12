// Renderer auf Three.js (Engine-Wechsel, Phase 8).
// Nach außen dieselbe Schnittstelle wie der alte WebGL2-Renderer:
//   mesh(geo), disposeMesh(m), texFromCanvas(canvas, tex?), disposeTex(t), drawScene(drawables, cam, env, held?)
// Darunter arbeitet Three.js: Geometrie, Materialien, Render-Ziele, Zeichenreihenfolge, Statistik.
// Die Low-Poly-Shader bleiben gleich (ShaderMaterial in GLSL 3). So sieht alles aus wie vorher,
// und die Grafik-Phasen bauen auf Three.js-Licht, Schatten und Nachbearbeitung auf.
import * as THREE from '../../vendor/three/three.module.js';
import { WORLD_VS, WORLD_FS, DEPTH_FS } from '../render/shaders/world.js';
import { SKY_VS, SKY_FS } from '../render/shaders/sky.js';
import { m4, multiply, invert, lookAt } from './math.js';

// Orthografische Projektion (für die Schattenkarte)
function ortho(o, l, r, b, t, n, f) {
  o.fill(0);
  o[0] = 2 / (r - l); o[5] = 2 / (t - b); o[10] = -2 / (f - n);
  o[12] = -(r + l) / (r - l); o[13] = -(t + b) / (t - b); o[14] = -(f + n) / (f - n); o[15] = 1;
  return o;
}

// Eigene GLSL-Quellen für Three.js vorbereiten: Three setzt die Versionszeile selbst,
// Attribute werden über den Namen verbunden.
export function glsl3(src) {
  return src.replace(/^\s*#version 300 es\s*\n/, '').replace(/layout\(location\s*=\s*\d+\)\s*/g, '');
}

export function rawMaterial(vs, fs, uniforms, opts = {}) {
  return new THREE.RawShaderMaterial({
    vertexShader: glsl3(vs), fragmentShader: glsl3(fs), uniforms, glslVersion: THREE.GLSL3,
    side: THREE.DoubleSide, depthTest: opts.depthTest ?? true, depthWrite: opts.depthWrite ?? true,
    transparent: !!opts.transparent, blending: opts.blending ?? THREE.NormalBlending,
  });
}

// Drei Ecken für bildschirmfüllende Dreiecke (Himmel, Nachbearbeitung). Der Shader rechnet mit gl_VertexID.
export function triangleGeometry() {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3));
  return g;
}

const V3 = (a) => new THREE.Vector3(a[0], a[1], a[2]);

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.three = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
    this.three.autoClear = false;
    this.three.sortObjects = true;
    this.gl = this.three.getContext();
    this.hdr = true;
    this.stats = { draws: 0, tris: 0 };
    this._vp = m4();
    this._ivp = m4();
    this.dummyCam = new THREE.Camera();
    this.whiteTex = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
    this.whiteTex.needsUpdate = true;

    // Gemeinsame Umgebungswerte für alle Weltmaterialien
    this.env = {
      uViewProj: { value: new THREE.Matrix4() }, uCamPos: { value: new THREE.Vector3() },
      uFogColor: { value: new THREE.Vector3() }, uFogNear: { value: 10 }, uFogFar: { value: 100 },
      uLightDir: { value: new THREE.Vector3(0, -1, 0) }, uLightCol: { value: new THREE.Vector3(1, 1, 1) },
      uSkyAmb: { value: new THREE.Vector3() }, uGroundAmb: { value: new THREE.Vector3() },
      uPointCount: { value: 0 }, uPointPos: { value: new Float32Array(24) }, uPointCol: { value: new Float32Array(24) }, uPointRange: { value: new Float32Array(8) },
      uTime: { value: 0 }, uRainOrigin: { value: new THREE.Vector3() },
      uShadowMap: { value: null }, uLightVP: { value: new THREE.Matrix4() }, uShadowOn: { value: 0 }, uShadowTexel: { value: 1 / 1024 }, uShadowTaps: { value: 8 },
      uRim: { value: 0 },
    };
    // Schattenkarte: Größe kommt aus der Grafikqualität (0 = aus)
    this.shadowSize = 0;
    this.shadowRT = null;
    this._lv = m4(); this._lp = m4(); this._lvp = m4();
    // Pro Objekt: Werte, die vor jedem Zeichnen gesetzt werden
    const per = () => ({
      uModel: { value: new THREE.Matrix4() }, uWobble: { value: 0 }, uSat: { value: 1 }, uAlpha: { value: 1 }, uEmiBoost: { value: 1 },
      uPattern: { value: 0 }, uMirror: { value: 0 }, uRain: { value: 0 }, uRainVel: { value: new THREE.Vector3() }, uTerrain: { value: 0 },
      uHeld: { value: 0 }, uUnlit: { value: 0 }, uTint: { value: new THREE.Vector3(1, 1, 1) }, uTex: { value: this.whiteTex }, uUseTex: { value: 0 },
    });
    const mk = (opts) => {
      const p = per();
      const m = rawMaterial(WORLD_VS, WORLD_FS, { ...this.env, ...p }, opts);
      m.per = p;
      return m;
    };
    // Tiefe für die Schattenkarte: eigener Blickwinkel, sonst wie die Welt (Wellen, Dünen)
    const dp = per();
    this.depthMat = rawMaterial(WORLD_VS, DEPTH_FS, { ...this.env, ...dp, uViewProj: { value: new THREE.Matrix4() } }, {});
    this.depthMat.per = dp;
    this.mats = {
      opaque: mk({}),
      alpha: mk({ transparent: true, depthWrite: false, blending: THREE.NormalBlending }),
      add: mk({ transparent: true, depthWrite: false, blending: THREE.CustomBlending }),
    };
    const add = this.mats.add;
    add.blendSrc = THREE.SrcAlphaFactor; add.blendDst = THREE.OneFactor; add.blendEquation = THREE.AddEquation;
    add.blendSrcAlpha = THREE.SrcAlphaFactor; add.blendDstAlpha = THREE.OneFactor;
    this.mats.alpha.blending = THREE.CustomBlending;
    this.mats.alpha.blendSrc = THREE.SrcAlphaFactor; this.mats.alpha.blendDst = THREE.OneMinusSrcAlphaFactor;

    // Himmel
    this.skyU = {
      uInvViewProj: { value: new THREE.Matrix4() }, uCamPos: { value: new THREE.Vector3() },
      uZenith: { value: new THREE.Vector3() }, uHorizon: { value: new THREE.Vector3() }, uNadir: { value: new THREE.Vector3() },
      uZenith2: { value: new THREE.Vector3() }, uHorizon2: { value: new THREE.Vector3() }, uNadir2: { value: new THREE.Vector3() },
      uMix: { value: 0 }, uSunDir: { value: new THREE.Vector3() }, uSunCol: { value: new THREE.Vector3() },
      uSunDir2: { value: new THREE.Vector3() }, uSunCol2: { value: new THREE.Vector3() },
      uStars: { value: 0 }, uStars2: { value: 0 }, uTime: { value: 0 },
    };
    this.skyMesh = new THREE.Mesh(triangleGeometry(), rawMaterial(SKY_VS, SKY_FS, this.skyU, { depthTest: false, depthWrite: false }));
    this.skyMesh.frustumCulled = false;

    this.scene3 = new THREE.Scene();
    this.scene3.matrixAutoUpdate = false;
    this.heldScene = new THREE.Scene();
    this.pool = [];      // wiederverwendete Three-Objekte
  }

  // ---------- Geometrie und Texturen ----------
  mesh(geo) {
    const g = new THREE.BufferGeometry();
    const pos = new THREE.BufferAttribute(new Float32Array(geo.p), 3);
    g.setAttribute('aPos', pos);
    g.setAttribute('position', pos);
    g.setAttribute('aNrm', new THREE.BufferAttribute(new Float32Array(geo.n), 3));
    g.setAttribute('aCol', new THREE.BufferAttribute(new Float32Array(geo.c), 4));
    g.setAttribute('aUv', new THREE.BufferAttribute(new Float32Array(geo.u), 2));
    return { geometry: g, vao: g, count: geo.p.length / 3, tris: geo.p.length / 9 };
  }
  disposeMesh(mesh) {
    if (!mesh || !mesh.geometry) return;
    mesh.geometry.dispose();
    mesh.geometry = null;
  }
  texFromCanvas(canvas, tex = null) {
    if (tex) { tex.needsUpdate = true; return tex; }
    const t = new THREE.CanvasTexture(canvas);
    t.flipY = true;
    t.generateMipmaps = true;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.magFilter = THREE.LinearFilter;
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    t.colorSpace = THREE.NoColorSpace;
    return t;
  }
  disposeTex(t) { if (t && t !== this.whiteTex && t.dispose) t.dispose(); }

  // Render-Ziel (Bild im Bild, Nachbearbeitung)
  target(w, h, { hdr = false, depth = true } = {}) {
    const rt = new THREE.WebGLRenderTarget(w, h, {
      type: hdr ? THREE.HalfFloatType : THREE.UnsignedByteType, depthBuffer: depth,
      minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false, colorSpace: THREE.NoColorSpace,
    });
    return { rt, tex: rt.texture, w, h, ok: true };
  }
  freeTarget(t) { if (t && t.rt) t.rt.dispose(); }
  bindTarget(t) { this.three.setRenderTarget(t ? t.rt : null); }
  clear(color = true, depth = true) {
    this.three.setClearColor(0x000000, 1);
    this.three.clear(color, depth, false);
  }

  // ---------- Zeichnen ----------
  obj(i) {
    let o = this.pool[i];
    if (!o) {
      o = new THREE.Mesh(undefined, this.mats.opaque);
      o.matrixAutoUpdate = false;
      o.frustumCulled = false;
      o.onBeforeRender = (r, sc, cam, geo, mat) => this.perObject(o.userData.d, mat);
      this.pool[i] = o;
    }
    return o;
  }

  perObject(d, mat) {
    const u = mat.per, env = this.curEnv;
    u.uModel.value.fromArray(d.model);
    u.uWobble.value = (d.wobble || 0) * (env.wobbleScale ?? 1);
    u.uSat.value = (d.sat ?? 1) * (env.sat ?? 1);
    u.uAlpha.value = d.alpha ?? 1;
    u.uEmiBoost.value = d.emiBoost ?? 1;
    u.uPattern.value = d.pattern || 0;
    u.uMirror.value = d.mirror ? 1 : 0;
    u.uRain.value = d.rain || 0;
    if (d.rain) { const v = d.rainVel || [d.rain, -1.2, 0]; u.uRainVel.value.set(v[0], v[1], v[2]); }
    u.uTerrain.value = d.terrain || 0;
    u.uUnlit.value = d.unlit ? 1 : 0;
    u.uHeld.value = this.heldPass ? 1 : 0;
    const tn = d.tint || [1, 1, 1];
    u.uTint.value.set(tn[0], tn[1], tn[2]);
    u.uTex.value = d.tex || this.whiteTex;
    u.uUseTex.value = d.tex ? 1 : 0;
    mat.uniformsNeedUpdate = true;
  }

  setEnv(cam, env) {
    const E = this.env;
    E.uViewProj.value.fromArray(this._vp);
    E.uCamPos.value.set(cam.pos[0], cam.pos[1], cam.pos[2]);
    E.uFogColor.value.copy(V3(env.fog.color));
    E.uFogNear.value = env.fog.near;
    E.uFogFar.value = env.fog.far;
    E.uLightDir.value.copy(V3(env.light.dir));
    E.uLightCol.value.copy(V3(env.light.color));
    E.uSkyAmb.value.copy(V3(env.light.skyAmb));
    E.uGroundAmb.value.copy(V3(env.light.groundAmb));
    // Die 8 nächsten Lichter (nach Abstand und Reichweite)
    let pts = env.points || [];
    if (pts.length > 8) {
      const c = cam.pos, score = (p) => Math.hypot(p.pos[0] - c[0], p.pos[1] - c[1], p.pos[2] - c[2]) - p.range;
      pts = pts.slice().sort((a, b) => score(a) - score(b));
    }
    const n = Math.min(8, pts.length);
    E.uPointCount.value = n;
    for (let i = 0; i < n; i++) {
      E.uPointPos.value.set(pts[i].pos, i * 3);
      E.uPointCol.value.set(pts[i].color, i * 3);
      E.uPointRange.value[i] = pts[i].range;
    }
    E.uTime.value = env.time;
    E.uRainOrigin.value.set(cam.pos[0], cam.pos[1], cam.pos[2]);
  }

  setSky(cam, env) {
    const U = this.skyU, sk = env.sky;
    U.uInvViewProj.value.fromArray(this._ivp);
    U.uCamPos.value.set(cam.pos[0], cam.pos[1], cam.pos[2]);
    U.uZenith.value.copy(V3(sk.zenith)); U.uHorizon.value.copy(V3(sk.horizon)); U.uNadir.value.copy(V3(sk.nadir));
    U.uZenith2.value.copy(V3(sk.zenith2 || sk.zenith)); U.uHorizon2.value.copy(V3(sk.horizon2 || sk.horizon)); U.uNadir2.value.copy(V3(sk.nadir2 || sk.nadir));
    U.uMix.value = sk.mix || 0;
    U.uSunDir.value.copy(V3(sk.sunDir)); U.uSunCol.value.copy(V3(sk.sunCol));
    U.uSunDir2.value.copy(V3(sk.sunDir2 || sk.sunDir)); U.uSunCol2.value.copy(V3(sk.sunCol2 || sk.sunCol));
    U.uStars.value = sk.stars; U.uStars2.value = sk.stars2 ?? sk.stars;
    U.uTime.value = env.time;
  }

  setShadowQuality(size, taps = 8) {
    if (size === this.shadowSize) { this.env.uShadowTaps.value = taps; return; }
    if (this.shadowRT) { this.shadowRT.dispose(); this.shadowRT = null; }
    this.shadowSize = size;
    this.env.uShadowTaps.value = taps;
    if (!size) return;
    const rt = new THREE.WebGLRenderTarget(size, size, { depthBuffer: true, generateMipmaps: false });
    rt.depthTexture = new THREE.DepthTexture(size, size);
    rt.depthTexture.type = THREE.UnsignedIntType;
    rt.depthTexture.minFilter = rt.depthTexture.magFilter = THREE.NearestFilter;
    this.shadowRT = rt;
    this.env.uShadowTexel.value = 1 / size;
  }

  // Tiefe aus Sicht des Lichts in die Schattenkarte. Liefert die Zahl benutzter Pool-Objekte.
  shadowPass(drawables, cam, env) {
    const L = env.light.dir, len = Math.hypot(L[0], L[1], L[2]) || 1;
    const l = [L[0] / len, L[1] / len, L[2] / len];
    if (l[1] > -0.08) return 0;                         // Licht von unten oder flach: keine Schatten
    const sh = env.shadow || {};
    const R = sh.range || 26;
    // Mitte etwas vor der Kamera, damit der sichtbare Bereich abgedeckt ist
    const v = cam.view, fwd = [-v[2], -v[6], -v[10]];
    const c = [cam.pos[0] + fwd[0] * R * 0.45, cam.pos[1], cam.pos[2] + fwd[2] * R * 0.45];
    const D = 140;
    const up = Math.abs(l[1]) > 0.98 ? [0, 0, 1] : [0, 1, 0];
    lookAt(this._lv, [c[0] - l[0] * D, c[1] - l[1] * D, c[2] - l[2] * D], c, up);
    // Auf Texel einrasten: kein Flimmern beim Gehen
    const texel = (2 * R) / this.shadowSize;
    this._lv[12] = Math.round(this._lv[12] / texel) * texel;
    this._lv[13] = Math.round(this._lv[13] / texel) * texel;
    ortho(this._lp, -R, R, -R, R, 1, D + 120);
    multiply(this._lvp, this._lp, this._lv);
    this.depthMat.uniforms.uViewProj.value.fromArray(this._lvp);
    const sc = this.scene3;
    sc.children.length = 0;
    let i = 0;
    for (const d of drawables) {
      if (!d.visible || !d.mesh || !d.mesh.geometry || d.unlit || d.additive || d.transparent || d.rain || d.noShadow) continue;
      const o = this.obj(i++);
      o.geometry = d.mesh.geometry; o.material = this.depthMat; o.userData.d = d; o.renderOrder = 0;
      sc.children.push(o);
    }
    const Rr = this.three, prev = Rr.getRenderTarget();
    Rr.setRenderTarget(this.shadowRT);
    Rr.setClearColor(0xffffff, 1);
    Rr.clear(true, true, false);
    Rr.render(sc, this.dummyCam);
    Rr.setRenderTarget(prev);
    this.env.uShadowMap.value = this.shadowRT.depthTexture;
    this.env.uLightVP.value.fromArray(this._lvp);
    this.env.uShadowOn.value = 1;
    return i;
  }

  // env: { fog, light, sky, points, sat, time, wobbleScale, shadow, rim }
  drawScene(drawables, cam, env, held = null) {
    const R = this.three;
    multiply(this._vp, cam.proj, cam.view);
    invert(this._ivp, this._vp);
    this.curEnv = env;
    this.setEnv(cam, env);
    this.setSky(cam, env);
    R.info.autoReset = false;
    R.info.reset();

    // Schatten der Hauptlichtquelle
    this.env.uShadowOn.value = 0;
    this.env.uRim.value = env.rim ?? 0;
    let i = 0;
    if (this.shadowSize && env.shadow !== false && drawables.length) i = this.shadowPass(drawables, cam, env);

    // Himmel
    const sc = this.scene3;
    sc.children.length = 0;
    this.skyMesh.renderOrder = -1e9;
    sc.children.push(this.skyMesh);

    // Welt: undurchsichtig, dann durchsichtig von hinten nach vorn (eigene Sortierung wie bisher)
    const opaque = [], trans = [];
    for (const d of drawables) {
      if (!d.visible || !d.mesh || !d.mesh.geometry) continue;
      if (d.rain) { trans.push(d); continue; }
      (d.transparent || d.additive ? trans : opaque).push(d);
    }
    for (const d of trans) {
      const m = d.model;
      d._dist = d.rain ? 1e9 : Math.hypot(m[12] - cam.pos[0], m[13] - cam.pos[1], m[14] - cam.pos[2]) + (d.sortBias || 0);
    }
    trans.sort((a, b) => b._dist - a._dist);
    const put = (d, mat, order) => {
      const o = this.obj(i++);
      o.geometry = d.mesh.geometry;
      o.material = mat;
      o.userData.d = d;
      o.renderOrder = order;
      sc.children.push(o);
    };
    opaque.forEach((d) => put(d, this.mats.opaque, 0));
    trans.forEach((d, k) => put(d, d.additive ? this.mats.add : this.mats.alpha, 1 + k));
    R.render(sc, this.dummyCam);

    // Gegenstand in der Hand: eigene Tiefe, kein Nebel
    if (held && held.length) {
      this.heldPass = true;
      const fn = this.env.uFogNear.value, ff = this.env.uFogFar.value;
      this.env.uFogNear.value = 1e5; this.env.uFogFar.value = 2e5;
      const hs = this.heldScene;
      hs.children.length = 0;
      for (const d of held) {
        const o = this.obj(i++);
        o.geometry = d.mesh.geometry; o.material = this.mats.opaque; o.userData.d = d; o.renderOrder = 0;
        hs.children.push(o);
      }
      R.render(hs, this.dummyCam);
      this.heldPass = false;
      this.env.uFogNear.value = fn; this.env.uFogFar.value = ff;
    }
    this.stats.draws = R.info.render.calls;
    this.stats.tris = Math.round(R.info.render.triangles);
  }
}
