import * as THREE from "../../vendor/three.module.min.js";
import { GIFT_CONFIG } from "../config.js";
import {
  createCrestTexture,
  createGiftWrapTexture,
  createGlowTexture,
  createRugTexture,
  createSnowflakeTexture,
} from "../textures.js";

export class Scene2Room {
  constructor(renderer, camera, audio, uiCallbacks) {
    this.renderer = renderer;
    this.camera = camera;
    this.audio = audio;
    this.ui = uiCallbacks;

    this.scene = new THREE.Scene();
    this.isPaused = false;

    this._disposables = [];
    this._textures = [];
    this._raycaster = new THREE.Raycaster();

    this._fairyBulbs = [];
    this._starOrbs = [];
    this._litOrderCount = 0;
    this._outsideSnow = null;

    this._giftSpawned = false;
    this._giftDropProgress = 0;
    this._giftReadyForPin = false;
    this._unlocked = false;
    this._unlockElapsed = 0;
    this._completeFired = false;

    this._burstParticles = [];
    this._vortexParticles = [];
  }

  async init() {
    this.scene.background = new THREE.Color("#130d16");
    this.scene.fog = new THREE.FogExp2("#160e18", 0.032);

    this._glowTex = this._trackTex(createGlowTexture(128));
    this._snowTex = this._trackTex(createSnowflakeTexture(128));
    this._rugTex = this._trackTex(createRugTexture(512));
    this._giftTex = this._trackTex(createGiftWrapTexture(512));
    this._tagTex = this._trackTex(createCrestTexture(GIFT_CONFIG.monogram.label, 512, 160));

    this._buildLights();
    this._buildParlorRoom();
    this._buildChristmasTree();
    this._buildStarOrbs();
    this._buildGiftBox();
    this._buildBurstAndVortexPools();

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
    const ambient = new THREE.AmbientLight("#ffd8b8", 0.55);
    this.scene.add(ambient);

    const hemi = new THREE.HemisphereLight("#ffe4c4", "#2e1819", 0.65);
    this.scene.add(hemi);

    this.treeLight = new THREE.PointLight("#ffd27a", 1.1, 12);
    this.treeLight.position.set(0, 2.7, 1.4);
    this.scene.add(this.treeLight);

    this.hearthLight = new THREE.PointLight("#ff7b39", 2.2, 10);
    this.hearthLight.position.set(2.8, 1.0, -2.5);
    this.scene.add(this.hearthLight);

    this.giftSpotlight = new THREE.SpotLight("#ffe8b0", 0, 12, Math.PI * 0.24, 0.45);
    this.giftSpotlight.position.set(0.4, 5.2, 3.2);
    this.giftSpotlight.target.position.set(0, 0.5, 2.05);
    this.scene.add(this.giftSpotlight);
    this.scene.add(this.giftSpotlight.target);
  }

