import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { generateRoseBuffers } from './roseGeometry';
import { ROSE_FRAGMENT_SHADER, ROSE_VERTEX_SHADER } from './shaders';
import type { FormationMode, RoseConfig, RoseStats } from './types';

function modeToFloat(mode: FormationMode): number {
  switch (mode) {
    case 'vortex':
      return 0;
    case 'loom':
      return 1;
    case 'implosion':
      return 2;
  }
}

export interface RoseEngineCallbacks {
  onFrameProgress?: (progress: number) => void;
  onStats?: (stats: RoseStats) => void;
}

export class RoseEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private composer: EffectComposer;
  private bloomPass: UnrealBloomPass;
  private points: THREE.Points | null = null;
  private geometry: THREE.BufferGeometry | null = null;
  private material: THREE.ShaderMaterial;
  private backdropMesh: THREE.Mesh;

  private raycaster = new THREE.Raycaster();
  private pointerNdc = new THREE.Vector2(99, 99);
  private interactionPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  private targetPointer3D = new THREE.Vector3(0, 0.2, 0);
  private currentPointer3D = new THREE.Vector3(0, 0.2, 0);
  private prevPointer3D = new THREE.Vector3(0, 0.2, 0);
  private pointerVel = new THREE.Vector3(0, 0, 0);
  private targetPointerStrength = 0;
  private currentPointerStrength = 0;

  private rafId = 0;
  private clock = new THREE.Clock();
  private resizeObserver: ResizeObserver;

  private progress = 0;
  private isPlaying = true;
  private autoRotate = true;
  private creationDurationSeconds = 15.5;
  private callbacks: RoseEngineCallbacks;

  private defaultCameraPos = new THREE.Vector3(0.24, 1.52, 4.55);
  private defaultTarget = new THREE.Vector3(0.0, -0.26, 0.0);

  constructor(
    container: HTMLElement,
    initialConfig: RoseConfig,
    callbacks: RoseEngineCallbacks = {}
  ) {
    this.container = container;
    this.callbacks = callbacks;

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);

    this.renderer = new THREE.WebGLRenderer({
      antialias: false,
      powerPreference: 'high-performance',
      alpha: false,
    });
    this.renderer.setPixelRatio(pixelRatio);
    this.renderer.setSize(width, height);
    this.renderer.setClearColor(0x060206, 1);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();

    this.camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 80);
    this.camera.position.copy(this.defaultCameraPos);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.copy(this.defaultTarget);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.055;
    this.controls.enablePan = false;
    this.controls.minDistance = 2.4;
    this.controls.maxDistance = 10.5;
    this.controls.minPolarAngle = 0.25;
    this.controls.maxPolarAngle = Math.PI * 0.78;
    this.controls.autoRotate = this.autoRotate;
    this.controls.autoRotateSpeed = 0.42;
    this.controls.update();

    // Subtle deep velvet-rose radial aura behind the flower
    this.backdropMesh = this.createBackdropAura();
    this.scene.add(this.backdropMesh);

    this.material = new THREE.ShaderMaterial({
      vertexShader: ROSE_VERTEX_SHADER,
      fragmentShader: ROSE_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uProgress: { value: 0 },
        uMode: { value: modeToFloat(initialConfig.formationMode) },
        uPixelRatio: { value: pixelRatio },
        uBaseSize: { value: this.computeBaseSize(height) },
        uPointer: { value: this.currentPointer3D },
        uPointerStrength: { value: 0 },
        uPointerVel: { value: this.pointerVel },
      },
    });

    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));

    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(width, height),
      0.44,
      0.56,
      0.68
    );
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(new OutputPass());

    this.rebuildRose(initialConfig);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    this.bindPointerEvents();
    this.animate();
  }

  private createBackdropAura(): THREE.Mesh {
    const auraGeo = new THREE.PlaneGeometry(14, 14);
    const auraMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uGlowColor: { value: new THREE.Color(0x2a0819) },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uGlowColor;
        varying vec2 vUv;
        void main() {
          float d = length(vUv - 0.5) * 2.0;
          float glow = exp(-d * d * 3.2);
          gl_FragColor = vec4(uGlowColor, glow * 0.72);
        }
      `,
    });
    const mesh = new THREE.Mesh(auraGeo, auraMat);
    mesh.position.set(0, 0.1, -3.5);
    return mesh;
  }

  private computeBaseSize(viewportHeight: number): number {
    return Math.max(11, Math.min(20, viewportHeight * 0.0175));
  }

  public rebuildRose(config: RoseConfig): RoseStats {
    const buffers = generateRoseBuffers(config);

    if (this.points) {
      this.scene.remove(this.points);
    }
    if (this.geometry) {
      this.geometry.dispose();
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(buffers.positions, 3));
    geometry.setAttribute('aScatter', new THREE.BufferAttribute(buffers.scatter, 3));
    geometry.setAttribute('aColor', new THREE.BufferAttribute(buffers.colors, 3));
    geometry.setAttribute('aBirthOrder', new THREE.BufferAttribute(buffers.birthOrder, 1));
    geometry.setAttribute('aSize', new THREE.BufferAttribute(buffers.sizes, 1));
    geometry.setAttribute('aRandom', new THREE.BufferAttribute(buffers.randoms, 4));
    geometry.setAttribute('aKind', new THREE.BufferAttribute(buffers.kinds, 1));

    // Bounding sphere covers scatter nebula so Three.js never frustum-culls particles
    geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 8.5);

    this.geometry = geometry;
    this.points = new THREE.Points(geometry, this.material);
    this.points.frustumCulled = false;
    this.scene.add(this.points);

    this.material.uniforms.uMode.value = modeToFloat(config.formationMode);
    this.callbacks.onStats?.(buffers.stats);
    return buffers.stats;
  }

  public setFormationMode(mode: FormationMode): void {
    this.material.uniforms.uMode.value = modeToFloat(mode);
  }

  public setProgress(value: number): void {
    this.progress = Math.max(0, Math.min(1, value));
    this.material.uniforms.uProgress.value = this.progress;
  }

  public setPlaying(playing: boolean): void {
    this.isPlaying = playing;
  }

  public setAutoRotate(enabled: boolean): void {
    this.autoRotate = enabled;
    this.controls.autoRotate = enabled;
  }

  public setBloomIntensity(strength: number): void {
    this.bloomPass.strength = strength;
  }

  public resetCamera(): void {
    this.camera.position.copy(this.defaultCameraPos);
    this.controls.target.copy(this.defaultTarget);
    this.controls.update();
  }

  public capturePng(): string {
    this.composer.render();
    return this.renderer.domElement.toDataURL('image/png');
  }

  private handleResize(): void {
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);

    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();

    this.renderer.setPixelRatio(pixelRatio);
    this.renderer.setSize(width, height);
    this.composer.setSize(width, height);
    this.bloomPass.resolution.set(width, height);

    this.material.uniforms.uPixelRatio.value = pixelRatio;
    this.material.uniforms.uBaseSize.value = this.computeBaseSize(height);
  }

  private onPointerMove = (event: PointerEvent): void => {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    this.pointerNdc.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

    // Camera-facing plane passing near rose center
    const camDir = new THREE.Vector3();
    this.camera.getWorldDirection(camDir);
    this.interactionPlane.setFromNormalAndCoplanarPoint(
      camDir.negate(),
      new THREE.Vector3(0, 0.25, 0)
    );

    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const hit = new THREE.Vector3();
    if (this.raycaster.ray.intersectPlane(this.interactionPlane, hit)) {
      this.targetPointer3D.copy(hit);
      this.targetPointerStrength = 1.0;
    }
  };

  private onPointerLeave = (): void => {
    this.targetPointerStrength = 0;
  };

  private bindPointerEvents(): void {
    const dom = this.renderer.domElement;
    dom.addEventListener('pointermove', this.onPointerMove);
    dom.addEventListener('pointerleave', this.onPointerLeave);
  }

  private animate = (): void => {
    this.rafId = requestAnimationFrame(this.animate);

    const delta = Math.min(this.clock.getDelta(), 0.05);
    const elapsed = this.clock.elapsedTime;

    if (this.isPlaying && this.progress < 1) {
      this.progress = Math.min(1, this.progress + delta / this.creationDurationSeconds);
      this.material.uniforms.uProgress.value = this.progress;
      this.callbacks.onFrameProgress?.(this.progress);
    }

    // Smooth pointer inertia & velocity breeze
    this.prevPointer3D.copy(this.currentPointer3D);
    this.currentPointer3D.lerp(this.targetPointer3D, Math.min(1, delta * 12));
    this.pointerVel
      .subVectors(this.currentPointer3D, this.prevPointer3D)
      .multiplyScalar(1 / Math.max(delta, 0.008));
    this.pointerVel.clampLength(0, 2.2);

    this.targetPointerStrength = Math.max(0, this.targetPointerStrength - delta * 0.45);
    this.currentPointerStrength = THREE.MathUtils.lerp(
      this.currentPointerStrength,
      this.targetPointerStrength,
      Math.min(1, delta * 8)
    );

    this.material.uniforms.uTime.value = elapsed;
    this.material.uniforms.uPointer.value.copy(this.currentPointer3D);
    this.material.uniforms.uPointerStrength.value = this.currentPointerStrength;
    this.material.uniforms.uPointerVel.value.copy(this.pointerVel);

    // Keep radial aura facing camera gently
    this.backdropMesh.quaternion.copy(this.camera.quaternion);

    this.controls.update();
    this.composer.render();
  };

  public dispose(): void {
    cancelAnimationFrame(this.rafId);
    this.resizeObserver.disconnect();
    const dom = this.renderer.domElement;
    dom.removeEventListener('pointermove', this.onPointerMove);
    dom.removeEventListener('pointerleave', this.onPointerLeave);

    this.controls.dispose();
    this.geometry?.dispose();
    this.material.dispose();
    this.backdropMesh.geometry.dispose();
    (this.backdropMesh.material as THREE.Material).dispose();
    this.composer.dispose();
    this.renderer.dispose();

    if (dom.parentElement === this.container) {
      this.container.removeChild(dom);
    }
  }
}
