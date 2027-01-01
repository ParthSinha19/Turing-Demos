import { useRef } from "react";
import type * as THREE from "three";
import { Blob, Eye, Segment, type Paint } from "../parts";
import type { RigProps } from "./joints";

export function Frog({ animal, joints }: RigProps) {
  const j = joints.current;
  const throat = useRef<THREE.Group>(null);
  const skin: Paint = { color: animal.color, rough: 0.32 };
  const back: Paint = { color: "#1d7f45", rough: 0.35 };
  const under: Paint = { color: "#f1e6a2", rough: 0.4 };

  // The pale pouch under the chin swells as the frog breathes and calls.
  j.extra = (t) => {
    const puff = 1 + Math.max(0, Math.sin(t * 5)) * 0.35 * (Math.sin(t * 0.7) > 0.2 ? 1 : 0.15);
    throat.current?.scale.setScalar(puff);
  };

  return (
    <group>
      <group ref={(g) => void (j.torso = g)} position={[0, 0.24, 0]}>
        <Blob size={[0.3, 0.19, 0.36]} paint={skin} rotate={[-0.3, 0, 0]} />
        <Blob at={[0, -0.05, 0.05]} size={[0.25, 0.14, 0.3]} paint={under} rotate={[-0.3, 0, 0]} />
        {[
          [-0.1, 0.17, -0.06],
          [0.12, 0.16, -0.14],
          [0.04, 0.19, 0.02],
        ].map(([x, y, z], i) => (
          <Blob key={i} at={[x!, y!, z!]} size={[0.06, 0.025, 0.07]} paint={back} />
        ))}
      </group>

      <group position={[0, 0.36, 0.2]} ref={(g) => void (j.head = g)}>
        <Blob size={[0.24, 0.13, 0.2]} paint={skin} />
        <group ref={throat} position={[0, -0.1, 0.1]}>
          <Blob size={[0.13, 0.07, 0.09]} paint={under} />
        </group>
        {[-1, 1].map((side, i) => (
          <group key={side} position={[side * 0.14, 0.11, 0.04]}>
            <Blob size={[0.09, 0.09, 0.09]} paint={skin} />
            <Eye
              ref={(g) => void (j.eyes[i] = g)}
              at={[side * 0.02, 0.025, 0.065]}
              r={0.052}
              iris="#e0b21e"
            />
          </group>
        ))}
      </group>

      {/* Folded hind legs: thigh forward, shin back, long toes */}
      {[-1, 1].map((side, i) => (
        <group key={side} position={[side * 0.24, 0.2, -0.18]}>
          <group ref={(g) => void (j.legs[i + 2] = g)}>
            <group rotation={[-1.9, side * 0.35, 0]}>
              <Segment length={0.27} r0={0.1} r1={0.06} paint={skin} />
              <group position={[0, -0.27, 0]} rotation={[2.5, 0, 0]}>
                <Segment length={0.25} r0={0.055} r1={0.035} paint={back} />
              </group>
            </group>
            {[-0.4, 0, 0.4].map((a) => (
              <group
                key={a}
                position={[side * 0.08, -0.17, -0.02]}
                rotation={[-Math.PI / 2, 0, a + side * -0.3]}
              >
                <Segment length={0.2} r0={0.025} r1={0.016} paint={under} />
              </group>
            ))}
          </group>
        </group>
      ))}
      {[-1, 1].map((side, i) => (
        <group key={side} position={[side * 0.18, 0.22, 0.2]}>
          <group ref={(g) => void (j.legs[i] = g)}>
            <group rotation={[-0.35, 0, side * 0.3]}>
              <Segment length={0.2} r0={0.05} r1={0.035} paint={skin} />
            </group>
            {[-0.5, 0, 0.5].map((a) => (
              <group key={a} position={[side * 0.06, -0.2, 0.07]} rotation={[-Math.PI / 2, 0, a]}>
                <Segment length={0.11} r0={0.02} r1={0.014} paint={under} />
              </group>
            ))}
          </group>
        </group>
      ))}
    </group>
  );
}