  _buildParlorRoom() {
    const woodFloorMat = this._track(
      new THREE.MeshStandardMaterial({ color: "#4a2a1d", roughness: 0.72 })
    );
    const woodWallMat = this._track(
      new THREE.MeshStandardMaterial({ color: "#361e17", roughness: 0.85 })
    );
    const trimMat = this._track(
      new THREE.MeshStandardMaterial({ color: "#5c3423", roughness: 0.7 })
    );

    const floor = new THREE.Mesh(
      this._track(new THREE.PlaneGeometry(14, 14)),
      woodFloorMat
    );
    floor.rotation.x = -Math.PI / 2;
    this.scene.add(floor);

    const backWall = new THREE.Mesh(
      this._track(new THREE.PlaneGeometry(14, 9)),
      woodWallMat
    );
    backWall.position.set(0, 4.5, -4.2);
    this.scene.add(backWall);

    // Circular crimson snowflake rug
    const rug = new THREE.Mesh(
      this._track(new THREE.CircleGeometry(2.65, 48)),
      this._track(
        new THREE.MeshStandardMaterial({
          map: this._rugTex,
          roughness: 0.9,
        })
      )
    );
    rug.rotation.x = -Math.PI / 2;
    rug.position.set(0, 0.015, 0.95);
    this.scene.add(rug);

    // Snowy window (back-left)
    const winGroup = new THREE.Group();
    winGroup.position.set(-2.45, 2.65, -4.12);
    const skyBackdrop = new THREE.Mesh(
      this._track(new THREE.PlaneGeometry(1.75, 2.2)),
      this._track(new THREE.MeshBasicMaterial({ color: "#0b1a3b" }))
    );
    winGroup.add(skyBackdrop);

    // Falling snow visible inside window
    const wSnowCount = 45;
    const wPos = new Float32Array(wSnowCount * 3);
    for (let i = 0; i < wSnowCount; i++) {
      wPos[i * 3] = (Math.random() - 0.5) * 1.55;
      wPos[i * 3 + 1] = (Math.random() - 0.5) * 2.0;
      wPos[i * 3 + 2] = 0.03;
    }
    const wGeo = this._track(new THREE.BufferGeometry());
    wGeo.setAttribute("position", new THREE.BufferAttribute(wPos, 3));
    this._outsideSnow = new THREE.Points(
      wGeo,
      this._track(
        new THREE.PointsMaterial({
          size: 0.11,
          map: this._snowTex,
          transparent: true,
          opacity: 0.9,
          depthWrite: false,
        })
      )
    );
    winGroup.add(this._outsideSnow);

    // Window frame & mullions
    const frameBars = [
      [0, 1.12, 0.05, 1.9, 0.12, 0.08],
      [0, -1.12, 0.05, 1.9, 0.12, 0.08],
      [-0.9, 0, 0.05, 0.12, 2.3, 0.08],
      [0.9, 0, 0.05, 0.12, 2.3, 0.08],
      [0, 0, 0.05, 1.75, 0.06, 0.06],
      [0, 0, 0.05, 0.06, 2.2, 0.06],
    ];
    for (const [bx, by, bz, bw, bh, bd] of frameBars) {
      const bar = new THREE.Mesh(
        this._track(new THREE.BoxGeometry(bw, bh, bd)),
        trimMat
      );
      bar.position.set(bx, by, bz);
      winGroup.add(bar);
    }
    this.scene.add(winGroup);

    // Warm Hearth / Fireplace (back-right)
    const hearth = new THREE.Group();
    hearth.position.set(2.55, 0, -3.7);
    const stoneMat = this._track(
      new THREE.MeshStandardMaterial({ color: "#524a4c", roughness: 0.9 })
    );
    const mantel = new THREE.Mesh(
      this._track(new THREE.BoxGeometry(2.1, 2.1, 0.85)),
      stoneMat
    );
    mantel.position.y = 1.05;
    hearth.add(mantel);

    const shelf = new THREE.Mesh(
      this._track(new THREE.BoxGeometry(2.35, 0.18, 0.98)),
      trimMat
    );
    shelf.position.y = 2.15;
    hearth.add(shelf);

    const firebox = new THREE.Mesh(
      this._track(new THREE.BoxGeometry(1.15, 0.95, 0.2)),
      this._track(new THREE.MeshBasicMaterial({ color: "#1c0905" }))
    );
    firebox.position.set(0, 0.55, 0.36);
    hearth.add(firebox);

    this.fireGlow = new THREE.Sprite(
      this._track(
        new THREE.SpriteMaterial({
          map: this._glowTex,
          color: "#ff7a30",
          transparent: true,
          opacity: 0.9,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      )
    );
    this.fireGlow.scale.set(1.4, 1.0, 1);
    this.fireGlow.position.set(0, 0.52, 0.5);
    hearth.add(this.fireGlow);

    // Two mini stockings
    const stockMat = this._track(
      new THREE.MeshStandardMaterial({ color: "#a81d31", roughness: 0.8 })
    );
    for (const sx of [-0.45, 0.45]) {
      const sock = new THREE.Mesh(
        this._track(new THREE.BoxGeometry(0.18, 0.36, 0.08)),
        stockMat
      );
      sock.position.set(sx, 1.82, 0.48);
      hearth.add(sock);
    }

    this.scene.add(hearth);
  }

  _buildChristmasTree() {
    this.treeGroup = new THREE.Group();
    this.treeGroup.position.set(0, 0, -0.55);

    const trunk = new THREE.Mesh(
      this._track(new THREE.CylinderGeometry(0.24, 0.32, 0.9, 12)),
      this._track(
        new THREE.MeshStandardMaterial({ color: "#4d2b1a", roughness: 0.9 })
      )
    );
    trunk.position.y = 0.45;
    this.treeGroup.add(trunk);

    const pineMat = this._track(
      new THREE.MeshStandardMaterial({ color: "#154f3d", roughness: 0.78 })
    );
    const snowMat = this._track(
      new THREE.MeshStandardMaterial({ color: "#f3f7ff", roughness: 0.85 })
    );

    const tiers = [
      { y: 1.25, r: 1.55, h: 1.35 },
      { y: 2.05, r: 1.3, h: 1.2 },
      { y: 2.75, r: 1.04, h: 1.05 },
      { y: 3.38, r: 0.78, h: 0.9 },
      { y: 3.9, r: 0.5, h: 0.72 },
    ];
    for (const t of tiers) {
      const cone = new THREE.Mesh(
        this._track(new THREE.ConeGeometry(t.r, t.h, 14)),
        pineMat
      );
      cone.position.y = t.y;
      this.treeGroup.add(cone);

      const snowRim = new THREE.Mesh(
        this._track(new THREE.ConeGeometry(t.r * 0.82, t.h * 0.3, 14)),
        snowMat
      );
      snowRim.position.y = t.y + t.h * 0.28;
      this.treeGroup.add(snowRim);
    }

    // Glossy baubles
    const baubleColors = ["#c81e37", "#f3c978", "#fdf4e1", "#3de6d8"];
    const baubleGeo = this._track(new THREE.SphereGeometry(0.095, 14, 14));
    for (let i = 0; i < 24; i++) {
      const frac = i / 24;
      const y = 0.95 + frac * 2.8;
      const radius = 1.42 * (1 - frac * 0.72);
      const angle = i * 2.35;
      const mat = this._track(
        new THREE.MeshStandardMaterial({
          color: baubleColors[i % baubleColors.length],
          metalness: 0.65,
          roughness: 0.2,
        })
      );
      const b = new THREE.Mesh(baubleGeo, mat);
      b.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
      this.treeGroup.add(b);
    }

    // Fairy lights spiraling up the tree (brighten as stars light)
    const bulbGeo = this._track(new THREE.SphereGeometry(0.05, 8, 8));
    const bulbPalette = ["#ffd875", "#ff6b8b", "#5cefe3"];
    for (let i = 0; i < 48; i++) {
      const frac = i / 48;
      const y = 0.85 + frac * 3.15;
      const radius = 1.46 * (1 - frac * 0.74);
      const angle = frac * Math.PI * 10;
      const col = bulbPalette[i % bulbPalette.length];
      const mat = this._track(
        new THREE.MeshStandardMaterial({
          color: col,
          emissive: col,
          emissiveIntensity: 0.35,
          roughness: 0.2,
        })
      );
      const bulb = new THREE.Mesh(bulbGeo, mat);
      bulb.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
      this.treeGroup.add(bulb);
      this._fairyBulbs.push({ mesh: bulb, phase: i * 0.45 });
    }

    // Golden Star Topper
    this.topperMat = this._track(
      new THREE.MeshStandardMaterial({
        color: "#f3c978",
        emissive: "#f3c978",
        emissiveIntensity: 0.45,
        metalness: 0.85,
        roughness: 0.18,
      })
    );
    this.topper = new THREE.Mesh(
      this._track(new THREE.OctahedronGeometry(0.28, 0)),
      this.topperMat
    );
    this.topper.position.set(0, 4.42, 0);
    this.treeGroup.add(this.topper);

    this.scene.add(this.treeGroup);
  }

  _buildStarOrbs() {
    // Kept nicely inside 9:16 portrait framing below the star-toast card
    const coords = [
      [-1.25, 1.32, 0.95],
      [1.25, 1.58, 0.95],
      [-1.05, 2.35, 0.85],
      [1.05, 2.62, 0.85],
      [0.0, 3.38, 0.95],
    ];

    const orbGeo = this._track(new THREE.OctahedronGeometry(0.2, 0));
    const hitGeo = this._track(new THREE.SphereGeometry(0.62, 10, 10));
    const hitMat = this._track(
      new THREE.MeshBasicMaterial({ visible: false })
    );

    coords.forEach(([x, y, z], idx) => {
      const group = new THREE.Group();
      group.position.set(x, y, z);

      const mat = this._track(
        new THREE.MeshStandardMaterial({
          color: "#ffe8a3",
          emissive: "#f3c978",
          emissiveIntensity: 0.75,
          metalness: 0.7,
          roughness: 0.2,
        })
      );
      const core = new THREE.Mesh(orbGeo, mat);
      group.add(core);

      const halo = new THREE.Sprite(
        this._track(
          new THREE.SpriteMaterial({
            map: this._glowTex,
            color: "#ffe199",
            transparent: true,
            opacity: 0.75,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          })
        )
      );
      halo.scale.set(0.95, 0.95, 1);
      group.add(halo);

      const hitMesh = new THREE.Mesh(hitGeo, hitMat);
      hitMesh.userData = { starOrbIndex: idx };
      group.add(hitMesh);

      this.scene.add(group);
      this._starOrbs.push({
        group,
        core,
        halo,
        hitMesh,
        mat,
        lit: false,
        basePos: new THREE.Vector3(x, y, z),
      });
    });
  }

  _buildGiftBox() {
    this.giftGroup = new THREE.Group();
    this.giftGroup.visible = false;
    this.giftGroup.position.set(0, 6.5, 2.05);

    const wrapMat = this._track(
      new THREE.MeshStandardMaterial({
        map: this._giftTex,
        roughness: 0.48,
        metalness: 0.15,
      })
    );
    const ribbonMat = this._track(
      new THREE.MeshStandardMaterial({
        color: "#f3c978",
        metalness: 0.75,
        roughness: 0.24,
      })
    );
    const hollyMat = this._track(
      new THREE.MeshStandardMaterial({ color: "#1d7a46", roughness: 0.5 })
    );
    const berryMat = this._track(
      new THREE.MeshStandardMaterial({ color: "#d6223a", roughness: 0.3 })
    );

    const base = new THREE.Mesh(
      this._track(new THREE.BoxGeometry(1.18, 0.88, 1.18)),
      wrapMat
    );
    base.position.y = 0.44;
    this.giftGroup.add(base);

    // Side ribbons on box
    const r1 = new THREE.Mesh(
      this._track(new THREE.BoxGeometry(1.21, 0.89, 0.18)),
      ribbonMat
    );
    r1.position.y = 0.44;
    this.giftGroup.add(r1);

    const r2 = new THREE.Mesh(
      this._track(new THREE.BoxGeometry(0.18, 0.89, 1.21)),
      ribbonMat
    );
    r2.position.y = 0.44;
    this.giftGroup.add(r2);

    // Articulated lid pivot
    this.giftLidGroup = new THREE.Group();
    this.giftLidGroup.position.set(0, 0.9, -0.62);

    const lid = new THREE.Mesh(
      this._track(new THREE.BoxGeometry(1.28, 0.22, 1.28)),
      wrapMat
    );
    lid.position.set(0, 0.08, 0.62);
    this.giftLidGroup.add(lid);

    const lidRib1 = new THREE.Mesh(
      this._track(new THREE.BoxGeometry(1.31, 0.24, 0.2)),
      ribbonMat
    );
    lidRib1.position.set(0, 0.08, 0.62);
    this.giftLidGroup.add(lidRib1);

    const lidRib2 = new THREE.Mesh(
      this._track(new THREE.BoxGeometry(0.2, 0.24, 1.31)),
      ribbonMat
    );
    lidRib2.position.set(0, 0.08, 0.62);
    this.giftLidGroup.add(lidRib2);

    // Satin bow loops
    for (let i = 0; i < 4; i++) {
      const loop = new THREE.Mesh(
        this._track(new THREE.TorusGeometry(0.16, 0.045, 8, 18)),
        ribbonMat
      );
      const a = (i * Math.PI) / 2 + Math.PI / 4;
      loop.position.set(Math.cos(a) * 0.14, 0.28, 0.62 + Math.sin(a) * 0.14);
      loop.rotation.y = -a;
      loop.rotation.x = 0.55;
      this.giftLidGroup.add(loop);
    }

    // Holly sprig + berries
    for (const side of [-1, 1]) {
      const leaf = new THREE.Mesh(
        this._track(new THREE.SphereGeometry(0.08, 8, 8)),
        hollyMat
      );
      leaf.scale.set(1.5, 0.45, 0.8);
      leaf.position.set(side * 0.22, 0.22, 0.84);
      leaf.rotation.y = side * 0.4;
      this.giftLidGroup.add(leaf);
    }
    const berry = new THREE.Mesh(
      this._track(new THREE.SphereGeometry(0.045, 8, 8)),
      berryMat
    );
    berry.position.set(0.12, 0.24, 0.88);
    this.giftLidGroup.add(berry);

    this.giftGroup.add(this.giftLidGroup);

    // K ♥ G front tag
    const tag = new THREE.Mesh(
      this._track(new THREE.PlaneGeometry(0.62, 0.2)),
      this._track(
        new THREE.MeshBasicMaterial({
          map: this._tagTex,
          transparent: true,
        })
      )
    );
    tag.position.set(0.28, 0.52, 0.61);
    tag.rotation.z = -0.14;
    this.giftGroup.add(tag);

    // Generous invisible click sphere
    this.giftHitMesh = new THREE.Mesh(
      this._track(new THREE.SphereGeometry(0.95, 10, 10)),
      this._track(new THREE.MeshBasicMaterial({ visible: false }))
    );
    this.giftHitMesh.position.set(0, 0.55, 0);
    this.giftHitMesh.userData = { isGiftBox: true };
    this.giftGroup.add(this.giftHitMesh);

    this.scene.add(this.giftGroup);
  }

  _buildBurstAndVortexPools() {
    for (let i = 0; i < 45; i++) {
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
      sp.scale.setScalar(0.36);
      this.scene.add(sp);
      this._burstParticles.push({
        sprite: sp,
        vel: new THREE.Vector3(),
        life: 0,
        maxLife: 1,
      });
    }

    for (let i = 0; i < 55; i++) {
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
      this._vortexParticles.push({
        sprite: sp,
        angle: (i / 55) * Math.PI * 6,
        height: (i / 55) * 4.2,
        radius: 0.25 + (i / 55) * 1.4,
      });
    }
  }

  _emitBurst(origin) {
    for (const p of this._burstParticles) {
      p.sprite.position.copy(origin);
      const t = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI;
      const spd = 1.6 + Math.random() * 2.8;
      p.vel.set(
        Math.sin(phi) * Math.cos(t) * spd,
        Math.cos(phi) * spd + 1.2,
        Math.sin(phi) * Math.sin(t) * spd
      );
      p.life = 0.01;
      p.maxLife = 0.8 + Math.random() * 0.4;
      p.sprite.material.opacity = 1;
    }
  }

  _lightOrb(orb) {
    if (orb.lit) return;
    orb.lit = true;
    const quoteIdx = this._litOrderCount;
    this._litOrderCount = Math.min(5, this._litOrderCount + 1);

    orb.mat.emissive.set("#ffdf73");
    orb.mat.emissiveIntensity = 1.9;
    orb.halo.material.color.set("#ffdf73");
    orb.halo.scale.set(1.35, 1.35, 1);

    this._emitBurst(orb.basePos);
    this.audio?.playSfx("star");

    this.ui?.setHud({
      badge: "02 · NĂM NGÔI SAO",
      headerLabel: GIFT_CONFIG.headerShort,
      showStars: true,
      starCount: this._litOrderCount,
      showSkip: true,
      showPause: true,
      showLetterBtn: true,
      showHeroTitle: false,
      showGauge: false,
    });

    const quote = GIFT_CONFIG.starQuotes[quoteIdx] || "";
    this.ui?.showStarMessage?.(quoteIdx, quote);

    if (this._litOrderCount >= 5 && !this._giftSpawned) {
      this._spawnGiftBox();
    }
  }

  _spawnGiftBox() {
    this._giftSpawned = true;
    this._giftDropProgress = 0;
    this._giftReadyForPin = false;
    this.giftGroup.visible = true;
    this.giftGroup.position.set(0, 6.2, 2.05);
    this.giftLidGroup.rotation.x = 0;
    this.audio?.playSfx("chime");
    this.ui?.setHud({
      badge: "02 · HỘP QUÀ BÍ MẬT",
      subtitle: "Chạm vào hộp quà trên thảm đỏ để mở khóa nhé!",
    });
  }

  debugLightAllStars() {
    for (const orb of this._starOrbs) {
      if (!orb.lit) {
        orb.lit = true;
        orb.mat.emissive.set("#ffdf73");
        orb.mat.emissiveIntensity = 1.9;
        orb.halo.scale.set(1.35, 1.35, 1);
      }
    }
    this._litOrderCount = 5;
    this.ui?.setHud({
      badge: "02 · HỘP QUÀ BÍ MẬT",
      showStars: true,
      starCount: 5,
      subtitle: "Chạm vào hộp quà trên thảm đỏ để mở khóa nhé!",
    });
    if (!this._giftSpawned) {
      this._spawnGiftBox();
    }
  }

  debugSpawnGift() {
    this.debugLightAllStars();
    this._giftDropProgress = 1;
    this._giftReadyForPin = true;
    this.giftGroup.position.set(0, 0.02, 2.05);
    this.giftSpotlight.intensity = 3.2;
  }

  triggerUnlock() {
    if (this._unlocked) return;
    this._unlocked = true;
    this._unlockElapsed = 0;
    this._completeFired = false;
    this._emitBurst(new THREE.Vector3(0, 1.0, 2.05));
    this.audio?.playSfx("unlock");
    this.audio?.playSfx("fanfare");
    this.ui?.setHud({
      badge: "02 · MỞ KHÓA KÝ ỨC",
      subtitle: "Đang mở hộp quà bí mật...",
    });
  }

  enter() {
    this.isPaused = false;
    this._litOrderCount = 0;
    this._giftSpawned = false;
    this._giftDropProgress = 0;
    this._giftReadyForPin = false;
    this._unlocked = false;
    this._unlockElapsed = 0;
    this._completeFired = false;

    this.giftGroup.visible = false;
    this.giftLidGroup.rotation.x = 0;
    this.giftSpotlight.intensity = 0;

    for (const orb of this._starOrbs) {
      orb.lit = false;
      orb.mat.emissive.set("#f3c978");
      orb.mat.emissiveIntensity = 0.75;
      orb.halo.scale.set(0.95, 0.95, 1);
    }

    this.camera.position.set(0, 2.95, 7.9);
    this.camera.lookAt(0, 2.25, 0);

    this.audio?.playNoel();
    this.ui?.setHud({
      badge: "02 · NĂM NGÔI SAO",
      headerLabel: GIFT_CONFIG.headerShort,
      showStars: true,
      starCount: 0,
      showSkip: true,
      showPause: true,
      showLetterBtn: true,
      showHeroTitle: false,
      showGauge: false,
      subtitle: "Chạm vào 5 ngôi sao quanh cây thông để thắp sáng!",
    });
  }

  exit() {}

  onPointerDown(ndcX, ndcY) {
    if (this.isPaused || this._unlocked) return;
    this._raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), this.camera);

    const targets = [];
    for (const orb of this._starOrbs) {
      if (!orb.lit) targets.push(orb.hitMesh);
    }
    if (this._giftSpawned && this._giftReadyForPin) {
      targets.push(this.giftHitMesh);
    }

    const hits = this._raycaster.intersectObjects(targets, false);
    if (hits.length === 0) return;

    const hitData = hits[0].object.userData;
    if (hitData.isGiftBox) {
      this.audio?.playSfx("click");
      this.ui?.openPinModal?.(() => this.triggerUnlock());
      return;
    }

    if (typeof hitData.starOrbIndex === "number") {
      this._lightOrb(this._starOrbs[hitData.starOrbIndex]);
    }
  }

