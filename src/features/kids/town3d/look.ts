import * as THREE from "three";

// Materials, sky and time of day. Colours and shading are baked into vertex
// colours by tools/town, stored gamma-2 so eight bits are enough.

export const uniforms = { uTime: { value: 0 }, uNight: { value: 0 }, uWind: { value: 1 }, uMe: { value: new THREE.Vector3(0, 0, -5) }, uRim: { value: new THREE.Color("#cfeaff") }, uSkin: { value: null as THREE.Texture | null }, /** Height above which rooms are cut away. */ uCut: { value: 1e3 } };

const decode = "#include <color_vertex>\n#ifdef USE_COLOR_ALPHA\n vColor.rgb *= vColor.rgb;\n#elif defined(USE_COLOR)\n vColor *= vColor;\n#endif";

function patch(m: THREE.Material, vert: (s: string) => string, frag?: (s: string) => string) {
  m.onBeforeCompile = (s) => {
    s.uniforms.uTime = uniforms.uTime; s.uniforms.uNight = uniforms.uNight; s.uniforms.uWind = uniforms.uWind; s.uniforms.uMe = uniforms.uMe; s.uniforms.uRim = uniforms.uRim; s.uniforms.uSkin = uniforms.uSkin;
    s.vertexShader = `uniform float uTime; uniform float uWind;\n${vert(s.vertexShader.replace("#include <color_vertex>", decode))}`;
    if (frag) s.fragmentShader = `uniform float uTime; uniform float uNight;\n${frag(s.fragmentShader)}`;
  };
  m.customProgramCacheKey = () => `${m.name}`;
  return m;
}

const sway = (s: string) => s.replace("#include <project_vertex>", `
  #ifdef USE_INSTANCING
    vec4 wp0 = modelMatrix * instanceMatrix * vec4(transformed, 1.0);
  #else
    vec4 wp0 = modelMatrix * vec4(transformed, 1.0);
  #endif
  float bend = uWind * .022 * clamp(wp0.y, 0., 5.) * sin(uTime * 1.5 + wp0.x * .45 + wp0.z * .6);
  #ifdef USE_INSTANCING
    vec4 mvPosition = viewMatrix * vec4(wp0.x + bend, wp0.y, wp0.z + bend * .6, 1.0);
    gl_Position = projectionMatrix * mvPosition;
  #else
    vec4 mvPosition = viewMatrix * vec4(wp0.x + bend, wp0.y, wp0.z + bend * .6, 1.0);
    gl_Position = projectionMatrix * mvPosition;
  #endif`);

/** Leaves and posts between the camera and the kid dissolve, so nobody gets lost behind a tree. */
const reveal = (s: string) => `uniform vec3 uMe;\n${s.replace("#include <color_fragment>", `#include <color_fragment>
    vec3 eye = -vViewPosition; float along = dot(eye, uMe) / dot(uMe, uMe);
    if (along < .9) { float off = length(eye - uMe * along); float keep = smoothstep(.55, 1.15, off + max(0., along - .75) * 3.);
      if (keep < fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))))) discard; }`)}`;

/** Grain on wood, grit on stone and brush marks on paint, told apart by colour. */
const whereV = (s: string) => `varying vec3 vWp; varying vec3 vWn;\n${s.replace("#include <project_vertex>", `#include <project_vertex>
  #ifdef USE_INSTANCING
    mat4 wm = modelMatrix * instanceMatrix;
  #else
    mat4 wm = modelMatrix;
  #endif
  vWp = (wm * vec4(transformed, 1.)).xyz; vWn = mat3(wm) * objectNormal;`)}`;
