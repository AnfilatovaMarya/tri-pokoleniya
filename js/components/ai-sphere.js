/*
  Стеклянная сфера помощника на WebGL (рисует ai-orb.js).
  Сфера считается прямо в шейдере лучом через каждый пиксель:
  стеклянная оболочка с радужной кромкой, внутри — голубой объём,
  сквозь него вращается матовая пластина («моргание» по горизонтали), волнами — искры.
  createSphere(canvas, { maxDpr }) → { draw(time, mx, my) } или null, если WebGL недоступен
  (тогда остаётся картинка-заглушка assets/images/common/ai-sphere.webp).
*/

const VS = "attribute vec2 p; varying vec2 uv; void main(){ uv = p; gl_Position = vec4(p, 0., 1.); }";

const FS = `
precision highp float;
varying vec2 uv;
uniform float T;
uniform vec2 M;      // курсор (-1..1)

const float PI = 3.14159265;

mat3 rotX(float a){ float c=cos(a), s=sin(a); return mat3(1.,0.,0., 0.,c,s, 0.,-s,c); }
mat3 rotY(float a){ float c=cos(a), s=sin(a); return mat3(c,0.,-s, 0.,1.,0., s,0.,c); }
mat3 rotZ(float a){ float c=cos(a), s=sin(a); return mat3(c,s,0., -s,c,0., 0.,0.,1.); }

float hash(vec3 p){ p = fract(p*0.3183099 + .1); p *= 17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }

// тонкая плёнка: радужные переливы
vec3 irid(float x){
  return 0.5 + 0.5*cos(6.28318*(x + vec3(0.0, 0.33, 0.67)));
}

// мягкая «подушка» — скруглённый куб
float sdRound(vec3 p, vec3 b, float r){ vec3 q = abs(p) - b; return length(max(q,0.)) + min(max(q.x,max(q.y,q.z)),0.) - r; }

vec2 sph(vec3 ro, vec3 rd, float r){
  float b = dot(ro, rd), c = dot(ro, ro) - r*r, h = b*b - c;
  if (h < 0.) return vec2(-1.);
  h = sqrt(h); return vec2(-b - h, -b + h);
}

void main(){
  vec2 q = uv * 1.12;
  vec3 ro = vec3(0., 0., 4.2);
  vec3 rd = normalize(vec3(q, -3.6));

  vec2 hs = sph(ro, rd, 1.0);
  if (hs.x < 0.) { gl_FragColor = vec4(0.); return; }

  float t = T;
  // вращение внутреннего объекта и пластины (цикл ≈ 12 с)
  mat3 Rb = rotY(t*0.52 + M.x*0.6) * rotX(t*0.37 + 0.6 - M.y*0.5) * rotZ(t*0.21);
  mat3 Rd = rotZ(sin(t*0.31)*0.12 + M.x*0.15) * rotX(t*0.85 + M.y*0.4);
  vec3 dn = Rd * vec3(0., 0., 1.);           // нормаль пластины
  float dR = 0.93, dTh = 0.035;               // радиус и полутолщина пластины

  vec3 P0 = ro + rd*hs.x, N0 = normalize(P0);
  float cosi = clamp(dot(N0, -rd), 0., 1.);
  float fres = pow(1. - cosi, 2.2);

  // лёгкое преломление луча внутри сферы
  vec3 rdi = normalize(refract(rd, N0, 1./1.18));
  vec2 hi = sph(P0 + rdi*0.002, rdi, 1.0);
  float L = hi.y;

  // пересечение с пластиной
  float dd = dot(rdi, dn);
  float tp = -dot(P0, dn) / (abs(dd) > 1e-4 ? dd : 1e-4);
  vec3 pp = P0 + rdi*tp;
  float onDisc = (tp > 0. && tp < L && length(pp) < dR) ? 1. : 0.;
  float rimD = smoothstep(dR - 0.12, dR - 0.01, length(pp)) * onDisc;

  // объёмный проход
  vec3 acc = vec3(0.); float a = 0.;
  const int STEPS = 40;
  float dt = L / float(STEPS);
  float sparkle = 0.;
  float jit = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
  for (int i = 0; i < STEPS; i++){
    float ti = (float(i) + jit) * dt;
    vec3 p = P0 + rdi*ti;
    vec3 pb = Rb * p;
    float sd = sdRound(pb, vec3(0.22, 0.22, 0.16), 0.36);
    float dens = smoothstep(0.16, -0.2, sd);
    if (dens > 0.001){
      // цвет: глубокий ультрамарин в центре, бирюза и фиолет по краям
      float edge = smoothstep(-0.22, 0.14, sd);
      vec3 deep = vec3(0.0, 0.52, 0.72);
      vec3 cyan = vec3(0.16, 0.86, 0.93);
      vec3 vio  = vec3(0.45, 0.80, 1.00);
      float side = 0.5 + 0.5*sin(dot(pb, vec3(2.3, -1.7, 1.1)) + t*0.4);
      vec3 c = mix(deep, mix(cyan, vio, side*side*0.7), edge*0.9);
      // за матовой пластиной — светлее и мягче
      float behind = (onDisc > 0.5 && ti > tp) ? 1. : 0.;
      c = mix(c, vec3(0.93, 0.96, 0.98), behind*0.45);
      float da = dens * dt * (behind > 0.5 ? 5.0 : 8.0);
      acc += (1. - a) * c * da;
      a += (1. - a) * da;
    }
    // искры внутри (появляются волнами)
    vec3 g = floor(p*22. + vec3(0.37, 0.71, 0.13));
    float hsh = hash(g);
    if (hsh > 0.992 && length(p) < 0.62){
      vec3 cp = (g + 0.5 + 0.3*vec3(hash(g+1.)-.5, hash(g+2.)-.5, hash(g+3.)-.5))/22.;
      float dpx = length(cross(cp - P0, rdi));
      float tw = 0.5 + 0.5*sin(t*3. + hsh*60.);
      float wave = smoothstep(0.55, 1., sin(t*0.52 - 0.8));
      sparkle += (1. - a) * smoothstep(0.012, 0.0, dpx) * tw * wave;
    }
  }

  vec3 col = acc; float A = a;

  // матовая пластина: молочный слой + яркая кромка, при взгляде с ребра — светлая полоса
  if (onDisc > 0.5){
    float graz = clamp(dTh / max(abs(dd), 0.02), 0., 1.);
    float milk = 0.16 + graz*0.62;
    vec3 pc = mix(vec3(0.95, 0.97, 1.0), irid(dot(pp, vec3(0.8,0.4,0.2))*0.9 + t*0.05), 0.18);
    pc += rimD * 0.4;
    // пластина перед объёмом: накрываем то, что за ней
    col = mix(col, pc, milk * (1. - rimD*0.3));
    A = mix(A, 1., milk);
    // кромка пластины с радугой
    vec3 rc = mix(vec3(1.), irid(dot(pp, dn.yzx)*1.5 + t*0.1 + 0.6), 0.3);
    col = mix(col, rc, rimD*0.9);
    A = max(A, rimD*0.9);
  }

  // молочная толща стекла позади объёма
  float milkBg = 0.22 + 0.35*pow(1. - cosi, 1.5);
  col += (1. - A) * vec3(0.96, 0.975, 1.0) * milkBg;
  A += (1. - A) * milkBg;
  col += vec3(1.0, 0.97, 1.0) * sparkle * 1.2;
  A = max(A, clamp(sparkle, 0., 1.));

  // стекло сферы: внутреннее кольцо толщины стенки
  vec2 hs2 = sph(ro, rd, 0.955);
  float ring = 0.;
  if (hs2.x > 0.){
    vec3 N2 = normalize(ro + rd*hs2.x);
    ring = pow(1. - clamp(dot(N2, -rd), 0., 1.), 5.);
  }
  vec2 an = normalize(N0.xy + 1e-4);
  vec3 film = irid(fres*0.9 + an.x*0.18 + an.y*0.12 + 0.55 + t*0.03);
  vec3 film2 = irid(ring*1.2 - an.y*0.2 + an.x*0.1 + 0.15 - t*0.04);
  // отражение «окна» сверху-слева
  vec3 refl = reflect(rd, N0);
  float spec = smoothstep(0.55, 1.0, dot(refl, normalize(vec3(-0.5, 0.7, 0.5))));
  float spec2 = pow(max(dot(refl, normalize(vec3(0.6, -0.5, 0.6))), 0.), 12.);

  float shellA = clamp(0.02 + pow(1. - cosi, 1.7)*1.05, 0., 1.);
  vec3 shell = mix(vec3(0.98, 0.99, 1.0), film, 0.38 * smoothstep(0.35, 0.95, 1. - cosi));
  col = col * (1. - shellA) + shell * shellA;
  A = A + (1. - A) * shellA * 0.85;

  float ringA = clamp(ring*0.75, 0., 1.);
  vec3 ringC = mix(vec3(1.), film2, 0.4);
  col = mix(col, ringC, ringA*0.8);
  A = max(A, ringA*0.85);

  col += vec3(1.) * (spec*0.25 + spec2*0.35);
  A = clamp(A + spec*0.2 + spec2*0.25, 0., 1.);

  gl_FragColor = vec4(col * 1.0, A);
}`;

export function createSphere(canvas, { maxDpr = 2 } = {}) {
  let gl = null;
  try {
    gl = canvas.getContext("webgl", { premultipliedAlpha: true, alpha: true, antialias: true });
  } catch (e) {
    gl = null;
  }
  if (!gl) return null;

  const shader = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
  };
  const vs = shader(gl.VERTEX_SHADER, VS);
  const fs = shader(gl.FRAGMENT_SHADER, FS);
  if (!vs || !fs) return null;
  const prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, "p");
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const uT = gl.getUniformLocation(prog, "T");
  const uM = gl.getUniformLocation(prog, "M");

  function resize() {
    const d = Math.min(window.devicePixelRatio || 1, maxDpr);
    const w = Math.round(canvas.clientWidth * d);
    const h = Math.round(canvas.clientHeight * d);
    if (w && (canvas.width !== w || canvas.height !== h)) {
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, w, h);
    }
  }

  return {
    draw(time, mx = 0, my = 0) {
      resize();
      gl.uniform1f(uT, time);
      gl.uniform2f(uM, mx, my);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
  };
}
