// Nachbearbeitung: Leuchten (Bloom), Vignette, chromatische Aberration, Randunschärfe,
// Filmkorn, Klarheits-Lichtring, Tinten-Übergang und weicher Blitz.
export const FS_VS = `#version 300 es
out vec2 vUv;
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  vUv = p;
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

export const BRIGHT_FS = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uSrc;
uniform float uThreshold;
out vec4 o;
void main() {
  vec3 c = texture(uSrc, vUv).rgb;
  float l = max(c.r, max(c.g, c.b));
  float k = smoothstep(uThreshold, uThreshold + 0.6, l);
  o = vec4(c * k, 1.0);
}`;

export const BLUR_FS = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uSrc;
uniform vec2 uDir;
out vec4 o;
void main() {
  vec3 c = texture(uSrc, vUv).rgb * 0.227;
  c += texture(uSrc, vUv + uDir * 1.385).rgb * 0.316;
  c += texture(uSrc, vUv - uDir * 1.385).rgb * 0.316;
  c += texture(uSrc, vUv + uDir * 3.231).rgb * 0.070;
  c += texture(uSrc, vUv - uDir * 3.231).rgb * 0.070;
  o = vec4(c, 1.0);
}`;

export const COMPOSITE_FS = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uScene;
uniform sampler2D uBloom;
uniform sampler2D uBloom2;
uniform sampler2D uBloom3;
uniform float uBloomWide;
uniform sampler2D uAO;
uniform float uAOStrength;
uniform float uDebugView;
uniform sampler2D uShafts;
uniform float uShaftStrength;
uniform float uBloomStrength;
uniform float uTime;
uniform float uAberration;
uniform float uEdgeBlur;
uniform float uGrain;
uniform float uVignette;
uniform float uClarity;
uniform float uClarityPulse;
uniform float uRingStrength;
uniform vec3 uRingColor;
uniform float uInk;
uniform vec3 uInkColor;
uniform float uFlash;
uniform float uBlink;
uniform vec3 uFlashColor;
uniform float uDesat;
uniform float uExposure;
uniform vec2 uAspect;
// Regie: Farbstimmung und Rausch
uniform vec3 uTint;
uniform float uSat;
uniform float uContrast;
uniform float uHue;
uniform float uWarp;
uniform float uDream;
uniform float uMirror;
out vec4 o;

vec3 hueRotate(vec3 c, float a) {
  const vec3 k = vec3(0.57735);
  float ca = cos(a);
  return c * ca + cross(k, c) * sin(a) + k * dot(k, c) * (1.0 - ca);
}

float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; }
  return v;
}

void main() {
  vec2 uv0 = vUv;
  if (uMirror > 0.5) uv0.x = 1.0 - uv0.x;
  // Rausch: weiches Atmen des Bildes
  if (uWarp > 0.0001) {
    vec2 q = (vUv - 0.5) * uAspect;
    float rr = length(q);
    uv0 += (vUv - 0.5) * uWarp * sin(rr * 9.0 - uTime * 1.3) * 0.5
         + vec2(sin(vUv.y * 6.0 + uTime * 0.9), cos(vUv.x * 5.0 + uTime * 0.7)) * uWarp * 0.25;
  }
  vec2 c = uv0 - 0.5;
  vec2 ca = c * uAspect;
  float r = length(ca);
  vec3 col;
  if (uAberration > 0.0) {
    vec2 off = c * uAberration * r;
    col = vec3(texture(uScene, uv0 + off).r, texture(uScene, uv0).g, texture(uScene, uv0 - off).b);
  } else {
    col = texture(uScene, uv0).rgb;
  }
  float blurAmt = uEdgeBlur * smoothstep(0.5, 0.95, r) + (1.0 - uClarity) * 0.6 * smoothstep(0.1, 0.7, r);
  if (blurAmt > 0.001) {
    vec3 acc = col;
    for (int i = 1; i <= 4; i++) {
      float s = float(i) * 0.006 * blurAmt;
      acc += texture(uScene, uv0 - c * s).rgb;
    }
    col = acc / 5.0;
  }
  // Umgebungsverdeckung: Ecken, Fugen und Kontaktstellen werden weich dunkler
  if (uAOStrength > 0.0) col *= mix(1.0, texture(uAO, uv0).r, uAOStrength);
  // Leuchten in drei Weiten: eng und hell, mittel, weit und weich
  vec3 bl = (texture(uBloom, vUv).rgb + (texture(uBloom2, vUv).rgb * 0.8 + texture(uBloom3, vUv).rgb * 0.6) * uBloomWide) / (1.0 + uBloomWide * 0.8);
  col += bl * uBloomStrength;
  if (uShaftStrength > 0.0) col += texture(uShafts, uv0).rgb * uShaftStrength;
  // Filmisches Tonemapping (ACES-Näherung): Lichter laufen weich aus statt auszubrennen
  col *= uExposure;
  col = (col * (2.51 * col + 0.03)) / (col * (2.43 * col + 0.59) + 0.14);
  // Klarheit: niedrige Klarheit entsättigt
  float l = dot(col, vec3(0.299, 0.587, 0.114));
  col = mix(col, vec3(l), uDesat);
  // Farbstimmung des Zimmers
  col *= uTint;
  float l2 = dot(col, vec3(0.299, 0.587, 0.114));
  col = mix(vec3(l2), col, uSat);
  col = (col - 0.45) * uContrast + 0.45;
  if (abs(uHue) > 0.0001) col = hueRotate(col, uHue);
  // Rausch: Glühen in den Lichtern
  if (uDream > 0.001) col += texture(uBloom, uv0).rgb * uDream * 0.8 + vec3(0.02, 0.0, 0.04) * uDream;
  col = max(col, 0.0);
  // Vignette
  col *= mix(1.0, smoothstep(0.95, 0.25, r), uVignette);
  // Klarheits-Lichtring am Bildrand
  float ring = smoothstep(0.58, 0.76, r) * (1.0 - smoothstep(0.76, 0.98, r));
  col += uRingColor * ring * uRingStrength * (0.015 + 0.075 * uClarity) * (1.0 + uClarityPulse);
  // Filmkorn
  col += (hash(vUv * 917.0 + fract(uTime * 7.13)) - 0.5) * uGrain;
  // Blitz
  col = mix(col, uFlashColor, clamp(uFlash, 0.0, 1.0));
  // Augen zu (Blinzeln): von oben und unten schließen sich Lider
  if (uBlink > 0.001) {
    float lid = smoothstep(1.0 - uBlink * 1.1, 1.05 - uBlink * 1.1, abs(vUv.y - 0.5) * 2.0);
    col *= 1.0 - max(lid, uBlink * 0.6);
  }
  // Tinten-Übergang
  if (uInk > 0.001) {
    float n = fbm(ca * 3.2 + vec2(uTime * 0.05, -uTime * 0.04));
    float t = uInk * 1.35 - 0.2;
    float m = smoothstep(n - 0.12, n + 0.02, t + r * 0.25);
    vec3 inkCol = uInkColor * (0.8 + 0.4 * n);
    col = mix(col, inkCol, m);
  }
  if (uDebugView > 0.5) col = texture(uAO, uv0).rgb;
  o = vec4(col, 1.0);
}`;

