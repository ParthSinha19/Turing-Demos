import { useRef, type ReactNode } from "react";
import type * as THREE from "three";
import { Blob, Eye, Segment, Spike, type Paint, type Vec } from "../parts";
import { speciesOf } from "../species";
import type { RigProps } from "./joints";

interface Shape {
  /** Height of the hip joint. */
  hip: number;
  /** Torso half-width, half-height and half-length. */
  body: Vec;
  leg: number;
  neck: { length: number; tilt: number; r: number };
  head: Vec;
  muzzle: { length: number; r: number };
  ear: { w: number; h: number; spread: number; round?: boolean };
  tail: { parts: number; length: number; r: number; tilt: number; tip?: boolean };
}

const DEFAULT: Shape = {
  hip: 0.55,
  body: [0.24, 0.26, 0.48],
  leg: 0.075,
  neck: { length: 0.24, tilt: 0.75, r: 0.14 },
  head: [0.18, 0.17, 0.2],
  muzzle: { length: 0.2, r: 0.09 },
  ear: { w: 0.07, h: 0.17, spread: 0.11 },
  tail: { parts: 3, length: 0.16, r: 0.05, tilt: -0.9 },
};

// prettier-ignore
const SHAPES: Record<string, Partial<Shape>> = {
  fox: { hip: 0.48, body: [0.2, 0.22, 0.44], leg: 0.062, head: [0.17, 0.15, 0.17], muzzle: { length: 0.22, r: 0.075 }, ear: { w: 0.085, h: 0.22, spread: 0.11 }, tail: { parts: 3, length: 0.2, r: 0.13, tilt: -1.25, tip: true } },
  "arctic-fox": { hip: 0.42, body: [0.22, 0.23, 0.4], leg: 0.065, head: [0.18, 0.16, 0.17], muzzle: { length: 0.17, r: 0.075 }, ear: { w: 0.07, h: 0.13, spread: 0.11 }, tail: { parts: 3, length: 0.18, r: 0.15, tilt: -1.2, tip: true } },
  rabbit: { hip: 0.26, body: [0.2, 0.22, 0.3], leg: 0.07, neck: { length: 0.14, tilt: 0.5, r: 0.13 }, head: [0.16, 0.15, 0.17], muzzle: { length: 0.08, r: 0.08 }, ear: { w: 0.06, h: 0.42, spread: 0.075 }, tail: { parts: 1, length: 0.04, r: 0.11, tilt: -1.4 } },
  deer: { hip: 0.86, body: [0.23, 0.26, 0.5], leg: 0.062, neck: { length: 0.5, tilt: 0.55, r: 0.12 }, head: [0.14, 0.14, 0.18], muzzle: { length: 0.2, r: 0.07 }, ear: { w: 0.07, h: 0.22, spread: 0.13 }, tail: { parts: 1, length: 0.14, r: 0.07, tilt: -0.6 } },
  hedgehog: { hip: 0.14, body: [0.27, 0.25, 0.36], leg: 0.055, neck: { length: 0.04, tilt: 1.3, r: 0.13 }, head: [0.14, 0.12, 0.15], muzzle: { length: 0.16, r: 0.06 }, ear: { w: 0.04, h: 0.06, spread: 0.09, round: true }, tail: { parts: 0, length: 0, r: 0, tilt: 0 } },
  squirrel: { hip: 0.27, body: [0.17, 0.2, 0.28], leg: 0.055, neck: { length: 0.14, tilt: 0.5, r: 0.1 }, head: [0.14, 0.13, 0.15], muzzle: { length: 0.08, r: 0.065 }, ear: { w: 0.05, h: 0.14, spread: 0.08 }, tail: { parts: 4, length: 0.15, r: 0.15, tilt: 2.6 } },
  "polar-bear": { hip: 0.58, body: [0.37, 0.38, 0.6], leg: 0.14, neck: { length: 0.28, tilt: 1.1, r: 0.2 }, head: [0.2, 0.18, 0.22], muzzle: { length: 0.22, r: 0.11 }, ear: { w: 0.06, h: 0.09, spread: 0.14, round: true }, tail: { parts: 1, length: 0.06, r: 0.08, tilt: -1 } },
  monkey: { hip: 0.46, body: [0.2, 0.23, 0.34], leg: 0.065, neck: { length: 0.18, tilt: 0.35, r: 0.11 }, head: [0.17, 0.17, 0.16], muzzle: { length: 0.08, r: 0.1 }, ear: { w: 0.08, h: 0.1, spread: 0.19, round: true }, tail: { parts: 6, length: 0.16, r: 0.04, tilt: -2.3 } },
  zebra: { hip: 0.78, body: [0.27, 0.3, 0.54], leg: 0.08, neck: { length: 0.46, tilt: 0.65, r: 0.16 }, head: [0.14, 0.15, 0.2], muzzle: { length: 0.22, r: 0.09 }, ear: { w: 0.065, h: 0.2, spread: 0.1 }, tail: { parts: 3, length: 0.2, r: 0.035, tilt: -0.5, tip: true } },
  giraffe: { hip: 1.06, body: [0.27, 0.31, 0.46], leg: 0.08, neck: { length: 1.05, tilt: 0.4, r: 0.14 }, head: [0.13, 0.14, 0.18], muzzle: { length: 0.22, r: 0.08 }, ear: { w: 0.05, h: 0.17, spread: 0.14 }, tail: { parts: 3, length: 0.24, r: 0.03, tilt: -0.35, tip: true } },
  elephant: { hip: 0.72, body: [0.46, 0.48, 0.66], leg: 0.17, neck: { length: 0.14, tilt: 1.1, r: 0.3 }, head: [0.32, 0.34, 0.28], muzzle: { length: 0, r: 0 }, ear: { w: 0.34, h: 0.4, spread: 0.36, round: true }, tail: { parts: 3, length: 0.2, r: 0.04, tilt: -0.3, tip: true } },
  lion: { hip: 0.62, body: [0.27, 0.29, 0.54], leg: 0.105, neck: { length: 0.24, tilt: 0.85, r: 0.18 }, head: [0.2, 0.19, 0.2], muzzle: { length: 0.14, r: 0.11 }, ear: { w: 0.075, h: 0.09, spread: 0.15, round: true }, tail: { parts: 4, length: 0.19, r: 0.035, tilt: -0.7, tip: true } },
};

