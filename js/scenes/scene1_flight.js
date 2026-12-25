import * as THREE from "../../vendor/three.module.min.js";
import { GIFT_CONFIG } from "../config.js";
import { createGlowTexture, createSnowflakeTexture } from "../textures.js";

const AURORA_VERT = /* glsl */ `
  varying vec2 vUv;
  uniform float uTime;
  void main() {
    vUv = uv;
    vec3 pos = position;
    float wave = sin(pos.x * 0.25 + uTime * 0.7) * 1.15 + cos(pos.x * 0.14 - uTime * 0.45) * 0.85;
    pos.z += wave;
    pos.y += sin(pos.x * 0.32 + uTime * 0.9) * 0.45;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const AURORA_FRAG = /* glsl */ `
  varying vec2 vUv;
  uniform float uTime;
  uniform float uOpacity;

  void main() {
    float curtain = sin(vUv.x * 18.0 + uTime * 1.1) * 0.5 + 0.5;
    float ribbon = sin(vUv.x * 7.0 - uTime * 0.65) * 0.5 + 0.5;
    float verticalFade = smoothstep(0.0, 0.28, vUv.y) * (1.0 - smoothstep(0.45, 1.0, vUv.y));
    float horizontalFade = smoothstep(0.0, 0.12, vUv.x) * (1.0 - smoothstep(0.88, 1.0, vUv.x));

    vec3 teal = vec3(0.24, 0.90, 0.85);
    vec3 emerald = vec3(0.32, 0.95, 0.64);
    vec3 violet = vec3(0.48, 0.42, 0.95);

    vec3 col = mix(teal, emerald, curtain * 0.65);
    col = mix(col, violet, pow(vUv.y, 1.4) * 0.55 * ribbon);

    float intensity = (0.35 + 0.65 * curtain * ribbon) * verticalFade * horizontalFade;
    gl_FragColor = vec4(col, intensity * uOpacity);
  }
