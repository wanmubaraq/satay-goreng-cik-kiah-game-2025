import React, { useState, useEffect, useRef, useMemo, Suspense } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Float, Environment, Text, Stars, Html } from '@react-three/drei';
import * as THREE from 'three';
import { Trophy, Skull, RefreshCw, ChevronUp, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';

// --- Constants ---
const PLANET_RADIUS = 10;
const PLAYER_RADIUS = 0.4;
const ENEMY_RADIUS = 0.4;
const TREE_TRUNK_HEIGHT = 1.0;
const TREE_TRUNK_RADIUS = 0.3;
const TREE_CANOPY_RADIUS = 1.2;
const PACKAGE_SIZE = 0.6;

const NUM_TREES = 30;
const NUM_PACKAGES = 30;
const NUM_ENEMIES = 13;

const PLAYER_SPEED = 6.0;
const ENEMY_SPEED = 5.0; 
const CAMERA_HEIGHT = 6;
const CAMERA_DISTANCE = 10;

// --- Types ---

type ControlState = {
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
};

// --- Helper Functions ---

const randomPointOnSphere = (radius: number): THREE.Vector3 => {
  const u = Math.random();
  const v = Math.random();
  const theta = 2 * Math.PI * u;
  const phi = Math.acos(2 * v - 1);
  const x = radius * Math.sin(phi) * Math.cos(theta);
  const y = radius * Math.sin(phi) * Math.sin(theta);
  const z = radius * Math.cos(phi);
  return new THREE.Vector3(x, y, z);
};

const isTooClose = (pos: THREE.Vector3, list: THREE.Vector3[], minDistance: number) => {
  return list.some(item => item.distanceTo(pos) < minDistance);
};

// Projects a vector onto the tangent plane at a point on a sphere
const projectOnTangent = (vec: THREE.Vector3, normal: THREE.Vector3) => {
  return vec.clone().sub(normal.clone().multiplyScalar(vec.dot(normal))).normalize();
};

// --- Components ---

const Grass = () => {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const grassCount = 3000;

  useEffect(() => {
    if (!meshRef.current) return;

    for (let i = 0; i < grassCount; i++) {
        const pos = randomPointOnSphere(PLANET_RADIUS);
        dummy.position.copy(pos);
        
        // Orient to surface normal
        const up = pos.clone().normalize();
        const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), up);
        dummy.quaternion.copy(q);

        // Random rotation around Y (local up) and scale
        dummy.rotateY(Math.random() * Math.PI * 2);
        const s = 0.3 + Math.random() * 0.4;
        dummy.scale.set(s, s * (0.8 + Math.random() * 0.6), s);
        
        dummy.updateMatrix();
        meshRef.current.setMatrixAt(i, dummy.matrix);
    }
    meshRef.current.instanceMatrix.needsUpdate = true;
  }, [dummy]);

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, grassCount]} receiveShadow>
      <coneGeometry args={[0.08, 0.6, 3]} />
      <meshStandardMaterial color="#22c55e" flatShading />
    </instancedMesh>
  );
};

const Tree = ({ position }: { position: THREE.Vector3 }) => {
  const groupRef = useRef<THREE.Group>(null);
  
  useEffect(() => {
    if (groupRef.current) {
      const up = position.clone().normalize();
      const quaternion = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), up);
      groupRef.current.setRotationFromQuaternion(quaternion);
    }
  }, [position]);

  return (
    <group ref={groupRef} position={position}>
      <mesh position={[0, TREE_TRUNK_HEIGHT / 2, 0]} castShadow>
        <cylinderGeometry args={[TREE_TRUNK_RADIUS, TREE_TRUNK_RADIUS + 0.1, TREE_TRUNK_HEIGHT, 8]} />
        <meshStandardMaterial color="#3f2e15" />
      </mesh>
      <mesh position={[0, TREE_TRUNK_HEIGHT + 0.8, 0]} castShadow>
        <coneGeometry args={[TREE_CANOPY_RADIUS, 2.5, 8]} />
        <meshStandardMaterial color="#166534" flatShading />
      </mesh>
      <mesh position={[0, TREE_TRUNK_HEIGHT + 2.0, 0]} castShadow>
        <coneGeometry args={[TREE_CANOPY_RADIUS * 0.7, 2, 8]} />
        <meshStandardMaterial color="#15803d" flatShading />
      </mesh>
    </group>
  );
};

