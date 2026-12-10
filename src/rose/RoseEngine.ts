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

  private rafId = 0;
  private clock = new THREE.Clock();
  private resizeObserver: ResizeObserver;

  private progress = 0;
  private creationDurationSeconds = 15.5;

  private defaultCameraPos = new THREE.Vector3(0.24, 1.52, 4.55);
  private defaultTarget = new THREE.Vector3(0.0, -0.26, 0.0);

  constructor(container: HTMLElement, initialConfig: RoseConfig) {
    this.container = container;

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
    this.controls.autoRotate = true;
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
      },
    });

    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));

    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(width, height),
      initialConfig.bloomIntensity,
      0.56,
      0.68
    );
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(new OutputPass());

    this.rebuildRose(initialConfig);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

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

    this.progress = 0;
    this.material.uniforms.uProgress.value = 0;
    this.material.uniforms.uMode.value = modeToFloat(config.formationMode);
    this.bloomPass.strength = config.bloomIntensity;

    return buffers.stats;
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

  private animate = (): void => {
    this.rafId = requestAnimationFrame(this.animate);

    const delta = Math.min(this.clock.getDelta(), 0.05);
    const elapsed = this.clock.elapsedTime;

    if (this.progress < 1) {
      this.progress = Math.min(1, this.progress + delta / this.creationDurationSeconds);
      this.material.uniforms.uProgress.value = this.progress;
    }

    this.material.uniforms.uTime.value = elapsed;

    // Keep radial aura facing camera gently
    this.backdropMesh.quaternion.copy(this.camera.quaternion);

    this.controls.update();
    this.composer.render();
  };

  public dispose(): void {
    cancelAnimationFrame(this.rafId);
    this.resizeObserver.disconnect();
    const dom = this.renderer.domElement;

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