`;

export class Scene1Flight {
  constructor(renderer, camera, audio, uiCallbacks) {
    this.renderer = renderer;
    this.camera = camera;
    this.audio = audio;
    this.ui = uiCallbacks;

    this.scene = new THREE.Scene();
    this.isPaused = false;
    this.mode = "flight"; // 'flight' | 'parachute' | 'landing' | 'done'
    this.modeTime = 0;

    this._textures = [];
    this._disposables = [];
    this._auroraUniforms = [];
    this._snowLayers = [];
    this._smokePuffs = [];
    this._trailParticles = [];
    this._burstParticles = [];
    this._scarfSegments = [];
    this._reindeerLegs = [];

    this._gaugeNorm = 0.5;
    this._landingStartPos = new THREE.Vector3();
    this._landingTarget = new THREE.Vector3(0, 2.35, 0);
    this._landingProgress = 0;
    this._completeFired = false;

    this._camTarget = new THREE.Vector3(0, 5.2, 0);
    this._camPos = new THREE.Vector3(2.8, 6.2, 13.5);
  }

  async init() {
    this.scene.background = new THREE.Color("#070d1f");
    this.scene.fog = new THREE.FogExp2("#09132b", 0.017);

    this._glowTex = this._trackTex(createGlowTexture(128));
    this._cyanGlowTex = this._trackTex(
      createGlowTexture(
        128,
        "rgba(180, 255, 250, 1)",
        "rgba(61, 230, 216, 0.55)",
        "rgba(61, 230, 216, 0)"
      )
    );
    this._snowTex = this._trackTex(createSnowflakeTexture(128));

    this._buildLights();
    this._buildSkyAndMoon();
    this._buildAurora();
    this._buildVillage();
    this._buildSnowParticles();
    this._buildSantaSleigh();
    this._buildParachuteSanta();
    this._buildSparkleTrailPool();
    this._buildBurstPool();

    return this;
  }

  _track(obj) {
    this._disposables.push(obj);
    return obj;
  }

  _trackTex(tex) {
    this._textures.push(tex);
    return tex;
  }

  _buildLights() {
    const hemi = new THREE.HemisphereLight("#6ea8ff", "#101a38", 0.85);
    this.scene.add(hemi);

    const moonLight = new THREE.DirectionalLight("#c8e2ff", 1.35);
    moonLight.position.set(-7, 14, -10);
    this.scene.add(moonLight);

    const warmVillage = new THREE.PointLight("#ffbe6b", 1.6, 26);
    warmVillage.position.set(0, 3.2, 2);
    this.scene.add(warmVillage);
  }

  _buildSkyAndMoon() {
    // Twinkling stars
    const count = 420;
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const c1 = new THREE.Color("#fdf4e1");
    const c2 = new THREE.Color("#9ad8ff");
    for (let i = 0; i < count; i++) {
      const r = 34 + Math.random() * 24;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.48;
      pos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      pos[i * 3 + 1] = 4 + r * Math.cos(phi);
      pos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta) - 8;

      const mix = c1.clone().lerp(c2, Math.random());
      col[i * 3] = mix.r;
      col[i * 3 + 1] = mix.g;
      col[i * 3 + 2] = mix.b;
    }

    const starGeo = this._track(new THREE.BufferGeometry());
    starGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    starGeo.setAttribute("color", new THREE.BufferAttribute(col, 3));

    const starMat = this._track(
      new THREE.PointsMaterial({
        size: 0.42,
        map: this._glowTex,
        vertexColors: true,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this.starField = new THREE.Points(starGeo, starMat);
    this.scene.add(this.starField);

    // Full Moon + Halo (high upper-left sky so it never sits behind hero title)
    const moonGroup = new THREE.Group();
    moonGroup.position.set(-5.8, 17.2, -21);

    const moonMesh = new THREE.Mesh(
      this._track(new THREE.SphereGeometry(1.6, 32, 32)),
      this._track(
        new THREE.MeshBasicMaterial({
          color: "#fff7e0",
        })
      )
    );
    moonGroup.add(moonMesh);

    const halo = new THREE.Sprite(
      this._track(
        new THREE.SpriteMaterial({
          map: this._glowTex,
          color: "#cfe7ff",
          transparent: true,
          opacity: 0.55,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      )
    );
    halo.scale.set(8.2, 8.2, 1);
    moonGroup.add(halo);
    this.scene.add(moonGroup);
  }

  _buildAurora() {
    const configs = [
      { y: 12.5, z: -15, w: 38, h: 9.5, op: 0.55, rotY: 0.08 },
      { y: 14.2, z: -19, w: 42, h: 11, op: 0.42, rotY: -0.1 },
    ];
    for (const cfg of configs) {
      const geo = this._track(new THREE.PlaneGeometry(cfg.w, cfg.h, 48, 12));
      const uniforms = {
        uTime: { value: 0 },
        uOpacity: { value: cfg.op },
      };
      this._auroraUniforms.push(uniforms);
      const mat = this._track(
        new THREE.ShaderMaterial({
          vertexShader: AURORA_VERT,
          fragmentShader: AURORA_FRAG,
          uniforms,
          transparent: true,
          blending: THREE.AdditiveBlending,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(0, cfg.y, cfg.z);
      mesh.rotation.y = cfg.rotY;
      this.scene.add(mesh);
    }
  }

  _buildVillage() {
    // Rolling snowy hills
    const groundGeo = this._track(new THREE.PlaneGeometry(70, 70, 48, 48));
    groundGeo.rotateX(-Math.PI / 2);
    const pos = groundGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const distCenter = Math.hypot(x, z);
      const hill =
        Math.sin(x * 0.16) * Math.cos(z * 0.14) * 1.1 +
        Math.max(0, (distCenter - 6) * 0.06);
      pos.setY(i, hill - 0.15);
    }
    groundGeo.computeVertexNormals();

    const groundMat = this._track(
      new THREE.MeshStandardMaterial({
        color: "#cfdcf5",
        roughness: 0.88,
        metalness: 0.05,
      })
    );
    const ground = new THREE.Mesh(groundGeo, groundMat);
    this.scene.add(ground);

    // Pine trees
    const trunkMat = this._track(
      new THREE.MeshStandardMaterial({ color: "#4a2e1f", roughness: 0.9 })
    );
    const pineMat = this._track(
      new THREE.MeshStandardMaterial({ color: "#15433b", roughness: 0.82 })
    );
    const snowCapMat = this._track(
      new THREE.MeshStandardMaterial({ color: "#eef6ff", roughness: 0.85 })
    );

    const makePine = (x, z, scale = 1) => {
      const g = new THREE.Group();
      const trunk = new THREE.Mesh(
        this._track(new THREE.CylinderGeometry(0.11, 0.16, 0.7, 7)),
        trunkMat
      );
      trunk.position.y = 0.35;
      g.add(trunk);

      for (let t = 0; t < 3; t++) {
        const r = (0.78 - t * 0.18) * 1.05;
        const h = 0.95 - t * 0.12;
        const cone = new THREE.Mesh(
          this._track(new THREE.ConeGeometry(r, h, 8)),
          pineMat
        );
        cone.position.y = 0.85 + t * 0.55;
        g.add(cone);

        const cap = new THREE.Mesh(
          this._track(new THREE.ConeGeometry(r * 0.72, h * 0.42, 8)),
          snowCapMat
        );
        cap.position.y = 1.05 + t * 0.55;
        g.add(cap);
      }

      g.position.set(x, 0, z);
      g.scale.setScalar(scale);
      this.scene.add(g);
    };

    const pineCoords = [
      [-4.2, -2.8, 1.15],
      [-3.1, -4.8, 0.95],
      [-5.6, -5.5, 1.3],
      [-2.3, 2.4, 0.9],
      [3.4, -2.2, 1.1],
      [4.8, -4.6, 1.35],
      [2.8, 2.9, 0.95],
      [-6.5, 1.2, 1.2],
      [6.2, 0.4, 1.15],
      [0.8, -6.5, 1.4],
      [-1.8, -7.2, 1.25],
      [5.5, -8.2, 1.4],
    ];
    for (const [x, z, s] of pineCoords) makePine(x, z, s);

    // Helper for cottages
    const wallMat = this._track(
      new THREE.MeshStandardMaterial({ color: "#e5cfb8", roughness: 0.85 })
    );
    const roofMat = this._track(
      new THREE.MeshStandardMaterial({ color: "#9c2635", roughness: 0.75 })
    );
    const winMat = this._track(
      new THREE.MeshBasicMaterial({ color: "#ffd57a" })
    );
    const brickMat = this._track(
      new THREE.MeshStandardMaterial({ color: "#8c3532", roughness: 0.85 })
    );

    const makeCottage = (x, z, scale = 1, rotY = 0, isHero = false) => {
      const house = new THREE.Group();
      const body = new THREE.Mesh(
        this._track(new THREE.BoxGeometry(2.1, 1.45, 1.85)),
        wallMat
      );
      body.position.y = 0.72;
      house.add(body);

      const roof = new THREE.Mesh(
        this._track(new THREE.ConeGeometry(1.75, 1.15, 4)),
        roofMat
      );
      roof.position.y = 1.98;
      roof.rotation.y = Math.PI / 4;
      house.add(roof);

      const snowRoof = new THREE.Mesh(
        this._track(new THREE.ConeGeometry(1.62, 0.52, 4)),
        snowCapMat
      );
      snowRoof.position.y = 2.28;
      snowRoof.rotation.y = Math.PI / 4;
      house.add(snowRoof);

      // Glowing windows
      for (const wx of [-0.52, 0.52]) {
        const win = new THREE.Mesh(
          this._track(new THREE.PlaneGeometry(0.42, 0.44)),
          winMat
        );
        win.position.set(wx, 0.82, 0.94);
        house.add(win);
      }

      // Brick chimney
      const chimney = new THREE.Mesh(
        this._track(new THREE.BoxGeometry(0.48, 1.15, 0.48)),
        brickMat
      );
      chimney.position.set(isHero ? 0 : 0.6, 2.15, isHero ? 0 : -0.2);
      house.add(chimney);

      const rim = new THREE.Mesh(
        this._track(new THREE.BoxGeometry(0.58, 0.14, 0.58)),
        snowCapMat
      );
      rim.position.set(chimney.position.x, 2.74, chimney.position.z);
      house.add(rim);

      if (isHero) {
        // Cyan beacon for parachute landing target
        this._chimneyBeaconGroup = new THREE.Group();
        this._chimneyBeaconGroup.position.set(0, 2.82, 0);

        const beaconRing = new THREE.Mesh(
          this._track(new THREE.TorusGeometry(0.46, 0.045, 12, 32)),
          this._track(
            new THREE.MeshBasicMaterial({
              color: "#3de6d8",
              transparent: true,
              opacity: 0.9,
            })
          )
        );
        beaconRing.rotation.x = Math.PI / 2;
        this._chimneyBeaconGroup.add(beaconRing);
        this._beaconRing = beaconRing;

        const beam = new THREE.Mesh(
          this._track(
            new THREE.CylinderGeometry(0.28, 0.44, 5.5, 18, 1, true)
          ),
          this._track(
            new THREE.MeshBasicMaterial({
              color: "#3de6d8",
              transparent: true,
              opacity: 0.18,
              side: THREE.DoubleSide,
              blending: THREE.AdditiveBlending,
              depthWrite: false,
            })
          )
        );
        beam.position.y = 2.75;
        this._chimneyBeaconGroup.add(beam);

        const glowSprite = new THREE.Sprite(
          this._track(
            new THREE.SpriteMaterial({
              map: this._cyanGlowTex,
              color: "#3de6d8",
              transparent: true,
              opacity: 0.85,
              blending: THREE.AdditiveBlending,
              depthWrite: false,
            })
          )
        );
        glowSprite.scale.set(2.2, 2.2, 1);
        this._chimneyBeaconGroup.add(glowSprite);

        this._chimneyBeaconGroup.visible = false;
        house.add(this._chimneyBeaconGroup);
      }

      house.position.set(x, 0, z);
      house.rotation.y = rotY;
      house.scale.setScalar(scale);
      this.scene.add(house);
      return house;
    };

    // Hero target cottage centered at origin for parachute landing
    this.heroHouse = makeCottage(0, 0, 1.0, 0.12, true);
    this._landingTarget.set(0, 2.55, 0);

    // Neighbor cottages
    makeCottage(-3.8, -1.2, 0.78, 0.45, false);
    makeCottage(3.7, -3.1, 0.82, -0.35, false);
    makeCottage(-1.6, -5.2, 0.72, 0.18, false);
  }

  _buildSnowParticles() {
    const createLayer = (count, size, tex, opacity, speedY) => {
      const pos = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        pos[i * 3] = (Math.random() - 0.5) * 26;
        pos[i * 3 + 1] = Math.random() * 18;
        pos[i * 3 + 2] = (Math.random() - 0.5) * 24 - 2;
      }
      const geo = this._track(new THREE.BufferGeometry());
      geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      const mat = this._track(
        new THREE.PointsMaterial({
          size,
          map: tex,
          transparent: true,
          opacity,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      const pts = new THREE.Points(geo, mat);
      this.scene.add(pts);
      this._snowLayers.push({ pts, speedY });
    };

    createLayer(260, 0.24, this._snowTex, 0.85, 1.45);
    createLayer(120, 0.55, this._glowTex, 0.35, 0.9);
  }

  _buildSantaCharacter(withScarf = true) {
    const santa = new THREE.Group();
    const redMat = this._track(
      new THREE.MeshStandardMaterial({ color: "#b81d33", roughness: 0.55 })
    );
    const furMat = this._track(
      new THREE.MeshStandardMaterial({ color: "#f9f6f0", roughness: 0.75 })
    );
    const skinMat = this._track(
      new THREE.MeshStandardMaterial({ color: "#ffcfad", roughness: 0.65 })
    );
    const goldMat = this._track(
      new THREE.MeshStandardMaterial({
        color: "#f3c978",
        metalness: 0.7,
        roughness: 0.25,
      })
    );
    const bootMat = this._track(
      new THREE.MeshStandardMaterial({ color: "#1c1b22", roughness: 0.6 })
    );

    const torso = new THREE.Mesh(
      this._track(new THREE.CylinderGeometry(0.28, 0.36, 0.65, 14)),
      redMat
    );
    torso.position.y = 0.45;
    santa.add(torso);

    const belt = new THREE.Mesh(
      this._track(new THREE.CylinderGeometry(0.325, 0.335, 0.1, 14)),
      bootMat
    );
    belt.position.y = 0.35;
    santa.add(belt);

    const buckle = new THREE.Mesh(
      this._track(new THREE.BoxGeometry(0.14, 0.12, 0.08)),
      goldMat
    );
    buckle.position.set(0, 0.35, 0.31);
    santa.add(buckle);

    const head = new THREE.Mesh(
      this._track(new THREE.SphereGeometry(0.24, 16, 16)),
      skinMat
    );
    head.position.y = 0.95;
    santa.add(head);

    const beard = new THREE.Mesh(
      this._track(new THREE.SphereGeometry(0.22, 12, 12)),
      furMat
    );
    beard.scale.set(0.95, 0.9, 0.75);
    beard.position.set(0, 0.84, 0.12);
    santa.add(beard);

    const hatBrim = new THREE.Mesh(
      this._track(new THREE.TorusGeometry(0.23, 0.055, 8, 18)),
      furMat
    );
    hatBrim.rotation.x = Math.PI / 2;
    hatBrim.position.y = 1.08;
    santa.add(hatBrim);

    const hatCone = new THREE.Mesh(
      this._track(new THREE.ConeGeometry(0.23, 0.46, 12)),
      redMat
    );
    hatCone.position.set(0, 1.3, -0.04);
    hatCone.rotation.x = -0.22;
    santa.add(hatCone);

    const pom = new THREE.Mesh(
      this._track(new THREE.SphereGeometry(0.075, 10, 10)),
      furMat
    );
    pom.position.set(0, 1.5, -0.11);
    santa.add(pom);

    // Arms
    for (const side of [-1, 1]) {
      const arm = new THREE.Mesh(
        this._track(new THREE.CapsuleGeometry(0.09, 0.32, 6, 10)),
        redMat
      );
      arm.position.set(side * 0.34, 0.56, 0.05);
      arm.rotation.z = side * 0.45;
      santa.add(arm);
    }

    // Boots
    for (const side of [-1, 1]) {
      const boot = new THREE.Mesh(
        this._track(new THREE.CapsuleGeometry(0.1, 0.2, 6, 10)),
        bootMat
      );
      boot.position.set(side * 0.15, 0.08, 0);
      santa.add(boot);
    }

    if (withScarf) {
      for (let i = 0; i < 4; i++) {
        const seg = new THREE.Mesh(
          this._track(new THREE.BoxGeometry(0.14, 0.06, 0.22)),
          i % 2 === 0 ? redMat : goldMat
        );
        seg.position.set(0.08, 0.78 - i * 0.03, -0.22 - i * 0.2);
        santa.add(seg);
        this._scarfSegments.push(seg);
      }
    }

    return santa;
  }

  _buildSantaSleigh() {
    this.flightGroup = new THREE.Group();
    this.flightGroup.position.set(0, 5.4, 0);

    const redSleighMat = this._track(
      new THREE.MeshStandardMaterial({
        color: "#a81d31",
        roughness: 0.35,
        metalness: 0.2,
      })
    );
    const goldMat = this._track(
      new THREE.MeshStandardMaterial({
        color: "#f3c978",
        metalness: 0.8,
        roughness: 0.22,
      })
    );

    const sleigh = new THREE.Group();
    const hull = new THREE.Mesh(
      this._track(new THREE.BoxGeometry(1.15, 0.55, 1.8)),
      redSleighMat
    );
    hull.position.y = 0.4;
    sleigh.add(hull);

    // Curved gold runners
    for (const side of [-0.52, 0.52]) {
      const runner = new THREE.Mesh(
        this._track(new THREE.BoxGeometry(0.07, 0.08, 2.2)),
        goldMat
      );
      runner.position.set(side, 0.05, 0.08);
      sleigh.add(runner);
    }

    const santa = this._buildSantaCharacter(true);
    santa.scale.setScalar(0.85);
    santa.position.set(0, 0.45, -0.1);
    sleigh.add(santa);

    // Gift sack in back of sleigh
    const sack = new THREE.Mesh(
      this._track(new THREE.SphereGeometry(0.38, 12, 12)),
      this._track(
        new THREE.MeshStandardMaterial({ color: "#7a1626", roughness: 0.8 })
      )
    );
    sack.position.set(0, 0.72, -0.62);
    sleigh.add(sack);

    sleigh.position.set(0, 0, -0.95);
    this.flightGroup.add(sleigh);

    // Articulated Red-Nosed Reindeer
    const reindeer = new THREE.Group();
    const furMat = this._track(
      new THREE.MeshStandardMaterial({ color: "#8c5634", roughness: 0.75 })
    );
    const darkMat = this._track(
      new THREE.MeshStandardMaterial({ color: "#2c1b12", roughness: 0.7 })
    );

    const body = new THREE.Mesh(
      this._track(new THREE.CapsuleGeometry(0.28, 0.65, 8, 14)),
      furMat
    );
    body.rotation.x = Math.PI / 2;
    body.position.y = 0.65;
    reindeer.add(body);

    const neck = new THREE.Mesh(
      this._track(new THREE.CylinderGeometry(0.14, 0.19, 0.48, 10)),
      furMat
    );
    neck.position.set(0, 0.96, 0.42);
    neck.rotation.x = 0.35;
    reindeer.add(neck);

    const rHead = new THREE.Mesh(
      this._track(new THREE.SphereGeometry(0.21, 14, 14)),
      furMat
    );
    rHead.scale.set(0.9, 0.85, 1.25);
    rHead.position.set(0, 1.18, 0.6);
    reindeer.add(rHead);

    // Glowing red nose
    const nose = new THREE.Mesh(
      this._track(new THREE.SphereGeometry(0.075, 12, 12)),
      this._track(
        new THREE.MeshBasicMaterial({
          color: "#ff2e4c",
        })
      )
    );
    nose.position.set(0, 1.16, 0.85);
    reindeer.add(nose);

    const noseHalo = new THREE.Sprite(
      this._track(
        new THREE.SpriteMaterial({
          map: this._glowTex,
          color: "#ff4d6d",
          transparent: true,
          opacity: 0.85,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      )
    );
    noseHalo.scale.set(0.75, 0.75, 1);
    noseHalo.position.copy(nose.position);
    reindeer.add(noseHalo);

    // Antlers
    for (const side of [-1, 1]) {
      const antler = new THREE.Mesh(
        this._track(new THREE.CylinderGeometry(0.025, 0.035, 0.45, 6)),
        goldMat
      );
      antler.position.set(side * 0.14, 1.44, 0.52);
      antler.rotation.z = side * -0.45;
      reindeer.add(antler);
    }

    // 4 galloping legs
    const legOffsets = [
      [-0.16, 0.36, 0.32, 0],
      [0.16, 0.36, 0.32, Math.PI * 0.35],
      [-0.16, 0.36, -0.32, Math.PI],
      [0.16, 0.36, -0.32, Math.PI * 1.35],
    ];
    for (const [lx, ly, lz, phase] of legOffsets) {
      const pivot = new THREE.Group();
      pivot.position.set(lx, ly + 0.15, lz);
      const leg = new THREE.Mesh(
        this._track(new THREE.CylinderGeometry(0.055, 0.045, 0.52, 8)),
        darkMat
      );
      leg.position.y = -0.24;
      pivot.add(leg);
      reindeer.add(pivot);
      this._reindeerLegs.push({ pivot, phase });
    }

    reindeer.position.set(0, 0.05, 1.25);
    this.flightGroup.add(reindeer);

    // Gold reins
    for (const side of [-0.2, 0.2]) {
      const rein = new THREE.Mesh(
        this._track(new THREE.CylinderGeometry(0.014, 0.014, 1.85, 6)),
        goldMat
      );
      rein.rotation.x = Math.PI / 2;
      rein.position.set(side, 0.9, 0.3);
      this.flightGroup.add(rein);
    }

    this.scene.add(this.flightGroup);
  }

  _buildParachuteSanta() {
    this.parachuteGroup = new THREE.Group();
    this.parachuteGroup.visible = false;

    const santa = this._buildSantaCharacter(false);
    santa.scale.setScalar(0.75);
    santa.position.y = -0.45;
    this.parachuteGroup.add(santa);

    // Red & Gold striped parachute canopy
    const canopyGroup = new THREE.Group();
    canopyGroup.position.y = 1.65;
    const redMat = this._track(
      new THREE.MeshStandardMaterial({
        color: "#b81d33",
        roughness: 0.55,
        side: THREE.DoubleSide,
      })
    );
    const goldMat = this._track(
      new THREE.MeshStandardMaterial({
        color: "#f3c978",
        roughness: 0.45,
        side: THREE.DoubleSide,
      })
    );

    const panels = 8;
    const arc = (Math.PI * 2) / panels;
    for (let i = 0; i < panels; i++) {
      const geo = this._track(
        new THREE.SphereGeometry(
          1.35,
          10,
          10,
          i * arc,
          arc,
          0,
          Math.PI * 0.46
        )
      );
      const panel = new THREE.Mesh(geo, i % 2 === 0 ? redMat : goldMat);
      canopyGroup.add(panel);
    }
    this.parachuteGroup.add(canopyGroup);

    // Cords
    const cordMat = this._track(
      new THREE.LineBasicMaterial({ color: "#fdf4e1", transparent: true, opacity: 0.75 })
    );
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI * 2) / 6;
      const pts = [
        new THREE.Vector3(Math.cos(a) * 1.28, 1.85, Math.sin(a) * 1.28),
        new THREE.Vector3(Math.cos(a) * 0.22, 0.28, Math.sin(a) * 0.22),
      ];
      const cordGeo = this._track(new THREE.BufferGeometry().setFromPoints(pts));
      this.parachuteGroup.add(new THREE.Line(cordGeo, cordMat));
    }

    this.scene.add(this.parachuteGroup);
  }

  _buildSparkleTrailPool() {
    for (let i = 0; i < 48; i++) {
      const sp = new THREE.Sprite(
        this._track(
          new THREE.SpriteMaterial({
            map: this._glowTex,
            color: i % 3 === 0 ? "#3de6d8" : "#f3c978",
            transparent: true,
            opacity: 0,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          })
        )
      );
      sp.scale.setScalar(0.32);
      this.scene.add(sp);
      this._trailParticles.push({
        sprite: sp,
        vel: new THREE.Vector3(),
        life: 0,
        maxLife: 1,
      });
    }
    this._trailCursor = 0;
    this._trailAccum = 0;
  }

  _buildBurstPool() {
    for (let i = 0; i < 40; i++) {
      const sp = new THREE.Sprite(
        this._track(
          new THREE.SpriteMaterial({
            map: this._glowTex,
            color: i % 2 === 0 ? "#f3c978" : "#fff1c2",
            transparent: true,
            opacity: 0,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          })
        )
      );
      sp.scale.setScalar(0.45);
      this.scene.add(sp);
      this._burstParticles.push({
        sprite: sp,
        vel: new THREE.Vector3(),
        life: 0,
        maxLife: 1,
      });
    }
  }

  _emitGoldenBurst(origin) {
    for (const p of this._burstParticles) {
      p.sprite.position.copy(origin);
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI;
      const spd = 2.4 + Math.random() * 3.8;
      p.vel.set(
        Math.sin(phi) * Math.cos(theta) * spd,
        Math.cos(phi) * spd + 1.8,
        Math.sin(phi) * Math.sin(theta) * spd
      );
      p.life = 0.01;
      p.maxLife = 0.9 + Math.random() * 0.45;
      p.sprite.material.opacity = 1;
    }
  }

  enter() {
    this.isPaused = false;
    this.mode = "flight";
    this.modeTime = 0;
    this._completeFired = false;
    this._landingProgress = 0;

    this.flightGroup.visible = true;
    this.parachuteGroup.visible = false;
    if (this._chimneyBeaconGroup) this._chimneyBeaconGroup.visible = false;

    this._camPos.set(3.2, 6.5, 13.0);
    this._camTarget.set(0, 5.5, 0);
    this.camera.position.copy(this._camPos);
    this.camera.lookAt(this._camTarget);

    this.audio?.playNoel();
    this.ui?.setHud({
      badge: "01 · CHUYẾN BAY",
      headerLabel: GIFT_CONFIG.headerShort,
      showStars: false,
      starCount: 0,
      showSkip: true,
      showPause: true,
      showLetterBtn: true,
      showHeroTitle: true,
      showGauge: false,
      subtitle: "",
    });
    this.ui?.setGauge?.(false, 0.5, "");
  }

  exit() {
    this.ui?.setGauge?.(false, 0.5, "");
  }

  startParachuteGame() {
    if (this.mode === "parachute" || this.mode === "landing") return;
    this.mode = "parachute";
    this.modeTime = 0;
    this._completeFired = false;

    this.flightGroup.visible = false;
    this.parachuteGroup.visible = true;
    this.parachuteGroup.position.set(0, 5.9, 0);
    this.parachuteGroup.rotation.set(0, 0, 0);
    if (this._chimneyBeaconGroup) this._chimneyBeaconGroup.visible = true;

    this.audio?.playSfx("whoosh");
    this.ui?.setHud({
      badge: "01 · HẠ CÁNH",
      headerLabel: GIFT_CONFIG.headerShort,
      showStars: false,
      starCount: 0,
      showSkip: true,
      showPause: true,
      showLetterBtn: true,
      showHeroTitle: false,
      showGauge: true,
      subtitle: "Chạm đúng vùng vàng để hạ cánh vào ống khói!",
    });
    this.ui?.setGauge?.(
      true,
      0.5,
      "Chạm màn hình khi vào vùng vàng để hạ cánh!"
    );
  }

  landNow() {
    if (this.mode !== "parachute") {
      if (this.mode === "flight") {
        this.startParachuteGame();
      } else {
        return;
      }
    }
    this.mode = "landing";
    this._landingProgress = 0;
    this._landingStartPos.copy(this.parachuteGroup.position);
    this._emitGoldenBurst(this._landingTarget);
    this.audio?.playSfx("chime");
    this.ui?.setGauge?.(false, this._gaugeNorm, "");
    this.ui?.setHud({
      badge: "01 · HẠ CÁNH",
      showHeroTitle: false,
      showGauge: false,
      subtitle: "Chuẩn xác! Ông Noel đã vào ống khói rồi!",
    });
  }

  onPointerDown(_ndcX, _ndcY) {
    if (this.isPaused) return;
    if (this.mode === "parachute") {
      this.landNow();
    }
  }

  setPaused(paused) {
    this.isPaused = Boolean(paused);
  }

  update(dt, elapsed, pointer = { x: 0, y: 0 }) {
    if (this.isPaused) return;
    const clampedDt = Math.min(dt, 0.05);
    this.modeTime += clampedDt;

    for (const u of this._auroraUniforms) {
      u.uTime.value = elapsed;
    }

    // Drift snow
    for (const layer of this._snowLayers) {
      const pos = layer.pts.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        let y = pos.getY(i) - layer.speedY * clampedDt;
        let x = pos.getX(i) + Math.sin(elapsed * 0.7 + i) * 0.2 * clampedDt;
        if (y < 0) y = 18;
        if (x > 13) x = -13;
        if (x < -13) x = 13;
        pos.setXY(i, x, y);
      }
      pos.needsUpdate = true;
    }

    if (this.mode === "flight") {
      // Sleigh glides smoothly in lower-middle frame below the hero title CTA
      const t = elapsed * 0.55;
      const sx = Math.sin(t) * 1.15;
      const sy = 4.05 + Math.sin(t * 2.1) * 0.28;
      const sz = Math.cos(t) * 0.65;
      this.flightGroup.position.set(sx, sy, sz);
      this.flightGroup.rotation.y = Math.PI * 0.38 + Math.cos(t) * 0.16;
      this.flightGroup.rotation.z = Math.sin(t) * 0.06;

      // Gallop reindeer legs & flutter scarf
      for (const l of this._reindeerLegs) {
        l.pivot.rotation.x = Math.sin(elapsed * 8.5 + l.phase) * 0.58;
      }
      this._scarfSegments.forEach((seg, idx) => {
        seg.position.x = 0.08 + Math.sin(elapsed * 9 + idx * 0.8) * 0.07;
        seg.position.y = 0.78 - idx * 0.03 + Math.cos(elapsed * 7 + idx) * 0.04;
      });

      // Sparkle trail behind sleigh
      this._trailAccum += clampedDt;
      if (this._trailAccum > 0.04) {
        this._trailAccum = 0;
        const p = this._trailParticles[this._trailCursor];
        this._trailCursor = (this._trailCursor + 1) % this._trailParticles.length;
        const worldBack = new THREE.Vector3(0, 0.4, -1.9).applyMatrix4(
          this.flightGroup.matrixWorld
        );
        p.sprite.position.copy(worldBack);
        p.vel.set(
          (Math.random() - 0.5) * 0.5,
          -0.25 + Math.random() * 0.4,
          (Math.random() - 0.5) * 0.5
        );
        p.life = 0.01;
        p.maxLife = 0.85;
      }

      const desiredPos = new THREE.Vector3(
        3.2 + (pointer?.x || 0) * 0.8,
        6.5 + (pointer?.y || 0) * 0.45,
        13.0
      );
      this.camera.position.lerp(desiredPos, 0.08);
      this.camera.lookAt(0, 5.5, 0);
    } else if (this.mode === "parachute") {
      // Gentle descent while timing gauge sweeps
      const descentY = Math.max(3.5, 5.9 - this.modeTime * 0.35);
      const swayX = Math.sin(this.modeTime * 2.1) * 0.52;
      this.parachuteGroup.position.set(swayX, descentY, 0);
      this.parachuteGroup.rotation.z = -Math.cos(this.modeTime * 2.1) * 0.14;
      this.parachuteGroup.rotation.y = Math.sin(this.modeTime * 0.9) * 0.2;

      if (this._beaconRing) {
        const s = 1 + Math.sin(elapsed * 5) * 0.12;
        this._beaconRing.scale.setScalar(s);
      }

      this._gaugeNorm = 0.5 + 0.46 * Math.sin(this.modeTime * 2.9);
      this.ui?.setGauge?.(
        true,
        this._gaugeNorm,
        "Chạm màn hình khi vào vùng vàng để hạ cánh!"
      );

      const desiredPos = new THREE.Vector3(
        (pointer?.x || 0) * 0.65,
        5.5 + (pointer?.y || 0) * 0.35,
        11.4
      );
      this.camera.position.lerp(desiredPos, 0.08);
      this.camera.lookAt(0, 3.2, 0);
    } else if (this.mode === "landing") {
      this._landingProgress = Math.min(1, this._landingProgress + clampedDt * 1.15);
      const ease =
        this._landingProgress < 0.5
          ? 2 * this._landingProgress * this._landingProgress
          : 1 - Math.pow(-2 * this._landingProgress + 2, 2) / 2;

      this.parachuteGroup.position.lerpVectors(
        this._landingStartPos,
        this._landingTarget,
        ease
      );
      const shrink = Math.max(0.15, 1 - ease * 0.72);
      this.parachuteGroup.scale.setScalar(shrink);

      this.camera.position.lerp(new THREE.Vector3(0, 4.4, 8.6), 0.1);
      this.camera.lookAt(0, 2.6, 0);

      if (this._landingProgress >= 1 && !this._completeFired) {
        this._completeFired = true;
        this.mode = "done";
        this.ui?.onSceneComplete?.(2);
      }
    }

    // Update trail & burst particles
    for (const p of this._trailParticles) {
      if (p.life > 0) {
        p.life += clampedDt;
        const k = p.life / p.maxLife;
        if (k >= 1) {
          p.life = 0;
          p.sprite.material.opacity = 0;
        } else {
          p.sprite.position.addScaledVector(p.vel, clampedDt);
          p.sprite.material.opacity = (1 - k) * 0.85;
        }
      }
    }
    for (const p of this._burstParticles) {
      if (p.life > 0) {
        p.life += clampedDt;
        const k = p.life / p.maxLife;
        if (k >= 1) {
          p.life = 0;
          p.sprite.material.opacity = 0;
        } else {
          p.vel.y -= 4.2 * clampedDt;
          p.sprite.position.addScaledVector(p.vel, clampedDt);
          p.sprite.material.opacity = 1 - k;
        }
      }
    }
  }

  dispose() {
    for (const d of this._disposables) {
      if (typeof d.dispose === "function") d.dispose();
    }
    for (const t of this._textures) {
      t.dispose();
    }
    this._disposables = [];
    this._textures = [];
  }
}
