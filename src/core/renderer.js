// WebGL2-Renderer: Programme, Meshes, Texturen und das Zeichnen einer Szene.
import { WORLD_VS, WORLD_FS } from '../render/shaders/world.js';
import { SKY_VS, SKY_FS } from '../render/shaders/sky.js';
import { m4, multiply, invert } from './math.js';

export class Program {
  constructor(gl, vs, fs, name) {
    this.gl = gl;
    const p = gl.createProgram();
    gl.attachShader(p, compile(gl, gl.VERTEX_SHADER, vs, name));
    gl.attachShader(p, compile(gl, gl.FRAGMENT_SHADER, fs, name));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      throw new Error(`Programm ${name}: ${gl.getProgramInfoLog(p)}`);
    }
    this.p = p;
    this.loc = new Map();
  }
  u(name) {
    let l = this.loc.get(name);
    if (l === undefined) {
      l = this.gl.getUniformLocation(this.p, name);
      this.loc.set(name, l);
    }
    return l;
  }
  use() { this.gl.useProgram(this.p); return this; }
  f1(n, v) { this.gl.uniform1f(this.u(n), v); }
  i1(n, v) { this.gl.uniform1i(this.u(n), v); }
  v2(n, a, b) { this.gl.uniform2f(this.u(n), a, b); }
  v3(n, v) { this.gl.uniform3f(this.u(n), v[0], v[1], v[2]); }
  m4(n, m) { this.gl.uniformMatrix4fv(this.u(n), false, m); }
}

function compile(gl, type, src, name) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    throw new Error(`Shader ${name}: ${gl.getShaderInfoLog(s)}`);
  }
  return s;
}

export class Renderer {
  constructor(canvas) {
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
    if (!gl) throw new Error('WebGL2 wird von diesem Browser nicht unterstützt.');
    this.gl = gl;
    this.canvas = canvas;
    this.hdr = !!gl.getExtension('EXT_color_buffer_float') || !!gl.getExtension('EXT_color_buffer_half_float');
    this.world = new Program(gl, WORLD_VS, WORLD_FS, 'world');
    this.sky = new Program(gl, SKY_VS, SKY_FS, 'sky');
    this.emptyVao = gl.createVertexArray();
    this.whiteTex = this.texFromPixels(1, 1, new Uint8Array([255, 255, 255, 255]));
    this.stats = { draws: 0, tris: 0 };
    this._vp = m4();
    this._ivp = m4();
  }

  mesh(geo) {
    const gl = this.gl;
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const bufs = [];
    const attr = (loc, data, size) => {
      const b = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
      bufs.push(b);
    };
    attr(0, geo.p, 3);
    attr(1, geo.n, 3);
    attr(2, geo.c, 4);
    attr(3, geo.u, 2);
    gl.bindVertexArray(null);
    return { vao, bufs, count: geo.p.length / 3, tris: geo.p.length / 9 };
  }

  disposeMesh(mesh) {
    if (!mesh) return;
    const gl = this.gl;
    for (const b of mesh.bufs) gl.deleteBuffer(b);
    gl.deleteVertexArray(mesh.vao);
    mesh.bufs = [];
  }

