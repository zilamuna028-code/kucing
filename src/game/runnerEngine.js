import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { runnerAudio } from './audio.js';
import { getCatById } from './cats.js';
import {
  COIN_MESSAGES,
  DISTANCE_MESSAGES,
  DODGE_MESSAGES,
  FOOD_MESSAGES,
  GAME_OVER_LINES,
  HEART_MESSAGES,
  LEVEL_CLEAR_MESSAGES,
  LOVE_BURST_MESSAGES,
  SECRET_MESSAGES,
  SPECIAL_MILESTONE_MESSAGE,
  pickRandom,
} from './messages.js';
import {
  buildCatModel,
  buildChaserModel,
  buildCollectibleModel,
  buildObstacleModel,
  buildRoadSegment,
  createSharedAssets,
} from './models.js';
import {
  createBuildingFacadeTexture,
  createCatFaceTexture,
  createCatFurTexture,
  createChaserFaceTexture,
  createCrateTexture,
  createHazardStripeTexture,
  createRoadTexture,
  createShadowBlobTexture,
  createSidewalkTexture,
} from './textures.js';

const LANE_X = [-2.65, 0, 2.65];
const SEG_LENGTH = 24;
const SEG_COUNT = 6;
const GRAVITY = 38;
const JUMP_VEL = 14.4;
const SLIDE_DURATION = 0.72;
const BASE_SPEED = 16.5;
const MAX_SPEED = 33.5;

const DISTANCE_TRIGGERS = [120, 200, 350, 500, 750, 1000];
const LEVEL_CLEAR_TRIGGERS = [100, 300, 600];

const _vCamPos = new THREE.Vector3();
const _vCamLook = new THREE.Vector3();

function detectSoftwareWebGL() {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return false;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (!ext) return false;
    const renderer = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '');
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(renderer);
  } catch {
    return false;
  }
}

export class RunnerEngine {
  constructor(container, callbacks = {}, initialOptions = {}) {
    this.container = container;
    this.callbacks = callbacks;

    this.state = 'menu'; // 'menu' | 'select' | 'settings' | 'playing' | 'paused' | 'caught' | 'gameover'
    this.currentCatId = initialOptions.catId || 'oren';
    this.showZezeNotes =
      initialOptions.showZezeNotes !== undefined ? Boolean(initialOptions.showZezeNotes) : true;
    this.catTextureCache = new Map();

    // Preview turntable state (used on PILIH KUCING screen)
    this.previewAngle = 0;
    this.previewSpinVel = 0;
    this.previewHop = 0;
    this.isDraggingPreview = false;

    this.lane = 1;
    this.targetX = LANE_X[1];
    this.playerX = LANE_X[1];
    this.playerY = 0;
    this.velY = 0;
    this.isJumping = false;
    this.jumpBufferTimer = 0;
    this.slideTimer = 0;
    this.stumbleTimer = 0;
    this.invulnTimer = 0;
    this.loveExprTimer = 0;
    this.caughtTimer = 0;

    this.speed = BASE_SPEED;
    this.distance = 0;
    this.score = 0;
    this.coins = 0;
    this.hearts = 0;
    this.secretsFound = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.chaseDistance = 5.4;
    this.dangerActive = false;
    this.recoverTimer = 0;

    this.spawnTimer = 0.85;
    this.rowCount = 0;
    this.rowsPassed = 0;
    this.nextDodgeNoteAt = 7;
    this.nextCoinNoteAt = 16;
    this.nextDistanceIdx = 0;
    this.nextLevelIdx = 0;
    this.special250Done = false;
    this.noteCooldown = 0;

    this.stepAccum = 0;
    this.runTime = 0;
    this.shakeTime = 0;
    this.shakeMag = 0;
    this.hudSyncAccum = 0;

    this.obstacles = [];
    this.collectibles = [];
    this.particles = [];
    this.roadSegments = [];
    this.cat = null;

    this.disposed = false;
    this.rafId = 0;
    this.lastFrameMs = performance.now();
    this.fencePending = false;
    this.softGl = detectSoftwareWebGL();

    this._initScene();
    this._bindInputs();
    this._emitHud(true);

    this.tick = this.tick.bind(this);
    this.rafId = requestAnimationFrame(this.tick);
  }

  _getCatTextures(catConfig) {
    if (this.catTextureCache.has(catConfig.id)) {
      return this.catTextureCache.get(catConfig.id);
    }
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    const pack = {
      fur: createCatFurTexture(maxAniso, catConfig),
      faces: {
        happy: createCatFaceTexture('happy', maxAniso, catConfig),
        surprised: createCatFaceTexture('surprised', maxAniso, catConfig),
        dizzy: createCatFaceTexture('dizzy', maxAniso, catConfig),
        love: createCatFaceTexture('love', maxAniso, catConfig),
      },
    };
    this.catTextureCache.set(catConfig.id, pack);
    return pack;
  }

  _swapCatMesh(catId, withHop = true) {
    const config = getCatById(catId);
    this.currentCatId = config.id;

    if (this.cat) {
      this.scene.remove(this.cat.root);
      this.cat.root.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material && obj.material !== this.shared.materials.shadow) {
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
    }

    const catTextures = this._getCatTextures(config);
    this.cat = buildCatModel(catTextures, this.shared.materials.shadow, config);
    this.cat.root.rotation.y = this.state === 'playing' ? Math.PI : this.previewAngle;
    this.cat.root.position.set(this.playerX, this.playerY, 0);
    this.scene.add(this.cat.root);

    if (withHop) {
      this.previewHop = 0.42;
      this.previewSpinVel = 1.6;
    }
  }

