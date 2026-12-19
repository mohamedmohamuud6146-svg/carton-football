import * as THREE from 'three';
import type { PitchSpec, PlayerProfile, TeamKit, WeatherMode } from '../types/game';
import {
  createAdBoardTexture,
  createFaceTexture,
  createJerseyTexture,
  createNetTexture,
  createNameTagTexture,
  createPitchTextures,
  createPowerBarTexture,
  createSkyTexture,
} from './textures';

export interface PlayerRig {
  root: THREE.Group;
  body: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftForearm: THREE.Group;
  rightForearm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftShin: THREE.Group;
  rightShin: THREE.Group;
  activeRing: THREE.Mesh;
  chevron: THREE.Mesh;
  shadow: THREE.Mesh;
  powerSprite: THREE.Sprite;
  powerCanvasCtx: CanvasRenderingContext2D;
  powerTexture: THREE.CanvasTexture;
  nameTag: THREE.Sprite;
}

/** Realistic athletic human football player rig (12+ composite articulated parts) */
export function buildPlayerRig(
  player: PlayerProfile,
  kit: TeamKit,
  isGK: boolean,
  isCaptain: boolean,
  shadowTex: THREE.CanvasTexture,
  maxAnisotropy: number,
): PlayerRig {
  const baseScale = Math.max(0.92, Math.min(1.09, player.heightCm / 184));
  const scale = isGK ? Math.max(1.09, Math.min(1.17, baseScale * 1.10)) : baseScale;
  const root = new THREE.Group();
  root.scale.setScalar(scale);

  // Soft contact shadow decal grounded on turf
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.35, 1.35),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.025;
  root.add(shadow);

  // Ground ring for active controlled player (crisp broadcast cyan)
  const activeRing = new THREE.Mesh(
    new THREE.RingGeometry(0.56, 0.72, 32),
    new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  activeRing.rotation.x = -Math.PI / 2;
  activeRing.position.y = 0.035;
  activeRing.visible = false;
  root.add(activeRing);

  // Sleek broadcast floating chevron above controlled player
  const chevron = new THREE.Mesh(
    new THREE.ConeGeometry(0.18, 0.34, 4),
    new THREE.MeshStandardMaterial({
      color: 0x22d3ee,
      emissive: 0x06b6d4,
      emissiveIntensity: 0.75,
      roughness: 0.3,
      metalness: 0.25,
    }),
  );
  chevron.rotation.x = Math.PI;
  chevron.position.y = 2.38;
  chevron.visible = false;
  root.add(chevron);

  // Broadcast overhead player name tag sprite
  const nameTagTex = createNameTagTexture(player.shirtName, kit.accent || '#38bdf8');
  const nameTag = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: nameTagTex,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    }),
  );
  nameTag.scale.set(2.25, 0.46, 1);
  nameTag.position.set(0, 2.72, 0);
  nameTag.visible = false;
  root.add(nameTag);

  // Power Bar Sprite mounted over player head when charging
  const pb = createPowerBarTexture();
  const powerSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: pb.texture, transparent: true, depthTest: false }),
  );
  powerSprite.scale.set(1.42, 0.27, 1);
  powerSprite.position.set(0, 3.04, 0);
  powerSprite.visible = false;
  root.add(powerSprite);

  // Shared materials calibrated for PBR realism
  const skinMat = new THREE.MeshStandardMaterial({
    color: player.skinTone,
    roughness: 0.68,
    metalness: 0.0,
  });
  const faceMat = new THREE.MeshStandardMaterial({
    map: createFaceTexture(player.skinTone),
    roughness: 0.64,
    metalness: 0.0,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: player.hairColor,
    roughness: 0.85,
    metalness: 0.05,
  });
  const jerseyTex = createJerseyTexture(kit, player, isGK, maxAnisotropy);
  const jerseyMat = new THREE.MeshStandardMaterial({
    map: jerseyTex,
    roughness: 0.78,
    metalness: 0.02,
  });
  const sleeveMat = new THREE.MeshStandardMaterial({
    color: isGK ? kit.gkPrimary : kit.primary,
    roughness: 0.78,
    metalness: 0.02,
  });
  const shortsMat = new THREE.MeshStandardMaterial({
    color: isGK ? '#111827' : kit.shorts,
    roughness: 0.80,
    metalness: 0.02,
  });
  const sockMat = new THREE.MeshStandardMaterial({
    color: isGK ? kit.gkPrimary : kit.socks,
    roughness: 0.82,
    metalness: 0.0,
  });
  const bootMat = new THREE.MeshStandardMaterial({
    color: player.bootColor,
    roughness: 0.34,
    metalness: 0.12,
  });
  const soleMat = new THREE.MeshStandardMaterial({
    color: '#18181b',
    roughness: 0.62,
    metalness: 0.2,
  });
  const gloveMat = new THREE.MeshStandardMaterial({
    color: '#f8fafc',
    roughness: 0.75,
    metalness: 0.0,
  });

  const body = new THREE.Group();
  root.add(body);

  // Pelvis / Shorts hip block at y=0.94
  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.19, 0.20, 14), shortsMat);
  pelvis.position.y = 0.94;
  pelvis.scale.set(1.12, 1, 0.78);
  pelvis.castShadow = true;
  pelvis.receiveShadow = true;
  body.add(pelvis);

  // Torso group pivoted at waist (y=1.02)
  const torso = new THREE.Group();
  torso.position.y = 1.02;
  body.add(torso);

  // Sculpted athletic V-taper torso (defined waist -> wide chest & powerful deltoid line)
  const torsoProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.162, 0.02),
    new THREE.Vector2(0.178, 0.14),
    new THREE.Vector2(0.228, 0.29),
    new THREE.Vector2(0.278, 0.42),
    new THREE.Vector2(0.292, 0.48),
    new THREE.Vector2(0.185, 0.545),
    new THREE.Vector2(0.092, 0.568),
    new THREE.Vector2(0.0, 0.568),
  ];
  const torsoGeo = new THREE.LatheGeometry(torsoProfile, 24);
  const torsoMesh = new THREE.Mesh(torsoGeo, jerseyMat);
  torsoMesh.scale.set(isGK ? 1.20 : 1.16, 1.0, 0.78);
  // Rotate so front of jersey texture faces +Z (local forward)
  torsoMesh.rotation.y = Math.PI / 2;
  torsoMesh.castShadow = true;
  torsoMesh.receiveShadow = true;
  torso.add(torsoMesh);

  // Athletic collar rim
  const collar = new THREE.Mesh(
    new THREE.TorusGeometry(0.095, 0.018, 8, 16),
    new THREE.MeshStandardMaterial({ color: isGK ? kit.gkSecondary : kit.secondary, roughness: 0.7 }),
  );
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 0.545, 0.01);
  torso.add(collar);

  // Neck
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.076, 0.12, 12), skinMat);
  neck.position.set(0, 0.585, 0.01);
  neck.castShadow = true;
  torso.add(neck);

  // Head group pivoted at neck base
  const head = new THREE.Group();
  head.position.set(0, 0.65, 0.01);
  torso.add(head);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.122, 18, 16), faceMat);
  cranium.scale.set(0.88, 1.08, 0.96);
  cranium.position.y = 0.11;
  // Face UV centers at u=0.5 (+Z direction = rotate -PI/2)
  cranium.rotation.y = -Math.PI / 2;
  cranium.castShadow = true;
  head.add(cranium);

  // Ears
  const earGeo = new THREE.SphereGeometry(0.025, 8, 8);
  const leftEar = new THREE.Mesh(earGeo, skinMat);
  leftEar.position.set(0.105, 0.10, -0.01);
  leftEar.scale.set(0.55, 1.0, 0.8);
  head.add(leftEar);
  const rightEar = leftEar.clone();
  rightEar.position.x = -0.105;
  head.add(rightEar);

  // Subtle jaw / chin contour for realistic head silhouette
  const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.075, 0.11), skinMat);
  jaw.position.set(0, 0.032, 0.028);
  jaw.scale.set(0.95, 0.9, 1.0);
  head.add(jaw);

  // Subtle nose bridge
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.048, 6), skinMat);
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, 0.095, 0.118);
  head.add(nose);

  // Varied realistic hair styles
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.126, 16, 12, 0, Math.PI * 2, 0, player.hairStyle === 'buzz' ? Math.PI * 0.44 : Math.PI * 0.56),
    hairMat,
  );
  hairCap.scale.set(0.90, 1.05, 0.99);
  hairCap.position.set(0, 0.125, -0.012);
  hairCap.castShadow = true;
  head.add(hairCap);

  if (player.hairStyle === 'curly') {
    for (let i = 0; i < 6; i++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), hairMat);
      const a = (i / 6) * Math.PI * 2;
      puff.position.set(Math.cos(a) * 0.06, 0.21, Math.sin(a) * 0.06 - 0.015);
      head.add(puff);
    }
  } else if (player.hairStyle === 'swept') {
    const quiff = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.045, 0.15), hairMat);
    quiff.position.set(0, 0.225, 0.025);
    quiff.rotation.x = -0.22;
    head.add(quiff);
  } else if (player.hairStyle === 'fade') {
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.10, 0.045, 14), hairMat);
    top.position.set(0, 0.22, -0.005);
    head.add(top);
  }

  // Arms Builder (Left = +X, Right = -X)
  const buildArm = (side: 1 | -1) => {
    const arm = new THREE.Group();
    arm.position.set(side * (isGK ? 0.312 : 0.302), 0.47, 0);

    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.092, 14, 12), sleeveMat);
    shoulder.scale.set(1.08, 0.96, 1.0);
    shoulder.castShadow = true;
    arm.add(shoulder);

    const sleeve = new THREE.Mesh(
      new THREE.CylinderGeometry(0.068, 0.060, isGK ? 0.26 : 0.19, 12),
      sleeveMat,
    );
    sleeve.position.y = isGK ? -0.13 : -0.095;
    sleeve.castShadow = true;
    arm.add(sleeve);

    if (!isGK) {
      const upperArmSkin = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.048, 0.13, 12), skinMat);
      upperArmSkin.position.y = -0.22;
      upperArmSkin.castShadow = true;
      arm.add(upperArmSkin);
    }

    if (isCaptain && side === 1) {
      const band = new THREE.Mesh(
        new THREE.CylinderGeometry(0.064, 0.062, 0.045, 12),
        new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.45 }),
      );
      band.position.y = -0.15;
      arm.add(band);
    }

    const forearm = new THREE.Group();
    forearm.position.y = -0.285;
    arm.add(forearm);

    const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.046, 8, 8), isGK ? sleeveMat : skinMat);
    forearm.add(elbow);

    const lower = new THREE.Mesh(
      new THREE.CylinderGeometry(0.044, 0.036, 0.26, 10),
      isGK ? sleeveMat : skinMat,
    );
    lower.position.y = -0.13;
    lower.castShadow = true;
    forearm.add(lower);

    const hand = new THREE.Mesh(
      isGK ? new THREE.BoxGeometry(0.105, 0.145, 0.068) : new THREE.SphereGeometry(0.042, 8, 8),
      isGK ? gloveMat : skinMat,
    );
    hand.position.y = -0.275;
    if (!isGK) hand.scale.set(0.85, 1.2, 0.65);
    forearm.add(hand);

    return { arm, forearm };
  };

  const leftA = buildArm(1);
  const rightA = buildArm(-1);
  torso.add(leftA.arm);
  torso.add(rightA.arm);

  // Legs Builder (grounded exact foot contact at y = 0)
  const buildLeg = (side: 1 | -1) => {
    const leg = new THREE.Group();
    leg.position.set(side * 0.11, 0.89, 0);

    // Short leg cuff
    const shortLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.104, 0.096, 0.22, 14), shortsMat);
    shortLeg.position.y = -0.10;
    shortLeg.castShadow = true;
    leg.add(shortLeg);

    // Sculpted powerful athletic quadriceps
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.098, 0.076, 0.26, 14), skinMat);
    thigh.scale.set(1.02, 1.0, 1.14);
    thigh.position.set(0, -0.30, 0.008);
    thigh.castShadow = true;
    leg.add(thigh);

    // Lower leg / Shin pivoted at knee
    const shin = new THREE.Group();
    shin.position.y = -0.43;
    leg.add(shin);

    const knee = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), skinMat);
    shin.add(knee);

    // High football sock + sculpted calf curve + turnover band
    const sockGeo = new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.0, -0.38),
        new THREE.Vector2(0.046, -0.37),
        new THREE.Vector2(0.054, -0.27),
        new THREE.Vector2(0.072, -0.14),
        new THREE.Vector2(0.069, -0.05),
        new THREE.Vector2(0.064, -0.01),
        new THREE.Vector2(0.0, -0.01),
      ],
      14,
    );
    const sock = new THREE.Mesh(sockGeo, sockMat);
    sock.scale.set(0.95, 1.0, 1.08);
    sock.position.z = -0.006;
    sock.castShadow = true;
    shin.add(sock);

    const sockTrim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.071, 0.069, 0.045, 14),
      new THREE.MeshStandardMaterial({ color: isGK ? kit.gkSecondary : kit.secondary, roughness: 0.78 }),
    );
    sockTrim.position.y = -0.045;
    shin.add(sockTrim);

    // Sharp modern football boot (ankle collar + heel counter + sleek toe + studded soleplate)
    const bootUpper = new THREE.Mesh(new THREE.BoxGeometry(0.106, 0.082, 0.255), bootMat);
    bootUpper.position.set(0, -0.41, 0.062);
    bootUpper.castShadow = true;
    shin.add(bootUpper);

    const heel = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), soleMat);
    heel.scale.set(0.95, 0.92, 0.95);
    heel.position.set(0, -0.405, -0.055);
    shin.add(heel);

    const toeCap = new THREE.Mesh(new THREE.SphereGeometry(0.052, 12, 10), bootMat);
    toeCap.scale.set(0.96, 0.64, 1.28);
    toeCap.position.set(0, -0.418, 0.195);
    shin.add(toeCap);

    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.112, 0.022, 0.29), soleMat);
    sole.position.set(0, -0.45, 0.068);
    shin.add(sole);

    return { leg, shin };
  };

  const leftL = buildLeg(1);
  const rightL = buildLeg(-1);
  body.add(leftL.leg);
  body.add(rightL.leg);

  return {
    root,
    body,
    torso,
    head,
    leftArm: leftA.arm,
    rightArm: rightA.arm,
    leftForearm: leftA.forearm,
    rightForearm: rightA.forearm,
    leftLeg: leftL.leg,
    rightLeg: rightL.leg,
    leftShin: leftL.shin,
    rightShin: rightL.shin,
    activeRing,
    chevron,
    shadow,
    powerSprite,
    powerCanvasCtx: pb.ctx,
    powerTexture: pb.texture,
    nameTag,
  };
}

