import * as THREE from 'three';

export class VRSessionManager {
    private xrSession: XRSession | null = null;
    private xrRefSpace: XRReferenceSpace | null = null;
    
    async isSupported(): Promise<boolean> {
        if (!('xr' in navigator)) {
            return false;
        }
        
        try {
            const xr = (navigator as any).xr;
            return await xr.isSessionSupported('immersive-vr');
        } catch (error) {
            console.error('Error checking VR support:', error);
            return false;
        }
    }
    
    async startSession(): Promise<XRSession> {
        if (!('xr' in navigator)) {
            throw new Error('WebXR not available');
        }
        
        const xr = (navigator as any).xr;
        
        this.xrSession = await xr.requestSession('immersive-vr', {
            requiredFeatures: ['local-floor'],
            optionalFeatures: ['bounded-floor', 'hand-tracking'],
        });
        
        this.xrRefSpace = await this.xrSession.requestReferenceSpace('local-floor');
        
        return this.xrSession;
    }
    
    getSession(): XRSession | null {
        return this.xrSession;
    }
    
    getReferenceSpace(): XRReferenceSpace | null {
        return this.xrRefSpace;
    }
    
    async endSession(): Promise<void> {
        if (this.xrSession) {
            await this.xrSession.end();
            this.xrSession = null;
            this.xrRefSpace = null;
        }
    }
}