export function Quadruped({ animal, joints }: RigProps) {
  const id = animal.id;
  const s: Shape = { ...DEFAULT, ...SHAPES[id] };
  const j = joints.current;
  const coat = speciesOf(id).coat;
  const [bw, bh, bl] = s.body;
  const [hw, hh, hl] = s.head;

  const zebra = id === "zebra";
  const lion = id === "lion";
  const elephant = id === "elephant";
  const hedgehog = id === "hedgehog";
  const pale = id === "arctic-fox" || id === "polar-bear";

  const base = zebra ? "#f4f1ea" : animal.color;
  const mark = zebra ? "#1d1a19" : animal.accentColor;
  const fur: Paint = { color: base, coat, mark };
  const belly: Paint = {
    color: elephant || id === "giraffe" ? base : zebra ? "#f4f1ea" : animal.accentColor,
    coat: "fur",
  };
  const dark: Paint = { color: "#2c1f18", rough: 0.6 };
  const sock: Paint = id === "fox" ? { color: "#3a271d", coat: "fur" } : fur;
  const hoofed = zebra || id === "deer" || id === "giraffe";

  const upper = s.hip * 0.52;
  const lower = s.hip - upper;

  const leg = (i: number, x: number, z: number) => {
    const back = i >= 2;
    return (
      <group key={i} position={[x, s.hip, z]}>
        <group ref={(g) => void (j.legs[i] = g)}>
          {/* Shoulder or haunch muscle */}
          <Blob size={[s.leg * 1.15, s.leg * 1.75, s.leg * (back ? 1.8 : 1.4)]} paint={fur} />
          <Segment length={upper} r0={s.leg * 1.2} r1={s.leg * 0.78} paint={fur} />
          <group position={[0, -upper, 0]} ref={(g) => void (j.knees[i] = g)}>
            <Segment length={lower - s.leg * 0.5} r0={s.leg * 0.8} r1={s.leg * 0.65} paint={sock} />
            <Blob
              at={[0, -lower + s.leg * 0.55, s.leg * 0.3]}
              size={[s.leg * 0.92, s.leg * 0.55, s.leg * (s.leg > 0.12 ? 1.0 : 1.25)]}
              paint={hoofed ? dark : sock}
            />
          </group>
        </group>
      </group>
    );
  };

  const tail = (i: number): ReactNode => {
    if (i >= s.tail.parts) return null;
    const bushy = id === "squirrel" || id === "fox" || id === "arctic-fox";
    const last = i === s.tail.parts - 1;
    const girth = [0.5, 0.95, 1, 0.72, 0.4];
    const r = bushy ? s.tail.r * girth[i]! : s.tail.r * (1 - i * 0.08);
    const next = bushy ? s.tail.r * girth[i + 1]! : r * 0.9;
    const paint = last && s.tail.tip ? (lion || zebra ? { color: mark } : belly) : fur;
    return (
      <group
        ref={(g) => void (j.tail[i] = g)}
        position={[0, i ? -s.tail.length : 0, 0]}
        // Squirrel and monkey tails curl back on themselves along their length.
        rotation={[i === 0 ? 0 : id === "squirrel" ? -0.5 : id === "monkey" ? 0.55 : 0.12, 0, 0]}
      >
        <Segment
          length={s.tail.length}
          r0={Math.max(r, 0.03)}
          r1={Math.max(next, 0.025)}
          paint={paint}
        />
        {last && s.tail.tip && (
          <Blob
            at={[0, -s.tail.length - r * 0.3, 0]}
            size={bushy ? [r * 0.8, r * 1.3, r * 0.8] : [r * 2, r * 3, r * 2]}
            paint={paint}
          />
        )}
        {tail(i + 1)}
      </group>
    );
  };

  const ear = (i: number) => {
    const side = i ? 1 : -1;
    const { w, h, spread, round } = s.ear;
    return (
      <group
        key={i}
        position={[side * spread, elephant ? 0.04 : hh * 0.78, elephant ? -0.06 : -hl * 0.15]}
        ref={(g) => {
          j.ears[i] = g;
          if (g) g.userData["rest"] = round ? 0.05 : 0.22;
        }}
      >
        <Blob
          at={elephant ? [side * 0.12, 0, 0] : [0, h * 0.42, 0]}
          size={[w, round ? h * 0.75 : h * 0.6, elephant ? 0.04 : w * 0.45]}
          paint={zebra ? { color: "#e9e4da" } : fur}
          rotate={elephant ? [0, side * -0.4, 0] : [0, 0, 0]}
        >
          <Blob
            at={[0, 0, w * 0.25]}
            size={[w * 0.6, h * 0.42, elephant ? 0.03 : w * 0.3]}
            paint={{ color: elephant ? "#b89d9a" : "#d79a8c", rough: 0.9 }}
          />
        </Blob>
      </group>
    );
  };

  return (
    <group>
      {leg(0, -bw * 0.62, bl * 0.62)}
      {leg(1, bw * 0.62, bl * 0.62)}
      {leg(2, -bw * 0.68, -bl * 0.6)}
      {leg(3, bw * 0.68, -bl * 0.6)}

      <group ref={(g) => void (j.torso = g)} position={[0, s.hip + bh * 0.35, 0]}>
        {/* Ribcage, chest and rump overlap into one continuous back */}
        <Blob size={[bw, bh, bl]} paint={fur} rotate={zebra ? [Math.PI / 2, 0, 0] : [0, 0, 0]} />
        <Blob at={[0, bh * 0.08, bl * 0.48]} size={[bw * 0.93, bh * 0.96, bl * 0.52]} paint={fur} />
        <Blob
          at={[0, bh * 0.04, -bl * 0.52]}
          size={[bw * 0.95, bh * 0.94, bl * 0.52]}
          paint={fur}
        />
        <Blob
          at={[0, -bh * 0.3, bl * 0.06]}
          size={[bw * 0.86, bh * 0.76, bl * 0.86]}
          paint={belly}
        />
        {hedgehog &&
          Array.from({ length: 90 }).map((_, i) => {
            // Even spiral of spines over the back.
            const y = 0.05 + (i / 90) * 0.93;
            const a = i * 2.39996;
            const r = Math.sqrt(1 - y * y);
            const n: Vec = [Math.cos(a) * r, y, Math.sin(a) * r * 0.9 - 0.12];
            return (
              <Spike
                key={i}
                at={[n[0] * bw * 1.08, n[1] * bh * 1.08, n[2] * bl * 1.05]}
                rotate={[n[2] * 1.15 - 0.4, 0, -n[0] * 1.15]}
                r={0.028}
                height={0.16}
                paint={{ color: i % 3 ? "#5b4a3c" : "#b7a58c" }}
              />
            );
          })}
      </group>

      {/* Neck pivots at the shoulders so the head can reach the ground */}
      <group position={[0, s.hip + bh * 0.72, bl * 0.72]}>
        <group ref={(g) => void (j.neck = g)}>
          <group rotation={[s.neck.tilt, 0, 0]}>
            <group rotation={[Math.PI, 0, 0]}>
              <Segment
                length={s.neck.length}
                r0={s.neck.r * 1.3}
                r1={s.neck.r * 0.85}
                paint={fur}
              />
            </group>
            {(zebra || id === "giraffe") &&
              Array.from({ length: 7 }).map((_, i) => (
                <Blob
                  key={i}
                  at={[0, (i / 7) * s.neck.length + 0.04, -s.neck.r * (1.05 - i * 0.03)]}
                  size={[0.025, 0.07, 0.05]}
                  paint={{ color: zebra ? "#1d1a19" : animal.accentColor }}
                />
              ))}
            <group position={[0, s.neck.length, 0]} rotation={[-s.neck.tilt, 0, 0]}>
              <group ref={(g) => void (j.head = g)} position={[0, hh * 0.35, hl * 0.35]}>
                <Blob size={[hw, hh, hl]} paint={fur} />
                {/* Muzzle, jaw and nose */}
                {!elephant && (
                  <group position={[0, -hh * 0.28, hl * 0.7]}>
                    <Blob
                      at={[0, 0, s.muzzle.length * 0.35]}
                      size={[s.muzzle.r, s.muzzle.r * 0.8, s.muzzle.length * 0.72]}
                      paint={zebra ? { color: "#3a3230" } : id === "fox" ? belly : fur}
                    />
                    <Blob
                      at={[0, -s.muzzle.r * 0.45, s.muzzle.length * 0.22]}
                      size={[s.muzzle.r * 0.7, s.muzzle.r * 0.38, s.muzzle.length * 0.55]}
                      paint={belly}
                    />
                    <Blob
                      at={[0, s.muzzle.r * 0.28, s.muzzle.length * 1.02]}
                      size={[s.muzzle.r * 0.42, s.muzzle.r * 0.3, s.muzzle.r * 0.3]}
                      paint={id === "rabbit" ? { color: "#d77f8c" } : dark}
                    />
                  </group>
                )}
                {[-1, 1].map((side, i) => (
                  <Eye
                    key={side}
                    ref={(g) => void (j.eyes[i] = g)}
                    at={[side * hw * 0.74, hh * 0.18, hl * 0.66]}
                    r={elephant ? 0.04 : Math.max(0.028, hw * 0.19)}
                    iris={pale ? "#170f0a" : "#4a2a10"}
                  />
                ))}
                {ear(0)}
                {ear(1)}

                {elephant && <Trunk joints={joints} paint={fur} />}
                {elephant &&
                  [-1, 1].map((side) => (
                    <Spike
                      key={side}
                      at={[side * 0.15, -0.28, 0.33]}
                      rotate={[2.2, 0, side * 0.12]}
                      r={0.04}
                      height={0.36}
                      paint={{ color: "#f3ecd8", rough: 0.35 }}
                    />
                  ))}
                {lion &&
                  Array.from({ length: 30 }).map((_, i) => {
                    const ring = i < 18;
                    const a = (i / (ring ? 18 : 12)) * Math.PI * 2;
                    return (
                      <Blob
                        key={i}
                        at={[
                          Math.cos(a) * hw * (ring ? 1.18 : 0.92),
                          Math.sin(a) * hh * (ring ? 1.18 : 0.92) - 0.02,
                          ring ? -0.05 : -0.14,
                        ]}
                        size={[0.085, 0.14, 0.085]}
                        rotate={[0, 0, a - Math.PI / 2]}
                        paint={{ color: i % 2 ? animal.accentColor : "#8f5a24", coat: "fur" }}
                      />
                    );
                  })}
                {id === "deer" && <Antlers />}
                {id === "giraffe" &&
                  [-0.07, 0.07].map((x) => (
                    <group key={x} position={[x, hh + 0.1, -0.04]}>
                      <Segment length={0.13} r0={0.022} r1={0.03} paint={fur} />
                      <Blob size={[0.04, 0.04, 0.04]} paint={dark} />
                    </group>
                  ))}
                {id === "rabbit" &&
                  [-1, 1].map((side) =>
                    [-0.02, 0.025].map((y) => (
                      <group
                        key={`${side}${y}`}
                        position={[side * 0.06, y - 0.05, 0.22]}
                        rotation={[0, 0, side * (Math.PI / 2 + y * 6)]}
                      >
                        <Segment length={0.16} r0={0.004} r1={0.002} paint={{ color: "#f6efe4" }} />
                      </group>
                    )),
                  )}
              </group>
            </group>
          </group>
        </group>
      </group>

      {s.tail.parts > 0 && (
        <group position={[0, s.hip + bh * 0.62, -bl * 0.96]} rotation={[-s.tail.tilt, 0, 0]}>
          {tail(0)}
        </group>
      )}
    </group>
  );
}