const Package = ({ position, active }: { position: THREE.Vector3, active: boolean }) => {
  const groupRef = useRef<THREE.Group>(null);
  
  useEffect(() => {
    if (groupRef.current) {
      const up = position.clone().normalize();
      const quaternion = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), up);
      groupRef.current.setRotationFromQuaternion(quaternion);
    }
  }, [position]);

  useFrame(() => {
    if (groupRef.current && active) {
       groupRef.current.rotateY(0.02);
    }
  });

  if (!active) return null;

  return (
    <group ref={groupRef} position={position}>
      <Float speed={4} rotationIntensity={0.2} floatIntensity={0.5} floatingRange={[0.3, 0.6]}>
        {/* Main Yellow Cuboid */}
        <mesh castShadow receiveShadow position={[0, 0, 0]}>
            <boxGeometry args={[PACKAGE_SIZE * 1.2, PACKAGE_SIZE * 0.8, PACKAGE_SIZE * 0.8]} />
            <meshStandardMaterial color="#facc15" />
        </mesh>
        
        {/* Text Signs */}
        <group position={[0, 0, PACKAGE_SIZE * 0.41]}>
             <Text 
                fontSize={0.15} 
                color="#dc2626" 
                anchorX="center" 
                anchorY="middle"
                fontWeight="bold"
             >
                SATAY
             </Text>
             <Text 
                position={[0, -0.15, 0]}
                fontSize={0.12} 
                color="#dc2626" 
                anchorX="center" 
                anchorY="middle"
                fontWeight="bold"
             >
                GORENG
             </Text>
        </group>

        <group position={[0, 0, -PACKAGE_SIZE * 0.41]} rotation={[0, Math.PI, 0]}>
             <Text 
                fontSize={0.15} 
                color="#dc2626" 
                anchorX="center" 
                anchorY="middle"
                fontWeight="bold"
             >
                SATAY
             </Text>
             <Text 
                 position={[0, -0.15, 0]}
                fontSize={0.12} 
                color="#dc2626" 
                anchorX="center" 
                anchorY="middle"
                fontWeight="bold"
             >
                GORENG
             </Text>
        </group>

        {/* Top Sign */}
        <group position={[0, PACKAGE_SIZE * 0.41, 0]} rotation={[-Math.PI/2, 0, 0]}>
             <Text 
                fontSize={0.15} 
                color="#dc2626" 
                anchorX="center" 
                anchorY="middle"
                fontWeight="bold"
             >
                CIK KIAH
             </Text>
        </group>
      </Float>
    </group>
  );
};

const KeypadBtn = ({ 
  icon, 
  onActive 
}: { 
  icon: React.ReactNode, 
  onActive: (v: boolean) => void 
}) => (
  <button 
    className="w-14 h-14 md:w-16 md:h-16 bg-white/20 backdrop-blur-md rounded-full flex items-center justify-center text-white active:bg-white/40 active:scale-90 transition-all touch-none select-none ring-1 ring-white/30 shadow-lg"
    onPointerDown={() => onActive(true)}
    onPointerUp={() => onActive(false)}
    onPointerLeave={() => onActive(false)}
    onContextMenu={(e) => e.preventDefault()}
  >
    {icon}
  </button>
);

// --- Game Logic & Physics ---

