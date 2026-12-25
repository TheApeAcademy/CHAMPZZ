import * as THREE from "three";
import { uniforms } from "./look";

// Water and rain, all worked out on the graphics chip: the town's weather, the
// flood in Noah's story and the sea that opens for Moses.

const FINISH = "\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}";

/** Rain (or snow) in a box that travels with the camera. */
export class Rain {
  readonly mesh: THREE.LineSegments; readonly u = { uTime: uniforms.uTime, uAt: { value: new THREE.Vector3() }, uHow: { value: 0 }, uTone: { value: new THREE.Color("#dbe9f7") } };
  constructor(n: number) {
    const p = new Float32Array(n * 6), e = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const x = Math.random(), y = Math.random(), z = Math.random(); p.set([x, y, z, x, y, z], i * 6); e[i * 2 + 1] = 1; }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(p, 3)); g.setAttribute("end", new THREE.BufferAttribute(e, 1));
    this.mesh = new THREE.LineSegments(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.u, vertexShader: `attribute float end; uniform float uTime, uHow; uniform vec3 uAt; varying float vA; void main(){ vec3 box = vec3(22., 13., 22.); float fast = 13. + position.x * 5.; vec3 q = position * box; q.y -= uTime * fast; q.x += uTime * 1.6; q = mod(q - uAt, box) - box * .5 + uAt; q.y += 2.; q.y += end * .55; q.x -= end * .06; vA = (.16 + .3 * end) * step(position.z, uHow); gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.); }`, fragmentShader: "uniform vec3 uTone; varying float vA; void main(){ if (vA < .01) discard; gl_FragColor = vec4(uTone, vA); }" }));
    this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.renderOrder = 5;
  }
  /** how: 0 dry, 1 pouring */
  set(how: number, at: THREE.Vector3) { this.u.uHow.value = how; this.u.uAt.value.copy(at); this.mesh.visible = how > 0.01; }
}

const NOISE = `float hh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float nn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hh(i), hh(i + vec2(1., 0.)), f.x), mix(hh(i + vec2(0., 1.)), hh(i + vec2(1., 1.)), f.x), f.y); }
  float web(vec2 p, float t){ float a = nn(p + vec2(t, t * .6)), b = nn(p * 1.9 - vec2(t * .8, t * .3)); return smoothstep(.86, 1., 1. - abs(a + b * .5 - .75)); }`;

/** One broad sheet of water at a chosen height. */
export class Flood {
  readonly mesh: THREE.Mesh; readonly u = { uTime: uniforms.uTime, uNight: uniforms.uNight, uRough: { value: 1 } };
  constructor(w: number, d: number) {
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, d, 90, 90).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, uniforms: this.u, vertexShader: "uniform float uTime, uRough; varying vec3 vW; varying float vH; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vH = sin(w.x * .55 + uTime * 1.5) * .5 + sin(w.z * .42 - uTime * 1.2 + w.x * .2) * .5; w.y += vH * .2 * uRough; vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }", fragmentShader: `uniform float uTime, uNight, uRough; varying vec3 vW; varying float vH; ${NOISE}
      void main(){ vec3 v = normalize(cameraPosition - vW); float f = pow(1. - max(v.y, 0.), 3.), far = smoothstep(16., 60., length(cameraPosition - vW)); vec3 day = mix(vec3(.05, .34, .46), vec3(.62, .83, .95), f * .8), dark = mix(vec3(.012, .045, .1), vec3(.12, .2, .34), f * .8); vec3 c = mix(day, dark, uNight); c *= 1. + vH * .16; c += web(vW.xz * 1.1, uTime * .3) * (1. - far) * mix(.2, .035, uNight); c += smoothstep(.55, .95, vH) * uRough * mix(.2, .1, uNight); gl_FragColor = vec4(c, mix(.9, 1., f));${FINISH}` }));
    this.mesh.frustumCulled = false; this.mesh.visible = false;
  }
}

