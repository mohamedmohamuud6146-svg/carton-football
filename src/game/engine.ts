import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { getCoachById } from '../data/coaches';
import {
  AWAY_KIT,
  AWAY_SQUAD_11,
  HOME_KIT,
  getEffectivePlayer,
  getPlayerById,
} from '../data/players';
import { buildClubRoster, getTeamById, teamToKit } from '../data/teams';
import { getActivePatchTuning } from '../services/patchLoader';
import {
  BALL_RADIUS,
  FORMATIONS_11,
  FORMATIONS_5,
  PITCH_PRESETS,
  TEMPO_MULTIPLIERS,
  type DifficultyLevel,
  type GameSettings,
  type HighlightType,
  type MatchContextType,
  type MatchHighlight,
  type MatchPhase,
  type MatchSnapshot,
  type MatchStats,
  type PitchSpec,
  type PlayerAIPersonality,
  type PlayerProfile,
  type SaveData,
  type TeamKit,
  type TeamSide,
  type VirtualInputState,
} from '../types/game';
import { computeTeamChemistry } from '../utils/chemistry';
import { ArabicCommentator } from './commentary';
import {
  buildLinesmanRig,
  buildPlayerRig,
  buildStadium,
  type GoalAssembly,
  type LinesmanRig,
  type PlayerRig,
  type StadiumBuildResult,
} from './models';
import { buildPlayerPersonality, captureOffsideSnapshot, type OffsideSnapshot } from './rules';
import { FootballAudio } from './sound';
import { createBallTextures, createContactShadowTexture, drawPowerBar } from './textures';

interface SimPlayer {
  id: string;
  profile: PlayerProfile;
  personality: PlayerAIPersonality;
  team: TeamSide;
  slotIndex: number;
  isGK: boolean;
  homeNx: number;
  homeNz: number;
  x: number;
  z: number;
  vx: number;
  vz: number;
  yaw: number;
  targetYaw: number;
  stamina: number; // 0..100
  animPhase: number;
  kickAnimTimer: number;
  kickFoot: 1 | -1;
  slideTimer: number;
  skillTimer: number;
  skillType:
    | 'NONE'
    | 'STEP_OVER'
    | 'DOUBLE_TOUCH'
    | 'ROULETTE'
    | 'ELASTICO'
    | 'RAINBOW_FLICK'
    | 'NUTMEG'
    | 'SOMBRERO'
    | 'HEEL_CHOP';
  diveTimer: number;
  diveDir: number;
  stunTimer: number;
  staggerTimer: number;
  bicycleTimer: number;
  raiseHand: boolean;
  yellowCards: number;
  sentOff: boolean;
  touchCooldown: number;
  rig: PlayerRig;
}

interface BallState {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  spinY: number; // Magnus horizontal curve (rad/s scaled)
  spinX: number; // Visual roll angle X
  spinZ: number; // Visual roll angle Z
  topspin: number; // Physical topspin (+) / backspin (-) for dip & bounce grip
  owner: SimPlayer | null;
  lastTouchTeam: TeamSide;
  lastTouchPlayer: SimPlayer | null;
  inFlightPass: boolean;
  intendedReceiver: SimPlayer | null;
  passLockTimer: number;
  lastShotBy: SimPlayer | null;
}

interface DifficultyParams {
  reactionDelay: number;
  passAccuracy: number;
  shotAccuracy: number;
  pressAggression: number;
  gkReflex: number;
  decisionCadence: number;
}

const DIFFICULTY_MAP: Record<DifficultyLevel, DifficultyParams> = {
  BEGINNER: { reactionDelay: 0.72, passAccuracy: 0.62, shotAccuracy: 0.56, pressAggression: 0.36, gkReflex: 0.50, decisionCadence: 0.62 },
  EASY: { reactionDelay: 0.52, passAccuracy: 0.72, shotAccuracy: 0.66, pressAggression: 0.50, gkReflex: 0.62, decisionCadence: 0.48 },
  NORMAL: { reactionDelay: 0.36, passAccuracy: 0.81, shotAccuracy: 0.76, pressAggression: 0.64, gkReflex: 0.74, decisionCadence: 0.36 },
  HARD: { reactionDelay: 0.24, passAccuracy: 0.88, shotAccuracy: 0.84, pressAggression: 0.78, gkReflex: 0.84, decisionCadence: 0.26 },
  PRO: { reactionDelay: 0.14, passAccuracy: 0.94, shotAccuracy: 0.90, pressAggression: 0.90, gkReflex: 0.91, decisionCadence: 0.18 },
};

// Reusable module-scope math temporaries (zero GC in render loop)
const _vec3 = new THREE.Vector3();
const _targetVec = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _euler = new THREE.Euler();
const _camGoalPos = new THREE.Vector3();
const _camLookTarget = new THREE.Vector3();

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function lerpAngle(current: number, target: number, alpha: number): number {
  let diff = target - current;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * clamp(alpha, 0, 1);
}

export class FootballEngine {
  private container: HTMLElement;
  private onSnapshot: (snap: MatchSnapshot) => void;
  private onMatchFinish: (result: { homeScore: number; awayScore: number; coinsAwarded: number; stats: MatchStats }) => void;

  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private isSoftwareGl: boolean;
  private maxAnisotropy: number;
  private audio = new FootballAudio();
  private commentator = new ArabicCommentator();

  private stadiumGroup: THREE.Group | null = null;
  private stadium: StadiumBuildResult | null = null;
  private playersGroup = new THREE.Group();
  private lightingGroup = new THREE.Group();
  private guidesGroup = new THREE.Group();
  private ballMesh!: THREE.Mesh;
  private ballShadow!: THREE.Mesh;
  private shadowTex!: THREE.CanvasTexture;

  // On-pitch aim guide line, directional arrowhead, landing target marker & optional offside line
  private aimLine!: THREE.Line;
  private aimLineMat!: THREE.LineBasicMaterial;
  private aimArrowHead!: THREE.Mesh;
  private aimArrowHeadMat!: THREE.MeshBasicMaterial;
  private aimRing!: THREE.Mesh;
  private aimRingMat!: THREE.MeshBasicMaterial;
  private receiverRing!: THREE.Mesh;
  private offsideLineMesh!: THREE.Mesh;
  private crowdTmpMat = new THREE.Matrix4();
  private crowdLiftMat = new THREE.Matrix4();

  private settings: GameSettings;
  private saveSnapshot: SaveData;
  private spec: PitchSpec;

  private players: SimPlayer[] = [];
  private linesmen: Array<{ rig: LinesmanRig; zSide: 1 | -1; x: number; phase: number; flagUp: boolean }> = [];
  private homeKit: TeamKit = HOME_KIT;
  private awayKit: TeamKit = AWAY_KIT;
  private activeHumanPlayer: SimPlayer | null = null;
  private awayHumanPlayer: SimPlayer | null = null;
  private matchContext: MatchContextType = 'FRIENDLY';
  private lanChannel: BroadcastChannel | null = null;
  private lanRole: 'HOST' | 'GUEST' | null = null;
  private remoteGuestInput: { mx: number; mz: number; sprint: boolean; pass: boolean; shoot: boolean; through: boolean } | null = null;
  private lanSyncAccum = 0;
  private rainbowQueued = false;

  private ball: BallState;
  private lastOffsideSnapshot: OffsideSnapshot | null = null;
  private offsideLineTimer = 0;

  private phase: MatchPhase = 'MENU_SHOWCASE';
  private half: 1 | 2 = 1;
  private paused = false;
  private clockSeconds = 0; // simulated match seconds 0..5400
  private phaseTimer = 0;
  private introDuration = 2.6;
  private showcaseAngle = 0;
  private goalShake = 0;
  private lastEventText = '';
  private lastScorerName = '';
  private lastScorerTeam: TeamSide | null = null;
  private lastScorerPlayer: SimPlayer | null = null;
  private celebrationStyle:
    | 'KNEE_SLIDE'
    | 'ARMS_SPREAD'
    | 'FIST_PUMP'
    | 'SIUUU_JUMP'
    | 'SALUTE'
    | 'SHUSH_RUN'
    | 'SLIDE_BOW'
    | 'SPIN_PUMP'
    | 'HEART_HANDS'
    | 'BACKFLIP_HOP'
    | 'CALMA_DOWN'
    | 'POINT_SKY' = 'KNEE_SLIDE';
  private celebrationDuration = 2.65;
  private activeSkillLabel = '';
  private activeSkillTimer = 0;
  private skillCycleIndex = 0;
  private setPieceTeam: TeamSide | null = null;
  private setPieceSpot = { x: 0, z: 0 };
  private setPieceThrower: SimPlayer | null = null;
  private cornerAimX = 0;
  private cornerAimZ = 0;
  private aiSetPieceDelay = 0;
  private aiDecisionTimer = 0;
  private lastShotKmh = 0;
  private coinsAwarded = 0;
  private lastDangerCommentaryTime = 0;
  private teamChemistry = 80;
  private teamChemistryBonus = 0;
  private counterAttackTimer = 0;
  private counterAttackTeam: TeamSide | null = null;
  private subsRemaining = 5;
  private subbedOutIds = new Set<string>();
  private addedMinutes = 0;
  private stoppageAccumSec = 0;
  private highlights: MatchHighlight[] = [];
  private highlightSeq = 0;
  private stats: MatchStats = this.emptyStats();

  // Charge state for Shooting / Passing / Through / Cross / Throw-in
  private chargeType: 'NONE' | 'SHOT' | 'PASS' | 'THROUGH' | 'CROSS' | 'THROW' = 'NONE';
  private chargePower = 0;
  private prevPassHeld = false;
  private prevThroughHeld = false;
  private prevShootHeld = false;
  private prevCrossHeld = false;
  private p2PrevPass = false;
  private p2PrevShoot = false;
  private p2PrevThrough = false;

  // Input state
  private keys = new Set<string>();
  private virtualInput: VirtualInputState = {
    moveX: 0,
    moveZ: 0,
    sprint: false,
    passHeld: false,
    throughHeld: false,
    shootHeld: false,
    crossHeld: false,
    pressHeld: false,
    skillQueued: false,
    slideQueued: false,
    switchQueued: false,
  };

  // Loop & pacing
  private rafId = 0;
  private lastTime = 0;
  private physicsAccum = 0;
  private readonly fixedDt = 1 / 60;
  private snapshotAccum = 0;
  private disposed = false;
  private resizeObserver: ResizeObserver;
  private keyDownHandler: (e: KeyboardEvent) => void;
  private keyUpHandler: (e: KeyboardEvent) => void;
  private contextLostHandler: (e: Event) => void;