  _initScene() {
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.softGl,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(this.softGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    if (!this.softGl) {
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    }

    this.container.innerHTML = '';
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#9ad8ff');
    this.scene.fog = new THREE.Fog('#c8eaff', 42, 128);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envTarget.texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(58, w / h, 0.1, 180);

    const hemi = new THREE.HemisphereLight('#c7eaff', '#f4d3b0', 0.92);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight('#fff2db', 1.45);
    sun.position.set(14, 24, 16);
    if (!this.softGl) {
      sun.castShadow = true;
      sun.shadow.mapSize.set(1024, 1024);
      sun.shadow.camera.near = 2;
      sun.shadow.camera.far = 75;
      sun.shadow.camera.left = -16;
      sun.shadow.camera.right = 16;
      sun.shadow.camera.top = 24;
      sun.shadow.camera.bottom = -20;
      sun.shadow.bias = -0.0008;
    }
    this.scene.add(sun);
    this.scene.add(sun.target);
    sun.target.position.set(0, 0, -10);

    const rim = new THREE.DirectionalLight('#ffccd5', 0.48);
    rim.position.set(-10, 10, -22);
    this.scene.add(rim);

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = {
      road: createRoadTexture(maxAniso),
      sidewalk: createSidewalkTexture(maxAniso),
      chaserFace: createChaserFaceTexture(maxAniso),
      hazard: createHazardStripeTexture(maxAniso),
      crate: createCrateTexture(maxAniso),
      shadow: createShadowBlobTexture(),
    };

    this.shared = createSharedAssets(this.textures);
    this.shared.buildingMats = this.shared.buildingPalettes.map(
      (p) =>
        new THREE.MeshStandardMaterial({
          map: createBuildingFacadeTexture(p.base, p.accent, p.lit, maxAniso),
          roughness: 0.72,
          metalness: 0.06,
        }),
    );

    // Puffy stylized clouds
    this.cloudGroup = new THREE.Group();
    const cloudMat = new THREE.MeshBasicMaterial({
      color: '#ffffff',
      transparent: true,
      opacity: 0.88,
    });
    for (let i = 0; i < 8; i += 1) {
      const puff = new THREE.Group();
      const s = 1.6 + Math.random() * 1.4;
      const c1 = new THREE.Mesh(new THREE.SphereGeometry(s, 8, 8), cloudMat);
      const c2 = new THREE.Mesh(new THREE.SphereGeometry(s * 0.72, 8, 8), cloudMat);
      c2.position.set(s * 0.85, -0.25, 0);
      const c3 = new THREE.Mesh(new THREE.SphereGeometry(s * 0.65, 8, 8), cloudMat);
      c3.position.set(-s * 0.8, -0.3, 0);
      puff.add(c1, c2, c3);
      puff.scale.y = 0.58;
      puff.position.set(
        (Math.random() - 0.5) * 85,
        18 + Math.random() * 12,
        -55 - Math.random() * 60,
      );
      this.cloudGroup.add(puff);
    }
    this.scene.add(this.cloudGroup);

    const sunDisc = new THREE.Mesh(
      new THREE.CircleGeometry(7.5, 24),
      new THREE.MeshBasicMaterial({ color: '#fff7cc', fog: false }),
    );
    sunDisc.position.set(-22, 34, -125);
    this.scene.add(sunDisc);

    // Seamless road segments
    for (let i = 0; i < SEG_COUNT; i += 1) {
      const seg = buildRoadSegment(SEG_LENGTH, this.shared);
      seg.position.z = 18 - i * SEG_LENGTH;
      this.scene.add(seg);
      this.roadSegments.push(seg);
    }

    // Selected Hero Cat & Enemy Chaser
    this._swapCatMesh(this.currentCatId, false);

    this.chaser = buildChaserModel(this.textures, this.shared.materials.shadow);
    this.chaser.root.rotation.y = Math.PI;
    this.chaser.root.position.set(0, 0, 5.4);
    this.scene.add(this.chaser.root);

    this.camera.position.set(1.8, 2.05, 3.65);
    this.camera.lookAt(0, 1.05, 0);

    this._onResize = () => {
      if (this.disposed) return;
      const rw = Math.max(1, this.container.clientWidth);
      const rh = Math.max(1, this.container.clientHeight);
      this.camera.aspect = rw / rh;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(rw, rh);
    };
    window.addEventListener('resize', this._onResize);
  }

  _bindInputs() {
    this._onKeyDown = (e) => {
      if (e.repeat) return;
      const key = e.key.toLowerCase();
      if (key === 'p' || key === 'escape') {
        if (this.state === 'playing') this.pause();
        else if (this.state === 'paused') this.resume();
        return;
      }
      if (this.state !== 'playing') {
        if (
          (key === ' ' || key === 'enter') &&
          (this.state === 'menu' || this.state === 'gameover')
        ) {
          e.preventDefault();
          this.start();
        }
        return;
      }
      if (key === 'arrowleft' || key === 'a') {
        e.preventDefault();
        this.moveLeft();
      } else if (key === 'arrowright' || key === 'd') {
        e.preventDefault();
        this.moveRight();
      } else if (key === 'arrowup' || key === 'w' || key === ' ') {
        e.preventDefault();
        this.jump();
      } else if (key === 'arrowdown' || key === 's') {
        e.preventDefault();
        this.slide();
      }
    };
    window.addEventListener('keydown', this._onKeyDown);

    let startX = 0;
    let startY = 0;
    let lastX = 0;
    let tracking = false;
    let handled = false;

    this._onPointerDown = (e) => {
      if (this.state === 'select') {
        this.isDraggingPreview = true;
        lastX = e.clientX;
        return;
      }
      if (this.state !== 'playing') return;
      runnerAudio.unlock();
      tracking = true;
      handled = false;
      startX = e.clientX;
      startY = e.clientY;
    };

    this._onPointerMove = (e) => {
      if (this.isDraggingPreview && this.state === 'select') {
        const dx = e.clientX - lastX;
        lastX = e.clientX;
        this.previewAngle += dx * 0.015;
        this.previewSpinVel = dx * 0.04;
        return;
      }
      if (!tracking || handled || this.state !== 'playing') return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      const threshold = 26;
      if (Math.abs(dx) < threshold && Math.abs(dy) < threshold) return;
      handled = true;
      if (Math.abs(dx) > Math.abs(dy)) {
        if (dx > 0) this.moveRight();
        else this.moveLeft();
      } else if (dy < 0) {
        this.jump();
      } else {
        this.slide();
      }
    };

    this._onPointerUp = () => {
      tracking = false;
      handled = false;
      this.isDraggingPreview = false;
    };

    this.container.addEventListener('pointerdown', this._onPointerDown, { passive: true });
    this.container.addEventListener('pointermove', this._onPointerMove, { passive: true });
    window.addEventListener('pointerup', this._onPointerUp, { passive: true });
    window.addEventListener('pointercancel', this._onPointerUp, { passive: true });
  }

  _clearDynamicEntities() {
    this.obstacles.forEach((o) => this.scene.remove(o.group));
    this.obstacles.length = 0;
    this.collectibles.forEach((c) => this.scene.remove(c.group));
    this.collectibles.length = 0;
    this.particles.forEach((p) => this.scene.remove(p.mesh));
    this.particles.length = 0;
  }

  setMode(mode) {
    if (mode === 'menu') {
      this.goToMenu();
      return;
    }
    this.state = mode;
    if (mode === 'select') {
      this._clearDynamicEntities();
      this.playerX = 0;
      this.playerY = 0;
      this.previewAngle = 0.22;
      this.cat?.bodyPivot.scale.set(1, 1, 1);
      this.cat?.bodyPivot.rotation.set(0, 0, 0);
      this.cat?.setExpression('happy');
      runnerAudio.stopMusic();
    }
    this.callbacks.onStateChange?.(mode);
  }

  goToMenu() {
    this._clearDynamicEntities();
    runnerAudio.stopMusic();
    this.state = 'menu';
    this.lane = 1;
    this.targetX = 0;
    this.playerX = 0;
    this.playerY = 0;
    this.velY = 0;
    this.isJumping = false;
    this.slideTimer = 0;
    this.stumbleTimer = 0;
    this.invulnTimer = 0;
    this.dangerActive = false;
    this.chaseDistance = 5.4;
    this.previewAngle = 0;
    this.cat?.root.position.set(0, 0, 0);
    this.cat?.bodyPivot.scale.set(1, 1, 1);
    this.cat?.bodyPivot.rotation.set(0, 0, 0);
    this.cat?.setExpression('happy');
    this.callbacks.onStateChange?.('menu');
  }

  setCat(catId, withHop = true) {
    this._swapCatMesh(catId, withHop);
  }

  setShowZezeNotes(value) {
    this.showZezeNotes = Boolean(value);
  }

  start() {
    runnerAudio.unlock();
    this._clearDynamicEntities();

    this.state = 'playing';
    this.lane = 1;
    this.targetX = LANE_X[1];
    this.playerX = LANE_X[1];
    this.playerY = 0;
    this.velY = 0;
    this.isJumping = false;
    this.jumpBufferTimer = 0;
    this.slideTimer = 0;
    this.stumbleTimer = 0;
    this.invulnTimer = 0;
    this.loveExprTimer = 0;
    this.caughtTimer = 0;

    this.speed = BASE_SPEED;
    this.distance = 0;
    this.score = 0;
    this.coins = 0;
    this.hearts = 0;
    this.secretsFound = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.chaseDistance = 5.4;
    this.dangerActive = false;
    this.recoverTimer = 0;

    this.spawnTimer = 0.7;
    this.rowCount = 0;
    this.rowsPassed = 0;
    this.nextDodgeNoteAt = 7;
    this.nextCoinNoteAt = 16;
    this.nextDistanceIdx = 0;
    this.nextLevelIdx = 0;
    this.special250Done = false;
    this.noteCooldown = 2.0;
    this.shakeTime = 0;

    this.cat.root.rotation.set(0, Math.PI, 0);
    this.cat.root.position.set(0, 0, 0);
    this.cat.bodyPivot.rotation.set(0, 0, 0);
    this.cat.bodyPivot.scale.set(1, 1, 1);
    this.cat.setExpression('happy');

    this.chaser.root.position.set(0, 0, this.chaseDistance);
    this.chaser.bodyPivot.rotation.set(0, 0, 0);

    runnerAudio.startMusic();
    this._emitHud(true);
    this.callbacks.onStateChange?.('playing');
  }

  restart() {
    this.start();
  }

  pause() {
    if (this.state !== 'playing') return;
    this.state = 'paused';
    runnerAudio.stopMusic();
    this.callbacks.onStateChange?.('paused');
  }

  resume() {
    if (this.state !== 'paused') return;
    this.state = 'playing';
    this.lastFrameMs = performance.now();
    runnerAudio.startMusic();
    this.callbacks.onStateChange?.('playing');
  }

  toggleMute(muted) {
    runnerAudio.setMuted(muted);
    if (!muted && this.state === 'playing') {
      runnerAudio.startMusic();
    }
  }

  setMusicEnabled(enabled) {
    runnerAudio.setMusicEnabled(enabled);
    if (enabled && this.state === 'playing') {
      runnerAudio.startMusic();
    }
  }

  moveLeft() {
    if (this.state !== 'playing') return;
    if (this.lane > 0) {
      this.lane -= 1;
      this.targetX = LANE_X[this.lane];
      runnerAudio.playLane();
    }
  }

  moveRight() {
    if (this.state !== 'playing') return;
    if (this.lane < 2) {
      this.lane += 1;
      this.targetX = LANE_X[this.lane];
      runnerAudio.playLane();
    }
  }

  jump() {
    if (this.state !== 'playing') return;
    runnerAudio.unlock();
    this.jumpBufferTimer = 0.14;
    if (!this.isJumping) {
      this._doJump();
    }
  }

  _doJump() {
    this.isJumping = true;
    this.jumpBufferTimer = 0;
    this.slideTimer = 0;
    this.velY = JUMP_VEL;
    runnerAudio.playJump();
  }

  slide() {
    if (this.state !== 'playing') return;
    runnerAudio.unlock();
    if (this.isJumping) {
      this.velY = -28;
    }
    this.slideTimer = SLIDE_DURATION;
    runnerAudio.playSlide();
  }

  _emitZezeNote(text, kind = 'love', force = false) {
    if (!this.showZezeNotes && kind !== 'danger') return;
    if (!force && this.noteCooldown > 0) return;
    this.noteCooldown = force ? 3.2 : 6.2;
    this.callbacks.onToast?.(text, kind);
  }

  triggerLoveBurst() {
    runnerAudio.unlock();
    runnerAudio.playLoveBurst();
    if (this.state === 'playing' || this.state === 'menu' || this.state === 'select') {
      this.loveExprTimer = 1.6;
      this.cat?.setExpression('love');
    }
    for (let i = 0; i < 10; i += 1) {
      const mesh = new THREE.Mesh(this.shared.geometries.heart, this.shared.materials.heart);
      mesh.scale.setScalar(0.32 + Math.random() * 0.24);
      mesh.position.set(
        this.playerX + (Math.random() - 0.5) * 1.4,
        1.1 + Math.random() * 0.6,
        (Math.random() - 0.5) * 1.0,
      );
      this.scene.add(mesh);
      this.particles.push({
        mesh,
        vx: (Math.random() - 0.5) * 3.8,
        vy: 3.4 + Math.random() * 3.2,
        vz: (Math.random() - 0.5) * 2.4,
        life: 0,
        maxLife: 1.05 + Math.random() * 0.45,
        spin: (Math.random() - 0.5) * 5,
      });
    }
    this._emitZezeNote(pickRandom(LOVE_BURST_MESSAGES), 'love', true);
  }

  _spawnSparkles(x, y, z, color = '#facc15', count = 6, isHeart = false) {
    const colors = Array.isArray(color) ? color : [color];
    for (let i = 0; i < count; i += 1) {
      const mat = isHeart
        ? this.shared.materials.heart
        : new THREE.MeshBasicMaterial({ color: colors[i % colors.length] });
      const mesh = isHeart
        ? new THREE.Mesh(this.shared.geometries.heart, mat)
        : new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.2), mat);
      mesh.scale.setScalar(isHeart ? 0.3 : 1);
      mesh.position.set(x, y, z);
      this.scene.add(mesh);
      this.particles.push({
        mesh,
        vx: (Math.random() - 0.5) * 5.2,
        vy: 3.2 + Math.random() * 4.2,
        vz: (Math.random() - 0.5) * 3.4,
        life: 0,
        maxLife: 0.72 + Math.random() * 0.38,
        spin: (Math.random() - 0.5) * 8,
      });
    }
  }

  _triggerSpecial250Surprise() {
    this.special250Done = true;
    this.score += 250;
    this.coins += 20;
    this.loveExprTimer = 3.0;
    this.cat?.setExpression('love');
    runnerAudio.playSpecialSurprise();

    // Big rainbow & heart confetti shower in 3D!
    this._spawnSparkles(
      this.playerX,
      2.2,
      -0.8,
      ['#facc15', '#fb7185', '#38bdf8', '#4ade80', '#c084fc'],
      22,
      false,
    );
    this._spawnSparkles(this.playerX, 1.8, -0.4, '#fb7185', 10, true);

    this.callbacks.onSpecialSurprise?.(SPECIAL_MILESTONE_MESSAGE);
  }

  _spawnRow() {
    this.rowCount += 1;
    const spawnZ = -96;
    const lanes = [0, 1, 2];

    const safeLane = lanes[Math.floor(Math.random() * lanes.length)];
    const difficulty = Math.min(1, this.distance / 650);

    const otherLanes = lanes.filter((l) => l !== safeLane);
    const obstacleCount = Math.random() < 0.35 + difficulty * 0.42 ? 2 : 1;

    const chosenLanes =
      obstacleCount === 2 ? otherLanes : [otherLanes[Math.floor(Math.random() * otherLanes.length)]];

    chosenLanes.forEach((l) => {
      const r = Math.random();
      let type = 'fence';
      if (this.rowCount < 3) {
        type = r < 0.5 ? 'fence' : 'box';
      } else if (r < 0.22) {
        type = 'vehicle';
      } else if (r < 0.44) {
        type = 'fence';
      } else if (r < 0.64) {
        type = 'highBarrier';
      } else if (r < 0.82) {
        type = 'box';
      } else {
        type = 'rock';
      }

      const obs = buildObstacleModel(type, this.shared);
      obs.group.position.set(LANE_X[l], 0, spawnZ + (type === 'vehicle' ? -1.4 : 0));
      this.scene.add(obs.group);
      this.obstacles.push({ ...obs, lane: l, hit: false, counted: false, type });

      if (obs.canJumpOver && Math.random() < 0.58) {
        for (let i = -1; i <= 1; i += 1) {
          const arcY = i === 0 ? 2.55 : 1.75;
          this._spawnCollectible('coin', LANE_X[l], arcY, spawnZ + i * 2.1);
        }
      }
    });

    // Safe lane rewards: secret star letter, heart, food, gift, or coin row!
    const rewardRoll = Math.random();
    if (this.rowCount > 4 && rewardRoll < 0.06) {
      this._spawnCollectible('secret', LANE_X[safeLane], 1.38, spawnZ);
    } else if (this.rowCount > 2 && rewardRoll < 0.14) {
      this._spawnCollectible('heart', LANE_X[safeLane], 1.25, spawnZ);
    } else if (this.rowCount > 3 && rewardRoll < 0.22) {
      this._spawnCollectible('food', LANE_X[safeLane], 1.15, spawnZ);
    } else if (this.rowCount > 5 && rewardRoll < 0.265) {
      this._spawnCollectible('mystery', LANE_X[safeLane], 1.25, spawnZ);
    } else if (Math.random() < 0.82) {
      const count = 3 + Math.floor(Math.random() * 2);
      for (let i = 0; i < count; i += 1) {
        this._spawnCollectible('coin', LANE_X[safeLane], 1.0, spawnZ - i * 2.4 + 2.2);
      }
    }
  }

  _spawnCollectible(type, x, y, z) {
    const group = buildCollectibleModel(type, this.shared);
    group.position.set(x, y, z);
    this.scene.add(group);
    this.collectibles.push({
      type,
      group,
      baseY: y,
      phase: Math.random() * Math.PI * 2,
      collected: false,
    });
  }

  _triggerStumble(obs) {
    obs.hit = true;
    this.combo = 0;
    this.shakeTime = 0.28;
    this.shakeMag = 0.34;

    if (this.dangerActive || this.chaseDistance <= 2.35) {
      this._triggerCaught();
      return;
    }

    runnerAudio.playStumble();
    this.stumbleTimer = 0.55;
    this.invulnTimer = 0.95;
    this.chaseDistance = 1.95;
    this.dangerActive = true;
    this.recoverTimer = 6.8;
    this.speed = Math.max(BASE_SPEED * 0.92, this.speed - 2.6);
    this.cat.setExpression('surprised');
    this._emitZezeNote('Woi, fokus! Jangan sampai ketangkep.', 'danger', true);
  }

  _triggerCaught() {
    this.state = 'caught';
    this.caughtTimer = 0;
    this.chaseDistance = 1.25;
    this.dangerActive = true;
    this.cat.setExpression('dizzy');
    runnerAudio.playCaught();
    this.shakeTime = 0.36;
    this.shakeMag = 0.48;
    this.callbacks.onStateChange?.('caught');
  }

  _finishGameOver() {
    this.state = 'gameover';
    this.callbacks.onGameOver?.({
      score: Math.floor(this.score),
      distance: Math.floor(this.distance),
      coins: this.coins,
      hearts: this.hearts,
      secrets: this.secretsFound,
      line: pickRandom(GAME_OVER_LINES),
    });
  }

  _emitHud(force = false) {
    if (!force && this.hudSyncAccum < 0.08) return;
    this.hudSyncAccum = 0;
    this.callbacks.onHudUpdate?.({
      score: Math.floor(this.score),
      distance: Math.floor(this.distance),
      coins: this.coins,
      hearts: this.hearts,
      secrets: this.secretsFound,
      danger: this.dangerActive,
    });
  }

  _updateCatAnimation(dt) {
    const t = this.runTime;
    if (!this.cat) return;

    if (this.state === 'select') {
      // Interactive 3D character showcase turntable!
      if (!this.isDraggingPreview) {
        this.previewAngle += (this.previewSpinVel + 0.32) * dt;
        this.previewSpinVel *= Math.pow(0.08, dt);
      }
      if (this.previewHop > 0) {
        this.previewHop = Math.max(0, this.previewHop - dt * 1.45);
      }
      const hopY = Math.sin(this.previewHop * Math.PI) * 0.42;
      this.cat.root.rotation.y = this.previewAngle;
      this.cat.root.position.set(0, hopY + Math.abs(Math.sin(t * 3.4)) * 0.05, 0);
      this.cat.bodyPivot.rotation.set(0, 0, Math.sin(t * 2.1) * 0.03);
      this.cat.armL.rotation.x = -0.35 + Math.sin(t * 4.2) * 0.28;
      this.cat.armR.rotation.x = -0.35 - Math.sin(t * 4.2) * 0.28;
      this.cat.legL.rotation.x = 0;
      this.cat.legR.rotation.x = 0;
      this.cat.tailPivot.rotation.y = Math.sin(t * 4.8) * 0.5;
      this.cat.head.rotation.z = Math.sin(t * 2.0) * 0.08;
      this.cat.head.rotation.y = Math.sin(t * 1.3) * 0.1;
      if (this.cat.cape) this.cat.cape.rotation.x = 0.34 + Math.sin(t * 4.5) * 0.1;
      this.cat.shadow.position.y = 0.02 - this.cat.root.position.y;
      return;
    }

    if (this.state === 'menu' || this.state === 'settings') {
      this.cat.root.rotation.y = Math.sin(t * 0.65) * 0.32;
      this.cat.root.position.set(0, Math.abs(Math.sin(t * 3.8)) * 0.08, 0);
      this.cat.bodyPivot.rotation.set(0, 0, Math.sin(t * 2.4) * 0.04);
      this.cat.armL.rotation.x = -0.35 + Math.sin(t * 4.5) * 0.25;
      this.cat.armR.rotation.x = -0.35 - Math.sin(t * 4.5) * 0.25;
      this.cat.legL.rotation.x = 0;
      this.cat.legR.rotation.x = 0;
      this.cat.tailPivot.rotation.y = Math.sin(t * 4.2) * 0.45;
      this.cat.tailPivot.rotation.x = 0;
      this.cat.head.rotation.z = Math.sin(t * 1.9) * 0.08;
      this.cat.head.rotation.y = Math.sin(t * 1.1) * 0.14;
      if (this.cat.cape) this.cat.cape.rotation.x = 0.32 + Math.sin(t * 4.2) * 0.08;
      this.cat.shadow.position.y = 0.02 - this.cat.root.position.y;
      return;
    }

    if (this.state === 'caught') {
      this.cat.root.rotation.y = Math.PI + this.caughtTimer * 8.5;
      this.cat.bodyPivot.rotation.x = -0.25;
      this.cat.armL.rotation.x = -2.2;
      this.cat.armR.rotation.x = -2.2;
      this.cat.legL.rotation.x = 0.4;
      this.cat.legR.rotation.x = -0.4;
      return;
    }

    this.cat.root.rotation.y = Math.PI;
    const strideFreq = 11.5 + (this.speed - BASE_SPEED) * 0.32;
    const stride = t * strideFreq;

    if (this.slideTimer > 0) {
      this.cat.bodyPivot.scale.lerp(_vCamLook.set(1.06, 0.54, 1.08), Math.min(1, dt * 16));
      this.cat.bodyPivot.rotation.x = -0.58;
      this.cat.armL.rotation.x = -1.1;
      this.cat.armR.rotation.x = -1.1;
      this.cat.legL.rotation.x = 0.85;
      this.cat.legR.rotation.x = 0.7;
      this.cat.tailPivot.rotation.y = Math.sin(stride) * 0.25;
    } else if (this.isJumping) {
      this.cat.bodyPivot.scale.lerp(_vCamLook.set(0.95, 1.08, 0.95), Math.min(1, dt * 12));
      this.cat.bodyPivot.rotation.x = 0.18 - this.velY * 0.015;
      this.cat.armL.rotation.x = -1.25;
      this.cat.armR.rotation.x = -0.85;
      this.cat.legL.rotation.x = -0.55;
      this.cat.legR.rotation.x = 0.65;
      this.cat.tailPivot.rotation.y = Math.sin(t * 9) * 0.35;
    } else {
      this.cat.bodyPivot.scale.lerp(_vCamLook.set(1, 1, 1), Math.min(1, dt * 14));
      const bob = Math.abs(Math.sin(stride)) * 0.12;
      this.cat.bodyPivot.position.y = bob;
      this.cat.bodyPivot.rotation.x = 0.16;
      this.cat.legL.rotation.x = Math.sin(stride) * 0.9;
      this.cat.legR.rotation.x = -Math.sin(stride) * 0.9;
      this.cat.armL.rotation.x = -Math.sin(stride) * 0.82;
      this.cat.armR.rotation.x = Math.sin(stride) * 0.82;
      this.cat.tailPivot.rotation.y = Math.sin(stride * 0.6) * 0.42;
      this.cat.scarfTail1.rotation.x = 0.55 + Math.sin(stride * 1.4) * 0.25;
      this.cat.scarfTail2.rotation.x = 0.68 + Math.cos(stride * 1.4) * 0.25;
      if (this.cat.cape) this.cat.cape.rotation.x = 0.62 + Math.sin(stride * 1.2) * 0.18;
      this.cat.head.rotation.z = Math.sin(stride * 0.5) * 0.05;
    }

    const bank = (this.playerX - this.targetX) * 0.18;
    this.cat.bodyPivot.rotation.z = THREE.MathUtils.clamp(bank, -0.35, 0.35);

    this.cat.shadow.position.y = 0.02 - this.playerY;
    const shadowScale = Math.max(0.45, 1 - this.playerY * 0.18);
    this.cat.shadow.scale.setScalar(shadowScale);
  }

  _updateChaserAnimation(dt) {
    const t = this.runTime;
    if (this.state === 'menu' || this.state === 'select' || this.state === 'settings') {
      this.chaser.root.position.set(-2.6, 0, 8.2);
      return;
    }

    const stride = t * 12.2;
    this.chaser.root.position.x = THREE.MathUtils.lerp(
      this.chaser.root.position.x,
      this.playerX * 0.85,
      Math.min(1, dt * 6.5),
    );
    this.chaser.root.position.z = THREE.MathUtils.lerp(
      this.chaser.root.position.z,
      this.chaseDistance,
      Math.min(1, dt * 5.2),
    );

    if (this.state === 'caught') {
      this.chaser.bodyPivot.position.y = Math.abs(Math.sin(t * 9)) * 0.16;
      this.chaser.armR.rotation.x = -0.95 + Math.sin(t * 14) * 0.35;
      this.chaser.armL.rotation.x = -0.6;
      this.chaser.legL.rotation.x = 0;
      this.chaser.legR.rotation.x = 0;
      return;
    }

    this.chaser.bodyPivot.position.y = Math.abs(Math.sin(stride)) * 0.13;
    this.chaser.bodyPivot.rotation.x = 0.18;
    this.chaser.legL.rotation.x = Math.sin(stride) * 0.85;
    this.chaser.legR.rotation.x = -Math.sin(stride) * 0.85;
    this.chaser.armL.rotation.x = -Math.sin(stride) * 0.78;
    this.chaser.armR.rotation.x = -0.5 + Math.sin(stride) * 0.32;
  }

  _updateParticles(dt) {
    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.scene.remove(p.mesh);
        this.particles.splice(i, 1);
        continue;
      }
      p.vy -= 7.5 * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.mesh.rotation.y += p.spin * dt;
      const s = 1 - p.life / p.maxLife;
      p.mesh.scale.multiplyScalar(0.97 + s * 0.02);
    }
  }

  _stepWorld(dt) {
    this.runTime += dt;
    if (this.noteCooldown > 0) this.noteCooldown -= dt;

    if (this.loveExprTimer > 0) {
      this.loveExprTimer -= dt;
      if (this.loveExprTimer <= 0 && this.state === 'playing') {
        this.cat?.setExpression('happy');
      }
    }

    if (this.state === 'select') {
      // Soft calm backdrop scroll while showcasing chosen cat up close
      const gentle = 1.6 * dt;
      for (let i = 0; i < this.roadSegments.length; i += 1) {
        const seg = this.roadSegments[i];
        seg.position.z += gentle;
        if (seg.position.z > 24) seg.position.z -= SEG_LENGTH * SEG_COUNT;
      }
      this._updateCatAnimation(dt);
      this._updateChaserAnimation(dt);
      this._updateParticles(dt);

      // Frame cat cleanly in upper-middle viewport above bottom character selector card
      _vCamPos.set(0.0, 1.55, 3.65);
      _vCamLook.set(0, 0.72, 0);
      this.camera.position.lerp(_vCamPos, Math.min(1, dt * 5));
      this.camera.lookAt(_vCamLook);
      return;
    }

    if (this.state === 'menu' || this.state === 'settings') {
      const ambientScroll = 4.2 * dt;
      for (let i = 0; i < this.roadSegments.length; i += 1) {
        const seg = this.roadSegments[i];
        seg.position.z += ambientScroll;
        if (seg.position.z > 24) seg.position.z -= SEG_LENGTH * SEG_COUNT;
      }
      this._updateCatAnimation(dt);
      this._updateChaserAnimation(dt);
      this._updateParticles(dt);

      _vCamPos.set(Math.sin(this.runTime * 0.45) * 1.45 + 0.85, 2.05, 3.85);
      _vCamLook.set(0, 1.0, 0);
      this.camera.position.lerp(_vCamPos, Math.min(1, dt * 3));
      this.camera.lookAt(_vCamLook);
      return;
    }

    if (this.state === 'caught') {
      this.caughtTimer += dt;
      this._updateCatAnimation(dt);
      this._updateChaserAnimation(dt);
      this._updateParticles(dt);

      _vCamPos.set(this.playerX + 1.4, 2.55, 5.2);
      _vCamLook.set(this.playerX, 1.05, 0.5);
      this.camera.position.lerp(_vCamPos, Math.min(1, dt * 5));
      this.camera.lookAt(_vCamLook);

      if (this.caughtTimer >= 1.15) {
        this._finishGameOver();
      }
      return;
    }

    if (this.state !== 'playing') {
      return;
    }

    // Progressive speed ramp
    this.speed = Math.min(MAX_SPEED, this.speed + dt * 0.34);
    runnerAudio.setMusicSpeed(this.speed / BASE_SPEED);

    const dz = this.speed * dt;
    this.distance += dz * 0.42;
    this.score += dz * 0.85;

    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 0;
    }

    if (this.dangerActive) {
      this.recoverTimer -= dt;
      if (this.recoverTimer <= 0) {
        this.dangerActive = false;
        this.chaseDistance = 5.4;
      }
    }

    if (this.stumbleTimer > 0) {
      this.stumbleTimer -= dt;
      if (this.stumbleTimer <= 0 && this.loveExprTimer <= 0) {
        this.cat.setExpression('happy');
      }
    }
    if (this.invulnTimer > 0) this.invulnTimer -= dt;

    // 1. Special 250m surprise!
    if (!this.special250Done && this.distance >= 250) {
      this._triggerSpecial250Surprise();
    }

    // 2. Random distance notes from Zeze
    if (
      this.nextDistanceIdx < DISTANCE_TRIGGERS.length &&
      this.distance >= DISTANCE_TRIGGERS[this.nextDistanceIdx]
    ) {
      this.nextDistanceIdx += 1;
      runnerAudio.playMilestone();
      this._emitZezeNote(pickRandom(DISTANCE_MESSAGES), 'milestone', false);
    }

    // 3. Level-clear checkpoint notes
    if (
      this.nextLevelIdx < LEVEL_CLEAR_TRIGGERS.length &&
      this.distance >= LEVEL_CLEAR_TRIGGERS[this.nextLevelIdx]
    ) {
      this.nextLevelIdx += 1;
      this.score += 50;
      this._emitZezeNote(pickRandom(LEVEL_CLEAR_MESSAGES), 'milestone', false);
    }

    this.playerX = THREE.MathUtils.lerp(this.playerX, this.targetX, Math.min(1, dt * 15));

    if (this.jumpBufferTimer > 0) this.jumpBufferTimer -= dt;
    if (this.isJumping) {
      this.playerY += this.velY * dt;
      this.velY -= GRAVITY * dt;
      if (this.playerY <= 0) {
        this.playerY = 0;
        this.velY = 0;
        this.isJumping = false;
        if (this.jumpBufferTimer > 0) this._doJump();
      }
    } else {
      this.stepAccum += dt * (this.speed / BASE_SPEED);
      if (this.stepAccum >= 0.25 && this.slideTimer <= 0) {
        this.stepAccum = 0;
        runnerAudio.playStep();
      }
    }

    if (this.slideTimer > 0) this.slideTimer -= dt;

    this.cat.root.position.set(this.playerX, this.playerY, 0);

    for (let i = 0; i < this.roadSegments.length; i += 1) {
      const seg = this.roadSegments[i];
      seg.position.z += dz;
      if (seg.position.z > 24) seg.position.z -= SEG_LENGTH * SEG_COUNT;
    }

    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this._spawnRow();
      const baseInterval = Math.max(0.68, 1.32 - (this.speed - BASE_SPEED) * 0.03);
      this.spawnTimer = baseInterval + Math.random() * 0.22;
    }

    const pHalfW = 0.42;
    const pHalfD = 0.42;
    const pMinY = this.playerY;
    const pMaxY = this.playerY + (this.slideTimer > 0 ? 0.92 : 1.72);

    for (let i = this.obstacles.length - 1; i >= 0; i -= 1) {
      const obs = this.obstacles[i];
      const obsSpeed = obs.isVehicle ? dz * 1.18 : dz;
      obs.group.position.z += obsSpeed;

      const ox = obs.group.position.x;
      const oz = obs.group.position.z;

      if (!obs.hit && this.invulnTimer <= 0) {
        const hitX = Math.abs(this.playerX - ox) < pHalfW + obs.halfW * 0.82;
        const hitZ = Math.abs(oz) < pHalfD + obs.halfD * 0.84;
        const hitY = pMaxY > obs.minY + 0.08 && pMinY < obs.maxY - 0.14;
        if (hitX && hitZ && hitY) {
          this._triggerStumble(obs);
          if (this.state !== 'playing') break;
        }
      }

      // Count cleanly dodged obstacles -> occasional Zeze encouragement
      if (!obs.counted && !obs.hit && oz > 2.0) {
        obs.counted = true;
        this.rowsPassed += 1;
        if (this.rowsPassed >= this.nextDodgeNoteAt) {
          this.nextDodgeNoteAt += 10 + Math.floor(Math.random() * 6);
          if (Math.random() < 0.72) {
            this._emitZezeNote(pickRandom(DODGE_MESSAGES), 'milestone', false);
          }
        }
      }

      if (oz > 16) {
        this.scene.remove(obs.group);
        this.obstacles.splice(i, 1);
      }
    }

    for (let i = this.collectibles.length - 1; i >= 0; i -= 1) {
      const c = this.collectibles[i];
      c.group.position.z += dz;
      c.group.rotation.y += dt * (c.type === 'coin' ? 3.8 : 2.8);
      c.group.position.y = c.baseY + Math.sin(this.runTime * 4 + c.phase) * 0.16;

      if (!c.collected) {
        const dx = Math.abs(this.playerX - c.group.position.x);
        const dzItem = Math.abs(c.group.position.z);
        const dy = Math.abs(this.playerY + 0.85 - c.group.position.y);
        if (dx < 0.92 && dzItem < 0.95 && dy < 1.25) {
          c.collected = true;
          this.scene.remove(c.group);
          this.collectibles.splice(i, 1);

          if (c.type === 'coin') {
            this.coins += 1;
            this.combo += 1;
            this.comboTimer = 2.0;
            this.score += 10;
            runnerAudio.playCoin(this.combo);
            this._spawnSparkles(c.group.position.x, c.group.position.y, 0, '#facc15', 4);
            if (this.coins >= this.nextCoinNoteAt) {
              this.nextCoinNoteAt += 22 + Math.floor(Math.random() * 14);
              this._emitZezeNote(pickRandom(COIN_MESSAGES), 'coin', false);
            }
          } else if (c.type === 'heart') {
            this.hearts += 1;
            this.score += 35;
            this.loveExprTimer = 1.6;
            this.cat.setExpression('love');
            runnerAudio.playHeart();
            this._spawnSparkles(c.group.position.x, c.group.position.y, 0, '#fb7185', 7, true);
            this._emitZezeNote(pickRandom(HEART_MESSAGES), 'love', false);
          } else if (c.type === 'food') {
            this.score += 40;
            if (this.dangerActive) {
              this.recoverTimer = Math.min(this.recoverTimer, 2.5);
            }
            runnerAudio.playFood();
            this._spawnSparkles(c.group.position.x, c.group.position.y, 0, '#ffffff', 6);
            this._emitZezeNote(pickRandom(FOOD_MESSAGES), 'food', false);
          } else if (c.type === 'secret') {
            this.secretsFound += 1;
            this.coins += 15;
            this.score += 150;
            this.dangerActive = false;
            this.chaseDistance = 5.4;
            this.loveExprTimer = 2.2;
            this.cat.setExpression('love');
            runnerAudio.playSecret();
            this._spawnSparkles(
              c.group.position.x,
              c.group.position.y,
              0,
              ['#fde047', '#fb7185', '#38bdf8'],
              14,
              false,
            );
            this._spawnSparkles(c.group.position.x, c.group.position.y, 0, '#fb7185', 6, true);
            this._emitZezeNote(pickRandom(SECRET_MESSAGES), 'secret', true);
          } else if (c.type === 'mystery') {
            this.coins += 10;
            this.score += 100;
            this.dangerActive = false;
            this.chaseDistance = 5.4;
            runnerAudio.playMystery();
            this._spawnSparkles(c.group.position.x, c.group.position.y, 0, '#fde047', 10);
            this._emitZezeNote(pickRandom(SECRET_MESSAGES), 'mystery', true);
          }
          continue;
        }
      }

      if (c.group.position.z > 14) {
        this.scene.remove(c.group);
        this.collectibles.splice(i, 1);
      }
    }

    this._updateCatAnimation(dt);
    this._updateChaserAnimation(dt);
    this._updateParticles(dt);

    const speedFov = 58 + (this.speed - BASE_SPEED) * 0.42;
    this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, speedFov, Math.min(1, dt * 4));
    this.camera.updateProjectionMatrix();

    _vCamPos.set(this.playerX * 0.56, 4.45 + this.playerY * 0.25, 8.65);
    if (this.shakeTime > 0) {
      this.shakeTime -= dt;
      _vCamPos.x += (Math.random() - 0.5) * this.shakeMag;
      _vCamPos.y += (Math.random() - 0.5) * this.shakeMag;
    }
    this.camera.position.lerp(_vCamPos, Math.min(1, dt * 8));
    _vCamLook.set(this.playerX * 0.36, 1.35 + this.playerY * 0.15, -10);
    this.camera.lookAt(_vCamLook);

    this.hudSyncAccum += dt;
    this._emitHud(false);
  }

  _scheduleNextTick() {
    if (this.disposed) return;
    if (!this.softGl) {
      this.rafId = requestAnimationFrame(this.tick);
      return;
    }
    if (this.fencePending) return;
    const gl = this.renderer.getContext();
    if (gl && typeof gl.fenceSync === 'function') {
      this.fencePending = true;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const start = performance.now();
      const poll = () => {
        if (this.disposed) {
          gl.deleteSync(sync);
          return;
        }
        const status = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.SIGNALED || performance.now() - start >= 80) {
          gl.deleteSync(sync);
          this.fencePending = false;
          this.rafId = requestAnimationFrame(this.tick);
        } else {
          window.setTimeout(poll, 4);
        }
      };
      window.setTimeout(poll, 4);
    } else {
      this.rafId = requestAnimationFrame(this.tick);
    }
  }

  tick(now) {
    if (this.disposed) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrameMs) / 1000));
    this.lastFrameMs = now;

    this._stepWorld(dt);
    this.renderer.render(this.scene, this.camera);
    this._scheduleNextTick();
  }

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    runnerAudio.stopMusic();
    window.removeEventListener('resize', this._onResize);
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('pointerup', this._onPointerUp);
    window.removeEventListener('pointercancel', this._onPointerUp);
    this.container.removeEventListener('pointerdown', this._onPointerDown);
    this.container.removeEventListener('pointermove', this._onPointerMove);

    this._clearDynamicEntities();
    this.catTextureCache.forEach((pack) => {
      pack.fur.dispose();
      Object.values(pack.faces).forEach((tex) => tex.dispose());
    });
    this.catTextureCache.clear();

    this.scene.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else obj.material.dispose();
      }
    });
    if (this.envTarget) this.envTarget.dispose();
    this.renderer.dispose();
  }
}
