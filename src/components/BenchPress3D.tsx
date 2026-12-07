"use client";

import { ContactShadows, OrbitControls } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";

export type View = "front" | "side" | "top";
export interface Props {
  playing: boolean;
  speed: number;
  view: View;
  highlight: boolean;
  onPhase?: (phase: "down" | "bottom" | "up" | "top", progress: number) => void;
}

const CYCLE = 4; // seconds per rep at 1×: 2s lowering, .3 pause, 1.2 press, .5 lockout
const BAR_TOP = 1.18;
const BAR_BOTTOM = 0.8;
const L1 = 0.3;
const L2 = 0.3;
const Y = new THREE.Vector3(0, 1, 0);

const ease = (x: number) => 0.5 - Math.cos(Math.PI * x) / 2;

function barAt(t: number): { y: number; phase: "down" | "bottom" | "up" | "top" } {
  const c = t % CYCLE;
  if (c < 2) return { y: BAR_TOP - (BAR_TOP - BAR_BOTTOM) * ease(c / 2), phase: "down" };
  if (c < 2.3) return { y: BAR_BOTTOM, phase: "bottom" };
  if (c < 3.5) return { y: BAR_BOTTOM + (BAR_TOP - BAR_BOTTOM) * ease((c - 2.3) / 1.2), phase: "up" };
  return { y: BAR_TOP, phase: "top" };
}

function placeBetween(m: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3) {
  const d = b.clone().sub(a);
  m.position.copy(a).add(b).multiplyScalar(0.5);
  m.scale.set(1, d.length(), 1);
  m.quaternion.setFromUnitVectors(Y, d.normalize());
}

// two-bone IK: elbow flares out (z) and down (y), ~45° tuck like the coaching cue
function elbow(s: THREE.Vector3, h: THREE.Vector3, side: number) {
  const d = h.clone().sub(s);
  const dist = Math.min(d.length(), L1 + L2 - 1e-3);
  const dir = d.clone().normalize();
  const a = (L1 * L1 - L2 * L2 + dist * dist) / (2 * dist);
  const hh = Math.sqrt(Math.max(0, L1 * L1 - a * a));
  const pole = new THREE.Vector3(0.35, -1, side * 0.9).normalize();
  const perp = pole.sub(dir.clone().multiplyScalar(pole.dot(dir))).normalize();
  return s.clone().add(dir.multiplyScalar(a)).add(perp.multiplyScalar(hh));
}

