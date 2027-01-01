import { useRef } from "react";
import type * as THREE from "three";
import { Blob, Eye, Segment, type Paint } from "../parts";
import type { RigProps } from "./joints";

export function Seal({ animal, joints }: RigProps) {
  const j = joints.current;
  const rear = useRef<THREE.Group>(null);
  const chest = useRef<THREE.Group>(null);
  const hide: Paint = { color: animal.color, coat: "fur", rough: 0.45 };
  const under: Paint = { color: animal.accentColor, coat: "fur", rough: 0.5 };
  const flipper: Paint = { color: "#4d545f", rough: 0.4 };

  // Seals shuffle by humping along: chest lifts, then the rear follows.
  j.extra = (t, pace, _graze, step) => {
    const hump = Math.sin(step) * pace;
    if (chest.current)
      chest.current.rotation.x = -Math.max(0, hump) * 0.22 + Math.sin(t * 0.6) * 0.06;
    if (rear.current) rear.current.rotation.x = Math.max(0, -hump) * 0.28;
  };

  return (
    <group>
      <group ref={(g) => void (j.torso = g)} position={[0, 0.27, 0]}>
        <Blob size={[0.31, 0.28, 0.48]} paint={hide} />
        <Blob at={[0, -0.08, 0.04]} size={[0.27, 0.22, 0.44]} paint={under} />
      </group>

      <group ref={rear} position={[0, 0.22, -0.28]}>
        <Blob at={[0, 0, -0.18]} size={[0.22, 0.19, 0.34]} paint={hide} />
        <Blob at={[0, -0.05, -0.47]} size={[0.11, 0.1, 0.2]} paint={hide} />
        <group position={[0, -0.1, -0.62]}>
          {[-1, 1].map((side, i) => (
            <group key={side} ref={(g) => void (j.tail[i] = g)}>
              <Blob
                at={[side * 0.1, 0, -0.1]}
                size={[0.08, 0.03, 0.19]}
                rotate={[0, side * -0.55, 0]}
                paint={flipper}
              />
            </group>
          ))}
        </group>
      </group>

      {[-1, 1].map((side) => (
        <group
          key={side}
          position={[side * 0.28, 0.17, 0.2]}
          rotation={[0, side * 0.45, side * -0.5]}
        >
          <Blob at={[side * 0.13, -0.05, 0]} size={[0.2, 0.035, 0.1]} paint={flipper} />
        </group>
      ))}

      <group ref={chest} position={[0, 0.3, 0.22]}>
        <group rotation={[0.55, 0, 0]}>
          <group rotation={[Math.PI, 0, 0]}>
            <Segment length={0.38} r0={0.27} r1={0.17} paint={hide} />
          </group>
        </group>
        <group position={[0, 0.36, 0.22]}>
          <group ref={(g) => void (j.neck = g)}>
            <group ref={(g) => void (j.head = g)} position={[0, 0.06, 0.03]}>
              <Blob size={[0.19, 0.18, 0.2]} paint={hide} />
              {[-1, 1].map((side, i) => (
                <group key={side}>
                  <Blob at={[side * 0.065, -0.06, 0.18]} size={[0.085, 0.07, 0.08]} paint={under} />
                  <Eye ref={(g) => void (j.eyes[i] = g)} at={[side * 0.12, 0.04, 0.14]} r={0.045} />
                  {[-0.02, 0.02].map((y) => (
                    <group
                      key={y}
                      position={[side * 0.11, y - 0.07, 0.22]}
                      rotation={[0, 0, side * (Math.PI / 2 + y * 8)]}
                    >
                      <Segment length={0.15} r0={0.005} r1={0.002} paint={{ color: "#eef1f4" }} />
                    </group>
                  ))}
                </group>
              ))}
              <Blob
                at={[0, -0.02, 0.25]}
                size={[0.045, 0.032, 0.03]}
                paint={{ color: "#1d1b1f", rough: 0.2 }}
              />
            </group>
          </group>
        </group>
      </group>
    </group>
  );
}
