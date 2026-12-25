/**
 * Procedural 3D Models and Geometries for Star Fox All-Range Mode
 */
import * as THREE from 'three';

/**
 * Creates the Player's Arwing-style Starfighter
 * Distinctive multi-faceted fuselage, cyan cockpit, twin swept delta wings,
 * dual blasters, and twin blue glowing plasma engine nacelles.
 */
export function createPlayerShip(): THREE.Group {
  const shipGroup = new THREE.Group();
  shipGroup.name = 'player_ship';

  // Base metallic materials
  const hullMat = new THREE.MeshStandardMaterial({
    color: 0xd8e4ec, // Silver-white alloy
    metalness: 0.65,
    roughness: 0.35,
    flatShading: true,
  });

  const darkMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b, // Dark titanium armor plating
    metalness: 0.8,
    roughness: 0.4,
    flatShading: true,
  });

  const cockpitMat = new THREE.MeshPhysicalMaterial({
    color: 0x06b6d4, // Cyan energy glass
    emissive: 0x0891b2,
    emissiveIntensity: 0.6,
    metalness: 0.2,
    roughness: 0.1,
    transmission: 0.6,
    transparent: true,
    opacity: 0.85,
    reflectivity: 0.9,
  });

  const neonBlueMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    wireframe: false,
  });

  const thrusterGlowMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.9,
  });

  // 1. Central Fuselage (Sharp nose to wide rear)
  const fuselageGeo = new THREE.BufferGeometry();
  // Vertices for faceted aerodynamic starfighter nose & body
  const vertices = new Float32Array([
    // Nose point
    0, 0, -4.5,
    // Mid top ridge
    0, 0.7, -1.0,
    // Mid bottom keel
    0, -0.6, -1.0,
    // Left shoulder
    -1.2, 0.2, 0.5,
    // Right shoulder
    1.2, 0.2, 0.5,
    // Rear top spine
    0, 0.9, 2.5,
    // Rear bottom
    0, -0.5, 2.5,
    // Rear left engine mount
    -1.1, 0.1, 2.2,
    // Rear right engine mount
    1.1, 0.1, 2.2,
  ]);

  // Faces
  const indices = [
    0, 1, 3, // Nose top-left
    0, 4, 1, // Nose top-right
    0, 3, 2, // Nose bottom-left
    0, 2, 4, // Nose bottom-right
    1, 5, 3, // Mid dorsal left
    1, 4, 5, // Mid dorsal right
    2, 3, 6, // Mid ventral left
    2, 6, 4, // Mid ventral right
    3, 5, 7, // Left flank
    4, 8, 5, // Right flank
    3, 7, 6, // Left under
    4, 6, 8, // Right under
    5, 8, 7, // Back face top
    6, 7, 8, // Back face bottom
  ];

  fuselageGeo.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
  fuselageGeo.setIndex(indices);
  fuselageGeo.computeVertexNormals();

  const fuselage = new THREE.Mesh(fuselageGeo, hullMat);
  shipGroup.add(fuselage);

  // 2. Cockpit Canopy (Glowing cyan faceted glass)
  const cockpitGeo = new THREE.BufferGeometry();
  const cockpitVerts = new Float32Array([
    0, 0.4, -2.5,   // Front tip
    0, 0.95, -0.4,  // High point
    -0.45, 0.55, -0.3, // Left
    0.45, 0.55, -0.3,  // Right
    0, 0.85, 0.8,   // Rear slope
    -0.4, 0.5, 0.7, // Rear left
    0.4, 0.5, 0.7,  // Rear right
  ]);
  const cockpitIndices = [
    0, 1, 2,
    0, 3, 1,
    1, 4, 2,
    1, 3, 4,
    2, 4, 5,
    3, 6, 4,
  ];
  cockpitGeo.setAttribute('position', new THREE.BufferAttribute(cockpitVerts, 3));
  cockpitGeo.setIndex(cockpitIndices);
  cockpitGeo.computeVertexNormals();

  const cockpit = new THREE.Mesh(cockpitGeo, cockpitMat);
  shipGroup.add(cockpit);

  // 3. Swept Delta Wings (Left & Right) with Neon Edge Trims
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 0);
  wingShape.lineTo(-4.8, 1.6);
  wingShape.lineTo(-5.2, 1.4);
  wingShape.lineTo(-4.6, 2.6);
  wingShape.lineTo(-1.0, 2.2);
  wingShape.closePath();

  const extrudeSettings = { depth: 0.12, bevelEnabled: true, bevelSegments: 1, steps: 1, bevelSize: 0.05, bevelThickness: 0.05 };
  const leftWingGeo = new THREE.ExtrudeGeometry(wingShape, extrudeSettings);
  leftWingGeo.rotateX(Math.PI / 2);

  const leftWing = new THREE.Mesh(leftWingGeo, hullMat);
  leftWing.position.set(-0.6, 0.15, -0.5);
  shipGroup.add(leftWing);

  // Right wing (mirrored)
  const rightWing = leftWing.clone();
  rightWing.scale.set(-1, 1, 1);
  shipGroup.add(rightWing);

  // Wing Neon Blue Light Strips
  const wingTrimGeo = new THREE.CylinderGeometry(0.04, 0.04, 5.0, 5);
  wingTrimGeo.rotateZ(Math.PI / 2.7);
  const leftTrim = new THREE.Mesh(wingTrimGeo, neonBlueMat);
  leftTrim.position.set(-3.0, 0.22, 0.5);
  shipGroup.add(leftTrim);

  const rightTrim = leftTrim.clone();
  rightTrim.position.set(3.0, 0.22, 0.5);
  rightTrim.rotation.z = -leftTrim.rotation.z;
  shipGroup.add(rightTrim);

  // 4. Vertical Stabilizers / Upper Winglets (Star Fox G-diffusers)
  const finGeo = new THREE.ConeGeometry(0.6, 2.2, 4);
  finGeo.rotateZ(0.2);
  const leftFin = new THREE.Mesh(finGeo, darkMat);
  leftFin.position.set(-1.8, 0.9, 1.2);
  leftFin.rotation.x = -0.3;
  leftFin.rotation.z = 0.35;
  shipGroup.add(leftFin);

  const rightFin = leftFin.clone();
  rightFin.position.set(1.8, 0.9, 1.2);
  rightFin.rotation.z = -0.35;
  shipGroup.add(rightFin);

  // 5. Dual Laser Cannons (Front blasters mounted on wings)
  const cannonGeo = new THREE.CylinderGeometry(0.1, 0.12, 2.4, 6);
  cannonGeo.rotateX(Math.PI / 2);

  const leftCannon = new THREE.Mesh(cannonGeo, darkMat);
  leftCannon.position.set(-2.2, -0.1, 0.2);
  shipGroup.add(leftCannon);

  const rightCannon = leftCannon.clone();
  rightCannon.position.set(2.2, -0.1, 0.2);
  shipGroup.add(rightCannon);

  // Cannon glowing tips
  const tipGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.4, 6);
  tipGeo.rotateX(Math.PI / 2);
  const leftTip = new THREE.Mesh(tipGeo, neonBlueMat);
  leftTip.position.set(-2.2, -0.1, -1.1);
  shipGroup.add(leftTip);

  const rightTip = leftTip.clone();
  rightTip.position.set(2.2, -0.1, -1.1);
  shipGroup.add(rightTip);

  // 6. Twin Engine Thrusters (Glowing cyan/blue exhaust nacelles)
  const engineBodyGeo = new THREE.CylinderGeometry(0.38, 0.48, 1.6, 8);
  engineBodyGeo.rotateX(Math.PI / 2);

  const leftEngine = new THREE.Mesh(engineBodyGeo, darkMat);
  leftEngine.position.set(-0.85, 0.1, 2.1);
  shipGroup.add(leftEngine);

  const rightEngine = leftEngine.clone();
  rightEngine.position.set(0.85, 0.1, 2.1);
  shipGroup.add(rightEngine);

  // Exhaust Plumes (conical blue glow)
  const exhaustGeo = new THREE.ConeGeometry(0.42, 1.4, 8);
  exhaustGeo.rotateX(-Math.PI / 2);

  const leftExhaust = new THREE.Mesh(exhaustGeo, thrusterGlowMat);
  leftExhaust.position.set(-0.85, 0.1, 3.2);
  leftExhaust.name = 'left_exhaust';
  shipGroup.add(leftExhaust);

  const rightExhaust = leftExhaust.clone();
  rightExhaust.position.set(0.85, 0.1, 3.2);
  rightExhaust.name = 'right_exhaust';
  shipGroup.add(rightExhaust);

  // Dynamic point light for engine exhaust
  const engineLight = new THREE.PointLight(0x38bdf8, 3.0, 15);
  engineLight.position.set(0, 0.1, 3.0);
  shipGroup.add(engineLight);

  return shipGroup;
}

