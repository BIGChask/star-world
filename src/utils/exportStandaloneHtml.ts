/**
 * Generates an autonomous, standalone single HTML file
 * with embedded Three.js CDN, synthesized audio, procedural 3D models,
 * and mobile/desktop controls matching the Star Fox All-Range Mode game.
 */

export function downloadStandaloneHtmlFile() {
  const htmlContent = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <title>Star World All-Range Mode 3D - Standalone</title>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"><\/script>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Orbitron:wght@500;700;900&family=Rajdhani:wght@500;600;700&display=swap" rel="stylesheet">
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; user-select: none; -webkit-user-select: none; }
    body { background: #000; color: #fff; font-family: 'Rajdhani', sans-serif; overflow: hidden; touch-action: none; width: 100vw; height: 100vh; }
    #canvas-container { position: absolute; inset: 0; z-index: 1; }
    .hud-overlay { position: absolute; inset: 0; z-index: 10; pointer-events: none; display: flex; flex-direction: column; justify-content: space-between; padding: 16px; }
    .arcade-btn {
      background: radial-gradient(circle at 35% 35%, rgba(30, 58, 95, 0.85) 0%, rgba(10, 20, 38, 0.95) 75%);
      box-shadow: inset 0 0 12px rgba(56, 189, 248, 0.4), 0 4px 16px rgba(0, 0, 0, 0.6), 0 0 15px rgba(56, 189, 248, 0.3);
      border: 2px solid rgba(56, 189, 248, 0.6);
      backdrop-filter: blur(8px);
      border-radius: 50%;
      cursor: pointer;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      color: #7dd3fc;
      font-family: 'Orbitron', monospace;
      font-weight: bold;
    }
    .arcade-btn:active { transform: scale(0.92); border-color: #38bdf8; box-shadow: inset 0 0 20px #38bdf8, 0 0 25px #38bdf8; }
    .hud-box { background: rgba(5, 15, 25, 0.7); border: 1px solid rgba(6, 182, 212, 0.3); backdrop-filter: blur(6px); border-radius: 8px; padding: 8px 12px; }
    .alert-banner { display: none; background: rgba(127, 29, 29, 0.85); border: 2px solid #ef4444; color: #fef08a; font-family: 'Orbitron', monospace; font-weight: 900; padding: 8px 24px; border-radius: 8px; text-align: center; box-shadow: 0 0 25px #ef4444; animation: pulse 0.8s infinite; }
    @keyframes pulse { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.05); } }
  </style>
</head>
<body>
  <div id="canvas-container"></div>
  <div class="hud-overlay">
    <!-- Top HUD -->
    <div style="display: flex; justify-content: space-between; align-items: flex-start; width: 100%;">
      <div class="hud-box">
        <div style="font-family: 'Orbitron'; font-weight: bold; color: #fff; font-size: 14px;">WLD Arena PvP - 8 Jugadores</div>
        <div style="font-size: 13px; color: #94a3b8;">Jugadores vivos: <strong id="alive-count" style="color:#38bdf8;">8/8</strong> | Bajas: <strong id="kill-count" style="color:#f59e0b;">0</strong></div>
      </div>
      <div id="alert-box" class="alert-banner">¡ALERTA: LÍMITE DE LA ARENA!</div>
      <canvas id="radar" width="110" height="110" style="border-radius: 50%; box-shadow: 0 0 10px rgba(34, 197, 94, 0.4);"></canvas>
    </div>

    <!-- Bottom HUD -->
    <div style="display: flex; justify-content: space-between; align-items: flex-end; width: 100%;">
      <!-- Left Joystick -->
      <div id="joystick-base" style="width: 130px; height: 130px; border-radius: 50%; background: rgba(15, 23, 42, 0.6); border: 2px solid rgba(6, 182, 212, 0.4); position: relative; pointer-events: auto;">
        <div id="joystick-knob" style="width: 50px; height: 50px; border-radius: 50%; background: radial-gradient(circle, #38bdf8, #0284c7); position: absolute; top: 40px; left: 40px; box-shadow: 0 0 12px #38bdf8;"></div>
      </div>

      <!-- Center Shield -->
      <div style="display: flex; flex-direction: column; align-items: center; gap: 4px;">
        <div style="font-family: 'Orbitron'; font-weight: bold; font-size: 14px; color: #67e8f9;">ESCUDOS: <span id="shield-val" style="color:#4ade80;">100%</span></div>
        <div style="width: 200px; height: 16px; background: rgba(2, 6, 23, 0.8); border: 1px solid #06b6d4; border-radius: 3px; padding: 2px;">
          <div id="shield-bar" style="width: 100%; height: 100%; background: linear-gradient(90deg, #22c55e, #4ade80); border-radius: 2px; transition: width 0.15s;"></div>
        </div>
      </div>

      <!-- Right Buttons -->
      <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; pointer-events: auto;">
        <button id="btn-fire" class="arcade-btn" style="width: 70px; height: 70px; font-size: 10px;">DISPARO</button>
        <button id="btn-boost" class="arcade-btn" style="width: 70px; height: 70px; font-size: 9px;">IMPULSO<br>/BOOST</button>
        <button id="btn-brake" class="arcade-btn" style="width: 70px; height: 70px; font-size: 9px;">FRENO<br>/BRAKE</button>
        <button id="btn-uturn" class="arcade-btn" style="width: 70px; height: 70px; font-size: 10px;">U-TURN</button>
      </div>
    </div>
  </div>

  <script>
    // Audio Synthesizer
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    let actx = null;
    function playLaser() {
      if (!actx) actx = new AudioCtx();
      const t = actx.currentTime;
      const osc = actx.createOscillator();
      const gain = actx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(800, t);
      osc.frequency.exponentialRampToValueAtTime(120, t + 0.12);
      gain.gain.setValueAtTime(0.25, t);
      gain.gain.linearRampToValueAtTime(0.01, t + 0.12);
      osc.connect(gain); gain.connect(actx.destination);
      osc.start(t); osc.stop(t + 0.13);
    }

    // Three.js 3D Setup
    const container = document.getElementById('canvas-container');
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x030712, 0.002);
    const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.5, 1000);
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    // Lights
    scene.add(new THREE.AmbientLight(0x334155, 1.8));
    const sun = new THREE.DirectionalLight(0xffffff, 2.5);
    sun.position.set(100, 200, 100);
    scene.add(sun);

    // Red Grid Arena Boundary
    const arenaRadius = 260;
    const boundaryGeo = new THREE.CylinderGeometry(arenaRadius, arenaRadius, 220, 36, 16, true);
    const boundaryMat = new THREE.MeshBasicMaterial({ color: 0xef4444, wireframe: true, transparent: true, opacity: 0.7, side: THREE.BackSide });
    const boundary = new THREE.Mesh(boundaryGeo, boundaryMat);
    scene.add(boundary);

    // Stars
    const starGeo = new THREE.BufferGeometry();
    const starCoords = [];
    for (let i = 0; i < 2500; i++) {
      starCoords.push((Math.random() - 0.5) * 1200, (Math.random() - 0.5) * 1200, (Math.random() - 0.5) * 1200);
    }
    starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starCoords, 3));
    scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 2 })));

    // Player Ship Model
    const ship = new THREE.Group();
    const hullMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.7, roughness: 0.3, flatShading: true });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.8, roughness: 0.4 });
    const glassMat = new THREE.MeshBasicMaterial({ color: 0x06b6d4 });

    const bodyGeo = new THREE.ConeGeometry(1.2, 5.0, 4);
    bodyGeo.rotateX(-Math.PI / 2);
    ship.add(new THREE.Mesh(bodyGeo, hullMat));

    const wingGeo = new THREE.BoxGeometry(6.5, 0.15, 2.2);
    const wings = new THREE.Mesh(wingGeo, hullMat);
    wings.position.set(0, 0, 0.6);
    ship.add(wings);

    const cockpit = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.4, 1.4), glassMat);
    cockpit.position.set(0, 0.4, -0.4);
    ship.add(cockpit);

    ship.position.set(0, 10, 80);
    scene.add(ship);

    // Enemy Bots
    const bots = [];
    for (let i = 0; i < 7; i++) {
      const b = new THREE.Mesh(new THREE.ConeGeometry(1.2, 4.5, 4), new THREE.MeshStandardMaterial({ color: 0xdc2626, flatShading: true }));
      b.rotation.x = -Math.PI / 2;
      const angle = (i / 7) * Math.PI * 2;
      b.position.set(Math.cos(angle) * 120, (Math.random() - 0.5) * 40, Math.sin(angle) * 120);
      scene.add(b);
      bots.push({ mesh: b, hp: 80, isDead: false });
    }

    // State
    let shields = 100, kills = 0, speed = 55, targetSpeed = 55;
    let pitchInput = 0, yawInput = 0, isFiring = false;
    let lasers = [];
    const shipQuat = new THREE.Quaternion();

    // Controls
    document.getElementById('btn-fire').onpointerdown = () => { isFiring = true; };
    window.onpointerup = () => { isFiring = false; };
    document.getElementById('btn-boost').onpointerdown = () => { targetSpeed = 120; };
    document.getElementById('btn-boost').onpointerup = () => { targetSpeed = 55; };
    document.getElementById('btn-brake').onpointerdown = () => { targetSpeed = 22; };
    document.getElementById('btn-brake').onpointerup = () => { targetSpeed = 55; };

    // Joystick Touch
    const jBase = document.getElementById('joystick-base');
    const jKnob = document.getElementById('joystick-knob');
    let jTouchId = null;
    jBase.ontouchstart = (e) => {
      e.preventDefault();
      jTouchId = e.changedTouches[0].identifier;
      updateJoystick(e.changedTouches[0]);
    };
    jBase.ontouchmove = (e) => {
      e.preventDefault();
      for (let t of e.changedTouches) if (t.identifier === jTouchId) updateJoystick(t);
    };
    jBase.ontouchend = () => {
      jTouchId = null;
      jKnob.style.transform = 'translate(0px, 0px)';
      pitchInput = 0; yawInput = 0;
    };
    function updateJoystick(t) {
      const rect = jBase.getBoundingClientRect();
      const dx = t.clientX - (rect.left + rect.width / 2);
      const dy = t.clientY - (rect.top + rect.height / 2);
      const dist = Math.min(45, Math.hypot(dx, dy));
      const angle = Math.atan2(dy, dx);
      const kx = Math.cos(angle) * dist;
      const ky = Math.sin(angle) * dist;
      jKnob.style.transform = 'translate(' + kx + 'px,' + ky + 'px)';
      yawInput = kx / 45;
      pitchInput = ky / 45;
    }

    // Keyboard Fallback
    window.onkeydown = (e) => {
      if (e.code === 'KeyW' || e.code === 'ArrowUp') pitchInput = 1;
      if (e.code === 'KeyS' || e.code === 'ArrowDown') pitchInput = -1;
      if (e.code === 'KeyA' || e.code === 'ArrowLeft') yawInput = -1;
      if (e.code === 'KeyD' || e.code === 'ArrowRight') yawInput = 1;
      if (e.code === 'Space') isFiring = true;
      if (e.code === 'ShiftLeft') targetSpeed = 120;
    };
    window.onkeyup = (e) => {
      if (['KeyW','KeyS','ArrowUp','ArrowDown'].includes(e.code)) pitchInput = 0;
      if (['KeyA','KeyD','ArrowLeft','ArrowRight'].includes(e.code)) yawInput = 0;
      if (e.code === 'Space') isFiring = false;
      if (e.code === 'ShiftLeft') targetSpeed = 55;
    };

    // Main Loop
    let fireCd = 0;
    function loop() {
      requestAnimationFrame(loop);
      speed += (targetSpeed - speed) * 0.1;

      // Steering
      const qP = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), pitchInput * 0.035);
      const qY = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -yawInput * 0.035);
      shipQuat.multiply(qP).premultiply(qY);
      ship.quaternion.copy(shipQuat);
      ship.rotateZ(-yawInput * 0.8);

      // Forward
      const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(shipQuat);
      ship.position.addScaledVector(fwd, speed * 0.016);

      // Boundary Alert
      const dist = Math.hypot(ship.position.x, ship.position.z);
      document.getElementById('alert-box').style.display = dist > arenaRadius - 45 ? 'block' : 'none';

      // Firing
      fireCd -= 0.016;
      if (isFiring && fireCd <= 0) {
        playLaser();
        const l = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 5, 4), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
        l.quaternion.copy(shipQuat);
        l.position.copy(ship.position).addScaledVector(fwd, 3);
        scene.add(l);
        lasers.push({ mesh: l, vel: fwd.clone().multiplyScalar(220), life: 1.5 });
        fireCd = 0.18;
      }

      // Update Lasers
      for (let i = lasers.length - 1; i >= 0; i--) {
        const l = lasers[i];
        l.mesh.position.addScaledVector(l.vel, 0.016);
        l.life -= 0.016;
        if (l.life <= 0) { scene.remove(l.mesh); lasers.splice(i, 1); }
      }

      // Camera Follow
      const camTarget = ship.position.clone().add(new THREE.Vector3(0, 4, 16).applyQuaternion(shipQuat));
      camera.position.lerp(camTarget, 0.15);
      camera.lookAt(ship.position.clone().add(fwd.clone().multiplyScalar(15)));

      renderer.render(scene, camera);
    }
    loop();
    window.onresize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };
  <\/script>
</body>
</html>`;

  const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'star_world_all_range_mode_3d.html';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
