/**
 * Star Fox All-Range Mode 3D - Core Game Engine
 * Three.js 3D Rendering, Flight Physics, AI Dogfighting & Arena Logic
 */
import * as THREE from 'three';
import {
  GameMode,
  PlayerStats,
  ShipParticipant,
  LaserBolt,
  Particle,
  SpecialManeuver,
} from '../types';
import {
  createPlayerShip,
  createEnemyShip,
  createArenaBoundary,
  createAsteroid,
  createStarfield,
  createLaserBoltMesh,
} from './models';
import { soundManager } from './audio';

export class GameEngine {
  private container: HTMLElement;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private renderer: THREE.WebGLRenderer;
  private clock: THREE.Clock;
  private animFrameId: number | null = null;
  private isDestroyed = false;

  // Game Settings & State
  private mode: GameMode = 'TRAINING';
  private arenaRadius = 280;
  private arenaHeight = 240;

  // Entities
  private playerShip: THREE.Group | null = null;
  private playerLeftExhaust: THREE.Mesh | null = null;
  private playerRightExhaust: THREE.Mesh | null = null;
  private boundaryGroup: THREE.Group | null = null;
  private boundaryGridMat: THREE.MeshBasicMaterial | null = null;
  private participants: ShipParticipant[] = [];
  private lasers: LaserBolt[] = [];
  private particles: Particle[] = [];
  private asteroids: THREE.Mesh[] = [];

  // Player Flight Physics
  private playerPos = new THREE.Vector3(0, 10, 80);
  private playerVelocity = new THREE.Vector3(0, 0, -1);
  private playerQuat = new THREE.Quaternion();
  private baseSpeed = 55;
  private currentSpeed = 55;
  private targetSpeed = 55;
  private currentRoll = 0;
  private currentPitch = 0;
  private currentYaw = 0;

  // Maneuvers
  private currentManeuver: SpecialManeuver = 'NONE';
  private maneuverTimer = 0;
  private maneuverDuration = 1.0;
  private maneuverStartQuat = new THREE.Quaternion();

  // Stats & Inputs
  private playerShields = 100;
  private maxShields = 100;
  private boostEnergy = 100;
  private maxBoostEnergy = 100;
  private playerKills = 0;
  private playerFireCooldown = 0;
  private isBoosting = false;
  private isBraking = false;
  private isFiring = false;
  private pitchInput = 0; // -1 (up) to 1 (down)
  private yawInput = 0;   // -1 (left) to 1 (right)

  // Camera follow smoothing
  private cameraOffset = new THREE.Vector3(0, 4.2, 16.5);
  private cameraLookOffset = new THREE.Vector3(0, 1.2, -18);
  private currentCameraPos = new THREE.Vector3(0, 15, 100);
  private currentCameraTarget = new THREE.Vector3(0, 10, 60);

  // Callbacks
  private onStatsUpdate: ((stats: PlayerStats, participants: ShipParticipant[]) => void) | null = null;
  private onGameOver: ((won: boolean, rank: number, kills: number) => void) | null = null;
  private nextLaserId = 1;

  constructor(container: HTMLElement, mode: GameMode) {
    this.container = container;
    this.mode = mode;

    // 1. Scene & Camera
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x030712, 0.0018);

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    this.camera = new THREE.PerspectiveCamera(60, width / height, 0.5, 1200);
    this.camera.position.set(0, 20, 110);

    // 2. WebGL Renderer
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.25;
    container.appendChild(this.renderer.domElement);

    this.clock = new THREE.Clock();

    // 3. Setup Lights, Skybox, Boundary, World
    this.setupEnvironment();
    this.setupPlayer();
    this.setupBots();
    this.setupAsteroids();

    // 4. Handle Window Resize
    window.addEventListener('resize', this.onWindowResize);

