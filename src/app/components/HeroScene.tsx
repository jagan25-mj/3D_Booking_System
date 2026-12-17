import { Float, Sparkles } from '@react-three/drei';
import { Canvas, useFrame } from '@react-three/fiber';
import { useMemo, useRef, useState } from 'react';
import * as THREE from 'three';

/*
 * The homepage's live 3D layer: a night-time stadium bowl with floodlights switching on, a crowd
 * of camera flashes, and footballs, basketballs and cricket balls drifting over the pitch.
 * Textures are drawn on canvases, so nothing is downloaded.
 */

function canvasTexture(draw: (g: CanvasRenderingContext2D, s: number) => void, size = 256): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  draw(c.getContext('2d')!, size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function useBallTextures() {
  return useMemo(() => {
    const football = canvasTexture((g, s) => {
      g.fillStyle = '#f8fafc';
      g.fillRect(0, 0, s, s);
      g.fillStyle = '#0f172a';
      for (let row = 0; row < 4; row++)
        for (let col = 0; col < 6; col++) {
          const x = (col + (row % 2) * 0.5) * (s / 5.5);
          const y = row * (s / 3.6) + 20;
          g.beginPath();
          for (let k = 0; k < 5; k++) {
            const a = (k / 5) * Math.PI * 2 - Math.PI / 2;
            g.lineTo(x + Math.cos(a) * 16, y + Math.sin(a) * 16);
          }
          g.fill();
        }
    });
    const basketball = canvasTexture((g, s) => {
      g.fillStyle = '#ea580c';
      g.fillRect(0, 0, s, s);
      g.strokeStyle = '#1c1917';
      g.lineWidth = 5;
      g.beginPath();
      g.moveTo(0, s / 2);
      g.lineTo(s, s / 2);
      g.moveTo(s / 2, 0);
      g.lineTo(s / 2, s);
      g.stroke();
      g.beginPath();
      g.arc(0, s / 2, s / 2.6, -Math.PI / 2, Math.PI / 2);
      g.arc(s, s / 2, s / 2.6, Math.PI / 2, (Math.PI * 3) / 2);
      g.stroke();
    });
    const cricket = canvasTexture((g, s) => {
      g.fillStyle = '#991b1b';
      g.fillRect(0, 0, s, s);
      g.strokeStyle = '#fef3c7';
      g.lineWidth = 3;
      for (const dy of [-6, 0, 6]) {
        g.beginPath();
        g.moveTo(0, s / 2 + dy);
        g.lineTo(s, s / 2 + dy);
        g.stroke();
      }
    });
    return { football, basketball, cricket };
  }, []);
}

function Ball({ map, position, size, speed }: { map: THREE.Texture; position: [number, number, number]; size: number; speed: number }) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame((_, dt) => {
    if (!ref.current) return;
    ref.current.rotation.x += dt * speed;
    ref.current.rotation.y += dt * speed * 0.7;
  });
  return (
    <Float speed={1.4} rotationIntensity={0.4} floatIntensity={1.6}>
      <mesh ref={ref} position={position} castShadow>
        <sphereGeometry args={[size, 32, 32]} />
        <meshStandardMaterial map={map} roughness={0.45} metalness={0.05} />
      </mesh>
    </Float>
  );
}

function Floodlight({ angle, delay }: { angle: number; delay: number }) {
  const lamp = useRef<THREE.MeshStandardMaterial>(null);
  const light = useRef<THREE.SpotLight>(null);
  const target = useMemo(() => new THREE.Object3D(), []);
  const x = Math.cos(angle) * 15;
  const z = Math.sin(angle) * 11;
  useFrame(({ clock }) => {
    // Lights switch on one after another, then hum.
    const t = Math.min(1, Math.max(0, (clock.elapsedTime - delay) * 1.5));
    const on = t * (0.92 + Math.sin(clock.elapsedTime * 7 + angle) * 0.04);
    if (lamp.current) lamp.current.emissiveIntensity = on * 6;
    if (light.current) light.current.intensity = on * 220;
  });
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, 4, 0]}>
        <cylinderGeometry args={[0.12, 0.2, 8, 8]} />
        <meshStandardMaterial color="#334155" />
      </mesh>
      <mesh position={[0, 8.3, 0]} rotation={[0, -angle + Math.PI / 2, 0]}>
        <boxGeometry args={[2.4, 1, 0.3]} />
        <meshStandardMaterial ref={lamp} color="#e0f2fe" emissive="#e0f2fe" emissiveIntensity={0} />
      </mesh>
      <primitive object={target} position={[-x, -8, -z]} />
      <spotLight ref={light} position={[0, 8.3, 0]} angle={0.55} penumbra={0.8} distance={40} color="#dbeafe" target={target} />
    </group>
  );
}

