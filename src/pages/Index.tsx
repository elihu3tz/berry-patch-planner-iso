
// src/pages/Index.tsx
import React from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls, ContactShadows } from "@react-three/drei";
import BlueberryDemo from "@/components/BlueberryDemo";

const Index = () => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-yellow-50 to-blue-100 flex flex-col items-center justify-center">
      <div className="w-full max-w-2xl aspect-[16/9] rounded-xl overflow-hidden shadow-lg bg-white">
        <Canvas
          camera={{ position: [2, 2, 4], fov: 44 }}
          shadows
        >
          <ambientLight intensity={0.54} />
          <directionalLight
            intensity={0.88}
            castShadow
            position={[4, 8, 4]}
            shadow-mapSize-width={2048}
            shadow-mapSize-height={2048}
            shadow-bias={-0.0004}
          />
          <BlueberryDemo />
          <ContactShadows
            position={[0, 0, 0]}
            opacity={0.19}
            blur={1.7}
            scale={2.5}
            far={1.6}
          />
          <OrbitControls
            enablePan={false}
            minPolarAngle={0.18 * Math.PI}
            maxPolarAngle={0.72 * Math.PI}
            minDistance={2.8}
            maxDistance={7}
            target={[0, 0.37, 0]}
          />
        </Canvas>
      </div>
      <div className="mt-6 text-center text-slate-800 font-medium text-lg select-none">
        דמו חממת אוכמניות – רכיבי 3D לפי README
      </div>
    </div>
  );
};

export default Index;

