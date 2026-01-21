import React, { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Text, RoundedBox, Environment, Grid, ContactShadows } from '@react-three/drei';
import * as THREE from 'three';

/** 🧱 ULTRA-THIN NEON ARCHITECTURE
 * Refined 0.05-thickness dividers to maintain a "neat" and professional layout.
 */
const WallPanel = ({ position, args, color = "#22d3ee", opacity = 1 }) => (
  <mesh position={position} castShadow receiveShadow>
    <boxGeometry args={args} />
    <meshStandardMaterial 
      color={color} 
      metalness={0.6} 
      roughness={0.1} 
      transparent={opacity < 1} 
      opacity={opacity} 
      emissive={color}
      emissiveIntensity={0.8} 
    />
  </mesh>
);

/** 🚪 NEON INDUSTRIAL SLIDING DOOR
 * Designated transit points that visually open for the "Smartest Path" routing.
 */
const IndustrialDoor = ({ position, rotation = [0, 0, 0] }) => (
  <group position={position} rotation={rotation}>
    <mesh position={[-0.6, 1.1, 0]} castShadow>
      <boxGeometry args={[0.08, 2.2, 0.15]} />
      <meshStandardMaterial color="#22d3ee" emissive="#0891b2" emissiveIntensity={2} metalness={0.8} />
    </mesh>
    <mesh position={[0.6, 1.1, 0]} castShadow>
      <boxGeometry args={[0.08, 2.2, 0.15]} />
      <meshStandardMaterial color="#22d3ee" emissive="#0891b2" emissiveIntensity={2} metalness={0.8} />
    </mesh>
    <mesh position={[0, 2.2, 0]} castShadow>
      <boxGeometry args={[1.3, 0.15, 0.25]} />
      <meshStandardMaterial color="#0e7490" emissive="#0891b2" emissiveIntensity={1} metalness={1} />
    </mesh>
    <mesh position={[0, 1.1, 0]}>
      <planeGeometry args={[1.1, 2.1]} />
      <meshStandardMaterial color="#22d3ee" transparent opacity={0.2} side={THREE.DoubleSide} />
    </mesh>
  </group>
);

/** 📦 REALISTIC INDUSTRIAL ASSETS
 * Replaces generic blocks with detailed Steel Racks and Heavy Pallets.
 */
const RealisticRack = ({ position }) => (
  <group position={position}>
    {/* Structural Pillars */}
    {[-0.4, 0.4].map(x => [-0.4, 0.4].map(z => (
      <mesh key={`${x}-${z}`} position={[x, 1, z]} castShadow>
        <boxGeometry args={[0.05, 2, 0.05]} />
        <meshStandardMaterial color="#334155" metalness={0.8} />
      </mesh>
    )))}
    {/* Shelving Levels & Cargo */}
    {[0.4, 1.2, 1.8].map((y, i) => (
      <group key={i} position={[0, y, 0]}>
        <mesh receiveShadow><boxGeometry args={[0.9, 0.05, 0.9]} /><meshStandardMaterial color="#475569" /></mesh>
        <mesh position={[0.2, 0.2, 0]} castShadow><boxGeometry args={[0.4, 0.35, 0.6]} /><meshStandardMaterial color="#1e40af" /></mesh>
      </group>
    ))}
  </group>
);

const RealisticPallet = ({ position, type }) => (
  <group position={position}>
    <mesh position={[0, 0.05, 0]} receiveShadow><boxGeometry args={[0.95, 0.1, 0.95]} /><meshStandardMaterial color="#78350f" /></mesh>
    <mesh position={[0, 0.45, 0]} castShadow>
      <boxGeometry args={[0.8, 0.8, 0.8]} />
      <meshStandardMaterial color={type === 9 ? "#0369a1" : "#1e293b"} roughness={0.8} />
    </mesh>
  </group>
);

/** 🤖 MOTION-AWARE AGV 
 * Features smooth LERP movement and Autonomous Deadlock Solver LEDs.
 */
const AGV_3D = ({ bot }) => {
  const meshRef = useRef();
  
  // Detect deadlock, delay, or maintenance status for visual signaling
  const isConflict = bot.status.includes("DEADLOCK") || bot.status.includes("DELAY");
  const isMaintenance = bot.status.includes("MAINTENANCE");

  useFrame(() => {
    if (meshRef.current) {
      /** 9️⃣ MOTION-AWARE LERP
       * Bridge server-side ticks with fluid 60FPS movement
       */
      meshRef.current.position.x = THREE.MathUtils.lerp(meshRef.current.position.x, bot.x, 0.12);
      meshRef.current.position.z = THREE.MathUtils.lerp(meshRef.current.position.z, bot.y, 0.12);
      
      // Smooth Rotation LERP
      const targetRotation = Math.atan2(bot.targetX - bot.x, bot.targetY - bot.y);
      meshRef.current.rotation.y = THREE.MathUtils.lerp(meshRef.current.rotation.y, targetRotation, 0.05);
    }
  });

  return (
    <group ref={meshRef}>
      <RoundedBox args={[0.85, 0.2, 1.1]} radius={0.05} position={[0, 0.15, 0]} castShadow>
        <meshStandardMaterial color={isMaintenance ? "#475569" : bot.color} metalness={0.7} roughness={0.2} />
      </RoundedBox>
      <mesh position={[0, 0.45, -0.35]} castShadow><boxGeometry args={[0.15, 0.4, 0.15]} /><meshStandardMaterial color="#334155" /></mesh>
      
      /** 🚦 DEADLOCK STATUS LED
       * Pulses Orange during conflict, Red for Maintenance, Green for Smooth Flow.
       */
      <mesh position={[0, 0.65, -0.35]}>
        <sphereGeometry args={[0.06]} />
        <meshStandardMaterial 
          emissive={isMaintenance ? "red" : isConflict ? "orange" : "#22c55e"} 
          emissiveIntensity={isConflict || isMaintenance ? 12 : 3} 
        />
      </mesh>
      <Text position={[0, 1.1, 0]} fontSize={0.18} color="white" anchorY="bottom">{`AGV-${bot.id}`}</Text>
    </group>
  );
};