function Bowl() {
  const pitch = useMemo(
    () =>
      canvasTexture((g, s) => {
        for (let i = 0; i < 12; i++) {
          g.fillStyle = i % 2 ? '#166534' : '#15803d';
          g.fillRect((i * s) / 12, 0, s / 12 + 1, s);
        }
        g.strokeStyle = 'rgba(255,255,255,0.8)';
        g.lineWidth = 3;
        g.strokeRect(10, 10, s - 20, s - 20);
        g.beginPath();
        g.moveTo(s / 2, 10);
        g.lineTo(s / 2, s - 10);
        g.stroke();
        g.beginPath();
        g.arc(s / 2, s / 2, s / 8, 0, Math.PI * 2);
        g.stroke();
      }, 512),
    [],
  );
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[20, 13]} />
        <meshStandardMaterial map={pitch} roughness={0.9} />
      </mesh>
      {/* Tiers of the bowl: open cylinders flaring outward. */}
      {[0, 1, 2].map((i) => (
        <mesh key={i} position={[0, 1.2 + i * 1.6, 0]} scale={[1.35, 1, 1]}>
          <cylinderGeometry args={[12 + i * 1.6, 10.5 + i * 1.6, 1.6, 64, 1, true]} />
          <meshStandardMaterial color={i === 1 ? '#1e3a8a' : '#172554'} side={THREE.DoubleSide} roughness={0.8} />
        </mesh>
      ))}
    </group>
  );
}

function Rig() {
  useFrame(({ camera, clock }) => {
    const t = clock.elapsedTime * 0.06;
    camera.position.set(Math.sin(t) * 22, 9 + Math.sin(t * 2) * 1.5, Math.cos(t) * 22);
    camera.lookAt(0, 1.5, 0);
  });
  return null;
}

export default function HeroScene() {
  const tex = useBallTextures();
  const reduced = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  // If the GPU drops the context (driver reset, memory pressure), remove the scene; the photo
  // hero behind it stays.
  const [lost, setLost] = useState(false);
  if (lost) return null;
  return (
    <Canvas
      dpr={1}
      onCreated={({ gl }) => {
        gl.domElement.addEventListener('webglcontextlost', (e) => {
          e.preventDefault();
          setLost(true);
        });
      }}
      camera={{ position: [0, 9, 22], fov: 45 }}
      frameloop={reduced ? 'demand' : 'always'}
      gl={{ antialias: false, alpha: true, powerPreference: 'default' }}
      aria-hidden
    >
      <fog attach="fog" args={['#05070d', 25, 60]} />
      <ambientLight intensity={0.25} />
      <hemisphereLight args={['#93c5fd', '#0b1530', 0.4]} />
      <Bowl />
      {[0.5, 2.1, 3.7, 5.3].map((a, i) => (
        <Floodlight key={a} angle={a} delay={0.4 + i * 0.35} />
      ))}
      <Sparkles count={120} scale={[34, 6, 26]} position={[0, 4, 0]} size={2.2} speed={0.2} color="#ffffff" opacity={0.7} />
      <Ball map={tex.football} position={[-3, 5, 2]} size={1.1} speed={0.6} />
      <Ball map={tex.basketball} position={[3.5, 6.5, -1]} size={1.2} speed={0.4} />
      <Ball map={tex.cricket} position={[0.5, 4, 4.5]} size={0.6} speed={0.9} />
      {!reduced && <Rig />}
    </Canvas>
  );
}
