import type { DataConnection } from 'peerjs';
import Peer from 'peerjs';
import { ref, onUnmounted } from 'vue';

export interface GameStateMessage {
    type: 'gameState';
    position: { x: number; y: number; z: number };
    rotation: { x: number; y: number; z: number };
    health: number;
    timestamp: number;
}

export interface ShotMessage {
    type: 'shot';
    origin: { x: number; y: number; z: number };
    direction: { x: number; y: number; z: number };
    timestamp: number;
}

export interface HitMessage {
    type: 'hit';
    damage: number;
    timestamp: number;
}

export interface GameEndMessage {
    type: 'gameEnd';
    winner: string;
    reason: 'elimination' | 'disconnect';
}

export interface PingMessage {
    type: 'ping';
}

export interface PongMessage {
    type: 'pong';
}

export type PeerMessage =
    | GameStateMessage
    | ShotMessage
    | HitMessage
    | GameEndMessage
    | PingMessage
    | PongMessage;

export interface PeerConnectionCallbacks {
    onGameState?: (data: GameStateMessage) => void;
    onShot?: (data: ShotMessage) => void;
    onHit?: (data: HitMessage) => void;
    onGameEnd?: (data: GameEndMessage) => void;
    onConnectionOpen?: () => void;
    onConnectionClose?: () => void;
    onConnectionError?: (error: Error) => void;
}

export function usePeerConnection(
    myPeerId: string,
    callbacks: PeerConnectionCallbacks = {}
) {
    const peer = ref<Peer | null>(null);
    const connection = ref<DataConnection | null>(null);
    const isConnected = ref(false);
    const isConnecting = ref(false);
    const error = ref<string | null>(null);
    const latency = ref(0);
    
    // Ping tracking for latency measurement
    let lastPingTime = 0;
    const pingInterval = 2000; // Ping every 2 seconds

    const initialize = () => {
        try {
            peer.value = new Peer(myPeerId, {
                // Use public PeerServer Cloud (can be replaced with self-hosted)
                host: 'peerjs-server.herokuapp.com',
                secure: true,
                port: 443,
                debug: 2, // 0=none, 1=errors, 2=warnings, 3=all
            });

            peer.value.on('open', (id) => {
                console.log('Peer initialized with ID:', id);
            });

            peer.value.on('error', (err) => {
                console.error('Peer error:', err);
                error.value = err.message || 'Unknown peer error';
                if (callbacks.onConnectionError) {
                    callbacks.onConnectionError(err as Error);
                }
            });

            peer.value.on('connection', (conn) => {
                console.log('Incoming connection from:', conn.peer);
                handleConnection(conn);
            });
        } catch (err) {
            console.error('Failed to initialize peer:', err);
            error.value = 'Failed to initialize peer connection';
        }
    };

    const connect = (targetPeerId: string) => {
        if (!peer.value) {
            error.value = 'Peer not initialized';
            return;
        }

        isConnecting.value = true;
        error.value = null;

        try {
            const conn = peer.value.connect(targetPeerId, {
                reliable: true,
                serialization: 'json',
            });
            handleConnection(conn);
        } catch (err) {
            console.error('Failed to connect:', err);
            error.value = 'Failed to connect to peer';
            isConnecting.value = false;
        }
    };

    const handleConnection = (conn: DataConnection) => {
        connection.value = conn;

        conn.on('open', () => {
            console.log('Connection opened with:', conn.peer);
            isConnected.value = true;
            isConnecting.value = false;
            error.value = null;
            
            if (callbacks.onConnectionOpen) {
                callbacks.onConnectionOpen();
            }
            
            // Start ping interval
            startPingInterval();
        });

        conn.on('data', (data) => {
            handleIncomingData(data as PeerMessage);
        });

        conn.on('close', () => {
            console.log('Connection closed');
            isConnected.value = false;
            
            if (callbacks.onConnectionClose) {
                callbacks.onConnectionClose();
            }
        });

        conn.on('error', (err) => {
            console.error('Connection error:', err);
            error.value = err.message || 'Connection error';
            isConnected.value = false;
            
            if (callbacks.onConnectionError) {
                callbacks.onConnectionError(err as Error);
            }
        });
    };

    const handleIncomingData = (data: PeerMessage) => {
        switch (data.type) {
            case 'gameState':
                if (callbacks.onGameState) {
                    callbacks.onGameState(data);
                }
                break;
            case 'shot':
                if (callbacks.onShot) {
                    callbacks.onShot(data);
                }
                break;
            case 'hit':
                if (callbacks.onHit) {
                    callbacks.onHit(data);
                }
                break;
            case 'gameEnd':
                if (callbacks.onGameEnd) {
                    callbacks.onGameEnd(data);
                }
                break;
            case 'ping':
                // Respond with pong
                send({ type: 'pong' });
                break;
            case 'pong':
                // Calculate latency
                const now = Date.now();
                latency.value = now - lastPingTime;
                break;
        }
    };

    const send = (message: PeerMessage) => {
        if (!connection.value || !isConnected.value) {
            console.warn('Cannot send: not connected');
            return false;
        }

        try {
            connection.value.send(message);
            return true;
        } catch (err) {
            console.error('Failed to send message:', err);
            return false;
        }
    };

    const sendGameState = (state: Omit<GameStateMessage, 'type'>) => {
        return send({ type: 'gameState', ...state });
    };

    const sendShot = (shot: Omit<ShotMessage, 'type'>) => {
        return send({ type: 'shot', ...shot });
    };

    const sendHit = (hit: Omit<HitMessage, 'type'>) => {
        return send({ type: 'hit', ...hit });
    };

    const sendGameEnd = (gameEnd: Omit<GameEndMessage, 'type'>) => {
        return send({ type: 'gameEnd', ...gameEnd });
    };

    const startPingInterval = () => {
        setInterval(() => {
            if (isConnected.value) {
                lastPingTime = Date.now();
                send({ type: 'ping' } as any);
            }
        }, pingInterval);
    };

    const disconnect = () => {
        if (connection.value) {
            connection.value.close();
            connection.value = null;
        }
        
        if (peer.value) {
            peer.value.destroy();
            peer.value = null;
        }
        
        isConnected.value = false;
        isConnecting.value = false;
    };

    // Cleanup on unmount
    onUnmounted(() => {
        disconnect();
    });

    return {
        // State
        peer,
        connection,
        isConnected,
        isConnecting,
        error,
        latency,
        
        // Methods
        initialize,
        connect,
        disconnect,
        send,
        sendGameState,
        sendShot,
        sendHit,
        sendGameEnd,
    };
}