export interface GoalAssembly {
  group: THREE.Group;
  netBack: THREE.Mesh;
  netBackBasePos: Float32Array;
  rippleTimer: number;
  rippleLocalX: number;
  rippleLocalY: number;
  rippleStrength: number;
}

/** Realistic stadium goal frame with brushed aluminum posts & deformable woven net */
export function buildGoal(spec: PitchSpec, side: -1 | 1): GoalAssembly {
  const group = new THREE.Group();
  const postMat = new THREE.MeshStandardMaterial({
    color: 0xf4f6f8,
    roughness: 0.28,
    metalness: 0.55,
  });
  const backSupportMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.45,
    metalness: 0.72,
  });

  const postR = 0.075;
  const hw = spec.goalWidth / 2;
  const h = spec.goalHeight;
  const d = spec.goalDepth;
  const out = side; // points outward away from pitch

  // Left & Right front posts
  const postGeo = new THREE.CylinderGeometry(postR, postR, h, 14);
  const postL = new THREE.Mesh(postGeo, postMat);
  postL.position.set(0, h / 2, -hw);
  postL.castShadow = true;
  group.add(postL);

  const postRMesh = new THREE.Mesh(postGeo, postMat);
  postRMesh.position.set(0, h / 2, hw);
  postRMesh.castShadow = true;
  group.add(postRMesh);

  // Crossbar
  const barGeo = new THREE.CylinderGeometry(postR, postR, spec.goalWidth + postR * 2, 14);
  const crossbar = new THREE.Mesh(barGeo, postMat);
  crossbar.rotation.x = Math.PI / 2;
  crossbar.position.set(0, h, 0);
  crossbar.castShadow = true;
  group.add(crossbar);

  // Rear frame stanchions & base bar
  const rearPostGeo = new THREE.CylinderGeometry(0.04, 0.04, h, 8);
  const rPostL = new THREE.Mesh(rearPostGeo, backSupportMat);
  rPostL.position.set(out * d, h / 2, -hw);
  group.add(rPostL);
  const rPostR = rPostL.clone();
  rPostR.position.z = hw;
  group.add(rPostR);

  const topDepthGeo = new THREE.CylinderGeometry(0.036, 0.036, d, 8);
  for (const z of [-hw, hw]) {
    const topStrut = new THREE.Mesh(topDepthGeo, backSupportMat);
    topStrut.rotation.z = Math.PI / 2;
    topStrut.position.set(out * (d / 2), h, z);
    group.add(topStrut);

    const botStrut = new THREE.Mesh(topDepthGeo, backSupportMat);
    botStrut.rotation.z = Math.PI / 2;
    botStrut.position.set(out * (d / 2), 0.04, z);
    group.add(botStrut);
  }

  const rearBar = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, spec.goalWidth, 8), backSupportMat);
  rearBar.rotation.x = Math.PI / 2;
  rearBar.position.set(out * d, 0.04, 0);
  group.add(rearBar);

  // Woven net material
  const netTex = createNetTexture();
  const netMat = new THREE.MeshStandardMaterial({
    map: netTex,
    transparent: true,
    opacity: 0.72,
    alphaTest: 0.08,
    side: THREE.DoubleSide,
    roughness: 0.9,
    metalness: 0.0,
  });

  // Subdivided back net so ball impacts ripple it physically
  const backGeo = new THREE.PlaneGeometry(spec.goalWidth, h, 18, 10);
  const netBack = new THREE.Mesh(backGeo, netMat);
  netBack.rotation.y = side === 1 ? -Math.PI / 2 : Math.PI / 2;
  netBack.position.set(out * d, h / 2, 0);
  group.add(netBack);

  const posAttr = backGeo.attributes.position as THREE.BufferAttribute;
  const netBackBasePos = new Float32Array(posAttr.array.length);
  netBackBasePos.set(posAttr.array);

  // Top & Side nets
  const topNet = new THREE.Mesh(new THREE.PlaneGeometry(d, spec.goalWidth), netMat);
  topNet.rotation.x = Math.PI / 2;
  topNet.position.set(out * (d / 2), h, 0);
  group.add(topNet);

  const sideGeo = new THREE.PlaneGeometry(d, h);
  for (const z of [-hw, hw]) {
    const sNet = new THREE.Mesh(sideGeo, netMat);
    sNet.position.set(out * (d / 2), h / 2, z);
    group.add(sNet);
  }

  group.position.set(side * spec.halfL, 0, 0);
  return {
    group,
    netBack,
    netBackBasePos,
    rippleTimer: 0,
    rippleLocalX: 0,
    rippleLocalY: 0,
    rippleStrength: 0,
  };
}