const skin = (s: string) => `precision highp sampler2DArray; uniform sampler2DArray uSkin; varying vec3 vWp; varying vec3 vWn;\n${s.replace("#include <color_fragment>", `#include <color_fragment>
    vec3 an = abs(vWn), dc = diffuseColor.rgb; float hi = max(dc.r, max(dc.g, dc.b)), sat = (hi - min(dc.r, min(dc.g, dc.b))) / max(hi, .001);
    bool wood = dc.r > dc.g && dc.g > dc.b * 1.15 && sat > .45 && dc.r < .62 && dc.g > dc.r * .28; float kind = wood ? 1. : sat < .3 ? 8. : 0.;
    vec2 tuv = an.y > an.x && an.y > an.z ? vWp.xz : an.x > an.z ? vWp.zy : vWp.xy; if (wood && an.y < .7) tuv = tuv.yx;
    diffuseColor.rgb *= mix(1., texture(uSkin, vec3(tuv * (kind > 7. ? .7 : .85), kind)).r * 2., wood ? .9 : .7);`)}`;
/** Light from the sky wraps round the edges of things. */
const rim = (k: number) => (s: string) => `uniform vec3 uRim;\n${s.replace("#include <opaque_fragment>", `float edge = pow(1. - clamp(dot(normalize(normal), normalize(vViewPosition)), 0., 1.), 3.); outgoingLight += diffuseColor.rgb * uRim * edge * ${k.toFixed(2)};\n#include <opaque_fragment>`)}`;

