// Cielo de día con nubes (A-13): degradado azul, halo del sol y cúmulos que se aplanan hacia el horizonte.
// Es un shader en una esfera: no descarga imágenes y sirve también de entorno (PMREM) para los reflejos.
import * as THREE from "three";

const vertex = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = normalize(position);
  vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  gl_Position = p.xyww;            // siempre al fondo
}`;

const fragment = /* glsl */ `
uniform vec3 sunDir;
uniform float gain;
uniform float cover;
varying vec3 vDir;

float hash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise(vec3 x) {
  vec3 i = floor(x), f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float fbm(vec3 p) {
  float a = 0.5, s = 0.0;
  for (int i = 0; i < 6; i++) { s += a * noise(p); p = p * 2.03 + vec3(1.7, 9.2, 3.1); a *= 0.5; }
  return s;
}

void main() {
  vec3 d = normalize(vDir);
  float h = d.y;
  vec3 zenith = vec3(0.045, 0.17, 0.55);
  vec3 horizon = vec3(0.50, 0.66, 0.86);
  vec3 col = mix(horizon, zenith, pow(clamp(h, 0.0, 1.0), 0.42));
  col = mix(col, vec3(0.60, 0.66, 0.66), clamp(-h * 5.0, 0.0, 1.0));     // bajo el horizonte: bruma
  float sd = max(dot(d, sunDir), 0.0);
  col += vec3(1.0, 0.86, 0.66) * (pow(sd, 6.0) * 0.22 + pow(sd, 64.0) * 0.5);

  if (h > 0.0) {
    // nubes sobre un plano: la proyección da la perspectiva (grandes arriba, pequeñas y juntas en el horizonte)
    vec2 uv = d.xz / (h + 0.06);
    vec3 q = vec3(uv * 0.75, 0.0);
    float n = fbm(q);
    float c = smoothstep(cover, cover + 0.14, n) * smoothstep(0.0, 0.10, h);
    // autosombra: se compara con la densidad un poco hacia el sol
    float n2 = fbm(q + vec3(sunDir.xz, 0.0) * 0.12);
    float lit = clamp(0.62 + (n - n2) * 4.0, 0.3, 1.0);
    vec3 cloud = mix(vec3(0.52, 0.57, 0.65), vec3(1.05, 1.02, 0.97), lit);
    cloud += vec3(1.0, 0.9, 0.75) * pow(sd, 10.0) * 0.4;                 // borde encendido cerca del sol
    col = mix(col, cloud, c * 0.92);
  }
  gl_FragColor = vec4(col * gain, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export function makeSky(sunDir) {
  const mat = new THREE.ShaderMaterial({
    vertexShader: vertex, fragmentShader: fragment, side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { sunDir: { value: sunDir.clone().normalize() }, gain: { value: 1.0 }, cover: { value: 0.53 } },
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(800, 48, 24), mat);
  sky.frustumCulled = false;
  sky.renderOrder = -1;
  sky.userData.noAO = true;
  return sky;
}
