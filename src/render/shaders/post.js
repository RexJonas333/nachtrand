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
  col += texture(uBloom, vUv).rgb * uBloomStrength;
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
  o = vec4(col, 1.0);
}`;
