// Nachbearbeitungs-Kette: Szene → Helligkeitsfilter → Unschärfe → Zusammensetzen.
import { Program } from '../core/renderer.js';
import { FS_VS, BRIGHT_FS, BLUR_FS, COMPOSITE_FS } from './shaders/post.js';

function makeTarget(gl, w, h, hdr, depth) {
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  if (hdr) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
  else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const fb = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  let rb = null;
  if (depth) {
    rb = gl.createRenderbuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER, rb);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb);
  }
  const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  return { tex, fb, rb, w, h, ok };
}

function freeTarget(gl, t) {
  if (!t) return;
  gl.deleteTexture(t.tex);
  gl.deleteFramebuffer(t.fb);
  if (t.rb) gl.deleteRenderbuffer(t.rb);
}

export class PostFX {
  constructor(renderer) {
    this.r = renderer;
    const gl = renderer.gl;
    this.gl = gl;
    this.bright = new Program(gl, FS_VS, BRIGHT_FS, 'bright');
    this.blur = new Program(gl, FS_VS, BLUR_FS, 'blur');
    this.comp = new Program(gl, FS_VS, COMPOSITE_FS, 'composite');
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
    const gl = this.gl;
    const sw = Math.max(2, Math.floor(w * scale)), sh = Math.max(2, Math.floor(h * scale));
    if (this.scene && this.scene.w === sw && this.scene.h === sh) return;
    freeTarget(gl, this.scene); freeTarget(gl, this.bA); freeTarget(gl, this.bB);
    let hdr = this.r.hdr;
    this.scene = makeTarget(gl, sw, sh, hdr, true);
    if (!this.scene.ok && hdr) {
      freeTarget(gl, this.scene);
      hdr = false;
      this.scene = makeTarget(gl, sw, sh, false, true);
    }
    const bw = Math.max(2, sw >> 2), bh = Math.max(2, sh >> 2);
    this.bA = makeTarget(gl, bw, bh, hdr, false);
    this.bB = makeTarget(gl, bw, bh, hdr, false);
  }

  // Kleines Ziel für Bilder im Bild (Bildschirm in Zimmer 13)
  offscreen(w, h) { return makeTarget(this.gl, w, h, false, true); }
  freeOffscreen(t) { freeTarget(this.gl, t); }

  begin() {
    const gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.scene.fb);
    gl.viewport(0, 0, this.scene.w, this.scene.h);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  }

  end(time, outW, outH) {
    const gl = this.gl, P = this.params;
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    gl.bindVertexArray(this.r.emptyVao);
    gl.activeTexture(gl.TEXTURE0);
    if (P.bloom) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.bA.fb);
      gl.viewport(0, 0, this.bA.w, this.bA.h);
      this.bright.use();
      this.bright.i1('uSrc', 0);
      this.bright.f1('uThreshold', P.threshold);
      gl.bindTexture(gl.TEXTURE_2D, this.scene.tex);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      this.blur.use();
      this.blur.i1('uSrc', 0);
      for (let i = 0; i < 2; i++) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, this.bB.fb);
        this.blur.v2('uDir', (1 + i) / this.bA.w, 0);
        gl.bindTexture(gl.TEXTURE_2D, this.bA.tex);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.bindFramebuffer(gl.FRAMEBUFFER, this.bA.fb);
        this.blur.v2('uDir', 0, (1 + i) / this.bA.h);
        gl.bindTexture(gl.TEXTURE_2D, this.bB.tex);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, outW, outH);
    const c = this.comp.use();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.scene.tex);
    c.i1('uScene', 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.bA.tex);
    c.i1('uBloom', 1);
    c.f1('uBloomStrength', P.bloom ? P.bloomStrength : 0);
    c.f1('uTime', time);
    c.f1('uAberration', P.aberration);
    c.f1('uEdgeBlur', P.edgeBlur);
    c.f1('uGrain', P.grain);
    c.f1('uVignette', P.vignette);
    c.f1('uClarity', P.clarity);
    c.f1('uClarityPulse', P.clarityPulse);
    c.f1('uRingStrength', P.ringStrength);
    c.v3('uRingColor', P.ringColor);
    c.f1('uInk', P.ink);
    c.v3('uInkColor', P.inkColor);
    c.f1('uFlash', P.flash);
    c.f1('uBlink', P.blink);
    c.v3('uFlashColor', P.flashColor);
    c.f1('uDesat', P.desat);
    c.f1('uExposure', P.exposure);
    c.v2('uAspect', outW / Math.max(outH, 1), 1);
    c.v3('uTint', P.tint); c.f1('uSat', P.sat); c.f1('uContrast', P.contrast);
    c.f1('uHue', P.hue); c.f1('uWarp', P.warp); c.f1('uDream', P.dream); c.f1('uMirror', P.mirror || 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.activeTexture(gl.TEXTURE0);
  }
}