  texFromPixels(w, h, px) {
    const gl = this.gl;
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, px);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    return t;
  }

  texFromCanvas(canvas, tex = null) {
    const gl = this.gl;
    const t = tex || gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }

  disposeTex(t) { if (t && t !== this.whiteTex) this.gl.deleteTexture(t); }

  // env: { fog, light, sky, points, sat, time, wobbleScale }
  drawScene(drawables, cam, env, held = null) {
    const gl = this.gl;
    this.stats.draws = 0;
    this.stats.tris = 0;
    multiply(this._vp, cam.proj, cam.view);
    invert(this._ivp, this._vp);

    // Himmel
    gl.disable(gl.DEPTH_TEST);
    gl.depthMask(false);
    gl.disable(gl.BLEND);
    const s = this.sky.use();
    const sk = env.sky;
    s.m4('uInvViewProj', this._ivp);
    s.v3('uCamPos', cam.pos);
    s.v3('uZenith', sk.zenith); s.v3('uHorizon', sk.horizon); s.v3('uNadir', sk.nadir);
    s.v3('uZenith2', sk.zenith2 || sk.zenith); s.v3('uHorizon2', sk.horizon2 || sk.horizon); s.v3('uNadir2', sk.nadir2 || sk.nadir);
    s.f1('uMix', sk.mix || 0);
    s.v3('uSunDir', sk.sunDir); s.v3('uSunCol', sk.sunCol);
    s.v3('uSunDir2', sk.sunDir2 || sk.sunDir); s.v3('uSunCol2', sk.sunCol2 || sk.sunCol);
    s.f1('uStars', sk.stars); s.f1('uStars2', sk.stars2 ?? sk.stars);
    s.f1('uTime', env.time);
    gl.bindVertexArray(this.emptyVao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    this.stats.draws++;

    // Welt
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.depthMask(true);
    gl.disable(gl.CULL_FACE);
    const w = this.world.use();
    this.setEnv(w, cam, env);

    const opaque = [], trans = [];
    for (const d of drawables) {
      if (!d.visible || !d.mesh) continue;
      if (d.rain) { trans.push(d); continue; }
      (d.transparent || d.additive ? trans : opaque).push(d);
    }
    for (const d of opaque) this.drawOne(w, d, env);

    if (trans.length) {
      for (const d of trans) {
        const m = d.model;
        if (d.rain) { d._dist = -1; continue; }
        d._dist = Math.hypot(m[12] - cam.pos[0], m[13] - cam.pos[1], m[14] - cam.pos[2]) + (d.sortBias || 0);
      }
      trans.sort((a, b) => b._dist - a._dist);
      gl.enable(gl.BLEND);
      gl.depthMask(false);
      for (const d of trans) {
        if (d.additive) gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
        else gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        this.drawOne(w, d, env);
      }
      gl.depthMask(true);
      gl.disable(gl.BLEND);
    }

    // Gegenstand in der Hand (eigene Tiefe, kein Nebel)
    if (held && held.length) {
      gl.clear(gl.DEPTH_BUFFER_BIT);
      w.f1('uFogNear', 1e5); w.f1('uFogFar', 2e5);
      for (const d of held) this.drawOne(w, d, env);
    }
  }

  setEnv(w, cam, env) {
    w.m4('uViewProj', this._vp);
    w.v3('uCamPos', cam.pos);
    w.v3('uFogColor', env.fog.color);
    w.f1('uFogNear', env.fog.near);
    w.f1('uFogFar', env.fog.far);
    w.v3('uLightDir', env.light.dir);
    w.v3('uLightCol', env.light.color);
    w.v3('uSkyAmb', env.light.skyAmb);
    w.v3('uGroundAmb', env.light.groundAmb);
    const pts = env.points || [];
    const n = Math.min(4, pts.length);
    w.i1('uPointCount', n);
    for (let i = 0; i < n; i++) {
      w.v3(`uPointPos[${i}]`, pts[i].pos);
      w.v3(`uPointCol[${i}]`, pts[i].color);
      w.f1(`uPointRange[${i}]`, pts[i].range);
    }
    w.f1('uTime', env.time);
    w.v3('uRainOrigin', cam.pos);
    w.i1('uTex', 0);
  }

  drawOne(w, d, env) {
    const gl = this.gl;
    w.m4('uModel', d.model);
    w.f1('uWobble', (d.wobble || 0) * (env.wobbleScale ?? 1));
    w.f1('uSat', (d.sat ?? 1) * (env.sat ?? 1));
    w.f1('uAlpha', d.alpha ?? 1);
    w.f1('uEmiBoost', d.emiBoost ?? 1);
    w.f1('uPattern', d.pattern || 0);
    w.f1('uMirror', d.mirror ? 1 : 0);
    w.f1('uRain', d.rain || 0);
    if (d.rain) w.v3('uRainVel', d.rainVel || [d.rain, -1.2, 0]);
    w.f1('uTerrain', d.terrain || 0);
    w.f1('uUnlit', d.unlit ? 1 : 0);
    w.v3('uTint', d.tint || [1, 1, 1]);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, d.tex || this.whiteTex);
    w.i1('uUseTex', d.tex ? 1 : 0);
    gl.bindVertexArray(d.mesh.vao);
    gl.drawArrays(gl.TRIANGLES, 0, d.mesh.count);
    this.stats.draws++;
    this.stats.tris += d.mesh.tris;
  }
}
