import { Blob, Eye, Segment, Spike, type Paint } from "../parts";
import type { RigProps } from "./joints";

export function Bird({ animal, joints }: RigProps) {
  const id = animal.id;
  const j = joints.current;
  const penguin = id === "penguin";
  const owl = id === "owl";
  const toucan = id === "toucan";
  const parrot = id === "parrot";

  const plumage: Paint = { color: animal.color, coat: "feathers" };
  const chest: Paint = {
    color: parrot ? "#f3d34a" : toucan ? "#f7e9b0" : animal.accentColor,
    coat: "feathers",
  };
  const wingPaint: Paint = parrot ? { color: "#1f9d6c", coat: "feathers" } : plumage;
  const tip: Paint = { color: parrot ? "#2a66c9" : owl ? "#5a422c" : "#15151f", coat: "feathers" };
  const horn: Paint = { color: "#e09a34", rough: 0.5 };

  return (
    <group>
      {[-1, 1].map((side, i) => (
        <group key={side} position={[side * 0.12, 0.24, 0.02]}>
          <group ref={(g) => void (j.legs[i] = g)}>
            <Segment length={0.19} r0={0.045} r1={0.03} paint={horn} />
            {[-0.45, 0, 0.45].map((a) => (
              <group key={a} position={[0, -0.2, 0]} rotation={[-Math.PI / 2, 0, a]}>
                <Segment length={0.13} r0={0.027} r1={0.01} paint={horn} />
              </group>
            ))}
          </group>
        </group>
      ))}

      <group ref={(g) => void (j.torso = g)} position={[0, 0.56, 0]}>
        <Blob size={[0.28, 0.4, 0.28]} paint={plumage} rotate={[0.14, 0, 0]} />
        <Blob at={[0, -0.04, 0.09]} size={[0.22, 0.33, 0.22]} paint={chest} />
        {/* Wings hinge at the shoulder and end in long flight feathers */}
        {[-1, 1].map((side, i) => (
          <group
            key={side}
            position={[side * 0.24, 0.17, -0.02]}
            ref={(g) => void (j.wings[i] = g)}
          >
            <Blob at={[side * 0.05, -0.19, 0]} size={[0.07, 0.27, 0.17]} paint={wingPaint} />
            {[0, 1, 2].map((f) => (
              <Blob
                key={f}
                at={[side * 0.055, -0.38 - f * 0.01, 0.04 - f * 0.08]}
                size={[0.025, 0.14 - (penguin ? 0.04 : 0), 0.045]}
                rotate={[0.25 + f * 0.12, 0, 0]}
                paint={penguin ? plumage : tip}
              />
            ))}
          </group>
        ))}
      </group>

      {/* Tail fan */}
      <group position={[0, 0.34, -0.22]}>
        <group ref={(g) => void (j.tail[0] = g)}>
          {[-1, 0, 1].map((f) => (
            <Blob
              key={f}
              at={[f * 0.055, parrot ? -0.16 : -0.06, -0.08]}
              size={[0.045, 0.02, parrot ? 0.3 : 0.15]}
              rotate={[parrot ? -0.8 : -0.55, f * 0.22, 0]}
              paint={parrot ? (f ? tip : { color: animal.accentColor, coat: "feathers" }) : plumage}
            />
          ))}
        </group>
      </group>

      <group position={[0, 0.88, 0.03]}>
        <group ref={(g) => void (j.neck = g)}>
          <group ref={(g) => void (j.head = g)} position={[0, 0.12, 0.02]}>
            <Blob size={owl ? [0.26, 0.22, 0.22] : [0.18, 0.18, 0.19]} paint={plumage} />
            {toucan && <Blob at={[0, -0.07, 0.08]} size={[0.13, 0.11, 0.13]} paint={chest} />}
            {penguin && <Blob at={[0, -0.04, 0.08]} size={[0.14, 0.12, 0.12]} paint={chest} />}
            {owl &&
              [-1, 1].map((side) => (
                <group key={side}>
                  <Blob at={[side * 0.1, 0.01, 0.15]} size={[0.11, 0.12, 0.07]} paint={chest} />
                  <Spike
                    at={[side * 0.17, 0.21, 0]}
                    rotate={[0, 0, -side * 0.45]}
                    r={0.055}
                    height={0.14}
                    paint={plumage}
                  />
                </group>
              ))}
            {[-1, 1].map((side, i) => (
              <Eye
                key={side}
                ref={(g) => void (j.eyes[i] = g)}
                at={owl ? [side * 0.1, 0.03, 0.215] : [side * 0.12, 0.04, 0.13]}
                r={owl ? 0.055 : 0.032}
                iris={owl ? "#d8901c" : "#3a2008"}
              />
            ))}
            {toucan ? (
              <group position={[0, -0.01, 0.17]}>
                <Blob
                  at={[0, 0, 0.17]}
                  size={[0.055, 0.09, 0.22]}
                  paint={{ color: "#f59e0b", rough: 0.4 }}
                />
                <Blob
                  at={[0, -0.01, 0.36]}
                  size={[0.035, 0.055, 0.07]}
                  paint={{ color: "#d9472f", rough: 0.4 }}
                />
              </group>
            ) : (
              <Spike
                at={[0, -0.04, owl ? 0.23 : 0.23]}
                rotate={[parrot || owl ? 2.35 : Math.PI / 2, 0, 0]}
                r={parrot ? 0.075 : 0.05}
                height={penguin ? 0.2 : 0.13}
                paint={parrot ? { color: "#2c2a28", rough: 0.35 } : horn}
              />
            )}
            {parrot && (
              <Blob
                at={[0, 0.16, 0.05]}
                size={[0.07, 0.05, 0.11]}
                paint={{ color: animal.accentColor }}
              />
            )}
          </group>
        </group>
      </group>
    </group>
  );
}
