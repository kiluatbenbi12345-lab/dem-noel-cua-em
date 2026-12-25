import * as THREE from "../../vendor/three.module.min.js";
import { GIFT_CONFIG } from "../config.js";
import { createGlowTexture, loadImageTexture } from "../textures.js";

function createTunnelWallTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");

  const bg = ctx.createLinearGradient(0, 0, 512, 512);
  bg.addColorStop(0, "#081232");
  bg.addColorStop(0.5, "#132963");
  bg.addColorStop(1, "#09163a");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 512);

  // Warp longitudinal stripes
  ctx.strokeStyle = "rgba(61, 230, 216, 0.22)";
  ctx.lineWidth = 2;
  for (let x = 0; x < 512; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 512);
    ctx.stroke();
  }

  // Golden orbital rings
  ctx.strokeStyle = "rgba(243, 201, 120, 0.24)";
  ctx.lineWidth = 3;
  for (let y = 0; y < 512; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }

  // Tiny cosmic star specks
  ctx.fillStyle = "rgba(255, 245, 220, 0.65)";
  for (let i = 0; i < 160; i++) {
    const sx = (i * 97) % 512;
    const sy = (i * 173) % 512;
    ctx.fillRect(sx, sy, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 3);
  return tex;
}

export class Scene3Tunnel {
  constructor(renderer, camera, audio, uiCallbacks) {
    this.renderer = renderer;
    this.camera = camera;
    this.audio = audio;
    this.ui = uiCallbacks;

    this.scene = new THREE.Scene();
    this.isPaused = false;
    this._duration = 13.5;
    this._elapsed = 0;
    this._completeFired = false;

    this._disposables = [];
    this._textures = [];
    this._astrolabes = [];
    this._portals = [];
    this._speedStreaks = [];
  }

  async init() {
    this.scene.background = new THREE.Color("#060c22");
    this.scene.fog = new THREE.FogExp2("#081333", 0.028);

    this._glowTex = this._trackTex(createGlowTexture(128));
    this._tunnelTex = this._trackTex(createTunnelWallTexture());

    this._buildLights();
    this._buildCurveAndWormhole();
    this._buildAstrolabes();
    this._buildPhotoPortals();
    this._buildSpeedStreaks();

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
    this.scene.add(new THREE.AmbientLight("#b9d6ff", 0.95));
    const frontLight = new THREE.PointLight("#ffe6b3", 2.2, 32);
    this.frontLight = frontLight;
    this.scene.add(frontLight);
  }

  _buildCurveAndWormhole() {
    const pts = [];
    const total = 14;
    for (let i = 0; i <= total; i++) {
      const f = i / total;
      const z = -f * 95;
      const x = Math.sin(f * Math.PI * 2.2) * 5.2;
      const y = Math.cos(f * Math.PI * 1.8) * 3.1;
      pts.push(new THREE.Vector3(x, y, z));
    }
    this.curve = new THREE.CatmullRomCurve3(pts);

    // Wormhole inner tube
    const tubeGeo = this._track(new THREE.TubeGeometry(this.curve, 160, 4.4, 24, false));
    const tubeMat = this._track(
      new THREE.MeshBasicMaterial({
        map: this._tunnelTex,
        side: THREE.BackSide,
        transparent: true,
        opacity: 0.92,
      })
    );
    this.tunnelMesh = new THREE.Mesh(tubeGeo, tubeMat);
    this.scene.add(this.tunnelMesh);

    // Twin golden rails along floor of tunnel
    const railMat = this._track(
      new THREE.MeshStandardMaterial({
        color: "#f3c978",
        emissive: "#d99d3b",
        emissiveIntensity: 0.9,
        metalness: 0.8,
        roughness: 0.25,
      })
    );

    for (const side of [-1, 1]) {
      const railPts = [];
      for (let i = 0; i <= 90; i++) {
        const t = i / 90;
        const p = this.curve.getPointAt(t);
        const tangent = this.curve.getTangentAt(t);
        const up = new THREE.Vector3(0, 1, 0);
        const right = new THREE.Vector3().crossVectors(tangent, up).normalize();
        const railPos = p
          .clone()
          .addScaledVector(right, side * 1.45)
          .addScaledVector(up, -1.75);
        railPts.push(railPos);
      }
      const railCurve = new THREE.CatmullRomCurve3(railPts);
      const railGeo = this._track(
        new THREE.TubeGeometry(railCurve, 120, 0.055, 8, false)
      );
      this.scene.add(new THREE.Mesh(railGeo, railMat));
    }
  }