const Game = ({ 
  onScoreUpdate, 
  onGameOver, 
  onWin,
  controls
}: { 
  onScoreUpdate: (s: number) => void, 
  onGameOver: () => void, 
  onWin: () => void,
  controls: React.MutableRefObject<ControlState>
}) => {
  // --- State Initialization ---
  const [trees] = useState(() => {
    const t: THREE.Vector3[] = [];
    while (t.length < NUM_TREES) {
      const pos = randomPointOnSphere(PLANET_RADIUS);
      if (!isTooClose(pos, t, 3)) t.push(pos);
    }
    return t;
  });

  const [packages, setPackages] = useState(() => {
    const p: { id: number, position: THREE.Vector3, active: boolean }[] = [];
    while (p.length < NUM_PACKAGES) {
      const pos = randomPointOnSphere(PLANET_RADIUS);
      if (!isTooClose(pos, trees, 2)) {
        p.push({ id: Math.random(), position: pos, active: true });
      }
    }
    return p;
  });

  // Player State
  const playerPos = useRef(new THREE.Vector3(0, PLANET_RADIUS, 0));
  const cameraLogicForward = useRef(new THREE.Vector3(0, 0, 1)); 
  
  // Enemies State
  const enemies = useRef(Array(NUM_ENEMIES).fill(0).map((_, i) => {
    let pos = randomPointOnSphere(PLANET_RADIUS);
    const playerStart = new THREE.Vector3(0, PLANET_RADIUS, 0);
    let attempts = 0;
    // Prevent infinite loop by capping attempts and relaxing distance slightly if needed
    while (pos.distanceTo(playerStart) < 10 && attempts < 100) {
       pos = randomPointOnSphere(PLANET_RADIUS);
       attempts++;
    }
    return {
      position: pos,
      velocity: new THREE.Vector3()
    };
  }));

  // Refs for Meshes
  const playerMesh = useRef<THREE.Mesh>(null);
  const enemyMeshes = useRef<THREE.Mesh[]>([]);

  useFrame((state, delta) => {
    const { camera } = state;
    const pPos = playerPos.current.clone();
    const pUp = pPos.clone().normalize();

    // --- 1. Player Movement ---
    
    const viewVec = pPos.clone().sub(camera.position).normalize();
    let forwardBasis = projectOnTangent(viewVec, pUp);
    if (forwardBasis.lengthSq() < 0.1) {
        forwardBasis = new THREE.Vector3(0, 0, 1).applyQuaternion(camera.quaternion);
        forwardBasis = projectOnTangent(forwardBasis, pUp);
    }
    forwardBasis.normalize();
    
    const actualRightBasis = new THREE.Vector3().crossVectors(pUp, forwardBasis).normalize();

    const moveDir = new THREE.Vector3(0, 0, 0);
    
    if (controls.current.forward) moveDir.add(forwardBasis);
    if (controls.current.backward) moveDir.sub(forwardBasis);
    
    // INVERTED CONTROLS: Left triggers add right basis (move right), Right triggers sub right basis (move left)
    if (controls.current.right) moveDir.sub(actualRightBasis); 
    if (controls.current.left) moveDir.add(actualRightBasis); 

    if (moveDir.lengthSq() > 0.001) {
      moveDir.normalize();
      
      const dot = moveDir.dot(cameraLogicForward.current);
      
      // Collision Detection (Trees) - Slide
      let finalMoveDir = moveDir.clone();
      let speed = PLAYER_SPEED;
      
      trees.forEach(treePos => {
         const dist = pPos.distanceTo(treePos);
         if (dist < TREE_CANOPY_RADIUS + PLAYER_RADIUS + 0.5) { 
             const toTree = treePos.clone().sub(pPos).normalize();
             if (finalMoveDir.dot(toTree) > 0) {
                 const tangent = finalMoveDir.clone().sub(toTree.clone().multiplyScalar(finalMoveDir.dot(toTree))).normalize();
                 finalMoveDir = tangent;
             }
         }
      });

      const angle = (speed * delta) / PLANET_RADIUS;
      const axis = new THREE.Vector3().crossVectors(pUp, finalMoveDir).normalize();
      const q = new THREE.Quaternion().setFromAxisAngle(axis, angle);
      
      playerPos.current.applyQuaternion(q);
      
      if (dot > -0.5) {
           cameraLogicForward.current.lerp(finalMoveDir, 0.05).normalize();
           cameraLogicForward.current = projectOnTangent(cameraLogicForward.current, pUp);
      } else {
           cameraLogicForward.current = projectOnTangent(cameraLogicForward.current, pUp);
      }

      if (playerMesh.current) {
          playerMesh.current.position.copy(playerPos.current);
          const lookTarget = pPos.clone().add(finalMoveDir);
          const m1 = new THREE.Matrix4().lookAt(pPos, lookTarget, pUp);
          playerMesh.current.quaternion.setFromRotationMatrix(m1);
      }
    } else {
        cameraLogicForward.current = projectOnTangent(cameraLogicForward.current, pUp);
        if (playerMesh.current) playerMesh.current.position.copy(playerPos.current);
    }

    // --- 2. Camera Follow ---
    const idealOffset = pUp.clone().multiplyScalar(CAMERA_HEIGHT).sub(cameraLogicForward.current.clone().multiplyScalar(CAMERA_DISTANCE));
    const idealCamPos = playerPos.current.clone().add(idealOffset);
    
    camera.position.lerp(idealCamPos, 0.1);
    camera.up.lerp(pUp, 0.1);
    camera.lookAt(playerPos.current);


    // --- 3. Enemy Logic (Magnetic Attract) ---
    enemies.current.forEach((enemy, i) => {
       const ePos = enemy.position.clone();
       const eUp = ePos.clone().normalize();
       
       // Magnet Logic: Highly aggressive seek
       let seekDir = playerPos.current.clone().sub(ePos).normalize();
       seekDir = projectOnTangent(seekDir, eUp);

       // Minimal random movement, mostly locked on
       // Very slight separation to prevent stacking
       enemies.current.forEach((other, j) => {
           if (i !== j) {
               const dist = ePos.distanceTo(other.position);
               if (dist < ENEMY_RADIUS * 2) {
                    const away = ePos.clone().sub(other.position).normalize();
                    const awayTangent = projectOnTangent(away, eUp);
                    seekDir.add(awayTangent.multiplyScalar(1.0));
               }
           }
       });

       // Tree Avoidance (still needed so they don't clip through trees)
       trees.forEach(treePos => {
           const dist = ePos.distanceTo(treePos);
           if (dist < TREE_CANOPY_RADIUS + ENEMY_RADIUS + 1.0) {
               const away = ePos.clone().sub(treePos).normalize();
               const awayTangent = projectOnTangent(away, eUp);
               seekDir.add(awayTangent.multiplyScalar(3.0));
           }
       });
       
       seekDir.normalize();

       const eAngle = (ENEMY_SPEED * delta) / PLANET_RADIUS;
       const eAxis = new THREE.Vector3().crossVectors(eUp, seekDir).normalize();
       const eQ = new THREE.Quaternion().setFromAxisAngle(eAxis, eAngle);
       enemy.position.applyQuaternion(eQ);

       if (enemyMeshes.current[i]) {
           enemyMeshes.current[i].position.copy(enemy.position);
           const m = new THREE.Matrix4().lookAt(enemy.position, enemy.position.clone().add(seekDir), eUp);
           enemyMeshes.current[i].quaternion.setFromRotationMatrix(m);
       }

       if (enemy.position.distanceTo(playerPos.current) < PLAYER_RADIUS + ENEMY_RADIUS) {
           onGameOver();
       }
    });

    // --- 4. Package Collection ---
    const collectedIds: number[] = [];
    
    packages.forEach(p => {
        if (p.active && p.position.distanceTo(playerPos.current) < PLAYER_RADIUS + PACKAGE_SIZE + 0.5) {
            collectedIds.push(p.id);
        }
    });

    if (collectedIds.length > 0) {
        setPackages(prev => {
             const next = prev.map(p => collectedIds.includes(p.id) ? { ...p, active: false } : p);
             const remaining = next.filter(p => p.active).length;
             if (remaining === 0) onWin();
             return next;
        });
        onScoreUpdate(collectedIds.length * 100);
    }
  });

  return (
    <>
      <color attach="background" args={['#000000']} />
      <Stars radius={100} depth={50} count={5000} factor={4} saturation={0} fade speed={1} />
      <ambientLight intensity={0.4} />
      <directionalLight position={[20, 30, 20]} intensity={1.5} castShadow shadow-mapSize={[2048, 2048]} />
      <Environment preset="night" />

      {/* Planet Surface (Light Green) */}
      <mesh receiveShadow>
        <sphereGeometry args={[PLANET_RADIUS, 64, 64]} />
        <meshStandardMaterial color="#86efac" roughness={0.8} metalness={0.1} />
      </mesh>
      
      {/* Grass on Surface */}
      <Grass />

      {/* Trees */}
      {trees.map((pos, i) => <Tree key={i} position={pos} />)}

      {/* Packages */}
      {packages.map(p => (
         <Package key={p.id} position={p.position} active={p.active} />
      ))}

      {/* Player Mesh (Yellow Ball) */}
      <mesh ref={playerMesh} castShadow receiveShadow>
        <sphereGeometry args={[PLAYER_RADIUS, 32, 32]} />
        <meshStandardMaterial color="#facc15" roughness={0.2} metalness={0.3} emissive="#facc15" emissiveIntensity={0.2} />
        <group position={[0, 0, PLAYER_RADIUS]}> 
             <mesh position={[0.15, 0.1, 0]}>
                <sphereGeometry args={[0.08, 16, 16]} />
                <meshBasicMaterial color="black" />
             </mesh>
             <mesh position={[-0.15, 0.1, 0]}>
                <sphereGeometry args={[0.08, 16, 16]} />
                <meshBasicMaterial color="black" />
             </mesh>
        </group>
      </mesh>

      {/* Enemy Meshes (Red Balls) */}
      {enemies.current.map((e, i) => (
        <mesh 
            key={i} 
            ref={el => enemyMeshes.current[i] = el!} 
            position={e.position}
            castShadow
        >
             <sphereGeometry args={[ENEMY_RADIUS, 32, 32]} />
             <meshStandardMaterial color="#dc2626" roughness={0.2} />
             <pointLight distance={3} intensity={1} color="#ef4444" />
             <mesh position={[0.15, 0.15, 0.25]}>
                <sphereGeometry args={[0.1, 8, 8]} />
                <meshBasicMaterial color="white" />
                <mesh position={[0, 0, 0.08]}>
                    <sphereGeometry args={[0.04, 8, 8]} />
                    <meshBasicMaterial color="black" />
                </mesh>
             </mesh>
             <mesh position={[-0.15, 0.15, 0.25]}>
                <sphereGeometry args={[0.1, 8, 8]} />
                <meshBasicMaterial color="white" />
                 <mesh position={[0, 0, 0.08]}>
                    <sphereGeometry args={[0.04, 8, 8]} />
                    <meshBasicMaterial color="black" />
                </mesh>
             </mesh>
        </mesh>
      ))}
    </>
  );
};