export function makeMaterials() {
  const id = (s: string) => s;
  const solid = patch(new THREE.MeshLambertMaterial({ vertexColors: true, name: "town-solid" }), whereV, (s) => rim(0.55)(skin(reveal(s))));
  // Sunlight comes through leaves, so their shady side glows a little.
  const leaf = patch(new THREE.MeshLambertMaterial({ vertexColors: true, name: "town-leaf" }), sway, (s) => rim(0.35)(reveal(s)));
  // Windows and lamps: glassy by day, warm and bright after dark.
  const glow = patch(new THREE.MeshBasicMaterial({ vertexColors: true, name: "town-glow" }), id, (s) => s.replace("#include <color_fragment>", `#include <color_fragment>
    float glassy = smoothstep(-.05, .2, diffuseColor.b - diffuseColor.r);
    diffuseColor.rgb = mix(diffuseColor.rgb, mix(diffuseColor.rgb * vec3(1.9, 1.45, .85), vec3(1., .72, .3), glassy), uNight);`));
  const water = patch(new THREE.MeshLambertMaterial({ vertexColors: true, name: "town-water" }), (s) => `varying vec3 vW;\n${s.replace("#include <project_vertex>", "#include <project_vertex>\n vW = (modelMatrix * vec4(transformed, 1.0)).xyz;")}`, (s) => `varying vec3 vW;\n${s.replace("#include <color_fragment>", `#include <color_fragment>
    float w1 = sin(vW.x * 2.1 + uTime * 1.1 + sin(vW.z * 1.7 + uTime * .7)), w2 = sin(vW.z * 2.6 - uTime * .9 + sin(vW.x * 1.3));
    diffuseColor.rgb += smoothstep(1.35, 1.9, w1 + w2) * .28 + (w1 * w2) * .02;`)}`);
  return { solid, leaf, glow, water };
}
/** The painted ground, with grit in the stones and tufts in the grass. */
export function makeGround(map: THREE.Texture) {
  return patch(new THREE.MeshLambertMaterial({ map, name: "town-ground" }), whereV, (s) => skin(s).replace(/#include <color_fragment>[\s\S]*?\.7\);/, `#include <color_fragment>
    bool green = diffuseColor.g > diffuseColor.r * 1.08; diffuseColor.rgb *= mix(1., texture(uSkin, vec3(vWp.xz * (green ? 1.1 : .8), green ? 10. : 8.)).r * 2., green ? 1. : .8);`));
}
export type Materials = ReturnType<typeof makeMaterials>;

type Key = { h: number; top: string; low: string; sun: string; sunI: number; hemi: number; night: number };
const KEYS: Key[] = [
  { h: 0, top: "#101a4a", low: "#3a4a90", sun: "#9db4ff", sunI: 0.75, hemi: 1.25, night: 1 },
  { h: 5.2, top: "#1a2660", low: "#5a5fa0", sun: "#9db4ff", sunI: 0.75, hemi: 1.25, night: 1 },
  { h: 6.6, top: "#6fa6e8", low: "#ffd0b0", sun: "#ffc080", sunI: 2.5, hemi: 1.5, night: 0.25 },
  { h: 8.5, top: "#3f8fe0", low: "#d3ebf7", sun: "#ffe9c2", sunI: 3.3, hemi: 1.55, night: 0 },
  { h: 16, top: "#3f8fe0", low: "#d3ebf7", sun: "#ffe9c2", sunI: 3.3, hemi: 1.55, night: 0 },
  { h: 18.2, top: "#6a7fd8", low: "#ffbe8c", sun: "#ffa860", sunI: 2.6, hemi: 1.45, night: 0.3 },
  { h: 19.6, top: "#1d2a68", low: "#6a66a8", sun: "#a9b8ff", sunI: 0.8, hemi: 1.3, night: 1 },
  { h: 24, top: "#101a4a", low: "#3a4a90", sun: "#9db4ff", sunI: 0.75, hemi: 1.25, night: 1 },
];
export function skyAt(hour: number) {
  const h = ((hour % 24) + 24) % 24;
  const i = Math.max(1, KEYS.findIndex((k) => k.h >= h));
  const a = KEYS[i - 1]!, b = KEYS[i]!, t = (h - a.h) / (b.h - a.h || 1);
  const mix = (x: string, y: string) => new THREE.Color(x).lerp(new THREE.Color(y), t);
  const num = (x: number, y: number) => x + (y - x) * t;
  return { top: mix(a.top, b.top), low: mix(a.low, b.low), sun: mix(a.sun, b.sun), sunI: num(a.sunI, b.sunI), hemi: num(a.hemi, b.hemi), night: num(a.night, b.night) };
}

/** Same direction the shadows on the ground were rendered from. */
export const SUN_DIR = new THREE.Vector3(-0.295, 0.7235, 0.624).normalize();

export function makeSky() {
  const u = { top: { value: new THREE.Color() }, low: { value: new THREE.Color() }, uNight: uniforms.uNight, uTime: uniforms.uTime, sun: { value: SUN_DIR } };
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: u,
    vertexShader: "varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_Position.z = gl_Position.w * .99999; }",
    fragmentShader: `varying vec3 d; uniform vec3 top, low, sun; uniform float uNight, uTime;
      float hash(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
      void main(){ vec3 n = normalize(d); float t = pow(clamp(n.y * 1.25 + .04, 0., 1.), .6); vec3 c = mix(low, top, t);
        float s = dot(n, sun); c += (1. - uNight) * (smoothstep(.9965, .9975, s) * vec3(1., .9, .6) + pow(max(s, 0.), 40.) * vec3(.35, .28, .15));
        float moon = smoothstep(.9972, .9978, s) * (1. - .85 * smoothstep(.9972, .9978, dot(n, normalize(sun + vec3(.035, .02, 0.)))));
        vec3 g = floor(n * 70.); float st = step(.9945, hash(g)) * smoothstep(.02, .3, n.y) * smoothstep(.34, .1, length(fract(n * 70.) - .5)); float tw = .6 + .4 * sin(uTime * 2. + hash(g + 3.) * 40.);
        c += uNight * (moon * vec3(1., .97, .85) + st * tw * .9);
        gl_FragColor = vec4(c, 1.); #include <colorspace_fragment>
      }`.replace("#include", "\n#include").replace("<colorspace_fragment>", "<colorspace_fragment>\n"),
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(150, 32, 20), m);
  mesh.frustumCulled = false; mesh.renderOrder = -1;
  return { mesh, set(top: THREE.Color, low: THREE.Color) { u.top.value.copy(top); u.low.value.copy(low); } };
}
