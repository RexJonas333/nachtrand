// Nachbearbeitungs-Kette auf Three.js: Szene → Helligkeitsfilter → Unschärfe → Zusammensetzen.
// Gleiche Shader und Werte wie vorher, nur die Render-Ziele und das Zeichnen laufen über Three.js.
import * as THREE from '../../vendor/three/three.module.js';
import { rawMaterial, triangleGeometry } from '../core/renderer.js';
import { FS_VS, BRIGHT_FS, BLUR_FS, COMPOSITE_FS } from './shaders/post.js';

export class PostFX {
  constructor(renderer) {
    this.r = renderer;
    this.gl = renderer.gl;
    const v = (x) => ({ value: x });
    this.uBright = { uSrc: v(null), uThreshold: v(0.95) };
    this.uBlur = { uSrc: v(null), uDir: v(new THREE.Vector2()) };
    this.uComp = {
      uScene: v(null), uBloom: v(null), uBloomStrength: v(0.5), uTime: v(0), uAberration: v(0), uEdgeBlur: v(0), uGrain: v(0),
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
    this.scene = r.target(sw, sh, { hdr: true, depth: true });
    const bw = Math.max(2, sw >> 2), bh = Math.max(2, sh >> 2);
    this.bA = r.target(bw, bh, { hdr: true, depth: false });
    this.bB = r.target(bw, bh, { hdr: true, depth: false });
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

  end(time, outW, outH) {
    const P = this.params, R = this.r.three;
    if (P.bloom) {
      this.uBright.uSrc.value = this.scene.tex;
      this.uBright.uThreshold.value = P.threshold;
      this.run(this.passBright, this.bA);
      for (let i = 0; i < 2; i++) {
        this.uBlur.uSrc.value = this.bA.tex; this.uBlur.uDir.value.set((1 + i) / this.bA.w, 0);
        this.run(this.passBlur, this.bB);
        this.uBlur.uSrc.value = this.bB.tex; this.uBlur.uDir.value.set(0, (1 + i) / this.bA.h);
        this.run(this.passBlur, this.bA);
      }
    }
    const c = this.uComp;
    c.uScene.value = this.scene.tex;
    c.uBloom.value = this.bA.tex;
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
    this.run(this.passComp, null);
  }
}
