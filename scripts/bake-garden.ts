// Run: npx tsx scripts/bake-garden.ts after editing the layout or pod inventory.
import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { seedling } from "../client/src/pages/seedling";
import garden from "../client/src/gardyn.json";
import { writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
const plants = garden.pods.map((p) => ({
  id: (p.slot - 1) * 3 + "LCR".indexOf(p.column),
  name: p.plant,
  seed: p.status === "planned",
}));
const scene = new T.Scene();
const V = T.Vector3;
const ivory = 0xfff5eb,
  milk = 0xfffbf5,
  blush = 0xffb999,
  slate = 0x403956,
  green = 0x659b46;

const materials = new Map<number, T.MeshStandardMaterial>();
function mat(c: number) {
  if (!materials.has(c))
    materials.set(c, new T.MeshStandardMaterial({ color: c, roughness: 0.64 }));
  return materials.get(c)!;
}
type Paint = number | T.Material;
const group = (x = 0, y = 0, z = 0, parent: T.Object3D = scene) => {
  const o = new T.Group();
  o.position.set(x, y, z);
  parent.add(o);
  return o;
};
function mesh(
  g: T.BufferGeometry,
  c: Paint,
  x: number,
  y: number,
  z: number,
  parent: T.Object3D = scene,
) {
  const o = new T.Mesh(g, typeof c === "number" ? mat(c) : c);
  o.position.set(x, y, z);
  parent.add(o);
  return o;
}
const cube = new T.BoxGeometry(),
  sphere = new T.SphereGeometry(1, 12, 8);
function box(
  c: Paint,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  r = 0,
  p: T.Object3D = scene,
) {
  const o = mesh(
    r ? new RoundedBoxGeometry(w, h, d, 1, r) : cube,
    c,
    x,
    y,
    z,
    p,
  );
  if (!r) o.scale.set(w, h, d);
  return o;
}
function ball(
  c: Paint,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  p: T.Object3D = scene,
) {
  const o = mesh(sphere, c, x, y, z, p);
  o.scale.set(w, h, d);
  return o;
}
function cyl(
  c: Paint,
  x: number,
  y: number,
  z: number,
  r: number,
  h: number,
  p: T.Object3D = scene,
  b = r,
) {
  return mesh(new T.CylinderGeometry(r, b, h, 16), c, x, y, z, p);
}
function pipe(c: Paint, r: number, points: number[][], p: T.Object3D = scene) {
  return mesh(
    new T.TubeGeometry(
      new T.CatmullRomCurve3(points.map((a) => new V(...a))),
      24,
      r,
      9,
      false,
    ),
    c,
    0,
    0,
    0,
    p,
  );
}

// Walls facing the viewer cut away automatically on the far side of an orbit.
const left = group(),
  back = group();
const floor = group();
box(0xe8a8a0, 0, -0.125, 0, 6.16, 0.25, 5.8, 0.026, floor);
for (let i = 0; i < 10; i++)
  for (let j = 0; j < 10; j++)
    box(
      [0xffc8b6, 0xffc5b0, 0xffcbb9][(i * 3 + j + i * j) % 3],
      -2.7 + 0.6 * i,
      0.007,
      -2.52 + 0.56 * j,
      0.592,
      0.022,
      0.552,
      0,
      floor,
    );
box(0xcbbce8, -3.04, 3, 0, 0.12, 6, 5.76, 0, left);
box(0xffc7bb, 0, 3, -2.84, 6, 6, 0.12, 0, back);
box(0xffe9d5, -2.94, 0.125, 0, 0.08, 0.22, 5.68, 0, left);
box(ivory, 0, 0.13, -2.74, 6, 0.25, 0.1, 0, back);
// Recessed sash with a layered skyline.
const sky = new T.MeshBasicMaterial();
box(sky, 1.04, 3, -2.758, 3.22, 5.38, 0.045, 0, back);
const skyline = Array.from({ length: 3 }, () => new T.MeshBasicMaterial());
const lights = new T.MeshBasicMaterial({
  color: 0xffda99,
  transparent: true,
});
for (let i = 0; i < 18; i++) {
  const x = -0.45 + i * 0.176,
    h = i === 10 ? 3.98 : 1.9 + Math.sin(i * 4.5) * 0.56 + (i % 4) * 0.28;
  box(
    skyline[i % 3],
    x,
    0.35 + h / 2,
    -2.71 + (i % 3) * 0.018,
    0.205,
    h,
    0.02,
    0,
    back,
  );
  for (let k = 0; k < 5; k++)
    if ((i + k) % 3 !== 0)
      box(
        lights,
        x + (k % 2 ? 0.04 : -0.04),
        0.23 + h - k * 0.182,
        -2.645,
        0.031,
        0.046,
        0.009,
        0,
        back,
      );
  if (i === 10) {
    box(skyline[1], x, 4.42, -2.69, 0.12, 0.24, 0.04, 0, back);
    cyl(skyline[1], x, 4.73, -2.69, 0.008, 0.44, back, 0.03);
  }
}
for (const x of [-0.6, 2.68])
  box(ivory, x, 3, -2.61, 0.14, 5.6, 0.24, 0.015, back);
for (const y of [0.25, 3.98, 5.75])
  box(ivory, 1.04, y, -2.61, 3.4, 0.12, 0.24, 0.012, back);
box(0xffebda, 0.86, 0.19, -2.04, 4.23, 0.36, 1.46, 0.03);
// French doors, recessed water dispenser, handles, magnets and paper lantern.
const fridge = group(-2.13, 0, 1.09);
fridge.rotation.y = Math.PI / 2;

const silver = new T.MeshStandardMaterial({
  color: 0xbbb9d3,
  metalness: 0.24,
  roughness: 0.35,
});
box(silver, 0, 2.29, 0, 2.53, 4.5, 1.53, 0.075, fridge);
box(0x615a73, 0, 2.3, 0.77, 2.46, 4.38, 0.04, 0, fridge);
for (const s of [-1, 1]) {
  box(silver, 0.635 * s, 2.78, 0.87, 1.245, 3.51, 0.22, 0.05, fridge);
  pipe(
    0xe2dcef,
    0.039,
    [
      [0.12 * s, 1.58, 0.97],
      [0.16 * s, 2.75, 1.1],
      [0.12 * s, 3.8, 0.97],
    ],
    fridge,
  );
}
box(silver, 0, 0.531, 0.86, 2.52, 0.936, 0.24, 0.05, fridge);
pipe(
  0xe2dcef,
  0.04,
  [
    [-1, 0.8, 0.97],
    [0, 0.8, 1.09],
    [1, 0.8, 0.97],
  ],
  fridge,
);
box(0x797995, -0.73, 2.36, 0.988, 0.7, 1.02, 0.05, 0.024, fridge);
box(0x534e6b, -0.73, 2.27, 1.016, 0.59, 0.73, 0.02, 0.01, fridge);
box(silver, -0.73, 1.91, 1.053, 0.62, 0.06, 0.1, 0.02, fridge);
box(0xfff4e8, -0.71, 3.66, 0.993, 0.58, 0.73, 0.025, 0.01, fridge).rotation.z =
  -0.1;
for (let i = 0; i < 5; i++)
  box(
    0xcebcce,
    -0.71,
    3.74 - i * 0.08,
    1.011,
    0.39,
    0.011,
    0.01,
    0,
    fridge,
  ).rotation.z = -0.1;
ball(0xf28a67, -0.71, 3.97, 1.025, 0.065, 0.065, 0.04, fridge);
box(ivory, 0.83, 3.75, 0.999, 0.38, 0.49, 0.042, 0, fridge).rotation.z = 0.1;
box(0x69b6ce, 0.83, 3.77, 1.022, 0.32, 0.36, 0.008, 0, fridge).rotation.z = 0.1;
ball(0xffdf85, 0.9, 3.84, 1.037, 0.057, 0.057, 0.018, fridge);
ball(0xf57e46, 0.39, 3.46, 1.04, 0.102, 0.105, 0.07, fridge);
const paper = new T.MeshBasicMaterial({ color: 0xffedbc });

ball(paper, 0.56, 5.05, 0, 0.47, 0.5, 0.47, fridge);
for (let i = -6; i <= 6; i++)
  mesh(
    new T.TorusGeometry(0.47 * Math.sqrt(1 - (i * 0.14) ** 2), 0.007, 3, 24),
    0xffd08e,
    0.56,
    5.05 + i * 0.07,
    0,
    fridge,
  ).rotation.x = Math.PI / 2;
// Radiator with a slatted face.
const radiator = group(-2.38, 0, -1.45);
radiator.rotation.y = Math.PI / 2;
box(0xffe3d4, 0, 1.28, 0, 1.69, 2.56, 0.88, 0.04, radiator);
box(0xb9918f, 0, 1.29, 0.451, 1.42, 2.09, 0.05, 0, radiator);
for (let i = 0; i < 17; i++)
  box(0xffe8d9, -0.68 + i * 0.085, 1.29, 0.49, 0.042, 2.14, 0.045, 0, radiator);
box(ivory, 0, 2.58, 0, 1.81, 0.1, 1.03, 0.025, radiator);
const targets = new Map<number, T.Vector3>();
const sprouts = new Map<number, T.Group>();
function sprout(id: number, x: number, y: number, z: number, scale = 1) {
  const p = group(x, y, z);
  p.scale.setScalar(scale);
  sprouts.set(id, p);
  targets.set(id, new V(x, y + 0.095 * scale, z));
  const planted = plants.find((item) => item.id === id && !item.seed);
  if (planted) {
    seedling(p, planted.name, id);
    return;
  }
  // The external containers are seeded, not sprouted.
  targets.set(id, new V(x, y, z));
  ball(0xdeb16d, 0, 0.012, 0, 0.025, 0.012, 0.016, p);
}
const glass = new T.MeshStandardMaterial({
  color: 0xd0edff,
  transparent: true,
  opacity: 0.24,
  depthWrite: false,
});
box(0xdbb19b, -2.04, 4.61, 1.76, 0.85, 0.13, 0.78, 0.05);
box(glass, -2.04, 4.85, 1.76, 0.875, 0.57, 0.8, 0.076);
for (const x of [-2.21, -1.87])
  for (const z of [1.6, 1.93]) box(0x8c5940, x, 4.76, z, 0.3, 0.22, 0.3, 0.02);
sprout(7, -2, 4.87, 1.82, 1.35);
// Tank and thirty angled pods. Row 1 starts at the top.

box(milk, 1.04, 0.827, -2.04, 2.35, 0.905, 1.07, 0.13);
box(0x684437, 1.04, 1.297, -2.04, 2.37, 0.105, 1.09, 0.05);

const led = new T.MeshBasicMaterial({ color: 0xffedba });
for (const x of [-0.085, 2.165]) {
  cyl(slate, x, 3.116, -1.548, 0.047, 3.73);
  cyl(led, x, 3.13, -1.504, 0.014, 3.51);
  pipe(slate, 0.023, [
    [x, 4.95, -1.55],
    [x, 5.035, -1.8],
    [x, 4.96, -2.22],
  ]);
}
const cups: T.Vector3[] = [];
for (let c = 0; c < 3; c++) {
  const x = 0.35 + c * 0.69;
  cyl(milk, x, 3.133, -2.18, 0.159, 3.61);
  cyl(0xebd4c9, x, 4.94, -2.18, 0.137, 0.012);
  for (let row = 0; row < 10; row++) {
    const id = row * 3 + c,
      y = 4.7 - row * 0.339,
      side = row % 2 ? -1 : 1;
    const dir = new V(side * 0.56, 0.64, 0.565).normalize();
    const base = new V(x, y, -2.18);
    const end = base.clone().addScaledVector(dir, 0.337);
    cups[id] = end;
    const o = cyl(milk, x, y, -2.18, 0.122, 0.345, scene, 0.099);
    o.position.addScaledVector(dir, 0.167);
    o.quaternion.setFromUnitVectors(new V(0, 1, 0), dir);
    const active = plants.some((p) => p.id === id && !p.seed);
    const cap = cyl(
      active ? 0x805840 : 0xe8dacc,
      end.x,
      end.y,
      end.z,
      0.096,
      0.012,
    );
    cap.quaternion.copy(o.quaternion);
    if (active) {
      sprout(id, end.x, end.y, end.z, 0.89);
      const root = sprouts.get(id)!;
      root.quaternion.premultiply(cap.quaternion);
      if (new V(0, 1, 0).applyQuaternion(root.quaternion).dot(dir) < 0.99999)
        throw Error("Misaligned pod " + id);
      targets.set(id, end.clone().addScaledVector(dir, 0.1));
    }
  }
}
for (const [id, x, z] of [[16, -0.63, -1.78]]) {
  cyl(ivory, x, 0.532, z, 0.198, 0.32, scene, 0.149);
  cyl(0x775143, x, 0.696, z, 0.17, 0.016);
  sprout(id, x, 0.71, z, 1.23);
}
cyl(slate, 0.25, 1.411, -1.78, 0.257, 0.133);
cyl(0x855e46, 0.25, 1.482, -1.78, 0.223, 0.015);
sprout(9, 0.12, 1.49, -1.765);
sprout(11, 0.389, 1.49, -1.765);

// Static occluder bounds in room coordinates. Approximate contact falloff once
// at mesh creation, not with a depth pass per frame.
const solids = [
  [-2.99, 0, -2.84, -2.95, 6, 2.86],
  [-3, 0, -2.83, 3, 6, -2.75],
  [-3, 0, -2.8, 3, 0.02, 2.8],
  [-2.9, 0.035, -0.17, -1.15, 4.54, 2.36],
  [-2.84, 0, -2.3, -1.87, 2.62, -0.6],
  [-1.25, 0.01, -2.76, 2.97, 0.37, -1.31],
  [-0.13, 0.37, -2.58, 2.21, 1.35, -1.51],
  ...[0.35, 1.04, 1.73].map((x) => [
    x - 0.16,
    1.35,
    -2.34,
    x + 0.16,
    4.94,
    -2.02,
  ]),
];

function bake(mesh: T.Mesh) {
  const geo = mesh.geometry;
  const points = geo.getAttribute("position"),
    normals = geo.getAttribute("normal");
  const nMatrix = new T.Matrix3().getNormalMatrix(mesh.matrixWorld);
  const p = new T.Vector3(),
    n = new T.Vector3(),
    colors = new Float32Array(points.count * 3);
  const clamp = T.MathUtils.clamp;
  for (let i = 0; i < points.count; i++) {
    p.fromBufferAttribute(points, i).applyMatrix4(mesh.matrixWorld);
    n.fromBufferAttribute(normals, i).applyNormalMatrix(nMatrix);
    let amount = 0;
    for (const [x, y, z, X, Y, Z] of solids) {
      const a = clamp(p.x, x, X) - p.x,
        b = clamp(p.y, y, Y) - p.y,
        c = clamp(p.z, z, Z) - p.z;
      const d = Math.hypot(a, b, c);
      if (d < 0.001 || d > 1.65) continue;
      const facing = (n.x * a + n.y * b + n.z * c) / d;
      if (facing < -0.08) continue;
      const spread = Math.min(
        1,
        Math.max(
          Math.min(X - x, Y - y),
          Math.min(Y - y, Z - z),
          Math.min(Z - z, X - x),
        ),
      );
      amount += (0.47 + 0.24 * facing) * Math.exp(-d / (0.14 + 0.32 * spread));
    }
    const shade = Math.min(0.69, amount);
    colors.set([1 - shade, 1 - shade * 0.98, 1 - shade * 0.68], i * 3);
  }
  geo.setAttribute("color", new T.BufferAttribute(colors, 3));
}

const groups = new Map<T.Object3D, string>([
  [floor, "floor"],
  [back, "back"],
  [left, "left"],
]);
for (const [id, g] of sprouts) groups.set(g, "pod" + id);
const batches = new Map<
  string,
  {
    xyz: number[];
    day: number[];
    night: number[];
    indices: number[];
    lookup: Map<string, number>;
  }
>();
scene.updateMatrixWorld(true);
const sun = new V(5, 8, -3).normalize(),
  fill = new V(-4, 2, 5).normalize();
const lamp = new V(-2.05, 5.23, 0.42),
  grow = new V(1.12, 3.24, -1.12);
scene.traverse((o) => {
  if (!(o instanceof T.Mesh)) return;
  const tile = o.parent === floor,
    wall = o.parent === left || o.parent === back;
  if (
    (tile && o.position.y > 0) ||
    (wall && o.geometry.type === "BoxGeometry" && o.scale.y === 6)
  ) {
    o.geometry = tile
      ? new T.BoxGeometry(1, 1, 1, 3, 1, 3)
      : o.parent === left
        ? new T.BoxGeometry(1, 1, 1, 1, 32, 32)
        : new T.BoxGeometry(1, 1, 1, 32, 32, 1);
    bake(o);
  }
  const name =
    o.material === glass ? "glass" : (groups.get(o.parent!) ?? "room");
  if (!batches.has(name))
    batches.set(name, {
      xyz: [],
      day: [],
      night: [],
      indices: [],
      lookup: new Map(),
    });
  const b = batches.get(name)!;
  const g = o.geometry,
    pos = g.attributes.position,
    normal = g.attributes.normal;
  const mat = o.material,
    nm = new T.Matrix3().getNormalMatrix(o.matrixWorld);
  const remap: number[] = [];
  for (let i = 0; i < pos.count; i++) {
    const p = new V().fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld),
      n = new V().fromBufferAttribute(normal, i).applyNormalMatrix(nm);
    const ao = g.attributes.color
      ? new T.Color().fromBufferAttribute(g.attributes.color, i)
      : new T.Color();
    const point = (v: T.Vector3) => {
      const d = v.clone().sub(p);
      return Math.max(0, n.dot(d.clone().normalize())) / (0.42 + d.lengthSq());
    };
    const colors: number[] = [];
    for (const night of [0, 1]) {
      const c = mat.color.clone();
      if (mat === sky) c.set(night ? 0x303966 : 0xa6dafe);
      else if (mat === lights) c.set(night ? 0xffda99 : 0xb4c6e3);
      else if (skyline.includes(mat))
        c.set(
          (night
            ? [0x222852, 0x1d2246, 0x454775]
            : [0x97b4e1, 0x8b9fd0, 0xc2c8eb])[skyline.indexOf(mat)],
        );
      else if (mat.isMeshStandardMaterial) {
        const intensity = new T.Color(
          night ? 0xbdb9ff : 0xfff6ff,
        ).multiplyScalar((night ? 0.47 : 0.57) * (0.88 + 0.12 * n.y));
        intensity.add(
          new T.Color(0xffefd8).multiplyScalar(
            Math.max(0, n.dot(sun)) * (night ? 0.29 : 0.58),
          ),
        );
        intensity.add(
          new T.Color(0xacbcff).multiplyScalar(Math.max(0, n.dot(fill)) * 0.22),
        );
        intensity.add(
          new T.Color(0xffb668).multiplyScalar(
            point(lamp) * (night ? 1.75 : 0.82),
          ),
        );
        intensity.add(
          new T.Color(0xffdfb2).multiplyScalar(
            point(grow) * (night ? 0.85 : 0.52),
          ),
        );
        c.multiply(intensity)
          .multiply(ao)
          .add(mat.emissive.clone().multiplyScalar(mat.emissiveIntensity));
        const low = 1 - T.MathUtils.smoothstep(p.y, -0.6, 2.2),
          far = 1 - T.MathUtils.smoothstep(p.x + p.z, -5, 1);
        c.lerp(
          new T.Color(night ? 0x9686c8 : 0xffd9c9),
          0.125 * low + 0.095 * far,
        );
        c.add(
          new T.Color(0xffd6a6).multiplyScalar(
            (night ? 0.015 : 0.12) *
              (1 -
                T.MathUtils.smoothstep(
                  Math.abs(p.x - 0.38 * p.y + 0.56 * p.z + 0.8),
                  0.08,
                  1.7,
                )) *
              (0.25 + 0.75 * low),
          ),
        );
      }
      colors.push(
        ...c.toArray().map((x: number) => Math.round(255 * Math.min(1, x))),
      );
    }
    const xyz = p.toArray().map((x) => Math.round(x * 5000));
    const hash = xyz.join() + ":" + colors.join();
    if (!b.lookup.has(hash)) {
      b.lookup.set(hash, b.xyz.length / 3);
      b.xyz.push(...xyz);
      b.day.push(...colors.slice(0, 3));
      b.night.push(...colors.slice(3));
    }
    remap.push(b.lookup.get(hash)!);
  }
  for (const j of g.index?.array ?? remap.keys()) b.indices.push(remap[j]);
});
const chunks: Buffer[] = [],
  meta = [];
for (const [name, b] of batches) {
  if (b.xyz.length / 3 > 65535) throw Error(name);
  const anchor = name.startsWith("pod")
    ? sprouts.get(+name.slice(3))!.position
    : new V();
  meta.push({
    name,
    count: b.xyz.length,
    indices: b.indices.length,
    anchor: anchor.toArray(),
  });
  chunks.push(
    Buffer.from(new Int16Array(b.xyz).buffer),
    Buffer.from(new Uint16Array(b.indices).buffer),
    Buffer.from(b.day),
    Buffer.from(b.night),
  );
}
const header = Buffer.from(
  JSON.stringify({
    meta,
    cups: cups.map((c) => c.toArray()),
    targets: [...targets].map(([id, v]) => [id, v.toArray()]),
  }),
);
const packed = gzipSync(
  Buffer.concat([
    Buffer.from(new Uint32Array([header.length]).buffer),
    header,
    Buffer.alloc(header.length % 2),
    ...chunks,
  ]),
  { level: 9 },
);
writeFileSync("client/public/gramarcy/room.bin", packed);
console.log(
  meta.length,
  "batches",
  meta.reduce((n, m) => n + m.indices / 3, 0),
  "triangles",
  packed.length,
  "bytes",
);
