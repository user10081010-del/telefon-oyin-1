import React, { useMemo, useRef, useLayoutEffect } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber/native";

export const LAKE = { x: 20, z: -16, r: 9 };
const WATER_Y = -0.4;

/* ---------------- Yordamchi funksiyalar ---------------- */

const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function makeHeight(b) {
  return (x, z) => {
    const d = Math.hypot(x, z);
    let h =
      Math.sin(x * 0.09 + b.seed) * Math.cos(z * 0.08 + b.seed * 2) * b.amp +
      Math.sin(x * 0.23 + z * 0.17 + b.seed) * b.amp * 0.25;
    h *= smooth(4, 16, d); // boshlanish joyi tekis
    const ld = Math.hypot(x - LAKE.x, z - LAKE.z);
    h -= (1 - smooth(LAKE.r * 0.4, LAKE.r + 4, ld)) * 3.2; // ko'l
    h += Math.max(0, d - 48) * 0.9; // chekka "devor"
    return h;
  };
}

export function buildLayout(b) {
  const height = makeHeight(b);
  const r = mulberry32(Math.floor(b.seed * 1000) + 7);
  const free = (x, z) =>
    Math.hypot(x, z) < 46 && height(x, z) > -0.2 && Math.hypot(x - LAKE.x, z - LAKE.z) > LAKE.r + 3;
  const pick = (min, max) => {
    for (let i = 0; i < 200; i++) {
      const a = r() * 6.283, d = min + r() * (max - min);
      const x = Math.cos(a) * d, z = Math.sin(a) * d;
      if (free(x, z)) return { x, z };
    }
    return { x: min, z: 0 };
  };
  const npc = { x: 7, z: 6 };
  const portal = { x: -9, z: 9 };
  const avoid = (p) =>
    Math.hypot(p.x - npc.x, p.z - npc.z) < 4 ||
    Math.hypot(p.x - portal.x, p.z - portal.z) < 4 ||
    Math.hypot(p.x, p.z) < 3;
  const scatter = (n, min, max, s0, s1) => {
    const out = [];
    let tries = 0;
    while (out.length < n && tries < n * 20) {
      tries++;
      const p = pick(min, max);
      if (avoid(p)) continue;
      out.push({ ...p, s: s0 + r() * (s1 - s0) });
    }
    return out;
  };

  const items = Array.from({ length: b.itemCount }, () => pick(14, 40));
  const lanterns = Array.from({ length: 3 }, () => pick(14, 40));
  const trees = scatter(90, 8, 46, 0.8, 1.6);
  const rocks = scatter(24, 6, 46, 0.6, 1.5);
  const decor = scatter(150, 2, 46, 0.6, 1.3);
  const obstacles = [
    ...trees.map((t) => ({ x: t.x, z: t.z, r: 0.5 * t.s })),
    ...rocks.map((t) => ({ x: t.x, z: t.z, r: 0.75 * t.s })),
  ];
  return { height, npc, portal, items, lanterns, trees, rocks, decor, obstacles };
}

/* ---------------- Relyef va suv ---------------- */

function Terrain({ layout, biome }) {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(130, 130, 100, 100);
    g.rotateX(-Math.PI / 2);
    const p = g.attributes.position;
    const col = new Float32Array(p.count * 3);
    const c0 = new THREE.Color(biome.ground[0]);
    const c1 = new THREE.Color(biome.ground[1]);
    const c2 = new THREE.Color(biome.ground[2]);
    const c = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      const h = layout.height(x, z);
      p.setY(i, h);
      if (h < 0.3) c.copy(c0).lerp(c1, Math.max(0, (h + 0.8) / 1.1));
      else c.copy(c1).lerp(c2, Math.min(1, (h - 0.3) / 2));
      c.offsetHSL(0, 0, Math.sin(x * 1.7) * Math.cos(z * 1.3) * 0.02);
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    g.computeVertexNormals();
    return g;
  }, [layout, biome]);

  return (
    <mesh geometry={geo}>
      <meshStandardMaterial vertexColors flatShading />
    </mesh>
  );
}