  setPaused(paused) {
    this.isPaused = Boolean(paused);
  }

  update(dt, elapsed, pointer = { x: 0, y: 0 }) {
    if (this.isPaused) return;
    const clampedDt = Math.min(dt, 0.05);

    // Subtle camera parallax
    const targetCamPos = new THREE.Vector3(
      (pointer?.x || 0) * 0.55,
      2.9 + (pointer?.y || 0) * 0.3,
      7.9
    );
    this.camera.position.lerp(targetCamPos, 0.08);
    this.camera.lookAt(0, 2.2, 0);

    // Flicker hearth
    this.hearthLight.intensity =
      2.0 + Math.sin(elapsed * 9) * 0.25 + Math.cos(elapsed * 14) * 0.15;
    this.fireGlow.scale.set(
      1.35 + Math.sin(elapsed * 7) * 0.12,
      1.0 + Math.cos(elapsed * 11) * 0.1,
      1
    );

    // Outside window snow
    if (this._outsideSnow) {
      const pos = this._outsideSnow.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        let y = pos.getY(i) - 0.55 * clampedDt;
        if (y < -1.0) y = 1.0;
        pos.setY(i, y);
      }
      pos.needsUpdate = true;
    }

    // Fairy lights brighten progressively with stars lit (0..5)
    const starBoost = 0.35 + (this._litOrderCount / 5) * 1.45;
    this.treeLight.intensity = 0.95 + (this._litOrderCount / 5) * 1.6;
    this.topper.rotation.y = elapsed * 0.8;
    this.topperMat.emissiveIntensity = 0.45 + (this._litOrderCount / 5) * 1.3;

