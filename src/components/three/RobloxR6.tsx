import React from "react";
import * as THREE from "three";
import { RB, V3, clay } from "./BusScene3D";
import { Lv2Face, faceTex, plastic } from "./RobloxLurkerV2Scene3D";
import { Cap, Dome, Hair, HeadShell, ToonOutfit } from "./ToonChar";

/**
 * Classic Roblox R6 avatar (VIRAL_PLAYBOOK 10.16): six smooth blocks, 1 stud = 0.36 m.
 * Legs 1x2x1 studs, torso 2x2x1, arms 1x2x1 flush with the torso, rounded-cylinder head sitting straight on the torso
 * (no neck, no collar, no separate hands). Clothes are "painted": flush colour blocks, never cuffs or trims that stick out.
 * Same props as ToonChar, so a scene can switch between them. Faces +z.
 *
 * Motion (VIRAL_PLAYBOOK 10.18, "os blocos podem ser blocos, o movimento não"): the body is never a stiff statue.
 * - walk/run: big leg and arm swing, forward lean, bounce on every step, shoulders turning, head bobbing;
 * - idle: weight shifting from hip to hip (the torso slides and rolls), breathing, glances around, an occasional
 *   fidget of one arm, posed arms keep a little life;
 * - talking: free arms gesture and the head nods.
 * Anything held goes in `handL` / `handR`: it is rendered AT the tip of the arm, so it can never float.
 */
const U = 0.36;
const HIP_Y = 2 * U; // 0.72
const TOP_Y = 4 * U; // 1.44
const SHOULDER_Y = TOP_Y - 0.12;
const EDGE = 0.018;
const ARM_TOP = TOP_Y - SHOULDER_Y; // arm top, relative to its pivot
const TIP_Y = ARM_TOP - 2 * U; // arm tip (the "hand"), relative to its pivot

const Leg: React.FC<{ x: number; rot: V3; pants: string; shoes: string }> = ({ x, rot, pants, shoes }) => (
  <group position={[x, HIP_Y, 0]} rotation={rot}>
    <RB s={[U, 2 * U, U]} r={EDGE} m={plastic(pants)} p={[0, -U, 0]} />
    <RB s={[U + 0.006, 0.1, U + 0.006]} r={EDGE} m={plastic(shoes)} p={[0, -2 * U + 0.05, 0]} />
  </group>
);

const Arm: React.FC<{ x: number; rot: V3; sleeve: string; skin: string; long: boolean; hold?: React.ReactNode }> = ({ x, rot, sleeve, skin, long, hold }) => {
  const sleeveLen = long ? 2 * U - 0.14 : 0.26;
  return (
    <group position={[x, SHOULDER_Y, 0]} rotation={rot}>
      <RB s={[U, 2 * U, U]} r={EDGE} m={plastic(skin)} p={[0, ARM_TOP - U, 0]} />
      <RB s={[U + 0.006, sleeveLen, U + 0.006]} r={EDGE} m={plastic(sleeve)} p={[0, ARM_TOP - sleeveLen / 2 + 0.003, 0]} />
      {/* held objects sit on the arm tip and move with it (local -y points out of the hand) */}
      {hold ? <group position={[0, TIP_Y, 0]}>{hold}</group> : null}
    </group>
  );
};

/** where the tip of an arm is (character space, unscaled, standing still), for things carried by BOTH hands */
export const r6HandTip = (side: -1 | 1, rot: V3): V3 => {
  const tip = new THREE.Vector3(0, TIP_Y, 0).applyEuler(new THREE.Euler(rot[0], rot[1], rot[2]));
  return [side * 1.5 * U + tip.x, SHOULDER_Y + tip.y, tip.z];
};

const smooth = (x: number) => x * x * (3 - 2 * x);

export const RobloxR6: React.FC<
  ToonOutfit & {
    face?: Lv2Face;
    walkPhase?: number;
    walkAmp?: number;
    sweat?: boolean;
    armLRot?: V3;
    armRRot?: V3;
    legLRot?: V3;
    legRRot?: V3;
    headRot?: V3;
    talk?: number;
    t?: number;
    hideHead?: boolean;
    /** 0 = frozen statue, 1 = alive: breathing, weight shift, glances, fidgets, relaxed swinging arms */
    idle?: number;
    /** de-synchronises the idle motion between characters */
    seed?: number;
    /** extra forward (+) / backward (-) lean of the upper body, radians */
    bodyLean?: number;
    /** things held in the left / right hand, placed at the arm tip */
    handL?: React.ReactNode;
    handR?: React.ReactNode;
    /** things worn on the torso (chest counter, badge): they move with the torso */
    chest?: React.ReactNode;
    /** squash (+) / stretch (-) of the whole body, volume preserving, pivot at the feet (anticipation, landings) */
    squash?: number;
  }