function Water({ biome }) {
  return (
    <mesh position={[LAKE.x, WATER_Y, LAKE.z]} rotation={[-Math.PI / 2, 0, 0]}>
      <circleGeometry args={[13, 32]} />
      <meshStandardMaterial color={biome.water} transparent opacity={0.78} roughness={0.2} />
    </mesh>
  );
}

/* ---------------- Daraxt, tosh, o't (instanced) ---------------- */

const dummy = new THREE.Object3D();
function mats(list, layout, yOff, k = 1, sy = 1) {
  return list.map((o, i) => {
    dummy.position.set(o.x, layout.height(o.x, o.z) + yOff * o.s, o.z);
    dummy.rotation.set(0, i * 2.4, 0);
    dummy.scale.set(o.s * k, o.s * k * sy, o.s * k);
    dummy.updateMatrix();
    return dummy.matrix.clone();
  });
}

function Inst({ list, color, children }) {
  const ref = useRef();
  useLayoutEffect(() => {
    list.forEach((m, i) => ref.current.setMatrixAt(i, m));
    ref.current.instanceMatrix.needsUpdate = true;
  }, [list]);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, list.length]} frustumCulled={false}>
      {children}
      <meshStandardMaterial color={color} flatShading />
    </instancedMesh>
  );
}

function FoliageGeo({ type }) {
  if (type === "round") return <icosahedronGeometry args={[1.5, 0]} />;
  if (type === "pine") return <coneGeometry args={[1.6, 4, 7]} />;
  return <capsuleGeometry args={[0.5, 2.4, 3, 6]} />;
}

function Nature({ layout, biome }) {
  const m = useMemo(() => {
    const A = layout.trees.filter((_, i) => i % 2 === 0);
    const B = layout.trees.filter((_, i) => i % 2 === 1);
    const fy = biome.tree === "round" ? 3 : biome.tree === "pine" ? 3.4 : 1.5;
    return {
      trunk: mats(layout.trees, layout, 1),
      fA: mats(A, layout, fy),
      fB: mats(B, layout, fy),
      rocks: mats(layout.rocks, layout, 0.3, 0.9, 0.7),
      decor: mats(layout.decor, layout, 0.25),
    };
  }, [layout, biome]);

  return (
    <>
      {biome.tree !== "cactus" && (
        <Inst list={m.trunk} color={biome.trunk}>
          <cylinderGeometry args={[0.18, 0.28, 2, 6]} />
        </Inst>
      )}
      <Inst list={m.fA} color={biome.foliage[0]}><FoliageGeo type={biome.tree} /></Inst>
      <Inst list={m.fB} color={biome.foliage[1]}><FoliageGeo type={biome.tree} /></Inst>
      <Inst list={m.rocks} color={biome.rock}><dodecahedronGeometry args={[1, 0]} /></Inst>
      <Inst list={m.decor} color={biome.decor}><coneGeometry args={[0.12, 0.6, 4]} /></Inst>
    </>
  );
}

/* ---------------- Personaj (o'yinchi va NPC uchun) ---------------- */