/** A sea that opens down the middle. open: 0 is flat water, 1 is two walls with a dry road between. */
export class Sea {
  readonly root = new THREE.Group(); private u = { uTime: uniforms.uTime, uNight: uniforms.uNight, uOpen: { value: 0 }, uNear: { value: 0 }, uFar: { value: 0 }, uWall: { value: 5 } };
  constructor(near: number, far: number, wall: number) {
    this.u.uNear.value = near + 1.2; this.u.uFar.value = far - 1.2; this.u.uWall.value = wall; const V = 44, L = 90, m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: this.u, vertexShader: `attribute float side; uniform float uTime, uOpen, uNear, uFar, uWall; varying vec3 vW; varying vec2 vQ; varying float vSide, vOpen;
      void main(){ float s = side, a = position.x, z = mix(uNear, uFar, position.y);
        // the sea opens from the near shore to the far one
        float k = smoothstep(0., 1., clamp(uOpen * 1.9 - position.y * .9, 0., 1.)), end = smoothstep(0., .16, position.y) * smoothstep(1., .84, position.y); k *= mix(.35, 1., end);
        float up = clamp(a / .4, 0., 1.), out_ = clamp((a - .4) / .6, 0., 1.), tall = 5.6 * k * end; vOpen = k;
        float x = uWall * k + up * k * (.25 + sin(up * 3.1) * .5) + out_ * out_ * 74.; if (k < .02) x = a * 4. + out_ * out_ * 74.;
        float flat_ = .34 * end - .16, curl = sin(up * 3.14) * .35 * k; float wave = sin(z * .7 + uTime * 1.3 + x * .5) * .1 + sin(z * 1.9 - uTime * 1.7) * .05;
        float y = flat_ + up * tall * (1. - out_ * .55) + wave * (.4 + up * .6) * end; if (up < .02) y = mix(y, -.12, k); x -= curl; x += wave * k * up * 1.6;
        vec3 w = vec3(s * x, y, z); vW = w; vQ = vec2(z, y); vSide = k * smoothstep(0., .25, end) * (1. - smoothstep(.0, .05, out_)); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`, fragmentShader: `uniform float uTime, uNight; varying vec3 vW; varying vec2 vQ; varying float vSide, vOpen; ${NOISE}
      void main(){ vec3 v = normalize(cameraPosition - vW); vec3 n = normalize(mix(vec3(0., 1., 0.), vec3(-sign(vW.x), .25, 0.), vSide)); float side = vSide, f = pow(1. - abs(dot(n, v)), 3.); float t = uTime;
        vec3 deep = vec3(.015, .16, .27), clear_ = vec3(.08, .52, .62), top = vec3(.13, .55, .68); float h = clamp(vW.y / 5.4, 0., 1.); vec3 c = mix(top, mix(deep, clear_, h * h * .9 + .1), side);
        float run = nn(vec2(vQ.x * 1.4, vQ.y * .35 + t * 1.1)) * .6 + nn(vec2(vQ.x * 3.4 + 7., vQ.y * .8 + t * 1.9)) * .4; c += side * vOpen * smoothstep(.5, .95, run) * .22; c += web(mix(vW.xz * 1.2, vec2(vQ.x * .6, vQ.y * .7), side), t * .22) * mix(.12, .2, side);
        float foam = smoothstep(.8, 1., h) * side * vOpen + smoothstep(.5, .0, vW.y) * side * vOpen * .9; c = mix(c, vec3(.92, .98, 1.), clamp(foam * (.45 + run * .75), 0., .92)); c = mix(c, vec3(.75, .92, 1.), f * .35 * (1. - side * .5)); c *= mix(1., .2, uNight); c += vec3(0., .01, .04) * uNight; gl_FragColor = vec4(c * 1.05, 1.);${FINISH}` });
    for (const s of [-1, 1]) {
      const p = new Float32Array((V + 1) * (L + 1) * 3), sd = new Float32Array((V + 1) * (L + 1)).fill(s), idx: number[] = []; for (let j = 0; j <= L; j++) for (let i = 0; i <= V; i++) { const o = j * (V + 1) + i; p[o * 3] = i / V; p[o * 3 + 1] = j / L; if (i < V && j < L) idx.push(o, o + 1, o + V + 2, o, o + V + 2, o + V + 1); }
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(p, 3)); g.setAttribute("side", new THREE.BufferAttribute(sd, 1)); g.setIndex(idx); const w = new THREE.Mesh(g, m); w.frustumCulled = false; this.root.add(w);
    }
  }
  open(k: number) { this.u.uOpen.value = k; }
}
/** A soft column of light from above. */
export function lightShaft(r0: number, r1: number, h: number, tone: string) {
  const u = { uTime: uniforms.uTime, uHow: { value: 0 }, uTone: { value: new THREE.Color(tone) } }, m = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, 40, 1, true).translate(0, h / 2, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: u, vertexShader: "varying vec3 vN, vV; varying vec2 vU; void main(){ vec4 q = modelViewMatrix * vec4(position, 1.); vN = normalize(normalMatrix * normal); vV = normalize(-q.xyz); vU = uv; gl_Position = projectionMatrix * q; }", fragmentShader: "uniform float uTime, uHow; uniform vec3 uTone; varying vec3 vN, vV; varying vec2 vU; void main(){ float e = pow(abs(dot(normalize(vN), normalize(vV))), 1.7), r = .75 + .25 * sin(vU.x * 44. + uTime * .5) * sin(vU.x * 17. - uTime * .3); gl_FragColor = vec4(uTone * e * r * uHow * smoothstep(0., .3, vU.y) * .3, 1.); }" }));
  m.renderOrder = 4; m.visible = false; return { mesh: m, set(how: number) { u.uHow.value = how; m.visible = how > 0.01; } };
}