export interface StadiumBuildResult {
  group: THREE.Group;
  goalHome: GoalAssembly;
  goalAway: GoalAssembly;
  crowdMesh: THREE.InstancedMesh;
  crowdBaseMatrices: THREE.Matrix4[];
  adBoardTex: THREE.CanvasTexture;
  cornerFlags: THREE.Mesh[];
}

/** Realistic multi-tier football stadium with enlarged pitch, LED boards, roof trusses, floodlights, dugouts & instanced crowd */
export function buildStadium(
  spec: PitchSpec,
  weather: WeatherMode,
  maxAnisotropy: number,
  homeColor = '#1e3a8a',
  awayColor = '#b91c1c',
): StadiumBuildResult {
  const group = new THREE.Group();

  // Sky Dome
  const skyTex = createSkyTexture(weather);
  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(280, 32, 20),
    new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false }),
  );
  group.add(skyDome);

  // Extended surrounding stadium earth apron so nothing floats in void
  const outerGround = new THREE.Mesh(
    new THREE.PlaneGeometry(420, 420),
    new THREE.MeshStandardMaterial({
      color: weather === 'NIGHT' ? '#0d1518' : weather === 'SUNSET' ? '#1f2620' : '#243528',
      roughness: 0.96,
      metalness: 0.0,
    }),
  );
  outerGround.rotation.x = -Math.PI / 2;
  outerGround.position.y = -0.06;
  outerGround.receiveShadow = true;
  group.add(outerGround);

  // Main enlarged mowed pitch surface with PBR maps
  const pitchTex = createPitchTextures(spec, maxAnisotropy, weather);
  const pitchW = spec.length + spec.runoffX * 2;
  const pitchD = spec.width + spec.runoffZ * 2;
  const pitchMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(pitchW, pitchD),
    new THREE.MeshStandardMaterial({
      map: pitchTex.map,
      roughnessMap: pitchTex.roughnessMap,
      bumpMap: pitchTex.bumpMap,
      bumpScale: 0.04,
      roughness: weather === 'NIGHT' ? 0.72 : 0.85,
      metalness: 0.02,
    }),
  );
  pitchMesh.rotation.x = -Math.PI / 2;
  pitchMesh.receiveShadow = true;
  group.add(pitchMesh);

  // Realistic goals on left (-X) and right (+X)
  const goalHome = buildGoal(spec, -1);
  const goalAway = buildGoal(spec, 1);
  group.add(goalHome.group, goalAway.group);

  // Corner flags
  const cornerFlags: THREE.Mesh[] = [];
  const flagPoleMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.4 });
  const flagClothMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.8, side: THREE.DoubleSide });
  for (const [cx, cz] of [
    [-spec.halfL, -spec.halfW],
    [spec.halfL, -spec.halfW],
    [-spec.halfL, spec.halfW],
    [spec.halfL, spec.halfW],
  ]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 1.55, 8), flagPoleMat);
    pole.position.set(cx, 0.775, cz);
    group.add(pole);
    const cloth = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 0.30), flagClothMat);
    cloth.position.set(cx + 0.22, 1.38, cz);
    group.add(cloth);
    cornerFlags.push(cloth);
  }

  // LED Perimeter advertising boards around the pitch runoff
  const adBoardTex = createAdBoardTexture();
  const adMat = new THREE.MeshStandardMaterial({
    map: adBoardTex,
    emissive: new THREE.Color('#223344'),
    emissiveMap: adBoardTex,
    emissiveIntensity: weather === 'NIGHT' ? 0.65 : 0.22,
    roughness: 0.35,
    metalness: 0.2,
  });
  const adDistX = spec.halfL + spec.runoffX - 0.5;
  const adDistZ = spec.halfW + spec.runoffZ - 0.5;
  const adH = 1.08;

  const sideAdGeo = new THREE.BoxGeometry(adDistX * 2, adH, 0.25);
  const northAd = new THREE.Mesh(sideAdGeo, adMat);
  northAd.position.set(0, adH / 2, -adDistZ);
  group.add(northAd);

  const southAd = new THREE.Mesh(sideAdGeo, adMat);
  southAd.position.set(0, adH / 2, adDistZ);
  group.add(southAd);

  const endAdGeo = new THREE.BoxGeometry(0.25, adH, adDistZ * 2);
  const westAd = new THREE.Mesh(endAdGeo, adMat);
  westAd.position.set(-adDistX, adH / 2, 0);
  group.add(westAd);

  const eastAd = new THREE.Mesh(endAdGeo, adMat);
  eastAd.position.set(adDistX, adH / 2, 0);
  group.add(eastAd);

  // Rich Team Technical Dugouts (دكة البدلاء) on far touchline (-Z) with seated subs & standing coach!
  const dugoutGlass = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.12,
    metalness: 0.25,
    transparent: true,
    opacity: 0.36,
  });
  const dugoutFrame = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.38, metalness: 0.72 });
  const coachSuitMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.65 });
  const skinBenchMat = new THREE.MeshStandardMaterial({ color: 0xd4a373, roughness: 0.7 });
  const benchConfigs = [
    { x: -10.5, color: homeColor, coachX: 4.5 },
    { x: 10.5, color: awayColor, coachX: -4.5 },
  ];

  for (const cfg of benchConfigs) {
    const dugout = new THREE.Group();
    const teamMat = new THREE.MeshStandardMaterial({ color: cfg.color, roughness: 0.55 });
    const trimMat = new THREE.MeshStandardMaterial({
      color: cfg.color,
      emissive: new THREE.Color(cfg.color),
      emissiveIntensity: weather === 'NIGHT' ? 0.55 : 0.18,
      roughness: 0.35,
    });

    // Concrete platform apron
    const pad = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.12, 2.8), dugoutFrame);
    pad.position.set(0, 0.06, -0.1);
    dugout.add(pad);

    // Back & side acrylic glass shelter panels
    const back = new THREE.Mesh(new THREE.BoxGeometry(8.2, 2.15, 0.14), dugoutGlass);
    back.position.set(0, 1.15, -1.05);
    dugout.add(back);
    for (const sx of [-4.05, 4.05]) {
      const side = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.15, 1.9), dugoutGlass);
      side.position.set(sx, 1.15, -0.12);
      dugout.add(side);
    }

    // Curved canopy roof with glowing team-color LED fascia strip
    const roof = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.14, 2.25), dugoutFrame);
    roof.position.set(0, 2.24, -0.05);
    roof.rotation.x = 0.08;
    dugout.add(roof);

    const fascia = new THREE.Mesh(new THREE.BoxGeometry(8.42, 0.22, 0.12), trimMat);
    fascia.position.set(0, 2.16, 1.05);
    dugout.add(fascia);

    // Cushioned stadium bucket seats & 4 seated substitute players wearing team kit!
    for (let s = 0; s < 5; s++) {
      const sx = -3.0 + s * 1.5;
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.16, 0.62), teamMat);
      seat.position.set(sx, 0.48, -0.45);
      dugout.add(seat);
      const seatBack = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.68, 0.14), teamMat);
      seatBack.position.set(sx, 0.84, -0.78);
      dugout.add(seatBack);

      if (s < 4) {
        const subTorso = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.16, 0.56, 10), teamMat);
        subTorso.position.set(sx, 0.82, -0.46);
        dugout.add(subTorso);
        const subHead = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), skinBenchMat);
        subHead.position.set(sx, 1.24, -0.46);
        dugout.add(subHead);
        const subLegs = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.42, 0.36), dugoutFrame);
        subLegs.position.set(sx, 0.34, -0.2);
        dugout.add(subLegs);
      }
    }

    // Standing Coach beside technical area in dark suit!
    const coach = new THREE.Group();
    const cLegs = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.84, 10), coachSuitMat);
    cLegs.position.y = 0.42;
    coach.add(cLegs);
    const cTorso = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.17, 0.62, 10), coachSuitMat);
    cTorso.position.y = 1.12;
    coach.add(cTorso);
    const cHead = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 10), skinBenchMat);
    cHead.position.y = 1.58;
    coach.add(cHead);
    coach.position.set(cfg.coachX, 0, 1.15);
    dugout.add(coach);

    // Subtle white technical area box outline in front of dugout
    const techMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7 });
    const techLine = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 0.08), techMat);
    techLine.rotation.x = -Math.PI / 2;
    techLine.position.set(0, 0.025, 1.55);
    dugout.add(techLine);

    dugout.position.set(cfg.x, 0, -(spec.halfW + 3.2));
    group.add(dugout);
  }

  // Fourth Official desk right between the two team dugouts
  const fourthDesk = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.9, 0.65), dugoutFrame);
  fourthDesk.position.set(0, 0.45, -(spec.halfW + 2.8));
  group.add(fourthDesk);

  // Stadium Multi-Tier Stands (4 sides with stepped concrete bowls, seat colors, skyboxes & cantilever roof)
  const concreteMat = new THREE.MeshStandardMaterial({
    color: weather === 'NIGHT' ? '#2c3540' : '#4b5563',
    roughness: 0.9,
    metalness: 0.05,
  });
  const seatTierMat = new THREE.MeshStandardMaterial({
    color: weather === 'NIGHT' ? '#1e334a' : '#244568',
    roughness: 0.78,
    metalness: 0.08,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: weather === 'NIGHT' ? '#1f2937' : '#d1d5db',
    roughness: 0.45,
    metalness: 0.55,
  });
  const skyboxGlow = new THREE.MeshStandardMaterial({
    color: 0xfde68a,
    emissive: 0xf59e0b,
    emissiveIntensity: weather === 'NIGHT' ? 0.55 : 0.15,
    roughness: 0.25,
  });

  const standOffsetX = adDistX + 2.4;
  const standOffsetZ = adDistZ + 2.4;
  const tiers = 8;
  const stepH = 1.48;
  const stepD = 2.05;

  const crowdTransforms: THREE.Matrix4[] = [];
  const crowdColors: THREE.Color[] = [];
  const crowdPalette = [
    '#0f2d5e',
    '#e8c56b',
    '#a81c2b',
    '#f8fafc',
    '#334155',
    '#0ea5e9',
    '#10b981',
    '#94a3b8',
  ];

  const _dummy = new THREE.Object3D();

  const buildStandSide = (
    length: number,
    posX: number,
    posZ: number,
    rotY: number,
    includeRoofAndBoxes: boolean,
  ) => {
    const stand = new THREE.Group();
    stand.position.set(posX, 0, posZ);
    stand.rotation.y = rotY;

    // Lower retaining wall
    const frontWall = new THREE.Mesh(new THREE.BoxGeometry(length, 1.4, 0.7), concreteMat);
    frontWall.position.set(0, 0.7, 0);
    stand.add(frontWall);

    // Stepped seating tiers
    for (let t = 0; t < tiers; t++) {
      const y = 1.5 + t * stepH;
      const z = -1.2 - t * stepD;
      const riser = new THREE.Mesh(new THREE.BoxGeometry(length, stepH, stepD), t % 2 === 0 ? seatTierMat : concreteMat);
      riser.position.set(0, y, z);
      riser.receiveShadow = true;
      stand.add(riser);

      // Populate instanced crowd across seats (dense vibrant atmosphere!)
      const seatsPerRow = Math.floor(length / 2.0);
      for (let s = 0; s < seatsPerRow; s++) {
        if (Math.random() > 0.84) continue;
        const sx = -length / 2 + 1.4 + s * 2.0 + (Math.random() - 0.5) * 0.55;
        const sy = y + stepH / 2 + 0.55;
        const sz = z + (Math.random() - 0.5) * 0.4;
        _dummy.position.set(sx, sy, sz);
        _dummy.rotation.set(0, rotY + (Math.random() - 0.5) * 0.2, 0);
        // transform from stand-local into world space
        _dummy.updateMatrix();
        const worldMat = new THREE.Matrix4().makeRotationY(rotY);
        worldMat.setPosition(posX, 0, posZ);
        const localMat = new THREE.Matrix4().compose(
          new THREE.Vector3(sx, sy, sz),
          new THREE.Quaternion().setFromEuler(new THREE.Euler(0, (Math.random() - 0.5) * 0.25, 0)),
          new THREE.Vector3(0.88 + Math.random() * 0.24, 0.88 + Math.random() * 0.30, 0.88 + Math.random() * 0.24),
        );
        crowdTransforms.push(worldMat.multiply(localMat));
        crowdColors.push(new THREE.Color(crowdPalette[Math.floor(Math.random() * crowdPalette.length)]));
      }
    }

    if (includeRoofAndBoxes) {
      const topY = 1.5 + tiers * stepH;
      const topZ = -1.2 - tiers * stepD;

      // Glowing mid-tier LED sponsor ribbon fascia across stands
      const ledRibbon = new THREE.Mesh(
        new THREE.BoxGeometry(length, 0.72, 0.24),
        new THREE.MeshStandardMaterial({
          map: adBoardTex,
          emissive: new THREE.Color('#224466'),
          emissiveMap: adBoardTex,
          emissiveIntensity: weather === 'NIGHT' ? 0.72 : 0.28,
          roughness: 0.35,
        }),
      );
      ledRibbon.position.set(0, 1.5 + 3.5 * stepH, -1.2 - 3.0 * stepD + 0.8);
      stand.add(ledRibbon);

      // VIP Skybox fascia ribbon
      const fascia = new THREE.Mesh(new THREE.BoxGeometry(length, 2.2, 2.2), concreteMat);
      fascia.position.set(0, topY + 1.3, topZ - 1.1);
      stand.add(fascia);

      const glassStrip = new THREE.Mesh(new THREE.BoxGeometry(length - 2, 1.35, 0.2), skyboxGlow);
      glassStrip.position.set(0, topY + 1.3, topZ + 0.05);
      stand.add(glassStrip);

      // Cantilever roof overhang
      const roof = new THREE.Mesh(new THREE.BoxGeometry(length + 4, 0.75, stepD * tiers + 6), roofMat);
      roof.position.set(0, topY + 5.8, topZ + (stepD * tiers) * 0.34);
      roof.rotation.x = 0.08;
      stand.add(roof);

      // Roof support ribs
      const ribCount = Math.max(4, Math.floor(length / 18));
      for (let i = 0; i <= ribCount; i++) {
        const rx = -length / 2 + (i / ribCount) * length;
        const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, topY + 6.2, 8), concreteMat);
        pillar.position.set(rx, (topY + 6.2) / 2, topZ - 1.5);
        stand.add(pillar);
      }
    }

    group.add(stand);
  };

  // Far main stand (north, -Z) — full roof & skyboxes visible in broadcast camera!
  buildStandSide(standOffsetX * 2 + 12, 0, -standOffsetZ, 0, true);
  // Goal-end stands (west -X, east +X)
  buildStandSide(standOffsetZ * 2 + 4, -standOffsetX, 0, Math.PI / 2, true);
  buildStandSide(standOffsetZ * 2 + 4, standOffsetX, 0, -Math.PI / 2, true);
  // Low south apron (keeps elevated broadcast camera completely unobstructed!)
  const southWall = new THREE.Mesh(new THREE.BoxGeometry(standOffsetX * 2 + 10, 1.6, 1.2), concreteMat);
  southWall.position.set(0, 0.8, standOffsetZ + 0.6);
  group.add(southWall);

  // Instanced crowd mesh (clean rounded shoulder-head silhouettes)
  const crowdGeo = new THREE.CapsuleGeometry(0.32, 0.62, 4, 8);
  const crowdMat = new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0.0 });
  const crowdMesh = new THREE.InstancedMesh(crowdGeo, crowdMat, Math.max(1, crowdTransforms.length));
  crowdTransforms.forEach((mat, i) => {
    crowdMesh.setMatrixAt(i, mat);
    crowdMesh.setColorAt(i, crowdColors[i]);
  });
  crowdMesh.instanceMatrix.needsUpdate = true;
  if (crowdMesh.instanceColor) crowdMesh.instanceColor.needsUpdate = true;
  crowdMesh.computeBoundingSphere();
  group.add(crowdMesh);

  // Four stadium floodlight masts
  const mastMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.45, metalness: 0.78 });
  const lampColor = weather === 'NIGHT' ? 0xfff8e7 : 0xdce7f5;
  const lampMat = new THREE.MeshStandardMaterial({
    color: lampColor,
    emissive: weather === 'NIGHT' ? 0xfff2d6 : 0x000000,
    emissiveIntensity: weather === 'NIGHT' ? 2.6 : 0,
    roughness: 0.2,
  });

  const towerPositions: Array<[number, number]> = [
    [-standOffsetX - 10, -standOffsetZ - 10],
    [standOffsetX + 10, -standOffsetZ - 10],
    [-standOffsetX - 10, standOffsetZ + 4],
    [standOffsetX + 10, standOffsetZ + 4],
  ];
  for (const [tx, tz] of towerPositions) {
    const tower = new THREE.Group();
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.85, 36, 10), mastMat);
    pole.position.y = 18;
    tower.add(pole);

    const head = new THREE.Mesh(new THREE.BoxGeometry(7.2, 3.6, 1.1), mastMat);
    head.position.set(0, 36, 0);
    head.lookAt(-tx, 10, -tz);
    tower.add(head);

    const bulbs = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 3.0), lampMat);
    bulbs.position.z = 0.6;
    head.add(bulbs);

    tower.position.set(tx, 0, tz);
    group.add(tower);
  }

  return {
    group,
    goalHome,
    goalAway,
    crowdMesh,
    crowdBaseMatrices: crowdTransforms,
    adBoardTex,
    cornerFlags,
  };
}