  constructor(
    container: HTMLElement,
    save: SaveData,
    onSnapshot: (snap: MatchSnapshot) => void,
    onMatchFinish: (result: { homeScore: number; awayScore: number; coinsAwarded: number; stats: MatchStats }) => void,
  ) {
    this.container = container;
    this.saveSnapshot = save;
    this.settings = { ...save.settings };
    this.spec = PITCH_PRESETS[this.settings.mode];
    this.onSnapshot = onSnapshot;
    this.onMatchFinish = onMatchFinish;

    this.isSoftwareGl = detectSoftwareGl();
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.18;
    // Clamp pixel ratio to 1.5 for rock-solid smooth 60 FPS across mobile & mid-range GPUs
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.5));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.maxAnisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());

    const rect = container.getBoundingClientRect();
    const w = Math.max(320, rect.width || window.innerWidth);
    const h = Math.max(200, rect.height || window.innerHeight);
    this.renderer.setSize(w, h);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(42, w / h, 0.5, 420);
    this.camera.position.set(0, 26, 46);
    this.camera.lookAt(0, 0, 0);

    this.shadowTex = createContactShadowTexture();
    this.scene.add(this.lightingGroup);
    this.scene.add(this.playersGroup);
    this.scene.add(this.guidesGroup);

    this.ball = {
      x: 0,
      y: BALL_RADIUS,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      spinY: 0,
      spinX: 0,
      spinZ: 0,
      topspin: 0,
      owner: null,
      lastTouchTeam: 'home',
      lastTouchPlayer: null,
      inFlightPass: false,
      intendedReceiver: null,
      passLockTimer: 0,
      lastShotBy: null,
    };

    this.buildBallAndGuides();
    this.rebuildWorld();

    this.audio.configure(this.settings.soundEnabled, this.settings.soundVolume);
    this.commentator.configure(this.settings.commentaryEnabled, this.settings.language);

    // Input listeners
    this.keyDownHandler = (e: KeyboardEvent) => {
      this.audio.unlock();
      this.commentator.unlock();
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', ' '].includes(e.key)) {
        e.preventDefault();
      }
      const code = e.code;
      this.keys.add(code);
      if (code === 'Escape' && this.phase !== 'MENU_SHOWCASE' && this.phase !== 'FULLTIME') {
        this.togglePause();
      }
      if (code === 'Tab' || code === 'KeyC') {
        if (this.phase === 'PLAYING') {
          e.preventDefault();
          this.virtualInput.switchQueued = true;
        }
      }
      if (code === 'KeyK') {
        this.virtualInput.skillQueued = true;
      }
      if (code === 'KeyR') {
        this.triggerRainbowFlick();
      }
    };
    this.keyUpHandler = (e: KeyboardEvent) => {
      this.keys.delete(e.code);
    };
    this.contextLostHandler = (e: Event) => {
      e.preventDefault();
    };
    window.addEventListener('keydown', this.keyDownHandler);
    window.addEventListener('keyup', this.keyUpHandler);
    this.renderer.domElement.addEventListener('webglcontextlost', this.contextLostHandler);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.container);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.lastTime = performance.now();
    this.emitSnapshot();
    this.tick();
  }

  private emptyStats(): MatchStats {
    return {
      homeScore: 0,
      awayScore: 0,
      homeShots: 0,
      awayShots: 0,
      homeOnTarget: 0,
      awayOnTarget: 0,
      homePasses: 0,
      awayPasses: 0,
      homePossessionTicks: 0,
      awayPossessionTicks: 0,
      homeSaves: 0,
      awaySaves: 0,
      homeTackles: 0,
      awayTackles: 0,
      homeCorners: 0,
      awayCorners: 0,
      homeThrowIns: 0,
      awayThrowIns: 0,
      homeFouls: 0,
      awayFouls: 0,
      homeOffsides: 0,
      awayOffsides: 0,
      homeYellowCards: 0,
      awayYellowCards: 0,
      homeRedCards: 0,
      awayRedCards: 0,
    };
  }

  private recordHighlight(
    type: HighlightType,
    team: TeamSide,
    player: SimPlayer | null,
    detail: string,
    detailAr: string,
  ): void {
    const minute = Math.min(90 + this.addedMinutes, Math.max(1, Math.floor(this.clockSeconds / 60) + 1));
    this.highlightSeq++;
    this.highlights.unshift({
      id: `hl_${this.highlightSeq}`,
      type,
      minute,
      team,
      playerName: player ? player.profile.name : team === 'home' ? this.homeKit.name : this.awayKit.name,
      playerNameAr: player ? player.profile.nameAr : team === 'home' ? this.homeKit.nameAr : this.awayKit.nameAr,
      x: this.ball.x,
      z: this.ball.z,
      detail,
      detailAr,
    });
    if (this.highlights.length > 30) {
      this.highlights.pop();
    }
  }

  private buildBallAndGuides(): void {
    const ballTex = createBallTextures(this.maxAnisotropy);
    const ballGeo = new THREE.SphereGeometry(BALL_RADIUS, 28, 22);
    const ballMat = new THREE.MeshPhysicalMaterial({
      map: ballTex.map,
      bumpMap: ballTex.bumpMap,
      bumpScale: 0.015,
      roughnessMap: ballTex.roughnessMap,
      roughness: 0.42,
      metalness: 0.04,
      clearcoat: 0.25,
      clearcoatRoughness: 0.35,
    });
    this.ballMesh = new THREE.Mesh(ballGeo, ballMat);
    this.ballMesh.castShadow = true;
    this.ballMesh.receiveShadow = true;
    this.ballMesh.position.set(0, BALL_RADIUS, 0);
    this.scene.add(this.ballMesh);

    this.ballShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(BALL_RADIUS * 3.8, BALL_RADIUS * 3.8),
      new THREE.MeshBasicMaterial({
        map: this.shadowTex,
        transparent: true,
        opacity: 0.65,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      }),
    );
    this.ballShadow.rotation.x = -Math.PI / 2;
    this.ballShadow.position.y = 0.028;
    this.scene.add(this.ballShadow);

    // Aim guide line (shows pass / through / shot / throw trajectory)
    const lineGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0.1, 0),
      new THREE.Vector3(5, 0.1, 0),
      new THREE.Vector3(10, 0.1, 0),
    ]);
    this.aimLineMat = new THREE.LineBasicMaterial({
      color: 0x34d399,
      transparent: true,
      opacity: 0.78,
    });
    this.aimLine = new THREE.Line(lineGeo, this.aimLineMat);
    this.aimLine.visible = false;
    this.guidesGroup.add(this.aimLine);

    this.aimRingMat = new THREE.MeshBasicMaterial({
      color: 0x34d399,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.aimRing = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.68, 28), this.aimRingMat);
    this.aimRing.rotation.x = -Math.PI / 2;
    this.aimRing.position.y = 0.05;
    this.aimRing.visible = false;
    this.guidesGroup.add(this.aimRing);

    // Crisp flat triangular arrowhead at the tip of the pass / through / shot arrow
    const arrowShape = new Float32Array([
      0, 0, 0.65,
      -0.46, 0, -0.35,
      0.46, 0, -0.35,
    ]);
    const arrowGeo = new THREE.BufferGeometry();
    arrowGeo.setAttribute('position', new THREE.BufferAttribute(arrowShape, 3));
    arrowGeo.computeVertexNormals();
    this.aimArrowHeadMat = new THREE.MeshBasicMaterial({
      color: 0x34d399,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.aimArrowHead = new THREE.Mesh(arrowGeo, this.aimArrowHeadMat);
    this.aimArrowHead.position.y = 0.07;
    this.aimArrowHead.visible = false;
    this.guidesGroup.add(this.aimArrowHead);

    // Teammate pass-target highlight ring (subtle dashed-feel glow)
    this.receiverRing = new THREE.Mesh(
      new THREE.RingGeometry(0.58, 0.76, 24),
      new THREE.MeshBasicMaterial({
        color: 0xfacc15,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    this.receiverRing.rotation.x = -Math.PI / 2;
    this.receiverRing.position.y = 0.04;
    this.receiverRing.visible = false;
    this.guidesGroup.add(this.receiverRing);

    // Optional VAR Offside tactical line visualization
    this.offsideLineMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(0.18, 90),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    this.offsideLineMesh.rotation.x = -Math.PI / 2;
    this.offsideLineMesh.position.set(0, 0.055, 0);
    this.offsideLineMesh.visible = false;
    this.guidesGroup.add(this.offsideLineMesh);
  }

  private setupLighting(): void {
    while (this.lightingGroup.children.length > 0) {
      this.lightingGroup.remove(this.lightingGroup.children[0]);
    }

    const w = this.settings.weather;
    const fogColor = w === 'DAY' ? 0xbdd8f0 : w === 'SUNSET' ? 0x6b4d49 : 0x0c1926;
    this.scene.background = new THREE.Color(fogColor);
    this.scene.fog = new THREE.FogExp2(fogColor, w === 'NIGHT' ? 0.0046 : 0.0036);

    // Cool sky vs lush turf Hemisphere bounce light for vibrant broadcast colors
    const hemi = new THREE.HemisphereLight(
      w === 'DAY' ? 0xe6f2ff : w === 'SUNSET' ? 0xffd2a8 : 0x9fc2f2,
      w === 'NIGHT' ? 0x24472a : 0x346131,
      w === 'NIGHT' ? 0.94 : w === 'SUNSET' ? 0.98 : 1.12,
    );
    this.lightingGroup.add(hemi);

    // Main Key Light with soft shadows fitted to enlarged pitch
    const key = new THREE.DirectionalLight(
      w === 'DAY' ? 0xfffaf0 : w === 'SUNSET' ? 0xffb16b : 0xf4f9ff,
      w === 'DAY' ? 2.28 : w === 'SUNSET' ? 2.02 : 1.98,
    );
    key.position.set(w === 'SUNSET' ? -65 : 42, w === 'SUNSET' ? 32 : 68, w === 'SUNSET' ? 40 : 48);
    key.castShadow = !this.isSoftwareGl;
    const d = this.spec.halfL + 16;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.left = -d;
    key.shadow.camera.right = d;
    key.shadow.camera.top = d * 0.72;
    key.shadow.camera.bottom = -d * 0.72;
    key.shadow.camera.near = 10;
    key.shadow.camera.far = 210;
    key.shadow.bias = -0.0005;
    key.shadow.normalBias = 0.03;
    this.lightingGroup.add(key);

    // Secondary opposing fill / rim light for realistic athlete silhouette separation
    const rim = new THREE.DirectionalLight(
      w === 'NIGHT' ? 0xc2dcff : w === 'SUNSET' ? 0x96b8e6 : 0xd6e9ff,
      w === 'NIGHT' ? 1.25 : 0.85,
    );
    rim.position.set(-48, 42, -52);
    this.lightingGroup.add(rim);

    // Extra corner floodlight warmth in NIGHT mode
    if (w === 'NIGHT') {
      const f1 = new THREE.DirectionalLight(0xfff1d6, 0.7);
      f1.position.set(-55, 38, 45);
      this.lightingGroup.add(f1);
    }
  }

  private getEffectiveSpec(): PitchSpec {
    const base = PITCH_PRESETS[this.settings.mode];
    const tuning = getActivePatchTuning();
    if (this.settings.mode === '5v5') {
      return {
        ...base,
        goalWidth: tuning.goalWidth5v5 || base.goalWidth,
        goalHeight: tuning.goalHeight5v5 || base.goalHeight,
      };
    }
    return {
      ...base,
      goalWidth: tuning.goalWidth11v11 || base.goalWidth,
      goalHeight: tuning.goalHeight11v11 || base.goalHeight,
    };
  }

  public applyPatchTuning(): void {
    this.rebuildWorld();
  }

  private rebuildWorld(): void {
    this.spec = this.getEffectiveSpec();

    // Resolve chosen real-world club/national team kits BEFORE building stadium dugouts!
    this.homeKit = this.settings.homeTeamId ? teamToKit(getTeamById(this.settings.homeTeamId)) : HOME_KIT;
    this.awayKit = this.settings.awayTeamId ? teamToKit(getTeamById(this.settings.awayTeamId)) : AWAY_KIT;

    if (this.stadiumGroup) {
      this.scene.remove(this.stadiumGroup);
    }
    this.stadium = buildStadium(
      this.spec,
      this.settings.weather,
      this.maxAnisotropy,
      this.homeKit.primary,
      this.awayKit.primary,
    );
    this.stadiumGroup = this.stadium.group;
    this.scene.add(this.stadiumGroup);

    // Spawn 2 articulated Assistant Referees (Linesmen / حكم الراية) on both touchlines
    this.linesmen = [];
    for (const zSide of [-1, 1] as const) {
      const rig = buildLinesmanRig(this.shadowTex);
      rig.root.position.set(0, 0, zSide * (this.spec.halfW + 1.35));
      rig.root.rotation.y = zSide > 0 ? Math.PI : 0;
      this.stadiumGroup.add(rig.root);
      this.linesmen.push({ rig, zSide, x: 0, phase: zSide > 0 ? 0 : Math.PI, flagUp: false });
    }

    this.setupLighting();
    this.spawnTeams();
    this.placeKickoffPositions('home');
  }

  private spawnTeams(): void {
    while (this.playersGroup.children.length > 0) {
      this.playersGroup.remove(this.playersGroup.children[0]);
    }
    this.players = [];

    // Resolve chosen real-world clubs/national teams (fallback to defaults)
    this.homeKit = this.settings.homeTeamId ? teamToKit(getTeamById(this.settings.homeTeamId)) : HOME_KIT;
    this.awayKit = this.settings.awayTeamId ? teamToKit(getTeamById(this.settings.awayTeamId)) : AWAY_KIT;

    const is11 = this.settings.mode === '11v11';
    const formation = is11 ? FORMATIONS_11[this.settings.formation11] : FORMATIONS_5[this.settings.formation5];
    const roles = formation.map((s) => s.role);
    const homeIds = is11 ? this.saveSnapshot.lineup11Ids : this.saveSnapshot.lineup5Ids;

    // Allow playing offline with either My Squad OR the chosen real club/national team's actual lineup!
    const homeBasePlayers = this.settings.homeUseClubSquad && this.settings.homeTeamId
      ? buildClubRoster(getTeamById(this.settings.homeTeamId), roles)
      : formation.map((_, idx) => {
          const baseId = homeIds[idx] ?? 'p_st_1';
          return getEffectivePlayer(getPlayerById(baseId), this.saveSnapshot.playerLevels[baseId] ?? 1);
        });
    const chemReport = computeTeamChemistry(homeBasePlayers, formation, this.settings.coachId);
    this.teamChemistry = chemReport.score;
    this.teamChemistryBonus = chemReport.ovrBonus;

    // Home team (attacks left -> right, +X)
    formation.forEach((slot, idx) => {
      const baseProfile = homeBasePlayers[idx];
      const boost = chemReport.ovrBonus;
      const bump = (v: number) => Math.min(99, v + boost);
      const profile: PlayerProfile =
        boost > 0
          ? {
              ...baseProfile,
              ovr: bump(baseProfile.ovr),
              attrs: {
                pac: bump(baseProfile.attrs.pac),
                acc: bump(baseProfile.attrs.acc),
                sho: bump(baseProfile.attrs.sho),
                pas: bump(baseProfile.attrs.pas),
                dri: bump(baseProfile.attrs.dri),
                def: bump(baseProfile.attrs.def),
                phy: bump(baseProfile.attrs.phy),
                sta: bump(baseProfile.attrs.sta),
                cur: bump(baseProfile.attrs.cur),
                pos: bump(baseProfile.attrs.pos),
              },
            }
          : baseProfile;
      const isGK = slot.role === 'GK';
      const rig = buildPlayerRig(profile, this.homeKit, isGK, idx === 1 || idx === 2, this.shadowTex, this.maxAnisotropy);
      this.playersGroup.add(rig.root);
      this.players.push({
        id: `home_${idx}`,
        profile,
        personality: buildPlayerPersonality(profile),
        team: 'home',
        slotIndex: idx,
        isGK,
        homeNx: slot.nx,
        homeNz: slot.nz,
        x: slot.nx * this.spec.halfL,
        z: slot.nz * this.spec.halfW,
        vx: 0,
        vz: 0,
        yaw: Math.PI / 2,
        targetYaw: Math.PI / 2,
        stamina: 100,
        animPhase: Math.random() * Math.PI * 2,
        kickAnimTimer: 0,
        kickFoot: profile.preferredFoot === 'L' ? -1 : 1,
        slideTimer: 0,
        skillTimer: 0,
        skillType: 'NONE',
        diveTimer: 0,
        diveDir: 0,
        stunTimer: 0,
        staggerTimer: 0,
        bicycleTimer: 0,
        raiseHand: false,
        yellowCards: 0,
        sentOff: false,
        touchCooldown: 0,
        rig,
      });
    });

    // Away team (attacks right -> left, -X) uses the chosen real club's actual star roster!
    const awayRoster = this.settings.awayTeamId
      ? buildClubRoster(getTeamById(this.settings.awayTeamId), roles)
      : is11
      ? AWAY_SQUAD_11
      : [AWAY_SQUAD_11[0], AWAY_SQUAD_11[2], AWAY_SQUAD_11[6], AWAY_SQUAD_11[8], AWAY_SQUAD_11[9]];

    formation.forEach((slot, idx) => {
      const profile = awayRoster[idx] ?? AWAY_SQUAD_11[0];
      const isGK = slot.role === 'GK';
      const rig = buildPlayerRig(profile, this.awayKit, isGK, idx === 1, this.shadowTex, this.maxAnisotropy);
      this.playersGroup.add(rig.root);
      this.players.push({
        id: `away_${idx}`,
        profile,
        personality: buildPlayerPersonality(profile),
        team: 'away',
        slotIndex: idx,
        isGK,
        homeNx: -slot.nx,
        homeNz: -slot.nz,
        x: -slot.nx * this.spec.halfL,
        z: -slot.nz * this.spec.halfW,
        vx: 0,
        vz: 0,
        yaw: -Math.PI / 2,
        targetYaw: -Math.PI / 2,
        stamina: 100,
        animPhase: Math.random() * Math.PI * 2,
        kickAnimTimer: 0,
        kickFoot: profile.preferredFoot === 'L' ? -1 : 1,
        slideTimer: 0,
        skillTimer: 0,
        skillType: 'NONE',
        diveTimer: 0,
        diveDir: 0,
        stunTimer: 0,
        staggerTimer: 0,
        bicycleTimer: 0,
        raiseHand: false,
        yellowCards: 0,
        sentOff: false,
        touchCooldown: 0,
        rig,
      });
    });

    this.activeHumanPlayer = this.players.find((p) => p.team === 'home' && !p.isGK) ?? this.players[0];
    this.awayHumanPlayer = this.players.find((p) => p.team === 'away' && !p.isGK) ?? null;
  }

  private placeKickoffPositions(kickoffTeam: TeamSide): void {
    this.ball.x = 0;
    this.ball.y = BALL_RADIUS;
    this.ball.z = 0;
    this.ball.vx = 0;
    this.ball.vy = 0;
    this.ball.vz = 0;
    this.ball.spinX = 0;
    this.ball.spinY = 0;
    this.ball.spinZ = 0;
    this.ball.topspin = 0;
    this.ball.owner = null;
    this.ball.inFlightPass = false;
    this.ball.intendedReceiver = null;
    this.ball.passLockTimer = 0;
    this.setPieceTeam = null;
    this.setPieceThrower = null;
    this.chargeType = 'NONE';
    this.chargePower = 0;

    for (const p of this.players) {
      const homeBaseX = p.homeNx * this.spec.halfL;
      const homeBaseZ = p.homeNz * this.spec.halfW;
      // Keep everyone cleanly in own half for kickoff
      if (p.team === 'home') {
        p.x = Math.min(-2.2, homeBaseX);
        p.z = homeBaseZ;
        p.yaw = Math.PI / 2;
        p.targetYaw = Math.PI / 2;
      } else {
        p.x = Math.max(2.2, homeBaseX);
        p.z = homeBaseZ;
        p.yaw = -Math.PI / 2;
        p.targetYaw = -Math.PI / 2;
      }
      p.vx = 0;
      p.vz = 0;
      p.slideTimer = 0;
      p.skillTimer = 0;
      p.skillType = 'NONE';
      p.diveTimer = 0;
      p.stunTimer = 0;
      p.staggerTimer = 0;
      p.bicycleTimer = 0;
      p.raiseHand = false;
      p.touchCooldown = 0;
      p.rig.powerSprite.visible = false;
    }

    // Place striker right beside kickoff spot
    const taker = this.players
      .filter((p) => p.team === kickoffTeam && !p.isGK)
      .sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z))[0];
    if (taker) {
      taker.x = kickoffTeam === 'home' ? -0.9 : 0.9;
      taker.z = 0;
      taker.targetYaw = kickoffTeam === 'home' ? Math.PI / 2 : -Math.PI / 2;
      taker.yaw = taker.targetYaw;
      if (kickoffTeam === 'home') {
        this.activeHumanPlayer = taker;
      }
    }
  }

  // ---- PUBLIC API FOR REACT SHELL ----
  public updateSave(nextSave: SaveData): void {
    const needsRebuild =
      nextSave.settings.mode !== this.settings.mode ||
      nextSave.settings.weather !== this.settings.weather ||
      nextSave.settings.formation11 !== this.settings.formation11 ||
      nextSave.settings.formation5 !== this.settings.formation5 ||
      nextSave.settings.homeTeamId !== this.settings.homeTeamId ||
      nextSave.settings.awayTeamId !== this.settings.awayTeamId ||
      Boolean(nextSave.settings.homeUseClubSquad) !== Boolean(this.settings.homeUseClubSquad) ||
      nextSave.lineup11Ids.join(',') !== this.saveSnapshot.lineup11Ids.join(',') ||
      nextSave.lineup5Ids.join(',') !== this.saveSnapshot.lineup5Ids.join(',');

    this.saveSnapshot = nextSave;
    this.settings = { ...nextSave.settings };
    this.audio.configure(this.settings.soundEnabled, this.settings.soundVolume);
    this.commentator.configure(this.settings.commentaryEnabled, this.settings.language);

    if (needsRebuild) {
      this.rebuildWorld();
    }
    this.emitSnapshot();
  }

  public configureLanMatch(role: 'HOST' | 'GUEST' | null, roomCode?: string): void {
    if (this.lanChannel) {
      this.lanChannel.close();
      this.lanChannel = null;
    }
    this.lanRole = role;
    this.remoteGuestInput = null;
    if (role && roomCode && typeof BroadcastChannel !== 'undefined') {
      this.lanChannel = new BroadcastChannel(`propitch_room_${roomCode.trim().toUpperCase()}`);
      this.lanChannel.onmessage = (ev) => {
        const msg = ev.data;
        if (!msg) return;
        if (this.lanRole === 'HOST' && msg.type === 'GUEST_INPUT') {
          this.remoteGuestInput = msg.payload;
        } else if (this.lanRole === 'GUEST' && msg.type === 'HOST_STATE' && msg.payload) {
          const st = msg.payload;
          if (typeof st.homeScore === 'number') this.stats.homeScore = st.homeScore;
          if (typeof st.awayScore === 'number') this.stats.awayScore = st.awayScore;
          if (typeof st.clockSeconds === 'number') this.clockSeconds = st.clockSeconds;
          if (st.ball) {
            this.ball.x = THREE.MathUtils.lerp(this.ball.x, st.ball.x, 0.55);
            this.ball.y = THREE.MathUtils.lerp(this.ball.y, st.ball.y, 0.55);
            this.ball.z = THREE.MathUtils.lerp(this.ball.z, st.ball.z, 0.55);
          }
          if (Array.isArray(st.players)) {
            for (const sp of st.players) {
              const local = this.players.find((pl) => pl.id === sp.id);
              if (local) {
                local.x = THREE.MathUtils.lerp(local.x, sp.x, 0.55);
                local.z = THREE.MathUtils.lerp(local.z, sp.z, 0.55);
                local.yaw = lerpAngle(local.yaw, sp.yaw, 0.55);
              }
            }
          }
        }
      };
    }
  }

  public startNewMatch(
    modeOverride?: GameSettings['mode'],
    context: MatchContextType = 'FRIENDLY',
    difficultyOverride?: DifficultyLevel,
  ): void {
    this.audio.unlock();
    this.commentator.unlock();
    this.matchContext = context;
    if (difficultyOverride) {
      this.settings.difficulty = difficultyOverride;
    }
    if (modeOverride && modeOverride !== this.settings.mode) {
      this.settings.mode = modeOverride;
      this.saveSnapshot.settings.mode = modeOverride;
      this.rebuildWorld();
    } else {
      this.spawnTeams();
    }

    this.stats = this.emptyStats();
    this.half = 1;
    this.clockSeconds = 0;
    this.paused = false;
    this.coinsAwarded = 0;
    this.lastScorerName = '';
    this.lastScorerTeam = null;
    this.lastScorerPlayer = null;
    this.activeSkillLabel = '';
    this.activeSkillTimer = 0;
    this.lastOffsideSnapshot = null;
    this.offsideLineTimer = 0;
    this.offsideLineMesh.visible = false;
    this.subsRemaining = 5;
    this.subbedOutIds.clear();
    this.addedMinutes = 0;
    this.stoppageAccumSec = 0;
    this.highlights = [];
    this.highlightSeq = 0;
    this.counterAttackTimer = 0;
    this.counterAttackTeam = null;
    this.lastEventText = this.settings.language === 'ar' ? 'دخول الفريقين إلى أرض الملعب' : 'Team Walkout';
    this.placeKickoffPositions('home');
    // Line up both teams side-by-side along the midfield line facing main stand (-Z -> +Z camera)
    const homeTeam = this.players.filter((pl) => pl.team === 'home');
    const awayTeam = this.players.filter((pl) => pl.team === 'away');
    const stepX = this.spec.mode === '11v11' ? 1.55 : 2.1;
    homeTeam.forEach((pl, i) => {
      pl.x = -1.6 - i * stepX;
      pl.z = -1.0;
      pl.yaw = 0;
      pl.targetYaw = 0;
    });
    awayTeam.forEach((pl, i) => {
      pl.x = 1.6 + i * stepX;
      pl.z = -1.0;
      pl.yaw = 0;
      pl.targetYaw = 0;
    });
    this.phase = 'INTRO_CINEMATIC';
    this.phaseTimer = this.introDuration;
    this.commentator.say('KICKOFF');
    this.audio.playWhistle('short');
    this.emitSnapshot();
  }

  public skipIntro(): void {
    if (this.phase !== 'INTRO_CINEMATIC') return;
    this.placeKickoffPositions('home');
    this.phase = 'KICKOFF';
    this.phaseTimer = 0.65;
    this.lastEventText = this.settings.language === 'ar' ? 'انطلاق الشوط الأول' : 'Kickoff — 1st Half';
    this.audio.playUiClick();
    this.emitSnapshot();
  }

  public returnToMenu(): void {
    this.paused = false;
    this.phase = 'MENU_SHOWCASE';
    this.chargeType = 'NONE';
    this.chargePower = 0;
    this.aimLine.visible = false;
    this.aimRing.visible = false;
    this.receiverRing.visible = false;
    this.offsideLineMesh.visible = false;
    this.commentator.clear();
    this.placeKickoffPositions('home');
    this.emitSnapshot();
  }

  public togglePause(): void {
    if (this.phase === 'MENU_SHOWCASE' || this.phase === 'FULLTIME') return;
    this.paused = !this.paused;
    this.audio.playUiClick();
    this.emitSnapshot();
  }

  public startSecondHalf(): void {
    if (this.phase !== 'HALFTIME') return;
    this.half = 2;
    this.clockSeconds = 2700;
    this.addedMinutes = 0;
    this.stoppageAccumSec = 0;
    this.placeKickoffPositions('away');
    this.phase = 'KICKOFF';
    this.phaseTimer = 1.1;
    this.lastEventText = this.settings.language === 'ar' ? 'بداية الشوط الثاني' : 'Kickoff — 2nd Half';
    this.audio.playWhistle('short');
    this.emitSnapshot();
  }

  public cycleCamera(): void {
    const order: GameSettings['camera'][] = ['BROADCAST', 'WIDE', 'DYNAMIC', 'CLOSE', 'TACTICAL'];
    const nextIdx = (order.indexOf(this.settings.camera) + 1) % order.length;
    this.settings.camera = order[nextIdx];
    this.audio.playUiClick();
  }

  public setVirtualInput(patch: Partial<VirtualInputState>): void {
    this.audio.unlock();
    Object.assign(this.virtualInput, patch);
  }

  public getMatchLineup(): Array<{
    slotIndex: number;
    id: string;
    profile: PlayerProfile;
    stamina: number;
    isGK: boolean;
    role: string;
    yellowCards: number;
    sentOff: boolean;
  }> {
    const is11 = this.settings.mode === '11v11';
    const formation = is11 ? FORMATIONS_11[this.settings.formation11] : FORMATIONS_5[this.settings.formation5];
    return this.players
      .filter((p) => p.team === 'home')
      .sort((a, b) => a.slotIndex - b.slotIndex)
      .map((p) => ({
        slotIndex: p.slotIndex,
        id: p.profile.id,
        profile: p.profile,
        stamina: Math.round(p.stamina),
        isGK: p.isGK,
        role: formation[p.slotIndex]?.role ?? p.profile.position,
        yellowCards: p.yellowCards,
        sentOff: p.sentOff,
      }));
  }

  public getBenchPlayers(): PlayerProfile[] {
    const onPitchIds = new Set(this.players.filter((p) => p.team === 'home').map((p) => p.profile.id));
    return this.saveSnapshot.ownedPlayerIds
      .filter((id) => !onPitchIds.has(id) && !this.subbedOutIds.has(id))
      .map((id) => getEffectivePlayer(getPlayerById(id), this.saveSnapshot.playerLevels[id] ?? 1))
      .sort((a, b) => b.ovr - a.ovr);
  }

  public getSubsRemaining(): number {
    return this.subsRemaining;
  }

  public makeSubstitution(slotIndex: number, reserveId: string): boolean {
    if (this.subsRemaining <= 0) return false;
    const target = this.players.find((p) => p.team === 'home' && p.slotIndex === slotIndex);
    // FIFA Law 3: A sent-off (Red Card) player CANNOT be substituted!
    if (!target || target.sentOff) return false;
    const onPitchIds = new Set(this.players.filter((p) => p.team === 'home').map((p) => p.profile.id));
    if (onPitchIds.has(reserveId)) return false;

    const oldId = target.profile.id;
    this.subbedOutIds.add(oldId);

    const baseProfile = getEffectivePlayer(getPlayerById(reserveId), this.saveSnapshot.playerLevels[reserveId] ?? 1);
    const boost = this.teamChemistryBonus;
    const bump = (v: number) => Math.min(99, v + boost);
    const freshProfile: PlayerProfile =
      boost > 0
        ? {
            ...baseProfile,
            ovr: bump(baseProfile.ovr),
            attrs: {
              pac: bump(baseProfile.attrs.pac),
              acc: bump(baseProfile.attrs.acc),
              sho: bump(baseProfile.attrs.sho),
              pas: bump(baseProfile.attrs.pas),
              dri: bump(baseProfile.attrs.dri),
              def: bump(baseProfile.attrs.def),
              phy: bump(baseProfile.attrs.phy),
              sta: bump(baseProfile.attrs.sta),
              cur: bump(baseProfile.attrs.cur),
              pos: bump(baseProfile.attrs.pos),
            },
          }
        : baseProfile;

    // Replace 3D rig directly at the exact pitch coordinates
    const prevX = target.x;
    const prevZ = target.z;
    const prevYaw = target.yaw;
    this.playersGroup.remove(target.rig.root);
    const newRig = buildPlayerRig(freshProfile, this.homeKit, target.isGK, false, this.shadowTex, this.maxAnisotropy);
    newRig.root.position.set(prevX, 0, prevZ);
    newRig.root.rotation.y = prevYaw;
    this.playersGroup.add(newRig.root);

    target.profile = freshProfile;
    target.personality = buildPlayerPersonality(freshProfile);
    target.rig = newRig;
    target.stamina = 100;
    target.kickFoot = freshProfile.preferredFoot === 'L' ? -1 : 1;
    target.touchCooldown = 0.08;
    target.stunTimer = 0;
    target.staggerTimer = 0;

    // Recalculate team chemistry live
    const is11 = this.settings.mode === '11v11';
    const formation = is11 ? FORMATIONS_11[this.settings.formation11] : FORMATIONS_5[this.settings.formation5];
    const homeNow = this.players
      .filter((p) => p.team === 'home')
      .sort((a, b) => a.slotIndex - b.slotIndex)
      .map((p) => p.profile);
    const chem = computeTeamChemistry(homeNow, formation, this.settings.coachId);
    this.teamChemistry = chem.score;
    this.teamChemistryBonus = chem.ovrBonus;

    this.subsRemaining--;
    this.lastEventText =
      this.settings.language === 'ar'
        ? `تبديل: دخول ${freshProfile.nameAr}`
        : `SUB: ${freshProfile.name} ON`;
    this.audio.playWhistle('short');
    this.emitSnapshot();
    return true;
  }

  public setTacticalInstructions(
    patch: Partial<Pick<GameSettings, 'tacticRunsBehind' | 'tacticQuickCounter' | 'tacticLongShotDefense' | 'coachId'>>,
  ): void {
    Object.assign(this.settings, patch);
    if (patch.coachId) {
      const is11 = this.settings.mode === '11v11';
      const formation = is11 ? FORMATIONS_11[this.settings.formation11] : FORMATIONS_5[this.settings.formation5];
      const homeNow = this.players
        .filter((p) => p.team === 'home')
        .sort((a, b) => a.slotIndex - b.slotIndex)
        .map((p) => p.profile);
      const chem = computeTeamChemistry(homeNow, formation, this.settings.coachId);
      this.teamChemistry = chem.score;
      this.teamChemistryBonus = chem.ovrBonus;
    }
    this.emitSnapshot();
  }

  public triggerSkill(): void {
    this.audio.unlock();
    this.virtualInput.skillQueued = true;
  }

  public triggerRainbowFlick(): void {
    this.audio.unlock();
    this.rainbowQueued = true;
  }

  public triggerSwitch(): void {
    this.audio.unlock();
    this.virtualInput.switchQueued = true;
  }

  public triggerSlide(): void {
    this.audio.unlock();
    this.virtualInput.slideQueued = true;
  }

  private handleResize(): void {
    if (this.disposed) return;
    const rect = this.container.getBoundingClientRect();
    const w = Math.max(320, rect.width || window.innerWidth);
    const h = Math.max(200, rect.height || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  private tick = (): void => {
    if (this.disposed) return;
    const now = performance.now();
    const rawDt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;

    if (!this.paused) {
      this.pollGamepad();
      if (this.phase === 'MENU_SHOWCASE') {
        this.updateMenuShowcase(rawDt);
      } else {
        this.physicsAccum += rawDt;
        while (this.physicsAccum >= this.fixedDt) {
          this.stepSimulation(this.fixedDt);
          this.physicsAccum -= this.fixedDt;
        }
      }
    }

    this.updateCamera(rawDt);
    this.updateVisuals(rawDt);
    this.renderer.render(this.scene, this.camera);

    // Emit React snapshots cleanly at ~10Hz during live play (and skip churn when paused!)
    if (!this.paused) {
      this.snapshotAccum += rawDt;
      if (this.snapshotAccum >= 0.1) {
        this.snapshotAccum = 0;
        this.emitSnapshot();
      }
    }

    if (this.isSoftwareGl) {
      this.scheduleAfterDraw();
    } else {
      this.rafId = requestAnimationFrame(this.tick);
    }
  };

  private scheduleAfterDraw(): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || !gl.fenceSync) {
      this.rafId = window.setTimeout(this.tick, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.rafId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.rafId = window.setTimeout(this.tick, 80);
      }
    };
    this.rafId = window.setTimeout(poll, 5);
  }

  private pollGamepad(): void {
    const pads = navigator.getGamepads?.();
    if (!pads) return;
    const pad = pads[0];
    if (!pad) return;
    const dz = 0.16;
    const lx = Math.abs(pad.axes[0] ?? 0) > dz ? pad.axes[0] : 0;
    const lz = Math.abs(pad.axes[1] ?? 0) > dz ? pad.axes[1] : 0;
    if (lx !== 0 || lz !== 0) {
      this.virtualInput.moveX = lx;
      this.virtualInput.moveZ = lz;
    }
    this.virtualInput.sprint = Boolean(pad.buttons[7]?.pressed || pad.buttons[5]?.pressed);
    this.virtualInput.passHeld = Boolean(pad.buttons[0]?.pressed);
    this.virtualInput.shootHeld = Boolean(pad.buttons[1]?.pressed || pad.buttons[2]?.pressed);
    this.virtualInput.throughHeld = Boolean(pad.buttons[3]?.pressed);
  }

  private readMoveVector(): { x: number; z: number; mag: number } {
    let mx = this.virtualInput.moveX;
    let mz = this.virtualInput.moveZ;
    const isMP = this.matchContext === 'LOCAL_MP';
    if (this.keys.has('KeyA') || (!isMP && this.keys.has('ArrowLeft'))) mx -= 1;
    if (this.keys.has('KeyD') || (!isMP && this.keys.has('ArrowRight'))) mx += 1;
    if (this.keys.has('KeyW') || (!isMP && this.keys.has('ArrowUp'))) mz -= 1;
    if (this.keys.has('KeyS') || (!isMP && this.keys.has('ArrowDown'))) mz += 1;

    const len = Math.hypot(mx, mz);
    if (len < 0.08) return { x: 0, z: 0, mag: 0 };
    const clamped = Math.min(1, len);
    return { x: (mx / len) * clamped, z: (mz / len) * clamped, mag: clamped };
  }

  private readP2MoveVector(): { x: number; z: number; mag: number } {
    if (this.matchContext === 'REMOTE_LAN' && this.remoteGuestInput) {
      const len = Math.hypot(this.remoteGuestInput.mx, this.remoteGuestInput.mz);
      if (len < 0.08) return { x: 0, z: 0, mag: 0 };
      const c = Math.min(1, len);
      return { x: (this.remoteGuestInput.mx / len) * c, z: (this.remoteGuestInput.mz / len) * c, mag: c };
    }
    let mx = 0;
    let mz = 0;
    if (this.keys.has('ArrowLeft')) mx -= 1;
    if (this.keys.has('ArrowRight')) mx += 1;
    if (this.keys.has('ArrowUp')) mz -= 1;
    if (this.keys.has('ArrowDown')) mz += 1;
    const len = Math.hypot(mx, mz);
    if (len < 0.08) return { x: 0, z: 0, mag: 0 };
    return { x: mx / len, z: mz / len, mag: 1 };
  }

  private isPassHeld(): boolean {
    return this.virtualInput.passHeld || this.keys.has('KeyJ') || this.keys.has('KeyX');
  }

  private isThroughHeld(): boolean {
    return this.virtualInput.throughHeld || this.keys.has('KeyU') || this.keys.has('KeyE');
  }

  private isShootHeld(): boolean {
    const isMP = this.matchContext === 'LOCAL_MP';
    return (
      this.virtualInput.shootHeld ||
      this.keys.has('KeyL') ||
      this.keys.has('Space') ||
      (!isMP && this.keys.has('Enter')) ||
      this.keys.has('KeyF')
    );
  }

  private isCrossHeld(): boolean {
    return this.virtualInput.crossHeld || this.keys.has('KeyI') || this.keys.has('KeyQ');
  }

  private isSprintHeld(): boolean {
    const isMP = this.matchContext === 'LOCAL_MP';
    return this.virtualInput.sprint || this.keys.has('ShiftLeft') || (!isMP && this.keys.has('ShiftRight'));
  }

  private isPressHeld(): boolean {
    return this.virtualInput.pressHeld || this.isPassHeld();
  }

  private updateMenuShowcase(dt: number): void {
    this.showcaseAngle += dt * 0.14;
    // Gently drift players in warm-up jog around pitch
    for (const p of this.players) {
      const targetX = p.homeNx * this.spec.halfL * 0.85 + Math.sin(this.showcaseAngle * 2 + p.slotIndex) * 2.2;
      const targetZ = p.homeNz * this.spec.halfW * 0.85 + Math.cos(this.showcaseAngle * 1.5 + p.slotIndex) * 2.0;
      const dx = targetX - p.x;
      const dz = targetZ - p.z;
      p.x += dx * dt * 1.4;
      p.z += dz * dt * 1.4;
      p.vx = dx * 0.6;
      p.vz = dz * 0.6;
      p.animPhase += dt * 3.5;
      p.yaw = Math.atan2(this.ball.x - p.x, this.ball.z - p.z);
    }
    if (this.stadium) {
      this.stadium.adBoardTex.offset.x += dt * 0.04;
    }
  }

  private stepSimulation(dt: number): void {
    const tempo = TEMPO_MULTIPLIERS[this.settings.tempo];
    const diff = DIFFICULTY_MAP[this.settings.difficulty];

    // Advance match clock with authentic FIFA Law 7 Stoppage / Added Time!
    if (this.phase === 'PLAYING') {
      const matchRealDurationSec = Math.max(60, this.settings.matchMinutes * 60);
      const clockScale = 5400 / matchRealDurationSec;
      this.clockSeconds += dt * clockScale;

      if (this.half === 1 && this.clockSeconds >= 2680 && this.addedMinutes === 0) {
        this.addedMinutes = clamp(Math.round(this.stoppageAccumSec / 30), 1, 4);
      }
      if (this.half === 2 && this.clockSeconds >= 5380 && this.addedMinutes === 0) {
        this.addedMinutes = clamp(Math.round(this.stoppageAccumSec / 30), 1, 5);
      }

      const half1End = 2700 + this.addedMinutes * 60;
      const half2End = 5400 + this.addedMinutes * 60;

      if (this.half === 1 && this.clockSeconds >= half1End) {
        this.clockSeconds = 2700;
        this.phase = 'HALFTIME';
        this.lastEventText = this.settings.language === 'ar' ? 'نهاية الشوط الأول' : 'Half-Time';
        this.commentator.say('HALFTIME');
        this.audio.playWhistle('double');
        this.emitSnapshot();
        return;
      }
      if (this.half === 2 && this.clockSeconds >= half2End) {
        this.clockSeconds = 5400;
        this.finishMatch();
        return;
      }
    } else if (
      this.phase === 'GOAL_CELEBRATION' ||
      this.phase === 'FREE_KICK' ||
      this.phase === 'PENALTY' ||
      this.phase === 'OFFSIDE'
    ) {
      this.stoppageAccumSec += dt * 16;
    }

    // Broadcast live room match sync over BroadcastChannel (Friend Match Host <-> Guest)
    if (this.matchContext === 'REMOTE_LAN' && this.lanChannel) {
      this.lanSyncAccum += dt;
      if (this.lanRole === 'GUEST' && this.lanSyncAccum >= 0.05) {
        this.lanSyncAccum = 0;
        const mv = this.readMoveVector();
        this.lanChannel.postMessage({
          type: 'GUEST_INPUT',
          payload: {
            mx: mv.x,
            mz: mv.z,
            sprint: this.isSprintHeld(),
            pass: this.isPassHeld(),
            shoot: this.isShootHeld(),
            through: this.isThroughHeld(),
          },
        });
      } else if (this.lanRole === 'HOST' && this.lanSyncAccum >= 0.08) {
        this.lanSyncAccum = 0;
        this.lanChannel.postMessage({
          type: 'HOST_STATE',
          payload: {
            homeScore: this.stats.homeScore,
            awayScore: this.stats.awayScore,
            clockSeconds: this.clockSeconds,
            ball: { x: this.ball.x, y: this.ball.y, z: this.ball.z },
            players: this.players.map((pl) => ({
              id: pl.id,
              x: pl.x,
              z: pl.z,
              yaw: pl.yaw,
            })),
          },
        });
      }
    }

    // Track possession stats
    if (this.phase === 'PLAYING' && this.ball.owner) {
      if (this.ball.owner.team === 'home') this.stats.homePossessionTicks++;
      else this.stats.awayPossessionTicks++;
    }

    // Decrement timers
    for (const p of this.players) {
      if (p.kickAnimTimer > 0) p.kickAnimTimer = Math.max(0, p.kickAnimTimer - dt);
      if (p.slideTimer > 0) p.slideTimer = Math.max(0, p.slideTimer - dt);
      if (p.skillTimer > 0) {
        p.skillTimer = Math.max(0, p.skillTimer - dt);
        if (p.skillTimer <= 0) p.skillType = 'NONE';
      }
      if (p.diveTimer > 0) p.diveTimer = Math.max(0, p.diveTimer - dt);
      if (p.stunTimer > 0) p.stunTimer = Math.max(0, p.stunTimer - dt);
      if (p.staggerTimer > 0) p.staggerTimer = Math.max(0, p.staggerTimer - dt);
      if (p.bicycleTimer > 0) p.bicycleTimer = Math.max(0, p.bicycleTimer - dt);
      if (p.touchCooldown > 0) p.touchCooldown = Math.max(0, p.touchCooldown - dt);
    }

    if (this.activeSkillTimer > 0) {
      this.activeSkillTimer = Math.max(0, this.activeSkillTimer - dt);
      if (this.activeSkillTimer <= 0) this.activeSkillLabel = '';
    }

    if (this.offsideLineTimer > 0) {
      this.offsideLineTimer = Math.max(0, this.offsideLineTimer - dt);
      if (this.offsideLineTimer <= 0) this.offsideLineMesh.visible = false;
    }

    if (this.counterAttackTimer > 0) {
      this.counterAttackTimer = Math.max(0, this.counterAttackTimer - dt);
      if (this.counterAttackTimer <= 0) this.counterAttackTeam = null;
    }

    // Pass lock countdown (keeps receiver sprinting eagerly toward the ball!)
    if (this.ball.passLockTimer > 0) {
      this.ball.passLockTimer = Math.max(0, this.ball.passLockTimer - dt);
      if (this.ball.passLockTimer <= 0) {
        this.ball.inFlightPass = false;
        this.ball.intendedReceiver = null;
      }
    }

    // Phase state handlers (Two-phase Team Walkout Entrance -> Aerial Kickoff!)
    if (this.phase === 'INTRO_CINEMATIC') {
      this.phaseTimer -= dt;
      const prog = clamp(1 - this.phaseTimer / this.introDuration, 0, 1);
      if (prog < 0.52) {
        // Phase A: Both teams stand lined up facing camera along midfield line
        for (const p of this.players) {
          p.vx = 0;
          p.vz = 0;
          p.yaw = lerpAngle(p.yaw, 0, dt * 6);
        }
      } else {
        // Phase B: Smoothly jog to kickoff formation positions
        for (const p of this.players) {
          const homeBaseX = p.homeNx * this.spec.halfL;
          const homeBaseZ = p.homeNz * this.spec.halfW;
          const goalX = p.team === 'home' ? Math.min(-2.2, homeBaseX) : Math.max(2.2, homeBaseX);
          const goalZ = homeBaseZ;
          const dx = goalX - p.x;
          const dz = goalZ - p.z;
          const d = Math.hypot(dx, dz);
          if (d > 0.35) {
            const spd = Math.min(9.5, d * 2.4);
            p.vx = (dx / d) * spd;
            p.vz = (dz / d) * spd;
            p.x += p.vx * dt;
            p.z += p.vz * dt;
            p.targetYaw = Math.atan2(p.vx, p.vz);
          } else {
            p.vx = 0;
            p.vz = 0;
            p.targetYaw = p.team === 'home' ? Math.PI / 2 : -Math.PI / 2;
          }
          p.yaw = lerpAngle(p.yaw, p.targetYaw, dt * 7);
        }
      }
      if (this.phaseTimer <= 0) {
        this.placeKickoffPositions('home');
        this.phase = 'KICKOFF';
        this.phaseTimer = 0.8;
        this.lastEventText = this.settings.language === 'ar' ? 'انطلاق الشوط الأول' : 'Kickoff — 1st Half';
        this.emitSnapshot();
      }
      return;
    }

    if (this.phase === 'KICKOFF') {
      this.phaseTimer -= dt;
      if (this.phaseTimer <= 0) {
        this.phase = 'PLAYING';
      }
      return;
    }

    if (this.phase === 'GOAL_CELEBRATION') {
      this.aimLine.visible = false;
      this.aimRing.visible = false;
      this.aimArrowHead.visible = false;
      this.receiverRing.visible = false;
      this.phaseTimer -= dt;
      this.stepBallPhysics(dt);
      this.updateGoalRipple(this.stadium?.goalHome, dt);
      this.updateGoalRipple(this.stadium?.goalAway, dt);
      // Scorer bursts toward corner flag / open touchline then performs signature celebration; teammates gather to celebrate!
      const scorer = this.lastScorerPlayer;
      const prog = clamp(1 - this.phaseTimer / this.celebrationDuration, 0, 1);
      const cornerX = (this.lastScorerTeam === 'home' ? 1 : -1) * (this.spec.halfL - 5.5);
      const cornerZ = this.ball.z >= 0 ? this.spec.halfW - 5.5 : -(this.spec.halfW - 5.5);
      const gatherX = scorer ? scorer.x : cornerX;
      const gatherZ = scorer ? scorer.z : cornerZ;
      for (const p of this.players) {
        if (p.team === this.lastScorerTeam && !p.isGK) {
          if (p === scorer) {
            const dx = cornerX - p.x;
            const dz = cornerZ - p.z;
            const d = Math.hypot(dx, dz);
            const isSlidingStyle =
              this.celebrationStyle === 'KNEE_SLIDE' || this.celebrationStyle === 'SLIDE_BOW';
            const runPhase = isSlidingStyle ? prog < 0.48 : prog < 0.62;
            if (d > 1.0 && runPhase) {
              const spd = isSlidingStyle ? 8.4 : 7.6;
              p.vx = (dx / d) * spd;
              p.vz = (dz / d) * spd;
              p.x += p.vx * dt;
              p.z += p.vz * dt;
              p.yaw = lerpAngle(p.yaw, Math.atan2(p.vx, p.vz), 1 - Math.exp(-10 * dt));
            } else {
              // Smooth deceleration preserving momentum during knee slides
              const slideDamp = isSlidingStyle ? Math.pow(0.94, dt * 60) : Math.pow(0.84, dt * 60);
              p.vx *= slideDamp;
              p.vz *= slideDamp;
              p.x += p.vx * dt;
              p.z += p.vz * dt;
              p.yaw = lerpAngle(p.yaw, Math.atan2(0, this.ball.z >= 0 ? 1 : -1), 1 - Math.exp(-6 * dt));
            }
          } else {
            const angle = (p.slotIndex / 6) * Math.PI * 2;
            const tx = gatherX + Math.cos(angle) * 2.2;
            const tz = gatherZ + Math.sin(angle) * 2.2;
            const dx = tx - p.x;
            const dz = tz - p.z;
            const d = Math.hypot(dx, dz);
            if (d > 0.75) {
              const spd = 7.2;
              p.vx = (dx / d) * spd;
              p.vz = (dz / d) * spd;
              p.x += p.vx * dt;
              p.z += p.vz * dt;
              p.yaw = lerpAngle(p.yaw, Math.atan2(dx, dz), dt * 8);
            } else {
              p.vx *= 0.82;
              p.vz *= 0.82;
              p.yaw = lerpAngle(p.yaw, Math.atan2(gatherX - p.x, gatherZ - p.z), dt * 8);
            }
          }
          p.animPhase += dt * 12;
        }
      }
      if (this.phaseTimer <= 0) {
        const conceding: TeamSide = this.lastScorerTeam === 'home' ? 'away' : 'home';
        this.placeKickoffPositions(conceding);
        this.phase = 'KICKOFF';
        this.phaseTimer = 1.1;
        this.audio.playWhistle('short');
        this.emitSnapshot();
      }
      return;
    }

    if (this.phase === 'THROW_IN') {
      this.stepThrowIn(dt, diff);
      return;
    }

    if (this.phase === 'CORNER' && this.setPieceTeam === 'home') {
      this.stepHumanCorner(dt);
      return;
    }

    if (this.phase === 'GOAL_KICK' || this.phase === 'CORNER' || this.phase === 'OFFSIDE' || this.phase === 'FREE_KICK' || this.phase === 'PENALTY') {
      this.stepRestartSetPiece(dt);
      return;
    }

    if (this.phase !== 'PLAYING') return;

    // Smart auto-switch when defending or when a pass is played to a home teammate
    if (this.virtualInput.switchQueued) {
      this.virtualInput.switchQueued = false;
      this.switchActivePlayer();
    } else if (!this.ball.owner || this.ball.owner.team !== 'home') {
      if (this.ball.intendedReceiver && this.ball.intendedReceiver.team === 'home') {
        this.activeHumanPlayer = this.ball.intendedReceiver;
      } else {
        this.autoSwitchToClosestDefender();
      }
    }

    // Handle active human controls (Player 1)
    this.handleHumanPlayer(dt, tempo);

    // Handle Player 2 controls in Local 2P / LAN Host Match
    const p2Active = this.matchContext === 'LOCAL_MP' || (this.matchContext === 'REMOTE_LAN' && this.lanRole === 'HOST');
    if (p2Active) {
      this.handlePlayer2Controls(dt, tempo);
    }

    // Handle AI teammates & opponents
    this.aiDecisionTimer -= dt;
    const runDecisions = this.aiDecisionTimer <= 0;
    if (runDecisions) this.aiDecisionTimer = diff.decisionCadence;

    for (const p of this.players) {
      if (p.sentOff) continue;
      if (p === this.activeHumanPlayer) continue;
      if (p2Active && p === this.awayHumanPlayer) continue;
      if (p.isGK) {
        this.stepGoalkeeperAI(p, dt, diff, tempo);
      } else {
        this.stepOutfieldAI(p, dt, diff, tempo, runDecisions);
      }
    }

    // Resolve player-to-player soft separation so athletes never overlap unnaturally
    this.resolvePlayerSeparation();

    // Update ball physics & interactions
    this.stepBallPhysics(dt);
    this.handleBallControlAndTackles(dt, diff);

    // Update goal net ripples & dynamic crowd excitement
    this.updateGoalRipple(this.stadium?.goalHome, dt);
    this.updateGoalRipple(this.stadium?.goalAway, dt);
    const danger = clamp((Math.abs(this.ball.x) / this.spec.halfL - 0.45) * 1.6, 0, 1);
    this.audio.setCrowdExcitement(danger);

    // Update aim guide lines
    this.updateAimGuides();
  }

  private handleHumanPlayer(dt: number, tempo: number): void {
    const p = this.activeHumanPlayer;
    if (!p) return;

    const mv = this.readMoveVector();
    const sprint = this.isSprintHeld() && p.stamina > 8;
    const hasBall = this.ball.owner === p;
    const passHeld = this.isPassHeld();
    const throughHeld = this.isThroughHeld();
    const shootHeld = this.isShootHeld();
    const crossHeld = this.isCrossHeld();

    // 8 Iconic Skill Moves burst (including direct Rainbow Flick via KeyR & 360° Roulette Spin)
    if (this.virtualInput.skillQueued || this.rainbowQueued) {
      const forceRainbow = this.rainbowQueued;
      this.virtualInput.skillQueued = false;
      this.rainbowQueued = false;
      if (hasBall && p.skillTimer <= 0 && p.stamina > 8) {
        type SkillName =
          | 'STEP_OVER'
          | 'DOUBLE_TOUCH'
          | 'ROULETTE'
          | 'ELASTICO'
          | 'RAINBOW_FLICK'
          | 'NUTMEG'
          | 'SOMBRERO'
          | 'HEEL_CHOP';
        const pool: SkillName[] = [
          'RAINBOW_FLICK',
          'ROULETTE',
          'DOUBLE_TOUCH',
          'ELASTICO',
          'STEP_OVER',
          'NUTMEG',
          'SOMBRERO',
          'HEEL_CHOP',
        ];
        const chosen: SkillName = forceRainbow ? 'RAINBOW_FLICK' : pool[this.skillCycleIndex % pool.length];
        this.skillCycleIndex++;

        p.skillType = chosen;
        p.skillTimer =
          chosen === 'ROULETTE'
            ? 0.44
            : chosen === 'RAINBOW_FLICK'
            ? 0.42
            : chosen === 'SOMBRERO'
            ? 0.38
            : 0.32;
        p.stamina = Math.max(0, p.stamina - (chosen === 'RAINBOW_FLICK' ? 4.5 : 3.2));

        const dirX = mv.mag > 0.1 ? mv.x : Math.sin(p.yaw);
        const dirZ = mv.mag > 0.1 ? mv.z : Math.cos(p.yaw);
        const sideSign = this.skillCycleIndex % 2 === 0 ? 1 : -1;
        const driBonus = (p.profile.attrs.dri / 99) * 3.4;
        const speedBoost = 9.3 + driBonus;

        if (chosen === 'RAINBOW_FLICK') {
          // True physical Rainbow Flick: pops the ball in a high arc OVER the defender into stride!
          p.vx = dirX * (speedBoost * 0.96);
          p.vz = dirZ * (speedBoost * 0.96);
          p.targetYaw = Math.atan2(dirX, dirZ);
          p.touchCooldown = 0.28;
          this.ball.owner = null;
          this.ball.x = p.x - dirX * 0.18;
          this.ball.z = p.z - dirZ * 0.18;
          this.ball.y = Math.max(BALL_RADIUS, 0.42);
          this.ball.vx = dirX * (speedBoost * 1.18);
          this.ball.vz = dirZ * (speedBoost * 1.18);
          this.ball.vy = 7.8;
          this.ball.topspin = -10;
          this.ball.spinX = dirZ * 18;
          this.ball.spinZ = -dirX * 18;
          this.ball.inFlightPass = true;
          this.ball.intendedReceiver = p;
          this.ball.passLockTimer = 0.34;
        } else if (chosen === 'SOMBRERO') {
          // Quick toe-lift flick upward past pressing markers
          p.vx = dirX * (speedBoost * 0.92);
          p.vz = dirZ * (speedBoost * 0.92);
          p.touchCooldown = 0.24;
          this.ball.owner = null;
          this.ball.y = Math.max(BALL_RADIUS, 0.35);
          this.ball.vx = dirX * (speedBoost * 1.05);
          this.ball.vz = dirZ * (speedBoost * 1.05);
          this.ball.vy = 6.2;
          this.ball.inFlightPass = true;
          this.ball.intendedReceiver = p;
          this.ball.passLockTimer = 0.28;
        } else if (chosen === 'ROULETTE') {
          // Smooth 360° Marseille Roulette spin burst
          p.vx = dirX * (speedBoost * 1.02);
          p.vz = dirZ * (speedBoost * 1.02);
        } else if (chosen === 'DOUBLE_TOUCH') {
          p.vx = (dirX * 0.94 - dirZ * 0.56 * sideSign) * speedBoost;
          p.vz = (dirZ * 0.94 + dirX * 0.56 * sideSign) * speedBoost;
        } else if (chosen === 'ELASTICO') {
          p.vx = (dirX * 0.9 + dirZ * 0.66 * sideSign) * (speedBoost + 0.9);
          p.vz = (dirZ * 0.9 - dirX * 0.66 * sideSign) * (speedBoost + 0.9);
        } else if (chosen === 'NUTMEG') {
          // Sharp low push-past right through defender's lane
          p.vx = dirX * (speedBoost * 1.12);
          p.vz = dirZ * (speedBoost * 1.12);
        } else if (chosen === 'HEEL_CHOP') {
          // Crisp 45° diagonal cutback feint
          p.vx = (dirX * 0.55 - dirZ * 0.85 * sideSign) * (speedBoost * 1.04);
          p.vz = (dirZ * 0.55 + dirX * 0.85 * sideSign) * (speedBoost * 1.04);
        } else {
          p.vx = (dirX * 0.84 - dirZ * 0.5 * sideSign) * speedBoost;
          p.vz = (dirZ * 0.84 + dirX * 0.5 * sideSign) * speedBoost;
        }

        const labelsAr: Record<SkillName, string> = {
          STEP_OVER: 'مراوغة ستب أوفر',
          DOUBLE_TOUCH: 'دبل تاتش',
          ROULETTE: 'دوران 360 روليت',
          ELASTICO: 'إيلاستيكو',
          RAINBOW_FLICK: 'ريمبو فليك',
          NUTMEG: 'كوبري',
          SOMBRERO: 'سومبريرو',
          HEEL_CHOP: 'كعب قاطع',
        };
        const labelsEn: Record<SkillName, string> = {
          STEP_OVER: 'STEP-OVER',
          DOUBLE_TOUCH: 'DOUBLE TOUCH',
          ROULETTE: '360° ROULETTE',
          ELASTICO: 'ELASTICO',
          RAINBOW_FLICK: 'RAINBOW FLICK',
          NUTMEG: 'NUTMEG',
          SOMBRERO: 'SOMBRERO',
          HEEL_CHOP: 'HEEL CHOP',
        };
        this.activeSkillLabel = this.settings.language === 'ar' ? labelsAr[chosen] : labelsEn[chosen];
        this.activeSkillTimer = 1.15;
        this.commentator.say('SKILL_MOVE', p.profile.nameAr);
        this.audio.playKick(chosen === 'RAINBOW_FLICK' ? 0.34 : 0.24);
      }
    }

    // Slide Tackle (when defending!)
    if (this.virtualInput.slideQueued) {
      this.virtualInput.slideQueued = false;
      if (!hasBall && p.slideTimer <= 0 && p.stamina > 12) {
        p.slideTimer = 0.34;
        p.stamina = Math.max(0, p.stamina - 6);
        const dx = this.ball.x - p.x;
        const dz = this.ball.z - p.z;
        const dist = Math.hypot(dx, dz) || 1;
        const dirX = mv.mag > 0.25 ? mv.x : dx / dist;
        const dirZ = mv.mag > 0.25 ? mv.z : dz / dist;
        p.vx = dirX * 12.2 * tempo;
        p.vz = dirZ * 12.2 * tempo;
        p.targetYaw = Math.atan2(dirX, dirZ);
        this.audio.playTackle();
      }
    }

    // Active charging logic when human holds ball OR is the locked pass receiver about to meet it
    const isReceiving = this.ball.intendedReceiver === p && this.ball.inFlightPass;
    const canAct = hasBall || (isReceiving && Math.hypot(this.ball.x - p.x, this.ball.z - p.z) < 5.5);

    if (canAct) {
      // SHOOT charging
      if (shootHeld) {
        if (this.chargeType !== 'SHOT') {
          this.chargeType = 'SHOT';
          this.chargePower = 0.14;
        } else {
          this.chargePower = clamp(this.chargePower + dt * 1.15, 0.14, 1.0);
        }
      } else if (this.prevShootHeld && this.chargeType === 'SHOT') {
        this.executeShot(p, this.chargePower, mv);
        this.chargeType = 'NONE';
        this.chargePower = 0;
      }

      // PASS charging
      if (!shootHeld && passHeld) {
        if (this.chargeType !== 'PASS') {
          this.chargeType = 'PASS';
          this.chargePower = 0.20;
        } else {
          this.chargePower = clamp(this.chargePower + dt * 1.05, 0.20, 1.0);
        }
      } else if (this.prevPassHeld && this.chargeType === 'PASS') {
        this.executePass(p, this.chargePower, mv, false, false);
        this.chargeType = 'NONE';
        this.chargePower = 0;
      }

      // THROUGH PASS charging
      if (!shootHeld && !passHeld && throughHeld) {
        if (this.chargeType !== 'THROUGH') {
          this.chargeType = 'THROUGH';
          this.chargePower = 0.24;
        } else {
          this.chargePower = clamp(this.chargePower + dt * 1.05, 0.24, 1.0);
        }
      } else if (this.prevThroughHeld && this.chargeType === 'THROUGH') {
        this.executePass(p, this.chargePower, mv, true, false);
        this.chargeType = 'NONE';
        this.chargePower = 0;
      }

      // CROSS / LOB charging
      if (!shootHeld && !passHeld && !throughHeld && crossHeld) {
        if (this.chargeType !== 'CROSS') {
          this.chargeType = 'CROSS';
          this.chargePower = 0.30;
        } else {
          this.chargePower = clamp(this.chargePower + dt * 1.0, 0.30, 1.0);
        }
      } else if (this.prevCrossHeld && this.chargeType === 'CROSS') {
        this.executePass(p, this.chargePower, mv, false, true);
        this.chargeType = 'NONE';
        this.chargePower = 0;
      }
    } else if (this.chargeType !== 'THROW') {
      this.chargeType = 'NONE';
      this.chargePower = 0;
    }

    this.prevPassHeld = passHeld;
    this.prevThroughHeld = throughHeld;
    this.prevShootHeld = shootHeld;
    this.prevCrossHeld = crossHeld;

    // Movement calculation
    if (p.slideTimer > 0) {
      p.vx *= 0.94;
      p.vz *= 0.94;
    } else if (p.stunTimer <= 0) {
      const pacFactor = 0.8 + (p.profile.attrs.pac / 99) * 0.34;
      const staFactor = 0.84 + (p.stamina / 100) * 0.16;
      const dribbleDrag = hasBall ? 0.86 + (p.profile.attrs.dri / 99) * 0.08 : 1.0;
      const maxSpeed = (sprint ? 10.4 : 7.5) * pacFactor * staFactor * dribbleDrag * tempo;

      let desireX = mv.x;
      let desireZ = mv.z;
      let desireMag = mv.mag;

      // Defensive press assist when holding Press without ball
      if (!hasBall && this.isPressHeld() && mv.mag < 0.15) {
        const tx = this.ball.x - p.x;
        const tz = this.ball.z - p.z;
        const d = Math.hypot(tx, tz) || 1;
        desireX = tx / d;
        desireZ = tz / d;
        desireMag = 1;
      }

      // Smart receiver magnetic approach assist when ball is passed straight to this player!
      if (isReceiving && !hasBall) {
        const pred = this.predictBallIntercept(p);
        const tx = pred.x - p.x;
        const tz = pred.z - p.z;
        const d = Math.hypot(tx, tz);
        if (d > 0.3) {
          const autoWeight = mv.mag < 0.25 ? 1.0 : 0.45;
          desireX = desireX * (1 - autoWeight) + (tx / d) * autoWeight;
          desireZ = desireZ * (1 - autoWeight) + (tz / d) * autoWeight;
          const dl = Math.hypot(desireX, desireZ) || 1;
          desireX /= dl;
          desireZ /= dl;
          desireMag = Math.max(desireMag, 0.95);
        }
      }

      const targetVx = desireX * maxSpeed * desireMag;
      const targetVz = desireZ * maxSpeed * desireMag;
      // Ultra-smooth 360° frame-rate-independent acceleration & responsive cutting
      const accelRate = 9.8 + (p.profile.attrs.acc / 99) * 9.2;
      const accelBlend = 1 - Math.exp(-accelRate * dt);
      p.vx = THREE.MathUtils.lerp(p.vx, targetVx, accelBlend);
      p.vz = THREE.MathUtils.lerp(p.vz, targetVz, accelBlend);

      if (Math.hypot(p.vx, p.vz) > 0.34) {
        p.targetYaw = Math.atan2(p.vx, p.vz);
      }

      if (sprint && mv.mag > 0.3) {
        const staDrain = 5.2 - (p.profile.attrs.sta / 99) * 2.2;
        p.stamina = Math.max(0, p.stamina - staDrain * dt);
      } else {
        p.stamina = Math.min(100, p.stamina + 3.4 * dt);
      }
    }

    p.x += p.vx * dt;
    p.z += p.vz * dt;
    this.clampPlayerBounds(p);
    p.yaw = lerpAngle(p.yaw, p.targetYaw, 1 - Math.exp(-13.5 * dt));

    // Update overhead power sprite
    if (this.chargeType !== 'NONE') {
      p.rig.powerSprite.visible = true;
      drawPowerBar(p.rig.powerCanvasCtx, p.rig.powerTexture, this.chargePower, this.chargeType);
    } else {
      p.rig.powerSprite.visible = false;
    }
  }

  /** Local 2-Player or LAN Host-synced Player 2 (Away Team) */
  private handlePlayer2Controls(dt: number, tempo: number): void {
    const awayOutfield = this.players.filter((pl) => pl.team === 'away' && !pl.isGK);
    if (awayOutfield.length === 0) return;

    if (this.ball.owner?.team === 'away' && !this.ball.owner.isGK) {
      this.awayHumanPlayer = this.ball.owner;
    } else if (!this.awayHumanPlayer || !awayOutfield.includes(this.awayHumanPlayer)) {
      this.awayHumanPlayer = awayOutfield.sort(
        (a, b) => Math.hypot(a.x - this.ball.x, a.z - this.ball.z) - Math.hypot(b.x - this.ball.x, b.z - this.ball.z),
      )[0];
    } else {
      const closest = [...awayOutfield].sort(
        (a, b) => Math.hypot(a.x - this.ball.x, a.z - this.ball.z) - Math.hypot(b.x - this.ball.x, b.z - this.ball.z),
      )[0];
      if (Math.hypot(closest.x - this.ball.x, closest.z - this.ball.z) + 2.5 < Math.hypot(this.awayHumanPlayer.x - this.ball.x, this.awayHumanPlayer.z - this.ball.z)) {
        this.awayHumanPlayer = closest;
      }
    }

    const p2 = this.awayHumanPlayer;
    if (!p2) return;

    const mv = this.readP2MoveVector();
    const isRemote = this.matchContext === 'REMOTE_LAN' && Boolean(this.remoteGuestInput);
    const sprint = isRemote ? Boolean(this.remoteGuestInput?.sprint) : this.keys.has('ShiftRight');
    const pass = isRemote ? Boolean(this.remoteGuestInput?.pass) : this.keys.has('Numpad1') || this.keys.has('Comma');
    const shoot = isRemote ? Boolean(this.remoteGuestInput?.shoot) : this.keys.has('Enter') || this.keys.has('Numpad2') || this.keys.has('Period');
    const through = isRemote ? Boolean(this.remoteGuestInput?.through) : this.keys.has('Numpad3') || this.keys.has('Slash');

    if (this.ball.owner === p2) {
      if (this.p2PrevShoot && !shoot) this.executeShot(p2, 0.68, mv);
      else if (this.p2PrevPass && !pass) this.executePass(p2, 0.52, mv, false, false);
      else if (this.p2PrevThrough && !through) this.executePass(p2, 0.58, mv, true, false);
    }
    this.p2PrevPass = pass;
    this.p2PrevShoot = shoot;
    this.p2PrevThrough = through;

    if (p2.stunTimer <= 0 && p2.slideTimer <= 0) {
      const pacFactor = 0.8 + (p2.profile.attrs.pac / 99) * 0.34;
      const spd = (sprint ? 10.4 : 7.5) * pacFactor * tempo;
      const blend = 1 - Math.exp(-12.5 * dt);
      p2.vx = THREE.MathUtils.lerp(p2.vx, mv.x * spd * mv.mag, blend);
      p2.vz = THREE.MathUtils.lerp(p2.vz, mv.z * spd * mv.mag, blend);
      if (Math.hypot(p2.vx, p2.vz) > 0.36) p2.targetYaw = Math.atan2(p2.vx, p2.vz);
    }
    p2.x += p2.vx * dt;
    p2.z += p2.vz * dt;
    this.clampPlayerBounds(p2);
    p2.yaw = lerpAngle(p2.yaw, p2.targetYaw, 1 - Math.exp(-13.5 * dt));
  }

  private predictBallIntercept(p: SimPlayer): { x: number; z: number } {
    const speed = Math.hypot(this.ball.vx, this.ball.vz);
    if (speed < 1.2) return { x: this.ball.x, z: this.ball.z };
    const dist = Math.hypot(this.ball.x - p.x, this.ball.z - p.z);
    const playerMax = 8.8 + (p.profile.attrs.pac / 99) * 2.6;
    // Estimate optimal meet time balancing ball speed & player closing speed
    const t = clamp(dist / Math.max(6.5, speed * 0.65 + playerMax * 0.75), 0.08, 1.15);
    // Approximate turf/air deceleration factor
    const dragFactor = this.ball.y > BALL_RADIUS + 0.2 ? 0.86 : 0.72;
    return {
      x: clamp(this.ball.x + this.ball.vx * t * dragFactor, -this.spec.halfL + 0.8, this.spec.halfL - 0.8),
      z: clamp(this.ball.z + this.ball.vz * t * dragFactor, -this.spec.halfW + 0.8, this.spec.halfW - 0.8),
    };
  }

  /** Smart Directional Analog-first teammate pass target selection */
  private findPassTarget(
    passer: SimPlayer,
    mv: { x: number; z: number; mag: number },
    isThrough: boolean,
  ): { target: SimPlayer | null; risk: 'OPEN' | 'CONTESTED' | 'BLOCKED'; aimX: number; aimZ: number } {
    const teammates = this.players.filter((pl) => pl.team === passer.team && pl !== passer && !pl.isGK);
    if (teammates.length === 0) {
      return { target: null, risk: 'OPEN', aimX: passer.x + Math.sin(passer.yaw) * 10, aimZ: passer.z + Math.cos(passer.yaw) * 10 };
    }

    const useAim = mv.mag > 0.16;
    const dirX = useAim ? mv.x : Math.sin(passer.yaw);
    const dirZ = useAim ? mv.z : Math.cos(passer.yaw);
    const attackDir = passer.team === 'home' ? 1 : -1;

    let best: SimPlayer | null = null;
    let bestScore = -Infinity;

    for (const mate of teammates) {
      const dx = mate.x - passer.x;
      const dz = mate.z - passer.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 2.2 || dist > (this.spec.mode === '11v11' ? 52 : 34)) continue;
      const dot = (dx / dist) * dirX + (dz / dist) * dirZ;

      // Directional cone priority — never accidentally pick a teammate behind you when aiming forward!
      const coneStrict = this.settings.passAssist === 'MANUAL' ? 0.45 : this.settings.passAssist === 'BALANCED' ? 0.18 : -0.15;
      if (useAim && dot < coneStrict) continue;

      let score = dot * 42 - dist * 0.42 + (dx * attackDir > 0 ? 5.5 : 0);
      if (isThrough && dx * attackDir > 2) score += 9;
      if (score > bestScore) {
        bestScore = score;
        best = mate;
      }
    }

    if (!best) {
      // Fallback: closest teammate in general forward hemisphere
      best = teammates.sort((a, b) => {
        const da = Math.hypot(a.x - passer.x, a.z - passer.z);
        const db = Math.hypot(b.x - passer.x, b.z - passer.z);
        return da - db;
      })[0];
    }

    // Lead target cleanly into open forward space for Through Pass, angled away from nearest defender!
    const opponentsForLead = this.players.filter((pl) => pl.team !== passer.team && !pl.isGK);
    let aimX: number;
    let aimZ: number;
    if (isThrough) {
      let nearestDef: SimPlayer | null = null;
      let nearestDefD = Infinity;
      for (const opp of opponentsForLead) {
        const od = Math.hypot(opp.x - best.x, opp.z - best.z);
        if (od < nearestDefD) {
          nearestDefD = od;
          nearestDef = opp;
        }
      }
      const leadDist = 7.6 + clamp(Math.hypot(best.vx, best.vz) * 0.35, 0, 4.0);
      const evadeZ = nearestDef && nearestDefD < 7.5 ? -Math.sign(nearestDef.z - best.z || 1) * 2.4 : 0;
      aimX = clamp(best.x + best.vx * 0.52 + attackDir * leadDist, -this.spec.halfL + 2.5, this.spec.halfL - 2.5);
      aimZ = clamp(best.z + best.vz * 0.45 + evadeZ, -this.spec.halfW + 2.0, this.spec.halfW - 2.0);
    } else {
      aimX = clamp(best.x + best.vx * 0.36 + attackDir * 0.55, -this.spec.halfL + 1.5, this.spec.halfL - 1.5);
      aimZ = clamp(best.z + best.vz * 0.36, -this.spec.halfW + 1.5, this.spec.halfW - 1.5);
    }

    // Check interception risk along pass lane
    const opponents = this.players.filter((pl) => pl.team !== passer.team);
    let minLaneDist = 999;
    const lx = aimX - passer.x;
    const lz = aimZ - passer.z;
    const lLen2 = lx * lx + lz * lz || 1;
    for (const opp of opponents) {
      const t = clamp(((opp.x - passer.x) * lx + (opp.z - passer.z) * lz) / lLen2, 0.1, 0.95);
      const px = passer.x + lx * t;
      const pz = passer.z + lz * t;
      const d = Math.hypot(opp.x - px, opp.z - pz);
      if (d < minLaneDist) minLaneDist = d;
    }

    const risk = minLaneDist < 1.8 ? 'BLOCKED' : minLaneDist < 3.4 ? 'CONTESTED' : 'OPEN';
    return { target: best, risk, aimX, aimZ };
  }

  private executePass(
    passer: SimPlayer,
    power: number,
    mv: { x: number; z: number; mag: number },
    isThrough: boolean,
    isCross: boolean,
  ): void {
    const res = this.findPassTarget(passer, mv, isThrough);
    const dx = res.aimX - this.ball.x;
    const dz = res.aimZ - this.ball.z;
    const dist = Math.hypot(dx, dz) || 1;
    const dirX = dx / dist;
    const dirZ = dz / dist;

    const tuning = getActivePatchTuning();
    const coach = passer.team === 'home' ? getCoachById(this.settings.coachId) : getCoachById('coach_highpress');
    const isLongPass = isCross || dist > 25;
    const pasFactor = (0.90 + (passer.profile.attrs.pas / 99) * 0.26) * coach.passSpeedBonus;
    const baseSpeed = isCross
      ? (21 + power * 14) * tuning.longPassSpeedMultiplier
      : isThrough
      ? clamp((19 + dist * 0.35 + power * 13) * tuning.passSpeedMultiplier, 19, 36)
      : isLongPass
      ? clamp((15 + dist * 0.48 + power * 11) * tuning.longPassSpeedMultiplier, 18, 36)
      : clamp((14 + dist * 0.46 + power * 11) * tuning.passSpeedMultiplier, 15, 34);

    const spread = (1 - passer.profile.attrs.pas / 100) * (isThrough ? 0.055 : 0.08);
    const angle = Math.atan2(dirZ, dirX) + (Math.random() - 0.5) * spread;

    this.ball.owner = null;
    this.ball.lastTouchTeam = passer.team;
    this.ball.lastTouchPlayer = passer;
    this.ball.vx = Math.cos(angle) * baseSpeed * pasFactor;
    this.ball.vz = Math.sin(angle) * baseSpeed * pasFactor;
    this.ball.vy = isCross
      ? 7.2 + power * 4.2
      : isThrough
      ? 0.85 + power * 1.35
      : isLongPass
      ? 3.8 + power * 3.0
      : 0.32 + power * 0.72;
    this.ball.spinY = isCross ? (passer.profile.preferredFoot === 'L' ? 4.8 : -4.8) : 0;
    this.ball.topspin = isLongPass ? 1.8 : 0.6;
    this.ball.inFlightPass = true;
    this.ball.intendedReceiver = res.target;
    this.ball.passLockTimer = 2.6;

    // Capture full Law 11 Offside Snapshot at the exact instant the ball is kicked
    this.lastOffsideSnapshot = captureOffsideSnapshot(
      passer.team,
      passer.id,
      this.ball.x,
      'OPEN_PLAY',
      this.players.map((pl) => ({ id: pl.id, team: pl.team, x: pl.x, z: pl.z, isGK: pl.isGK })),
    );
    if (this.settings.showOffsideLine && Math.abs(this.lastOffsideSnapshot.offsideLineX) < this.spec.halfL) {
      this.offsideLineMesh.position.x = this.lastOffsideSnapshot.offsideLineX;
      this.offsideLineMesh.visible = true;
      this.offsideLineTimer = 1.6;
    }

    passer.kickAnimTimer = 0.21;
    passer.touchCooldown = 0.22;
    passer.targetYaw = Math.atan2(dirX, dirZ);
    this.audio.playKick(0.32 + power * 0.3);
    this.commentator.say(isLongPass ? 'LONG_PASS' : 'PASS', passer.profile.nameAr);

    if (passer.team === 'home') {
      this.stats.homePasses++;
      // Auto-switch immediately to the pass receiver so they sprint to meet the ball!
      if (res.target) {
        this.activeHumanPlayer = res.target;
      }
    } else {
      this.stats.awayPasses++;
    }
  }

  /** Power-charged realistic shooting scaled dynamically by hold duration, SHO, CUR, balance & aim */
  private executeShot(shooter: SimPlayer, power: number, mv: { x: number; z: number; mag: number }): void {
    const goalX = shooter.team === 'home' ? this.spec.halfL : -this.spec.halfL;
    const dxToGoal = goalX - this.ball.x;
    const baseAngle = Math.atan2(-this.ball.z, dxToGoal);

    // Subtle analog vertical aiming toward left/right corner of the goal
    const aimOffsetZ = mv.mag > 0.12 ? clamp(mv.z, -1, 1) * (this.spec.goalWidth * 0.44) : (Math.random() - 0.5) * 2.2;
    const targetZ = aimOffsetZ;
    const tx = goalX - this.ball.x;
    const tz = targetZ - this.ball.z;
    const tDist = Math.hypot(tx, tz) || 1;
    let dirX = tx / tDist;
    let dirZ = tz / tDist;

    // Slight manual blend if player steers heavily away from goal
    if (mv.mag > 0.2 && mv.x * (shooter.team === 'home' ? 1 : -1) > 0.15) {
      dirX = THREE.MathUtils.lerp(dirX, mv.x, 0.22);
      dirZ = THREE.MathUtils.lerp(dirZ, mv.z, 0.28);
      const l = Math.hypot(dirX, dirZ) || 1;
      dirX /= l;
      dirZ /= l;
    }

    const tuning = getActivePatchTuning();
    const distGoal = Math.hypot(goalX - this.ball.x, this.ball.z);
    const isLongShot = distGoal > 22;
    const shoStat = shooter.profile.attrs.sho / 99;
    const curStat = shooter.profile.attrs.cur / 99;
    const overcharge = Math.max(0, power - 0.84) / 0.16; // 0..1 risk only when heavily maxed out

    // Power Shot mechanic! Charging above 0.74 unleashes a thunderbolt dipping strike
    const isPowerShot = power > 0.74;
    const powerShotBonus = isPowerShot ? 1.14 : 1.0;

    // Power-scaled speed boosted by patch tuning, long-range rocket bonus & Power Shot!
    const longBonus = isLongShot ? tuning.longRangeShotBonus : 1;
    const speed = (20.5 + power * 23.0) * (0.90 + shoStat * 0.24) * tuning.shotPowerMultiplier * longBonus * powerShotBonus;

    // Realistic smooth monotonically rising loft: low ground skimmer -> rising mid strike -> rocket -> high sky shot as power increases!
    const clampedP = clamp(power, 0, 1);
    const loft = 0.9 + Math.pow(clampedP, 1.38) * 11.0 + (isLongShot ? 0.65 * (1 - clampedP) : 0);

    // Dispersion scales with overcharge and lower SHO stat
    const dispersion = (1 - shoStat) * 0.068 + overcharge * 0.048;
    const finalAngle = Math.atan2(dirZ, dirX) + (Math.random() - 0.5) * dispersion;

    // Magnus curl spin (sideways) + fierce dipping topspin on Power Shots & long-range drives
    const footCurve = shooter.profile.preferredFoot === 'L' ? 1 : -1;
    this.ball.spinY = footCurve * (2.8 + power * 6.0) * curStat;
    this.ball.topspin = isPowerShot
      ? 7.2 * shoStat
      : isLongShot || (power > 0.68 && shooter.profile.skills.includes('DIPPING_SHOT'))
      ? 5.6 * shoStat
      : power < 0.35
      ? -2.0
      : 2.6 + power * 2.0;

    this.ball.owner = null;
    this.ball.lastTouchTeam = shooter.team;
    this.ball.lastTouchPlayer = shooter;
    this.ball.lastShotBy = shooter;
    this.ball.inFlightPass = false;
    this.ball.intendedReceiver = null;
    this.ball.vx = Math.cos(finalAngle) * speed;
    this.ball.vz = Math.sin(finalAngle) * speed;
    this.ball.vy = loft;

    const isAcrobatic =
      this.ball.y > 0.65 && Math.abs(this.ball.x) > this.spec.halfL - this.spec.penAreaLength - 4;
    if (isAcrobatic) {
      shooter.bicycleTimer = 0.42;
      this.ball.vy = Math.max(this.ball.vy, 3.6);
      this.commentator.say('ACROBATIC', shooter.profile.nameAr);
    } else if (isPowerShot) {
      this.activeSkillLabel = this.settings.language === 'ar' ? 'باور شوت!' : 'POWER SHOT!';
      this.activeSkillTimer = 0.95;
      this.commentator.say('POWER_SHOT', shooter.profile.nameAr);
    } else if (isLongShot) {
      this.commentator.say('LONG_SHOT', shooter.profile.nameAr);
    } else {
      this.commentator.say('SHOT', shooter.profile.nameAr);
    }

    shooter.kickAnimTimer = 0.25;
    shooter.touchCooldown = 0.26;
    shooter.targetYaw = Math.atan2(Math.cos(finalAngle), Math.sin(finalAngle));
    this.goalShake = Math.max(this.goalShake, isPowerShot ? 0.48 : power * 0.28);

    const kmh = Math.round(Math.hypot(this.ball.vx, this.ball.vy * 0.5, this.ball.vz) * 3.6);
    this.lastShotKmh = kmh;
    this.audio.playKick(isPowerShot ? 1.0 : clamp(0.45 + power * 0.55, 0.45, 0.95));
    this.audio.setCrowdExcitement(isPowerShot ? 0.96 : 0.85);

    if (shooter.team === 'home') {
      this.stats.homeShots++;
      if (Math.abs(targetZ) <= this.spec.goalWidth * 0.55) this.stats.homeOnTarget++;
    } else {
      this.stats.awayShots++;
      if (Math.abs(targetZ) <= this.spec.goalWidth * 0.55) this.stats.awayOnTarget++;
    }

    // Keep unused variable warning clear
    void baseAngle;
  }

  /** Complete Throw-in System (رمية التماس) for both Human and AI teams */
  private triggerThrowIn(awardedTeam: TeamSide, x: number, zSide: 1 | -1): void {
    const spotX = clamp(x, -this.spec.halfL + 2.2, this.spec.halfL - 2.2);
    const spotZ = zSide * (this.spec.halfW + 0.42);

    this.phase = 'THROW_IN';
    this.setPieceTeam = awardedTeam;
    this.setPieceSpot = { x: spotX, z: spotZ };
    this.ball.owner = null;
    this.ball.inFlightPass = false;
    this.ball.intendedReceiver = null;
    this.ball.vx = 0;
    this.ball.vy = 0;
    this.ball.vz = 0;
    this.chargeType = 'NONE';
    this.chargePower = 0;

    if (awardedTeam === 'home') this.stats.homeThrowIns++;
    else this.stats.awayThrowIns++;

    // Choose nearest outfield player of awardedTeam as thrower
    const candidates = this.players.filter((p) => p.team === awardedTeam && !p.isGK);
    candidates.sort((a, b) => Math.hypot(a.x - spotX, a.z - spotZ) - Math.hypot(b.x - spotX, b.z - spotZ));
    const thrower = candidates[0] ?? this.players[0];
    this.setPieceThrower = thrower;

    thrower.x = spotX;
    thrower.z = spotZ;
    thrower.vx = 0;
    thrower.vz = 0;
    // Face inward toward the center of the pitch
    thrower.yaw = zSide > 0 ? Math.PI : 0;
    thrower.targetYaw = thrower.yaw;

    if (awardedTeam === 'home') {
      this.activeHumanPlayer = thrower;
      this.lastEventText = this.settings.language === 'ar' ? 'رمية تماس لفريقك' : 'Throw-in — Your Ball';
    } else {
      this.aiSetPieceDelay = 1.05;
      this.lastEventText = this.settings.language === 'ar' ? 'رمية تماس للخصم' : 'Throw-in — Opponent';
    }

    // Place ball cleanly overhead in thrower's hands
    this.ball.x = thrower.x;
    this.ball.y = 2.08;
    this.ball.z = thrower.z;

    // Move teammates closer to offer realistic short throw-in options, push defenders back
    const teammates = candidates.slice(1, 3);
    teammates.forEach((mate, idx) => {
      const tx = clamp(spotX + (idx === 0 ? (awardedTeam === 'home' ? 6 : -6) : (awardedTeam === 'home' ? -5 : 5)), -this.spec.halfL + 4, this.spec.halfL - 4);
      const tz = zSide * (this.spec.halfW - 6.5 - idx * 3.5);
      mate.x = tx;
      mate.z = tz;
      mate.vx = 0;
      mate.vz = 0;
      mate.targetYaw = Math.atan2(spotX - mate.x, spotZ - mate.z);
    });

    this.players
      .filter((p) => p.team !== awardedTeam && !p.isGK)
      .forEach((opp) => {
        const d = Math.hypot(opp.x - spotX, opp.z - spotZ);
        if (d < 5.0) {
          const pushZ = -zSide;
          opp.z = spotZ + pushZ * 5.2;
        }
      });

    this.commentator.say('THROW_IN');
    this.audio.playWhistle('short');
    this.emitSnapshot();
  }

  private stepThrowIn(dt: number, diff: DifficultyParams): void {
    const thrower = this.setPieceThrower;
    if (!thrower) {
      this.phase = 'PLAYING';
      return;
    }

    const zSide: 1 | -1 = this.setPieceSpot.z >= 0 ? 1 : -1;
    // Keep thrower posed at touchline holding ball overhead
    thrower.x = this.setPieceSpot.x;
    thrower.z = this.setPieceSpot.z;
    this.ball.x = thrower.x + Math.sin(thrower.yaw) * 0.25;
    this.ball.y = 2.08;
    this.ball.z = thrower.z + Math.cos(thrower.yaw) * 0.25;

    if (this.setPieceTeam === 'home') {
      const mv = this.readMoveVector();
      if (mv.mag > 0.15) {
        // Clamp throw direction so player can only throw inward into the pitch!
        const inwardZ = zSide > 0 ? Math.min(-0.18, mv.z) : Math.max(0.18, mv.z);
        thrower.targetYaw = Math.atan2(mv.x, inwardZ);
        thrower.yaw = lerpAngle(thrower.yaw, thrower.targetYaw, dt * 10);
      }

      const throwBtn = this.isPassHeld() || this.isThroughHeld() || this.isShootHeld() || this.isCrossHeld();
      if (throwBtn) {
        this.chargeType = 'THROW';
        this.chargePower = clamp(this.chargePower + dt * 1.15, 0.2, 1.0);
        thrower.rig.powerSprite.visible = true;
        drawPowerBar(thrower.rig.powerCanvasCtx, thrower.rig.powerTexture, this.chargePower, 'THROW');
      } else if (this.chargeType === 'THROW') {
        thrower.rig.powerSprite.visible = false;
        this.executeThrowInRelease(thrower, this.chargePower);
      }
      this.updateThrowInAimGuide(thrower, Math.max(0.35, this.chargePower));
    } else {
      this.aiSetPieceDelay -= dt;
      if (this.aiSetPieceDelay <= 0) {
        const mates = this.players.filter((p) => p.team === 'away' && p !== thrower && !p.isGK);
        mates.sort((a, b) => Math.hypot(a.x - thrower.x, a.z - thrower.z) - Math.hypot(b.x - thrower.x, b.z - thrower.z));
        const pick = mates[0];
        if (pick) {
          thrower.yaw = Math.atan2(pick.x - thrower.x, pick.z - thrower.z);
        }
        this.executeThrowInRelease(thrower, 0.45 + diff.passAccuracy * 0.25);
      }
      this.aimLine.visible = false;
      this.aimRing.visible = false;
    }
  }

  private executeThrowInRelease(thrower: SimPlayer, power: number): void {
    const hasLongThrow = thrower.profile.skills.includes('LONG_THROW');
    const dirX = Math.sin(thrower.yaw);
    const dirZ = Math.cos(thrower.yaw);
    const speed = (10.5 + power * 10.5) * (hasLongThrow ? 1.28 : 1.0);

    this.ball.x = thrower.x + dirX * 0.65;
    this.ball.y = 1.95;
    this.ball.z = thrower.z + dirZ * 0.65;
    this.ball.vx = dirX * speed;
    this.ball.vz = dirZ * speed;
    this.ball.vy = 3.2 + power * 3.8;
    this.ball.owner = null;
    this.ball.lastTouchTeam = thrower.team;
    this.ball.lastTouchPlayer = thrower;

    // Pick closest teammate along throw trajectory so they sprint to meet the ball!
    const mates = this.players.filter((p) => p.team === thrower.team && p !== thrower);
    let bestMate: SimPlayer | null = null;
    let bestScore = -Infinity;
    for (const m of mates) {
      const dx = m.x - thrower.x;
      const dz = m.z - thrower.z;
      const d = Math.hypot(dx, dz) || 1;
      const dot = (dx / d) * dirX + (dz / d) * dirZ;
      const sc = dot * 25 - d * 0.4;
      if (sc > bestScore) {
        bestScore = sc;
        bestMate = m;
      }
    }
    this.ball.inFlightPass = true;
    this.ball.intendedReceiver = bestMate;
    this.ball.passLockTimer = 2.0;
    // Law 11 exemption: NO offside on throw-ins
    this.lastOffsideSnapshot = captureOffsideSnapshot(thrower.team, thrower.id, this.ball.x, 'THROW_IN', []);

    if (thrower.team === 'home' && bestMate) {
      this.activeHumanPlayer = bestMate;
    }

    thrower.kickAnimTimer = 0.25;
    thrower.touchCooldown = 0.55;
    this.chargeType = 'NONE';
    this.chargePower = 0;
    this.setPieceTeam = null;
    this.setPieceThrower = null;
    this.aimLine.visible = false;
    this.aimRing.visible = false;
    this.phase = 'PLAYING';
    this.audio.playKick(0.28 + power * 0.2);
    this.emitSnapshot();
  }

  private triggerEndlineRestart(type: 'GOAL_KICK' | 'CORNER', awardedTeam: TeamSide, sideX: 1 | -1, zSide: 1 | -1): void {
    this.phase = type;
    this.setPieceTeam = awardedTeam;
    this.phaseTimer = 0.62;
    this.ball.owner = null;
    this.ball.vx = 0;
    this.ball.vy = 0;
    this.ball.vz = 0;
    this.ball.inFlightPass = false;
    this.ball.intendedReceiver = null;

    if (type === 'GOAL_KICK') {
      this.setPieceSpot = {
        x: sideX * (this.spec.halfL - this.spec.goalAreaLength + 0.4),
        z: zSide * 2.2,
      };
      this.lastEventText =
        this.settings.language === 'ar'
          ? awardedTeam === 'home'
            ? 'ركلة مرمى لك'
            : 'ركلة مرمى للخصم'
          : awardedTeam === 'home'
          ? 'Goal Kick — Your Ball'
          : 'Goal Kick';
    } else {
      this.setPieceSpot = {
        x: sideX * (this.spec.halfL - 0.6),
        z: zSide * (this.spec.halfW - 0.6),
      };
      // Proper corner setup: position taker at the flag & crowd tall attackers + markers inside the box
      const attackers = this.players
        .filter((pl) => pl.team === awardedTeam && !pl.isGK)
        .sort((a, b) => b.profile.attrs.pas - a.profile.attrs.pas);
      const taker = attackers[0];
      if (taker) {
        taker.x = this.setPieceSpot.x - sideX * 0.45;
        taker.z = this.setPieceSpot.z - zSide * 0.45;
        taker.vx = 0;
        taker.vz = 0;
        taker.yaw = Math.atan2(-taker.x, -taker.z);
        this.setPieceThrower = taker;
        if (awardedTeam === 'home') this.activeHumanPlayer = taker;
      }
      const boxTargets = this.players
        .filter((pl) => pl.team === awardedTeam && !pl.isGK && pl !== taker)
        .sort((a, b) => b.profile.heightCm - a.profile.heightCm)
        .slice(0, 3);
      const defenders = this.players
        .filter((pl) => pl.team !== awardedTeam && !pl.isGK)
        .sort((a, b) => b.profile.attrs.def - a.profile.attrs.def);
      const spotOffsets = [
        { dx: 8.5, z: -2.4 },
        { dx: 10.2, z: 1.6 },
        { dx: 12.2, z: -0.2 },
      ];
      boxTargets.forEach((att, idx) => {
        const off = spotOffsets[idx % spotOffsets.length];
        att.x = sideX * (this.spec.halfL - off.dx);
        att.z = off.z;
        att.vx = 0;
        att.vz = 0;
        att.yaw = Math.atan2(sideX * 10, -att.z);
        const def = defenders[idx];
        if (def) {
          def.x = att.x + sideX * 1.1;
          def.z = att.z + 0.55;
          def.vx = 0;
          def.vz = 0;
        }
      });
      // Initialize default corner target right inside the 6-yard penalty box
      this.cornerAimX = sideX * (this.spec.halfL - 9.2);
      this.cornerAimZ = 0;
      this.chargeType = 'NONE';
      this.chargePower = 0;
      this.phaseTimer = awardedTeam === 'home' ? 0 : 0.78;
      this.lastEventText =
        this.settings.language === 'ar'
          ? awardedTeam === 'home'
            ? 'ركنية لك! وجّه واضغط للعرضية'
            : 'ركنية خطيرة للخصم!'
          : awardedTeam === 'home'
          ? 'Corner! Aim & hold to cross'
          : 'Corner Kick';
    }

    this.ball.x = this.setPieceSpot.x;
    this.ball.y = BALL_RADIUS;
    this.ball.z = this.setPieceSpot.z;
    if (type === 'CORNER') {
      if (awardedTeam === 'home') this.stats.homeCorners++;
      else this.stats.awayCorners++;
      this.stoppageAccumSec += 12;
      this.recordHighlight('CORNER', awardedTeam, this.setPieceThrower, 'Corner Kick awarded', 'ركلة ركنية');
      this.commentator.say('CORNER');
    }
    this.audio.playWhistle('short');
    this.emitSnapshot();
  }

  private triggerOffsideCall(offendingTeam: TeamSide, spotX: number, spotZ: number): void {
    const awarded: TeamSide = offendingTeam === 'home' ? 'away' : 'home';
    this.phase = 'OFFSIDE';
    this.setPieceTeam = awarded;
    this.phaseTimer = 1.45;
    this.setPieceSpot = {
      x: clamp(spotX, -this.spec.halfL + 4, this.spec.halfL - 4),
      z: clamp(spotZ, -this.spec.halfW + 4, this.spec.halfW - 4),
    };
    this.ball.owner = null;
    this.ball.vx = 0;
    this.ball.vy = 0;
    this.ball.vz = 0;
    this.ball.x = this.setPieceSpot.x;
    this.ball.y = BALL_RADIUS;
    this.ball.z = this.setPieceSpot.z;
    this.ball.inFlightPass = false;
    this.ball.intendedReceiver = null;

    if (offendingTeam === 'home') this.stats.homeOffsides++;
    else this.stats.awayOffsides++;

    if (this.settings.showOffsideLine && this.lastOffsideSnapshot && Math.abs(this.lastOffsideSnapshot.offsideLineX) < this.spec.halfL) {
      this.offsideLineMesh.position.x = this.lastOffsideSnapshot.offsideLineX;
      this.offsideLineMesh.visible = true;
      this.offsideLineTimer = 2.0;
    }

    this.stoppageAccumSec += 18;
    this.recordHighlight('OFFSIDE', offendingTeam, null, 'Offside Flag Raised', 'راية تسلل');
    this.lastEventText = this.settings.language === 'ar' ? 'تسلل — ركلة حرة غير مباشرة' : 'Offside — Free Kick';
    this.commentator.say('OFFSIDE');
    this.audio.playWhistle('short');
    this.emitSnapshot();
  }

  private triggerFoul(fouler: SimPlayer, victim: SimPlayer, yellowCard: boolean): void {
    const inBox =
      (fouler.team === 'home' && victim.x < -this.spec.halfL + this.spec.penAreaLength && Math.abs(victim.z) < this.spec.penAreaWidth / 2) ||
      (fouler.team === 'away' && victim.x > this.spec.halfL - this.spec.penAreaLength && Math.abs(victim.z) < this.spec.penAreaWidth / 2);

    // FIFA Law 12: Reckless tackle as second yellow (2Y -> RED) or DOGSO last-man foul inside box!
    let redCard = false;
    if (fouler.team === 'home') {
      this.stats.homeFouls++;
    } else {
      this.stats.awayFouls++;
    }

    if (yellowCard) {
      fouler.yellowCards++;
      if (fouler.team === 'home') this.stats.homeYellowCards++;
      else this.stats.awayYellowCards++;
      // Second yellow card = Automatic Red Card ejection (Law 12)
      if (fouler.yellowCards >= 2) {
        redCard = true;
      }
    }

    if (redCard && !fouler.isGK) {
      fouler.sentOff = true;
      fouler.rig.root.visible = false;
      fouler.x = 999;
      fouler.z = 999;
      fouler.vx = 0;
      fouler.vz = 0;
      if (fouler.team === 'home') {
        this.stats.homeRedCards++;
        if (this.activeHumanPlayer === fouler) {
          this.activeHumanPlayer = this.players.find((pl) => pl.team === 'home' && !pl.sentOff && !pl.isGK) ?? null;
        }
      } else {
        this.stats.awayRedCards++;
      }
      this.stoppageAccumSec += 35;
      this.recordHighlight('RED_CARD', fouler.team, fouler, 'Red Card — Sent Off!', 'طرد مباشر بالبطاقة الحمراء');
    } else if (yellowCard) {
      this.stoppageAccumSec += 20;
      this.recordHighlight('YELLOW_CARD', fouler.team, fouler, 'Yellow Card Caution', 'بطاقة صفراء');
    }

    this.setPieceTeam = victim.team;
    this.ball.owner = null;
    this.ball.vx = 0;
    this.ball.vy = 0;
    this.ball.vz = 0;
    this.ball.inFlightPass = false;
    this.ball.intendedReceiver = null;
    this.phaseTimer = 0.90;

    if (inBox) {
      this.phase = 'PENALTY';
      const penX = victim.team === 'home' ? this.spec.halfL - this.spec.penaltySpot : -this.spec.halfL + this.spec.penaltySpot;
      this.setPieceSpot = { x: penX, z: 0 };
      // FIFA Law 14: Move all non-kicking/non-GK players outside penalty box
      for (const pl of this.players) {
        if (pl.sentOff || pl.isGK) continue;
        const sideSign = victim.team === 'home' ? 1 : -1;
        if (sideSign > 0 && pl.x > this.spec.halfL - this.spec.penAreaLength - 1.2) {
          pl.x = this.spec.halfL - this.spec.penAreaLength - 1.5 - Math.random() * 2.5;
        } else if (sideSign < 0 && pl.x < -this.spec.halfL + this.spec.penAreaLength + 1.2) {
          pl.x = -this.spec.halfL + this.spec.penAreaLength + 1.5 + Math.random() * 2.5;
        }
      }
      this.recordHighlight('PENALTY', victim.team, victim, 'Penalty Kick Awarded!', 'ركلة جزاء!');
      this.lastEventText = this.settings.language === 'ar' ? 'ركلة جزاء!' : 'PENALTY KICK!';
      this.commentator.say('PENALTY');
    } else {
      this.phase = 'FREE_KICK';
      this.setPieceSpot = {
        x: clamp(victim.x, -this.spec.halfL + 5, this.spec.halfL - 5),
        z: clamp(victim.z, -this.spec.halfW + 4, this.spec.halfW - 4),
      };
      this.lastEventText = redCard
        ? this.settings.language === 'ar'
          ? 'بطاقة حمراء وطرد!'
          : 'RED CARD — Sent Off!'
        : yellowCard
        ? this.settings.language === 'ar'
          ? 'بطاقة صفراء وركلة حرة'
          : 'Yellow Card — Free Kick'
        : this.settings.language === 'ar'
        ? 'خطأ — ركلة حرة'
        : 'Foul — Free Kick';
      this.commentator.say(yellowCard || redCard ? 'YELLOW_CARD' : 'FOUL');
    }

    this.ball.x = this.setPieceSpot.x;
    this.ball.y = BALL_RADIUS;
    this.ball.z = this.setPieceSpot.z;
    this.audio.playWhistle('short');
    this.emitSnapshot();
  }

  /** Human-controlled Corner Kick: freely aim into the box, charge power, whip in-swinging cross & auto-switch! */
  private stepHumanCorner(dt: number): void {
    const taker = this.setPieceThrower;
    const spotX = this.setPieceSpot.x;
    const spotZ = this.setPieceSpot.z;
    const sideX = spotX >= 0 ? 1 : -1;

    if (taker) {
      taker.x = spotX - sideX * 0.45;
      taker.z = spotZ - (spotZ >= 0 ? 0.45 : -0.45);
      taker.vx = 0;
      taker.vz = 0;
    }
    this.ball.x = spotX;
    this.ball.y = BALL_RADIUS;
    this.ball.z = spotZ;

    // Move target ring smoothly inside the attacking penalty box using stick/arrows
    const mv = this.readMoveVector();
    if (mv.mag > 0.12) {
      this.cornerAimX = clamp(this.cornerAimX + mv.x * dt * 14, sideX > 0 ? this.spec.halfL - 22 : -this.spec.halfL + 3, sideX > 0 ? this.spec.halfL - 3 : -this.spec.halfL + 22);
      this.cornerAimZ = clamp(this.cornerAimZ + mv.z * dt * 16, -this.spec.penAreaWidth * 0.48, this.spec.penAreaWidth * 0.48);
    }

    if (taker) {
      taker.yaw = lerpAngle(taker.yaw, Math.atan2(this.cornerAimX - taker.x, this.cornerAimZ - taker.z), 1 - Math.exp(-12 * dt));
    }

    const kickBtn = this.isPassHeld() || this.isThroughHeld() || this.isShootHeld() || this.isCrossHeld();
    if (kickBtn) {
      this.chargeType = 'CROSS';
      this.chargePower = clamp(this.chargePower + dt * 1.15, 0.22, 1.0);
      if (taker) {
        taker.rig.powerSprite.visible = true;
        drawPowerBar(taker.rig.powerCanvasCtx, taker.rig.powerTexture, this.chargePower, 'CROSS');
      }
    } else if (this.chargeType === 'CROSS') {
      if (taker) taker.rig.powerSprite.visible = false;
      this.executeHumanCorner(this.chargePower);
      return;
    }

    if (taker) {
      this.updateCornerAimGuide(taker, this.cornerAimX, this.cornerAimZ);
    }
  }

  private executeHumanCorner(power: number): void {
    const taker = this.setPieceThrower;
    const spotX = this.setPieceSpot.x;
    const spotZ = this.setPieceSpot.z;

    // Pick closest attacking teammate to the aimed landing point so they rush in to head/volley!
    const mates = this.players.filter((pl) => pl.team === 'home' && !pl.isGK && pl !== taker);
    let bestMate: SimPlayer | null = null;
    let bestDist = Infinity;
    for (const m of mates) {
      const d = Math.hypot(m.x - this.cornerAimX, m.z - this.cornerAimZ);
      if (d < bestDist) {
        bestDist = d;
        bestMate = m;
      }
    }

    const dx = this.cornerAimX - spotX;
    const dz = this.cornerAimZ - spotZ;
    const dist = Math.hypot(dx, dz) || 1;
    const speed = (17.5 + power * 11.5) * getActivePatchTuning().longPassSpeedMultiplier;
    this.ball.vx = (dx / dist) * speed;
    this.ball.vz = (dz / dist) * speed;
    this.ball.vy = 5.4 + power * 4.8;
    // Authentic in-swinging curl toward the six-yard box!
    this.ball.spinY = 5.6 * (spotZ > 0 ? -1 : 1);
    this.ball.topspin = 1.8;
    this.ball.lastTouchTeam = 'home';
    this.ball.lastTouchPlayer = taker;
    this.ball.inFlightPass = true;
    this.ball.intendedReceiver = bestMate;
    this.ball.passLockTimer = 3.0;

    if (taker) {
      taker.kickAnimTimer = 0.28;
      taker.touchCooldown = 0.45;
    }
    if (bestMate) {
      this.activeHumanPlayer = bestMate;
    }
    // Law 11 exemption: no offside directly from a corner kick
    this.lastOffsideSnapshot = captureOffsideSnapshot('home', 'set_piece', this.ball.x, 'CORNER', []);

    this.chargeType = 'NONE';
    this.chargePower = 0;
    this.setPieceTeam = null;
    this.setPieceThrower = null;
    this.aimLine.visible = false;
    this.aimRing.visible = false;
    this.aimArrowHead.visible = false;
    this.phase = 'PLAYING';
    this.commentator.say('LONG_PASS', taker?.profile.nameAr);
    this.audio.playKick(0.55 + power * 0.35);
    this.emitSnapshot();
  }

  private updateCornerAimGuide(taker: SimPlayer, targetX: number, targetZ: number): void {
    const dx = targetX - taker.x;
    const dz = targetZ - taker.z;
    const dist = Math.hypot(dx, dz) || 1;
    const ux = dx / dist;
    const uz = dz / dist;
    const curveSide = taker.z > 0 ? -1 : 1;
    const midX = (taker.x + targetX) * 0.5 + uz * curveSide * 1.4;
    const midZ = (taker.z + targetZ) * 0.5 - ux * curveSide * 1.4;

    const pos = this.aimLine.geometry.attributes.position as THREE.BufferAttribute;
    pos.setXYZ(0, taker.x, 0.14, taker.z);
    pos.setXYZ(1, midX, 0.14 + Math.max(0.45, this.chargePower * 2.4), midZ);
    pos.setXYZ(2, targetX, 0.14, targetZ);
    pos.needsUpdate = true;

    const col = this.chargeType === 'CROSS' && this.chargePower > 0.7 ? 0xfacc15 : 0x38bdf8;
    this.aimLineMat.color.setHex(col);
    this.aimRingMat.color.setHex(col);
    this.aimArrowHeadMat.color.setHex(col);
    this.aimLine.visible = true;
    this.aimRing.position.set(targetX, 0.06, targetZ);
    this.aimRing.visible = true;
    this.aimArrowHead.position.set(targetX - ux * 0.55, 0.08, targetZ - uz * 0.55);
    this.aimArrowHead.rotation.y = Math.atan2(ux, uz);
    this.aimArrowHead.visible = true;
  }

  private stepRestartSetPiece(dt: number): void {
    this.phaseTimer -= dt;
    if (this.phaseTimer > 0) return;

    const team = this.setPieceTeam ?? 'home';
    const isCorner = this.phase === 'CORNER';
    const isGoalKick = this.phase === 'GOAL_KICK';
    const isPenalty = this.phase === 'PENALTY';
    const spotX = this.setPieceSpot.x;
    const spotZ = this.setPieceSpot.z;

    if (isPenalty) {
      const shooter = this.players
        .filter((pl) => pl.team === team && !pl.isGK)
        .sort((a, b) => b.profile.attrs.sho - a.profile.attrs.sho)[0];
      if (shooter) {
        shooter.x = spotX + (team === 'home' ? -0.9 : 0.9);
        shooter.z = 0;
        this.executeShot(shooter, 0.72, { x: team === 'home' ? 1 : -1, z: (Math.random() - 0.5) * 1.1, mag: 0.9 });
      }
      this.setPieceTeam = null;
      this.phase = 'PLAYING';
      this.audio.playWhistle('short');
      return;
    }

    if (isCorner) {
      const sideX = spotX > 0 ? 1 : -1;
      const boxTargets = this.players
        .filter((pl) => pl.team === team && !pl.isGK && pl !== this.setPieceThrower)
        .sort((a, b) => b.profile.heightCm - a.profile.heightCm);
      const receiver = boxTargets[0] ?? null;
      const targetX = sideX * (this.spec.halfL - (6.8 + Math.random() * 2.8));
      const targetZ = (Math.random() - 0.5) * 4.5;
      const dx = targetX - spotX;
      const dz = targetZ - spotZ;
      const dist = Math.hypot(dx, dz) || 1;
      const speed = 22.5 * getActivePatchTuning().longPassSpeedMultiplier;
      this.ball.vx = (dx / dist) * speed;
      this.ball.vz = (dz / dist) * speed;
      this.ball.vy = 8.4;
      this.ball.spinY = 5.2 * (spotZ > 0 ? -1 : 1); // wicked in-swinging curl into the 6-yard box!
      this.ball.topspin = 2.0;
      this.ball.lastTouchTeam = team;
      this.ball.inFlightPass = true;
      this.ball.intendedReceiver = receiver;
      this.ball.passLockTimer = 2.8;
      if (this.setPieceThrower) {
        this.setPieceThrower.kickAnimTimer = 0.24;
        this.setPieceThrower.touchCooldown = 0.30;
      }
      if (team === 'home' && receiver) {
        this.activeHumanPlayer = receiver;
      }
      this.commentator.say('LONG_PASS', this.setPieceThrower?.profile.nameAr);
    } else {
      const targetX = team === 'home' ? -12 : 12;
      const targetZ = (Math.random() - 0.5) * 14;
      const dx = targetX - spotX;
      const dz = targetZ - spotZ;
      const dist = Math.hypot(dx, dz) || 1;
      const speed = 23 * getActivePatchTuning().longPassSpeedMultiplier;
      this.ball.vx = (dx / dist) * speed;
      this.ball.vz = (dz / dist) * speed;
      this.ball.vy = 5.4;
      this.ball.lastTouchTeam = team;
      this.ball.inFlightPass = false;
    }

    // Law 11 exemptions: no offside on goal kick or corner
    if (isCorner || isGoalKick) {
      this.lastOffsideSnapshot = captureOffsideSnapshot(team, 'set_piece', this.ball.x, isCorner ? 'CORNER' : 'GOAL_KICK', []);
    }

    this.setPieceThrower = null;
    this.setPieceTeam = null;
    this.phase = 'PLAYING';
    this.audio.playKick(0.62);
  }

  private stepGoalkeeperAI(gk: SimPlayer, dt: number, diff: DifficultyParams, tempo: number): void {
    const goalX = gk.team === 'home' ? -this.spec.halfL + 1.3 : this.spec.halfL - 1.3;
    const maxZ = this.spec.goalWidth * 0.44;
    const isOwnSide = Math.sign(this.ball.x) === Math.sign(goalX);

    // Track ball angle along goalmouth + come out based on individual GK sweeperRadius personality
    const sweepDist = Math.max(2.6, gk.personality.sweeperRadius);
    const desiredZ = clamp(this.ball.z * 0.68, -maxZ, maxZ);
    const desiredX =
      isOwnSide && Math.abs(this.ball.x - goalX) < sweepDist + 8
        ? goalX + (gk.team === 'home' ? Math.min(sweepDist, Math.abs(this.ball.x - goalX) * 0.55) : -Math.min(sweepDist, Math.abs(this.ball.x - goalX) * 0.55))
        : goalX;

    // Predict incoming shot dive with realistic reaction speed matched to taller GK & enlarged goal
    const incoming =
      gk.team === 'home' ? this.ball.vx < -8 && this.ball.x < -this.spec.halfL + 26 : this.ball.vx > 8 && this.ball.x > this.spec.halfL - 26;
    if (incoming && gk.diveTimer <= 0) {
      const tToLine = Math.abs((goalX - this.ball.x) / (this.ball.vx || 0.001));
      if (tToLine > 0 && tToLine < 0.85) {
        const hitZ = this.ball.z + this.ball.vz * tToLine;
        const reachZ = clamp(hitZ, -maxZ - 0.85, maxZ + 0.85);
        const dz = reachZ - gk.z;
        if (Math.abs(dz) > 0.58) {
          gk.diveTimer = 0.58;
          gk.diveDir = Math.sign(dz);
          gk.vz = gk.diveDir * (8.6 + diff.gkReflex * 4.8) * tempo;
        }
      }
    }

    if (gk.diveTimer > 0) {
      gk.z = clamp(gk.z + gk.vz * dt, -this.spec.goalWidth * 0.54, this.spec.goalWidth * 0.54);
      gk.vz *= 0.945;
    } else {
      const dx = desiredX - gk.x;
      const dz = desiredZ - gk.z;
      const maxSpd = (6.3 + diff.gkReflex * 2.5) * tempo;
      gk.vx = clamp(dx * 5.2, -maxSpd, maxSpd);
      gk.vz = clamp(dz * 6.5, -maxSpd, maxSpd);
      gk.x += gk.vx * dt;
      gk.z += gk.vz * dt;
    }

    gk.yaw = lerpAngle(gk.yaw, Math.atan2(this.ball.x - gk.x, this.ball.z - gk.z), dt * 10);

    // GK holding ball distributes cleanly downfield
    if (this.ball.owner === gk && gk.touchCooldown <= 0) {
      const mate = this.players.find((pl) => pl.team === gk.team && !pl.isGK);
      if (mate) {
        this.executePass(gk, 0.55, { x: gk.team === 'home' ? 1 : -1, z: 0, mag: 1 }, false, true);
      }
    }
  }

  private stepOutfieldAI(p: SimPlayer, dt: number, diff: DifficultyParams, tempo: number, _runDecision: boolean): void {
    const isHome = p.team === 'home';
    const attackDir = isHome ? 1 : -1;
    const hasBall = this.ball.owner === p;
    const isDesignatedReceiver = this.ball.inFlightPass && this.ball.intendedReceiver === p;
    const pers = p.personality;
    const tuning = getActivePatchTuning();
    const coach = isHome ? getCoachById(this.settings.coachId) : getCoachById('coach_highpress');

    // 1. If AI owns the ball, choose Shoot / Pass / Long Ball / Dribble driven by personality + coach + patch aggression
    if (hasBall) {
      p.raiseHand = false;
      const oppGoalX = isHome ? this.spec.halfL : -this.spec.halfL;
      const distGoal = Math.hypot(oppGoalX - p.x, p.z);

      // Alert commentary when away AI builds a dangerous attack inside our final third
      if (!isHome && p.x < -this.spec.halfL * 0.35 && performance.now() - this.lastDangerCommentaryTime > 8500) {
        this.lastDangerCommentaryTime = performance.now();
        this.commentator.say('AI_DANGER', p.profile.nameAr);
      }

      // Aggressive shooting both inside the box AND long-range rockets!
      const effectiveShootRange = pers.shootRange + (isHome ? 6 : 9);
      const shootChance =
        (0.036 + diff.shotAccuracy * 0.042 + pers.riskTaking * 0.025) *
        tuning.aiShotFrequencyMultiplier *
        (distGoal < 20 ? 1.55 : 0.92);
      if (distGoal < effectiveShootRange && Math.random() < shootChance) {
        const power = clamp(0.46 + (distGoal / 34) * 0.44 + (Math.random() - 0.5) * 0.14, 0.42, 0.92);
        this.executeShot(p, power, { x: attackDir, z: (Math.random() - 0.5) * 0.85, mag: 0.78 });
        return;
      }

      // Check nearby defender pressure -> quick counter plays direct vertical through-balls immediately!
      const isCounter = this.counterAttackTimer > 0 && this.counterAttackTeam === p.team;
      const nearestOpp = this.findNearestOpponent(p);
      const pressured = nearestOpp && Math.hypot(nearestOpp.x - p.x, nearestOpp.z - p.z) < 6.4;
      if ((pressured && Math.random() < 0.045 + pers.passBias * 0.065) || Math.random() < (isCounter ? 0.032 : 0.011 + pers.passBias * 0.018)) {
        const wantThrough = isCounter
          ? Math.random() < 0.72
          : Math.random() < Math.max(pers.riskTaking * 0.6, tuning.aiThroughBallRate);
        const wantLong = Math.random() < (isCounter ? 0.35 : coach.longBallBias * 0.55);
        this.executePass(
          p,
          wantLong ? 0.78 + Math.random() * 0.2 : 0.48 + Math.random() * 0.34,
          { x: attackDir, z: (Math.random() - 0.5) * 0.75, mag: 0.72 },
          wantThrough,
          wantLong,
        );
        return;
      }

      // Otherwise drive directly toward goal (wingers push wide first)
      const wideTargetZ = pers.widthBias > 0.7 && Math.abs(p.x) < this.spec.halfL * 0.65 ? Math.sign(p.homeNz || 1) * this.spec.halfW * 0.55 : -p.z * 0.42;
      const dx = oppGoalX - p.x;
      const dz = wideTargetZ - p.z;
      const d = Math.hypot(dx, dz) || 1;
      const spd = (6.6 + (p.profile.attrs.pac / 99) * 2.9) * tempo * (0.88 + diff.pressAggression * 0.14) * (isCounter ? 1.02 : 0.94);
      p.vx = THREE.MathUtils.lerp(p.vx, (dx / d) * spd, dt * 6.5);
      p.vz = THREE.MathUtils.lerp(p.vz, (dz / d) * spd, dt * 6.5);
      p.x += p.vx * dt;
      p.z += p.vz * dt;
      p.targetYaw = Math.atan2(p.vx, p.vz);
      p.yaw = lerpAngle(p.yaw, p.targetYaw, dt * 10);
      this.clampPlayerBounds(p);
      return;
    }

    // 2. Tactical space understanding + coach-driven line shift + runs behind defenders + quick counter + long-shot defense!
    let tx = p.homeNx * this.spec.halfL;
    let tz = p.homeNz * this.spec.halfW;
    const teamHasBall = this.ball.owner?.team === p.team;
    const isLooseBall = !this.ball.owner;
    const isHomeCounter = isHome && this.settings.tacticQuickCounter && this.counterAttackTimer > 0 && this.counterAttackTeam === 'home';
    const runsBehindEnabled = !isHome || this.settings.tacticRunsBehind;
    const longShotDefEnabled = !isHome || this.settings.tacticLongShotDefense;
    const opps = this.players.filter((o) => o.team !== p.team);
    opps.sort((a, b) => (attackDir > 0 ? b.x - a.x : a.x - b.x));
    const secondLastOppX = opps[1] ? opps[1].x : attackDir * this.spec.halfL * 0.65;

    // Shift formation block organically with ball X/Z + coach defensive line shift!
    const ballShiftX = this.ball.x * 0.46;
    const ballShiftZ = this.ball.z * (0.28 + (1 - pers.widthBias) * 0.12);
    const attackPush =
      (4.8 + pers.runFrequency * 5.8 + coach.forwardRunBonus * 0.55 + (isHomeCounter ? 8.5 : 0)) *
      tuning.aiAttackAggression;
    tx = clamp(
      tx + ballShiftX + attackDir * coach.defensiveLineShift + (teamHasBall ? attackDir * attackPush : -attackDir * 3.8),
      -this.spec.halfL + 5,
      this.spec.halfL - 5,
    );
    tz = clamp(tz + ballShiftZ, -this.spec.halfW + 3.5, this.spec.halfW - 3.5);

    // Timed off-ball diagonal channel runs behind the defensive line for strikers/wingers!
    let callingForBall = false;
    const isRunnerRole =
      p.profile.style === 'GOAL_POACHER' ||
      p.profile.style === 'FOX_IN_BOX' ||
      p.profile.style === 'PROLIFIC_WINGER' ||
      p.profile.position === 'ST' ||
      p.profile.position === 'RW' ||
      p.profile.position === 'LW';
    if (teamHasBall && this.ball.owner !== p && (runsBehindEnabled || isHomeCounter) && (pers.runFrequency > 0.45 || isRunnerRole)) {
      const wave = Math.sin(this.clockSeconds * 0.13 + p.slotIndex * 1.9);
      const safeLine = secondLastOppX - attackDir * 0.85;
      if (isRunnerRole && (isHomeCounter || wave > -0.25)) {
        // Surge relentlessly into open channel right on the shoulder of the last defender
        const runX = safeLine - attackDir * 0.30;
        if (attackDir > 0 && runX > this.ball.x + 1.2) tx = Math.max(tx, runX);
        if (attackDir < 0 && runX < this.ball.x - 1.2) tx = Math.min(tx, runX);
        const zPull = p.profile.style === 'PROLIFIC_WINGER' ? Math.sign(p.homeNz || 1) * this.spec.halfW * 0.44 : p.homeNz * this.spec.halfW * 0.48;
        tz = THREE.MathUtils.lerp(tz, zPull, isHomeCounter ? 0.62 : 0.48);
      }

      // Strictly bend run to stay ONSIDE when approaching defensive line
      if (attackDir > 0 && tx > Math.max(0, safeLine)) tx = Math.max(0, safeLine);
      if (attackDir < 0 && tx < Math.min(0, safeLine)) tx = Math.min(0, safeLine);

      // Possession tactical support: nearby teammates pull closer into crisp passing triangles!
      if (this.ball.owner) {
        const carrierDist = Math.hypot(this.ball.owner.x - p.x, this.ball.owner.z - p.z);
        const isPossessionCoach = isHome && this.settings.coachId === 'coach_possession';
        const triRange = isPossessionCoach ? 28 : 22;
        if (!isRunnerRole && carrierDist < triRange) {
          const triDist = isPossessionCoach ? 6.2 + (p.slotIndex % 2) * 2.1 : coach.supportSpacing;
          const triAngleSign = p.z >= this.ball.owner.z ? 1 : -1;
          const behindBias = p.profile.position === 'CB' || p.profile.position === 'CDM' ? -0.55 : 0.25;
          tx = clamp(this.ball.owner.x + attackDir * triDist * behindBias, -this.spec.halfL + 5, this.spec.halfL - 5);
          tz = clamp(this.ball.owner.z + triAngleSign * triDist, -this.spec.halfW + 3.5, this.spec.halfW - 3.5);
        } else if (isPossessionCoach && isRunnerRole && carrierDist > 20) {
          // Even attackers show slightly closer to feet under Possession play
          tx = THREE.MathUtils.lerp(tx, this.ball.owner.x + attackDir * 11, 0.35);
        }
      }

      // Raise hand calling for ball when open in attacking space!
      const nearestDef = this.findNearestOpponent(p);
      const isOpen = !nearestDef || Math.hypot(nearestDef.x - p.x, nearestDef.z - p.z) > 4.0;
      const aheadOfBall = attackDir * (p.x - this.ball.x) > 3.2;
      callingForBall = isOpen && aheadOfBall;
      if (callingForBall && isRunnerRole && Math.random() < 0.0025) {
        this.commentator.say('ATTACK_RUN', p.profile.nameAr);
      }
    }
    p.raiseHand = callingForBall;

    // Priority 1: Pass receiver sprints directly along optimal intercept vector!
    let isConfronting = false;
    if (isDesignatedReceiver) {
      const pred = this.predictBallIntercept(p);
      tx = pred.x;
      tz = pred.z;
    } else if (isLooseBall && this.isClosestChaser(p)) {
      // Priority 2: Closest outfield player on each team reacts instantly to loose/rebounded balls!
      const pred = this.predictBallIntercept(p);
      tx = pred.x;
      tz = pred.z;
    } else if (!teamHasBall) {
      // Priority 3: Aggressive Frontal Confrontation, Press, Cover & Long-Shot Blocking Defense!
      const ownGoalX = isHome ? -this.spec.halfL : this.spec.halfL;
      const ballDistOwnGoal = Math.hypot(this.ball.x - ownGoalX, this.ball.z);
      const opponentInLongShotZone = ballDistOwnGoal > 18 && ballDistOwnGoal < 38 && Math.abs(this.ball.z) < 18;
      const myDistBall = Math.hypot(this.ball.x - p.x, this.ball.z - p.z);
      const isChaser = this.isClosestChaser(p);
      const isCover = !isChaser && this.isSecondClosestChaser(p);
      const carrier = this.ball.owner;
      const pressRadius =
        22 +
        coach.pressRadiusBonus +
        (longShotDefEnabled && opponentInLongShotZone ? 10 : 0) +
        (diff.pressAggression * 0.65 + pers.pressTendency * 0.6) * 18;

      if (isChaser && myDistBall < pressRadius) {
        isConfronting = true;
        if (carrier) {
          // Step directly onto the goal-side confrontation line right in front of the ball carrier!
          const gx = ownGoalX - carrier.x;
          const gz = -carrier.z;
          const gLen = Math.hypot(gx, gz) || 1;
          const jockeyDist = myDistBall > 4.2 ? 0.55 : 1.55;
          tx = carrier.x + (gx / gLen) * jockeyDist;
          tz = carrier.z + (gz / gLen) * jockeyDist;
          // Clamp close when very tight so defender initiates physical tackle cleanly
          if (myDistBall < 2.9) {
            tx = carrier.x;
            tz = carrier.z;
          }
        } else if (longShotDefEnabled && opponentInLongShotZone) {
          tx = THREE.MathUtils.lerp(this.ball.x, ownGoalX, 0.14);
          tz = THREE.MathUtils.lerp(this.ball.z, 0, 0.10);
        } else {
          tx = this.ball.x;
          tz = this.ball.z;
        }
      } else if (isCover && myDistBall < pressRadius + 14) {
        isConfronting = true;
        // Cover defender drops directly onto the shooting/passing lane between the ball and the goalmouth!
        const blockFactor = longShotDefEnabled && opponentInLongShotZone ? 0.34 : 0.24;
        tx = THREE.MathUtils.lerp(this.ball.x, ownGoalX, blockFactor);
        tz = THREE.MathUtils.lerp(this.ball.z, 0, longShotDefEnabled && opponentInLongShotZone ? 0.30 : 0.22);
      }
    }

    const dx = tx - p.x;
    const dz = tz - p.z;
    const dist = Math.hypot(dx, dz);
    if (dist > 0.45) {
      const pac = 0.82 + (p.profile.attrs.pac / 99) * 0.28;
      const urgency = isDesignatedReceiver
        ? 1.16
        : isConfronting
        ? 1.17
        : isHomeCounter
        ? 1.15
        : callingForBall
        ? 1.06
        : dist > 10
        ? 0.99
        : 0.82;
      const maxSpd = 8.4 * pac * urgency * tempo;
      const spd = Math.min(maxSpd, dist * 3.6);
      p.vx = THREE.MathUtils.lerp(p.vx, (dx / dist) * spd, dt * 7.2);
      p.vz = THREE.MathUtils.lerp(p.vz, (dz / dist) * spd, dt * 7.2);
      p.targetYaw = Math.atan2(p.vx, p.vz);
    } else {
      p.vx *= 0.84;
      p.vz *= 0.84;
      p.targetYaw = Math.atan2(this.ball.x - p.x, this.ball.z - p.z);
    }

    p.x += p.vx * dt;
    p.z += p.vz * dt;
    p.yaw = lerpAngle(p.yaw, p.targetYaw, dt * 10);
    this.clampPlayerBounds(p);
  }

  private isClosestChaser(p: SimPlayer): boolean {
    const myD = Math.hypot(this.ball.x - p.x, this.ball.z - p.z);
    for (const mate of this.players) {
      if (mate.team !== p.team || mate === p || mate.isGK || mate === this.activeHumanPlayer) continue;
      if (Math.hypot(this.ball.x - mate.x, this.ball.z - mate.z) + 0.4 < myD) return false;
    }
    return true;
  }

  private isSecondClosestChaser(p: SimPlayer): boolean {
    const myD = Math.hypot(this.ball.x - p.x, this.ball.z - p.z);
    let closerCount = 0;
    for (const mate of this.players) {
      if (mate.team !== p.team || mate === p || mate.isGK || mate === this.activeHumanPlayer) continue;
      if (Math.hypot(this.ball.x - mate.x, this.ball.z - mate.z) + 0.4 < myD) closerCount++;
    }
    return closerCount === 1;
  }

  private findNearestOpponent(p: SimPlayer): SimPlayer | null {
    let best: SimPlayer | null = null;
    let bestD = Infinity;
    for (const o of this.players) {
      if (o.team === p.team) continue;
      const d = Math.hypot(o.x - p.x, o.z - p.z);
      if (d < bestD) {
        bestD = d;
        best = o;
      }
    }
    return best;
  }

  private switchActivePlayer(): void {
    const candidates = this.players.filter((p) => p.team === 'home' && !p.isGK && p !== this.activeHumanPlayer);
    if (candidates.length === 0) return;
    candidates.sort((a, b) => Math.hypot(a.x - this.ball.x, a.z - this.ball.z) - Math.hypot(b.x - this.ball.x, b.z - this.ball.z));
    this.activeHumanPlayer = candidates[0];
  }

  private autoSwitchToClosestDefender(): void {
    const candidates = this.players.filter((p) => p.team === 'home' && !p.isGK);
    candidates.sort((a, b) => Math.hypot(a.x - this.ball.x, a.z - this.ball.z) - Math.hypot(b.x - this.ball.x, b.z - this.ball.z));
    const best = candidates[0];
    if (!best) return;
    if (!this.activeHumanPlayer) {
      this.activeHumanPlayer = best;
      return;
    }
    const curD = Math.hypot(this.activeHumanPlayer.x - this.ball.x, this.activeHumanPlayer.z - this.ball.z);
    const bestD = Math.hypot(best.x - this.ball.x, best.z - this.ball.z);
    if (bestD + 2.8 < curD) {
      this.activeHumanPlayer = best;
    }
  }

  private resolvePlayerSeparation(): void {
    const minDist = 1.08;
    for (let i = 0; i < this.players.length; i++) {
      for (let j = i + 1; j < this.players.length; j++) {
        const a = this.players[i];
        const b = this.players[j];
        if (a.sentOff || b.sentOff) continue;
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const d = Math.hypot(dx, dz);
        if (d > 0.001 && d < minDist) {
          const push = (minDist - d) * 0.5;
          const nx = dx / d;
          const nz = dz / d;
          a.x -= nx * push;
          a.z -= nz * push;
          b.x += nx * push;
          b.z += nz * push;
        }
      }
    }
  }

  private handleBallControlAndTackles(_dt: number, diff: DifficultyParams): void {
    if (this.ball.y > 1.85) return; // Ball too high to trap with feet

    const carrier = this.ball.owner;
    if (carrier) {
      // Check interceptions / tackles by opponents
      for (const opp of this.players) {
        if (opp.sentOff || opp.team === carrier.team || opp.touchCooldown > 0 || opp.stunTimer > 0) continue;
        const d = Math.hypot(opp.x - carrier.x, opp.z - carrier.z);
        const reach = opp.slideTimer > 0 ? 1.75 : opp.isGK ? 1.65 : 1.18;
        if (d < reach) {
          // Reckless slide tackle far from ball triggers foul / yellow card / penalty!
          const distBall = Math.hypot(opp.x - this.ball.x, opp.z - this.ball.z);
          if (opp.slideTimer > 0 && distBall > 1.35 && Math.random() < 0.42) {
            carrier.staggerTimer = 0.65;
            this.triggerFoul(opp, carrier, Math.random() < 0.56);
            return;
          }

          const phyBonus = (opp.profile.attrs.phy - carrier.profile.attrs.phy) / 250;
          const stealChance = opp.slideTimer > 0 ? 0.86 : opp.isGK ? 0.92 : clamp(0.35 + diff.pressAggression * 0.25 + phyBonus, 0.2, 0.85);
          if (Math.random() < stealChance || opp.isGK) {
            if (!opp.isGK) {
              if (opp.team === 'home') this.stats.homeTackles++;
              else this.stats.awayTackles++;
            }
            carrier.stunTimer = 0.26;
            carrier.staggerTimer = 0.32;
            carrier.touchCooldown = 0.45;
            opp.touchCooldown = 0.16;
            this.ball.owner = opp;
            this.ball.lastTouchTeam = opp.team;
            this.ball.lastTouchPlayer = opp;
            this.ball.inFlightPass = false;
            this.ball.intendedReceiver = null;
            this.lastOffsideSnapshot = null;
            // Trigger Quick Counter-Attack surge immediately upon winning possession!
            if ((opp.team === 'home' && this.settings.tacticQuickCounter) || opp.team === 'away') {
              this.counterAttackTimer = 5.0;
              this.counterAttackTeam = opp.team;
            }
            this.audio.playTackle();
            if (opp.team === 'home' && !opp.isGK) this.activeHumanPlayer = opp;
            break;
          }
        }
      }
      return;
    }

    // Free ball pickup / GK save / Law 11 Offside enforcement / Cushioned Long-Ball Trap
    const tuning = getActivePatchTuning();
    for (const p of this.players) {
      if (p.touchCooldown > 0 || p.stunTimer > 0) continue;
      const d = Math.hypot(this.ball.x - p.x, this.ball.z - p.z);
      const isAerialPass = this.ball.inFlightPass && (this.ball.intendedReceiver === p || this.ball.y > 0.7);
      const reach = p.isGK ? (p.diveTimer > 0 ? 2.02 : 1.54) : isAerialPass ? 1.32 : 1.08;
      const heightOk = p.isGK ? this.ball.y <= this.spec.goalHeight + 0.18 : isAerialPass ? this.ball.y <= 1.55 : this.ball.y <= 1.25;
      if (d < reach && heightOk) {
        // Check offside before completing reception!
        if (
          this.lastOffsideSnapshot &&
          this.lastOffsideSnapshot.source === 'OPEN_PLAY' &&
          this.lastOffsideSnapshot.passerTeam === p.team &&
          this.lastOffsideSnapshot.flaggedPlayerIds.has(p.id)
        ) {
          this.lastOffsideSnapshot = null;
          this.triggerOffsideCall(p.team, p.x, p.z);
          return;
        }

        const ballSpeed = Math.hypot(this.ball.vx, this.ball.vz);
        if (p.isGK && ballSpeed > 15) {
          // Position-aware & strong long-range GK save model!
          const goalX = p.team === 'home' ? -this.spec.halfL : this.spec.halfL;
          const timeToGoal = Math.abs(this.ball.vx) > 0.6 ? Math.max(0, (goalX - this.ball.x) / this.ball.vx) : 0;
          const hitZ = clamp(this.ball.z + this.ball.vz * timeToGoal, -this.spec.goalWidth * 0.6, this.spec.goalWidth * 0.6);
          const hitY = clamp(this.ball.y + this.ball.vy * timeToGoal - 9.25 * timeToGoal * timeToGoal, 0, this.spec.goalHeight + 0.5);

          // How well-positioned is the goalkeeper relative to the predicted shot crossing point?
          const posError = Math.hypot(p.z - hitZ, (1.2 - hitY) * 0.42);
          const posBonus = posError < 1.0 ? 0.24 : posError < 1.85 ? 0.08 : -Math.min(0.36, (posError - 1.85) * 0.16);

          // Distance from shooter: keepers react strongly to long-range strikes when positioned well!
          const shotDist = this.ball.lastShotBy
            ? Math.hypot(goalX - this.ball.lastShotBy.x, this.ball.lastShotBy.z)
            : 14;
          const longShotBonus = shotDist > 24 ? 0.28 : shotDist > 18 ? 0.20 : shotDist > 13 ? 0.08 : 0;

          const maxGoalZ = this.spec.goalWidth * 0.5;
          const isCornerShot = Math.abs(hitZ) > maxGoalZ * 0.68;
          const isHighShot = hitY > this.spec.goalHeight * 0.68;
          const isThunderbolt = ballSpeed > 30;
          const saveProb = clamp(
            0.50 +
              posBonus +
              longShotBonus +
              diff.gkReflex * 0.22 +
              ((p.profile.ovr ?? 82) - 80) * 0.009 -
              (isThunderbolt ? 0.22 : 0) -
              (isCornerShot ? 0.16 : 0) -
              (isHighShot ? 0.10 : 0),
            0.12,
            0.92,
          );
          if (Math.random() > saveProb) {
            // Beats the keeper when struck into the corner or caught out of position!
            p.touchCooldown = 0.42;
            continue;
          }
          // Dramatic GK diving parry save!
          const awayDir = p.team === 'home' ? 1 : -1;
          this.ball.vx = awayDir * (5.5 + Math.random() * 4.5);
          this.ball.vz = (p.z < hitZ ? -1 : 1) * (4.5 + Math.random() * 4.0);
          this.ball.vy = 3.2;
          this.ball.lastTouchTeam = p.team;
          this.lastOffsideSnapshot = null;
          p.touchCooldown = 0.34;
          p.diveTimer = 0.42;
          p.diveDir = hitZ >= p.z ? 1 : -1;
          if (p.team === 'home') this.stats.homeSaves++;
          else this.stats.awaySaves++;
          this.recordHighlight('SAVE', p.team, p, 'Spectacular Goalkeeper Save!', 'تصدي رائع من الحارس!');
          this.commentator.say('BIG_SAVE', p.profile.nameAr);
          this.audio.playKick(0.45);
          this.audio.setCrowdExcitement(0.95);
          return;
        }

        // Long-shot blocking deflection by stepping defenders!
        if (!p.isGK && !this.ball.inFlightPass && this.ball.lastShotBy && this.ball.lastShotBy.team !== p.team && ballSpeed > 19) {
          const defOk = p.team === 'home' ? this.settings.tacticLongShotDefense : true;
          if (defOk) {
            const awayDir = p.team === 'home' ? 1 : -1;
            this.ball.vx = awayDir * (5.0 + Math.random() * 5.0);
            this.ball.vz = (Math.random() - 0.5) * 8.5;
            this.ball.vy = 2.6 + Math.random() * 2.2;
            this.ball.lastTouchTeam = p.team;
            this.ball.lastShotBy = null;
            p.touchCooldown = 0.25;
            if (p.team === 'home' && this.settings.tacticQuickCounter) {
              this.counterAttackTimer = 4.5;
              this.counterAttackTeam = 'home';
            }
            this.audio.playTackle();
            return;
          }
        }

        // Cushioned first touch trap scaled by player DRI and patch firstTouchCushion!
        const dri = p.profile.attrs.dri / 99;
        const cushion = clamp(tuning.firstTouchCushion * (0.72 + dri * 0.28), 0.35, 0.96);
        this.ball.owner = p;
        if (this.ball.lastTouchTeam !== p.team && ((p.team === 'home' && this.settings.tacticQuickCounter) || p.team === 'away')) {
          this.counterAttackTimer = 5.0;
          this.counterAttackTeam = p.team;
        }
        this.ball.lastTouchTeam = p.team;
        this.ball.lastTouchPlayer = p;
        this.ball.inFlightPass = false;
        this.ball.intendedReceiver = null;
        this.ball.passLockTimer = 0;
        this.ball.vx = p.vx * (1 - cushion) + this.ball.vx * (1 - cushion) * 0.35;
        this.ball.vz = p.vz * (1 - cushion) + this.ball.vz * (1 - cushion) * 0.35;
        this.ball.vy = 0;
        this.ball.y = BALL_RADIUS;
        this.ball.spinY = 0;
        this.ball.topspin = 0;
        this.lastOffsideSnapshot = null;
        p.touchCooldown = 0.11;
        if (isAerialPass && ballSpeed > 12) {
          this.audio.playKick(0.18);
        }
        if (p.team === 'home' && !p.isGK) {
          this.activeHumanPlayer = p;
        }
        return;
      }
    }
  }

  private stepBallPhysics(dt: number): void {
    const b = this.ball;
    if (b.owner) {
      // Stride-synced close-control dribbling vs sprint knock-ahead (BALL_RADIUS stays 0.18!)
      const ownerSpd = Math.hypot(b.owner.vx, b.owner.vz);
      const driFactor = b.owner.profile.attrs.dri / 99;
      const isSprinting = ownerSpd > 8.6;
      const strideTap = Math.max(0, Math.sin(b.owner.animPhase * 2)) * (isSprinting ? 0.24 : 0.08);
      const baseLead = isSprinting ? BALL_RADIUS + 0.72 - driFactor * 0.10 : BALL_RADIUS + 0.46 - driFactor * 0.06;
      const leadDist = baseLead + strideTap;
      const targetX = b.owner.x + Math.sin(b.owner.yaw) * leadDist;
      const targetZ = b.owner.z + Math.cos(b.owner.yaw) * leadDist;
      // Frame-rate-independent ultra-smooth ball tether so dribbling feels silk-smooth at any FPS
      const tetherRate = isSprinting ? 19 + driFactor * 8 : 26 + driFactor * 10;
      const tether = 1 - Math.exp(-tetherRate * dt);
      b.x = THREE.MathUtils.lerp(b.x, targetX, tether);
      b.z = THREE.MathUtils.lerp(b.z, targetZ, tether);
      b.y = BALL_RADIUS;
      b.vx = b.owner.vx;
      b.vz = b.owner.vz;
      b.vy = 0;

      // Roll ball quaternion visually with stride velocity
      b.spinX += (ownerSpd / BALL_RADIUS) * dt * Math.cos(b.owner.yaw);
      b.spinZ -= (ownerSpd / BALL_RADIUS) * dt * Math.sin(b.owner.yaw);
      return;
    }

    // Realistic free ballistic physics: Gravity + Quadratic Air Drag (v²) + 3D Magnus Effect!
    const g = -18.5;
    b.vy += g * dt;

    // Quadratic aerodynamic drag proportional to speed²
    const vMag = Math.hypot(b.vx, b.vy, b.vz);
    if (vMag > 0.2) {
      const dragAccel = Math.min(0.45, 0.011 * vMag);
      const dragScale = Math.max(0.85, 1 - dragAccel * dt);
      b.vx *= dragScale;
      b.vy *= dragScale;
      b.vz *= dragScale;
    }

    // 3D Magnus Force: Sideways curl (spinY) + vertical dip/check (topspin)
    if (Math.abs(b.spinY) > 0.1) {
      const magnusSide = b.spinY * 0.155;
      const perpX = -b.vz * magnusSide * dt;
      const perpZ = b.vx * magnusSide * dt;
      b.vx += perpX * 0.28;
      b.vz += perpZ * 0.28;
      b.spinY *= 0.986;
    }
    if (Math.abs(b.topspin) > 0.1 && b.y > BALL_RADIUS + 0.08) {
      // Positive topspin dips the ball down; negative backspin lifts/floats it!
      const hSpd = Math.hypot(b.vx, b.vz);
      b.vy -= b.topspin * Math.min(1.4, hSpd / 20) * 1.15 * dt;
      b.topspin *= 0.988;
    }

    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.z += b.vz * dt;

    // Visual roll spin synced to linear travel
    b.spinX += (b.vz / BALL_RADIUS) * dt;
    b.spinZ -= (b.vx / BALL_RADIUS) * dt;

    // Ground bounce with spin-coupled tangential grip & subtle wet-night-turf skip
    if (b.y < BALL_RADIUS) {
      b.y = BALL_RADIUS;
      const isNight = this.settings.weather === 'NIGHT';
      if (Math.abs(b.vy) > 1.25) {
        b.vy = -b.vy * (isNight ? 0.65 : 0.60);
        // Topspin accelerates forward on turf contact; backspin checks up!
        const hLen = Math.hypot(b.vx, b.vz) || 1;
        const gripKick = b.topspin * 0.35;
        b.vx += (b.vx / hLen) * gripKick;
        b.vz += (b.vz / hLen) * gripKick;
        b.topspin *= 0.55;
        this.audio.playBounce(clamp(Math.abs(b.vy) / 14, 0.15, 0.9));
      } else {
        b.vy = 0;
        const rollRetain = isNight ? 0.980 : 0.970;
        b.vx *= rollRetain;
        b.vz *= rollRetain;
        b.topspin *= 0.8;
      }
    }

    // Goalposts & Crossbar exact collision checks (restitution = 0.84 + metallic clang)
    const hw = this.spec.goalWidth / 2;
    const gh = this.spec.goalHeight;
    for (const side of [-1, 1] as const) {
      const gx = side * this.spec.halfL;
      // Left & Right Vertical Posts
      for (const pz of [-hw, hw]) {
        const dx = b.x - gx;
        const dz = b.z - pz;
        const d = Math.hypot(dx, dz);
        const minR = BALL_RADIUS + 0.09;
        if (d < minR && b.y <= gh + BALL_RADIUS) {
          const nx = dx / (d || 1);
          const nz = dz / (d || 1);
          b.x = gx + nx * minR;
          b.z = pz + nz * minR;
          const dot = b.vx * nx + b.vz * nz;
          b.vx = (b.vx - 2 * dot * nx) * 0.84;
          b.vz = (b.vz - 2 * dot * nz) * 0.84;
          this.recordHighlight('POST_HIT', this.ball.lastTouchTeam, this.ball.lastShotBy, 'Struck the Post!', 'تسديدة في القائم!');
          this.commentator.say('POST_HIT');
          this.audio.playPostClang();
        }
      }
      // Horizontal Crossbar
      const dxBar = b.x - gx;
      const dyBar = b.y - gh;
      const dBar = Math.hypot(dxBar, dyBar);
      if (dBar < BALL_RADIUS + 0.09 && Math.abs(b.z) <= hw) {
        const nx = dxBar / (dBar || 1);
        const ny = dyBar / (dBar || 1);
        b.x = gx + nx * (BALL_RADIUS + 0.09);
        b.y = gh + ny * (BALL_RADIUS + 0.09);
        const dot = b.vx * nx + b.vy * ny;
        b.vx = (b.vx - 2 * dot * nx) * 0.84;
        b.vy = (b.vy - 2 * dot * ny) * 0.84;
        this.recordHighlight('POST_HIT', this.ball.lastTouchTeam, this.ball.lastShotBy, 'Hit the Crossbar!', 'كرة في العارضة!');
        this.commentator.say('POST_HIT');
        this.audio.playPostClang();
      }
    }

    if (this.phase !== 'PLAYING') {
      // Softly contain ball inside goal net during celebration
      if (Math.abs(b.x) > this.spec.halfL + this.spec.goalDepth - BALL_RADIUS) {
        b.x = Math.sign(b.x) * (this.spec.halfL + this.spec.goalDepth - BALL_RADIUS);
        b.vx *= -0.15;
      }
      return;
    }

    // 1. Check GOAL scored!
    if (Math.abs(b.x) > this.spec.halfL + BALL_RADIUS * 0.45 && Math.abs(b.z) < hw - 0.08 && b.y < gh) {
      const scoringTeam: TeamSide = b.x > 0 ? 'home' : 'away';
      this.onGoalScored(scoringTeam, b.x > 0 ? this.stadium?.goalAway : this.stadium?.goalHome);
      return;
    }

    // 2. Check TOUCHLINE OUT -> THROW-IN!
    if (Math.abs(b.z) > this.spec.halfW + BALL_RADIUS * 0.35) {
      const awarded: TeamSide = b.lastTouchTeam === 'home' ? 'away' : 'home';
      this.triggerThrowIn(awarded, b.x, b.z > 0 ? 1 : -1);
      return;
    }

    // 3. Check ENDLINE OUT -> GOAL KICK or CORNER KICK!
    if (Math.abs(b.x) > this.spec.halfL + BALL_RADIUS * 0.45) {
      const sideX: 1 | -1 = b.x > 0 ? 1 : -1;
      const zSide: 1 | -1 = b.z >= 0 ? 1 : -1;
      const defendingTeam: TeamSide = sideX === 1 ? 'away' : 'home';
      if (b.lastTouchTeam === defendingTeam) {
        this.triggerEndlineRestart('CORNER', defendingTeam === 'home' ? 'away' : 'home', sideX, zSide);
      } else {
        this.triggerEndlineRestart('GOAL_KICK', defendingTeam, sideX, zSide);
      }
    }
  }

  private onGoalScored(team: TeamSide, goal?: GoalAssembly): void {
    this.phase = 'GOAL_CELEBRATION';
    this.celebrationDuration = 2.65;
    this.phaseTimer = this.celebrationDuration;
    const styles: Array<typeof this.celebrationStyle> = [
      'KNEE_SLIDE',
      'ARMS_SPREAD',
      'FIST_PUMP',
      'SIUUU_JUMP',
      'SALUTE',
      'SHUSH_RUN',
      'SLIDE_BOW',
      'SPIN_PUMP',
      'HEART_HANDS',
      'BACKFLIP_HOP',
      'CALMA_DOWN',
      'POINT_SKY',
    ];
    this.celebrationStyle = styles[Math.floor(Math.random() * styles.length)];
    this.lastScorerTeam = team;
    this.lastScorerPlayer =
      this.ball.lastShotBy?.team === team
        ? this.ball.lastShotBy
        : this.players.find((pl) => pl.team === team && !pl.isGK) ?? null;
    this.lastScorerName =
      this.ball.lastShotBy?.team === team
        ? this.settings.language === 'ar'
          ? this.ball.lastShotBy.profile.nameAr
          : this.ball.lastShotBy.profile.name
        : team === 'home'
        ? this.homeKit.nameAr
        : this.awayKit.nameAr;

    this.stoppageAccumSec += 32;
    this.recordHighlight(
      'GOAL',
      team,
      this.lastScorerPlayer,
      `Goal by ${this.lastScorerName}`,
      `هدف رائع بتوقيع ${this.lastScorerName}`,
    );
    if (team === 'home') {
      this.stats.homeScore++;
      this.lastEventText = this.settings.language === 'ar' ? `هدف! ${this.lastScorerName}` : `GOAL! ${this.lastScorerName}`;
      this.commentator.say('GOAL_HOME', this.lastScorerName);
    } else {
      this.stats.awayScore++;
      this.lastEventText = this.settings.language === 'ar' ? `هدف للخصم — ${this.lastScorerName}` : `Goal — ${this.lastScorerName}`;
      this.commentator.say('GOAL_AWAY', this.lastScorerName);
    }

    // Deform net mesh with realistic wave ripple!
    if (goal) {
      goal.rippleTimer = 0.85;
      goal.rippleLocalX = clamp(this.ball.z, -this.spec.goalWidth / 2, this.spec.goalWidth / 2);
      goal.rippleLocalY = clamp(this.ball.y - this.spec.goalHeight / 2, -this.spec.goalHeight / 2, this.spec.goalHeight / 2);
      goal.rippleStrength = clamp(Math.hypot(this.ball.vx, this.ball.vy) / 22, 0.35, 1.0);
    }

    this.ball.vx *= 0.2;
    this.ball.vz *= 0.2;
    this.goalShake = 0.42;
    this.audio.playNetSwish();
    this.audio.playGoalRoar();
    this.audio.playWhistle('short');
    this.emitSnapshot();
  }

  private updateGoalRipple(goal: GoalAssembly | undefined, dt: number): void {
    if (!goal || goal.rippleTimer <= 0) return;
    goal.rippleTimer = Math.max(0, goal.rippleTimer - dt);
    const posAttr = goal.netBack.geometry.attributes.position as THREE.BufferAttribute;
    const base = goal.netBackBasePos;
    const amp = (goal.rippleTimer / 0.85) * 0.65 * goal.rippleStrength;
    const wave = Math.sin(goal.rippleTimer * 26);

    for (let i = 0; i < posAttr.count; i++) {
      const bx = base[i * 3];
      const by = base[i * 3 + 1];
      const bz = base[i * 3 + 2];
      const dist = Math.hypot(bx - goal.rippleLocalX, by - goal.rippleLocalY);
      const falloff = Math.max(0, 1 - dist / 2.6);
      posAttr.setXYZ(i, bx, by, bz - falloff * amp * (0.65 + 0.35 * wave));
    }
    posAttr.needsUpdate = true;
  }

  private updateThrowInAimGuide(thrower: SimPlayer, power: number): void {
    if (this.settings.aimGuides === 'OFF') {
      this.aimLine.visible = false;
      this.aimRing.visible = false;
      this.aimArrowHead.visible = false;
      return;
    }
    const dirX = Math.sin(thrower.yaw);
    const dirZ = Math.cos(thrower.yaw);
    const range = 7 + power * 14;
    const ex = clamp(thrower.x + dirX * range, -this.spec.halfL + 1, this.spec.halfL - 1);
    const ez = clamp(thrower.z + dirZ * range, -this.spec.halfW + 1, this.spec.halfW - 1);
    const pos = this.aimLine.geometry.attributes.position as THREE.BufferAttribute;
    pos.setXYZ(0, thrower.x, 0.14, thrower.z);
    pos.setXYZ(1, (thrower.x + ex) / 2, 0.14 + power * 0.8, (thrower.z + ez) / 2);
    pos.setXYZ(2, ex, 0.14, ez);
    pos.needsUpdate = true;
    this.aimLineMat.color.setHex(0x34d399);
    this.aimRingMat.color.setHex(0x34d399);
    this.aimArrowHeadMat.color.setHex(0x34d399);
    this.aimLine.visible = true;
    this.aimRing.position.set(ex, 0.06, ez);
    this.aimRing.visible = true;
    this.aimArrowHead.position.set(ex - dirX * 0.45, 0.08, ez - dirZ * 0.45);
    this.aimArrowHead.rotation.y = Math.atan2(dirX, dirZ);
    this.aimArrowHead.visible = true;
  }

  private updateAimGuides(): void {
    const mode = this.settings.aimGuides;
    const p = this.activeHumanPlayer;
    if (mode === 'OFF' || !p || this.phase !== 'PLAYING') {
      this.aimLine.visible = false;
      this.aimRing.visible = false;
      this.aimArrowHead.visible = false;
      this.receiverRing.visible = false;
      return;
    }

    const mv = this.readMoveVector();
    const hasBall = this.ball.owner === p;
    // Always display crisp directional pass arrow while carrying the ball unless aim guides are OFF!
    const show = hasBall;

    if (!show) {
      this.aimLine.visible = false;
      this.aimRing.visible = false;
      this.aimArrowHead.visible = false;
      if (this.ball.intendedReceiver && this.ball.intendedReceiver.team === 'home') {
        this.receiverRing.visible = true;
        this.receiverRing.position.set(this.ball.intendedReceiver.x, 0.05, this.ball.intendedReceiver.z);
      } else {
        this.receiverRing.visible = false;
      }
      return;
    }

    const pos = this.aimLine.geometry.attributes.position as THREE.BufferAttribute;
    if (this.chargeType === 'SHOT') {
      const gx = this.spec.halfL;
      const gz = mv.mag > 0.12 ? clamp(mv.z, -1, 1) * (this.spec.goalWidth * 0.44) : 0;
      const ex = THREE.MathUtils.lerp(p.x, gx, 0.35 + this.chargePower * 0.65);
      const ez = THREE.MathUtils.lerp(p.z, gz, 0.35 + this.chargePower * 0.65);
      const dx = ex - p.x;
      const dz = ez - p.z;
      const len = Math.hypot(dx, dz) || 1;
      const ux = dx / len;
      const uz = dz / len;
      pos.setXYZ(0, p.x, 0.14, p.z);
      pos.setXYZ(1, (p.x + ex) / 2, 0.14 + this.chargePower * 0.35, (p.z + ez) / 2);
      pos.setXYZ(2, ex, 0.14, ez);
      pos.needsUpdate = true;
      const col = this.chargePower > 0.74 ? 0xf97316 : this.chargePower > 0.50 ? 0xfacc15 : 0x22c55e;
      this.aimLineMat.color.setHex(col);
      this.aimRingMat.color.setHex(col);
      this.aimArrowHeadMat.color.setHex(col);
      this.aimLine.visible = true;
      this.aimRing.position.set(ex, 0.06, ez);
      this.aimRing.visible = true;
      this.aimArrowHead.position.set(ex - ux * 0.45, 0.08, ez - uz * 0.45);
      this.aimArrowHead.rotation.y = Math.atan2(ux, uz);
      this.aimArrowHead.visible = true;
      this.receiverRing.visible = false;
    } else {
      const isThrough = this.chargeType === 'THROUGH';
      const res = this.findPassTarget(p, mv, isThrough);
      const dx = res.aimX - p.x;
      const dz = res.aimZ - p.z;
      const len = Math.hypot(dx, dz) || 1;
      const ux = dx / len;
      const uz = dz / len;
      pos.setXYZ(0, p.x, 0.12, p.z);
      pos.setXYZ(1, (p.x + res.aimX) / 2, 0.12, (p.z + res.aimZ) / 2);
      pos.setXYZ(2, res.aimX, 0.12, res.aimZ);
      pos.needsUpdate = true;
      const col = isThrough
        ? 0x38bdf8
        : res.risk === 'BLOCKED'
        ? 0xef4444
        : res.risk === 'CONTESTED'
        ? 0xfacc15
        : 0x34d399;
      this.aimLineMat.color.setHex(col);
      this.aimRingMat.color.setHex(col);
      this.aimArrowHeadMat.color.setHex(col);
      this.aimLine.visible = true;
      this.aimRing.position.set(res.aimX, 0.055, res.aimZ);
      this.aimRing.visible = true;
      this.aimArrowHead.position.set(res.aimX - ux * 0.48, 0.075, res.aimZ - uz * 0.48);
      this.aimArrowHead.rotation.y = Math.atan2(ux, uz);
      this.aimArrowHead.visible = true;
      if (res.target) {
        this.receiverRing.visible = true;
        this.receiverRing.position.set(res.target.x, 0.05, res.target.z);
      } else {
        this.receiverRing.visible = false;
      }
    }
  }

  private clampPlayerBounds(p: SimPlayer): void {
    p.x = clamp(p.x, -this.spec.halfL - 2.0, this.spec.halfL + 2.0);
    p.z = clamp(p.z, -this.spec.halfW - 1.8, this.spec.halfW + 1.8);
  }

  private finishMatch(): void {
    this.phase = 'FULLTIME';
    const won = this.stats.homeScore > this.stats.awayScore;
    const draw = this.stats.homeScore === this.stats.awayScore;
    this.coinsAwarded = (won ? 450 : draw ? 220 : 120) + this.stats.homeScore * 60;
    this.lastEventText = this.settings.language === 'ar' ? 'نهاية المباراة' : 'Full-Time';
    this.commentator.say('FULLTIME');
    this.audio.playWhistle('long');
    this.emitSnapshot();
    this.onMatchFinish({
      homeScore: this.stats.homeScore,
      awayScore: this.stats.awayScore,
      coinsAwarded: this.coinsAwarded,
      stats: { ...this.stats },
    });
  }

  private updateCamera(dt: number): void {
    if (this.phase === 'MENU_SHOWCASE') {
      const r = this.spec.halfL * 0.85;
      _camGoalPos.set(Math.cos(this.showcaseAngle) * r, 22, Math.sin(this.showcaseAngle) * r * 0.72 + 12);
      _camLookTarget.set(0, 1.2, 0);
      this.camera.position.lerp(_camGoalPos, clamp(dt * 2.5, 0, 1));
      this.camera.lookAt(_camLookTarget);
      return;
    }

    // Two-phase broadcast walkout entrance cinematic camera
    if (this.phase === 'INTRO_CINEMATIC') {
      const prog = clamp(1 - this.phaseTimer / this.introDuration, 0, 1);
      if (prog < 0.52) {
        // Phase A: Low sweeping dolly pan across lined-up teams facing main stand
        const t = prog / 0.52;
        const panX = THREE.MathUtils.lerp(-14, 14, t);
        const camZ = THREE.MathUtils.lerp(13.5, 11.2, Math.sin(t * Math.PI));
        _camGoalPos.set(panX, THREE.MathUtils.lerp(3.6, 3.0, t), camZ);
        _camLookTarget.set(panX * 0.45, 1.35, -1.0);
        this.camera.position.lerp(_camGoalPos, clamp(dt * 4.2, 0, 1));
        this.camera.lookAt(_camLookTarget);
      } else {
        // Phase B: Aerial pullback swoop into crisp broadcast kickoff view
        const t = (prog - 0.52) / 0.48;
        const ease = 1 - Math.pow(1 - t, 3);
        const targetH = this.spec.mode === '11v11' ? 26 : 19;
        const targetZ = this.spec.mode === '11v11' ? 42 : 30;
        _camGoalPos.set(
          THREE.MathUtils.lerp(12, 0, ease),
          THREE.MathUtils.lerp(3.5, targetH, ease),
          THREE.MathUtils.lerp(12, targetZ, ease),
        );
        _camLookTarget.set(0, THREE.MathUtils.lerp(1.3, 0.8, ease), THREE.MathUtils.lerp(-1.0, -1.5, ease));
        this.camera.position.lerp(_camGoalPos, clamp(dt * 5.0, 0, 1));
        this.camera.lookAt(_camLookTarget);
      }
      return;
    }

    // Two-phase dynamic celebratory broadcast camera angles sweeping around scorer & crowd!
    if (this.phase === 'GOAL_CELEBRATION') {
      const scorer = this.lastScorerPlayer;
      const sx = scorer ? scorer.x : this.ball.x;
      const sz = scorer ? scorer.z : this.ball.z;
      const prog = clamp(1 - this.phaseTimer / this.celebrationDuration, 0, 1);
      const standSign = sz >= 0 ? 1 : -1;
      if (prog < 0.54) {
        // Phase 1: Low close dramatic hero orbit sweeping around the goalscorer
        const t = prog / 0.54;
        const orbitAngle = THREE.MathUtils.lerp(-0.9, 1.15, t) + (this.lastScorerTeam === 'home' ? 0.35 : Math.PI - 0.35);
        const radius = THREE.MathUtils.lerp(7.8, 5.4, Math.sin(t * Math.PI));
        _camGoalPos.set(sx + Math.cos(orbitAngle) * radius, THREE.MathUtils.lerp(2.5, 1.85, t), sz + Math.sin(orbitAngle) * radius);
        _camLookTarget.set(sx, 1.25, sz);
        this.camera.position.lerp(_camGoalPos, 1 - Math.exp(-5.0 * dt));
      } else {
        // Phase 2: Rising wide dramatic stand-side angle showing scorer, teammates & cheering stadium!
        const t = (prog - 0.54) / 0.46;
        const ease = 1 - Math.pow(1 - t, 2);
        const sweepX = sx + THREE.MathUtils.lerp(-6, 7, ease) * (this.lastScorerTeam === 'home' ? 1 : -1);
        _camGoalPos.set(sweepX, THREE.MathUtils.lerp(3.2, 10.5, ease), sz - standSign * THREE.MathUtils.lerp(8.5, 16.5, ease));
        _camLookTarget.set(sx, 1.4, sz);
        this.camera.position.lerp(_camGoalPos, 1 - Math.exp(-4.2 * dt));
      }
      if (this.goalShake > 0.01) {
        this.camera.position.x += (Math.random() - 0.5) * this.goalShake * 0.7;
        this.camera.position.y += (Math.random() - 0.5) * this.goalShake * 0.45;
        this.goalShake *= Math.pow(0.88, dt * 60);
      }
      this.camera.lookAt(_camLookTarget);
      return;
    }

    // Elevated angled corner-kick camera overlooking the flag and crowded penalty area
    if (this.phase === 'CORNER' && this.setPieceTeam === 'home') {
      const sideX = this.setPieceSpot.x >= 0 ? 1 : -1;
      const zSign = this.setPieceSpot.z >= 0 ? 1 : -1;
      _camGoalPos.set(this.setPieceSpot.x + sideX * 6.5, 11.5, this.setPieceSpot.z + zSign * 9.5);
      _camLookTarget.set(this.cornerAimX, 1.0, this.cornerAimZ);
      this.camera.position.lerp(_camGoalPos, 1 - Math.exp(-4.8 * dt));
      this.camera.lookAt(_camLookTarget);
      return;
    }

    const bx = clamp(this.ball.x * 0.86, -this.spec.halfL * 0.78, this.spec.halfL * 0.78);
    const bz = clamp(this.ball.z * 0.70, -this.spec.halfW * 0.65, this.spec.halfW * 0.65);

    const is11 = this.spec.mode === '11v11';
    let height = is11 ? 26 : 19;
    let backZ = is11 ? 42 : 30;
    let leadX = bx * 0.08;

    switch (this.settings.camera) {
      case 'WIDE':
        height = is11 ? 32 : 24;
        backZ = is11 ? 52 : 38;
        break;
      case 'DYNAMIC':
        height = is11 ? 18 : 14;
        backZ = is11 ? 29 : 22;
        leadX = (this.ball.vx || 0) * 0.35;
        break;
      case 'CLOSE':
        height = 12;
        backZ = 18;
        break;
      case 'TACTICAL':
        height = is11 ? 42 : 32;
        backZ = is11 ? 48 : 34;
        break;
      default:
        break;
    }

    _camGoalPos.set(bx + leadX, height, bz + backZ);
    _camLookTarget.set(bx, 0.8, bz - 1.5);

    const damp = 1 - Math.exp(-5.4 * dt);
    this.camera.position.lerp(_camGoalPos, damp);

    if (this.goalShake > 0.01) {
      this.camera.position.x += (Math.random() - 0.5) * this.goalShake;
      this.camera.position.y += (Math.random() - 0.5) * this.goalShake * 0.6;
      this.goalShake *= Math.pow(0.88, dt * 60);
    }

    this.camera.lookAt(_camLookTarget);
  }

  private updateVisuals(dt: number): void {
    // Ball mesh & shadow
    this.ballMesh.position.set(this.ball.x, this.ball.y, this.ball.z);
    _euler.set(this.ball.spinX, 0, this.ball.spinZ);
    _quat.setFromEuler(_euler);
    this.ballMesh.quaternion.copy(_quat);

    const hRatio = clamp(1 - (this.ball.y - BALL_RADIUS) / 10, 0.25, 1);
    this.ballShadow.position.set(this.ball.x, 0.028, this.ball.z);
    this.ballShadow.scale.setScalar(hRatio * 1.15);
    (this.ballShadow.material as THREE.MeshBasicMaterial).opacity = 0.62 * hRatio;

    // Articulated Players Animations
    for (const p of this.players) {
      const r = p.rig;
      r.root.position.set(p.x, 0, p.z);
      r.root.rotation.y = p.yaw;

      const speed = Math.hypot(p.vx, p.vz);
      const isThrowing = this.phase === 'THROW_IN' && this.setPieceThrower === p;
      const isActive = p === this.activeHumanPlayer && this.phase !== 'MENU_SHOWCASE';
      const isP2Active =
        (this.matchContext === 'LOCAL_MP' || this.matchContext === 'REMOTE_LAN') &&
        p === this.awayHumanPlayer &&
        this.phase !== 'MENU_SHOWCASE';
      const showTag =
        this.phase === 'INTRO_CINEMATIC'
          ? p.slotIndex === 0 || p.slotIndex === 1 || p.slotIndex === 4
          : this.phase === 'PLAYING' &&
            (isActive || isP2Active || this.ball.owner === p || this.ball.intendedReceiver === p);

      r.activeRing.visible = isActive && this.phase !== 'INTRO_CINEMATIC';
      r.chevron.visible = isActive && this.phase !== 'INTRO_CINEMATIC';
      r.nameTag.visible = showTag;
      if (isActive) {
        r.chevron.rotation.y += dt * 2.5;
        r.chevron.position.y = 2.40 + Math.sin(performance.now() * 0.006) * 0.06;
      }

      if (isThrowing) {
        // Two-handed overhead throw-in pose!
        r.torso.rotation.x = -0.18;
        r.body.rotation.x = 0;
        r.body.rotation.z = 0;
        r.body.position.y = 0;
        r.leftArm.rotation.x = -2.65;
        r.rightArm.rotation.x = -2.65;
        r.leftForearm.rotation.x = -0.45;
        r.rightForearm.rotation.x = -0.45;
        r.leftLeg.rotation.x = -0.16;
        r.rightLeg.rotation.x = 0.22;
        r.leftShin.rotation.x = 0.1;
        r.rightShin.rotation.x = 0.18;
      } else if (p.bicycleTimer > 0) {
        // Acrobatic mid-air bicycle kick / overhead volley!
        const b = p.bicycleTimer / 0.56;
        const arc = Math.sin(b * Math.PI);
        r.body.position.y = 0.68 * arc;
        r.body.rotation.x = -2.35 * arc;
        r.body.rotation.z = 0.3 * arc;
        r.rightLeg.rotation.x = -1.45 * arc;
        r.leftLeg.rotation.x = 0.85 * arc;
        r.leftArm.rotation.x = 1.2 * arc;
        r.rightArm.rotation.x = 1.2 * arc;
      } else if (p.staggerTimer > 0) {
        // Collision / tackle stagger recoil animation
        const st = p.staggerTimer / 0.48;
        r.body.rotation.x = -0.32 * st;
        r.body.rotation.z = Math.sin(performance.now() * 0.03) * 0.14 * st;
        r.body.position.y = 0;
        r.torso.rotation.x = -0.25 * st;
        r.leftArm.rotation.x = -0.8 * st;
        r.rightArm.rotation.x = -0.8 * st;
      } else if (p.diveTimer > 0) {
        // Realistic goalkeeper diving pose
        r.body.rotation.z = p.diveDir * 1.25;
        r.body.position.y = 0.45;
        r.leftArm.rotation.x = -2.4;
        r.rightArm.rotation.x = -2.4;
      } else if (p.slideTimer > 0) {
        // Sliding tackle pose
        r.body.rotation.x = -0.82;
        r.body.position.y = -0.25;
        r.leftLeg.rotation.x = -0.6;
        r.rightLeg.rotation.x = 0.35;
      } else if (isActive && this.chargeType === 'SHOT') {
        // Expressive shot windup backswing proportional to charge power
        const wp = this.chargePower;
        r.body.position.y = 0;
        r.body.rotation.x = 0;
        r.body.rotation.z = 0;
        r.torso.rotation.x = -0.18 * wp;
        if (p.kickFoot === 1) {
          r.rightLeg.rotation.x = 0.85 * wp;
          r.rightShin.rotation.x = 0.9 * wp;
          r.leftLeg.rotation.x = -0.18;
        } else {
          r.leftLeg.rotation.x = 0.85 * wp;
          r.leftShin.rotation.x = 0.9 * wp;
          r.rightLeg.rotation.x = -0.18;
        }
        r.leftArm.rotation.x = -0.7 * wp;
        r.rightArm.rotation.x = 0.55 * wp;
      } else if (p.kickAnimTimer > 0) {
        // Crisp kicking follow-through
        const k = p.kickAnimTimer / 0.34;
        const swing = Math.sin(k * Math.PI) * 1.2;
        if (p.kickFoot === 1) {
          r.rightLeg.rotation.x = -swing;
          r.rightShin.rotation.x = (1 - k) * 0.45;
          r.leftLeg.rotation.x = 0.25;
        } else {
          r.leftLeg.rotation.x = -swing;
          r.leftShin.rotation.x = (1 - k) * 0.45;
          r.rightLeg.rotation.x = 0.25;
        }
        r.torso.rotation.x = 0.24;
        r.leftArm.rotation.x = -0.5;
        r.rightArm.rotation.x = 0.6;
      } else if (p.skillTimer > 0 && p.skillType !== 'NONE') {
        // Distinct expressive animations for all 8 skills (360° Roulette, Rainbow Flick heel pop, Sombrero, etc.)
        const dur =
          p.skillType === 'ROULETTE'
            ? 0.44
            : p.skillType === 'RAINBOW_FLICK'
            ? 0.42
            : p.skillType === 'SOMBRERO'
            ? 0.38
            : 0.32;
        const sProg = clamp(1 - p.skillTimer / dur, 0, 1);
        r.head.rotation.set(0, 0, 0);
        if (p.skillType === 'ROULETTE') {
          r.body.position.y = Math.sin(sProg * Math.PI) * 0.14;
          r.body.rotation.y = sProg * Math.PI * 2;
          r.body.rotation.z = Math.sin(sProg * Math.PI) * 0.12;
          r.torso.rotation.x = 0.24;
          r.leftArm.rotation.z = 0.72;
          r.rightArm.rotation.z = -0.72;
          r.leftLeg.rotation.x = Math.sin(sProg * Math.PI * 2) * 0.55;
          r.rightLeg.rotation.x = -Math.sin(sProg * Math.PI * 2) * 0.55;
        } else if (p.skillType === 'RAINBOW_FLICK') {
          // Iconic back-heel pop flick arcing over the head
          r.body.position.y = Math.sin(sProg * Math.PI) * 0.24;
          r.body.rotation.y = 0;
          r.body.rotation.z = 0;
          r.torso.rotation.x = 0.36 * Math.sin(sProg * Math.PI);
          r.leftLeg.rotation.x = -0.35;
          r.leftShin.rotation.x = 0.32;
          r.rightLeg.rotation.x = 0.85 * Math.sin(sProg * Math.PI);
          r.rightShin.rotation.x = 1.45 * Math.sin(sProg * Math.PI);
          r.leftArm.rotation.x = -0.7;
          r.rightArm.rotation.x = -0.5;
          r.leftArm.rotation.z = 0.55;
          r.rightArm.rotation.z = -0.55;
        } else if (p.skillType === 'SOMBRERO') {
          r.body.position.y = Math.sin(sProg * Math.PI) * 0.16;
          r.body.rotation.y = 0;
          r.torso.rotation.x = -0.14;
          r.rightLeg.rotation.x = -1.05 * Math.sin(sProg * Math.PI);
          r.rightShin.rotation.x = 0.28;
          r.leftArm.rotation.z = 0.45;
          r.rightArm.rotation.z = -0.45;
        } else if (p.skillType === 'HEEL_CHOP') {
          r.body.position.y = Math.sin(sProg * Math.PI) * 0.08;
          r.body.rotation.y = Math.sin(sProg * Math.PI) * 0.65;
          r.body.rotation.z = -0.26 * Math.sin(sProg * Math.PI);
          r.torso.rotation.x = 0.2;
          r.rightLeg.rotation.x = 0.55 * Math.sin(sProg * Math.PI);
          r.rightShin.rotation.x = 0.9;
        } else if (p.skillType === 'NUTMEG') {
          r.body.position.y = 0.03;
          r.body.rotation.y = 0;
          r.body.rotation.z = 0;
          r.torso.rotation.x = 0.32;
          r.leftLeg.rotation.x = -0.55;
          r.rightLeg.rotation.x = 0.55;
        } else {
          r.body.position.y = Math.sin(sProg * Math.PI) * 0.09;
          r.body.rotation.y = 0;
          r.body.rotation.z = Math.sin(sProg * Math.PI * 2) * (p.skillType === 'ELASTICO' ? 0.3 : 0.22);
          r.torso.rotation.x = 0.18;
          r.leftLeg.rotation.x = Math.sin(sProg * Math.PI * 3.5) * 0.72;
          r.rightLeg.rotation.x = -Math.sin(sProg * Math.PI * 3.5) * 0.72;
        }
      } else if (this.phase === 'GOAL_CELEBRATION' && p.team === this.lastScorerTeam && !p.isGK) {
        // Signature dynamic player celebrations for scorer & joyful jumping group for teammates!
        const s = Math.sin(p.animPhase);
        const c = Math.cos(p.animPhase);
        const prog = clamp(1 - this.phaseTimer / this.celebrationDuration, 0, 1);
        r.body.rotation.x = 0;
        r.body.rotation.y = 0;
        r.body.rotation.z = 0;
        if (p === this.lastScorerPlayer) {
          r.head.rotation.set(0, 0, 0);
          switch (this.celebrationStyle) {
            case 'KNEE_SLIDE':
              if (prog >= 0.42) {
                r.body.position.y = -0.34;
                r.body.rotation.x = -0.22;
                r.torso.rotation.x = -0.28;
                r.leftLeg.rotation.x = -0.85;
                r.rightLeg.rotation.x = -0.85;
                r.leftShin.rotation.x = 1.95;
                r.rightShin.rotation.x = 1.95;
                r.leftArm.rotation.x = -1.65;
                r.rightArm.rotation.x = -1.65;
                r.leftArm.rotation.z = 0.78;
                r.rightArm.rotation.z = -0.78;
                r.leftForearm.rotation.x = -0.35;
                r.rightForearm.rotation.x = -0.35;
              } else {
                r.body.position.y = Math.abs(c) * 0.08;
                r.leftLeg.rotation.x = s * 0.6;
                r.rightLeg.rotation.x = -s * 0.6;
                r.leftArm.rotation.x = -2.4;
                r.rightArm.rotation.x = -2.4;
              }
              break;
            case 'ARMS_SPREAD':
              r.body.position.y = Math.abs(c) * 0.08;
              r.body.rotation.z = Math.sin(p.animPhase * 0.45) * 0.16;
              r.torso.rotation.x = 0.15;
              r.leftLeg.rotation.x = s * 0.65;
              r.rightLeg.rotation.x = -s * 0.65;
              r.leftShin.rotation.x = Math.max(0, -c) * 0.7;
              r.rightShin.rotation.x = Math.max(0, c) * 0.7;
              r.leftArm.rotation.x = -0.1;
              r.rightArm.rotation.x = -0.1;
              r.leftArm.rotation.z = 1.45;
              r.rightArm.rotation.z = -1.45;
              r.leftForearm.rotation.x = 0;
              r.rightForearm.rotation.x = 0;
              break;
            case 'FIST_PUMP':
              r.body.position.y = Math.abs(s) * 0.24;
              r.torso.rotation.x = -0.12;
              r.leftLeg.rotation.x = s * 0.4;
              r.rightLeg.rotation.x = -s * 0.4;
              r.leftShin.rotation.x = Math.abs(c) * 0.5;
              r.rightShin.rotation.x = Math.abs(s) * 0.5;
              r.leftArm.rotation.x = s > 0 ? -2.75 : -0.8;
              r.rightArm.rotation.x = s > 0 ? -0.8 : -2.75;
              r.leftArm.rotation.z = 0;
              r.rightArm.rotation.z = 0;
              r.leftForearm.rotation.x = -0.65;
              r.rightForearm.rotation.x = -0.65;
              break;
            case 'SIUUU_JUMP': {
              // Iconic leap spin landing in wide power stance!
              const jumpPhase = clamp((prog - 0.35) / 0.35, 0, 1);
              if (prog >= 0.35 && prog < 0.72) {
                r.body.position.y = Math.sin(jumpPhase * Math.PI) * 0.68;
                r.body.rotation.y = jumpPhase * Math.PI;
                r.torso.rotation.x = -0.18;
                r.leftArm.rotation.x = -2.2;
                r.rightArm.rotation.x = -2.2;
                r.leftArm.rotation.z = 0.35;
                r.rightArm.rotation.z = -0.35;
              } else if (prog >= 0.72) {
                r.body.position.y = -0.08;
                r.torso.rotation.x = -0.16;
                r.leftLeg.rotation.x = 0.08;
                r.rightLeg.rotation.x = 0.08;
                r.leftLeg.rotation.z = 0.28;
                r.rightLeg.rotation.z = -0.28;
                r.leftArm.rotation.x = 0.35;
                r.rightArm.rotation.x = 0.35;
                r.leftArm.rotation.z = 0.85;
                r.rightArm.rotation.z = -0.85;
              }
              break;
            }
            case 'SALUTE':
              r.body.position.y = 0;
              r.torso.rotation.x = -0.06;
              r.rightArm.rotation.x = -2.45;
              r.rightArm.rotation.z = -0.38;
              r.rightForearm.rotation.x = -1.65;
              r.leftArm.rotation.x = 0.12;
              r.leftArm.rotation.z = 0.1;
              r.leftLeg.rotation.x = 0;
              r.rightLeg.rotation.x = 0;
              break;
            case 'SHUSH_RUN':
              r.body.position.y = Math.abs(c) * 0.07;
              r.torso.rotation.x = 0.12;
              r.rightArm.rotation.x = -2.1;
              r.rightArm.rotation.z = -0.25;
              r.rightForearm.rotation.x = -1.5;
              r.leftArm.rotation.x = -s * 0.6;
              r.leftLeg.rotation.x = s * 0.65;
              r.rightLeg.rotation.x = -s * 0.65;
              break;
            case 'SLIDE_BOW':
              r.body.position.y = prog >= 0.42 ? -0.32 : 0.05;
              r.torso.rotation.x = prog >= 0.42 ? 0.48 : 0.12;
              r.leftLeg.rotation.x = prog >= 0.42 ? -0.9 : s * 0.55;
              r.rightLeg.rotation.x = prog >= 0.42 ? -0.9 : -s * 0.55;
              r.leftShin.rotation.x = prog >= 0.42 ? 1.85 : 0.35;
              r.rightShin.rotation.x = prog >= 0.42 ? 1.85 : 0.35;
              r.leftArm.rotation.x = -0.6;
              r.rightArm.rotation.x = -0.6;
              r.leftArm.rotation.z = 1.05;
              r.rightArm.rotation.z = -1.05;
              break;
            case 'SPIN_PUMP':
              r.body.position.y = Math.abs(s) * 0.28;
              r.body.rotation.y = p.animPhase * 0.65;
              r.torso.rotation.x = -0.15;
              r.leftArm.rotation.x = -2.8;
              r.rightArm.rotation.x = -2.8;
              r.leftArm.rotation.z = 0.25;
              r.rightArm.rotation.z = -0.25;
              break;
            case 'HEART_HANDS':
              r.body.position.y = Math.abs(Math.sin(p.animPhase * 0.5)) * 0.12;
              r.torso.rotation.x = -0.08;
              r.leftArm.rotation.x = -1.55;
              r.rightArm.rotation.x = -1.55;
              r.leftArm.rotation.z = -0.45;
              r.rightArm.rotation.z = 0.45;
              r.leftForearm.rotation.x = -1.25;
              r.rightForearm.rotation.x = -1.25;
              break;
            case 'CALMA_DOWN':
              r.body.position.y = 0;
              r.torso.rotation.x = 0.08;
              r.leftArm.rotation.x = -0.75 + s * 0.25;
              r.rightArm.rotation.x = -0.75 + s * 0.25;
              r.leftArm.rotation.z = 0.55;
              r.rightArm.rotation.z = -0.55;
              r.leftForearm.rotation.x = -0.25;
              r.rightForearm.rotation.x = -0.25;
              break;
            case 'POINT_SKY':
              r.body.position.y = Math.abs(Math.sin(p.animPhase * 0.4)) * 0.14;
              r.torso.rotation.x = -0.20;
              r.head.rotation.x = -0.35;
              r.leftArm.rotation.x = -2.95;
              r.rightArm.rotation.x = -2.95;
              r.leftArm.rotation.z = 0.12;
              r.rightArm.rotation.z = -0.12;
              r.leftForearm.rotation.x = 0;
              r.rightForearm.rotation.x = 0;
              break;
            default:
              // BACKFLIP_HOP joyful tucked leap with arms raised skyward!
              r.body.position.y = Math.abs(Math.sin(p.animPhase * 0.9)) * 0.46;
              r.body.rotation.x = -Math.sin(p.animPhase * 0.9) * 0.65;
              r.torso.rotation.x = -0.18;
              r.leftLeg.rotation.x = 0.35;
              r.rightLeg.rotation.x = -0.25;
              r.leftShin.rotation.x = 0.65;
              r.rightShin.rotation.x = 0.65;
              r.leftArm.rotation.x = -2.85;
              r.rightArm.rotation.x = -2.85;
              r.leftArm.rotation.z = 0.35;
              r.rightArm.rotation.z = -0.35;
              r.leftForearm.rotation.x = -0.12;
              r.rightForearm.rotation.x = -0.12;
              break;
          }
        } else {
          // Converging teammates run & jump raising arms together!
          r.head.rotation.set(0, 0, 0);
          r.body.position.y = Math.abs(c) * 0.14;
          r.torso.rotation.x = -0.10;
          r.leftLeg.rotation.x = s * 0.55;
          r.rightLeg.rotation.x = -s * 0.55;
          r.leftShin.rotation.x = Math.max(0, -c) * 0.6;
          r.rightShin.rotation.x = Math.max(0, c) * 0.6;
          r.leftArm.rotation.x = -2.55;
          r.rightArm.rotation.x = -2.55;
          r.leftArm.rotation.z = 0.2;
          r.rightArm.rotation.z = -0.2;
          r.leftForearm.rotation.x = -0.2;
          r.rightForearm.rotation.x = -0.2;
        }
      } else if (speed > 0.35) {
        // Upgraded athletic running biomechanics: deeper sprint lean, knee drive, heel kick-up, counter-twist & turn banking!
        const sprintRatio = clamp((speed - 1.5) / 9.2, 0, 1);
        p.animPhase += dt * (5.2 + speed * 1.02);
        const amp = clamp(speed / 9.2, 0.22, 1.0) * (0.76 + sprintRatio * 0.16);
        const s = Math.sin(p.animPhase);
        const c = Math.cos(p.animPhase);
        let dYaw = p.targetYaw - p.yaw;
        while (dYaw > Math.PI) dYaw -= Math.PI * 2;
        while (dYaw < -Math.PI) dYaw += Math.PI * 2;
        const lean = clamp(0.08 + sprintRatio * 0.22, 0.08, 0.30);
        r.body.rotation.x = 0;
        r.body.rotation.y = 0;
        r.body.rotation.z = clamp(-dYaw * 0.20 * (speed / 9.5), -0.19, 0.19);
        r.body.position.y = Math.abs(c) * (0.068 + sprintRatio * 0.036) * clamp(speed / 7.5, 0.2, 1);
        r.torso.rotation.x = lean;
        r.torso.rotation.y = s * (0.12 + sprintRatio * 0.06);
        r.head.rotation.set(-lean * 0.62, -r.torso.rotation.y * 0.55, 0);
        r.leftLeg.rotation.x = s * amp;
        r.rightLeg.rotation.x = -s * amp;
        r.leftLeg.rotation.z = 0;
        r.rightLeg.rotation.z = 0;
        // Crisp knee drive forward & sharp heel kick recovery backward
        r.leftShin.rotation.x = Math.max(0, -c) * amp * (1.12 + sprintRatio * 0.24) + (s < 0 ? 0.12 : 0);
        r.rightShin.rotation.x = Math.max(0, c) * amp * (1.12 + sprintRatio * 0.24) + (s > 0 ? 0.12 : 0);
        r.leftArm.rotation.x = -s * amp * (0.86 + sprintRatio * 0.18);
        // Raise right hand calling for the ball during open attacking runs!
        r.rightArm.rotation.x = p.raiseHand ? -2.75 : s * amp * (0.86 + sprintRatio * 0.18);
        r.leftArm.rotation.z = 0.06 + sprintRatio * 0.06;
        r.rightArm.rotation.z = -(0.06 + sprintRatio * 0.06);
        r.leftForearm.rotation.x = -0.82 - sprintRatio * 0.34;
        r.rightForearm.rotation.x = p.raiseHand ? -0.15 : -0.82 - sprintRatio * 0.34;
      } else {
        // Athletic breathing idle stance
        const idle = Math.sin(performance.now() * 0.003 + p.slotIndex) * 0.025;
        r.body.rotation.x = 0;
        r.body.rotation.y = 0;
        r.body.rotation.z = 0;
        r.body.position.y = 0;
        r.torso.rotation.x = 0.04 + idle;
        r.torso.rotation.y = 0;
        r.head.rotation.set(0, 0, 0);
        r.leftLeg.rotation.x = -0.04;
        r.rightLeg.rotation.x = 0.04;
        r.leftLeg.rotation.z = 0;
        r.rightLeg.rotation.z = 0;
        r.leftShin.rotation.x = 0.08;
        r.rightShin.rotation.x = 0.08;
        r.leftArm.rotation.x = 0.1;
        r.rightArm.rotation.x = p.raiseHand ? -2.75 : -0.1;
        r.leftArm.rotation.z = 0;
        r.rightArm.rotation.z = 0;
        r.leftForearm.rotation.x = -0.2;
        r.rightForearm.rotation.x = p.raiseHand ? -0.15 : -0.2;
      }
    }

    // Update 2 articulated Assistant Referees (Linesmen / حكم الراية) with ZERO per-frame array allocations!
    if (this.linesmen.length > 0) {
      let awayMax1 = -999;
      let awayMax2 = -999;
      let homeMin1 = 999;
      let homeMin2 = 999;
      for (const pl of this.players) {
        if (pl.sentOff) continue;
        if (pl.team === 'away') {
          if (pl.x > awayMax1) {
            awayMax2 = awayMax1;
            awayMax1 = pl.x;
          } else if (pl.x > awayMax2) {
            awayMax2 = pl.x;
          }
        } else {
          if (pl.x < homeMin1) {
            homeMin2 = homeMin1;
            homeMin1 = pl.x;
          } else if (pl.x < homeMin2) {
            homeMin2 = pl.x;
          }
        }
      }
      const awayOffsideLine = awayMax2 > -900 ? awayMax2 : this.spec.halfL * 0.5;
      const homeOffsideLine = homeMin2 < 900 ? homeMin2 : -this.spec.halfL * 0.5;
      const signalFlag = this.phase === 'OFFSIDE' || this.phase === 'THROW_IN' || this.phase === 'CORNER';

      for (const lm of this.linesmen) {
        const targetX = clamp(
          lm.zSide > 0 ? Math.max(0, Math.min(awayOffsideLine, this.spec.halfL - 2)) : Math.min(0, Math.max(homeOffsideLine, -this.spec.halfL + 2)),
          -this.spec.halfL + 1.5,
          this.spec.halfL - 1.5,
        );
        const dx = targetX - lm.x;
        const speedLm = Math.min(7.5, Math.abs(dx) * 3.2);
        lm.x = THREE.MathUtils.lerp(lm.x, targetX, 1 - Math.exp(-3.6 * dt));
        lm.rig.root.position.set(lm.x, 0, lm.zSide * (this.spec.halfW + 1.35));
        // Always face inward toward the pitch with slight shuffle toward run direction
        const baseYaw = lm.zSide > 0 ? Math.PI : 0;
        lm.rig.root.rotation.y = baseYaw + clamp(dx * 0.08, -0.35, 0.35);

        if (speedLm > 0.35) {
          lm.phase += dt * (4.2 + speedLm * 0.85);
          const ls = Math.sin(lm.phase);
          lm.rig.leftLeg.rotation.x = ls * 0.45;
          lm.rig.rightLeg.rotation.x = -ls * 0.45;
          lm.rig.leftArm.rotation.x = -ls * 0.38;
        } else {
          lm.rig.leftLeg.rotation.x = 0;
          lm.rig.rightLeg.rotation.x = 0;
          lm.rig.leftArm.rotation.x = 0;
        }
        // Raise checkered flag arm briskly when signaling OFFSIDE / THROW_IN / CORNER!
        lm.rig.rightArm.rotation.x = signalFlag ? -2.75 : -0.35 + Math.sin(lm.phase * 0.5) * 0.08;
        lm.rig.rightArm.rotation.z = signalFlag ? -0.18 : 0;
      }
    }

    // Subtle LED ad board scroll & crowd celebration bounce on goal
    if (this.stadium) {
      this.stadium.adBoardTex.offset.x = (this.stadium.adBoardTex.offset.x + dt * 0.045) % 1;
      if (this.phase === 'GOAL_CELEBRATION') {
        const bounce = Math.abs(Math.sin(performance.now() * 0.012)) * 0.45;
        this.crowdLiftMat.makeTranslation(0, bounce, 0);
        const count = Math.min(240, this.stadium.crowdBaseMatrices.length);
        for (let i = 0; i < count; i++) {
          this.crowdTmpMat.multiplyMatrices(this.crowdLiftMat, this.stadium.crowdBaseMatrices[i]);
          this.stadium.crowdMesh.setMatrixAt(i, this.crowdTmpMat);
        }
        this.stadium.crowdMesh.instanceMatrix.needsUpdate = true;
      }
    }
    void _vec3;
    void _targetVec;
  }

  private emitSnapshot(): void {
    const active = this.activeHumanPlayer;
    const snap: MatchSnapshot = {
      phase: this.phase,
      half: this.half,
      clockSeconds: this.clockSeconds,
      scoreHome: this.stats.homeScore,
      scoreAway: this.stats.awayScore,
      paused: this.paused,
      activePlayerName: active
        ? this.settings.language === 'ar'
          ? active.profile.nameAr
          : active.profile.name
        : '',
      activePlayerNumber: active?.profile.number ?? 0,
      activePlayerStamina: Math.round(active?.stamina ?? 100),
      activePlayerHasBall: Boolean(active && this.ball.owner === active),
      activePlayerRole: active?.profile.position ?? 'ST',
      hasTeamPossession: this.ball.owner?.team === 'home',
      setPieceTeam: this.setPieceTeam,
      lastEventText: this.lastEventText,
      commentaryText: this.commentator.getText(),
      lastScorerName: this.lastScorerName,
      lastScorerTeam: this.lastScorerTeam,
      lastScorerPlayer: this.lastScorerPlayer?.profile ?? null,
      chargeType: this.chargeType,
      chargePower: this.chargePower,
      inThrowIn: this.phase === 'THROW_IN',
      inThrowInHuman: this.phase === 'THROW_IN' && this.setPieceTeam === 'home',
      inCorner: this.phase === 'CORNER',
      inCornerHuman: this.phase === 'CORNER' && this.setPieceTeam === 'home',
      stats: { ...this.stats },
      homeKit: this.homeKit,
      awayKit: this.awayKit,
      speedKmh: Math.round(Math.hypot(this.ball.vx, this.ball.vz) * 3.6),
      lastShotKmh: this.lastShotKmh,
      coinsAwarded: this.coinsAwarded,
      isLocalMP: this.matchContext === 'LOCAL_MP' || this.matchContext === 'REMOTE_LAN',
      awayActiveName: this.awayHumanPlayer
        ? this.settings.language === 'ar'
          ? this.awayHumanPlayer.profile.nameAr
          : this.awayHumanPlayer.profile.name
        : '',
      activeSkillLabel: this.activeSkillLabel,
      introProgress:
        this.phase === 'INTRO_CINEMATIC'
          ? clamp(1 - this.phaseTimer / this.introDuration, 0, 1)
          : 1,
      homeTeamName: this.settings.language === 'ar' ? this.homeKit.nameAr : this.homeKit.name,
      awayTeamName: this.settings.language === 'ar' ? this.awayKit.nameAr : this.awayKit.name,
      coachName:
        this.settings.language === 'ar'
          ? getCoachById(this.settings.coachId).nameAr
          : getCoachById(this.settings.coachId).name,
      coachTacticLabel:
        this.settings.language === 'ar'
          ? getCoachById(this.settings.coachId).tacticLabelAr
          : getCoachById(this.settings.coachId).tacticLabel,
      teamChemistry: this.teamChemistry,
      subsRemaining: this.subsRemaining,
      counterAttackActive: this.counterAttackTimer > 0 && this.counterAttackTeam === 'home',
      addedMinutes: this.addedMinutes,
      highlights: this.paused || this.phase === 'HALFTIME' || this.phase === 'FULLTIME' ? [...this.highlights] : this.highlights.slice(0, 3),
      minimap: {
        halfL: this.spec.halfL,
        halfW: this.spec.halfW,
        ballX: this.ball.x,
        ballZ: this.ball.z,
        players: this.players
          .filter((p) => !p.sentOff)
          .map((p) => ({
            x: p.x,
            z: p.z,
            team: p.team,
            active: p === active,
            hasBall: this.ball.owner === p,
            isGK: p.isGK,
          })),
      },
    };
    this.onSnapshot(snap);
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    clearTimeout(this.rafId);
    this.resizeObserver.disconnect();
    window.removeEventListener('keydown', this.keyDownHandler);
    window.removeEventListener('keyup', this.keyUpHandler);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.contextLostHandler);
    this.lanChannel?.close();
    this.commentator.clear();
    this.audio.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
