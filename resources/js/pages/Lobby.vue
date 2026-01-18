<script setup lang="ts">
import { Head, router } from '@inertiajs/vue3';
import { ref, computed } from 'vue';

import AppLayout from '@/layouts/AppLayout.vue';
import { lobby } from '@/routes';
import { type BreadcrumbItem } from '@/types';

import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';

interface Props {
    peerId?: string;
    matchedPeerId?: string;
    isSearching?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
    peerId: undefined,
    matchedPeerId: undefined,
    isSearching: false,
});

const breadcrumbs: BreadcrumbItem[] = [
    {
        title: 'Lobby',
        href: lobby().url,
    },
];

const isMatched = computed(() => !!props.matchedPeerId);
const status = computed(() => {
    if (isMatched.value) return 'matched';
    if (props.isSearching) return 'searching';
    return 'idle';
});

const findMatch = () => {
    router.post('/lobby/search', {}, { preserveScroll: true });
};

const cancelSearch = () => {
    router.post('/lobby/cancel', {}, { preserveScroll: true });
};

const startGame = () => {
    router.visit('/game');
};
</script>

<template>
    <Head title="Lobby" />

    <AppLayout :breadcrumbs="breadcrumbs">
        <div
            class="flex h-full flex-1 items-center justify-center p-4 overflow-x-auto"
        >
            <Card class="w-full max-w-md">
                <CardHeader>
                    <CardTitle>VR Sniper Arena</CardTitle>
                    <CardDescription>
                        1v1 peer-to-peer multiplayer
                    </CardDescription>
                </CardHeader>
                <CardContent class="space-y-6">
                    <!-- Status Display -->
                    <div class="text-center space-y-2">
                        <div
                            v-if="status === 'idle'"
                            class="text-muted-foreground"
                        >
                            Ready to find an opponent
                        </div>
                        <div
                            v-else-if="status === 'searching'"
                            class="space-y-2"
                        >
                            <div class="text-lg font-medium">
                                Searching for opponent...
                            </div>
                            <div class="flex justify-center">
                                <div
                                    class="h-2 w-32 bg-muted rounded-full overflow-hidden"
                                >
                                    <div
                                        class="h-full bg-primary animate-pulse"
                                    />
                                </div>
                            </div>
                        </div>
                        <div v-else-if="status === 'matched'" class="space-y-2">
                            <div class="text-lg font-medium text-green-600 dark:text-green-400">
                                Opponent Found!
                            </div>
                            <div class="text-sm text-muted-foreground">
                                Ready to enter the arena
                            </div>
                        </div>
                    </div>

                    <!-- Peer ID Display -->
                    <div
                        v-if="peerId"
                        class="p-3 bg-muted rounded-md text-center"
                    >
                        <div class="text-xs text-muted-foreground mb-1">
                            Your Peer ID
                        </div>
                        <div class="font-mono text-sm">{{ peerId }}</div>
                    </div>

                    <!-- Action Buttons -->
                    <div class="space-y-2">
                        <Button
                            v-if="status === 'idle'"
                            @click="findMatch"
                            class="w-full"
                            size="lg"
                        >
                            Find Match
                        </Button>
                        <Button
                            v-else-if="status === 'searching'"
                            @click="cancelSearch"
                            variant="outline"
                            class="w-full"
                            size="lg"
                        >
                            Cancel Search
                        </Button>
                        <Button
                            v-else-if="status === 'matched'"
                            @click="startGame"
                            class="w-full"
                            size="lg"
                        >
                            Enter VR Arena
                        </Button>
                    </div>

                    <!-- Info Section -->
                    <div class="pt-4 border-t space-y-2">
                        <div class="text-sm text-muted-foreground">
                            <p class="font-medium mb-1">Requirements:</p>
                            <ul class="list-disc list-inside space-y-1 text-xs">
                                <li>WebXR-compatible VR headset</li>
                                <li>Stable internet connection</li>
                                <li>P2P connection enabled</li>
                            </ul>
                        </div>
                    </div>
                </CardContent>
            </Card>
        </div>
    </AppLayout>
</template>