/** 🛠️ SCENE WRAPPER
 * Synchronizes elevated Zone Labels and the structural floor grid.
 */
const Scene = ({ grid, robots }) => {
  const doorCoords = [
    {x: 7, y: 15, rot: 0}, {x: 22, y: 15, rot: 0},
    {x: 15, y: 7, rot: Math.PI / 2}, {x: 15, y: 22, rot: Math.PI / 2}
  ];

  return (
    <>
      <OrbitControls target={[15, 0, 15]} makeDefault maxPolarAngle={Math.PI / 2.1} />
      <Environment preset="night" /> 
      
      {/* 🏷️ ELEVATED ZONE LABELS: Raised 0.05 to prevent grid flickering (Z-Fighting) */}
      <group position={[0, 0.05, 0]}>
        <Text position={[7.5, 0, 7.5]} rotation={[-Math.PI/2, 0, 0]} fontSize={1.8} color="#38bdf8" opacity={0.3} transparent>WAREHOUSE</Text>
        <Text position={[22.5, 0, 7.5]} rotation={[-Math.PI/2, 0, 0]} fontSize={1.8} color="#38bdf8" opacity={0.3} transparent>SHIPPING</Text>
        <Text position={[7.5, 0, 22.5]} rotation={[-Math.PI/2, 0, 0]} fontSize={1.8} color="#38bdf8" opacity={0.3} transparent>PRODUCTION</Text>
        <Text position={[22.5, 0, 22.5]} rotation={[-Math.PI/2, 0, 0]} fontSize={1.8} color="#38bdf8" opacity={0.3} transparent>PACKAGING</Text>
      </group>

      <group>
        {grid.map((row, x) => row.map((cell, y) => {
          if (cell === 4 || cell === 5) {
            // 1. OUTER CYAN NEON COMPOUND WALL
            const isPerimeter = x === 0 || x === 29 || y === 0 || y === 29;
            if (isPerimeter) {
              const isVertical = x === 0 || x === 29;
              return <WallPanel key={`p-${x}-${y}`} position={[x, 1.25, y]} args={isVertical ? [0.25, 2.5, 1.1] : [1.1, 2.5, 0.25]} color="#0891b2" />;
            }

            // 2. INNER ULTRA-THIN NEON DIVIDERS (0.05 Thickness)
            const isStructural = x === 15 || y === 15 || x === 13 || x === 17 || y === 13 || y === 17;
            if (isStructural) {
              const hasDoor = doorCoords.some(d => d.x === x && d.y === y);
              if (hasDoor) {
                const door = doorCoords.find(d => d.x === x && d.y === y);
                return <IndustrialDoor key={`door-${x}-${y}`} position={[x, 0, y]} rotation={[0, door.rot, 0]} />;
              }
              // Render Neon Panels
              const isVertWall = x === 15 || x === 13 || x === 17;
              return <WallPanel key={`iw-${x}-${y}`} position={[x, 0.75, y]} args={isVertWall ? [0.05, 1.5, 1.02] : [1.02, 1.5, 0.05]} color="#22d3ee" opacity={0.4} />;
            } else {
              // 3. INDUSTRIAL ASSET MAPPING
              const isWarehouseZone = x < 13 && y < 13;
              return isWarehouseZone ? 
                <RealisticRack key={`${x}-${y}`} position={[x, 0, y]} /> : 
                <RealisticPallet key={`${x}-${y}`} position={[x, 0, y]} type={cell} />;
            }
          }
          return null;
        }))}
      </group>

      {robots.map(bot => <AGV_3D key={bot.id} bot={bot} />)}
      
      <Grid position={[15, -0.01, 15]} args={[30, 30]} sectionColor="#164e63" cellColor="#083344" fadeDistance={50} />
      <ContactShadows position={[15, 0.01, 15]} opacity={0.6} scale={50} blur={2.5} far={4} color="#000" />
    </>
  );
};

/** 🚀 DIGITAL TWIN CANVAS CONTAINER */
const FactoryMap = ({ grid, robots }) => (
  <Canvas 
    camera={{ position: [35, 35, 35], fov: 35 }} 
    shadows 
    gl={{ antialias: true }}
    onCreated={({ gl }) => {
      gl.shadowMap.enabled = true;
      gl.shadowMap.type = THREE.PCFSoftShadowMap;
    }}
  >
    <color attach="background" args={['#020617']} />
    <ambientLight intensity={0.5} />
    <spotLight position={[15, 25, 15]} angle={0.4} penumbra={1} intensity={2} castShadow shadow-mapSize={[2048, 2048]} />
    {grid.length > 0 && <Scene grid={grid} robots={robots} />}
  </Canvas>
);

export default FactoryMap;