import * as THREE from "three";
import { uniforms } from "./look";

// Rooms that look like a film: real surfaces from one strip of textures, and
// light worked out in Blender (tools/town/film.py) for day and for night.
// The whole room is one or two draws and needs no lights at run time.

/** The colour grade for the whole town: a film curve with the colour put back in. */
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace("vec3 CustomToneMapping( vec3 color ) { return color; }", `vec3 CustomToneMapping( vec3 color ) {
  vec3 c = AgXToneMapping( color ); float l = dot( c, vec3( .2126, .7152, .0722 ) ); c = max( vec3( l ) + ( c - l ) * 1.28, 0. ); return clamp( pow( c, vec3( 1.22 ) ) * 1.12, 0., 1. ); }`);

const RANGE = 5, LAYERS = 12, SIZE = 512;
/** How shiny each surface is, in film.py's layer order (0 is glow). */
const SHINE = [0, 0.05, 0.16, 0.2, 0.03, 0.03, 0.22, 0.08, 0.05, 0.07, 0.18, 0.02, 0.04, 0.5, 0.9, 0.22];

let strip: Promise<THREE.DataArrayTexture> | null = null;
function pixels(img: ImageBitmap | HTMLImageElement, w: number, h: number) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d", { willReadFrequently: true })!; g.drawImage(img, 0, 0, w, h); return g.getImageData(0, 0, w, h).data;
}
/** Wood grain, knit, linen and the rest, one layer each. */
export function surfaces(aniso: number, small: boolean) {
  return (strip ??= new THREE.ImageLoader().loadAsync("/town/surfaces.webp").then((img) => {
    const n = small ? SIZE / 2 : SIZE, src = pixels(img, n, n * LAYERS), out = new Uint8Array(n * n * LAYERS);
    for (let i = 0; i < out.length; i++) out[i] = src[i * 4]!;
    const t = new THREE.DataArrayTexture(out, n, n, LAYERS); t.format = THREE.RedFormat; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; t.unpackAlignment = 1; t.needsUpdate = true; return t;
  }).catch((e: unknown) => { strip = null; throw e; }));
}

export type RoomLook = { solid: THREE.ShaderMaterial; paint: THREE.ShaderMaterial; glow: THREE.ShaderMaterial; sky: THREE.ShaderMaterial; dispose: () => void };
const vertex = `attribute vec4 color; attribute vec2 uv1; varying vec3 vC; varying vec2 vT; varying vec2 vL; varying vec3 vN; varying vec3 vP; flat varying float vS;
  void main(){ vC = color.rgb * color.rgb; vS = floor(color.a * 255. / 16. + .5); vT = uv * 32.; vL = uv1; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const surface = `precision highp sampler2DArray; uniform sampler2DArray uSkin; uniform sampler2D uDay, uDark; uniform float uNight, uFlick, uTime; uniform vec3 uTint; uniform float uCut; uniform float uShine[16]; uniform vec3 uKey;
  varying vec3 vC; varying vec2 vT; varying vec2 vL; varying vec3 vN; varying vec3 vP; flat varying float vS;
  void main(){
    if (vP.y > uCut) discard; // the roof comes off while furnishing
    int k = int(vS + .5); float d = k > 0 && k < 13 ? texture(uSkin, vec3(vT, float(k - 1))).r * 2. : 1.;
    vec3 a = texture2D(uDay, vL).rgb, b = texture2D(uDark, vL).rgb; vec3 L = mix(a * a, b * b, uNight) * ${RANGE.toFixed(1)};
    vec3 n = normalize(vN), v = normalize(cameraPosition - vP); float g = uShine[k], f = pow(1. - max(dot(n, v), 0.), 4.);
    // a soft highlight from the windows, brighter where the room is brighter
    vec3 h = normalize(v + uKey); float p = g > .4 ? 60. : 14.; float hi = pow(max(dot(n, h), 0.), p) * g * (g > .4 ? 1.4 : .5);
    float bright = dot(L, vec3(.3, .5, .2)); vec3 c = vC * uTint; vec3 metal = k == 14 ? c : vec3(1.);
    vec3 o = c * d * L * (k == 14 ? .75 : 1.) + metal * (hi + f * g * .35) * L;
    // cloth and plush catch the light at their edges
    if (k == 4 || k == 5 || k == 6 || k == 7 || k == 8 || k == 11) o += c * f * bright * .55;
    gl_FragColor = vec4(o, 1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;
export async function roomLook(id: string, r: THREE.WebGLRenderer, small: boolean, tint: string): Promise<RoomLook> {
  const load = new THREE.TextureLoader(), aniso = small ? 2 : Math.min(8, r.capabilities.getMaxAnisotropy()), s = small ? "-small" : "";
  const [skin, day, dark] = await Promise.all([surfaces(aniso, small), load.loadAsync(`/town/${id}-day${s}.webp`), load.loadAsync(`/town/${id}-night${s}.webp`)]);
  for (const t of [day, dark]) { t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; }
  const u = () => ({ uSkin: { value: skin }, uDay: { value: day }, uDark: { value: dark }, uNight: uniforms.uNight, uCut: uniforms.uCut, uTime: uniforms.uTime, uTint: { value: new THREE.Color("#fff") }, uShine: { value: SHINE }, uKey: { value: new THREE.Vector3(-0.35, 0.75, -0.55).normalize() } });
  const make = (): THREE.ShaderMaterial => new THREE.ShaderMaterial({ name: "film", uniforms: u(), vertexShader: vertex, fragmentShader: surface });
  const paint = make(); paint.uniforms.uTint!.value = new THREE.Color(tint);
  const bright = (night: string) => new THREE.ShaderMaterial({ name: "film-glow", uniforms: { uNight: uniforms.uNight }, vertexShader: "attribute vec4 color; varying vec3 vC; void main(){ vC = color.rgb * color.rgb; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }", fragmentShader: `uniform float uNight; varying vec3 vC; void main(){ gl_FragColor = vec4(${night}, 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });
  return { solid: make(), paint, glow: bright("vC * mix(1.5, 2.6, uNight)"), sky: bright("mix(vC * 1.9, vC * vec3(.045, .075, .2) + vec3(.004, .008, .03), uNight)"), dispose() { day.dispose(); dark.dispose(); } };
}
