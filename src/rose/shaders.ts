export const ROSE_VERTEX_SHADER = /* glsl */ `
attribute vec3 aScatter;
attribute vec3 aColor;
attribute float aBirthOrder;
attribute float aSize;
attribute vec4 aRandom;
attribute float aKind;

uniform float uTime;
uniform float uProgress;
uniform float uMode;
uniform float uPixelRatio;
uniform float uBaseSize;
uniform vec3 uPointer;
uniform float uPointerStrength;
uniform vec3 uPointerVel;

varying vec3 vColor;
varying float vAlpha;
varying float vArc;
varying float vPointerGlow;
varying float vTwinkle;

vec3 rotateY(vec3 v, float angle) {
  float s = sin(angle);
  float c = cos(angle);
  return vec3(v.x * c + v.z * s, v.y, -v.x * s + v.z * c);
}

vec3 curlFlow(vec3 p, float t) {
  float x = p.x * 1.15;
  float y = p.y * 1.15;
  float z = p.z * 1.15;
  float cx = -1.7 * sin(1.7 * y - 0.8 * t) - 1.8 * cos(1.8 * z - 0.8 * t);
  float cy = -1.9 * sin(1.9 * z - 0.7 * t) - 2.1 * cos(2.1 * x + 0.6 * t);
  float cz = -1.6 * sin(1.6 * x + 0.9 * t) - 1.7 * cos(1.7 * y + 1.0 * t);
  return vec3(cx, cy, cz) * 0.42;
}

float quinticEase(float t) {
  return t * t * t * (t * (t * 6.0 - 15.0) + 10.0);
}

void main() {
  vec3 targetPos = position;
  vec3 pos;
  float arc = 0.0;
  float alpha = 1.0;
  float pointScale = aSize;

  if (aKind > 2.5) {
    // Ambient generative stardust & pollen floating in helical currents
    float orbitAngle = uTime * (0.07 + aRandom.x * 0.09) + aBirthOrder * 6.283185;
    vec3 dustPos = rotateY(targetPos, orbitAngle * 0.35);
    dustPos.y += sin(uTime * 0.55 + aRandom.y * 6.283185) * 0.24;
    dustPos += curlFlow(dustPos * 0.6, uTime * 0.35) * 0.32;

    float gather = smoothstep(0.0, 1.0, uProgress);
    vec3 dispersed = rotateY(aScatter, uTime * 0.11);
    pos = mix(dispersed, dustPos, 0.25 + 0.75 * gather);

    float twinkle = 0.45 + 0.55 * sin(uTime * (1.8 + aRandom.z * 2.4) + aRandom.y * 12.56);
    alpha = (0.28 + 0.52 * gather) * twinkle;
    pointScale *= (0.7 + 0.5 * twinkle);
    vTwinkle = twinkle;
  } else {
    float windowW = 0.165;
    float birthStart = aBirthOrder * (1.0 - windowW);
    float localT = clamp((uProgress - birthStart) / windowW, 0.0, 1.0);
    float ease = quinticEase(localT);
    arc = sin(ease * 3.14159265);

    // Living harmonic breathing once petals begin crystallizing
    if (aKind < 0.5) {
      float radialDist = length(targetPos.xz);
      float breath = sin(uTime * 1.15 - radialDist * 1.7 + aRandom.x * 0.6) * 0.017 * ease * smoothstep(0.15, 0.9, radialDist);
      targetPos.xz += normalize(targetPos.xz + vec2(0.0001)) * breath;
      targetPos.y += sin(uTime * 0.95 + radialDist) * 0.011 * ease;
    }

    // Drifting primordial nebula position
    vec3 scatteredPos = rotateY(aScatter, uTime * 0.11 + aRandom.x * 0.35);
    scatteredPos += curlFlow(aScatter * 0.55, uTime * 0.45) * 0.46;

    if (uMode < 0.5) {
      // Mode 0: Vortex Spiral Bloom
      pos = mix(scatteredPos, targetPos, ease);
      float swirlAngle = (1.0 - ease) * (1.0 - ease) * 3.2 * (0.65 + 0.55 * aRandom.y) + arc * 1.15;
      pos = rotateY(pos, swirlAngle);
      pos += curlFlow(pos * 0.85, uTime * 0.7) * arc * 0.52;
      pos.y += arc * 0.36 * (0.5 - aRandom.z);
    } else if (uMode < 1.5) {
      // Mode 1: Calligraphic Ribbon Loom
      pos = mix(scatteredPos, targetPos, ease);
      float ribbonPhase = ease * 6.283185 + aBirthOrder * 18.0;
      pos.x += sin(ribbonPhase) * arc * 0.62;
      pos.z += cos(ribbonPhase) * arc * 0.62;
      pos.y += sin(ease * 9.4247 + aRandom.x * 6.283185) * arc * 0.24;
    } else {
      // Mode 2: Stardust Implosion
      vec3 radialDir = normalize(targetPos + vec3(0.0001, 0.2, 0.0001));
      pos = mix(scatteredPos, targetPos, pow(ease, 0.75)) + radialDir * arc * (0.62 + 0.42 * aRandom.x);
    }

    // Subtle shimmer along edges and veins
    float edgeSparkle = 0.82 + 0.18 * sin(uTime * 2.2 + aRandom.y * 14.0);
    vTwinkle = mix(1.0, edgeSparkle, aRandom.w);

    // Unborn nebula particles stay delicate & ethereal; formed particles gain presence
    float baseAlpha = mix(0.18, 0.56, ease);
    float accentBoost = 1.0 + aRandom.w * 0.45;
    alpha = (baseAlpha + arc * 0.24) * accentBoost;
    pointScale *= (0.82 + ease * 0.22 + arc * 0.4);
  }

  // Interactive 3D cursor breeze & swirl repulsion
  float ptrFalloff = 0.0;
  if (uPointerStrength > 0.001) {
    vec3 toP = pos - uPointer;
    float dPtr = length(toP);
    ptrFalloff = exp(-dPtr * dPtr * 1.55) * uPointerStrength;
    vec3 dir = normalize(toP + vec3(0.0001, 0.0001, 0.0001));
    vec3 swirlPush = cross(vec3(0.0, 1.0, 0.0), dir) * 0.28;
    vec3 breeze = (dir * 0.22 + swirlPush + uPointerVel * 0.48) * ptrFalloff;
    pos += breeze * (0.45 + 0.55 * aRandom.z);
    pointScale += ptrFalloff * 0.55;
  }

  vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
  gl_Position = projectionMatrix * mvPosition;

  float distScale = 1.0 / max(1.2, -mvPosition.z);
  gl_PointSize = clamp(pointScale * uBaseSize * uPixelRatio * distScale, 1.0, 44.0);

  vColor = aColor;
  vAlpha = alpha;
  vArc = arc;
  vPointerGlow = ptrFalloff;
}
`;