    for (const b of this._fairyBulbs) {
      b.mesh.material.emissiveIntensity =
        starBoost * (0.65 + 0.35 * Math.sin(elapsed * 3.2 + b.phase));
    }

    // Pulse star orbs
    this._starOrbs.forEach((orb, idx) => {
      orb.group.position.y =
        orb.basePos.y + Math.sin(elapsed * 2.2 + idx * 1.1) * 0.08;
      orb.core.rotation.y = elapsed * 1.4 + idx;
      if (!orb.lit) {
        const pulse = 0.85 + 0.2 * Math.sin(elapsed * 3.8 + idx);
        orb.core.scale.setScalar(pulse);
      }
    });

    // Gift drop animation
    if (this._giftSpawned && this._giftDropProgress < 1) {
      this._giftDropProgress = Math.min(1, this._giftDropProgress + clampedDt * 1.15);
      const t = this._giftDropProgress;
      const bounce =
        t < 0.7
          ? (t / 0.7) * (t / 0.7)
          : 1 - Math.abs(Math.sin(((t - 0.7) / 0.3) * Math.PI)) * 0.08;
      this.giftGroup.position.y = 6.2 - (6.2 - 0.02) * bounce;
      this.giftSpotlight.intensity = 3.2 * t;
      if (this._giftDropProgress >= 1) {
        this._giftReadyForPin = true;
      }
    }