export interface LinesmanRig {
  root: THREE.Group;
  rightArm: THREE.Group;
  leftArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  flagMesh: THREE.Mesh;
}

/** Articulated Assistant Referee (Linesman / حكم الراية) patrolling touchlines with checkered flag */
export function buildLinesmanRig(shadowTex: THREE.CanvasTexture): LinesmanRig {
  const root = new THREE.Group();

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.15, 1.15),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity: 0.45, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.025;
  root.add(shadow);

  const shirtMat = new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.72 });
  const shortsMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.78 });
  const skinMat = new THREE.MeshStandardMaterial({ color: '#d4a373', roughness: 0.68 });
  const hairMat = new THREE.MeshStandardMaterial({ color: '#181412', roughness: 0.85 });

  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.17, 0.18, 12), shortsMat);
  pelvis.position.y = 0.90;
  root.add(pelvis);

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.17, 0.54, 14), shirtMat);
  torso.position.y = 1.26;
  torso.scale.set(1.08, 1, 0.74);
  torso.castShadow = true;
  root.add(torso);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 12), skinMat);
  head.position.y = 1.66;
  head.castShadow = true;
  root.add(head);

  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.118, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
    hairMat,
  );
  hair.position.set(0, 1.675, -0.01);
  root.add(hair);

  // Arms
  const leftArm = new THREE.Group();
  leftArm.position.set(0.25, 1.48, 0);
  const lSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.048, 0.44, 8), shirtMat);
  lSleeve.position.y = -0.22;
  leftArm.add(lSleeve);
  root.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(-0.25, 1.48, 0);
  const rSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.048, 0.44, 8), shirtMat);
  rSleeve.position.y = -0.22;
  rightArm.add(rSleeve);

  // Linesman flag pole + bright yellow/orange flag cloth
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.015, 0.015, 0.62, 6),
    new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.4 }),
  );
  pole.position.set(0, -0.58, 0.16);
  pole.rotation.x = Math.PI / 2;
  rightArm.add(pole);

  const flagCanvas = document.createElement('canvas');
  flagCanvas.width = 64;
  flagCanvas.height = 64;
  const fctx = flagCanvas.getContext('2d')!;
  fctx.fillStyle = '#facc15';
  fctx.fillRect(0, 0, 64, 64);
  fctx.fillStyle = '#ef4444';
  fctx.fillRect(0, 0, 32, 32);
  fctx.fillRect(32, 32, 32, 32);
  const flagTex = new THREE.CanvasTexture(flagCanvas);
  flagTex.colorSpace = THREE.SRGBColorSpace;

  const flagMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.36, 0.30),
    new THREE.MeshStandardMaterial({ map: flagTex, side: THREE.DoubleSide, roughness: 0.7 }),
  );
  flagMesh.position.set(0, -0.60, 0.46);
  rightArm.add(flagMesh);
  root.add(rightArm);

  // Legs
  const makeLeg = (sx: number) => {
    const leg = new THREE.Group();
    leg.position.set(sx * 0.1, 0.85, 0);
    const lMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.055, 0.82, 10), shortsMat);
    lMesh.position.y = -0.41;
    lMesh.castShadow = true;
    leg.add(lMesh);
    root.add(leg);
    return leg;
  };
  const leftLeg = makeLeg(1);
  const rightLeg = makeLeg(-1);

  return { root, rightArm, leftArm, leftLeg, rightLeg, flagMesh };
}