    // 5. Start Loop
    this.animate = this.animate.bind(this);
    this.animFrameId = requestAnimationFrame(this.animate);
  }

  public setCallbacks(
    onStatsUpdate: (stats: PlayerStats, participants: ShipParticipant[]) => void,
    onGameOver: (won: boolean, rank: number, kills: number) => void
  ) {
    this.onStatsUpdate = onStatsUpdate;
    this.onGameOver = onGameOver;
  }

  private setupEnvironment() {
    // Ambient light
    const ambientLight = new THREE.AmbientLight(0x334155, 1.8);
    this.scene.add(ambientLight);

    // Key Directional Sun
    const sunLight = new THREE.DirectionalLight(0xffffff, 2.6);
    sunLight.position.set(150, 250, 120);
    this.scene.add(sunLight);

    // Rim light for edge specular highlights
    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.4);
    rimLight.position.set(-150, -80, -150);
    this.scene.add(rimLight);

    // Starfield Skybox
    const starfield = createStarfield(3500, 850);
    this.scene.add(starfield);

    // Arena Boundary Wall
    this.boundaryGroup = createArenaBoundary(this.arenaRadius, this.arenaHeight);
    this.scene.add(this.boundaryGroup);

    const gridMesh = this.boundaryGroup.getObjectByName('boundary_grid') as THREE.Mesh;
    if (gridMesh) {
      this.boundaryGridMat = gridMesh.material as THREE.MeshBasicMaterial;
    }
  }

  private setupPlayer() {
    this.playerShip = createPlayerShip();
    this.playerShip.position.copy(this.playerPos);
    this.scene.add(this.playerShip);

    this.playerLeftExhaust = this.playerShip.getObjectByName('left_exhaust') as THREE.Mesh;
    this.playerRightExhaust = this.playerShip.getObjectByName('right_exhaust') as THREE.Mesh;

    // Add Player Participant to roster
    this.participants.push({
      id: 'player',
      name: 'Jugador (Tú)',
      isPlayer: true,
      shields: this.playerShields,
      maxShields: this.maxShields,
      kills: 0,
      score: 0,
      isDead: false,
      respawnTimer: 0,
      mesh: this.playerShip,
      velocity: new THREE.Vector3(0, 0, -1),
      targetDirection: new THREE.Vector3(0, 0, -1),
      speed: this.baseSpeed,
      aiState: 'PATROL',
      aiTimer: 0,
      fireCooldown: 0,
    });
  }

  private setupBots() {
    const botNames = [
      'Bot_StarWolf',
      'Bot_Fox',
      'Bot_Falco',
      'Bot_Slippy',
      'Bot_Peppy',
      'Bot_Andross',
      'Bot_Krystal',
    ];

    botNames.forEach((name, i) => {
      const botMesh = createEnemyShip(i);

      // Distribute in circle within arena
      const angle = (i / botNames.length) * Math.PI * 2;
      const dist = 100 + Math.random() * 80;
      const x = Math.cos(angle) * dist;
      const y = (Math.random() - 0.5) * 60;
      const z = Math.sin(angle) * dist - 50;

      botMesh.position.set(x, y, z);
      botMesh.rotation.y = angle + Math.PI;
      this.scene.add(botMesh);

      const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(botMesh.quaternion);

      this.participants.push({
        id: `bot_${i}`,
        name,
        isPlayer: false,
        shields: 80,
        maxShields: 80,
        kills: 0,
        score: 0,
        isDead: false,
        respawnTimer: 0,
        mesh: botMesh,
        velocity: fwd.clone().multiplyScalar(45),
        targetDirection: fwd.clone(),
        speed: 45 + Math.random() * 10,
        aiState: 'PATROL',
        aiTimer: Math.random() * 2,
        fireCooldown: 1.0 + Math.random() * 2,
      });
    });
  }

  private setupAsteroids() {
    for (let i = 0; i < 14; i++) {
      const radius = 9 + Math.random() * 12;
      const asteroid = createAsteroid(radius);

      const r = 50 + Math.random() * (this.arenaRadius - 80);
      const theta = Math.random() * Math.PI * 2;
      const y = (Math.random() - 0.5) * (this.arenaHeight - 80);

      asteroid.position.set(Math.cos(theta) * r, y, Math.sin(theta) * r);
      asteroid.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);

      // Store tumbling speed on userData
      asteroid.userData = {
        rotSpeedX: (Math.random() - 0.5) * 0.4,
        rotSpeedY: (Math.random() - 0.5) * 0.4,
        rotSpeedZ: (Math.random() - 0.5) * 0.4,
        radius,
      };

      this.scene.add(asteroid);
      this.asteroids.push(asteroid);
    }
  }

  // --- CONTROLS API ---
  public setSteering(pitch: number, yaw: number) {
    this.pitchInput = THREE.MathUtils.clamp(pitch, -1, 1);
    this.yawInput = THREE.MathUtils.clamp(yaw, -1, 1);
  }

  public setFiring(firing: boolean) {
    this.isFiring = firing;
  }

  public setBoost(boosting: boolean) {
    if (boosting && this.boostEnergy > 10) {
      if (!this.isBoosting) soundManager.playBoost();
      this.isBoosting = true;
      this.isBraking = false;
    } else {
      this.isBoosting = false;
    }
  }

  public setBrake(braking: boolean) {
    if (braking) {
      if (!this.isBraking) soundManager.playBrake();
      this.isBraking = true;
      this.isBoosting = false;
    } else {
      this.isBraking = false;
    }
  }

  public triggerSpecialManeuver(type: 'UTURN' | 'SOMERSAULT' | 'BARREL_ROLL') {
    if (this.currentManeuver !== 'NONE' || this.playerShields <= 0) return;

    this.currentManeuver = type;
    this.maneuverTimer = 0;
    this.maneuverDuration = type === 'UTURN' ? 0.9 : type === 'SOMERSAULT' ? 1.1 : 0.65;
    this.maneuverStartQuat.copy(this.playerQuat);
    soundManager.playManeuver();
  }

  // --- MAIN LOOP ---
  private animate() {
    if (this.isDestroyed) return;
    this.animFrameId = requestAnimationFrame(this.animate);

    const delta = Math.min(this.clock.getDelta(), 0.08);

    this.updateAsteroids(delta);
    this.updatePlayer(delta);
    this.updateBots(delta);
    this.updateLasers(delta);
    this.updateParticles(delta);
    this.updateCamera(delta);
    this.checkCollisions();
    this.syncStatsAndRankings();

    this.renderer.render(this.scene, this.camera);
  }

  private updateAsteroids(delta: number) {
    for (const a of this.asteroids) {
      a.rotation.x += a.userData.rotSpeedX * delta;
      a.rotation.y += a.userData.rotSpeedY * delta;
      a.rotation.z += a.userData.rotSpeedZ * delta;
    }
  }

  private updatePlayer(delta: number) {
    if (!this.playerShip || this.playerShields <= 0) return;

    // 1. Boost / Brake Energy & Speed
    if (this.isBoosting) {
      this.boostEnergy = Math.max(0, this.boostEnergy - 32 * delta);
      if (this.boostEnergy <= 0) this.isBoosting = false;
      this.targetSpeed = 130;
    } else if (this.isBraking) {
      this.targetSpeed = 24;
      this.boostEnergy = Math.min(this.maxBoostEnergy, this.boostEnergy + 15 * delta);
    } else {
      this.targetSpeed = this.baseSpeed;
      this.boostEnergy = Math.min(this.maxBoostEnergy, this.boostEnergy + 20 * delta);
    }

    this.currentSpeed = THREE.MathUtils.lerp(this.currentSpeed, this.targetSpeed, 6 * delta);

    // Visual exhaust scale
    const exhaustScale = this.isBoosting ? 2.4 : this.isBraking ? 0.4 : 1.0;
    if (this.playerLeftExhaust && this.playerRightExhaust) {
      this.playerLeftExhaust.scale.set(1, exhaustScale, 1);
      this.playerRightExhaust.scale.set(1, exhaustScale, 1);
    }

    // 2. Special Maneuvers Execution
    if (this.currentManeuver !== 'NONE') {
      this.maneuverTimer += delta;
      const progress = Math.min(1, this.maneuverTimer / this.maneuverDuration);

      if (this.currentManeuver === 'UTURN') {
        // High-G vertical pull-up and 180° turnaround
        const pitchAngle = Math.PI * progress;
        const rollAngle = Math.PI * progress;
        const qPitch = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), pitchAngle);
        const qRoll = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), rollAngle);
        this.playerQuat.copy(this.maneuverStartQuat).multiply(qPitch).multiply(qRoll);
      } else if (this.currentManeuver === 'SOMERSAULT') {
        // Full 360 degree vertical loop
        const pitchAngle = Math.PI * 2 * progress;
        const qPitch = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), pitchAngle);
        this.playerQuat.copy(this.maneuverStartQuat).multiply(qPitch);
      } else if (this.currentManeuver === 'BARREL_ROLL') {
        // 360 degree roll on Z axis
        const rollAngle = Math.PI * 2 * progress;
        const qRoll = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), rollAngle);
        this.playerQuat.copy(this.maneuverStartQuat).multiply(qRoll);
      }

      if (progress >= 1) {
        this.currentManeuver = 'NONE';
      }
    } else {
      // 3. Normal Flight Steering (Pitch, Yaw, Roll Banking)
      const turnRate = this.isBraking ? 2.3 : 1.8;
      const pitchDelta = this.pitchInput * turnRate * delta;
      const yawDelta = -this.yawInput * turnRate * delta;

      // Apply Pitch (local X axis) and Yaw (world Y axis or local Y)
      const qPitch = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), pitchDelta);
      const qYaw = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yawDelta);

      this.playerQuat.multiply(qPitch);
      this.playerQuat.premultiply(qYaw);

      // Roll Banking into turn
      const targetRoll = -this.yawInput * 0.95;
      this.currentRoll = THREE.MathUtils.lerp(this.currentRoll, targetRoll, 7 * delta);
    }

    this.playerShip.quaternion.copy(this.playerQuat);
    // Add visual banking roll offset to ship mesh without corrupting forward trajectory
    this.playerShip.rotateZ(this.currentRoll);

    // Forward translation
    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(this.playerQuat);
    this.playerVelocity.copy(forward).multiplyScalar(this.currentSpeed);
    this.playerPos.addScaledVector(this.playerVelocity, delta);
    this.playerShip.position.copy(this.playerPos);

    // Sync player participant
    const playerParticipant = this.participants.find((p) => p.isPlayer);
    if (playerParticipant) {
      playerParticipant.velocity.copy(this.playerVelocity);
      playerParticipant.shields = this.playerShields;
      playerParticipant.kills = this.playerKills;
    }

    // 4. Arena Boundary Check
    this.handleBoundaryCheck(delta);

    // 5. Laser Firing
    this.playerFireCooldown -= delta;
    if (this.isFiring && this.playerFireCooldown <= 0) {
      this.firePlayerLasers();
      this.playerFireCooldown = 0.16; // Rapid laser rate
    }
  }

  private handleBoundaryCheck(delta: number) {
    const distFromCenter = Math.sqrt(this.playerPos.x * this.playerPos.x + this.playerPos.z * this.playerPos.z);
    const heightFromCenter = Math.abs(this.playerPos.y);

    const isNearBoundary = distFromCenter > (this.arenaRadius - 55) || heightFromCenter > (this.arenaHeight / 2 - 35);

    if (isNearBoundary) {
      soundManager.startBoundaryAlarm();
      // Boundary grid pulse
      if (this.boundaryGridMat) {
        this.boundaryGridMat.opacity = 0.7 + Math.sin(Date.now() * 0.015) * 0.3;
      }

      // Hard barrier repulsion
      if (distFromCenter >= this.arenaRadius - 5) {
        // Bounce inward
        const inwardNormal = new THREE.Vector3(-this.playerPos.x, 0, -this.playerPos.z).normalize();
        this.playerPos.addScaledVector(inwardNormal, 40 * delta);
        // Force ship to steer inward
        const targetQuat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, -1), inwardNormal);
        this.playerQuat.slerp(targetQuat, 4 * delta);
        this.takePlayerDamage(12 * delta);
      }
      if (heightFromCenter >= this.arenaHeight / 2 - 5) {
        this.playerPos.y = Math.sign(this.playerPos.y) * (this.arenaHeight / 2 - 8);
      }
    } else {
      soundManager.stopBoundaryAlarm();
      if (this.boundaryGridMat) {
        this.boundaryGridMat.opacity = 0.45;
      }
    }
  }

  private firePlayerLasers() {
    if (!this.playerShip) return;

    soundManager.playLaser(true);

    const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(this.playerQuat);
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(this.playerQuat);
    const speed = 260;

    // Dual Wing Blasters (Left & Right)
    const offsets = [-2.2, 2.2];

    for (const offset of offsets) {
      const mesh = createLaserBoltMesh(true);
      const spawnPos = this.playerPos.clone().addScaledVector(right, offset).addScaledVector(fwd, 2.5);

      mesh.position.copy(spawnPos);
      mesh.quaternion.copy(this.playerQuat);
      this.scene.add(mesh);

      this.lasers.push({
        id: this.nextLaserId++,
        mesh,
        velocity: fwd.clone().multiplyScalar(speed),
        life: 1.6,
        isPlayer: true,
        ownerId: 'player',
        color: 0x38bdf8,
      });
    }
  }

  private updateBots(delta: number) {
    for (const bot of this.participants) {
      if (bot.isPlayer) continue;

      if (bot.isDead) {
        if (this.mode === 'TRAINING') {
          bot.respawnTimer -= delta;
          if (bot.respawnTimer <= 0) {
            this.respawnBot(bot);
          }
        }
        continue;
      }

      bot.aiTimer -= delta;
      bot.fireCooldown -= delta;

      const botPos = bot.mesh.position;

      // 1. AI Decision Tree
      if (bot.aiTimer <= 0) {
        bot.aiTimer = 1.2 + Math.random() * 1.5;

        const distToPlayer = botPos.distanceTo(this.playerPos);
        const distFromCenter = Math.sqrt(botPos.x * botPos.x + botPos.z * botPos.z);

        if (distFromCenter > this.arenaRadius - 50) {
          // Steer back to center
          bot.targetDirection.set(-botPos.x, -botPos.y * 0.5, -botPos.z).normalize();
          bot.aiState = 'EVADE';
        } else if (distToPlayer < 180 && this.playerShields > 0) {
          // Pursue player
          const toPlayer = this.playerPos.clone().sub(botPos).normalize();
          bot.targetDirection.copy(toPlayer);
          bot.aiState = 'ATTACK';
        } else {
          // Pick a target rival or roam
          const randomDir = new THREE.Vector3(
            (Math.random() - 0.5) * 2,
            (Math.random() - 0.5) * 0.6,
            (Math.random() - 0.5) * 2
          ).normalize();
          bot.targetDirection.copy(randomDir);
          bot.aiState = 'PATROL';
        }
      }

      // 2. Rotate towards targetDirection
      const currentFwd = new THREE.Vector3(0, 0, -1).applyQuaternion(bot.mesh.quaternion);
      const targetQuat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, -1), bot.targetDirection);
      bot.mesh.quaternion.slerp(targetQuat, 2.8 * delta);

      // 3. Move forward
      bot.velocity.copy(currentFwd).multiplyScalar(bot.speed);
      botPos.addScaledVector(bot.velocity, delta);

      // Boundary clamp for bots
      const dist = Math.sqrt(botPos.x * botPos.x + botPos.z * botPos.z);
      if (dist > this.arenaRadius - 20) {
        const back = new THREE.Vector3(-botPos.x, 0, -botPos.z).normalize();
        botPos.addScaledVector(back, 30 * delta);
        bot.targetDirection.copy(back);
      }

      // 4. Firing Logic
      if (bot.fireCooldown <= 0 && this.playerShields > 0) {
        const toPlayer = this.playerPos.clone().sub(botPos);
        const distToPlayer = toPlayer.length();

        if (distToPlayer < 150) {
          toPlayer.normalize();
          const dot = currentFwd.dot(toPlayer);
          if (dot > 0.86) {
            // Player is in forward crosshair cone!
            this.fireEnemyLaser(bot);
            bot.fireCooldown = 1.4 + Math.random() * 1.6;
          }
        }
      }
    }
  }

  private fireEnemyLaser(bot: ShipParticipant) {
    soundManager.playLaser(false);

    const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(bot.mesh.quaternion);
    const speed = 220;

    const mesh = createLaserBoltMesh(false);
    mesh.position.copy(bot.mesh.position).addScaledVector(fwd, 2.0);
    mesh.quaternion.copy(bot.mesh.quaternion);
    this.scene.add(mesh);

    this.lasers.push({
      id: this.nextLaserId++,
      mesh,
      velocity: fwd.clone().multiplyScalar(speed),
      life: 1.8,
      isPlayer: false,
      ownerId: bot.id,
      color: 0xff3b30,
    });
  }

  private updateLasers(delta: number) {
    for (let i = this.lasers.length - 1; i >= 0; i--) {
      const laser = this.lasers[i];
      laser.mesh.position.addScaledVector(laser.velocity, delta);
      laser.life -= delta;

      if (laser.life <= 0) {
        this.scene.remove(laser.mesh);
        this.lasers.splice(i, 1);
      }
    }
  }

  private checkCollisions() {
    // 1. Lasers vs Ships
    for (let l = this.lasers.length - 1; l >= 0; l--) {
      const laser = this.lasers[l];
      const laserPos = laser.mesh.position;

      // Laser vs Player
      if (!laser.isPlayer && this.playerShields > 0) {
        if (laserPos.distanceTo(this.playerPos) < 3.8) {
          // Deflect if in barrel roll
          if (this.currentManeuver === 'BARREL_ROLL') {
            this.createSparks(laserPos, 0x38bdf8, 8);
            soundManager.playHit();
          } else {
            this.takePlayerDamage(18);
            this.createSparks(laserPos, 0xef4444, 12);
            soundManager.playHit();

            // Check if killed by bot
            if (this.playerShields <= 0) {
              const bot = this.participants.find((p) => p.id === laser.ownerId);
              if (bot) {
                bot.kills++;
                bot.score += 100;
              }
            }
          }
          this.scene.remove(laser.mesh);
          this.lasers.splice(l, 1);
          continue;
        }
      }

      // Laser vs Bots
      for (const bot of this.participants) {
        if (bot.isPlayer || bot.isDead || laser.ownerId === bot.id) continue;

        if (laserPos.distanceTo(bot.mesh.position) < 4.2) {
          bot.shields -= laser.isPlayer ? 35 : 25;
          this.createSparks(laserPos, laser.color, 10);
          soundManager.playHit();

          if (bot.shields <= 0) {
            this.destroyBot(bot, laser.isPlayer);
          }

          this.scene.remove(laser.mesh);
          this.lasers.splice(l, 1);
          break;
        }
      }
    }

    // 2. Ships vs Asteroids
    for (const a of this.asteroids) {
      const aPos = a.position;
      const aRadius = a.userData.radius || 12;

      // Player vs Asteroid
      if (this.playerShields > 0 && this.playerPos.distanceTo(aPos) < aRadius + 3.2) {
        this.takePlayerDamage(25);
        this.createSparks(this.playerPos, 0xf59e0b, 15);
        soundManager.playExplosion(false);

        // Deflect player away
        const pushDir = this.playerPos.clone().sub(aPos).normalize();
        this.playerPos.addScaledVector(pushDir, 6);
      }
    }
  }

  private takePlayerDamage(amount: number) {
    this.playerShields = Math.max(0, this.playerShields - amount);

    if (this.playerShields <= 0) {
      this.destroyPlayer();
    }
  }

  private destroyPlayer() {
    soundManager.playExplosion(true);
    soundManager.playDefeat();
    this.createExplosion(this.playerPos, true);

    if (this.playerShip) {
      this.playerShip.visible = false;
    }

    const playerP = this.participants.find((p) => p.isPlayer);
    if (playerP) {
      playerP.isDead = true;
    }

    // Determine final rank
    this.sortRankings();
    const myRank = this.participants.findIndex((p) => p.isPlayer) + 1;

    setTimeout(() => {
      if (this.onGameOver) {
        this.onGameOver(false, myRank, this.playerKills);
      }
    }, 1400);
  }

  private destroyBot(bot: ShipParticipant, killedByPlayer: boolean) {
    bot.isDead = true;
    bot.shields = 0;
    bot.mesh.visible = false;
    bot.respawnTimer = 4.5;

    soundManager.playExplosion(true);
    this.createExplosion(bot.mesh.position, false);

    if (killedByPlayer) {
      this.playerKills++;
      const playerP = this.participants.find((p) => p.isPlayer);
      if (playerP) {
        playerP.kills = this.playerKills;
        playerP.score += 100;
      }
    }

    // Check Arena PvP victory condition
    if (this.mode === 'WLD_ARENA') {
      const aliveCount = this.participants.filter((p) => !p.isDead).length;
      if (aliveCount === 1 && !this.participants.find((p) => p.isPlayer)?.isDead) {
        // Player is sole survivor! VICTORY!
        soundManager.playWeb3Success();
        setTimeout(() => {
          if (this.onGameOver) {
            this.onGameOver(true, 1, this.playerKills);
          }
        }, 1200);
      }
    }
  }

  private respawnBot(bot: ShipParticipant) {
    bot.isDead = false;
    bot.shields = bot.maxShields;
    bot.mesh.visible = true;

    const angle = Math.random() * Math.PI * 2;
    const dist = 100 + Math.random() * 80;
    bot.mesh.position.set(Math.cos(angle) * dist, (Math.random() - 0.5) * 50, Math.sin(angle) * dist);
  }

  private createSparks(pos: THREE.Vector3, colorHex: number, count = 10) {
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    for (let i = 0; i < count; i++) {
      const pGeo = new THREE.SphereGeometry(0.18, 4, 4);
      const pMat = new THREE.MeshBasicMaterial({ color: colorHex });
      const mesh = new THREE.Mesh(pGeo, pMat);
      mesh.position.copy(pos);
      this.scene.add(mesh);

      const vel = new THREE.Vector3(
        (Math.random() - 0.5) * 35,
        (Math.random() - 0.5) * 35,
        (Math.random() - 0.5) * 35
      );

      this.particles.push({
        mesh,
        velocity: vel,
        life: 0.35 + Math.random() * 0.25,
        maxLife: 0.6,
        color: new THREE.Color(colorHex),
        size: 0.2,
      });
    }
  }

  private createExplosion(pos: THREE.Vector3, isLarge = false) {
    const count = isLarge ? 50 : 30;
    const colors = [0xff4400, 0xffbb00, 0xff0044, 0xffffff];

    for (let i = 0; i < count; i++) {
      const size = 0.3 + Math.random() * 0.8;
      const pGeo = new THREE.DodecahedronGeometry(size, 0);
      const c = colors[Math.floor(Math.random() * colors.length)];
      const pMat = new THREE.MeshBasicMaterial({ color: c });

      const mesh = new THREE.Mesh(pGeo, pMat);
      mesh.position.copy(pos);
      this.scene.add(mesh);

      const speed = isLarge ? 60 : 45;
      const vel = new THREE.Vector3(
        (Math.random() - 0.5) * speed,
        (Math.random() - 0.5) * speed,
        (Math.random() - 0.5) * speed
      );

      this.particles.push({
        mesh,
        velocity: vel,
        life: 0.8 + Math.random() * 0.6,
        maxLife: 1.4,
        color: new THREE.Color(c),
        size,
      });
    }
  }

  private updateParticles(delta: number) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.mesh.position.addScaledVector(p.velocity, delta);
      p.velocity.multiplyScalar(0.96); // Drag
      p.life -= delta;

      const scale = Math.max(0.01, p.life / p.maxLife);
      p.mesh.scale.set(scale, scale, scale);

      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        this.particles.splice(i, 1);
      }
    }
  }

  private updateCamera(delta: number) {
    if (!this.playerShip) return;

    // FOV changes smoothly with Boost / Brake
    const targetFov = this.isBoosting ? 74 : this.isBraking ? 52 : 60;
    this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, targetFov, 5 * delta);
    this.camera.updateProjectionMatrix();

    // Calculate desired camera position in 3rd person follow behind ship
    const desiredCamPos = this.playerPos.clone()
      .add(this.cameraOffset.clone().applyQuaternion(this.playerQuat));

    // Dynamic camera lag for speed and arcade weight feel
    this.currentCameraPos.lerp(desiredCamPos, 12 * delta);
    this.camera.position.copy(this.currentCameraPos);

    // Look target slightly ahead of ship
    const lookTarget = this.playerPos.clone()
      .add(this.cameraLookOffset.clone().applyQuaternion(this.playerQuat));
    this.currentCameraTarget.lerp(lookTarget, 16 * delta);

    this.camera.lookAt(this.currentCameraTarget);

    // Tilt camera slightly with roll
    this.camera.up.set(0, 1, 0).applyQuaternion(this.playerQuat);
  }

  private sortRankings() {
    this.participants.sort((a, b) => {
      // Living ships rank higher than dead ones
      if (a.isDead && !b.isDead) return 1;
      if (!a.isDead && b.isDead) return -1;
      // Then by kills
      if (b.kills !== a.kills) return b.kills - a.kills;
      // Then by shields
      return b.shields - a.shields;
    });
  }

  private syncStatsAndRankings() {
    this.sortRankings();
    const myRank = this.participants.findIndex((p) => p.isPlayer) + 1;

    const distFromCenter = Math.sqrt(this.playerPos.x * this.playerPos.x + this.playerPos.z * this.playerPos.z);
    const heightFromCenter = Math.abs(this.playerPos.y);
    const isNearBoundary = distFromCenter > (this.arenaRadius - 55) || heightFromCenter > (this.arenaHeight / 2 - 35);
    const boundaryRatio = Math.min(1, Math.max(0, (distFromCenter - (this.arenaRadius - 55)) / 55));

    if (this.onStatsUpdate) {
      this.onStatsUpdate(
        {
          shields: Math.round(this.playerShields),
          maxShields: this.maxShields,
          boostEnergy: Math.round(this.boostEnergy),
          maxBoostEnergy: this.maxBoostEnergy,
          kills: this.playerKills,
          rank: myRank,
          isBoosting: this.isBoosting,
          isBraking: this.isBraking,
          alertBoundary: isNearBoundary,
          boundaryDistanceRatio: boundaryRatio,
          currentManeuver: this.currentManeuver,
          maneuverProgress: this.maneuverDuration > 0 ? this.maneuverTimer / this.maneuverDuration : 0,
          speed: Math.round(this.currentSpeed),
        },
        [...this.participants]
      );
    }
  }

  private onWindowResize = () => {
    if (!this.container || !this.camera || !this.renderer) return;
    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  };

  public destroy() {
    this.isDestroyed = true;
    soundManager.stopBoundaryAlarm();
    if (this.animFrameId !== null) {
      cancelAnimationFrame(this.animFrameId);
    }
    window.removeEventListener('resize', this.onWindowResize);
    if (this.renderer && this.renderer.domElement && this.renderer.domElement.parentNode) {
      this.renderer.domElement.parentNode.removeChild(this.renderer.domElement);
    }
    this.renderer.dispose();
  }
}