/**
 * Creates an Enemy Star Wolf / Interceptor Starfighter
 * Aggressive silhouette with crimson / dark titanium hull, forward angled wings,
 * red cockpit, and orange/red engine exhaust.
 */
export function createEnemyShip(index = 0): THREE.Group {
  const shipGroup = new THREE.Group();
  shipGroup.name = `enemy_ship_${index}`;

  const colors = [0xdc2626, 0x9333ea, 0xe11d48, 0xf97316, 0xef4444, 0xa855f7, 0xf43f5e];
  const accentColor = colors[index % colors.length];

  const darkMat = new THREE.MeshStandardMaterial({
    color: 0x18181b, // Jet black alloy
    metalness: 0.85,
    roughness: 0.3,
    flatShading: true,
  });

  const accentMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    metalness: 0.7,
    roughness: 0.35,
    flatShading: true,
  });

  const redCockpitMat = new THREE.MeshBasicMaterial({
    color: 0xff3344,
  });

  const redThrusterMat = new THREE.MeshBasicMaterial({
    color: 0xff4422,
    transparent: true,
    opacity: 0.9,
  });

  // Sharp arrowhead body
  const bodyGeo = new THREE.ConeGeometry(1.2, 4.8, 4);
  bodyGeo.rotateX(Math.PI / 2);
  const body = new THREE.Mesh(bodyGeo, darkMat);
  shipGroup.add(body);

  // Forward Swept Wings
  const wingGeo = new THREE.BoxGeometry(7.0, 0.15, 1.8);
  const wing = new THREE.Mesh(wingGeo, accentMat);
  wing.position.set(0, 0, 0.4);
  wing.rotation.y = -0.25; // Forward sweep
  shipGroup.add(wing);

  // Wingtip vertical daggers
  const daggerGeo = new THREE.BoxGeometry(0.12, 1.6, 1.4);
  const leftDagger = new THREE.Mesh(daggerGeo, darkMat);
  leftDagger.position.set(-3.4, 0, 0.8);
  shipGroup.add(leftDagger);

  const rightDagger = leftDagger.clone();
  rightDagger.position.set(3.4, 0, 0.8);
  shipGroup.add(rightDagger);

  // Red Cockpit visor
  const visorGeo = new THREE.BoxGeometry(0.7, 0.4, 1.2);
  const visor = new THREE.Mesh(visorGeo, redCockpitMat);
  visor.position.set(0, 0.45, -0.6);
  shipGroup.add(visor);

  // Dual Rear Thrusters
  const thrusterGeo = new THREE.CylinderGeometry(0.35, 0.45, 1.2, 6);
  thrusterGeo.rotateX(Math.PI / 2);

  const leftThruster = new THREE.Mesh(thrusterGeo, darkMat);
  leftThruster.position.set(-0.75, 0, 2.2);
  shipGroup.add(leftThruster);

  const rightThruster = leftThruster.clone();
  rightThruster.position.set(0.75, 0, 2.2);
  shipGroup.add(rightThruster);

  // Thruster flames
  const flameGeo = new THREE.ConeGeometry(0.38, 1.2, 6);
  flameGeo.rotateX(-Math.PI / 2);

  const leftFlame = new THREE.Mesh(flameGeo, redThrusterMat);
  leftFlame.position.set(-0.75, 0, 3.0);
  shipGroup.add(leftFlame);

  const rightFlame = leftFlame.clone();
  rightFlame.position.set(0.75, 0, 3.0);
  shipGroup.add(rightFlame);

  // Point light for enemy engine
  const light = new THREE.PointLight(0xff3322, 1.8, 12);
  light.position.set(0, 0, 2.5);
  shipGroup.add(light);

  return shipGroup;
}