function Figure({ color, accent, legs }) {
  const skin = "#f2c9a0";
  return (
    <group>
      <group ref={legs[0]} position={[-0.14, 0.55, 0]}>
        <mesh position={[0, -0.27, 0]}>
          <boxGeometry args={[0.2, 0.55, 0.22]} />
          <meshStandardMaterial color="#4a4f6a" flatShading />
        </mesh>
      </group>
      <group ref={legs[1]} position={[0.14, 0.55, 0]}>
        <mesh position={[0, -0.27, 0]}>
          <boxGeometry args={[0.2, 0.55, 0.22]} />
          <meshStandardMaterial color="#4a4f6a" flatShading />
        </mesh>
      </group>
      <mesh position={[0, 0.95, 0]}>
        <capsuleGeometry args={[0.3, 0.45, 3, 8]} />
        <meshStandardMaterial color={color} flatShading />
      </mesh>
      <mesh position={[0, 1.38, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.27, 0.07, 6, 12]} />
        <meshStandardMaterial color={accent} flatShading />
      </mesh>
      <mesh position={[0, 1.6, 0]}>
        <sphereGeometry args={[0.28, 10, 8]} />
        <meshStandardMaterial color={skin} flatShading />
      </mesh>
      <mesh position={[-0.1, 1.63, 0.24]}>
        <sphereGeometry args={[0.04, 6, 6]} />
        <meshBasicMaterial color="#222" />
      </mesh>
      <mesh position={[0.1, 1.63, 0.24]}>
        <sphereGeometry args={[0.04, 6, 6]} />
        <meshBasicMaterial color="#222" />
      </mesh>
      <mesh position={[0, 1.98, 0]}>
        <coneGeometry args={[0.3, 0.45, 8]} />
        <meshStandardMaterial color={accent} flatShading />
      </mesh>
      <mesh position={[0, 1.0, -0.33]}>
        <boxGeometry args={[0.4, 0.5, 0.2]} />
        <meshStandardMaterial color={accent} flatShading />
      </mesh>
    </group>
  );
}

function Player({ layout, g }) {
  const grp = useRef();
  const body = useRef();
  const l0 = useRef();
  const l1 = useRef();
  const { camera } = useThree();
  const walk = useRef(0);
  const amp = useRef(0);

  useLayoutEffect(() => {
    camera.position.set(g.pos.x + Math.sin(g.camAng) * 7.5, g.pos.y + 4.2, g.pos.z + Math.cos(g.camAng) * 7.5);
  }, []);

  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05);
    const p = g.pos;
    const mag = Math.hypot(g.joy.x, g.joy.y);
    const moving = !g.paused && mag > 0.1;

    if (moving) {
      const cam = g.camAng;
      const fx = -Math.sin(cam), fz = -Math.cos(cam);
      const rx = Math.cos(cam), rz = -Math.sin(cam);
      let dx = fx * g.joy.y + rx * g.joy.x;
      let dz = fz * g.joy.y + rz * g.joy.x;
      const len = Math.hypot(dx, dz) || 1;
      dx /= len; dz /= len;
      const sp = 5.2 * Math.min(1, mag);
      let nx = p.x + dx * sp * dt;
      let nz = p.z + dz * sp * dt;
      for (const o of layout.obstacles) {
        const ox = nx - o.x, oz = nz - o.z;
        const d = Math.hypot(ox, oz);
        const m = o.r + 0.4;
        if (d < m && d > 0.001) { nx = o.x + (ox / d) * m; nz = o.z + (oz / d) * m; }
      }
      if (layout.height(nx, nz) > -0.9 && Math.hypot(nx, nz) < 47) { p.x = nx; p.z = nz; }
      const target = Math.atan2(dx, dz);
      let da = target - p.ang;
      while (da > Math.PI) da -= Math.PI * 2;
      while (da < -Math.PI) da += Math.PI * 2;
      p.ang += da * Math.min(1, dt * 10);
    }

    p.y = layout.height(p.x, p.z);
    amp.current += ((moving ? 1 : 0) - amp.current) * Math.min(1, dt * 8);
    walk.current += dt * 10 * (moving ? Math.max(0.6, mag) : 0);
    const sw = Math.sin(walk.current) * 0.7 * amp.current;
    if (l0.current) l0.current.rotation.x = sw;
    if (l1.current) l1.current.rotation.x = -sw;
    if (body.current) body.current.position.y = Math.abs(Math.sin(walk.current)) * 0.07 * amp.current;
    if (grp.current) {
      grp.current.position.set(p.x, p.y, p.z);
      grp.current.rotation.y = p.ang;
    }

    // Uchinchi shaxs kamerasi
    const D = 7.5, H = 4.2;
    const tx = p.x + Math.sin(g.camAng) * D;
    const tz = p.z + Math.cos(g.camAng) * D;
    const ty = Math.max(p.y + H, layout.height(tx, tz) + 1.8);
    const k = Math.min(1, dt * 5);
    camera.position.x += (tx - camera.position.x) * k;
    camera.position.y += (ty - camera.position.y) * k;
    camera.position.z += (tz - camera.position.z) * k;
    camera.lookAt(p.x, p.y + 1.6, p.z);
  });

  return (
    <group ref={grp}>
      <group ref={body}>
        <Figure color="#4aa3df" accent="#e85d5d" legs={[l0, l1]} />
      </group>
    </group>
  );
}

