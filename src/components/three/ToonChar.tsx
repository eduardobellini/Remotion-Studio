import React from "react";
import * as THREE from "three";
import { RB, V3, clay } from "./BusScene3D";
import { Lv2Face, faceTex, plastic } from "./RobloxLurkerV2Scene3D";

/**
 * Clean block character (VIRAL_PLAYBOOK 10.16): same height and face decals as RobloxChar, but properly dressed —
 * neck + collar, short sleeves over forearms, hips joining both legs, shoes, rounded hair and a real baseball cap.
 * Faces +z. Arms: negative x raises the hand forward; armL z>0 / armR z<0 bring the hand toward the centre.
 */
export type ToonOutfit = {
  skin: string;
  torso: string;
  pants: string;
  hair: string;
  cap?: string;
  /** collar, sleeve cuffs and chest band */
  trim?: string;
  band?: boolean;
  /** open jacket over a shirt of this colour */
  jacketOver?: string;
  shoes?: string;
  hairStyle?: "short" | "long" | "bun";
  hood?: boolean;
};

const SHOULDER_Y = 1.31;
const NECK_Y = 1.45;

/** open cylinder wall around the head; angles in radians from the face direction */
export const HeadShell: React.FC<{ r: number; top: number; bottom: number; from: number; to: number; color: string }> = ({ r, top, bottom, from, to, color }) => (
  <mesh position={[0, (top + bottom) / 2, 0]}>
    <cylinderGeometry args={[r, r, top - bottom, 36, 1, true, from, to - from]} />
    <meshStandardMaterial color={color} roughness={0.6} side={THREE.DoubleSide} />
  </mesh>
);