  _buildAstrolabes() {
    const goldMat = this._track(
      new THREE.MeshStandardMaterial({
        color: "#f3c978",
        emissive: "#c98b2c",
        emissiveIntensity: 0.65,
        metalness: 0.85,
        roughness: 0.2,
      })
    );
    const tealMat = this._track(
      new THREE.MeshBasicMaterial({
        color: "#3de6d8",
        transparent: true,
        opacity: 0.65,
      })
    );

    const count = 9;
    for (let i = 0; i < count; i++) {
      const t = 0.07 + (i / count) * 0.86;
      const pos = this.curve.getPointAt(t);
      const tangent = this.curve.getTangentAt(t);

      const group = new THREE.Group();
      group.position.copy(pos);
      group.lookAt(pos.clone().add(tangent));

      const outerRing = new THREE.Mesh(
        this._track(new THREE.TorusGeometry(3.55, 0.055, 10, 48)),
        goldMat
      );
      group.add(outerRing);

      const innerRing = new THREE.Mesh(
        this._track(new THREE.TorusGeometry(3.05, 0.032, 8, 42)),
        tealMat
      );
      group.add(innerRing);

      // Clockwork ticks
      for (let k = 0; k < 8; k++) {
        const a = (k * Math.PI * 2) / 8;
        const tick = new THREE.Mesh(
          this._track(new THREE.BoxGeometry(0.08, 0.34, 0.08)),
          goldMat
        );
        tick.position.set(Math.cos(a) * 3.3, Math.sin(a) * 3.3, 0);
        tick.rotation.z = a + Math.PI / 2;
        outerRing.add(tick);
      }

      this.scene.add(group);
      this._astrolabes.push({
        outerRing,
        innerRing,
        speed: (i % 2 === 0 ? 1 : -1) * (0.45 + (i % 3) * 0.15),
      });
    }
  }

  _buildPhotoPortals() {
    const photoUrls = [
      ...(GIFT_CONFIG.assets?.memories || []),
      GIFT_CONFIG.assets?.heroSunset,
    ].filter(Boolean);

    const rimMat = this._track(
      new THREE.MeshStandardMaterial({
        color: "#f3c978",
        emissive: "#d99d3b",
        emissiveIntensity: 0.75,
        metalness: 0.85,
        roughness: 0.2,
      })
    );

    const total = photoUrls.length;
    photoUrls.forEach((url, idx) => {
      const t = 0.085 + ((idx + 0.35) / total) * 0.82;
      const center = this.curve.getPointAt(t);
      const tangent = this.curve.getTangentAt(t);
      const prevPt = this.curve.getPointAt(Math.max(0, t - 0.02));
      const up = new THREE.Vector3(0, 1, 0);
      const right = new THREE.Vector3().crossVectors(tangent, up).normalize();

      const side = idx % 2 === 0 ? -1 : 1;
      const portalPos = center
        .clone()
        .addScaledVector(right, side * 1.05)
        .addScaledVector(up, (idx % 3 - 1) * 0.24);

      const portal = new THREE.Group();
      portal.position.copy(portalPos);
      portal.lookAt(prevPt);

      const tex = this._trackTex(
        loadImageTexture(url, {
          squareCover: true,
          fallbackLabel: `#${idx + 1}`,
        })
      );

      const photoMesh = new THREE.Mesh(
        this._track(new THREE.CircleGeometry(0.95, 36)),
        this._track(
          new THREE.MeshBasicMaterial({
            map: tex,
            side: THREE.DoubleSide,
          })
        )
      );
      portal.add(photoMesh);

      const goldRim = new THREE.Mesh(
        this._track(new THREE.TorusGeometry(0.98, 0.065, 12, 42)),
        rimMat
      );
      portal.add(goldRim);

      const halo = new THREE.Sprite(
        this._track(
          new THREE.SpriteMaterial({
            map: this._glowTex,
            color: "#ffe4a3",
            transparent: true,
            opacity: 0.48,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          })
        )
      );
      halo.scale.set(2.9, 2.9, 1);
      halo.position.z = -0.05;
      portal.add(halo);

      this.scene.add(portal);
      this._portals.push({ portal, baseY: portalPos.y, idx });
    });
  }