function Npc({ layout, biome, g }) {
  const grp = useRef();
  const mark = useRef();
  const l0 = useRef();
  const l1 = useRef();
  const o = layout.npc;
  useFrame((s) => {
    const t = s.clock.elapsedTime;
    const y = layout.height(o.x, o.z);
    if (grp.current) {
      grp.current.position.set(o.x, y, o.z);
      const d = Math.hypot(g.pos.x - o.x, g.pos.z - o.z);
      if (d < 12) grp.current.rotation.y = Math.atan2(g.pos.x - o.x, g.pos.z - o.z);
    }
    if (mark.current) {
      mark.current.visible = g.stage === 0 || g.stage === 3;
      mark.current.position.y = 2.9 + Math.sin(t * 3) * 0.15;
      mark.current.rotation.y = t * 2;
    }
  });
  return (
    <group ref={grp}>
      <Figure color={biome.npc.color} accent="#8a5acb" legs={[l0, l1]} />
      <mesh ref={mark}>
        <octahedronGeometry args={[0.25, 0]} />
        <meshBasicMaterial color="#ffd84a" />
      </mesh>
    </group>
  );
}

/* ---------------- Vazifa obyektlari ---------------- */

function Collectibles({ layout, biome, g }) {
  const groups = useRef([]);
  const gems = useRef([]);
  useFrame((s) => {
    const t = s.clock.elapsedTime;
    layout.items.forEach((_, i) => {
      const gr = groups.current[i];
      const gem = gems.current[i];
      if (gr) gr.visible = g.stage === 1 && !g.collected[i];
      if (gem) {
        gem.position.y = 1.1 + Math.sin(t * 2 + i) * 0.25;
        gem.rotation.y = t * 1.5;
      }
    });
  });
  return (
    <>
      {layout.items.map((o, i) => (
        <group key={i} ref={(el) => (groups.current[i] = el)} position={[o.x, layout.height(o.x, o.z), o.z]}>
          <mesh ref={(el) => (gems.current[i] = el)}>
            <octahedronGeometry args={[0.45, 0]} />
            <meshStandardMaterial color={biome.itemColor} emissive={biome.itemColor} emissiveIntensity={0.9} flatShading />
          </mesh>
          <mesh position={[0, 3.5, 0]}>
            <cylinderGeometry args={[0.07, 0.07, 7, 6]} />
            <meshBasicMaterial color={biome.itemColor} transparent opacity={0.28} />
          </mesh>
        </group>
      ))}
    </>
  );
}

