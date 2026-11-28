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
out vec3 vWPos;
out vec3 vNrm;
out vec4 vCol;
out vec2 vUv;
void main() {
  vec4 wp = uModel * vec4(aPos, 1.0);
  if (uWobble > 0.0) {
    wp.y += sin(uTime * 0.7 + wp.x * 0.35 + wp.z * 0.21) * uWobble;
    wp.x += sin(uTime * 0.5 + wp.y * 0.4) * uWobble * 0.5;
  }
  vWPos = wp.xyz;
  vNrm = mat3(uModel) * aNrm;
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
uniform vec3 uTint;
uniform sampler2D uTex;
uniform int uUseTex;
out vec4 outColor;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

void main() {
  vec3 n = normalize(vNrm);
  if (!gl_FrontFacing) n = -n;
  vec3 base = vCol.rgb * uTint;
  float emi = vCol.a;
  if (uPattern > 0.0) {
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