const TRUNK = [0.12, 0.105, 0.09, 0.075, 0.062, 0.052];

/** A chain of short sections that sways and curls, each following the one above. */
function Trunk({ joints, paint }: { joints: RigProps["joints"]; paint: Paint }) {
  const links = useRef<(THREE.Group | null)[]>([]);
  joints.current.extra = (t, _pace, graze) => {
    links.current.forEach((link, i) => {
      if (!link) return;
      link.rotation.x =
        -0.14 + Math.sin(t * 1.1 - i * 0.55) * 0.09 - graze * Math.max(0, i - 2) * 0.22;
      link.rotation.z = Math.sin(t * 0.8 - i * 0.5) * 0.07;
    });
  };

  const link = (i: number): ReactNode =>
    i >= TRUNK.length - 1 ? null : (
      <group ref={(g) => void (links.current[i] = g)} position={[0, i ? -0.15 : 0, 0]}>
        <Segment length={0.15} r0={TRUNK[i]!} r1={TRUNK[i + 1]!} paint={paint} />
        {link(i + 1)}
      </group>
    );

  return (
    <group position={[0, -0.06, 0.26]} rotation={[-0.35, 0, 0]}>
      {link(0)}
    </group>
  );
}

function Antlers() {
  const bone: Paint = { color: "#c9b48c", rough: 0.7 };
  return (
    <>
      {[-1, 1].map((side) => (
        <group
          key={side}
          position={[side * 0.07, 0.12, -0.03]}
          rotation={[Math.PI - 0.15, 0, side * 0.45]}
        >
          <Segment length={0.34} r0={0.028} r1={0.015} paint={bone} />
          {[0.14, 0.26].map((y) => (
            <group key={y} position={[0, -y, 0]} rotation={[-0.75, 0, -side * 0.25]}>
              <Segment length={0.15} r0={0.016} r1={0.005} paint={bone} />
            </group>
          ))}
        </group>
      ))}
    </>
  );
}
