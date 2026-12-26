/**
 * Star Fox All-Range Mode 3D - Types & Interfaces
 */
import * as THREE from 'three';

export type GameMode = 'TRAINING' | 'WLD_ARENA';

export type GameState = 'MENU' | 'WLD_TX_PENDING' | 'PVP_LOBBY' | 'PLAYING' | 'GAME_OVER' | 'VICTORY';

export interface VerifiedPaymentProof {
  transactionId: string;
  reference: string;
}

export interface PvpPlayerInfo {
  id: string;
  slot: number;
  name: string;
}

export interface PvpMatchConfig {
  ws: WebSocket;
  localPlayerId: string;
  players: PvpPlayerInfo[];
}

export type SpecialManeuver = 'NONE' | 'UTURN' | 'SOMERSAULT' | 'BARREL_ROLL';

export interface PlayerStats {
  shields: number;
  maxShields: number;
  boostEnergy: number;
  maxBoostEnergy: number;
  kills: number;
  rank: number;
  isBoosting: boolean;
  isBraking: boolean;
  alertBoundary: boolean;
  boundaryDistanceRatio: number; // 0 to 1
  currentManeuver: SpecialManeuver;
  maneuverProgress: number; // 0 to 1
  speed: number;
}

export interface ShipParticipant {
  id: string;
  name: string;
  isPlayer: boolean;
  shields: number;
  maxShields: number;
  kills: number;
  score: number;
  isDead: boolean;
  respawnTimer: number;
  mesh: THREE.Group;
  velocity: THREE.Vector3;
  targetDirection: THREE.Vector3;
  speed: number;
  aiState: 'PATROL' | 'ATTACK' | 'EVADE' | 'CHASE';
  aiTimer: number;
  fireCooldown: number;
  engineGlow?: THREE.PointLight;
}

export interface LaserBolt {
  id: number;
  mesh: THREE.Mesh;
  velocity: THREE.Vector3;
  life: number;
  isPlayer: boolean;
  ownerId: string;
  color: number;
}

export interface Particle {
  mesh: THREE.Mesh;
  velocity: THREE.Vector3;
  life: number;
  maxLife: number;
  color: THREE.Color;
  size: number;
}

export interface WldWallet {
  address: string;
  balance: number;
  connected: boolean;
}

export interface WldTransactionInfo {
  status: 'IDLE' | 'APPROVING' | 'CONFIRMING' | 'SUCCESS' | 'FAILED';
  txHash: string;
  blockNumber: number;
  confirmations: number;
  entryFee: number;
  prizePool: number;
  devFee: number;
}

export interface TouchControlsState {
  joystickX: number; // -1 to 1 (Yaw)
  joystickY: number; // -1 to 1 (Pitch)
  isFiring: boolean;
  isBoosting: boolean;
  isBraking: boolean;
}