    // Unlock vortex & lid opening
    if (this._unlocked) {
      this._unlockElapsed += clampedDt;
      const lidOpen = Math.min(1, this._unlockElapsed / 0.65);
      this.giftLidGroup.rotation.x = -lidOpen * 1.65;

      for (const vp of this._vortexParticles) {
        vp.angle += clampedDt * 5.2;
        vp.height = (vp.height + clampedDt * 2.8) % 4.4;
        const r = 0.22 + vp.height * 0.38;
        vp.sprite.position.set(
          Math.cos(vp.angle) * r,
          0.7 + vp.height,
          2.05 + Math.sin(vp.angle) * r
        );
        vp.sprite.material.opacity = Math.min(1, this._unlockElapsed * 2.2) * (1 - vp.height / 4.6);
      }

      if (this._unlockElapsed >= 1.65 && !this._completeFired) {
        this._completeFired = true;
        this.ui?.onSceneComplete?.(3);
      }
    }

    // Update burst particles
    for (const p of this._burstParticles) {
      if (p.life > 0) {
        p.life += clampedDt;
        const k = p.life / p.maxLife;
        if (k >= 1) {
          p.life = 0;
          p.sprite.material.opacity = 0;
        } else {
          p.vel.y -= 3.5 * clampedDt;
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
