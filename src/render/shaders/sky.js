// Himmel als bildschirmfüllendes Dreieck: Farbverläufe, Sonne/Mond, Sterne, Schleier.
// Zwei Paletten (oben/unten) lassen sich überblenden, z. B. für die Unterseite von Zimmer 1.
export const SKY_VS = `#version 300 es
uniform mat4 uInvViewProj;
out vec3 vFar;
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)) * 2.0 - 1.0;
  vec4 w = uInvViewProj * vec4(p, 1.0, 1.0);
  vFar = w.xyz / w.w;
  gl_Position = vec4(p, 0.9999, 1.0);
}`;

export const SKY_FS = `#version 300 es
precision highp float;
in vec3 vFar;
uniform vec3 uCamPos;
uniform vec3 uZenith; uniform vec3 uHorizon; uniform vec3 uNadir;
uniform vec3 uZenith2; uniform vec3 uHorizon2; uniform vec3 uNadir2;
uniform float uMix;
uniform vec3 uSunDir; uniform vec3 uSunCol;
uniform vec3 uSunDir2; uniform vec3 uSunCol2;
uniform float uStars; uniform float uStars2;
uniform float uTime;
out vec4 outColor;

float hash3(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash3(vec3(i, 1.0)), b = hash3(vec3(i + vec2(1, 0), 1.0));
  float c = hash3(vec3(i + vec2(0, 1), 1.0)), d = hash3(vec3(i + vec2(1, 1), 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

vec3 skyCol(vec3 dir, vec3 zen, vec3 hor, vec3 nad, vec3 sunDir, vec3 sunCol, float stars) {
  float y = dir.y;
  vec3 col = y > 0.0 ? mix(hor, zen, pow(clamp(y, 0.0, 1.0), 0.5)) : mix(hor, nad, pow(clamp(-y, 0.0, 1.0), 0.55));
  col += hor * 0.22 * exp(-abs(y) * 10.0);
  float s = max(dot(dir, sunDir), 0.0);
  col += sunCol * (smoothstep(0.9985, 0.9992, s) * 2.5 + pow(s, 14.0) * 0.35);
  // Schleier
  vec2 uv = dir.xz / (abs(y) + 0.25) * 2.0;
  float n = noise(uv + uTime * 0.01) * 0.6 + noise(uv * 2.3 - uTime * 0.013) * 0.4;
  col = mix(col, hor * 1.12, smoothstep(0.55, 0.9, n) * 0.18 * smoothstep(0.0, 0.35, abs(y)));
  // Sterne
  vec3 sd = dir * 160.0;
  vec3 cell = floor(sd);
  float h = hash3(cell);
  if (h > 0.9955) {
    vec3 f = fract(sd) - 0.5;
    float st = smoothstep(0.32, 0.0, length(f));
    float tw = 0.6 + 0.4 * sin(uTime * (0.6 + h * 1.7) + h * 50.0);
    col += vec3(1.0, 0.95, 0.9) * st * tw * stars;
  }
  return col;
}

void main() {
  vec3 dir = normalize(vFar - uCamPos);
  vec3 a = skyCol(dir, uZenith, uHorizon, uNadir, uSunDir, uSunCol, uStars);
  vec3 col = a;
  if (uMix > 0.001) {
    vec3 b = skyCol(dir, uZenith2, uHorizon2, uNadir2, uSunDir2, uSunCol2, uStars2);
    col = mix(a, b, uMix);
  }
  outColor = vec4(col, 1.0);
}`;