/**
 * Creates the massive glowing Arena Boundary Wall matching the screenshot
 * A massive cylindrical cage with bright neon red wireframe grid lines
 * and an animated warning pulse!
 */
export function createArenaBoundary(radius = 320, height = 300): THREE.Group {
  const boundaryGroup = new THREE.Group();
  boundaryGroup.name = 'arena_boundary';

  // 1. Cylindrical Wireframe Red Grid (like the Star Fox perimeter fence in image)
  const cylGeo = new THREE.CylinderGeometry(radius, radius, height, 48, 20, true);
  const gridMat = new THREE.MeshBasicMaterial({
    color: 0xef4444,
    wireframe: true,
    transparent: true,
    opacity: 0.85,
    side: THREE.BackSide,
  });
  const gridMesh = new THREE.Mesh(cylGeo, gridMat);
  gridMesh.name = 'boundary_grid';
  boundaryGroup.add(gridMesh);

  // 2. Translucent glowing red forcefield backing
  const backingMat = new THREE.MeshBasicMaterial({
    color: 0x991b1b,
    transparent: true,
    opacity: 0.12,
    side: THREE.BackSide,
  });
  const backingMesh = new THREE.Mesh(cylGeo, backingMat);
  boundaryGroup.add(backingMesh);

  // 3. Top and Bottom Glowing Danger Rings
  const ringGeo = new THREE.TorusGeometry(radius, 1.2, 8, 48);
  ringGeo.rotateX(Math.PI / 2);
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xff2244 });

  const topRing = new THREE.Mesh(ringGeo, ringMat);
  topRing.position.y = height / 2;
  boundaryGroup.add(topRing);

  const bottomRing = topRing.clone();
  bottomRing.position.y = -height / 2;
  boundaryGroup.add(bottomRing);

  // 4. Subtle floor grid plane for spatial altitude reference
  const floorGrid = new THREE.GridHelper(radius * 1.9, 36, 0xef4444, 0x450a0a);
  floorGrid.position.y = -height / 2 + 1;
  boundaryGroup.add(floorGrid);

  return boundaryGroup;
}