const App = () => {
  const [score, setScore] = useState(0);
  const [gameState, setGameState] = useState<'playing' | 'gameover' | 'won'>('playing');
  const [key, setKey] = useState(0); 
  
  // Lifted Controls State
  const controlsRef = useRef<ControlState>({ forward: false, backward: false, left: false, right: false });

  // Input Listeners
  useEffect(() => {
    const handleKey = (e: KeyboardEvent, isDown: boolean) => {
      switch(e.code) {
        case 'KeyW': case 'ArrowUp': controlsRef.current.forward = isDown; break;
        case 'KeyS': case 'ArrowDown': controlsRef.current.backward = isDown; break;
        case 'KeyA': case 'ArrowLeft': controlsRef.current.left = isDown; break;
        case 'KeyD': case 'ArrowRight': controlsRef.current.right = isDown; break;
      }
    };
    const down = (e: KeyboardEvent) => handleKey(e, true);
    const up = (e: KeyboardEvent) => handleKey(e, false);
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, []);
  
  const setControl = (key: keyof ControlState, val: boolean) => {
      controlsRef.current[key] = val;
  };

  const handleScore = (points: number) => setScore(s => s + points);
  const handleGameOver = () => setGameState('gameover');
  const handleWin = () => setGameState('won');

  const restart = () => {
    setScore(0);
    setGameState('playing');
    setKey(k => k + 1);
    controlsRef.current = { forward: false, backward: false, left: false, right: false };
  };

  return (
    <div className="w-full h-[100dvh] bg-slate-950 text-white relative overflow-hidden select-none touch-none">
      
      {/* Game Title & Controls HUD */}
      <div className="absolute top-6 left-6 z-10 flex flex-col items-start gap-4 pointer-events-none">
         <h1 className="text-3xl md:text-4xl font-black text-red-600 drop-shadow-lg tracking-tight leading-none stroke-black" style={{ textShadow: '2px 2px 0 #000' }}>
           EAT THAT<br/>SATAY GORENG<br/>CIK KIAH
         </h1>
         
         {/* Hidden on small screens as they use keypad */}
         <div className="hidden md:block bg-black/30 backdrop-blur-2xl p-4 rounded-xl border border-white/10 space-y-2 shadow-2xl">
            <p className="font-bold text-white/80 mb-2 border-b border-white/10 pb-2 text-xs">CONTROLS (INVERTED)</p>
            <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-white/70">
              <div className="flex items-center gap-2"><span className="w-5 h-5 flex items-center justify-center bg-white/10 rounded font-bold text-white">W</span> Fwd</div>
              <div className="flex items-center gap-2"><span className="w-5 h-5 flex items-center justify-center bg-white/10 rounded font-bold text-white">S</span> Back</div>
              <div className="flex items-center gap-2"><span className="w-5 h-5 flex items-center justify-center bg-white/10 rounded font-bold text-white">A</span> Right</div>
              <div className="flex items-center gap-2"><span className="w-5 h-5 flex items-center justify-center bg-white/10 rounded font-bold text-white">D</span> Left</div>
            </div>
         </div>
      </div>

      {/* Score HUD */}
      <div className="absolute top-6 right-6 z-10 flex items-center gap-3 bg-black/20 backdrop-blur-xl px-6 py-3 rounded-full border border-white/20 shadow-xl">
        <Trophy className="text-yellow-400" size={24} />
        <span className="text-2xl font-bold font-mono">{score}</span>
      </div>
      
      {/* Virtual Keypad */}
      <div className="absolute bottom-8 right-8 z-40 grid grid-cols-3 gap-2 md:gap-3">
          <div />
          <KeypadBtn icon={<ChevronUp size={32} />} onActive={(v) => setControl('forward', v)} />
          <div />
          <KeypadBtn icon={<ChevronLeft size={32} />} onActive={(v) => setControl('left', v)} />
          <KeypadBtn icon={<ChevronDown size={32} />} onActive={(v) => setControl('backward', v)} />
          <KeypadBtn icon={<ChevronRight size={32} />} onActive={(v) => setControl('right', v)} />
      </div>

      {/* Game Over / Win Modal */}
      {gameState !== 'playing' && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md animate-in fade-in duration-300">
          <div className="bg-neutral-900/90 p-10 rounded-3xl border border-white/10 shadow-2xl text-center max-w-md w-full transform scale-100 transition-all">
            <div className="flex justify-center mb-6">
              {gameState === 'won' ? (
                <Trophy size={64} className="text-yellow-400 animate-bounce" />
              ) : (
                <Skull size={64} className="text-red-500 animate-pulse" />
              )}
            </div>
            
            <h2 className={`text-4xl font-black mb-2 ${gameState === 'won' ? 'text-yellow-400' : 'text-red-500'}`}>
              {gameState === 'won' ? 'VICTORY!' : 'GAME OVER'}
            </h2>
            
            <p className="text-neutral-400 mb-8 text-lg">
              {gameState === 'won' ? 'All Satay Goreng secured!' : 'Cik Kiah caught you!'}
            </p>
            
            <div className="bg-neutral-800 rounded-xl p-4 mb-8">
                <p className="text-neutral-400 text-sm uppercase tracking-wider mb-1">Final Score</p>
                <p className="text-3xl font-mono font-bold text-white">{score}</p>
            </div>

            <button 
              onClick={restart}
              className="w-full flex items-center justify-center gap-2 bg-white text-black font-bold py-4 px-8 rounded-xl hover:bg-neutral-200 transition-colors active:scale-95"
            >
              <RefreshCw size={20} />
              Play Again
            </button>
          </div>
        </div>
      )}

      <Canvas shadows key={key} dpr={[1, 2]}>
        <Suspense fallback={<Html center><div className="text-white font-mono animate-pulse">Loading Universe...</div></Html>}>
          <Game 
              onScoreUpdate={handleScore}
              onGameOver={handleGameOver}
              onWin={handleWin}
              controls={controlsRef}
          />
        </Suspense>
      </Canvas>
    </div>
  );
};

export default App;