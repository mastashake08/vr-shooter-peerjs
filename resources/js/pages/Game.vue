<script setup lang="ts">
import { Head } from '@inertiajs/vue3';
import { onMounted, onUnmounted, ref } from 'vue';

import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { usePeerConnection } from '@/composables/usePeerConnection';
import { GameController } from '@/game/GameController';

interface Props {
    myPeerId: string;
    opponentPeerId: string;
}

const props = defineProps<Props>();

const gameContainer = ref<HTMLDivElement | null>(null);
const gameController = ref<GameController | null>(null);
const peerConnection = usePeerConnection(props.myPeerId, {
    onConnectionOpen: () => {
        console.log('Connected to opponent');
        status.value = 'connected';
    },
    onGameState: (data) => {
        // Update opponent position in game
        if (gameController.value) {
            gameController.value.updateRemotePlayer(data);
        }
    },
    onShot: (data) => {
        console.log('Opponent shot:', data);
        // TODO: Handle shot detection
    },
    onHit: (data) => {
        console.log('We got hit:', data);
        // TODO: Handle taking damage
    },
    onGameEnd: (data) => {
        console.log('Game ended:', data);
        status.value = 'ended';
        endMessage.value = `${data.winner} wins!`;
    },
    onConnectionClose: () => {
        console.log('Opponent disconnected');
        status.value = 'disconnected';
    },
    onConnectionError: (error) => {
        console.error('Connection error:', error);
        errorMessage.value = error.message;
    },
});

const status = ref<'connecting' | 'connected' | 'vr' | 'ended' | 'disconnected'>('connecting');
const errorMessage = ref<string | null>(null);
const endMessage = ref<string | null>(null);
const vrSupported = ref(false);

onMounted(async () => {
    // Check VR support
    if ('xr' in navigator) {
        const xr = (navigator as any).xr;
        vrSupported.value = await xr.isSessionSupported('immersive-vr');
    }
    
    // Initialize peer connection
    peerConnection.initialize();
    
    // Connect to opponent
    if (props.opponentPeerId) {
        peerConnection.connect(props.opponentPeerId);
    }
    
    // Initialize game controller (for preview, not VR yet)
    if (gameContainer.value) {
        gameController.value = new GameController(gameContainer.value);
        
        // Setup game state update callback
        gameController.value.onGameStateUpdate = (state) => {
            peerConnection.sendGameState(state);
        };
        
        gameController.value.onShoot = (shot) => {
            peerConnection.sendShot(shot);
        };
        
        // Start render loop (non-VR preview)
        gameController.value.renderer.setAnimationLoop(
            gameController.value.gameLoop.bind(gameController.value)
        );
    }
});

onUnmounted(() => {
    if (gameController.value) {
        gameController.value.dispose();
    }
    peerConnection.disconnect();
});

const enterVR = async () => {
    if (!gameController.value) {
        errorMessage.value = 'Game not initialized';
        return;
    }
    
    try {
        await gameController.value.startVRSession();
        status.value = 'vr';
    } catch (error) {
        console.error('Failed to start VR session:', error);
        errorMessage.value = 'Failed to start VR session';
    }
};

const exitGame = () => {
    window.location.href = '/lobby';
};
</script>

<template>
    <Head title="VR Arena" />

    <div class="relative w-full h-screen bg-black">
        <!-- Game Canvas Container -->
        <div ref="gameContainer" class="w-full h-full" />

        <!-- Status Overlay -->
        <div
            v-if="status !== 'vr'"
            class="absolute inset-0 flex items-center justify-center pointer-events-none"
        >
            <Card class="pointer-events-auto max-w-md w-full mx-4">
                <CardHeader>
                    <CardTitle>VR Sniper Arena</CardTitle>
                    <CardDescription>
                        {{ status === 'connecting' ? 'Connecting to opponent...' : '' }}
                        {{ status === 'connected' ? 'Ready to enter VR' : '' }}
                        {{ status === 'ended' ? 'Game Over' : '' }}
                        {{ status === 'disconnected' ? 'Opponent Disconnected' : '' }}
                    </CardDescription>
                </CardHeader>
                <CardContent class="space-y-4">
                    <!-- Connection Status -->
                    <div v-if="status === 'connecting'" class="text-center">
                        <div class="animate-pulse text-muted-foreground">
                            Establishing peer connection...
                        </div>
                        <div class="mt-2 text-xs text-muted-foreground">
                            Latency: {{ peerConnection.latency.value }}ms
                        </div>
                    </div>

                    <!-- Ready State -->
                    <div v-else-if="status === 'connected'" class="space-y-4">
                        <div class="text-center text-green-600 dark:text-green-400 font-medium">
                            Connected to opponent!
                        </div>
                        
                        <div v-if="!vrSupported" class="p-3 bg-destructive/10 border border-destructive rounded-md">
                            <p class="text-sm text-destructive">
                                WebXR VR not supported on this device
                            </p>
                        </div>
                        
                        <div class="space-y-2">
                            <Button
                                v-if="vrSupported"
                                @click="enterVR"
                                class="w-full"
                                size="lg"
                            >
                                Enter VR Mode
                            </Button>
                            <Button
                                @click="exitGame"
                                variant="outline"
                                class="w-full"
                            >
                                Exit to Lobby
                            </Button>
                        </div>
                        
                        <div class="text-xs text-muted-foreground text-center">
                            Latency: {{ peerConnection.latency.value }}ms
                        </div>
                    </div>

                    <!-- Game Ended -->
                    <div v-else-if="status === 'ended'" class="space-y-4">
                        <div class="text-center text-lg font-medium">
                            {{ endMessage }}
                        </div>
                        <Button
                            @click="exitGame"
                            class="w-full"
                            size="lg"
                        >
                            Return to Lobby
                        </Button>
                    </div>

                    <!-- Disconnected -->
                    <div v-else-if="status === 'disconnected'" class="space-y-4">
                        <div class="text-center text-destructive">
                            Connection lost
                        </div>
                        <Button
                            @click="exitGame"
                            class="w-full"
                            size="lg"
                        >
                            Return to Lobby
                        </Button>
                    </div>

                    <!-- Error Message -->
                    <div
                        v-if="errorMessage"
                        class="p-3 bg-destructive/10 border border-destructive rounded-md"
                    >
                        <p class="text-sm text-destructive">{{ errorMessage }}</p>
                    </div>
                </CardContent>
            </Card>
        </div>

        <!-- In-VR HUD (minimal, shown during VR session) -->
        <div
            v-if="status === 'vr'"
            class="absolute top-4 left-4 text-white text-sm space-y-1"
        >
            <div>Health: {{ gameController?.localPlayer.health || 0 }}</div>
            <div>Latency: {{ peerConnection.latency.value }}ms</div>
        </div>
    </div>
</template>