function Lanterns({ layout, g }) {
  const bulbs = useRef([]);
  const lights = useRef([]);
  const rings = useRef([]);
  useFrame((s, dt) => {
    const t = s.clock.elapsedTime;
    const k = Math.min(1, dt * 3);
    layout.lanterns.forEach((_, i) => {
      const lit = !!g.lit[i];
      const b = bulbs.current[i];
      if (b) b.material.emissiveIntensity += ((lit ? 2.2 : 0.1) - b.material.emissiveIntensity) * k;
      const L = lights.current[i];
      if (L) L.intensity += ((lit ? 30 : 0) - L.intensity) * k;
      const R = rings.current[i];
      if (R) {
        R.visible = g.stage === 2 && !lit;
        R.scale.setScalar(1 + Math.sin(t * 3) * 0.1);
      }
    });
  });
  return (
    <>
      {layout.lanterns.map((o, i) => (
        <group key={i} position={[o.x, layout.height(o.x, o.z), o.z]}>
          <mesh position={[0, 1.1, 0]}>
            <cylinderGeometry args={[0.07, 0.09, 2.2, 6]} />
            <meshStandardMaterial color="#5b4636" flatShading />
          </mesh>
          <mesh ref={(el) => (bulbs.current[i] = el)} position={[0, 2.35, 0]}>
            <sphereGeometry args={[0.3, 10, 8]} />
            <meshStandardMaterial color="#ffe8a8" emissive="#ffcc66" emissiveIntensity={0.1} />
          </mesh>
          <pointLight ref={(el) => (lights.current[i] = el)} position={[0, 2.5, 0]} color="#ffcc66" intensity={0} distance={14} />
          <mesh ref={(el) => (rings.current[i] = el)} position={[0, 0.1, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <torusGeometry args={[1.6, 0.06, 6, 24]} />
            <meshBasicMaterial color="#ffd36a" />
          </mesh>
        </group>
      ))}
    </>
  );
}

function Portal({ layout, g }) {
  const grp = useRef();
  const ring = useRef();
  const o = layout.portal;
  useFrame((s) => {
    const t = s.clock.elapsedTime;
    if (grp.current) grp.current.visible = g.stage >= 4;
    if (ring.current) ring.current.rotation.z = t * 0.8;
  });
  return (
    <group ref={grp} position={[o.x, layout.height(o.x, o.z), o.z]} visible={false}>
      <group position={[0, 2, 0]}>
        <mesh ref={ring}>
          <torusGeometry args={[1.5, 0.15, 8, 28]} />
          <meshStandardMaterial color="#b58cff" emissive="#8a5aff" emissiveIntensity={1.2} />
        </mesh>
        <mesh>
          <circleGeometry args={[1.4, 24]} />
          <meshBasicMaterial color="#c9a8ff" transparent opacity={0.45} side={THREE.DoubleSide} />
        </mesh>
        <pointLight color="#a37bff" intensity={30} distance={16} />
      </group>
      <mesh position={[0, 4, 0]}>
        <cylinderGeometry args={[0.08, 0.08, 8, 6]} />
        <meshBasicMaterial color="#b58cff" transparent opacity={0.3} />
      </mesh>
    </group>
  );
}

/* ---------------- Muhit: zarralar va bulutlar ---------------- */

function Ambient({ biome, g }) {
  const N = 220;
  const grp = useRef();
  const pts = useRef();
  const data = useMemo(() => {
    const a = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      a[i * 3] = (Math.random() - 0.5) * 60;
      a[i * 3 + 1] = Math.random() * 12;
      a[i * 3 + 2] = (Math.random() - 0.5) * 60;
    }
    return a;
  }, []);
  useFrame((s, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05);
    const t = s.clock.elapsedTime;
    const a = pts.current.geometry.attributes.position;
    for (let i = 0; i < N; i++) {
      let x = a.getX(i), y = a.getY(i), z = a.getZ(i);
      if (biome.ambient === "snow") {
        y -= dt * 1.5; x += Math.sin(t + i) * dt * 0.5;
        if (y < 0) y = 12;
      } else if (biome.ambient === "fireflies") {
        x += Math.sin(t * 0.5 + i) * dt * 0.6;
        y += Math.cos(t * 0.7 + i * 2) * dt * 0.5;
        z += Math.cos(t * 0.4 + i) * dt * 0.6;
        y = Math.min(4, Math.max(0.5, y));
      } else {
        x += dt * 2; y += Math.sin(t + i) * dt * 0.3;
        y = Math.min(4, Math.max(0.3, y));
        if (x > 30) x = -30;
      }
      a.setXYZ(i, x, y, z);
    }
    a.needsUpdate = true;
    if (grp.current) grp.current.position.set(g.pos.x, g.pos.y, g.pos.z);
  });
  return (
    <group ref={grp}>
      <points ref={pts} frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[data, 3]} />
        </bufferGeometry>
        <pointsMaterial color={biome.ambientColor} size={biome.ambient === "fireflies" ? 0.22 : 0.14} transparent opacity={0.9} depthWrite={false} />
      </points>
    </group>
  );
}

