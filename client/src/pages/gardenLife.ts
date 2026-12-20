import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";

// Maine Coon by vinish.dev, CC BY 4.0. Potted Houseplant by tevy, CC0.
export function gardenLife(cat: T.Group, pot: T.Group, draw: () => void) {
  const dir = "/gramarcy/";
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  let disposed = false,
    timer = 0,
    last = performance.now(),
    walking = 0,
    curious = 0;
  let mixer: T.AnimationMixer | undefined,
    sit: T.AnimationAction | undefined,
    walk: T.AnimationAction | undefined;
  let head: T.Object3D | undefined,
    ear: T.Object3D | undefined,
    tail: T.Object3D | undefined;
  const sway = { value: 0 };
  const loaded: T.Object3D[] = [];
  function disposeModel(root: T.Object3D) {
    const textures = new Set<T.Texture>();
    root.traverse((o) => {
      if (o instanceof T.SkinnedMesh) o.skeleton.dispose();
      if (o instanceof T.Mesh)
        for (const value of Object.values(o.material))
          if (value instanceof T.Texture) textures.add(value);
    });
    textures.forEach((t) => t.dispose());
  }
  function attach(o: T.Object3D, parent: T.Group) {
    if (disposed) {
      disposeModel(o);
      return false;
    }
    loaded.push(o);
    parent.add(o);
    o.traverse((m) => {
      if (m instanceof T.Mesh) {
        const src = m.material;
        m.material = new T.MeshBasicMaterial({
          name: src.name,
          color: src.color,
          map: src.map,
          vertexColors: src.vertexColors,
          side: src.side,
          alphaTest: src.alphaTest,
          transparent: src.transparent,
          opacity: src.opacity,
        });
        src.dispose();
      }
    });
    return true;
  }
  const bases = new Map<T.Object3D, T.Quaternion>();
  function animate(now: number) {
    if (!mixer || !sit || !walk) return;
    const dt = Math.min(0.08, (now - last) / 1000);
    last = now;
    bases.forEach((q, o) => o.quaternion.copy(q));
    sit.setEffectiveWeight(1 - walking);
    walk.setEffectiveWeight(walking);
    mixer.update(dt);
    const phase = now / 1000;
    for (const part of [head, ear, tail])
      if (part) {
        if (!bases.has(part)) bases.set(part, new T.Quaternion());
        bases.get(part)!.copy(part.quaternion);
      }
    if (head) {
      head.rotateY(
        (1 - walking) *
          (0.18 * Math.sin(phase * 0.88) + 0.12 * Math.sin(phase * 0.48)),
      );
      head.rotateX(
        (1 - walking) * (0.062 + 0.06 * Math.cos(phase * 1.6) - 0.21 * curious),
      );
    }
    if (ear)
      ear.rotateZ(
        Math.pow(Math.max(0, Math.sin(phase * 1.27)), 42) *
          0.25 *
          Math.sin(phase * 25),
      );
    if (tail) tail.rotateY(0.16 * Math.sin(phase * 1.73));
    curious = Math.max(0, curious - dt);
  }
  function idle() {
    if (
      disposed ||
      document.hidden ||
      !cat.visible ||
      walking ||
      motion.matches
    )
      return;
    animate(performance.now());
    draw();
    if (curious > 0) timer = window.setTimeout(idle, 50);
  }
  loader.load(
    dir + "maine-coon-lite.glb",
    ({ scene, animations }) => {
      if (!attach(scene, cat)) return;
      scene.scale.setScalar(2.8);
      scene.traverse((o) => {
        if (o instanceof T.Mesh && o.material.name === "Fur") {
          o.material.color.set(0xffffff);
          o.material.onBeforeCompile = (
            shader: T.WebGLProgramParametersWithUniforms,
          ) => {
            shader.fragmentShader = shader.fragmentShader.replace(
              "#include <color_fragment>",
              `
         #include <color_fragment>
         float gray=dot(diffuseColor.rgb,vec3(.299,.587,.114));
         diffuseColor.rgb=vec3(.54,.57,.68)*pow(gray,.72)+vec3(.022,.018,.034);
         `,
            );
          };
        }
      });
      head = scene.getObjectByName("Head");
      ear = scene.getObjectByName("Ear_L");
      tail = scene.getObjectByName("Tail4");
      mixer = new T.AnimationMixer(scene);
      sit = mixer
        .clipAction(T.AnimationClip.findByName(animations, "Sit")!)
        .play();
      walk = mixer
        .clipAction(T.AnimationClip.findByName(animations, "Walk")!)
        .play();
      walk.timeScale = 1.25;
      animate(performance.now());
      draw();
    },
    undefined,
    (err) => console.error("Cat asset", err),
  );
  loader.load(
    dir + "plant-lite.glb",
    ({ scene }) => {
      if (!attach(scene, pot)) return;
      scene.scale.setScalar(1.12);
      scene.rotation.y = -0.42;
      scene.traverse((o) => {
        if (!(o instanceof T.Mesh)) return;
        const leaf = o.material.name === "leaves";
        o.material.color.multiplyScalar(leaf ? 1.4 : 0.92);
        // Bend from the stem base. Different phases and attenuated tip flutter
        // give each blade its own response without disturbing the ceramic pot.
        const pos = o.geometry.getAttribute("position");
        const bend = new Float32Array(pos.count);
        for (let i = 0; i < pos.count; i++) {
          const h = pos.getY(i) * o.scale.y + o.position.y;
          bend[i] = T.MathUtils.smoothstep(h, 0.36, 1.18) / o.scale.x;
        }
        o.geometry.setAttribute("bend", new T.BufferAttribute(bend, 1));
        o.material.onBeforeCompile = (
          shader: T.WebGLProgramParametersWithUniforms,
        ) => {
          shader.uniforms.sway = sway;
          shader.vertexShader =
            "attribute float bend;uniform float sway;\n" +
            shader.vertexShader.replace(
              "#include <begin_vertex>",
              `
       #include <begin_vertex>
       transformed.x+=sway*bend*(.84+.21*sin(position.z*6.));
       transformed.z+=sway*bend*.44;
       transformed.y+=sway*bend*position.x*.52;
       `,
            );
        };
      });
      draw();
    },
    undefined,
    (err) => console.error("Houseplant asset", err),
  );
  let spring = 0;
  const touched = new Map<T.Group, number>();
  let potTime = -Infinity;
  function shake(group: T.Group) {
    if (motion.matches) return;
    if (group === pot) potTime = performance.now();
    else touched.set(group, performance.now());
    if (spring) return;
    function step(now: number) {
      const t = (now - potTime) / 1000;
      sway.value = t < 1.7 ? 0.16 * Math.sin(t * 16) * Math.exp(-3.5 * t) : 0;
      touched.forEach((start, plant) => {
        const elapsed = Math.max(0, (now - start) / 1000);
        const angle =
          elapsed < 1.25
            ? 0.39 * Math.sin(elapsed * 24) * Math.exp(-4.6 * elapsed)
            : 0;
        plant.rotation.z = angle;
        plant.rotation.x = angle * 0.42;
        if (elapsed >= 1.25) touched.delete(plant);
      });
      draw();
      spring = t < 1.7 || touched.size ? requestAnimationFrame(step) : 0;
    }
    spring = requestAnimationFrame(step);
  }
  return {
    shake,
    pose: (weight: number) => {
      walking = weight;
      animate(performance.now());
    },
    pet: () => {
      curious = 1;
      clearTimeout(timer);
      idle();
    },
    dispose: () => {
      disposed = true;
      clearTimeout(timer);
      cancelAnimationFrame(spring);
      mixer?.stopAllAction();
      loaded.forEach(disposeModel);
    },
  };
}
