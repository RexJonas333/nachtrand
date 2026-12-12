// Nachbearbeitungs-Kette auf Three.js: Szene → Helligkeitsfilter → Unschärfe → Zusammensetzen.
// Gleiche Shader und Werte wie vorher, nur die Render-Ziele und das Zeichnen laufen über Three.js.
import * as THREE from '../../vendor/three/three.module.js';
import { rawMaterial, triangleGeometry } from '../core/renderer.js';
import { FS_VS, BRIGHT_FS, BLUR_FS, COMPOSITE_FS, AO_FS, FXAA_FS, SHAFTS_FS } from './shaders/post.js';

export class PostFX {
  constructor(renderer) {
    this.r = renderer;
    this.gl = renderer.gl;
    const v = (x) => ({ value: x });
    this.uBright = { uSrc: v(null), uThreshold: v(0.95) };
    this.uBlur = { uSrc: v(null), uDir: v(new THREE.Vector2()) };
    this.uAO = { uDepth: v(null), uInvProj: v(new THREE.Matrix4()), uProj: v(new THREE.Matrix4()), uRadius: v(1.0), uStrength: v(1) };
    this.uComp = {
      uScene: v(null), uBloom: v(null), uBloom2: v(null), uBloom3: v(null), uBloomWide: v(1), uAO: v(null), uAOStrength: v(0), uDebugView: v(0), uShafts: v(null), uShaftStrength: v(0), uBloomStrength: v(0.5), uTime: v(0), uAberration: v(0), uEdgeBlur: v(0), uGrain: v(0),
      uVignette: v(0), uClarity: v(1), uClarityPulse: v(0), uRingStrength: v(0), uRingColor: v(new THREE.Vector3()),
      uInk: v(0), uInkColor: v(new THREE.Vector3()), uFlash: v(0), uBlink: v(0), uFlashColor: v(new THREE.Vector3()),
      uDesat: v(0), uExposure: v(1), uAspect: v(new THREE.Vector2(1, 1)), uTint: v(new THREE.Vector3(1, 1, 1)),
      uSat: v(1), uContrast: v(1), uHue: v(0), uWarp: v(0), uDream: v(0), uMirror: v(0),
    };
    const pass = (fs, u) => {
      const m = new THREE.Mesh(triangleGeometry(), rawMaterial(FS_VS, fs, u, { depthTest: false, depthWrite: false }));
      m.frustumCulled = false;
      const s = new THREE.Scene();
      s.add(m);
      return s;
    };
    this.passBright = pass(BRIGHT_FS, this.uBright);
    this.passBlur = pass(BLUR_FS, this.uBlur);
    this.passComp = pass(COMPOSITE_FS, this.uComp);
    this.passAO = pass(AO_FS, this.uAO);
    this.uFxaa = { uSrc: v(null), uPx: v(new THREE.Vector2()) };
    this.passFxaa = pass(FXAA_FS, this.uFxaa);
    this.uShafts = { uSrc: v(null), uSun: v(new THREE.Vector2(0.5, 0.5)), uDecay: v(0.965) };
    this.passShafts = pass(SHAFTS_FS, this.uShafts);
    this.shafts = 0;   // Stärke der Lichtstrahlen in dieser Szene (0 = aus), Sonne in Bildkoordinaten: sunUv
    this.fxaa = false;
    this.out = null;
    this.ao = 0;            // Stärke der Umgebungsverdeckung (0 = aus), kommt aus der Grafikqualität
    this.wideBloom = true;
    this.cam = new THREE.Camera();
    this.scene = null; this.bA = null; this.bB = null;
    this.params = {
      bloom: true, bloomStrength: 0.5, threshold: 0.95, ringStrength: 0,
      aberration: 0.006, edgeBlur: 0.6, grain: 0.035, vignette: 0.55,
      clarity: 1, clarityPulse: 0, ringColor: [1.0, 0.86, 0.62],
      ink: 0, inkColor: [0.07, 0.05, 0.13],
      flash: 0, flashColor: [1, 0.97, 0.94], blink: 0,
      desat: 0, exposure: 0.95,
      tint: [1, 1, 1], sat: 1, contrast: 1, hue: 0, warp: 0, dream: 0, mirror: 0,
    };
  }

  resize(w, h, scale) {
    const sw = Math.max(2, Math.floor(w * scale)), sh = Math.max(2, Math.floor(h * scale));
    if (this.scene && this.scene.w === sw && this.scene.h === sh) return;
    const r = this.r;
    r.freeTarget(this.scene); r.freeTarget(this.bA); r.freeTarget(this.bB);
    for (const t of [this.bC, this.bD, this.bE, this.bF, this.aoA, this.aoB]) r.freeTarget(t);
    this.scene = r.target(sw, sh, { hdr: true, depth: true });
    // Tiefe der Szene als Textur (für die Umgebungsverdeckung)
    this.scene.rt.depthTexture = new THREE.DepthTexture(sw, sh);
    this.scene.rt.depthTexture.type = THREE.UnsignedIntType;
    const bw = Math.max(2, sw >> 2), bh = Math.max(2, sh >> 2);
    this.bA = r.target(bw, bh, { hdr: true, depth: false });
    this.bB = r.target(bw, bh, { hdr: true, depth: false });
    const cw = Math.max(2, bw >> 1), ch = Math.max(2, bh >> 1), ew = Math.max(2, cw >> 1), eh = Math.max(2, ch >> 1);
    this.bC = r.target(cw, ch, { hdr: true, depth: false }); this.bD = r.target(cw, ch, { hdr: true, depth: false });
    this.bE = r.target(ew, eh, { hdr: true, depth: false }); this.bF = r.target(ew, eh, { hdr: true, depth: false });
    const aw = Math.max(2, sw >> 1), ah = Math.max(2, sh >> 1);
    this.aoA = r.target(aw, ah, { hdr: false, depth: false }); this.aoB = r.target(aw, ah, { hdr: false, depth: false });
  }

