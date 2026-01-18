import * as THREE from 'three';

export interface SceneConfig {
    backgroundColor?: number;
    fogColor?: number;
    fogNear?: number;
    fogFar?: number;
}

export class SceneManager {
    scene: THREE.Scene;
    
    constructor(config: SceneConfig = {}) {
        this.scene = new THREE.Scene();
        
        // Set background
        this.scene.background = new THREE.Color(config.backgroundColor || 0x87ceeb);
        
        // Add fog for depth perception
        if (config.fogColor) {
            this.scene.fog = new THREE.Fog(
                config.fogColor,
                config.fogNear || 10,
                config.fogFar || 50
            );
        }
        
        this.setupLights();
        this.setupEnvironment();
    }
    
    private setupLights() {
        // Ambient light for overall scene brightness
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
        this.scene.add(ambientLight);
        
        // Directional light (sun)
        const sunLight = new THREE.DirectionalLight(0xffffff, 1.0);
        sunLight.position.set(10, 20, 10);
        sunLight.castShadow = true;
        sunLight.shadow.mapSize.width = 2048;
        sunLight.shadow.mapSize.height = 2048;
        this.scene.add(sunLight);
        
        // Hemisphere light for natural lighting
        const hemiLight = new THREE.HemisphereLight(0x87ceeb, 0x3a5a40, 0.3);
        this.scene.add(hemiLight);
    }
    
    private setupEnvironment() {
        // Ground plane
        const groundGeometry = new THREE.PlaneGeometry(100, 100);
        const groundMaterial = new THREE.MeshStandardMaterial({
            color: 0x3a5a40,
            roughness: 0.9,
            metalness: 0.1,
        });
        const ground = new THREE.Mesh(groundGeometry, groundMaterial);
        ground.rotation.x = -Math.PI / 2;
        ground.receiveShadow = true;
        this.scene.add(ground);
        
        // Grid helper for spatial awareness
        const gridHelper = new THREE.GridHelper(100, 100, 0x888888, 0x444444);
        gridHelper.position.y = 0.01; // Slightly above ground
        this.scene.add(gridHelper);
        
        // Add some cover objects
        this.addCoverObjects();
    }
    
    private addCoverObjects() {
        const boxGeometry = new THREE.BoxGeometry(2, 1.5, 0.5);
        const boxMaterial = new THREE.MeshStandardMaterial({
            color: 0x8b7355,
            roughness: 0.8,
        });
        
        // Create several cover objects
        const positions = [
            { x: -5, z: 5 },
            { x: 5, z: 5 },
            { x: -5, z: -5 },
            { x: 5, z: -5 },
        ];
        
        positions.forEach(pos => {
            const box = new THREE.Mesh(boxGeometry, boxMaterial);
            box.position.set(pos.x, 0.75, pos.z);
            box.castShadow = true;
            box.receiveShadow = true;
            this.scene.add(box);
        });
    }
    
    addObject(object: THREE.Object3D) {
        this.scene.add(object);
    }
    
    removeObject(object: THREE.Object3D) {
        this.scene.remove(object);
    }
    
    getScene(): THREE.Scene {
        return this.scene;
    }
}
