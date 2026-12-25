import * as THREE from "../../vendor/three.module.min.js";
import { GIFT_CONFIG } from "../config.js";
import {
  createCrestTexture,
  createGlowTexture,
  createMagicCircleTexture,
  createSkylineTexture,
  createStainedGlassTexture,
  loadImageTexture,
} from "../textures.js";

const SUB_ORDER = ["03", "04", "05", "06", "07", "08", "09"];
const SUB_DURATIONS = {
  "03": 5.4,
  "04": 5.4,
  "05": 4.6,
  "06": 6.0,
  "07": 7.6,
  "08": 8.4,
  "09": 1.3,
};

function createHeartGeometry(scale = 0.25) {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0.25 * scale);
  shape.bezierCurveTo(0, 0.25 * scale, -0.05 * scale, 0, -0.25 * scale, 0);
  shape.bezierCurveTo(
    -0.55 * scale,
    0,
    -0.55 * scale,
    0.35 * scale,
    -0.55 * scale,
    0.35 * scale
  );
  shape.bezierCurveTo(
    -0.55 * scale,
    0.55 * scale,
    -0.35 * scale,
    0.77 * scale,
    0,
    0.95 * scale
  );
  shape.bezierCurveTo(
    0.35 * scale,
    0.77 * scale,
    0.55 * scale,
    0.55 * scale,
    0.55 * scale,
    0.35 * scale
  );
  shape.bezierCurveTo(
    0.55 * scale,
    0.35 * scale,
    0.55 * scale,
    0,
    0.25 * scale,
    0
  );
  shape.bezierCurveTo(0.1 * scale, 0, 0, 0.25 * scale, 0, 0.25 * scale);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.14 * scale,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.04 * scale,
    bevelThickness: 0.04 * scale,
  });
  geo.center();
  geo.rotateX(Math.PI);
  return geo;
}

function createMusicNoteTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, 128, 128);
  ctx.fillStyle = "#f3c978";
  ctx.font = 'bold 88px Georgia, serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.shadowColor = "rgba(255, 160, 200, 0.85)";
  ctx.shadowBlur = 14;
  ctx.fillText("♫", 64, 66);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class Scene4Stage {
  constructor(renderer, camera, audio, uiCallbacks) {
    this.renderer = renderer;
    this.camera = camera;
    this.audio = audio;
    this.ui = uiCallbacks;

    this.scene = new THREE.Scene();
    this.isPaused = false;

    this._currentSub = "03";
    this._subElapsed = 0;
    this._completeFired = false;
    this._act07LineSwitched = false;

    this._disposables = [];
    this._textures = [];
    this._haloRings = [];
    this._risingHearts = [];
    this._candles = [];
    this._musicNotes = [];
    this._fireworkParticles = [];
    this._stormSwirls = [];
  }

  async init() {
    this.scene.background = new THREE.Color("#090d20");
    this.scene.fog = new THREE.FogExp2("#0c122a", 0.025);

    this._glowTex = this._trackTex(createGlowTexture(128));
    this._magicTex = this._trackTex(createMagicCircleTexture(512));
    this._stainedTex = this._trackTex(createStainedGlassTexture(512));
    this._crestTex = this._trackTex(
      createCrestTexture(GIFT_CONFIG.monogram.crest, 1024, 256)
    );
    this._skylineTex = this._trackTex(createSkylineTexture(1024, 512));
    this._noteTex = this._trackTex(createMusicNoteTexture());

    this._bgFaceTex = this._trackTex(
      loadImageTexture(GIFT_CONFIG.assets.bgFace, { circularFeather: true })
    );
    this._khoaFaceTex = this._trackTex(
      loadImageTexture(GIFT_CONFIG.assets.khoaFace, { circularFeather: true })
    );

    this._buildLights();
    this._buildStageShell();
    this._buildCharacters();
    this._buildAct03StormProps();
    this._buildAct04MagicCircle();
    this._buildAct06Hearts();
    this._buildAct07AisleProps();
    this._buildAct08SerenadeProps();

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
    this.ambientLight = new THREE.AmbientLight("#ffe8d6", 0.95);
    this.scene.add(this.ambientLight);

    this.hemiLight = new THREE.HemisphereLight("#d8e4ff", "#2c1824", 0.85);
    this.scene.add(this.hemiLight);

    this.frontFill = new THREE.DirectionalLight("#fff5e6", 0.85);
    this.frontFill.position.set(1.2, 4.2, 6.2);
    this.scene.add(this.frontFill);

    this.stageSpot = new THREE.SpotLight("#fff2d6", 2.5, 20, Math.PI * 0.3, 0.45);
    this.stageSpot.position.set(0, 7.5, 4.5);
    this.scene.add(this.stageSpot);
    this.scene.add(this.stageSpot.target);

    this.moodLight = new THREE.PointLight("#3de6d8", 0.6, 16);
    this.moodLight.position.set(0, 3.6, -2.2);
    this.scene.add(this.moodLight);
  }

  _buildStageShell() {
    // Stage floor
    const floor = new THREE.Mesh(
      this._track(new THREE.CylinderGeometry(5.6, 5.8, 0.45, 48)),
      this._track(
        new THREE.MeshStandardMaterial({
          color: "#1b1420",
          roughness: 0.35,
          metalness: 0.25,
        })
      )
    );
    floor.position.y = -0.225;
    this.scene.add(floor);

    // Marquee floor bulbs along curved front edge
    const bulbGeo = this._track(new THREE.SphereGeometry(0.065, 10, 10));
    const bulbMat = this._track(
      new THREE.MeshBasicMaterial({ color: "#ffe08a" })
    );
    for (let i = 0; i < 19; i++) {
      const a = Math.PI * 0.22 + (i / 18) * Math.PI * 0.56;
      const bx = Math.cos(a) * 5.25;
      const bz = Math.sin(a) * 5.25;
      const bulb = new THREE.Mesh(bulbGeo, bulbMat);
      bulb.position.set(bx, 0.04, bz);
      this.scene.add(bulb);
    }

    // Crimson velvet curtains (left, right, valance)
    const velvetMat = this._track(
      new THREE.MeshStandardMaterial({
        color: "#7a1022",
        roughness: 0.88,
        metalness: 0.08,
      })
    );
    const goldMat = this._track(
      new THREE.MeshStandardMaterial({
        color: "#f3c978",
        metalness: 0.8,
        roughness: 0.24,
      })
    );

    for (const side of [-1, 1]) {
      for (let p = 0; p < 3; p++) {
        const pleat = new THREE.Mesh(
          this._track(new THREE.CylinderGeometry(0.32, 0.4, 6.8, 12)),
          velvetMat
        );
        pleat.position.set(side * (2.65 + p * 0.42), 3.3, -1.8 + p * 0.25);
        this.scene.add(pleat);
      }
    }

    const valance = new THREE.Mesh(
      this._track(new THREE.BoxGeometry(7.2, 0.85, 0.55)),
      velvetMat
    );
    valance.position.set(0, 6.35, -1.4);
    this.scene.add(valance);

    const valanceTrim = new THREE.Mesh(
      this._track(new THREE.BoxGeometry(7.2, 0.08, 0.58)),
      goldMat
    );
    valanceTrim.position.set(0, 5.92, -1.4);
    this.scene.add(valanceTrim);

    // Twilight mountains backdrop
    const mountainMat = this._track(
      new THREE.MeshStandardMaterial({ color: "#131c3d", roughness: 0.92 })
    );
    const peaks = [
      [-3.0, 1.5, -5.8, 2.8, 3.2],
      [-0.5, 1.8, -6.2, 3.2, 3.8],
      [2.6, 1.4, -5.6, 2.9, 3.0],
    ];
    for (const [mx, my, mz, mr, mh] of peaks) {
      const m = new THREE.Mesh(
        this._track(new THREE.ConeGeometry(mr, mh, 6)),
        mountainMat
      );
      m.position.set(mx, my, mz);
      this.scene.add(m);
    }

    // Golden concentric halo rings behind stage center
    for (let i = 0; i < 2; i++) {
      const ring = new THREE.Mesh(
        this._track(new THREE.TorusGeometry(2.15 + i * 0.55, 0.035, 10, 56)),
        this._track(
          new THREE.MeshBasicMaterial({
            color: i === 0 ? "#f3c978" : "#3de6d8",
            transparent: true,
            opacity: 0.55,
          })
        )
      );
      ring.position.set(0, 2.75, -3.6);
      this.scene.add(ring);
      this._haloRings.push(ring);
    }
  }

  _createChibiBaseHead(faceTex) {
    const headGroup = new THREE.Group();
    const skullMat = this._track(
      new THREE.MeshStandardMaterial({ color: "#2b2234", roughness: 0.78 })
    );
    const skull = new THREE.Mesh(
      this._track(new THREE.SphereGeometry(0.25, 18, 18)),
      skullMat
    );
    skull.position.z = -0.04;
    headGroup.add(skull);

    // Full-fit circular-feathered face disc (accounts for inner PNG padding)
    const facePlane = new THREE.Mesh(
      this._track(new THREE.CircleGeometry(0.43, 32)),
      this._track(
        new THREE.MeshBasicMaterial({
          map: faceTex,
          transparent: true,
          alphaTest: 0.04,
        })
      )
    );
    facePlane.position.set(0, 0.01, 0.33);
    headGroup.add(facePlane);

    return headGroup;
  }

  _buildChibiBG() {
    const g = new THREE.Group();
    const hairMat = this._track(
      new THREE.MeshStandardMaterial({ color: "#2b2234", roughness: 0.68 })
    );
    const dressMat = this._track(
      new THREE.MeshStandardMaterial({ color: "#f06e98", roughness: 0.55 })
    );
    const furMat = this._track(
      new THREE.MeshStandardMaterial({ color: "#faf6f0", roughness: 0.78 })
    );
    const headbandMat = this._track(
      new THREE.MeshStandardMaterial({ color: "#ff9bc0", roughness: 0.42 })
    );
    const goldMat = this._track(
      new THREE.MeshStandardMaterial({
        color: "#f3c978",
        metalness: 0.8,
        roughness: 0.2,
      })
    );
    const bootMat = this._track(
      new THREE.MeshStandardMaterial({ color: "#fdf7f2", roughness: 0.65 })
    );

    // Legs
    const leftLeg = new THREE.Group();
    leftLeg.position.set(-0.12, 0.4, 0);
    const lLegMesh = new THREE.Mesh(
      this._track(new THREE.CapsuleGeometry(0.075, 0.22, 6, 10)),
      bootMat
    );
    lLegMesh.position.y = -0.18;
    leftLeg.add(lLegMesh);
    g.add(leftLeg);

    const rightLeg = new THREE.Group();
    rightLeg.position.set(0.12, 0.4, 0);
    const rLegMesh = new THREE.Mesh(
      this._track(new THREE.CapsuleGeometry(0.075, 0.22, 6, 10)),
      bootMat
    );
    rLegMesh.position.y = -0.18;
    rightLeg.add(rLegMesh);
    g.add(rightLeg);

    // Pink winter dress (bodice + flared skirt + white fur trim)
    const bodice = new THREE.Mesh(
      this._track(new THREE.CylinderGeometry(0.19, 0.23, 0.32, 16)),
      dressMat
    );
    bodice.position.y = 0.76;
    g.add(bodice);

    const skirt = new THREE.Mesh(
      this._track(new THREE.ConeGeometry(0.36, 0.46, 18)),
      dressMat
    );
    skirt.position.y = 0.52;
    g.add(skirt);

    const hemTrim = new THREE.Mesh(
      this._track(new THREE.TorusGeometry(0.35, 0.045, 8, 20)),
      furMat
    );
    hemTrim.rotation.x = Math.PI / 2;
    hemTrim.position.y = 0.31;
    g.add(hemTrim);

    const collarTrim = new THREE.Mesh(
      this._track(new THREE.TorusGeometry(0.19, 0.048, 8, 16)),
      furMat
    );
    collarTrim.rotation.x = Math.PI / 2;
    collarTrim.position.y = 0.91;
    g.add(collarTrim);

    // Arms with white fur cuffs
    const makeBGArm = (x) => {
      const armPivot = new THREE.Group();
      armPivot.position.set(x, 0.84, 0);
      const sleeve = new THREE.Mesh(
        this._track(new THREE.CapsuleGeometry(0.068, 0.22, 6, 10)),
        dressMat
      );
      sleeve.position.y = -0.14;
      armPivot.add(sleeve);
      const cuff = new THREE.Mesh(
        this._track(new THREE.TorusGeometry(0.068, 0.025, 6, 12)),
        furMat
      );
      cuff.rotation.x = Math.PI / 2;
      cuff.position.y = -0.24;
      armPivot.add(cuff);
      return armPivot;
    };
    const leftArm = makeBGArm(-0.25);
    const rightArm = makeBGArm(0.25);
    g.add(leftArm, rightArm);

    // Head + long 3D dark hair (snug silhouette) + pink headband + gold star hairpin
    const head = this._createChibiBaseHead(this._bgFaceTex);
    head.position.set(0, 1.24, 0);

    const backHair = new THREE.Mesh(
      this._track(new THREE.SphereGeometry(0.315, 18, 18)),
      hairMat
    );
    backHair.scale.set(1.02, 1.06, 0.85);
    backHair.position.set(0, 0.02, -0.1);
    head.add(backHair);

    const longCurtain = new THREE.Mesh(
      this._track(new THREE.CylinderGeometry(0.26, 0.3, 0.52, 16)),
      hairMat
    );
    longCurtain.scale.set(1.0, 1.0, 0.42);
    longCurtain.position.set(0, -0.26, -0.18);
    head.add(longCurtain);

    const headband = new THREE.Mesh(
      this._track(new THREE.TorusGeometry(0.305, 0.034, 8, 22, Math.PI)),
      headbandMat
    );
    headband.position.set(0, 0.03, 0.03);
    head.add(headband);

    const starPin = new THREE.Mesh(
      this._track(new THREE.OctahedronGeometry(0.056, 0)),
      goldMat
    );
    starPin.position.set(0.23, 0.2, 0.24);
    head.add(starPin);

    g.add(head);

    return { group: g, head, leftArm, rightArm, leftLeg, rightLeg };
  }

  _buildChibiKhoa() {
    const g = new THREE.Group();
    const hairMat = this._track(
      new THREE.MeshStandardMaterial({ color: "#252433", roughness: 0.68 })
    );
    const hoodieMat = this._track(
      new THREE.MeshStandardMaterial({ color: "#f3f4f8", roughness: 0.65 })
    );
    const pocketMat = this._track(
      new THREE.MeshStandardMaterial({ color: "#e3e5ec", roughness: 0.72 })
    );
    const pantsMat = this._track(
      new THREE.MeshStandardMaterial({ color: "#323846", roughness: 0.78 })
    );
    const sneakerMat = this._track(
      new THREE.MeshStandardMaterial({ color: "#15161b", roughness: 0.6 })
    );
    const soleMat = this._track(
      new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.7 })
    );

    // Wide charcoal pants + black sneakers
    const makeLeg = (x) => {
      const legPivot = new THREE.Group();
      legPivot.position.set(x, 0.45, 0);
      const pant = new THREE.Mesh(
        this._track(new THREE.CylinderGeometry(0.11, 0.125, 0.34, 12)),
        pantsMat
      );
      pant.position.y = -0.17;
      legPivot.add(pant);

      const shoe = new THREE.Mesh(
        this._track(new THREE.BoxGeometry(0.15, 0.1, 0.22)),
        sneakerMat
      );
      shoe.position.set(0, -0.37, 0.03);
      legPivot.add(shoe);

      const sole = new THREE.Mesh(
        this._track(new THREE.BoxGeometry(0.155, 0.03, 0.23)),
        soleMat
      );
      sole.position.set(0, -0.43, 0.03);
      legPivot.add(sole);
      return legPivot;
    };

    const leftLeg = makeLeg(-0.13);
    const rightLeg = makeLeg(0.13);
    g.add(leftLeg, rightLeg);

    // White oversized hoodie torso + kangaroo pocket
    const torso = new THREE.Mesh(
      this._track(new THREE.CylinderGeometry(0.28, 0.32, 0.56, 16)),
      hoodieMat
    );
    torso.position.y = 0.72;
    g.add(torso);

    const pocket = new THREE.Mesh(
      this._track(new THREE.BoxGeometry(0.28, 0.15, 0.06)),
      pocketMat
    );
    pocket.position.set(0, 0.56, 0.29);
    g.add(pocket);

    const hoodFold = new THREE.Mesh(
      this._track(new THREE.TorusGeometry(0.23, 0.075, 8, 18)),
      hoodieMat
    );
    hoodFold.rotation.x = Math.PI / 2.2;
    hoodFold.position.set(0, 0.98, -0.04);
    g.add(hoodFold);

    // Wide hoodie arms
    const makeArm = (x) => {
      const armPivot = new THREE.Group();
      armPivot.position.set(x, 0.92, 0);
      const sleeve = new THREE.Mesh(
        this._track(new THREE.CapsuleGeometry(0.085, 0.25, 6, 10)),
        hoodieMat
      );
      sleeve.position.y = -0.16;
      armPivot.add(sleeve);
      return armPivot;
    };
    const leftArm = makeArm(-0.31);
    const rightArm = makeArm(0.31);
    g.add(leftArm, rightArm);

    // Head + snug 2-part dark hair
    const head = this._createChibiBaseHead(this._khoaFaceTex);
    head.position.set(0, 1.32, 0);

    const hairCrown = new THREE.Mesh(
      this._track(new THREE.SphereGeometry(0.315, 18, 18)),
      hairMat
    );
    hairCrown.position.set(0, 0.05, -0.07);
    head.add(hairCrown);

    for (const side of [-1, 1]) {
      const partBang = new THREE.Mesh(
        this._track(new THREE.SphereGeometry(0.145, 12, 12)),
        hairMat
      );
      partBang.scale.set(1.1, 0.62, 0.72);
      partBang.position.set(side * 0.14, 0.21, 0.18);
      partBang.rotation.z = side * -0.35;
      head.add(partBang);
    }

    g.add(head);

    return { group: g, head, leftArm, rightArm, leftLeg, rightLeg };
  }

  _buildCharacters() {
    this.bg = this._buildChibiBG();
    this.khoa = this._buildChibiKhoa();
    this.scene.add(this.bg.group);
    this.scene.add(this.khoa.group);
  }

  _buildAct03StormProps() {
    this.act03Group = new THREE.Group();
    this.act03Group.visible = false;

    // Armored Storm Spirit with Hourglass Staff
    const spirit = new THREE.Group();
    spirit.position.set(0, 0.1, -1.65);

    const armorMat = this._track(
      new THREE.MeshStandardMaterial({
        color: "#29325c",
        metalness: 0.75,
        roughness: 0.28,
      })
    );
    const cloakMat = this._track(
      new THREE.MeshStandardMaterial({
        color: "#1b1638",
        roughness: 0.8,
        side: THREE.DoubleSide,
      })
    );
    const cyanGlowMat = this._track(
      new THREE.MeshBasicMaterial({ color: "#3de6d8" })
    );
    const goldMat = this._track(
      new THREE.MeshStandardMaterial({
        color: "#f3c978",
        metalness: 0.85,
        roughness: 0.2,
      })
    );

    const body = new THREE.Mesh(
      this._track(new THREE.CylinderGeometry(0.32, 0.44, 1.1, 12)),
      armorMat
    );
    body.position.y = 0.75;
    spirit.add(body);

    const cloak = new THREE.Mesh(
      this._track(new THREE.ConeGeometry(0.65, 1.25, 12, 1, true)),
      cloakMat
    );
    cloak.position.set(0, 0.7, -0.1);
    spirit.add(cloak);

    const helm = new THREE.Mesh(
      this._track(new THREE.SphereGeometry(0.3, 14, 14)),
      armorMat
    );
    helm.position.y = 1.52;
    spirit.add(helm);

    const visor = new THREE.Mesh(
      this._track(new THREE.BoxGeometry(0.34, 0.08, 0.1)),
      cyanGlowMat
    );
    visor.position.set(0, 1.52, 0.26);
    spirit.add(visor);

    // Hourglass staff
    const staff = new THREE.Group();
    staff.position.set(0.55, 0.95, 0.2);
    const rod = new THREE.Mesh(
      this._track(new THREE.CylinderGeometry(0.035, 0.035, 1.8, 8)),
      goldMat
    );
    staff.add(rod);

    const hgTop = new THREE.Mesh(
      this._track(new THREE.ConeGeometry(0.14, 0.22, 10)),
      cyanGlowMat
    );
    hgTop.rotation.x = Math.PI;
    hgTop.position.y = 1.02;
    staff.add(hgTop);

    const hgBot = new THREE.Mesh(
      this._track(new THREE.ConeGeometry(0.14, 0.22, 10)),
      cyanGlowMat
    );
    hgBot.position.y = 0.8;
    staff.add(hgBot);

    spirit.add(staff);
    this.stormSpirit = spirit;
    this.act03Group.add(spirit);

    // Swirling storm rings
    for (let i = 0; i < 4; i++) {
      const ring = new THREE.Mesh(
        this._track(new THREE.TorusGeometry(1.1 + i * 0.45, 0.03, 8, 36)),
        this._track(
          new THREE.MeshBasicMaterial({
            color: i % 2 === 0 ? "#3de6d8" : "#8098ff",
            transparent: true,
            opacity: 0.45,
          })
        )
      );
      ring.rotation.x = Math.PI / 2.3;
      ring.position.y = 0.5 + i * 0.55;
      this.act03Group.add(ring);
      this._stormSwirls.push(ring);
    }

    this.scene.add(this.act03Group);
  }

  _buildAct04MagicCircle() {
    this.magicCircle = new THREE.Mesh(
      this._track(new THREE.PlaneGeometry(2.5, 2.5)),
      this._track(
        new THREE.MeshBasicMaterial({
          map: this._magicTex,
          transparent: true,
          opacity: 0.9,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.DoubleSide,
        })
      )
    );
    this.magicCircle.rotation.x = -Math.PI / 2;
    this.magicCircle.position.set(-0.55, 0.04, 0.35);
    this.magicCircle.visible = false;
    this.scene.add(this.magicCircle);
  }

  _buildAct06Hearts() {
    this.act06Group = new THREE.Group();
    this.act06Group.visible = false;

    const heartGeo = this._track(createHeartGeometry(1.15));
    this.neonHeart = new THREE.Mesh(
      heartGeo,
      this._track(
        new THREE.MeshStandardMaterial({
          color: "#ff4785",
          emissive: "#ff2e74",
          emissiveIntensity: 1.35,
          roughness: 0.25,
        })
      )
    );
    this.neonHeart.position.set(0, 1.85, -0.95);
    this.act06Group.add(this.neonHeart);

    const miniHeartGeo = this._track(createHeartGeometry(0.24));
    for (let i = 0; i < 22; i++) {
      const m = new THREE.Mesh(
        miniHeartGeo,
        this._track(
          new THREE.MeshBasicMaterial({
            color: i % 3 === 0 ? "#f3c978" : "#ff6b9d",
            transparent: true,
            opacity: 0.85,
          })
        )
      );
      m.position.set(
        (Math.random() - 0.5) * 3.4,
        Math.random() * 3.2,
        (Math.random() - 0.5) * 1.8
      );
      this.act06Group.add(m);
      this._risingHearts.push({
        mesh: m,
        speed: 0.65 + Math.random() * 0.7,
        phase: Math.random() * Math.PI * 2,
      });
    }

    this.scene.add(this.act06Group);
  }

  _buildAct07AisleProps() {
    this.act07Group = new THREE.Group();
    this.act07Group.visible = false;

    // Red carpet aisle
    const carpet = new THREE.Mesh(
      this._track(new THREE.PlaneGeometry(1.55, 6.8)),
      this._track(
        new THREE.MeshStandardMaterial({ color: "#9c1428", roughness: 0.85 })
      )
    );
    carpet.rotation.x = -Math.PI / 2;
    carpet.position.set(0, 0.02, 0.35);
    this.act07Group.add(carpet);

    // Stained glass floral windows left & right
    const glassMat = this._track(
      new THREE.MeshBasicMaterial({ map: this._stainedTex })
    );
    for (const side of [-1, 1]) {
      const win = new THREE.Mesh(
        this._track(new THREE.PlaneGeometry(1.55, 3.2)),
        glassMat
      );
      win.position.set(side * 1.95, 2.25, -2.55);
      win.rotation.y = -side * 0.25;
      this.act07Group.add(win);
    }

    // Floral Arch + K & G — 11.11 — Crest
    const archMat = this._track(
      new THREE.MeshStandardMaterial({ color: "#fdf4e1", roughness: 0.55 })
    );
    const goldMat = this._track(
      new THREE.MeshStandardMaterial({
        color: "#f3c978",
        metalness: 0.8,
        roughness: 0.25,
      })
    );
    for (const side of [-1.25, 1.25]) {
      const pillar = new THREE.Mesh(
        this._track(new THREE.CylinderGeometry(0.11, 0.13, 3.1, 12)),
        archMat
      );
      pillar.position.set(side, 1.55, -0.5);
      this.act07Group.add(pillar);
    }
    const archTop = new THREE.Mesh(
      this._track(new THREE.TorusGeometry(1.25, 0.1, 10, 28, Math.PI)),
      goldMat
    );
    archTop.position.set(0, 3.05, -0.5);
    this.act07Group.add(archTop);

    const crestBanner = new THREE.Mesh(
      this._track(new THREE.PlaneGeometry(2.15, 0.54)),
      this._track(
        new THREE.MeshBasicMaterial({
          map: this._crestTex,
          transparent: true,
        })
      )
    );
    crestBanner.position.set(0, 3.55, -0.35);
    this.act07Group.add(crestBanner);

    // Candles & Red Roses lining the carpet
    const waxMat = this._track(
      new THREE.MeshStandardMaterial({ color: "#fdf4e1", roughness: 0.7 })
    );
    const roseMat = this._track(
      new THREE.MeshStandardMaterial({ color: "#c91c38", roughness: 0.5 })
    );
    const leafMat = this._track(
      new THREE.MeshStandardMaterial({ color: "#1c5e3a", roughness: 0.75 })
    );

    for (let i = 0; i < 4; i++) {
      const z = -1.1 + i * 1.15;
      for (const side of [-0.95, 0.95]) {
        const candle = new THREE.Mesh(
          this._track(new THREE.CylinderGeometry(0.06, 0.065, 0.34, 10)),
          waxMat
        );
        candle.position.set(side, 0.17, z);
        this.act07Group.add(candle);

        const flame = new THREE.Sprite(
          this._track(
            new THREE.SpriteMaterial({
              map: this._glowTex,
              color: "#ffbe55",
              transparent: true,
              opacity: 0.95,
              blending: THREE.AdditiveBlending,
              depthWrite: false,
            })
          )
        );
        flame.scale.set(0.32, 0.42, 1);
        flame.position.set(side, 0.4, z);
        this.act07Group.add(flame);
        this._candles.push({ flame, phase: i + side });

        const rose = new THREE.Mesh(
          this._track(new THREE.SphereGeometry(0.11, 10, 10)),
          roseMat
        );
        rose.position.set(side * 1.18, 0.12, z + 0.15);
        this.act07Group.add(rose);

        const leaf = new THREE.Mesh(
          this._track(new THREE.SphereGeometry(0.13, 8, 8)),
          leafMat
        );
        leaf.scale.set(1.2, 0.35, 1.2);
        leaf.position.set(side * 1.18, 0.05, z + 0.15);
        this.act07Group.add(leaf);
      }
    }

    this.scene.add(this.act07Group);
  }

  _buildAct08SerenadeProps() {
    this.act08Group = new THREE.Group();
    this.act08Group.visible = false;

    // Giant Full Moon cleanly above skyline and arch (moonHalo well behind moon so billboard tilt never intersects)
    const moon = new THREE.Mesh(
      this._track(new THREE.CircleGeometry(1.28, 42)),
      this._track(new THREE.MeshBasicMaterial({ color: "#fff6dc", fog: false }))
    );
    moon.position.set(0, 4.18, -4.85);
    this.act08Group.add(moon);

    const moonHalo = new THREE.Sprite(
      this._track(
        new THREE.SpriteMaterial({
          map: this._glowTex,
          color: "#ffe4a8",
          transparent: true,
          opacity: 0.42,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          fog: false,
        })
      )
    );
    moonHalo.scale.set(4.1, 4.1, 1);
    moonHalo.position.set(0, 4.18, -5.45);
    this.act08Group.add(moonHalo);

    // 3D City Skyline blocks (zero transparent plane seam over the moon)
    const bldgMat = this._track(
      new THREE.MeshStandardMaterial({ color: "#0b142c", roughness: 0.85 })
    );
    const winWarmMat = this._track(
      new THREE.MeshBasicMaterial({ color: "#ffd57a", fog: false })
    );
    const winCoolMat = this._track(
      new THREE.MeshBasicMaterial({ color: "#7cc8ff", fog: false })
    );
    const buildings = [
      [-2.4, 0.65, 1.75],
      [-1.7, 0.62, 2.25],
      [-1.05, 0.58, 1.85],
      [-0.42, 0.66, 2.45],
      [0.26, 0.6, 2.05],
      [0.92, 0.68, 2.38],
      [1.6, 0.6, 1.92],
      [2.28, 0.65, 1.65],
    ];
    const winGeo = this._track(new THREE.PlaneGeometry(0.08, 0.1));
    for (const [bx, bw, bh] of buildings) {
      const tower = new THREE.Mesh(
        this._track(new THREE.BoxGeometry(bw, bh, 0.35)),
        bldgMat
      );
      tower.position.set(bx, bh / 2, -3.9);
      this.act08Group.add(tower);

      for (let wy = 0.35; wy < bh - 0.18; wy += 0.24) {
        for (const wx of [-bw * 0.24, 0, bw * 0.24]) {
          if (((Math.round(bx * 10) + Math.round(wy * 10)) % 4) !== 0) {
            const w = new THREE.Mesh(
              winGeo,
              ((Math.round(wy * 10) + Math.round(wx * 10)) % 3 === 0)
                ? winWarmMat
                : winCoolMat
            );
            w.position.set(bx + wx, wy, -3.72);
            this.act08Group.add(w);
          }
        }
      }
    }

    // Golden Clockwork Arch framing the couple cleanly below the moon
    const clockArch = new THREE.Mesh(
      this._track(new THREE.TorusGeometry(1.9, 0.065, 10, 48, Math.PI)),
      this._track(
        new THREE.MeshStandardMaterial({
          color: "#f3c978",
          emissive: "#b37c24",
          emissiveIntensity: 0.48,
          metalness: 0.85,
          roughness: 0.22,
        })
      )
    );
    clockArch.position.set(0, 0.55, -2.7);
    this.act08Group.add(clockArch);

    // Red-Tuxedo Sunglasses Crooner + Gold Vintage Mic
    const crooner = new THREE.Group();
    crooner.position.set(0, 0, -1.25);

    const tuxRed = this._track(
      new THREE.MeshStandardMaterial({ color: "#a8182e", roughness: 0.45 })
    );
    const whiteMat = this._track(
      new THREE.MeshStandardMaterial({ color: "#f9f7f2", roughness: 0.6 })
    );
    const skinMat = this._track(
      new THREE.MeshStandardMaterial({ color: "#e8b38c", roughness: 0.65 })
    );
    const darkMat = this._track(
      new THREE.MeshStandardMaterial({ color: "#141418", roughness: 0.4 })
    );
    const goldMat = this._track(
      new THREE.MeshStandardMaterial({
        color: "#f3c978",
        metalness: 0.88,
        roughness: 0.18,
      })
    );

    const cBody = new THREE.Mesh(
      this._track(new THREE.CylinderGeometry(0.24, 0.28, 0.68, 14)),
      tuxRed
    );
    cBody.position.y = 0.72;
    crooner.add(cBody);

    const shirt = new THREE.Mesh(
      this._track(new THREE.BoxGeometry(0.14, 0.36, 0.08)),
      whiteMat
    );
    shirt.position.set(0, 0.82, 0.22);
    crooner.add(shirt);

    const bowTie = new THREE.Mesh(
      this._track(new THREE.BoxGeometry(0.16, 0.06, 0.08)),
      darkMat
    );
    bowTie.position.set(0, 0.98, 0.24);
    crooner.add(bowTie);

    for (const side of [-0.11, 0.11]) {
      const leg = new THREE.Mesh(
        this._track(new THREE.CylinderGeometry(0.085, 0.075, 0.42, 10)),
        tuxRed
      );
      leg.position.set(side, 0.21, 0);
      crooner.add(leg);
    }

    const cHead = new THREE.Mesh(
      this._track(new THREE.SphereGeometry(0.24, 16, 16)),
      skinMat
    );
    cHead.position.y = 1.24;
    crooner.add(cHead);

    const cHair = new THREE.Mesh(
      this._track(new THREE.SphereGeometry(0.25, 14, 14)),
      darkMat
    );
    cHair.scale.set(1.05, 0.9, 1.05);
    cHair.position.set(0, 1.32, -0.04);
    crooner.add(cHair);

    // Sunglasses
    const shades = new THREE.Mesh(
      this._track(new THREE.BoxGeometry(0.32, 0.08, 0.08)),
      darkMat
    );
    shades.position.set(0, 1.25, 0.22);
    crooner.add(shades);

    // Gold vintage microphone on stand
    const micStand = new THREE.Mesh(
      this._track(new THREE.CylinderGeometry(0.02, 0.025, 1.15, 8)),
      goldMat
    );
    micStand.position.set(0.18, 0.58, 0.45);
    crooner.add(micStand);

    const micHead = new THREE.Mesh(
      this._track(new THREE.SphereGeometry(0.075, 12, 12)),
      goldMat
    );
    micHead.position.set(0.18, 1.16, 0.45);
    crooner.add(micHead);

    this.crooner = crooner;
    this.act08Group.add(crooner);

    // Musical notes & stage fireworks
    for (let i = 0; i < 12; i++) {
      const sp = new THREE.Sprite(
        this._track(
          new THREE.SpriteMaterial({
            map: this._noteTex,
            transparent: true,
            opacity: 0.85,
            depthWrite: false,
          })
        )
      );
      sp.scale.set(0.38, 0.38, 1);
      sp.position.set((Math.random() - 0.5) * 3.2, 0.8 + Math.random() * 2.5, -1.0);
      this.act08Group.add(sp);
      this._musicNotes.push({
        sprite: sp,
        baseX: sp.position.x,
        speed: 0.45 + Math.random() * 0.4,
        phase: Math.random() * Math.PI * 2,
      });
    }

    for (let i = 0; i < 24; i++) {
      const sp = new THREE.Sprite(
        this._track(
          new THREE.SpriteMaterial({
            map: this._glowTex,
            color: i % 2 === 0 ? "#f3c978" : "#ff85b3",
            transparent: true,
            opacity: 0.7,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          })
        )
      );
      sp.scale.set(0.4, 0.4, 1);
      this.act08Group.add(sp);
      this._fireworkParticles.push({
        sprite: sp,
        angle: (i / 24) * Math.PI * 2,
        phase: (i % 4) * 0.9,
      });
    }

    this.scene.add(this.act08Group);
  }

  _resetCharacterPose(chibi) {
    chibi.group.position.set(0, 0, 0);
    chibi.group.rotation.set(0, 0, 0);
    chibi.group.scale.setScalar(1);
    chibi.head.rotation.set(0, 0, 0);
    chibi.leftArm.rotation.set(0, 0, 0);
    chibi.rightArm.rotation.set(0, 0, 0);
    chibi.leftLeg.rotation.set(0, 0, 0);
    chibi.rightLeg.rotation.set(0, 0, 0);
  }

  jumpToSubScene(code) {
    const normalized = SUB_ORDER.includes(String(code)) ? String(code) : "03";
    this._currentSub = normalized;
    this._subElapsed = 0;
    this._act07LineSwitched = false;

    this.act03Group.visible = normalized === "03";
    this.magicCircle.visible = normalized === "04";
    this.act06Group.visible = normalized === "06";
    this.act07Group.visible = normalized === "07";
    this.act08Group.visible = normalized === "08" || normalized === "09";

    this._resetCharacterPose(this.bg);
    this._resetCharacterPose(this.khoa);

    if (normalized === "08") {
      this.audio?.playSerenade();
      this.moodLight.color.set("#ff8ab8");
      this.moodLight.intensity = 1.4;
    } else if (normalized === "03" || normalized === "04") {
      this.audio?.playNoel();
      this.moodLight.color.set("#3de6d8");
      this.moodLight.intensity = 1.25;
    } else {
      this.audio?.playNoel();
      this.moodLight.color.set("#ffd996");
      this.moodLight.intensity = 1.1;
    }

    const subCfg = GIFT_CONFIG.stageSubtitles[normalized] || {
      badge: `0${normalized}`,
      lines: [""],
    };
    this.ui?.setHud({
      badge: subCfg.badge,
      headerLabel: GIFT_CONFIG.coupleHeader,
      showStars: false,
      starCount: 0,
      showSkip: true,
      showPause: true,
      showLetterBtn: true,
      showHeroTitle: false,
      showGauge: false,
      subtitle: subCfg.lines[0] || "",
    });
  }

  getCurrentSubScene() {
    return this._currentSub;
  }

  enter() {
    this.isPaused = false;
    this._completeFired = false;

    this.camera.position.set(0, 2.25, 7.35);
    this.camera.lookAt(0, 1.48, 0);
    this.jumpToSubScene("03");
  }

  exit() {}

  onPointerDown() {}

  setPaused(paused) {
    this.isPaused = Boolean(paused);
  }

  update(dt, elapsed, pointer = { x: 0, y: 0 }) {
    if (this.isPaused) return;
    const clampedDt = Math.min(dt, 0.05);
    this._subElapsed += clampedDt;

    // Subtle pointer parallax with comfortable 9:16 portrait margin
    this.camera.position.lerp(
      new THREE.Vector3(
        (pointer?.x || 0) * 0.55,
        2.25 + (pointer?.y || 0) * 0.25,
        7.35
      ),
      0.08
    );
    this.camera.lookAt(0, 1.48, 0);

    // Halo rings slow spin
    this._haloRings.forEach((r, idx) => {
      r.rotation.z = elapsed * (idx === 0 ? 0.18 : -0.14);
    });

    const sub = this._currentSub;
    const dur = SUB_DURATIONS[sub] || 5.0;
    const p = Math.min(1, this._subElapsed / dur);

    if (sub === "03") {
      // Storm spirit & pouty cold war pose
      this.bg.group.position.set(-0.75, 0, 0.35);
      this.bg.group.rotation.y = -0.35;
      this.khoa.group.position.set(0.75, 0, 0.35);
      this.khoa.group.rotation.y = 0.35;
      this.stormSpirit.position.y = 0.12 + Math.sin(elapsed * 3) * 0.1;
      this._stormSwirls.forEach((ring, i) => {
        ring.rotation.z = elapsed * (2.2 + i * 0.5);
      });
      this.moodLight.intensity = 1.0 + Math.abs(Math.sin(elapsed * 6.5)) * 0.9;
    } else if (sub === "04") {
      // BG lifts high over magic circle
      this.magicCircle.rotation.z = elapsed * 1.4;
      const floatY = 0.35 + Math.sin(Math.min(1, p * 1.3) * (Math.PI / 2)) * 2.05;
      this.bg.group.position.set(
        -0.55 + Math.sin(elapsed * 2.8) * 0.14,
        floatY + Math.sin(elapsed * 4) * 0.08,
        0.35
      );
      this.bg.leftArm.rotation.z = 0.7 + Math.sin(elapsed * 8) * 0.25;
      this.bg.rightArm.rotation.z = -0.7 - Math.sin(elapsed * 8) * 0.25;

      this.khoa.group.position.set(0.75, 0, 0.45);
      this.khoa.group.rotation.y = -0.35;
      this.khoa.leftArm.rotation.x = -0.9;
      this.khoa.rightArm.rotation.x = -0.9;
    } else if (sub === "05") {
      // Khoa sprints across stage to catch descending BG
      const startX = 1.65;
      const endX = 0.0;
      this.khoa.group.position.set(startX + (endX - startX) * p, 0, 0.55);
      this.khoa.group.rotation.y = -0.25;
      const stride = Math.sin(elapsed * 16) * 0.75;
      this.khoa.leftLeg.rotation.x = stride;
      this.khoa.rightLeg.rotation.x = -stride;
      this.khoa.leftArm.rotation.x = -0.8 - stride * 0.5;
      this.khoa.rightArm.rotation.x = -0.8 + stride * 0.5;

      this.bg.group.position.set(-0.25 * (1 - p), 2.35 * (1 - p) + 0.65 * p, 0.55);
    } else if (sub === "06") {
      // Bridal carry + neon pink heart + rising hearts
      this._poseBridalCarry(0, 0.45, elapsed);
      const pulse = 1 + Math.sin(elapsed * 4.5) * 0.08;
      this.neonHeart.scale.setScalar(pulse);
      for (const h of this._risingHearts) {
        h.mesh.position.y += h.speed * clampedDt;
        h.mesh.position.x += Math.sin(elapsed * 2 + h.phase) * 0.22 * clampedDt;
        if (h.mesh.position.y > 3.6) h.mesh.position.y = 0.1;
      }
    } else if (sub === "07") {
      // Cathedral aisle walk in bridal carry
      const walkZ = 1.3 - p * 1.45;
      this._poseBridalCarry(0, walkZ, elapsed);
      this.khoa.leftLeg.rotation.x = Math.sin(elapsed * 5.2) * 0.35;
      this.khoa.rightLeg.rotation.x = -Math.sin(elapsed * 5.2) * 0.35;

      for (const c of this._candles) {
        c.flame.scale.set(
          0.3 + Math.sin(elapsed * 9 + c.phase) * 0.04,
          0.4 + Math.cos(elapsed * 11 + c.phase) * 0.05,
          1
        );
      }

      if (!this._act07LineSwitched && p >= 0.52) {
        this._act07LineSwitched = true;
        this.ui?.setHud({
          badge: GIFT_CONFIG.stageSubtitles["07"].badge,
          subtitle: GIFT_CONFIG.stageSubtitles["07"].lines[1],
        });
      }
    } else if (sub === "08" || sub === "09") {
      // Serenade duet sway
      this.bg.group.position.set(-0.52, 0, 0.72);
      this.khoa.group.position.set(0.52, 0, 0.72);
      this.bg.group.rotation.y = 0.18;
      this.khoa.group.rotation.y = -0.18;
      this.bg.group.rotation.z = Math.sin(elapsed * 2.1) * 0.04;
      this.khoa.group.rotation.z = Math.sin(elapsed * 2.1) * 0.04;

      this.crooner.rotation.z = Math.sin(elapsed * 2.4) * 0.06;
      this.crooner.position.y = Math.abs(Math.sin(elapsed * 4.8)) * 0.05;

      for (const n of this._musicNotes) {
        n.sprite.position.y += n.speed * clampedDt;
        n.sprite.position.x = n.baseX + Math.sin(elapsed * 2.2 + n.phase) * 0.25;
        if (n.sprite.position.y > 4.2) n.sprite.position.y = 0.7;
      }
      this._fireworkParticles.forEach((fp, idx) => {
        const cycle = (elapsed * 0.85 + fp.phase) % 1.4;
        const r = cycle * 1.35;
        const centerX = idx % 2 === 0 ? -1.45 : 1.45;
        fp.sprite.position.set(
          centerX + Math.cos(fp.angle) * r,
          3.4 + Math.sin(fp.angle) * r,
          -3.2
        );
        fp.sprite.material.opacity = Math.max(0, 1 - cycle / 1.4) * 0.85;
      });
    }

    if (this._subElapsed >= dur) {
      const letterModal =
        typeof document !== "undefined"
          ? document.getElementById("letter-modal")
          : null;
      const letterIsOpen = letterModal && !letterModal.classList.contains("hidden");
      if (letterIsOpen) {
        // Keep looping Act 08 backdrop peacefully while the user reads the letter
        this._subElapsed = 0;
        return;
      }

      const idx = SUB_ORDER.indexOf(sub);
      if (idx >= 0 && idx < SUB_ORDER.length - 1) {
        this.jumpToSubScene(SUB_ORDER[idx + 1]);
      } else if (!this._completeFired) {
        this._completeFired = true;
        this.ui?.onSceneComplete?.(5);
      }
    }
  }

  _poseBridalCarry(x, z, elapsed) {
    const bob = Math.sin(elapsed * 3.5) * 0.04;
    this.khoa.group.position.set(x + 0.42, bob, z);
    this.khoa.group.rotation.y = 0.08;
    this.khoa.leftArm.rotation.x = -Math.PI * 0.44;
    this.khoa.rightArm.rotation.x = -Math.PI * 0.44;

    // BG cradled lovingly across Khoa's chest, fully centered inside 9:16 frame
    this.bg.group.position.set(x + 0.14, 0.88 + bob, z + 0.46);
    this.bg.group.rotation.set(0, 0.06, Math.PI * 0.25);
    this.bg.head.rotation.z = -Math.PI * 0.18;
    this.bg.leftArm.rotation.x = -0.45;
    this.bg.rightArm.rotation.x = -0.45;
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
