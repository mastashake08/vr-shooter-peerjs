import * as THREE from 'three';

export interface GameState {
    position: { x: number; y: number; z: number };
    rotation: { x: number; y: number; z: number };
    health: number;
    timestamp: number;
}

export interface ShotEvent {
    origin: { x: number; y: number; z: number };
    direction: { x: number; y: number; z: number };
    timestamp: number;
}

export class GameController {
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    xrSession: XRSession | null = null;
    
    // Game state
    localPlayer: {
        position: THREE.Vector3;
        rotation: THREE.Euler;
        health: number;
    };
    
    remotePlayer: {
        position: THREE.Vector3;
        rotation: THREE.Euler;
        health: number;
        mesh?: THREE.Mesh;
    };
    
    // Callbacks
    onGameStateUpdate?: (state: GameState) => void;
    onShoot?: (event: ShotEvent) => void;

    constructor(container: HTMLElement) {
        // Initialize Three.js scene
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x87ceeb);
        
        // Setup camera
        this.camera = new THREE.PerspectiveCamera(
            75,
            window.innerWidth / window.innerHeight,
            0.1,
            1000
        );
        this.camera.position.set(0, 1.6, 0); // VR eye height
        
        // Setup renderer
        this.renderer = new THREE.WebGLRenderer({ antialias: true });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.xr.enabled = true;
        container.appendChild(this.renderer.domElement);
        
        // Initialize player states
        this.localPlayer = {
            position: new THREE.Vector3(0, 1.6, 0),
            rotation: new THREE.Euler(0, 0, 0),
            health: 100,
        };
        
        this.remotePlayer = {
            position: new THREE.Vector3(0, 1.6, 10),
            rotation: new THREE.Euler(0, 0, 0),
            health: 100,
        };
        
        this.setupScene();
        this.setupLights();
        this.setupRemotePlayer();
        
        // Handle window resize
        window.addEventListener('resize', this.onWindowResize.bind(this));
    }
    
    setupScene() {
        // Add ground plane
        const groundGeometry = new THREE.PlaneGeometry(50, 50);
        const groundMaterial = new THREE.MeshStandardMaterial({
            color: 0x3a5a40,
            roughness: 0.8,
        });
        const ground = new THREE.Mesh(groundGeometry, groundMaterial);
        ground.rotation.x = -Math.PI / 2;
        this.scene.add(ground);
        
        // Add grid helper for spatial reference
        const gridHelper = new THREE.GridHelper(50, 50, 0x888888, 0x444444);
        this.scene.add(gridHelper);
    }
    
    setupLights() {
        // Ambient light
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
        this.scene.add(ambientLight);
        
        // Directional light (sun)
        const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
        directionalLight.position.set(10, 20, 10);
        directionalLight.castShadow = true;
        this.scene.add(directionalLight);
    }
    
    setupRemotePlayer() {
        // Simple avatar for opponent
        const bodyGeometry = new THREE.CapsuleGeometry(0.3, 1.2, 8, 16);
        const bodyMaterial = new THREE.MeshStandardMaterial({ color: 0xff5555 });
        const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
        body.position.copy(this.remotePlayer.position);
        this.scene.add(body);
        this.remotePlayer.mesh = body;
        
        // Add head marker
        const headGeometry = new THREE.SphereGeometry(0.2);
        const headMaterial = new THREE.MeshStandardMaterial({ color: 0xffaaaa });
        const head = new THREE.Mesh(headGeometry, headMaterial);
        head.position.y = 0.9;
        body.add(head);
    }
    
    async startVRSession() {
        if (!('xr' in navigator)) {
            throw new Error('WebXR not supported');
        }
        
        const xr = (navigator as any).xr;
        const supported = await xr.isSessionSupported('immersive-vr');
        
        if (!supported) {
            throw new Error('immersive-vr not supported');
        }
        
        this.xrSession = await xr.requestSession('immersive-vr', {
            optionalFeatures: ['local-floor', 'bounded-floor', 'hand-tracking'],
        });
        
        await this.renderer.xr.setSession(this.xrSession);
        this.renderer.setAnimationLoop(this.gameLoop.bind(this));
    }
    
    gameLoop(time: number, frame?: XRFrame) {
        if (frame && this.xrSession) {
            // Get VR pose
            const pose = frame.getViewerPose(
                this.xrSession.requestReferenceSpace('local').then(space => space)
            );
            
            // Update local player position from VR headset
            if (pose) {
                const transform = pose.transform;
                this.localPlayer.position.set(
                    transform.position.x,
                    transform.position.y,
                    transform.position.z
                );
                
                // Send position update via callback
                if (this.onGameStateUpdate) {
                    this.onGameStateUpdate({
                        position: {
                            x: this.localPlayer.position.x,
                            y: this.localPlayer.position.y,
                            z: this.localPlayer.position.z,
                        },
                        rotation: {
                            x: this.localPlayer.rotation.x,
                            y: this.localPlayer.rotation.y,
                            z: this.localPlayer.rotation.z,
                        },
                        health: this.localPlayer.health,
                        timestamp: Date.now(),
                    });
                }
            }
        }
        
        // Render scene
        this.renderer.render(this.scene, this.camera);
    }
    
    updateRemotePlayer(state: GameState) {
        this.remotePlayer.position.set(
            state.position.x,
            state.position.y,
            state.position.z
        );
        this.remotePlayer.rotation.set(
            state.rotation.x,
            state.rotation.y,
            state.rotation.z
        );
        this.remotePlayer.health = state.health;
        
        // Update mesh position
        if (this.remotePlayer.mesh) {
            this.remotePlayer.mesh.position.copy(this.remotePlayer.position);
            this.remotePlayer.mesh.rotation.copy(this.remotePlayer.rotation);
        }
    }
    
    onWindowResize() {
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(window.innerWidth, window.innerHeight);
    }
    
    dispose() {
        window.removeEventListener('resize', this.onWindowResize.bind(this));
        this.renderer.dispose();
        if (this.xrSession) {
            this.xrSession.end();
        }
    }
}