export const Dome: React.FC<{ r: number; h: number; y: number; color: string }> = ({ r, h, y, color }) => (
  <mesh position={[0, y, 0]} scale={[1, h / r, 1]} material={plastic(color)}>
    <sphereGeometry args={[r, 36, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
  </mesh>
);

export const Cap: React.FC<{ color: string }> = ({ color }) => {
  const brim = `#${new THREE.Color(color).multiplyScalar(0.62).getHexString()}`;
  return (
    <group position={[0, 0.05, 0]}>
      <Dome r={0.258} h={0.205} y={0.1} color={color} />
      {/* white front panel */}
      <mesh position={[0, 0.1, 0]} scale={[1, 0.8, 1]} material={plastic("#f8fafc")}>
        <sphereGeometry args={[0.2615, 24, 16, Math.PI / 2 - 0.62, 1.24, Math.PI * 0.14, Math.PI * 0.36]} />
      </mesh>
      <mesh position={[0, 0.098, 0]} material={plastic(color)}>
        <cylinderGeometry args={[0.2625, 0.2625, 0.03, 36]} />
      </mesh>
      {/* brim: centred on the forehead, sloping down so it also reads from the front */}
      <mesh position={[0, 0.08, 0.22]} rotation={[0.2, 0, 0]} scale={[1.1, 1, 0.92]} material={plastic(brim)}>
        <cylinderGeometry args={[0.2, 0.2, 0.028, 36]} />
      </mesh>
      <mesh position={[0, 0.307, 0]} scale={[1, 0.6, 1]} material={plastic(brim)}>
        <sphereGeometry args={[0.028, 14, 10]} />
      </mesh>
    </group>
  );
};

export const Hair: React.FC<{ color: string; style: "short" | "long" | "bun"; capped: boolean }> = ({ color, style, capped }) => {
  const side = Math.PI * 0.4;
  return (
    <group>
      <HeadShell r={0.238} top={0.16} bottom={style === "long" ? -0.3 : -0.07} from={side} to={Math.PI * 2 - side} color={color} />
      {capped ? null : (
        <>
          <HeadShell r={0.24} top={0.2} bottom={0.11} from={0} to={Math.PI * 2} color={color} />
          <Dome r={0.24} h={0.12} y={0.2} color={color} />
        </>
      )}
      {style === "bun" ? (
        <mesh position={[0, 0.27, -0.16]} material={plastic(color)}>
          <sphereGeometry args={[0.11, 20, 14]} />
        </mesh>
      ) : null}
    </group>
  );
};

const Leg: React.FC<{ x: number; rot: V3; pants: string; shoes: string }> = ({ x, rot, pants, shoes }) => (
  <group position={[x, 0.74, 0]} rotation={rot}>
    <RB s={[0.25, 0.64, 0.26]} r={0.03} m={plastic(pants)} p={[0, -0.3, 0]} />
    <RB s={[0.26, 0.1, 0.36]} r={0.04} m={plastic(shoes)} p={[0, -0.66, 0.045]} />
    <RB s={[0.27, 0.035, 0.38]} r={0.012} m={plastic("#cbd5e1")} p={[0, -0.722, 0.045]} />
  </group>
);

const Arm: React.FC<{ x: number; rot: V3; sleeve: string; trim: string; skin: string; long: boolean }> = ({ x, rot, sleeve, trim, skin, long }) => {
  const len = long ? 0.52 : 0.3;
  return (
    <group position={[x, SHOULDER_Y, 0]} rotation={rot}>
      <RB s={[0.225, len + 0.085, 0.25]} r={0.035} m={plastic(sleeve)} p={[0, 0.085 - (len + 0.085) / 2, 0]} />
      <RB s={[0.235, 0.035, 0.26]} r={0.012} m={plastic(trim)} p={[0, -len + 0.01, 0]} />
      <RB s={[0.19, 0.64 - len + 0.04, 0.21]} r={0.035} m={plastic(skin)} p={[0, -(len - 0.04 + 0.64) / 2, 0]} />
    </group>
  );
};

export const ToonChar: React.FC<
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
    /** for point-of-view shots */
    hideHead?: boolean;
  }
> = ({ skin, torso, pants, hair, cap, trim, band, jacketOver, shoes = "#e5e7eb", hairStyle = "short", hood, face, walkPhase = 0, walkAmp = 0, sweat = false, armLRot, armRRot, legLRot, legRRot, headRot = [0, 0, 0], talk = 0, t = 0, hideHead }) => {
  const swing = Math.sin(walkPhase) * walkAmp;
  const bob = Math.abs(Math.sin(walkPhase)) * walkAmp * 0.04 + (sweat ? Math.sin(t * 9.5) * 0.012 : 0);
  const tr = trim ?? torso;
  const long = Boolean(jacketOver || hood);
  return (
    <group>
      <Leg x={-0.137} rot={legLRot ?? [-swing * 0.88, 0, 0]} pants={pants} shoes={shoes} />
      <Leg x={0.137} rot={legRRot ?? [swing * 0.88, 0, 0]} pants={pants} shoes={shoes} />
      <RB s={[0.535, 0.17, 0.275]} r={0.035} m={plastic(pants)} p={[0, 0.76, 0]} />
      <group position={[0, bob, 0]}>
        {/* shirt: hem overlaps the trousers, shoulders level with the sleeves */}
        <RB s={[0.57, 0.62, 0.3]} r={0.04} m={plastic(torso)} p={[0, 1.09, 0]} />
        {band ? <RB s={[0.578, 0.11, 0.308]} r={0.02} m={plastic(tr)} p={[0, 1.14, 0]} /> : null}
        {jacketOver ? (
          <>
            <RB s={[0.15, 0.6, 0.02]} r={0.008} m={plastic(jacketOver)} p={[0, 1.09, 0.147]} />
            <RB s={[0.03, 0.6, 0.03]} r={0.008} m={plastic(tr)} p={[-0.085, 1.09, 0.15]} />
            <RB s={[0.03, 0.6, 0.03]} r={0.008} m={plastic(tr)} p={[0.085, 1.09, 0.15]} />
          </>
        ) : null}
        <mesh position={[0, 1.405, 0]} rotation={[Math.PI / 2, 0, 0]} material={plastic(tr)}>
          <torusGeometry args={[0.135, 0.028, 10, 28]} />
        </mesh>
        <Arm x={-0.4} rot={armLRot ?? [swing * 0.85, 0, -0.05]} sleeve={torso} trim={tr} skin={skin} long={long} />
        <Arm x={0.4} rot={armRRot ?? [-swing * 0.85, 0, 0.05]} sleeve={torso} trim={tr} skin={skin} long={long} />

        {hideHead ? null : (
          <>
            <mesh position={[0, 1.43, 0]} material={plastic(skin)}>
              <cylinderGeometry args={[0.12, 0.125, 0.12, 20]} />
            </mesh>
            <group position={[0, NECK_Y, 0]} rotation={headRot}>
              <group position={[0, 0.215, 0]}>
                <mesh material={plastic(skin, "#000000", 0, 0.4)}>
                  <cylinderGeometry args={[0.225, 0.225, 0.36, 36]} />
                </mesh>
                <mesh position={[0, 0.18, 0]} scale={[1, 0.3, 1]} material={plastic(skin, "#000000", 0, 0.4)}>
                  <sphereGeometry args={[0.225, 32, 12]} />
                </mesh>
                <mesh position={[0, -0.18, 0]} scale={[1, 0.13, 1]} material={plastic(skin, "#000000", 0, 0.4)}>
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
          </>
        )}
      </group>
    </group>
  );
};

/** phone held in front of the chest with the SCREEN TOWARD THE HOLDER; child of the character */
export const HeldPhone: React.FC<{ p?: V3; screen: React.ReactNode }> = ({ p = [0, 1.2, 0.56], screen }) => (
  <group position={p} rotation={[0.85, Math.PI, 0]}>
    <RB s={[0.24, 0.44, 0.035]} r={0.016} m={plastic("#1f2937")} />
    <group position={[0, 0, 0.0185]}>{screen}</group>
    {/* camera bump on the back, so the audience reads it as the back */}
    <RB s={[0.08, 0.1, 0.014]} r={0.006} m={plastic("#4b5563")} p={[0.06, 0.15, -0.022]} />
    <RB s={[0.03, 0.03, 0.01]} r={0.004} m={plastic("#0b1220")} p={[0.06, 0.17, -0.031]} />
  </group>
);
/** both hands / right hand closing on a HeldPhone */
export const PHONE_ARM_L: V3 = [-1.15, 0, 0.36];
export const PHONE_ARM_R: V3 = [-1.15, 0, -0.36];