export const ROSE_FRAGMENT_SHADER = /* glsl */ `
varying vec3 vColor;
varying float vAlpha;
varying float vArc;
varying float vPointerGlow;
varying float vTwinkle;

void main() {
  vec2 uv = gl_PointCoord - 0.5;
  float dist = length(uv);
  if (dist > 0.5) discard;

  float r2 = dist * dist;
  float core = exp(-r2 * 44.0);
  float halo = exp(-r2 * 10.5);
  float radialFade = smoothstep(0.5, 0.14, dist);
  float shape = (core * 0.8 + halo * 0.52) * radialFade;

  // Mid-flight particles glow slightly toward warm champagne-rose before settling
  vec3 emberColor = vec3(1.0, 0.72, 0.86);
  vec3 color = mix(vColor, emberColor, vArc * 0.48);

  // Cursor interaction adds subtle golden-blush luminescence
  color += vec3(0.26, 0.10, 0.18) * vPointerGlow;

  // Crisp hot pinpoint center on the brightest rim & ember particles
  color += vec3(0.18, 0.10, 0.14) * core * (0.25 + vArc * 0.65);

  float finalAlpha = clamp(vAlpha * shape * vTwinkle * 0.4, 0.0, 0.82);
  if (finalAlpha < 0.003) discard;

  gl_FragColor = vec4(color, finalAlpha);
}
`;