function Clouds({ g }) {
  const grp = useRef();
  const clouds = useMemo(
    () => Array.from({ length: 8 }, (_, i) => ({ x: ((i * 37) % 140) - 70, z: ((i * 53) % 140) - 70, y: 24 + (i % 3) * 4, s: 2 + (i % 4) * 0.8 })),
    []
  );
  useFrame((_, dt) => {
    if (!grp.current) return;
    grp.current.children.forEach((c, i) => {
      c.position.x += dt * (0.6 + (i % 3) * 0.2);
      if (c.position.x > 70) c.position.x = -70;
    });
    grp.current.position.set(g.pos.x, 0, g.pos.z);
  });
  return (
    <group ref={grp}>
      {clouds.map((c, i) => (
        <group key={i} position={[c.x, c.y, c.z]}>
          {[[0, 0, 1], [0.9, -0.2, 0.7], [-0.9, -0.2, 0.7]].map(([dx, dy, k], j) => (
            <mesh key={j} position={[dx * c.s, dy * c.s, 0]}>
              <sphereGeometry args={[c.s * k, 8, 6]} />
              <meshBasicMaterial color="#ffffff" transparent opacity={0.9} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

/* ---------------- O'yin mantig'i ---------------- */

function Logic({ layout, g }) {
  useFrame(() => {
    if (g.paused) return;
    const p = g.pos;
    const d = (o) => Math.hypot(p.x - o.x, p.z - o.z);
    let changed = false, msg = null;

    if (g.stage === 1) {
      layout.items.forEach((o, i) => {
        if (!g.collected[i] && d(o) < 1.8) { g.collected[i] = true; changed = true; msg = "✨ Topildi!"; }
      });
      if (layout.items.every((_, i) => g.collected[i])) {
        g.stage = 2; msg = "Hammasi topildi! Endi chiroqlarni yoq 🏮";
      }
    } else if (g.stage === 2) {
      layout.lanterns.forEach((o, i) => {
        if (!g.lit[i] && d(o) < 2.4) { g.lit[i] = true; changed = true; msg = "🏮 Chiroq yondi!"; }
      });
      if (layout.lanterns.every((_, i) => g.lit[i])) {
        g.stage = 3; msg = "Ajoyib! Endi qaytib suhbatlash 💬";
      }
    }

    const near = d(layout.npc) < 3.5;
    if (near !== g.near) { g.near = near; changed = true; }

    if (g.stage === 4 && d(layout.portal) < 2) {
      g.paused = true;
      g.onPortal();
      return;
    }
    if (changed || msg) g.sync(msg);
  });
  return null;
}

/* ---------------- Sahna ---------------- */

export default function Scene({ biome, layout, g }) {
  return (
    <>
      <color attach="background" args={[biome.sky]} />
      <fog attach="fog" args={[biome.fog, 35, 95]} />
      <ambientLight intensity={0.8} />
      <hemisphereLight args={[biome.sky, biome.ground[2], 0.6]} />
      <directionalLight position={[30, 40, 20]} intensity={1.6} color={biome.sun} />

      <Terrain layout={layout} biome={biome} />
      <Water biome={biome} />
      <Nature layout={layout} biome={biome} />
      <Collectibles layout={layout} biome={biome} g={g} />
      <Lanterns layout={layout} g={g} />
      <Npc layout={layout} biome={biome} g={g} />
      <Portal layout={layout} g={g} />
      <Ambient biome={biome} g={g} />
      <Clouds g={g} />
      <Player layout={layout} g={g} />
      <Logic layout={layout} g={g} />
    </>
  );
}