function Lifter({ playing, speed, highlight, onPhase }: Omit<Props, "view">) {
  const t = useRef(0.4);
  const bar = useRef<THREE.Group>(null);
  const limbs = useRef<Record<string, THREE.Mesh | null>>({});
  const joints = useRef<Record<string, THREE.Mesh | null>>({});
  const chest = useRef<THREE.MeshStandardMaterial>(null);
  const lastPhase = useRef("");

  const skin = useMemo(() => new THREE.MeshStandardMaterial({ color: "#9a9a9a", roughness: 0.55, metalness: 0.05 }), []);
  const dark = useMemo(() => new THREE.MeshStandardMaterial({ color: "#2b2b2b", roughness: 0.8 }), []);

  useFrame((_, dt) => {
    if (playing) t.current += dt * speed;
    const { y, phase } = barAt(t.current);
    if (bar.current) bar.current.position.y = y;
    for (const side of [-1, 1]) {
      const k = side < 0 ? "L" : "R";
      const s = new THREE.Vector3(-0.62, 0.66, side * 0.2);
      const h = new THREE.Vector3(-0.6, y, side * 0.34);
      const e = elbow(s, h, side);
      if (limbs.current[`up${k}`]) placeBetween(limbs.current[`up${k}`]!, s, e);
      if (limbs.current[`lo${k}`]) placeBetween(limbs.current[`lo${k}`]!, e, h);
      joints.current[`el${k}`]?.position.copy(e);
      joints.current[`ha${k}`]?.position.copy(h);
    }
    if (chest.current) {
      const pulse = phase === "up" ? 0.9 : phase === "bottom" ? 0.7 : 0.35;
      chest.current.emissiveIntensity = THREE.MathUtils.lerp(chest.current.emissiveIntensity, highlight ? pulse : 0, 0.15);
      chest.current.color.set(highlight ? "#e5142a" : "#9a9a9a");
    }
    const prog = ((t.current % CYCLE) / CYCLE) * 1;
    if (phase !== lastPhase.current) {
      lastPhase.current = phase;
      onPhase?.(phase, prog);
    }
  });

  const limb = (key: string, r: number) => (
    <mesh key={key} ref={(m) => { limbs.current[key] = m; }} material={skin} castShadow>
      <cylinderGeometry args={[r, r * 0.85, 1, 18]} />
    </mesh>
  );
  const joint = (key: string, r: number) => (
    <mesh key={key} ref={(m) => { joints.current[key] = m; }} material={skin} castShadow>
      <sphereGeometry args={[r, 20, 20]} />
    </mesh>
  );
  const fixedLimb = (a: [number, number, number], b: [number, number, number], r: number, key: string) => (
    <mesh key={key} material={skin} castShadow ref={(m) => { if (m) placeBetween(m, new THREE.Vector3(...a), new THREE.Vector3(...b)); }}>
      <cylinderGeometry args={[r, r * 0.8, 1, 18]} />
    </mesh>
  );

  return (
    <group>
      {/* bench */}
      <mesh position={[-0.35, 0.42, 0]} material={dark} castShadow receiveShadow>
        <boxGeometry args={[1.3, 0.09, 0.32]} />
      </mesh>
      {[-0.85, 0.15].map((x) => (
        <mesh key={x} position={[x, 0.19, 0]} material={dark} castShadow>
          <boxGeometry args={[0.06, 0.38, 0.28]} />
        </mesh>
      ))}
      {/* rack uprights */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[-0.72, 0.65, s * 0.55]} castShadow>
          <boxGeometry args={[0.05, 1.3, 0.05]} />
          <meshStandardMaterial color="#3a3a3a" metalness={0.6} roughness={0.4} />
        </mesh>
      ))}

      {/* torso, pelvis, head */}
      <mesh position={[-0.45, 0.6, 0]} rotation={[0, 0, Math.PI / 2]} material={skin} castShadow>
        <capsuleGeometry args={[0.15, 0.5, 8, 20]} />
      </mesh>
      <mesh position={[-0.56, 0.71, 0]} scale={[1, 0.45, 1.25]} castShadow>
        <sphereGeometry args={[0.15, 28, 28]} />
        <meshStandardMaterial ref={chest} color="#e5142a" emissive="#e5142a" emissiveIntensity={0.4} roughness={0.45} />
      </mesh>
      <mesh position={[-0.98, 0.62, 0]} material={skin} castShadow>
        <sphereGeometry args={[0.11, 28, 28]} />
      </mesh>
      {/* legs: thighs on bench edge, shins to floor */}
      {fixedLimb([-0.05, 0.56, -0.1], [0.36, 0.52, -0.16], 0.075, "thL")}
      {fixedLimb([-0.05, 0.56, 0.1], [0.36, 0.52, 0.16], 0.075, "thR")}
      {fixedLimb([0.36, 0.52, -0.16], [0.4, 0.04, -0.18], 0.06, "shL")}
      {fixedLimb([0.36, 0.52, 0.16], [0.4, 0.04, 0.18], 0.06, "shR")}

      {/* arms (driven by IK) */}
      {limb("upL", 0.055)}
      {limb("upR", 0.055)}
      {limb("loL", 0.045)}
      {limb("loR", 0.045)}
      {joint("elL", 0.05)}
      {joint("elR", 0.05)}
      {joint("haL", 0.045)}
      {joint("haR", 0.045)}

      {/* barbell */}
      <group ref={bar} position={[-0.6, BAR_TOP, 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.014, 0.014, 1.5, 16]} />
          <meshStandardMaterial color="#cfcfcf" metalness={0.95} roughness={0.25} />
        </mesh>
        {[-1, 1].map((s) => (
          <group key={s}>
            <mesh position={[0, 0, s * 0.6]} rotation={[Math.PI / 2, 0, 0]} castShadow>
              <cylinderGeometry args={[0.22, 0.22, 0.05, 40]} />
              <meshStandardMaterial color="#e5142a" roughness={0.5} />
            </mesh>
            <mesh position={[0, 0, s * 0.66]} rotation={[Math.PI / 2, 0, 0]} castShadow>
              <cylinderGeometry args={[0.16, 0.16, 0.04, 40]} />
              <meshStandardMaterial color="#1d1d1d" roughness={0.6} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

const VIEWS: Record<View, [number, number, number]> = {
  side: [0.9, 2.1, 2.9],
  front: [2.8, 1.9, 0.9],
  top: [-0.45, 3.2, 0.05],
};

function CameraRig({ view }: { view: View }) {
  const { camera } = useThree();
  const controls = useThree((s) => s.controls) as unknown as { target: THREE.Vector3; update: () => void } | null;
  const moving = useRef(true);
  useEffect(() => {
    moving.current = true;
  }, [view]);
  useFrame(() => {
    if (!moving.current) return;
    const goal = new THREE.Vector3(...VIEWS[view]);
    camera.position.lerp(goal, 0.08);
    controls?.target.lerp(new THREE.Vector3(-0.4, 0.7, 0), 0.08);
    controls?.update();
    if (camera.position.distanceTo(goal) < 0.01) moving.current = false;
  });
  return null;
}

export default function BenchPress3D(p: Props) {
  return (
    <Canvas shadows dpr={[1, 2]} camera={{ position: [3, 2, 3], fov: 38 }} gl={{ antialias: true }}>
      <color attach="background" args={["#141414"]} />
      <fog attach="fog" args={["#141414", 5, 11]} />
      <ambientLight intensity={0.35} />
      <directionalLight position={[2, 4, 2]} intensity={2.2} castShadow shadow-mapSize={[1024, 1024]} />
      <spotLight position={[-2, 3, -2]} intensity={18} angle={0.5} penumbra={0.8} color="#ff4a57" />
      <Lifter {...p} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[6, 64]} />
        <meshStandardMaterial color="#1a1a1a" roughness={0.95} />
      </mesh>
      <gridHelper args={[8, 32, "#2a2a2a", "#202020"]} position={[0, 0.002, 0]} />
      <ContactShadows position={[0, 0.003, 0]} opacity={0.6} scale={5} blur={2.2} far={2} />
      <OrbitControls makeDefault enablePan={false} minDistance={1.4} maxDistance={6} maxPolarAngle={Math.PI / 2 - 0.05} />
      <CameraRig view={p.view} />
    </Canvas>
  );
}
