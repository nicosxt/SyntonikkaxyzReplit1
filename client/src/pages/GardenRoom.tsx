import { useEffect, useRef, useState } from "react";
import * as T from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import {
  Plus,
  Minus,
  RotateCcw,
  Rotate3D,
  Maximize2,
  Minimize2,
  Tags,
} from "lucide-react";
import { gardenLife } from "./gardenLife";
import { loadRoom, unpackRoom } from "./roomLighting";

type Plant = {
  id: number;
  name: string;
  site: string;
  plant: number;
  sown: number;
  seed?: { site: string };
};
type Props = {
  grid: boolean;
  plants: Plant[];
  date: number;
  selected: number;
  pick: { serial: number; instant: boolean };
  night: number;
  warmth: number;
  select: (id: number) => void;
  dismiss: () => void;
};
const V = T.Vector3;
function build(
  buffer: ArrayBuffer,
  host: HTMLDivElement,
  props: { current: Props },
) {
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(1.5, window.devicePixelRatio));
  const canvas = renderer.domElement;
  canvas.setAttribute(
    "aria-label",
    "3D garden. Drag to rotate, pinch or scroll to zoom, click a plant to inspect it or the floor to call the cat.",
  );
  const stage = host.closest<HTMLElement>(".gg")!;
  canvas.className = "gg-canvas";
  host.prepend(canvas);
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-4.45, 4.45, 4.45, -4.45, 0.05, 80);
  const controls = new OrbitControls(camera, canvas);
  controls.target.set(0, 2.95, 0);
  camera.position.set(9, 7.8, 11);
  controls.minZoom = 0.67;
  controls.maxZoom = 5;
  controls.maxPolarAngle = Math.PI * 0.495;
  controls.zoomToCursor = true;
  controls.screenSpacePanning = true;
  controls.update();
  controls.saveState();
  const { floor, left, back, sprouts, palette, cups, targets } = unpackRoom(
    scene,
    buffer,
  );
  const group = (x = 0, y = 0, z = 0, parent: T.Object3D = scene) => {
    const o = new T.Group();
    o.position.set(x, y, z);
    parent.add(o);
    return o;
  };
  function mesh(
    g: T.BufferGeometry,
    c: T.Material,
    x: number,
    y: number,
    z: number,
    parent: T.Object3D = scene,
  ) {
    const o = new T.Mesh(g, c);
    o.position.set(x, y, z);
    parent.add(o);
    return o;
  }
  const shadowCanvas = document.createElement("canvas");
  shadowCanvas.width = shadowCanvas.height = 128;
  const ctx = shadowCanvas.getContext("2d")!,
    grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, "#38204899");
  grad.addColorStop(0.45, "#56304b55");
  grad.addColorStop(1, "#59394d00");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const soft = new T.CanvasTexture(shadowCanvas);
  const shade = new T.MeshBasicMaterial({
    map: soft,
    transparent: true,
    depthWrite: false,
  });
  function shadow(
    x: number,
    y: number,
    z: number,
    w: number,
    d: number,
    p: T.Object3D = scene,
  ) {
    const s = mesh(new T.PlaneGeometry(w, d), shade, x, y + 0.007, z, p);
    s.rotation.x = -Math.PI / 2;
  }
  const glowCanvas = shadowCanvas.cloneNode() as HTMLCanvasElement;
  const glowCtx = glowCanvas.getContext("2d")!,
    light = glowCtx.createRadialGradient(64, 64, 0, 64, 64, 64);
  light.addColorStop(0, "#ffffff");
  light.addColorStop(0.5, "#ffffff55");
  light.addColorStop(1, "#ffffff00");
  glowCtx.fillStyle = light;
  glowCtx.fillRect(0, 0, 128, 128);
  const glowMap = new T.CanvasTexture(glowCanvas);
  const halo = new T.Sprite(
    new T.SpriteMaterial({
      map: glowMap,
      transparent: true,
      opacity: 0.45,
      color: 0xffc97a,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  halo.position.set(-2, 5.14, 0.6);
  halo.scale.setScalar(2);
  scene.add(halo);
  shadow(-2.13, 0.019, 1.09, 3, 4);
  shadow(1.04, 0.37, -2.05, 3.8, 1.85);
  shadow(-0.63, 0.37, -1.78, 0.66, 0.64);
  const pot = group(2.62, 0.37, -1.83);
  shadow(0, 0, 0, 1.08, 0.98, pot);
  const cat = group(0.59, 0.02, 1.59);
  cat.rotation.y = 0.98;
  shadow(0, 0, -0.04, 1.26, 1.57, cat);
  // Animation-only frames don't have to read layout or reproject 30 labels.
  const drawMotion = () => renderer.render(scene, view);
  const life = gardenLife(cat, pot, drawMotion);
  function nudge(id: number) {
    const plant = sprouts.get(id);
    if (plant && props.current.plants.some((p) => p.id === id && !p.seed))
      life.shake(plant);
  }
  const ray = new T.Raycaster();
  let walkFrame = 0;
  function walkToFloor(e: PointerEvent) {
    const b = canvas.getBoundingClientRect();
    ray.setFromCamera(
      new T.Vector2(
        (2 * (e.clientX - b.left)) / b.width - 1,
        1 - (2 * (e.clientY - b.top)) / b.height,
      ),
      view,
    );
    const hit = ray
      .intersectObjects(scene.children, true)
      .find(({ object }) => {
        for (let o: T.Object3D | null = object; o; o = o.parent)
          if (!o.visible) return false;
        return (
          object instanceof T.Mesh &&
          object.material !== shade &&
          object !== ring
        );
      });
    for (
      let node: T.Object3D | null = hit?.object ?? null;
      node;
      node = node.parent
    ) {
      if (node === pot) {
        props.current.dismiss();
        life.shake(pot);
        return;
      }
      if (node === cat) {
        props.current.dismiss();
        life.pet();
        return;
      }
      for (const [id, plant] of Array.from(sprouts))
        if (node === plant) {
          nudge(id);
          props.current.select(id);
          return;
        }
    }
    props.current.dismiss();
    if (!hit || hit.object.parent !== floor) return;
    // Stay clear of the fridge, the raised sill and the edges of the tile.
    const to = new V(
      T.MathUtils.clamp(hit.point.x, -0.74, 2.59),
      0.02,
      T.MathUtils.clamp(hit.point.z, -0.88, 2.27),
    );
    const from = cat.position.clone(),
      distance = from.distanceTo(to);
    if (distance < 0.045) return;
    cancelAnimationFrame(walkFrame);
    const start = performance.now(),
      duration = Math.max(350, distance * 535);
    const yaw = cat.rotation.y,
      angle = Math.atan2(to.x - from.x, to.z - from.z) - yaw;
    const turn = Math.atan2(Math.sin(angle), Math.cos(angle));
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    function step(now: number) {
      const t = reduce ? duration + 510 : now - start;
      const progress = T.MathUtils.clamp((t - 220) / duration, 0, 1);
      const rise = T.MathUtils.smoothstep(t, 0, 220);
      const lie = T.MathUtils.smoothstep(t, duration + 220, duration + 510);
      cat.rotation.y = yaw + turn * rise;
      cat.position.lerpVectors(from, to, progress);
      life.pose(rise - lie);
      if (cat.visible) drawMotion();
      if (lie < 1) walkFrame = requestAnimationFrame(step);
    }
    walkFrame = requestAnimationFrame(step);
  }
  const mask = document.createElement("canvas");
  mask.width = mask.height = 256;
  const pen = mask.getContext("2d")!;
  const fade = pen.createRadialGradient(128, 128, 0, 128, 128, 128);
  for (const [at, alpha] of [
    [0, 0],
    [0.3, 0.025],
    [0.54, 0.1],
    [0.63, 0.24],
    [0.646, 0.98],
    [0.68, 1],
    [0.694, 0.34],
    [0.78, 0.11],
    [1, 0],
  ]) {
    fade.addColorStop(at, `rgba(255,255,255,${alpha})`);
  }
  pen.fillStyle = fade;
  pen.fillRect(0, 0, 256, 256);
  const haloTexture = new T.CanvasTexture(mask);
  const highlight = new T.MeshBasicMaterial({
    map: haloTexture,
    depthTest: false,
    depthWrite: false,
    transparent: true,
  });
  const ring = mesh(new T.PlaneGeometry(0.5, 0.5), highlight, 0, 0, 0);
  ring.renderOrder = 100;
  const ndc = new V();
  const view = camera.clone(),
    front = new V(1.04, 2.81, 12),
    straight = new T.Quaternion();
  let mix = 0,
    frame = 0;
  const viewport = host.parentElement!;
  const gestureEvents = new AbortController();
  const pointers = new Map<number, T.Vector2>();
  const origin = new V(1.04, 2.81, 12);
  let magnification = 1,
    dragged = false;
  const startPoint = new T.Vector2();
  function pixelsPerUnit() {
    return (
      Math.min(host.clientWidth / 2.86, host.clientHeight / 5.36) *
      magnification
    );
  }
  function moveGrid(factor: number, at: T.Vector2, delta = new T.Vector2()) {
    const bounds = viewport.getBoundingClientRect();
    const before = pixelsPerUnit();
    magnification = T.MathUtils.clamp(magnification * factor, 0.8, 5);
    const after = pixelsPerUnit();
    front.x +=
      (at.x - bounds.left - bounds.width / 2) * (1 / before - 1 / after) -
      delta.x / before;
    front.y -=
      (at.y - bounds.top - bounds.height / 2) * (1 / before - 1 / after) -
      delta.y / before;
    front.x = T.MathUtils.clamp(front.x, -0.18, 2.26);
    front.y = T.MathUtils.clamp(front.y, 0.44, 5.04);
    schedule();
  }
  const eventOptions = { signal: gestureEvents.signal, capture: true };
  viewport.addEventListener(
    "wheel",
    (e) => {
      if (!props.current.grid) return;
      e.preventDefault();
      const speed = e.deltaMode ? 16 : 1;
      moveGrid(
        Math.exp(-e.deltaY * speed * (e.ctrlKey ? 0.009 : 0.002)),
        new T.Vector2(e.clientX, e.clientY),
        new T.Vector2(-e.deltaX, 0),
      );
    },
    { ...eventOptions, passive: false },
  );
  viewport.addEventListener(
    "pointerdown",
    (e) => {
      if (
        !props.current.grid ||
        e.button !== 0 ||
        (e.target as Element).closest(".gg-tools")
      )
        return;
      const pt = new T.Vector2(e.clientX, e.clientY);
      if (!pointers.size) {
        dragged = false;
        startPoint.copy(pt);
      } else dragged = true;
      pointers.set(e.pointerId, pt);
      (e.target as Element).setPointerCapture(e.pointerId);
    },
    eventOptions,
  );
  viewport.addEventListener(
    "pointermove",
    (e) => {
      const old = pointers.get(e.pointerId);
      if (!old) return;
      const next = new T.Vector2(e.clientX, e.clientY);
      if (!dragged && next.distanceTo(startPoint) < 5) return;
      dragged = true;
      const other = Array.from(pointers.values()).find((p) => p !== old);
      const anchor = next.clone(),
        delta = next.clone().sub(old);
      let ratio = 1;
      if (other) {
        anchor.lerp(other, 0.5);
        delta.multiplyScalar(0.5);
        ratio =
          Math.max(1, next.distanceTo(other)) /
          Math.max(1, old.distanceTo(other));
      }
      old.copy(next);
      moveGrid(ratio, anchor, delta);
    },
    eventOptions,
  );
  const release = (e: PointerEvent) => pointers.delete(e.pointerId);
  viewport.addEventListener("pointerup", release, eventOptions);
  viewport.addEventListener("pointercancel", release, eventOptions);
  viewport.addEventListener(
    "click",
    (e) => {
      if (props.current.grid && !dragged && mix === 1) {
        const el = e.target as Element;
        if (el.closest(".gg-tools")) return;
        const label = el.closest<HTMLElement>("[data-pod]");
        if (label) nudge(Number(label.dataset.pod));
        else {
          const b = canvas.getBoundingClientRect();
          ray.setFromCamera(
            new T.Vector2(
              (2 * (e.clientX - b.left)) / b.width - 1,
              1 - (2 * (e.clientY - b.top)) / b.height,
            ),
            view,
          );
          const hit = ray.intersectObjects(
            [pot, ...Array.from(sprouts.values())],
            true,
          )[0];
          for (
            let node: T.Object3D | null = hit?.object ?? null;
            node;
            node = node.parent
          ) {
            if (node === pot) {
              life.shake(pot);
              return;
            }
            for (const [id, plant] of Array.from(sprouts))
              if (node === plant) {
                nudge(id);
                if (plant.visible) props.current.select(id);
                return;
              }
          }
        }
      }
      if (
        props.current.grid &&
        dragged &&
        e.detail &&
        (e.target as Element).closest(".gg-map")
      ) {
        e.stopPropagation();
        e.preventDefault();
      }
    },
    eventOptions,
  );
  let flight = 0,
    reveal = 0,
    amount = 1;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  function stopFlight() {
    cancelAnimationFrame(flight);
    flight = 0;
  }
  controls.addEventListener("start", stopFlight);
  function pop(instant = false) {
    cancelAnimationFrame(reveal);
    const start = performance.now();
    function tick() {
      const t =
        instant || reduced.matches
          ? 1
          : Math.min(1, (performance.now() - start) / 780);
      amount = 1 - (1 - t) ** 3;
      highlight.opacity = Math.min(1, amount * 1.4);
      if (!flight) render();
      if (t < 1) reveal = requestAnimationFrame(tick);
    }
    tick();
  }
  function inspect(id: number, instant: boolean) {
    const home = id < 0;
    const dest = home ? controls.target0 : targets.get(id);
    if (!dest || (!home && !sprouts.get(id)?.visible)) return;
    if (home) {
      cancelAnimationFrame(reveal);
      if (
        camera.position.distanceToSquared(controls.position0) < 1e-9 &&
        controls.target.distanceToSquared(controls.target0) < 1e-9 &&
        Math.abs(camera.zoom - controls.zoom0) < 1e-6
      ) {
        render();
        return;
      }
    }
    stopFlight();
    const start = performance.now(),
      from = controls.target.clone(),
      zoom = camera.zoom;
    const offset = camera.position.clone().sub(from);
    const seed = props.current.plants.find((p) => p.id === id)?.seed;
    const normal = home
      ? controls.position0.clone().sub(controls.target0)
      : seed
        ? new V(0.25, 0.93, 1)
        : new V((1 - (id % 3)) * 0.27, 0.42, 1);
    normal.setLength(offset.length());
    const goal = home ? controls.zoom0 : seed ? 3.55 : 4.2;
    function tick() {
      const t =
        instant || reduced.matches || mix === 1
          ? 1
          : Math.min(1, (performance.now() - start) / 1260);
      const u = t * t * t * (10 + t * (6 * t - 15));
      controls.target.lerpVectors(from, dest!, u);
      camera.position
        .lerpVectors(offset, normal, u)
        .setLength(offset.length())
        .add(controls.target);
      camera.zoom = zoom * Math.pow(goal / zoom, u);
      camera.lookAt(controls.target);
      if (t < 1) flight = requestAnimationFrame(tick);
      else {
        flight = 0;
        controls.update();
      }
      render();
    }
    tick();
    if (!mix && !home) pop(instant);
  }
  function focus(grid: boolean) {
    pointers.clear();
    if (grid) {
      stopFlight();
      magnification = 1;
      front.copy(origin);
    }
    cancelAnimationFrame(frame);
    const start = performance.now(),
      from = mix,
      end = grid ? 1 : 0;
    controls.enabled = !grid;
    function step() {
      const t = matchMedia("(prefers-reduced-motion: reduce)").matches
        ? 1
        : Math.min(1, (performance.now() - start) / 1260);
      mix = from + (end - from) * t * t * (3 - 2 * t);
      render();
      if (t < 1) frame = requestAnimationFrame(step);
      else if (!grid && props.current.selected >= 0) pop();
    }
    if (from !== end) step();
  }
  // Mesh coordinates are local to each pod's root. Keep the cup and soil fixed.
  let growthFrame = 0;
  let shownDate: number | undefined;
  function updateGrowth(date: number, plants: Plant[]) {
    if (shownDate === date) return;
    const animate = shownDate !== undefined && !reduced.matches;
    shownDate = date;
    cancelAnimationFrame(growthFrame);
    const changes: { plant: T.Group; from: number; to: number }[] = [];
    for (const p of plants) {
      const plant = sprouts.get(p.id);
      if (!plant) continue;
      const age = (date - p.sown) / 86400000;
      plant.visible = age >= 0;
      if (p.seed || !plant.visible) continue;
      // Illustrate the first week, without extrapolating past the recorded size.
      const to = 0.08 + 0.92 * Math.min(1, age / 7);
      if (animate && plant.scale.x !== to)
        changes.push({ plant, from: plant.scale.x, to });
      else plant.scale.setScalar(to);
    }
    if (!changes.length) return;
    const start = performance.now();
    function tick(now: number) {
      const t = T.MathUtils.clamp((now - start) / 720, 0, 1);
      const amount = 1 - (1 - t) ** 3;
      for (const { plant, from, to } of changes)
        plant.scale.setScalar(T.MathUtils.lerp(from, to, amount));
      drawMotion();
      if (t < 1) growthFrame = requestAnimationFrame(tick);
    }
    growthFrame = requestAnimationFrame(tick);
  }
  function render() {
    const { night, selected, date, plants } = props.current;
    host.classList.toggle("gg-closeup", camera.zoom > 1.55 && mix === 0);
    camera.updateMatrixWorld();
    palette(night);
    updateGrowth(date, plants);
    ring.visible = !!sprouts.get(selected)?.visible;
    if (ring.visible) {
      ring.position.copy(targets.get(selected)!);
      ring.quaternion.copy(camera.quaternion);
      ring.scale.setScalar(amount * Math.max(0.85, 1 / camera.zoom));
    }
    ring.visible = ring.visible && mix === 0;
    const aspect = host.clientWidth / Math.max(1, host.clientHeight);
    const half = T.MathUtils.lerp(
      Math.max(4.45, 4.45 / aspect) / camera.zoom,
      Math.max(2.68, 1.43 / aspect) / magnification,
      mix,
    );
    // The grid cell is a framing guide, not a clipping rectangle.
    const bounds = host.getBoundingClientRect(),
      full = stage.getBoundingClientRect();
    const width = props.current.grid ? bounds.width : full.width;
    const height = props.current.grid ? bounds.height : full.height;
    const dx = props.current.grid ? 0 : bounds.left - full.left;
    const dy = props.current.grid ? 0 : bounds.top - full.top;
    const units = (2 * half) / bounds.height;
    const px = dx + bounds.width / 2,
      py = dy + bounds.height / 2;
    canvas.style.left = -dx + "px";
    canvas.style.top = -dy + "px";
    canvas.style.width = width + "px";
    canvas.style.height = height + "px";
    if (
      canvas.width !== Math.floor(width * renderer.getPixelRatio()) ||
      canvas.height !== Math.floor(height * renderer.getPixelRatio())
    )
      renderer.setSize(width, height, false);
    view.left = -px * units;
    view.right = (width - px) * units;
    view.top = py * units;
    view.bottom = (py - height) * units;
    camera.left = view.left * camera.zoom;
    camera.right = view.right * camera.zoom;
    camera.top = view.top * camera.zoom;
    camera.bottom = view.bottom * camera.zoom;
    camera.updateProjectionMatrix();
    view.position.copy(camera.position).lerp(front, mix);
    view.quaternion.copy(camera.quaternion).slerp(straight, mix);
    view.updateProjectionMatrix();
    left.visible = view.position.x > -2.9;
    back.visible = view.position.z > -2.7;
    cat.visible = mix < 0.94;
    renderer.render(scene, view);
    // Project each physical cup instead of estimating row positions from the viewport.
    if (mix === 1) {
      const map = host.parentElement?.querySelector<HTMLElement>(".gg-map");
      if (!map) return;
      const scale = host.clientHeight / (2 * half);
      map.style.setProperty("--unit3d", scale + "px");
      map.querySelectorAll<HTMLElement>("[data-pod]").forEach((el) => {
        const id = Number(el.dataset.pod);
        ndc.copy(cups[id]).project(view);
        el.style.left = (1 + ndc.x) * 50 + "%";
        el.style.top = (1 - ndc.y) * 50 + "%";
      });
      map.querySelectorAll<HTMLElement>("[data-row]").forEach((el) => {
        ndc.copy(cups[Number(el.dataset.row) * 3]);
        ndc.x = -0.235;
        ndc.project(view);
        el.style.left = (1 + ndc.x) * 50 + "%";
        el.style.top = (1 - ndc.y) * 50 + "%";
      });
      map.dataset.ready = "true";
    }
  }
  let queued = 0;
  function schedule() {
    if (!queued)
      queued = requestAnimationFrame(() => {
        queued = 0;
        render();
      });
  }
  const observer = new ResizeObserver(schedule);
  observer.observe(host);
  observer.observe(stage);
  controls.addEventListener("change", schedule);
  function nearest(e: PointerEvent) {
    if (props.current.grid) return;
    const b = canvas.getBoundingClientRect();
    let best = Math.max(12, Math.min(32, b.width * camera.zoom * 0.024)),
      hit: number | undefined;
    for (const [id, pos] of Array.from(targets)) {
      if (!sprouts.get(id)?.visible) continue;
      ndc.copy(pos).project(view);
      const d = Math.hypot(
        e.clientX - b.left - ((1 + ndc.x) * b.width) / 2,
        e.clientY - b.top - ((1 - ndc.y) * b.height) / 2,
      );
      if (d < best) {
        best = d;
        hit = id;
      }
    }
    return hit;
  }
  let down: PointerEvent | undefined;
  canvas.onpointerdown = (e) => {
    down = e.isPrimary && e.button === 0 ? e : undefined;
  };
  canvas.onpointermove = (e) => {
    if (
      down &&
      Math.hypot(e.clientX - down.clientX, e.clientY - down.clientY) > 5
    )
      down = undefined;
    if (e.buttons || e.pointerType !== "mouse") return;
    const id = nearest(e);
    canvas.style.cursor = id === undefined ? "grab" : "pointer";
  };
  canvas.onpointercancel = () => {
    down = undefined;
  };
  canvas.onpointerup = (e) => {
    if (
      down &&
      !props.current.grid &&
      mix === 0 &&
      Math.hypot(e.clientX - down.clientX, e.clientY - down.clientY) <= 5
    ) {
      const id = nearest(e);
      if (id !== undefined) {
        nudge(id);
        props.current.select(id);
      } else walkToFloor(e);
    }
    down = undefined;
  };
  return {
    render,
    focus,
    inspect,
    pop,
    zoom: (factor: number) => {
      stopFlight();
      if (props.current.grid) {
        if (!factor) {
          front.copy(origin);
          magnification = 1;
          render();
          return;
        }
        const b = viewport.getBoundingClientRect();
        moveGrid(
          factor,
          new T.Vector2(b.left + b.width / 2, b.top + b.height / 2),
        );
        return;
      }
      if (!factor) {
        if (props.current.selected >= 0) props.current.dismiss();
        else inspect(-1, false);
        return;
      }
      camera.zoom = T.MathUtils.clamp(
        camera.zoom * factor,
        controls.minZoom,
        controls.maxZoom,
      );
      camera.updateProjectionMatrix();
      controls.update();
      render();
    },
    dispose: () => {
      cancelAnimationFrame(growthFrame);
      life.dispose();
      stopFlight();
      cancelAnimationFrame(reveal);
      haloTexture.dispose();
      controls.removeEventListener("start", stopFlight);
      cancelAnimationFrame(queued);
      gestureEvents.abort();
      cancelAnimationFrame(frame);
      cancelAnimationFrame(walkFrame);
      observer.disconnect();
      controls.dispose();

      const assets = new Set<T.BufferGeometry | T.Material>();
      scene.traverse((o) => {
        if (o instanceof T.Mesh || o instanceof T.Sprite) {
          assets.add(o.geometry);
          assets.add(o.material);
        }
      });
      assets.forEach((a) => a.dispose());
      soft.dispose();
      glowMap.dispose();
      renderer.dispose();
      canvas.remove();
    },
  };
}

export default function GardenRoom(props: Props) {
  const ref = useRef<HTMLDivElement>(null),
    latest = useRef(props),
    room = useRef<ReturnType<typeof build>>();
  latest.current = props;
  useEffect(() => {
    let cancelled = false;
    loadRoom().then((buffer) => {
      if (cancelled) return;
      const model = build(buffer, ref.current!, latest);
      room.current = model;
      model.render();
      if (latest.current.grid) model.focus(true);
      else if (latest.current.pick.serial)
        model.inspect(latest.current.selected, latest.current.pick.instant);
      else model.pop();
    });
    return () => {
      cancelled = true;
      room.current?.dispose();
      room.current = undefined;
    };
  }, []);
  useEffect(
    () => room.current?.render(),
    [props.selected, props.date, props.night],
  );
  useEffect(() => {
    if (props.pick.serial)
      room.current?.inspect(props.selected, props.pick.instant);
  }, [props.pick]);
  useEffect(() => room.current?.focus(props.grid), [props.grid]);
  const [expanded, expand] = useState(false);
  useEffect(() => {
    expand(false);
  }, [props.grid]);
  const [labels, showLabels] = useState(true);
  useEffect(() => {
    const stage = ref.current!.closest(".gg")!;
    stage.classList.toggle("gg-expanded", expanded);
    stage.classList.toggle("gg-bare", !labels && props.grid);
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") expand(false);
    };
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [expanded, labels, props.grid]);
  return (
    <div className="gg-room" ref={ref}>
      <div className="gg-tools">
        {props.grid && (
          <button
            aria-label={labels ? "Hide pod labels" : "Show pod labels"}
            title="Toggle pod labels"
            aria-pressed={labels}
            onClick={() => showLabels(!labels)}
          >
            <Tags size={16} />
          </button>
        )}
        <button
          aria-label={expanded ? "Show plant details" : "Full screen garden"}
          title={expanded ? "Show plant details" : "Full screen garden"}
          onClick={() => expand(!expanded)}
        >
          {expanded ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
        </button>
        <button
          aria-label="Reset view"
          title="Reset view"
          onClick={() => room.current?.zoom(0)}
        >
          <RotateCcw size={16} />
        </button>
        <button aria-label="Zoom out" onClick={() => room.current?.zoom(0.8)}>
          <Minus size={17} />
        </button>
        <button aria-label="Zoom in" onClick={() => room.current?.zoom(1.25)}>
          <Plus size={17} />
        </button>
      </div>
      <span className="gg-hint">
        <Rotate3D size={15} /> Drag to rotate
      </span>
    </div>
  );
}
