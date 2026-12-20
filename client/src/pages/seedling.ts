import * as T from "three";

// A cotyledon pair and the first emerging true leaves, in local cup coordinates.
type Profile = {
  stem: number;
  green: number;
  light: number;
  height: number;
  length: number;
  breadth: number;
  heart?: number;
  ripple?: number;
  lobes?: number;
  angle: number;
};
const profiles: Record<string, Profile> = {
  "Green Tatsoi": {
    stem: 0xbfd46b,
    green: 0x398742,
    light: 0x8acd52,
    height: 0.087,
    length: 0.136,
    breadth: 0.076,
    heart: 0.58,
    angle: 0.29,
  },
  "Green Mustard": {
    stem: 0xc5da6b,
    green: 0x79b22a,
    light: 0xb3da44,
    height: 0.126,
    length: 0.148,
    breadth: 0.071,
    heart: 0.47,
    ripple: 0.13,
    angle: 0.48,
  },
  Arugula: {
    stem: 0xb5c762,
    green: 0x4b983d,
    light: 0x98d149,
    height: 0.105,
    length: 0.127,
    breadth: 0.055,
    heart: 0.75,
    lobes: 0.23,
    angle: 0.38,
  },
  Cilantro: {
    stem: 0xa7c95e,
    green: 0x38924c,
    light: 0x8bc83e,
    height: 0.135,
    length: 0.154,
    breadth: 0.026,
    lobes: 0.32,
    angle: 0.69,
  },
  "Swiss Chard": {
    stem: 0xf15472,
    green: 0x548b37,
    light: 0xa3c84b,
    height: 0.142,
    length: 0.177,
    breadth: 0.034,
    angle: 0.41,
  },
  "Muir Lettuce": {
    stem: 0xd1e992,
    green: 0x8abd37,
    light: 0xc1e667,
    height: 0.062,
    length: 0.145,
    breadth: 0.057,
    ripple: 0.14,
    angle: 0.51,
  },
  "Green Bok Choy": {
    stem: 0xdbeab7,
    green: 0x50973d,
    light: 0x9bcf49,
    height: 0.106,
    length: 0.146,
    breadth: 0.073,
    heart: 0.42,
    angle: 0.38,
  },
  "Purple Bok Choy": {
    stem: 0xd2a2c2,
    green: 0x733573,
    light: 0xab668d,
    height: 0.1,
    length: 0.141,
    breadth: 0.075,
    heart: 0.48,
    angle: 0.45,
  },
};
const V = T.Vector3;
export function seedling(root: T.Group, name: string, id: number) {
  const materials = new Map<number, T.MeshStandardMaterial>();
  function paint(color: number) {
    if (!materials.has(color))
      materials.set(
        color,
        new T.MeshStandardMaterial({
          color,
          side: T.DoubleSide,
          roughness: 0.82,
          emissive: color,
          emissiveIntensity: 0.16,
        }),
      );
    return materials.get(color)!;
  }
  function thread(points: T.Vector3[], radius: number, color: number) {
    root.add(
      new T.Mesh(
        new T.TubeGeometry(
          new T.CatmullRomCurve3(points),
          7,
          radius,
          4,
          false,
        ),
        paint(color),
      ),
    );
  }
  const variant = Math.sin(id * 4.94 + 1.1);
  root.rotation.y = variant * 0.34;
  root.scale.multiplyScalar(1 + variant * 0.066);
  if (name === "Chives") {
    for (let i = 0; i < 6; i++) {
      const x = (i - 2.5) * 0.019,
        z = 0.018 * Math.sin(i * 4),
        h = 0.207 + 0.071 * Math.cos(i * 2.32);
      thread(
        [
          new V(x, 0, z),
          new V(x * 1.35, h * 0.52, z * 1.8),
          new V(x * 2.1, h, z * 2.7),
          new V(x * 2.7, h - (i % 2 ? 0.045 : 0.005), z * 3),
        ],
        0.007,
        i % 2 ? 0x82be44 : 0x458a3f,
      );
    }
    return;
  }
  const p = profiles[name];
  if (!p) return;
  const chard = name === "Swiss Chard",
    herb = name === "Cilantro",
    bok = name.includes("Bok Choy");
  function leaf(
    base: T.Vector3,
    azimuth: number,
    tilt: number,
    length: number,
    width: number,
    young: boolean,
    color: number,
  ) {
    const forward = new V(Math.cos(azimuth), 0, Math.sin(azimuth));
    const side = new V(-forward.z, 0, forward.x);
    const points: number[] = [],
      triangles: number[] = [],
      vein: T.Vector3[] = [];
    const rows = 10,
      cols = 4;
    for (let i = 0; i <= rows; i++) {
      const t = i / rows;
      const mid = base
        .clone()
        .addScaledVector(forward, length * t * Math.cos(tilt));
      mid.y += length * (Math.sin(tilt) * t + 0.11 * Math.sin(Math.PI * t));
      vein.push(mid.clone().add(new V(0, 0.001, 0)));
      const blade =
        width * Math.pow(Math.sin(Math.PI * t), 0.62) * (0.58 + 0.77 * t);
      for (let j = 0; j <= cols; j++) {
        const s = (j / cols) * 2 - 1;
        const edge = young
          ? 1 +
            (p.ripple ?? 0) * Math.sin(31 * t) +
            (p.lobes ?? 0) * Math.sin(17 * t)
          : 1;
        const point = mid.clone().addScaledVector(side, blade * s * edge);
        const notch = young ? 0 : (p.heart ?? 0) * Math.pow(t, 6) * (1 - s * s);
        point.addScaledVector(forward, -notch * width * 0.51);
        point.y +=
          blade *
          (s * s * 0.19 +
            s * 0.43 +
            (young ? (p.ripple ?? 0) * s * s * Math.cos(31 * t) : 0));
        points.push(point.x, point.y, point.z);
        if (i && j) {
          const a = i * (cols + 1) + j;
          triangles.push(a - cols - 2, a - cols - 1, a, a - cols - 2, a, a - 1);
        }
      }
    }
    const geometry = new T.BufferGeometry();
    geometry.setAttribute("position", new T.Float32BufferAttribute(points, 3));
    geometry.setIndex(triangles);
    geometry.computeVertexNormals();
    root.add(new T.Mesh(geometry, paint(color)));
    thread(vein.slice(0, 8), chard ? 0.0029 : 0.0018, p.stem);
  }
  const count = herb ? 3 : name === "Arugula" ? 2 : 1;
  for (let n = 0; n < count; n++) {
    const x = (n - (count - 1) / 2) * 0.047;
    const top = new V(
      x * 1.5 + 0.012 * variant,
      p.height * (1 - 0.16 * n),
      0.016 * n,
    );
    thread(
      [
        new V(x, -0.01, 0.01 * n),
        new V(x * 1.2, p.height * 0.5, 0.007 * n),
        top,
      ],
      bok ? 0.014 : chard ? 0.011 : 0.007,
      p.stem,
    );
    const spin = n * 1.37;
    leaf(top, spin, p.angle, p.length, p.breadth, false, p.light);
    leaf(
      top,
      spin + Math.PI,
      p.angle + 0.115 * variant,
      p.length * 0.92,
      p.breadth * 0.95,
      false,
      p.green,
    );
    if (!n) {
      leaf(
        top,
        spin - 1.07,
        1.05,
        p.length * (herb ? 0.49 : 0.87),
        herb ? 0.036 : 0.047,
        true,
        p.green,
      );
      if (bok || name === "Muir Lettuce" || name === "Green Tatsoi")
        leaf(top, spin + 2.22, 1.23, 0.102, 0.043, true, p.light);
    }
  }
}
