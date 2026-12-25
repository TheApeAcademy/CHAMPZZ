import * as THREE from "three";
import { hungPicture } from "@/features/kids/studio/shelf";
import { softMaterial } from "./champ3d";
import { uniforms } from "./look";
import type { Spot } from "./world";

const W = 1.2, H = 0.9, AT = { x: 4.755, y: 1.78, z: -1.2, ry: -Math.PI / 2 };

/** The big frame in My House. It holds whichever picture the child hung up in the Studio, or a page waiting to be coloured. */
export class Frame {
  readonly root = new THREE.Group();
  readonly spot: Spot = { id: "act:draw", label: "Make a picture", x: 4.45, y: 1.2, z: -0.55, ry: AT.ry, r: 0.95 };
  private cv = document.createElement("canvas"); private tex: THREE.CanvasTexture; private dead = false; private turn = 0;
  constructor(private owner: string) {
    this.cv.width = 640; this.cv.height = 480; this.tex = new THREE.CanvasTexture(this.cv); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 4;
    const mat = new THREE.MeshBasicMaterial({ map: this.tex, toneMapped: false }), pic = new THREE.Mesh(new THREE.PlaneGeometry(W, H), mat), day = new THREE.Color("#F6F1E8"), night = new THREE.Color("#8C86A6"); pic.position.z = 0.032;
    pic.onBeforeRender = () => { mat.color.lerpColors(day, night, uniforms.uNight.value); }; this.root.add(pic);
    const wood = softMaterial(), rim = new THREE.Color("#D9A066"); for (const [w, h, x, y] of [[W + 0.16, 0.08, 0, H / 2 + 0.04], [W + 0.16, 0.08, 0, -H / 2 - 0.04], [0.08, H, -W / 2 - 0.04, 0], [0.08, H, W / 2 + 0.04, 0]] as const) {
      const g = new THREE.BoxGeometry(w, h, 0.07), n = g.getAttribute("position").count, c = new Float32Array(n * 3); for (let i = 0; i < n; i++) rim.toArray(c, i * 3); g.setAttribute("color", new THREE.BufferAttribute(c, 3)); g.setAttribute("kind", new THREE.BufferAttribute(new Float32Array(n), 1)); const m = new THREE.Mesh(g, wood); m.position.set(x, y, 0.02); this.root.add(m);
    }
    this.root.position.set(AT.x, AT.y, AT.z); this.root.rotation.y = AT.ry; this.root.name = "my-picture"; window.addEventListener("cz-hung", this.fresh); this.fresh();
  }
  fresh = () => {
    const mine = ++this.turn; void (async () => {
      const own = await hungPicture(this.owner).catch(() => null), url = own ? URL.createObjectURL(own) : "/studio/page-lamb.webp", i = new Image(); await new Promise((ok, no) => { i.onload = ok; i.onerror = no; i.src = url; });
      if (this.dead || mine !== this.turn) return; const g = this.cv.getContext("2d")!; g.fillStyle = "#FFFDF7"; g.fillRect(0, 0, 640, 480); g.drawImage(i, 0, 0, 640, 480); this.tex.needsUpdate = true; if (own) URL.revokeObjectURL(url);
    })().catch(() => undefined);
  };
  dispose() { this.dead = true; window.removeEventListener("cz-hung", this.fresh); this.tex.dispose(); }
}
