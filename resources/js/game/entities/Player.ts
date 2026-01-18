import * as THREE from 'three';

export interface PlayerConfig {
    position?: THREE.Vector3;
    color?: number;
    name?: string;
}

export class Player {
    position: THREE.Vector3;
    rotation: THREE.Euler;
    health: number;
    maxHealth: number;
    name: string;
    
    mesh?: THREE.Group;
    
    constructor(config: PlayerConfig = {}) {
        this.position = config.position || new THREE.Vector3(0, 0, 0);
        this.rotation = new THREE.Euler(0, 0, 0);
        this.health = 100;
        this.maxHealth = 100;
        this.name = config.name || 'Player';
        
        this.createMesh(config.color || 0xff5555);
    }
    
    private createMesh(color: number) {
        this.mesh = new THREE.Group();
        
        // Body
        const bodyGeometry = new THREE.CapsuleGeometry(0.3, 1.2, 8, 16);
        const bodyMaterial = new THREE.MeshStandardMaterial({ color });
        const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
        body.castShadow = true;
        this.mesh.add(body);
        
        // Head
        const headGeometry = new THREE.SphereGeometry(0.2, 16, 16);
        const headMaterial = new THREE.MeshStandardMaterial({
            color: color + 0x444444,
        });
        const head = new THREE.Mesh(headGeometry, headMaterial);
        head.position.y = 0.9;
        head.castShadow = true;
        this.mesh.add(head);
        
        // Update mesh position
        this.mesh.position.copy(this.position);
    }
    
    updatePosition(x: number, y: number, z: number) {
        this.position.set(x, y, z);
        if (this.mesh) {
            this.mesh.position.copy(this.position);
        }
    }
    
    updateRotation(x: number, y: number, z: number) {
        this.rotation.set(x, y, z);
        if (this.mesh) {
            this.mesh.rotation.copy(this.rotation);
        }
    }
    
    takeDamage(amount: number): boolean {
        this.health = Math.max(0, this.health - amount);
        return this.health <= 0;
    }
    
    heal(amount: number) {
        this.health = Math.min(this.maxHealth, this.health + amount);
    }
    
    isDead(): boolean {
        return this.health <= 0;
    }
    
    getMesh(): THREE.Group | undefined {
        return this.mesh;
    }
    
    dispose() {
        if (this.mesh) {
            this.mesh.traverse((child) => {
                if (child instanceof THREE.Mesh) {
                    child.geometry.dispose();
                    if (child.material instanceof THREE.Material) {
                        child.material.dispose();
                    }
                }
            });
        }
    }
}