// Umgebungsverdeckung im Bildraum (halbe Auflösung): Wie viel Geometrie umgibt einen Punkt?
export const AO_FS = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uDepth;
uniform mat4 uInvProj;
uniform mat4 uProj;
uniform float uRadius;
uniform float uStrength;
out vec4 o;
vec3 viewPos(vec2 uv) {
  float d = texture(uDepth, uv).r;
  vec4 p = uInvProj * vec4(uv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0);
  return p.xyz / p.w;
}
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  float d = texture(uDepth, vUv).r;
  if (d >= 0.99999 || d < 0.003) { o = vec4(1.0); return; }
  vec3 p = viewPos(vUv);
  vec3 n = normalize(cross(dFdx(p), dFdy(p)));
  if (dot(n, p) > 0.0) n = -n;
  float rad = uRadius * (1.0 + max(0.0, -p.z - 12.0) * 0.04);
  float sr = rad * uProj[1][1] * 0.5 / max(-p.z, 0.05);
  sr = min(sr, 0.12);
  float aspect = uProj[0][0] / uProj[1][1];
  float rot = hash(vUv * 731.0) * 6.2831;
  float ao = 0.0;
  const int N = 12;
  for (int i = 0; i < N; i++) {
    float t = (float(i) + 0.5) / float(N);
    float a = rot + t * 6.2831 * 2.618;
    vec2 off = vec2(cos(a) * aspect, sin(a)) * sr * t;
    if (texture(uDepth, vUv + off).r < 0.003) continue;
    vec3 q = viewPos(vUv + off);
    vec3 v = q - p;
    float dist = length(v);
    float occ = max(dot(n, v / max(dist, 0.0001)) - 0.2, 0.0);
    occ *= 1.0 - smoothstep(rad * 0.7, rad * 1.6, dist);
    ao += occ;
  }
  ao = clamp(1.0 - uStrength * ao / float(N) * 2.2, 0.0, 1.0);
  o = vec4(vec3(ao), 1.0);
}`;

// Kantenglättung (FXAA) auf dem fertigen Bild: glättet Treppenstufen an Kanten
export const FXAA_FS = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uSrc;
uniform vec2 uPx;
out vec4 o;
void main() {
  const vec3 L = vec3(0.299, 0.587, 0.114);
  vec3 nw = texture(uSrc, vUv + vec2(-1.0, -1.0) * uPx).rgb;
  vec3 ne = texture(uSrc, vUv + vec2(1.0, -1.0) * uPx).rgb;
  vec3 sw = texture(uSrc, vUv + vec2(-1.0, 1.0) * uPx).rgb;
  vec3 se = texture(uSrc, vUv + vec2(1.0, 1.0) * uPx).rgb;
  vec3 m = texture(uSrc, vUv).rgb;
  float lnw = dot(nw, L), lne = dot(ne, L), lsw = dot(sw, L), lse = dot(se, L), lm = dot(m, L);
  float lmin = min(lm, min(min(lnw, lne), min(lsw, lse)));
  float lmax = max(lm, max(max(lnw, lne), max(lsw, lse)));
  vec2 dir = vec2(-((lnw + lne) - (lsw + lse)), (lnw + lsw) - (lne + lse));
  float reduce = max((lnw + lne + lsw + lse) * 0.03125, 1.0 / 128.0);
  float rcp = 1.0 / (min(abs(dir.x), abs(dir.y)) + reduce);
  dir = clamp(dir * rcp, vec2(-8.0), vec2(8.0)) * uPx;
  vec3 a = 0.5 * (texture(uSrc, vUv + dir * (1.0 / 3.0 - 0.5)).rgb + texture(uSrc, vUv + dir * (2.0 / 3.0 - 0.5)).rgb);
  vec3 b = a * 0.5 + 0.25 * (texture(uSrc, vUv - dir * 0.5).rgb + texture(uSrc, vUv + dir * 0.5).rgb);
  float lb = dot(b, L);
  o = vec4((lb < lmin || lb > lmax) ? a : b, 1.0);
}`;

// Lichtstrahlen (Gottesstrahlen): helle Bildteile werden zur Sonne hin verwischt.
// Was vor der Sonne steht (Bäume, Säulen), schneidet dunkle Streifen hinein.
export const SHAFTS_FS = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uSrc;
uniform vec2 uSun;
uniform float uDecay;
out vec4 o;
void main() {
  vec2 d = (vUv - uSun) / 40.0;
  vec2 uv = vUv;
  vec3 acc = vec3(0.0);
  float w = 1.0, sum = 0.0;
  for (int i = 0; i < 40; i++) {
    uv -= d;
    acc += texture(uSrc, uv).rgb * w;
    sum += w;
    w *= uDecay;
  }
  o = vec4(acc / sum, 1.0);
}`;
