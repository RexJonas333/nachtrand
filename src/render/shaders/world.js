// Haupt-Shader für alle Objekte: flache Low-Poly-Schattierung, Halbkugel-Umgebungslicht,
// bis zu 4 Punktlichter, Leuchten, farbiger Nebel, Sättigung (später für das Verblassen).
export const WORLD_VS = `#version 300 es
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNrm;
layout(location=2) in vec4 aCol;
layout(location=3) in vec2 aUv;
uniform mat4 uModel;
uniform mat4 uViewProj;
uniform float uTime;
uniform float uWobble;
uniform float uRain;
uniform vec3 uRainOrigin;
uniform vec3 uRainVel;
uniform float uTerrain;
out vec3 vWPos;
// Dünen (gleiche Formel wie dune() in room06.js)
float dune(vec2 p) {
  return 1.4 * sin(p.x * 0.08 + p.y * 0.03) + 0.9 * sin(p.y * 0.11 - p.x * 0.05 + 1.3) + 0.5 * sin((p.x + p.y) * 0.17);
}
out vec3 vNrm;
out vec4 vCol;
out vec2 vUv;
void main() {
  vec4 wp;
  vec3 nrm = mat3(uModel) * aNrm;
  if (uRain > 0.0) {
    // Regen: aNrm trägt den Mittelpunkt des Tropfens, der sich um die Kamera herum wiederholt
    vec3 c = aNrm;
    c.x = mod(c.x - uRainOrigin.x + uTime * uRainVel.x, 44.0) - 22.0 + uRainOrigin.x;
    c.y = mod(c.y - uRainOrigin.y + uTime * uRainVel.y, 18.0) - 9.0 + uRainOrigin.y;
    c.z = mod(c.z - uRainOrigin.z + uTime * uRainVel.z, 44.0) - 22.0 + uRainOrigin.z;
    wp = vec4(c + aPos, 1.0);
    nrm = vec3(0.0, 1.0, 0.0);
  } else {
    wp = uModel * vec4(aPos, 1.0);
    if (uTerrain > 0.0) {
      float h = dune(wp.xz) * uTerrain;
      float e = 0.5;
      float hx = dune(wp.xz + vec2(e, 0.0)) * uTerrain - h;
      float hz = dune(wp.xz + vec2(0.0, e)) * uTerrain - h;
      wp.y += h;
      nrm = normalize(vec3(-hx / e, 1.0, -hz / e));
    }
    if (uWobble > 0.0) {
      wp.y += sin(uTime * 0.7 + wp.x * 0.35 + wp.z * 0.21) * uWobble;
      wp.x += sin(uTime * 0.5 + wp.y * 0.4) * uWobble * 0.5;
    }
  }
  vWPos = wp.xyz;
  vNrm = nrm;
  vCol = aCol;
  vUv = aUv;
  gl_Position = uViewProj * wp;
}`;

export const WORLD_FS = `#version 300 es
precision highp float;
in vec3 vWPos;
in vec3 vNrm;
in vec4 vCol;
in vec2 vUv;
uniform vec3 uCamPos;
uniform vec3 uFogColor;
uniform float uFogNear;
uniform float uFogFar;
uniform vec3 uLightDir;
uniform vec3 uLightCol;
uniform vec3 uSkyAmb;
uniform vec3 uGroundAmb;
uniform int uPointCount;
uniform vec3 uPointPos[4];
uniform vec3 uPointCol[4];
uniform float uPointRange[4];
uniform float uSat;
uniform float uAlpha;
uniform float uEmiBoost;
uniform float uPattern;
uniform float uUnlit;
uniform float uMirror;
uniform vec3 uTint;
uniform sampler2D uTex;
uniform int uUseTex;
out vec4 outColor;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}

void main() {
  vec3 n = normalize(vNrm);
  bool ff = gl_FrontFacing;
  if (uMirror > 0.5) ff = !ff;
  if (!ff) n = -n;
  vec3 base = vCol.rgb * uTint;
  float emi = vCol.a;
  if (uPattern > 2.5) {
    // Teppiche: jede 6-m-Kachel ein eigener Teppich mit Rauten und Borten
    vec2 q = vWPos.xz / 6.0;
    vec2 cell = floor(q);
    float h = hash(cell);
    vec2 f = fract(q) - 0.5;
    float d = abs(f.x) + abs(f.y);
    float border = max(abs(f.x), abs(f.y));
    vec3 c1 = h < 0.33 ? vec3(0.55, 0.1, 0.12) : h < 0.66 ? vec3(0.14, 0.18, 0.4) : vec3(0.42, 0.24, 0.1);
    vec3 c2 = h < 0.33 ? vec3(0.85, 0.62, 0.3) : h < 0.66 ? vec3(0.8, 0.7, 0.5) : vec3(0.18, 0.32, 0.3);
    vec3 c3 = vec3(0.92, 0.86, 0.72);
    float ring = step(0.5, fract(d * 4.0));
    vec3 col = mix(c1, c2, ring * step(d, 0.42));
    col = mix(col, c3, step(0.44, border) * (1.0 - step(0.47, border)));
    col = mix(col, c2, step(0.47, border));
    base *= col * 1.35;
  } else if (uPattern > 1.5) {
    // Moos und Laub, an der Welt verankert
    float m = vnoise(vWPos.xz * 0.35) * 0.6 + vnoise(vWPos.xz * 1.9) * 0.4;
    base *= 0.74 + 0.46 * m;
  } else if (uPattern > 0.0) {
    // Salzpolygone, an der Welt verankert
    vec2 q = vWPos.xz / 1.9;
    q.x += 0.5 * floor(q.y);
    vec2 cell = floor(q);
    float h = hash(cell);
    base *= 0.92 + 0.1 * h;
    vec2 f = fract(q);
    float edge = min(min(f.x, 1.0 - f.x), min(f.y, 1.0 - f.y));
    base *= mix(0.82, 1.0, smoothstep(0.0, 0.05, edge));
  }
  float a = uAlpha;
  if (uUseTex == 1) {
    vec4 t = texture(uTex, vUv);
    base *= t.rgb;
    a *= t.a;
  }
  vec3 col;
  if (uUnlit > 0.5) {
    col = base;
  } else {
    float hemi = n.y * 0.5 + 0.5;
    vec3 amb = mix(uGroundAmb, uSkyAmb, hemi);
    float d = max(dot(n, -uLightDir), 0.0);
    col = base * (amb + uLightCol * d);
    for (int i = 0; i < 4; i++) {
      if (i >= uPointCount) break;
      vec3 L = uPointPos[i] - vWPos;
      float dist = length(L);
      float att = clamp(1.0 - dist / uPointRange[i], 0.0, 1.0);
      att *= att;
      col += base * uPointCol[i] * att * (max(dot(n, L / max(dist, 0.001)), 0.0) * 0.75 + 0.25);
    }
  }
  col += base * emi * uEmiBoost;
  float dist = length(vWPos - uCamPos);
  float fog = smoothstep(uFogNear, uFogFar, dist);
  fog *= 1.0 - min(emi, 1.0) * 0.55;
  col = mix(col, uFogColor, fog);
  float l = dot(col, vec3(0.299, 0.587, 0.114));
  col = mix(vec3(l), col, uSat);
  if (a < 0.003) discard;
  outColor = vec4(col, a);
}`;
