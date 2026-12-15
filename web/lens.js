// C-12 · Lente: la postproducción de un render de arquitectura, hecha en vivo con WebGL.
// Lo que en After Effects serían Camera Lens Blur con máscara (tilt-shift o «efecto maqueta»),
// un glow por duplicado en Screen (bloom), aberración cromática en los bordes, viñeta, curvas de
// color y desenfoque de movimiento, aquí va en un solo pase sobre un lienzo 2D que ya está dibujado.
// Si no hay WebGL, createLens devuelve null y la página muestra el lienzo 2D tal cual.

const VERT = `
attribute vec2 p;
varying vec2 v;
void main() { v = p * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }`;

const FRAG = `
precision highp float;
varying vec2 v;
uniform sampler2D tex;
uniform sampler2D half_;   // el mismo lienzo a 1/2 y a 1/8: desenfocar desde copias ya suavizadas no deja grano
uniform sampler2D eighth;
uniform vec2 res;        // tamaño del lienzo en px
uniform float tilt;      // 0–1, fuerza del efecto maqueta
uniform float focus;     // y del centro de la franja nítida (0 abajo, 1 arriba)
uniform float band;      // media altura de la franja nítida
uniform float bloom;     // 0–1, intensidad del glow
uniform float thresh;    // umbral de luces que brillan
uniform float vig;       // viñeta
uniform float ca;        // aberración cromática
uniform float sat;       // saturación (1 = igual)
uniform float con;       // contraste (1 = igual)
uniform float warm;      // tono: luces cálidas, sombras frías
uniform float motion;    // desenfoque vertical por velocidad de scroll, en px
uniform float sharp;     // C-13: enfoque (máscara de desenfoque), 0 = apagado
uniform float sharpR;    // radio del enfoque en px del lienzo: lo que mide un pixel de la imagen original

void main() {
  vec2 px = 1.0 / res;
  vec2 c = v - 0.5;

  // 1. tilt-shift: el radio crece al alejarse de la franja de foco (arriba y abajo)
  float d = max(0.0, abs(v.y - focus) - band) / max(0.001, 1.0 - band);
  float r = tilt * smoothstep(0.0, 0.85, d) * 18.0 * (res.y / 1600.0);
  vec3 col = vec3(0.0);
  vec3 crisp = texture2D(tex, v).rgb;
  if (r + motion < 0.6) {
    col = crisp;
  } else {
    for (int i = 0; i < 20; i++) {
      float fi = float(i);
      float a = fi * 2.39996;
      float rr = sqrt((fi + 0.5) / 20.0);
      vec2 o = vec2(cos(a), sin(a)) * rr * r + vec2(0.0, (fi / 19.0 - 0.5) * motion);
      col += texture2D(half_, v + o * px).rgb;
    }
    col = mix(crisp, col / 20.0, smoothstep(0.6, 3.0, r + motion));
  }

  // 1b. C-13: los frames (1344 px) se amplían en pantalla; un enfoque suave a la escala de un pixel
  // de origen devuelve el borde a ventanas, barandas y palmeras. Se apaga donde la maqueta o la
  // velocidad desenfocan a propósito, y el tope evita realzar el ruido del AVIF.
  float sk = sharp * (1.0 - smoothstep(0.0, 4.0, r + motion));
  if (sk > 0.0) {
    vec2 s = px * sharpR;
    vec3 m0 = texture2D(tex, v).rgb;
    vec3 b = texture2D(tex, v + vec2(s.x, 0.0)).rgb + texture2D(tex, v - vec2(s.x, 0.0)).rgb
           + texture2D(tex, v + vec2(0.0, s.y)).rgb + texture2D(tex, v - vec2(0.0, s.y)).rgb;
    col += clamp(m0 - b * 0.25, -0.12, 0.12) * sk;
  }

  // 2. aberración cromática: rojo y azul se separan un poco hacia los bordes
  vec2 off = c * dot(c, c) * ca * 0.012;
  col.r = mix(col.r, texture2D(tex, v + off).r, 0.85 * step(r, 2.0) + 0.15);
  col.b = mix(col.b, texture2D(tex, v - off).b, 0.85 * step(r, 2.0) + 0.15);

  // 3. bloom: las luces por encima del umbral se abren en un halo suave (glow en Screen)
  if (bloom > 0.0) {
    vec3 glow = vec3(0.0);
    float R = 0.028 * res.y;
    for (int i = 0; i < 16; i++) {
      float fi = float(i);
      float a = fi * 2.39996;
      float rr = sqrt((fi + 0.5) / 16.0);
      vec3 s = texture2D(eighth, v + vec2(cos(a), sin(a)) * rr * R * px).rgb;
      glow += max(s - thresh, 0.0);
    }
    glow = glow / 16.0 / max(0.001, 1.0 - thresh);
    col = 1.0 - (1.0 - col) * (1.0 - glow * bloom * vec3(1.0, 0.92, 0.8));
  }

  // 4. color: contraste en S, saturación y luces cálidas con sombras frías
  float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
  col = mix(vec3(l), col, sat);
  col = (col - 0.5) * con + 0.5;
  col += warm * vec3(0.035, 0.012, -0.03) * smoothstep(0.35, 1.0, l);
  col += warm * vec3(-0.018, 0.0, 0.028) * (1.0 - smoothstep(0.0, 0.4, l));

  // 5. viñeta ovalada
  float e = length(c * vec2(1.0, 1.25));
  col *= 1.0 - vig * smoothstep(0.38, 0.92, e);

  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;

export const LOOK = {
  // valores de partida, cerca de un render «crudo» pasado por postproducción
  tilt: 0, focus: 0.45, band: 0.14, bloom: 0.35, thresh: 0.62, vig: 0.42, ca: 0, sat: 1.08, con: 1.06, warm: 1, motion: 0, sharp: 0.7, sharpR: 0,
};

export function createLens(source, target) {
  const gl = target.getContext('webgl', { premultipliedAlpha: false, antialias: false, preserveDrawingBuffer: false });
  if (!gl) return null;
  const sh = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn('[lens]', gl.getShaderInfoLog(s)); return null; }
    return s;
  };
  const vs = sh(gl.VERTEX_SHADER, VERT), fs = sh(gl.FRAGMENT_SHADER, FRAG);
  if (!vs || !fs) return null;
  const prog = gl.createProgram();
  gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  const textures = [0, 1, 2].map((unit) => {
    const t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  });
  const upload = (unit, cv) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, textures[unit]);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, cv);
  };
  // copias a 1/2, 1/4 y 1/8: cada una promedia la anterior
  const chain = [2, 4, 8].map((div) => { const cv = document.createElement('canvas'); return { div, cv, cx: cv.getContext('2d') }; });
  const shrink = () => {
    let from = source;
    for (const { div, cv, cx } of chain) {
      const w = Math.ceil(source.width / div), h = Math.ceil(source.height / div);
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      cx.drawImage(from, 0, 0, w, h);
      from = cv;
    }
  };
  const u = {};
  ['tex', 'half_', 'eighth', 'res', ...Object.keys(LOOK)].forEach((k) => { u[k] = gl.getUniformLocation(prog, k); });

  return {
    /** Procesa el lienzo fuente con los parámetros dados (los que falten salen de LOOK). */
    render(look = {}) {
      if (!source.width || !source.height) return;
      if (target.width !== source.width || target.height !== source.height) {
        target.width = source.width; target.height = source.height;
      }
      gl.viewport(0, 0, target.width, target.height);
      shrink();
      upload(0, source); upload(1, chain[0].cv); upload(2, chain[2].cv);
      gl.uniform1i(u.tex, 0); gl.uniform1i(u.half_, 1); gl.uniform1i(u.eighth, 2);
      gl.uniform2f(u.res, target.width, target.height);
      const p = { ...LOOK, ...look };
      // radio = lo que mide en el lienzo un pixel de la imagen; sin dato, se asume un frame de 1344 px
      p.sharpR = Math.max(1, p.sharpR || target.width / 1344);
      // los frames de 2304 px ya vienen nítidos: solo un toque, sin halos en los bordes
      if (p.sharpR < 1.6) p.sharp *= 0.4;
      Object.keys(LOOK).forEach((k) => gl.uniform1f(u[k], p[k]));
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
  };
}
