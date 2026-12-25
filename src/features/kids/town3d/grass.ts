import * as THREE from "three";
import { uniforms } from "./look";

// Grass you can wade through. One patch of blades travels with the kid and
// reads the painted ground, so it only grows where the ground is green.

const vertex = `attribute vec4 seed; uniform vec3 uAt; uniform float uTime, uWind, uReach; uniform vec4 uPitch; uniform sampler2D uGround; varying vec3 vC;
  void main(){
    vec2 p = mod(seed.xy * uReach * 2. - uAt.xz, uReach * 2.) - uReach; float d = length(p); p += uAt.xz;
    vec3 g = textureLod(uGround, vec2((p.x + 36.) / 72., (62. - p.y) / 120.), 1.).rgb;
    float grow = step(g.r * 1.12, g.g) * step(g.b * 1.7, g.g) * smoothstep(uReach, uReach * .7, d);
    vec2 q = abs(p - uPitch.xy) - uPitch.zw; grow *= max(q.x, q.y) < .2 ? .38 : 1.;
    float a = seed.z * 6.283, h = position.y, s = (.6 + seed.w * .7) * grow; vec3 b = vec3(position.x * cos(a) - position.z * sin(a), h, position.x * sin(a) + position.z * cos(a)) * vec3(.9 + s * .3, s, .9 + s * .3);
    vec2 away = p - uAt.xz; float near = smoothstep(.75, .1, length(away)); b.xz += normalize(away + .001) * near * h * .8; b.y *= 1. - near * .55;
    float gust = sin(uTime * 1.7 + p.x * .55 + p.y * .4) * .5 + sin(uTime * 3.1 + p.x * 1.7) * .2; b.x += gust * h * h * uWind * 1.6; b.z += gust * h * h * uWind * .7;
    vC = g * mix(.74, 1.42 + seed.w * .25, clamp(h * 4., 0., 1.)) * mix(vec3(1.), vec3(1.12, 1.05, .7), seed.w * clamp(h * 4., 0., 1.));
    gl_Position = projectionMatrix * viewMatrix * vec4(p.x + b.x, b.y - (grow < .05 ? 9. : 0.), p.y + b.z, 1.);
  }`;
export function makeGrass(ground: THREE.Texture, tufts: number, reach: number, pitch: [number, number, number, number]) {
  const pos: number[] = [], idx: number[] = [];
  for (let b = 0; b < 7; b++) {
    const a = b * 2.4, r = 0.03 + (b % 3) * 0.045, x = Math.cos(a) * r, z = Math.sin(a) * r, dx = Math.cos(a * 1.7) * 0.014, dz = Math.sin(a * 1.7) * 0.014, h = 0.15 + ((b * 37) % 10) * 0.012, lx = Math.cos(a) * 0.07, lz = Math.sin(a) * 0.07, o = pos.length / 3;
    pos.push(x - dx, 0, z - dz, x + dx, 0, z + dz, x - dx * 0.75 + lx * 0.35, h * 0.6, z - dz * 0.75 + lz * 0.35, x + dx * 0.75 + lx * 0.35, h * 0.6, z + dz * 0.75 + lz * 0.35, x + lx, h, z + lz); idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2, o + 2, o + 3, o + 4);
  }
  const geo = new THREE.InstancedBufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx);
  const seed = new Float32Array(tufts * 4), n = Math.ceil(Math.sqrt(tufts)); for (let i = 0; i < tufts; i++) { seed[i * 4] = ((i % n) + Math.random()) / n; seed[i * 4 + 1] = (Math.floor(i / n) + Math.random()) / n; seed[i * 4 + 2] = Math.random(); seed[i * 4 + 3] = Math.random(); }
  geo.setAttribute("seed", new THREE.InstancedBufferAttribute(seed, 4)); geo.instanceCount = tufts;
  const at = { value: new THREE.Vector3() }, light = { value: new THREE.Color(1, 1, 1) };
  const mat = new THREE.ShaderMaterial({ name: "grass", side: THREE.DoubleSide, uniforms: { uAt: at, uLight: light, uTime: uniforms.uTime, uWind: uniforms.uWind, uReach: { value: reach }, uPitch: { value: new THREE.Vector4(...pitch) }, uGround: { value: ground } }, vertexShader: vertex, fragmentShader: "uniform vec3 uLight; varying vec3 vC; void main(){ gl_FragColor = vec4(vC * uLight, 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}" });
  const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; return { mesh, at: at.value, light: light.value };
}