> = ({
  skin,
  torso,
  pants,
  hair,
  cap,
  trim,
  band,
  jacketOver,
  shoes = "#e5e7eb",
  hairStyle = "short",
  hood,
  face,
  walkPhase = 0,
  walkAmp = 0,
  sweat = false,
  armLRot,
  armRRot,
  legLRot,
  legRRot,
  headRot = [0, 0, 0],
  talk = 0,
  t = 0,
  hideHead,
  idle = 1,
  seed = 0,
  bodyLean = 0,
  handL,
  handR,
  chest,
  squash = 0,
}) => {
  const run = Math.min(1, walkAmp);
  const swing = Math.sin(walkPhase) * walkAmp;
  const k = idle * (1 - run * 0.75); // how much of the idle layer shows through
  // ---- body: bounce on every step, breathing, weight shift from hip to hip
  const breath = Math.sin(t * 2.1 + seed) * 0.009 * idle;
  const bob = Math.abs(Math.sin(walkPhase)) * walkAmp * 0.07 + (sweat ? Math.sin(t * 9.5) * 0.012 : 0) + breath;
  const sway = Math.sin(t * 0.55 + seed * 1.3) + 0.35 * Math.sin(t * 1.3 + seed);
  const hipX = sway * 0.03 * k;
  const roll = sway * 0.03 * k + Math.sin(walkPhase) * 0.05 * walkAmp;
  const yaw = Math.sin(walkPhase) * 0.14 * walkAmp + Math.sin(t * 0.7 + seed * 2) * 0.05 * k;
  const pitch = 0.17 * run * run + bodyLean + Math.sin(t * 2.1 + seed) * 0.012 * idle;
  // ---- arms: running swing, free hanging drift, gestures while talking, an occasional fidget
  const talking = Math.min(1, talk * 2) * idle;
  const drift = (o: number) => (Math.sin(t * 1.05 + seed + o) * 0.06 + Math.sin(t * 2.3 + seed * 1.7 + o) * 0.025) * idle;
  const gest = (o: number) => talking * (Math.sin(t * 3.3 + o) * 0.3 - 0.35);
  const fidget = (o: number) => smooth(Math.max(0, Math.sin(t * 0.37 + seed * 1.9 + o)) ** 4) * 0.5 * k;
  const armL: V3 = armLRot
    ? [armLRot[0] + drift(0) * 0.8 + gest(0) * 0.25, armLRot[1], armLRot[2] - Math.abs(drift(0.9)) * 0.5]
    : [swing * 1.1 - 0.15 * run + drift(0) + gest(0) - fidget(0), 0, -0.07 * idle - Math.abs(drift(0.4)) * 0.6 - 0.1 * walkAmp];
  const armR: V3 = armRRot
    ? [armRRot[0] + drift(1.7) * 0.8 + gest(2.2) * 0.25, armRRot[1], armRRot[2] + Math.abs(drift(2.6)) * 0.5]
    : [-swing * 1.1 - 0.15 * run + drift(1.7) + gest(2.2) - fidget(3.4), 0, 0.07 * idle + Math.abs(drift(2.1)) * 0.6 + 0.1 * walkAmp];
  // ---- legs: bigger stride; standing legs lean with the hip shift so the feet stay planted
  const legL: V3 = legLRot ?? [-swing * 1.1, 0, -hipX * 0.9];
  const legR: V3 = legRRot ?? [swing * 1.1, 0, -hipX * 0.9];
  // ---- head: glances (two speeds), nods while talking, bobs with the stride, counters the shoulder turn
  // the head is lifted by what a tilt sinks of its rim, so it never cuts into the torso or floats off it
  const glance = Math.sin(t * 0.43 + seed * 0.7) * 0.7 + Math.sin(t * 1.1 + seed * 2.3) * 0.3;
  const head: V3 = [
    headRot[0] + (Math.sin(t * 0.8 + seed * 2.1) * 0.04 + Math.sin(t * 6.5) * 0.07 * Math.min(1, talk)) * idle - pitch * 0.45 + Math.sin(walkPhase * 2) * 0.04 * walkAmp,
    headRot[1] + glance * 0.2 * k - yaw * 0.6,
    headRot[2] + Math.sin(t * 0.62 + seed) * 0.035 * k - roll * 0.5,
  ];
  const tr = trim ?? torso;
  const long = Boolean(jacketOver || hood);
  const front = U / 2;
  return (
    <group scale={[1 + squash * 0.5, 1 - squash, 1 + squash * 0.5]}>
      <Leg x={-U / 2} rot={legL} pants={pants} shoes={shoes} />
      <Leg x={U / 2} rot={legR} pants={pants} shoes={shoes} />
      <group position={[hipX, HIP_Y, 0]} rotation={[pitch, yaw, roll]}>
        <group position={[0, bob - HIP_Y, 0]}>
          <RB s={[2 * U, 2 * U, U]} r={EDGE} m={plastic(torso)} p={[0, HIP_Y + U, 0]} />
          {/* belt painted on the shirt hem */}
          <RB s={[2 * U + 0.006, 0.07, U + 0.006]} r={0.01} m={plastic(pants)} p={[0, HIP_Y + 0.035, 0]} />
          {band ? <RB s={[2 * U + 0.006, 0.1, U + 0.006]} r={0.01} m={plastic(tr)} p={[0, HIP_Y + 0.5, 0]} /> : null}
          {jacketOver ? (
            // shirt showing through the open jacket: a flat painted panel on the front
            <RB s={[0.22, 2 * U - 0.08, 0.008]} r={0.003} m={plastic(jacketOver)} p={[0, HIP_Y + U + 0.04, front + 0.002]} />
          ) : null}
          {chest}
          <Arm x={-1.5 * U} rot={armL} sleeve={torso} skin={skin} long={long} hold={handL} />
          <Arm x={1.5 * U} rot={armR} sleeve={torso} skin={skin} long={long} hold={handR} />

          {hideHead ? null : (
            <group position={[0, TOP_Y + (Math.abs(head[0]) + Math.abs(head[2])) * 0.2, 0]} rotation={head}>
              <group position={[0, 0.172, 0]}>
                <mesh material={plastic(skin, "#000000", 0, 0.4)}>
                  <cylinderGeometry args={[0.225, 0.225, 0.34, 36]} />
                </mesh>
                {/* classic head: rounded top and bottom edges */}
                <mesh position={[0, 0.17, 0]} scale={[1, 0.22, 1]} material={plastic(skin, "#000000", 0, 0.4)}>
                  <sphereGeometry args={[0.225, 32, 12]} />
                </mesh>
                <mesh position={[0, -0.17, 0]} scale={[1, 0.18, 1]} material={plastic(skin, "#000000", 0, 0.4)}>
                  <sphereGeometry args={[0.225, 32, 12]} />
                </mesh>
                {face ? (
                  <mesh position={[0, -0.02, 0]}>
                    <cylinderGeometry args={[0.2285, 0.2285, 0.32, 24, 1, true, -Math.PI / 3, (2 * Math.PI) / 3]} />
                    <meshBasicMaterial map={faceTex(face, talk, sweat ? t + 0.1 : 0)} transparent alphaTest={0.04} depthWrite={false} />
                  </mesh>
                ) : null}
                {sweat && walkAmp > 0.8
                  ? [-1, 1].map((s) => (
                      <mesh key={s} position={[s * 0.29, 0.08 - (((t + (s > 0 ? 0 : 0.2)) * 1.4) % 0.35), 0.12]} scale={[0.8, 1.4, 0.8]} material={clay("#7dd3fc", "#38bdf8", 1.2, 0.1)}>
                        <sphereGeometry args={[0.024, 8, 8]} />
                      </mesh>
                    ))
                  : null}
                {hood ? (
                  <>
                    <HeadShell r={0.275} top={0.17} bottom={-0.22} from={Math.PI * 0.24} to={Math.PI * 1.76} color={torso} />
                    <Dome r={0.275} h={0.17} y={0.165} color={torso} />
                  </>
                ) : (
                  <>
                    <Hair color={hair} style={hairStyle} capped={Boolean(cap)} />
                    {cap ? <Cap color={cap} /> : null}
                  </>
                )}
              </group>
            </group>
          )}
        </group>
      </group>
    </group>
  );
};

/** front of the R6 torso, for things painted or worn on the chest */
export const R6_CHEST_Z = U / 2;
export const R6_CHEST_Y = HIP_Y + U;
