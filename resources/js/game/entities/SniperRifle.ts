import * as THREE from 'three';

export interface WeaponConfig {
    damage?: number;
    fireRate?: number;
    range?: number;
}

export class SniperRifle {
    damage: number;
    fireRate: number;
    range: number;
    lastShotTime: number;
    
    mesh?: THREE.Group;
    
    constructor(config: WeaponConfig = {}) {
        this.damage = config.damage || 50;
        this.fireRate = config.fireRate || 1000; // ms between shots
        this.range = config.range || 100;
        this.lastShotTime = 0;
        
        this.createMesh();
    }
    
    private createMesh() {
        this.mesh = new THREE.Group();
        
        // Barrel
        const barrelGeometry = new THREE.CylinderGeometry(0.02, 0.02, 0.8, 8);
        const barrelMaterial = new THREE.MeshStandardMaterial({
            color: 0x333333,
            metalness: 0.8,
            roughness: 0.2,
        });
        const barrel = new THREE.Mesh(barrelGeometry, barrelMaterial);
        barrel.rotation.x = Math.PI / 2;
        barrel.position.z = -0.4;
        this.mesh.add(barrel);
        
        // Stock
        const stockGeometry = new THREE.BoxGeometry(0.1, 0.1, 0.3);
        const stockMaterial = new THREE.MeshStandardMaterial({
            color: 0x5a3a1a,
            roughness: 0.7,
        });
        const stock = new THREE.Mesh(stockGeometry, stockMaterial);
        stock.position.z = 0.15;
        this.mesh.add(stock);
        
        // Scope
        const scopeGeometry = new THREE.CylinderGeometry(0.03, 0.03, 0.2, 8);
        const scopeMaterial = new THREE.MeshStandardMaterial({
            color: 0x111111,
            metalness: 0.9,
            roughness: 0.1,
        });
        const scope = new THREE.Mesh(scopeGeometry, scopeMaterial);
        scope.rotation.x = Math.PI / 2;
        scope.position.y = 0.08;
        scope.position.z = -0.2;
        this.mesh.add(scope);
    }
    
    canShoot(): boolean {
        const now = Date.now();
        return now - this.lastShotTime >= this.fireRate;
    }
    
    shoot(): { origin: THREE.Vector3; direction: THREE.Vector3 } | null {
        if (!this.canShoot() || !this.mesh) {
            return null;
        }
        
        this.lastShotTime = Date.now();
        
        // Get world position and direction
        const worldPosition = new THREE.Vector3();
        const worldDirection = new THREE.Vector3();
        
        this.mesh.getWorldPosition(worldPosition);
        this.mesh.getWorldDirection(worldDirection);
        
        return {
            origin: worldPosition,
            direction: worldDirection.normalize(),
        };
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