  _buildSpeedStreaks() {
    const streakMat = this._track(
      new THREE.MeshBasicMaterial({
        color: "#8ceeff",
        transparent: true,
        opacity: 0.5,
        blending: THREE.AdditiveBlending,
      })
    );
    const streakGeo = this._track(new THREE.CylinderGeometry(0.014, 0.014, 1.8, 5));
    streakGeo.rotateX(Math.PI / 2);

    for (let i = 0; i < 95; i++) {
      const t = Math.random();
      const angle = Math.random() * Math.PI * 2;
      const radius = 2.0 + Math.random() * 1.9;
      const mesh = new THREE.Mesh(streakGeo, streakMat);
      this.scene.add(mesh);
      this._speedStreaks.push({ mesh, t, angle, radius, speed: 0.08 + Math.random() * 0.06 });
    }
  }

  enter() {
    this.isPaused = false;
    this._elapsed = 0;
    this._completeFired = false;

    const startPt = this.curve.getPointAt(0);
    const lookPt = this.curve.getPointAt(0.04);
    this.camera.position.copy(startPt);
    this.camera.lookAt(lookPt);

    this.audio?.playNoel();
    this.ui?.setHud({
      badge: "✦ DÒNG KÝ ỨC",
      headerLabel: GIFT_CONFIG.coupleHeader,
      showStars: false,
      starCount: 0,
      showSkip: true,
      showPause: true,
      showLetterBtn: true,
      showHeroTitle: false,
      showGauge: false,
      subtitle: "11 khoảnh khắc dịu dàng đôi mình bên nhau...",
    });
  }

  exit() {}

  onPointerDown() {}

  setPaused(paused) {
    this.isPaused = Boolean(paused);
  }

  update(dt, elapsed, pointer = { x: 0, y: 0 }) {
    if (this.isPaused) return;
    const clampedDt = Math.min(dt, 0.05);
    this._elapsed += clampedDt;

    const progress = Math.min(0.97, this._elapsed / this._duration);
    const camPt = this.curve.getPointAt(progress);
    const lookT = Math.min(0.995, progress + 0.035);
    const lookPt = this.curve.getPointAt(lookT);

    // Subtle pointer parallax offset
    const parallaxOffset = new THREE.Vector3(
      (pointer?.x || 0) * 0.35,
      (pointer?.y || 0) * 0.25,
      0
    );

    this.camera.position.copy(camPt).add(parallaxOffset);
    this.camera.lookAt(lookPt);
    this.frontLight.position.copy(camPt).lerp(lookPt, 0.3);

    this._tunnelTex.offset.x = -elapsed * 0.22;

    for (const a of this._astrolabes) {
      a.outerRing.rotation.z += clampedDt * a.speed;
      a.innerRing.rotation.z -= clampedDt * a.speed * 1.4;
    }

    for (const p of this._portals) {
      p.portal.position.y = p.baseY + Math.sin(elapsed * 1.8 + p.idx) * 0.12;
    }

    for (const s of this._speedStreaks) {
      s.t -= s.speed * clampedDt;
      if (s.t < 0) s.t += 1;
      const pt = this.curve.getPointAt(s.t);
      const tan = this.curve.getTangentAt(s.t);
      const right = new THREE.Vector3()
        .crossVectors(tan, new THREE.Vector3(0, 1, 0))
        .normalize();
      const up = new THREE.Vector3().crossVectors(right, tan).normalize();

      s.mesh.position
        .copy(pt)
        .addScaledVector(right, Math.cos(s.angle) * s.radius)
        .addScaledVector(up, Math.sin(s.angle) * s.radius);
      s.mesh.lookAt(s.mesh.position.clone().add(tan));
    }

    if (this._elapsed >= this._duration && !this._completeFired) {
      this._completeFired = true;
      this.ui?.onSceneComplete?.(4);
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