/** Snow, petals or leaves drifting down round the camera. */
export class Flurry {
  readonly mesh: THREE.Points; readonly u = { uTime: uniforms.uTime, uNight: uniforms.uNight, uAt: { value: new THREE.Vector3() }, uHow: { value: 0 }, uA: { value: new THREE.Color() }, uB: { value: new THREE.Color() }, uFall: { value: 1 }, uSize: { value: 1 }, uLeaf: { value: 0 } };
  constructor(n: number) {
    const p = new Float32Array(n * 3); for (let i = 0; i < p.length; i++) p[i] = Math.random(); const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(p, 3));
    this.mesh = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.u, vertexShader: `uniform float uTime, uHow, uFall, uSize; uniform vec3 uAt; varying float vA, vR, vK;
      void main(){ vec3 box = vec3(26., 11., 26.); float k = fract(position.x * 71.3 + position.z * 13.7); vec3 q = position * box; q.y -= uTime * uFall * (.7 + k * .6); q.x += sin(uTime * (.6 + k) + k * 40.) * .7 + uTime * .35 * uFall; q.z += cos(uTime * (.5 + k * .7) + k * 21.) * .6;
        vec3 lo = uAt - box * vec3(.5, .35, .5); vec3 w = lo + mod(q - lo, box); vec4 v = viewMatrix * vec4(w, 1.); gl_Position = projectionMatrix * v; float d = -v.z; gl_PointSize = uSize * (.7 + k * .6) * 340. / max(d, 1.); vA = step(k, uHow) * smoothstep(.8, 2.4, d) * smoothstep(17., 9., d) * smoothstep(0., .4, w.y); vR = uTime * (1. + k * 2.) + k * 30.; vK = k; }`, fragmentShader: `uniform vec3 uA, uB; uniform float uLeaf, uNight; varying float vA, vR, vK;
      void main(){ vec2 p = gl_PointCoord * 2. - 1.; float c = cos(vR), s = sin(vR); p = vec2(p.x * c - p.y * s, p.x * s + p.y * c); p.y *= mix(1., 1.25 + abs(sin(vR * 1.7)) * 1.6, uLeaf); float r = length(p), a = mix(smoothstep(1., .1, r), smoothstep(1., .82, r + abs(p.x) * .25), uLeaf) * vA; if (a < .02) discard; gl_FragColor = vec4(mix(uA, uB, fract(vK * 7.)) * mix(1., .42, uNight), a);${FINISH}` }));
    this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.renderOrder = 6;
  }
  dress(kind: "snow" | "petals" | "leaves") { const [a, b, fall, size, leaf] = { snow: ["#ffffff", "#e8f2ff", 0.9, 0.24, 0], petals: ["#ffd3e0", "#fff3f6", 0.5, 0.2, 1], leaves: ["#d9822b", "#e8b93c", 0.75, 0.28, 1] }[kind] as [string, string, number, number, number]; this.u.uA.value.set(a); this.u.uB.value.set(b); this.u.uFall.value = fall; this.u.uSize.value = size; this.u.uLeaf.value = leaf; }
  set(how: number, at: THREE.Vector3) { this.u.uHow.value = how; this.u.uAt.value.copy(at); this.mesh.visible = how > 0.01; }
}