  // Kleines Ziel für Bilder im Bild (Bildschirm in Zimmer 13)
  offscreen(w, h) { return this.r.target(w, h, { hdr: false, depth: true }); }
  freeOffscreen(t) { this.r.freeTarget(t); }

  begin() {
    this.r.bindTarget(this.scene);
    this.r.clear(true, true);
  }

  run(scene, target) {
    const R = this.r.three;
    R.setRenderTarget(target ? target.rt : null);
    R.render(scene, this.cam);
  }

  // Projektion der Kamera (für die Umgebungsverdeckung)
  setCamera(proj) {
    this.uAO.uProj.value.fromArray(proj);
    this.uAO.uInvProj.value.copy(this.uAO.uProj.value).invert();
  }

  blur(src, tmp, w, h, rounds = 2) {
    for (let i = 0; i < rounds; i++) {
      this.uBlur.uSrc.value = src.tex; this.uBlur.uDir.value.set((1 + i) / w, 0);
      this.run(this.passBlur, tmp);
      this.uBlur.uSrc.value = tmp.tex; this.uBlur.uDir.value.set(0, (1 + i) / h);
      this.run(this.passBlur, src);
    }
  }

  end(time, outW, outH) {
    const P = this.params, R = this.r.three;
    if (P.bloom) {
      this.uBright.uSrc.value = this.scene.tex;
      this.uBright.uThreshold.value = P.threshold;
      this.run(this.passBright, this.bA);
      this.blur(this.bA, this.bB, this.bA.w, this.bA.h);
      if (this.wideBloom) {
        // Weitere Stufen: halbe und viertel Größe, je weich verwischt
        this.uBlur.uSrc.value = this.bA.tex; this.uBlur.uDir.value.set(0, 0); this.run(this.passBlur, this.bC);
        this.blur(this.bC, this.bD, this.bC.w, this.bC.h);
        this.uBlur.uSrc.value = this.bC.tex; this.uBlur.uDir.value.set(0, 0); this.run(this.passBlur, this.bE);
        this.blur(this.bE, this.bF, this.bE.w, this.bE.h);
      }
    }
    // Lichtstrahlen: aus dem verwischten Leuchten zur Sonne hin
    const shafts = P.bloom ? this.shafts : 0;
    if (shafts > 0 && this.sunUv) {
      this.uShafts.uSrc.value = this.bA.tex;
      this.uShafts.uSun.value.set(this.sunUv[0], this.sunUv[1]);
      this.run(this.passShafts, this.bB);
    }
    if (this.ao > 0) {
      this.uAO.uDepth.value = this.scene.rt.depthTexture;
      this.uAO.uStrength.value = 1;
      this.run(this.passAO, this.aoA);
      this.blur(this.aoA, this.aoB, this.aoA.w, this.aoA.h, 2);
    }
    const c = this.uComp;
    c.uScene.value = this.scene.tex;
    c.uBloom.value = this.bA.tex;
    c.uBloom2.value = this.bC.tex; c.uBloom3.value = this.bE.tex;
    c.uBloomWide.value = P.bloom && this.wideBloom ? 1 : 0;
    c.uShafts.value = this.bB.tex;
    c.uShaftStrength.value = shafts > 0 && this.sunUv ? shafts * this.sunUv[2] : 0;
    c.uAO.value = this.aoA.tex; c.uAOStrength.value = this.ao * (P.aoMul ?? 1);
    c.uBloomStrength.value = P.bloom ? P.bloomStrength : 0;
    c.uTime.value = time;
    c.uAberration.value = P.aberration; c.uEdgeBlur.value = P.edgeBlur; c.uGrain.value = P.grain; c.uVignette.value = P.vignette;
    c.uClarity.value = P.clarity; c.uClarityPulse.value = P.clarityPulse; c.uRingStrength.value = P.ringStrength;
    c.uRingColor.value.fromArray(P.ringColor); c.uInk.value = P.ink; c.uInkColor.value.fromArray(P.inkColor);
    c.uFlash.value = P.flash; c.uBlink.value = P.blink; c.uFlashColor.value.fromArray(P.flashColor);
    c.uDesat.value = P.desat; c.uExposure.value = P.exposure;
    c.uAspect.value.set(outW / Math.max(outH, 1), 1);
    c.uTint.value.fromArray(P.tint); c.uSat.value = P.sat; c.uContrast.value = P.contrast;
    c.uHue.value = P.hue; c.uWarp.value = P.warp; c.uDream.value = P.dream; c.uMirror.value = P.mirror || 0;
    if (this.fxaa) {
      // Erst ins Zwischenbild, dann mit Kantenglättung auf den Bildschirm
      if (!this.out || this.out.w !== outW || this.out.h !== outH) { this.r.freeTarget(this.out); this.out = this.r.target(outW, outH, { hdr: false, depth: false }); }
      this.run(this.passComp, this.out);
      this.uFxaa.uSrc.value = this.out.tex;
      this.uFxaa.uPx.value.set(1 / outW, 1 / outH);
      this.run(this.passFxaa, null);
    } else this.run(this.passComp, null);
  }
}
