import * as T from "three";
// Built offline by scripts/bake-garden.ts
type XYZ = [number, number, number];
type Header = {
  meta: { name: string; count: number; indices: number; anchor: XYZ }[];
  cups: XYZ[];
  targets: [number, XYZ][];
};
let pending: Promise<ArrayBuffer> | undefined;
export function loadRoom() {
  return (pending ??= fetch("/gramarcy/room.bin")
    .then(async (r) => {
      if (!r.ok || !r.body) throw Error("Could not load garden");
      return new Response(
        r.body.pipeThrough(new DecompressionStream("gzip")),
      ).arrayBuffer();
    })
    .catch((e) => {
      pending = undefined;
      throw e;
    }));
}
export function unpackRoom(scene: T.Scene, buffer: ArrayBuffer) {
  const size = new DataView(buffer).getUint32(0, true);
  const header: Header = JSON.parse(
    new TextDecoder().decode(new Uint8Array(buffer, 4, size)),
  );
  let offset = 4 + size + (size % 2);
  const sprouts = new Map<number, T.Group>();
  const floor = new T.Group(),
    left = new T.Group(),
    back = new T.Group();
  scene.add(left, back, floor);
  const palettes: {
    day: Uint8Array;
    night: Uint8Array;
    color: T.BufferAttribute;
  }[] = [];
  for (const { name, count, indices, anchor } of header.meta) {
    const pod = name.startsWith("pod");
    const xyz = new Int16Array(buffer, offset, count);
    offset += count * 2;
    const index = new Uint16Array(buffer, offset, indices);
    offset += indices * 2;
    const day = new Uint8Array(buffer, offset, count);
    offset += count;
    const night = new Uint8Array(buffer, offset, count);
    offset += count;
    const geometry = new T.BufferGeometry();
    const positions = Float32Array.from(
      xyz,
      (v, i) => v / 5000 - anchor[i % 3],
    );
    geometry.setAttribute("position", new T.BufferAttribute(positions, 3));
    geometry.setIndex(new T.BufferAttribute(index, 1));
    const color = new T.BufferAttribute(new Uint8Array(count), 3, true);
    geometry.setAttribute("color", color);
    palettes.push({ day, night, color });
    const glass = name === "glass";
    const mesh = new T.Mesh(
      geometry,
      new T.MeshBasicMaterial({
        vertexColors: true,
        side: pod ? T.DoubleSide : T.FrontSide,
        transparent: glass,
        opacity: glass ? 0.24 : 1,
        depthWrite: !glass,
      }),
    );
    if (pod) {
      const group = new T.Group();
      group.position.set(...anchor);
      group.add(mesh);
      scene.add(group);
      sprouts.set(Number(name.slice(3)), group);
    } else
      (name === "floor"
        ? floor
        : name === "left"
          ? left
          : name === "back"
            ? back
            : scene
      ).add(mesh);
  }
  let previous = -1;
  function palette(night: number) {
    const step = Math.round(night * 32);
    if (step === previous) return;
    previous = step;
    for (const { day, night: dark, color } of palettes) {
      if (step === 0 || step === 32) color.array.set(step ? dark : day);
      else
        for (let i = 0; i < day.length; i++)
          color.array[i] = Math.round(
            day[i] + ((dark[i] - day[i]) * step) / 32,
          );
      color.needsUpdate = true;
    }
  }
  return {
    floor,
    left,
    back,
    sprouts,
    palette,
    cups: header.cups.map((p) => new T.Vector3(...p)),
    targets: new Map(
      header.targets.map(([id, p]) => [id, new T.Vector3(...p)]),
    ),
  };
}