/**
 * Creates procedural Rocky Asteroids with vertex displacement
 */
export function createAsteroid(radius = 12): THREE.Mesh {
  const geo = new THREE.DodecahedronGeometry(radius, 1);
  const pos = geo.attributes.position;
  const vec = new THREE.Vector3();

  // Perturb vertices for jagged organic asteroid crater feel
  for (let i = 0; i < pos.count; i++) {
    vec.fromBufferAttribute(pos, i);
    const noise = (Math.sin(vec.x * 0.4) + Math.cos(vec.y * 0.4) + Math.sin(vec.z * 0.4)) * 0.28;
    vec.multiplyScalar(1 + noise);
    pos.setXYZ(i, vec.x, vec.y, vec.z);
  }
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    roughness: 0.9,
    metalness: 0.15,
    flatShading: true,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Creates 3D Starfield Skybox with 3,500 glowing stars and depth
 */
export function createStarfield(count = 3500, radius = 700): THREE.Points {
  const geo = new THREE.BufferGeometry();
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);

  const colorPalette = [
    new THREE.Color(0xffffff), // Bright white
    new THREE.Color(0xa5f3fc), // Cyan tint
    new THREE.Color(0xfef08a), // Warm yellow tint
    new THREE.Color(0x93c5fd), // Pale blue
    new THREE.Color(0xf472b6), // Soft nebula pink
  ];

  for (let i = 0; i < count; i++) {
    // Distribute on sphere surface and interior
    const u = Math.random();
    const v = Math.random();
    const theta = u * 2.0 * Math.PI;
    const phi = Math.acos(2.0 * v - 1.0);
    const r = radius * (0.8 + Math.random() * 0.2);

    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
    positions[i * 3 + 2] = r * Math.cos(phi);

    const c = colorPalette[Math.floor(Math.random() * colorPalette.length)];
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }

  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const mat = new THREE.PointsMaterial({
    size: 2.2,
    vertexColors: true,
    transparent: true,
    opacity: 0.95,
  });

  return new THREE.Points(geo, mat);
}

/**
 * Creates a high-visibility Laser Bolt
 */
export function createLaserBoltMesh(isPlayer = true): THREE.Mesh {
  const length = isPlayer ? 6.5 : 5.0;
  const radius = isPlayer ? 0.22 : 0.2;
  const geo = new THREE.CylinderGeometry(radius, radius, length, 6);
  geo.rotateX(Math.PI / 2);

  const mat = new THREE.MeshBasicMaterial({
    color: isPlayer ? 0x38bdf8 : 0xff3b30, // Bright cyan vs aggressive red
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = isPlayer ? 'player_laser' : 'enemy_laser';
  return mesh;
}
