import { useRef, type MutableRefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { Animal } from "../../data/animals";
import { GroundShade } from "../world/shapes";
import { blink, mixAngle, poseAt } from "./motion";
import { roamRadius, speciesOf } from "./species";
import { Bird } from "./rigs/Bird";
import { Frog } from "./rigs/Frog";
import { Quadruped } from "./rigs/Quadruped";
import { Seal } from "./rigs/Seal";
import type { Joints } from "./rigs/joints";

/** Where the detective is, as seen by one animal. */
export interface Focus {
  near: boolean;
  angle: number;
}

const calm =
  typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

export function AnimalModel({
  animal,
  focus,
}: {
  animal: Animal;
  focus?: MutableRefObject<Focus>;
}) {
  const spec = speciesOf(animal.id);
  const joints = useRef<Joints>({ legs: [], knees: [], tail: [], ears: [], eyes: [], wings: [] });
  const root = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const clock = useRef(0);
  const attention = useRef(0);
  const seed = useRef([...animal.id].reduce((n, c) => n + c.charCodeAt(0), 0));

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime + seed.current;
    const watching = focus?.current.near ? 1 : 0;
    attention.current += (watching - attention.current) * (1 - Math.exp(-4 * dt));
    const a = attention.current;
    // The wandering clock stops while the animal is watching the detective.
    if (!calm) clock.current += dt * (1 - a);

    const pose = poseAt(clock.current, seed.current, roamRadius(animal.id), spec.stride);
    const pace = pose.pace * (1 - a);
    const swing = Math.sin(pose.step);
    const j = joints.current;

    if (root.current) {
      root.current.position.set(pose.x, 0, pose.z);
      root.current.rotation.y = focus
        ? mixAngle(pose.heading, focus.current.angle, a)
        : pose.heading;
    }
    if (body.current) {
      const hop = spec.gait === "hop" ? Math.abs(swing) * 0.2 * pace : 0;
      const bob = spec.gait === "walk" ? Math.abs(Math.cos(pose.step)) * 0.025 * pace : 0;
      body.current.position.y = hop + bob;
      body.current.rotation.z = spec.gait === "waddle" ? swing * 0.13 * pace : 0;
    }
    if (j.torso) {
      const breath = 1 + Math.sin(t * 2.1) * 0.018;
      j.torso.scale.set(breath, breath, 1);
    }

    // Four-beat walk; hoppers move each pair of legs together.
    const offsets =
      spec.gait === "hop" ? [0, 0, 1.6, 1.6] : [0, Math.PI, Math.PI * 1.5, Math.PI / 2];
    j.legs.forEach((leg, i) => {
      if (leg) leg.rotation.x = Math.sin(pose.step + offsets[i % 4]!) * 0.5 * pace;
    });
    j.knees.forEach((knee, i) => {
      if (!knee) return;
      const lift = Math.max(0, Math.cos(pose.step + offsets[i % 4]!)) * 0.85 * pace;
      knee.rotation.x = (knee.userData["rest"] ?? 0) + (i < 2 ? lift : -lift * 0.8);
    });

    const graze = pose.graze * (1 - a);
    if (j.neck) j.neck.rotation.x = graze * spec.graze + Math.sin(pose.step * 2) * 0.04 * pace;
    if (j.head) {
      j.head.rotation.x = graze * -0.25 + Math.sin(t * 5.5) * 0.06 * graze - a * 0.08;
      j.head.rotation.y = pose.look * (1 - a) + Math.sin(t * 0.7) * 0.06;
      j.head.rotation.z = a * Math.sin(t * 0.8) * 0.12;
    }

    j.tail.forEach((part, i) => {
      if (part) part.rotation.z = Math.sin(t * (1.7 + pace * 3) - i * 0.7) * (0.14 + i * 0.03);
    });
    const flick = Math.pow(Math.max(0, Math.sin(t * 1.3)), 24) * 0.45;
    j.ears.forEach((ear, i) => {
      if (ear)
        ear.rotation.z =
          (i ? -1 : 1) * (ear.userData["rest"] ?? 0.2) + (i ? 0 : flick) + a * (i ? 0.08 : -0.08);
    });
    j.eyes.forEach((eye) => {
      if (eye) eye.scale.y = blink(t, seed.current);
    });
    // Now and then a bird stretches and beats its wings.
    const stretch = Math.pow(Math.max(0, Math.sin(t * 0.45)), 10);
    j.wings.forEach((wing, i) => {
      if (!wing) return;
      const hopBeat = spec.gait === "hop" ? Math.abs(swing) * pace * 0.7 : 0;
      const open = stretch * (1.1 + Math.sin(t * 14) * 0.35) + hopBeat;
      wing.rotation.z = (i ? 1 : -1) * (0.06 + open);
    });
    j.extra?.(t, pace, graze, pose.step);
  });

  return (
    <group ref={root}>
      <GroundShade r={spec.reach * spec.scale * 0.8} opacity={0.36} />
      <group ref={body} scale={spec.scale}>
        {spec.rig === "bird" ? (
          <Bird animal={animal} joints={joints} />
        ) : spec.rig === "frog" ? (
          <Frog animal={animal} joints={joints} />
        ) : spec.rig === "seal" ? (
          <Seal animal={animal} joints={joints} />
        ) : (
          <Quadruped animal={animal} joints={joints} />
        )}
      </group>
    </group>
  );
}
