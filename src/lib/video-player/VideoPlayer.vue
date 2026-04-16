<template>
    <div class="amc-video-shell" :style="shellStyle">
        <video
            ref="videoRef"
            :poster="poster"
            :autoplay="autoplay"
            :muted="muted"
            :controls="controls"
            :preload="preload"
            tabindex="0"
            :aria-label="ariaLabel || 'Procedure video player'"
            class="amc-video"
        >
            <track
                v-for="track in tracks"
                :key="`${track.src}-${track.srclang}`"
                :src="track.src"
                :kind="track.kind"
                :srclang="track.srclang"
                :label="track.label"
                :default="track.default"
            />
        </video>
    </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { createVueVideoPlayer } from './vue';
import type { VideoSource, VideoTrack } from './types';

const props = defineProps<{
    sources: VideoSource[];
    tracks?: VideoTrack[];
    poster?: string;
    autoplay?: boolean;
    muted?: boolean;
    controls?: boolean;
    playbackRate?: number;
    preload?: 'none' | 'metadata' | 'auto';
    ariaLabel?: string;
}>();

const emit = defineEmits<{
    play: [];
    pause: [];
    ended: [];
    error: [unknown];
}>();

const videoRef = ref<HTMLVideoElement | null>(null);

const adapter = createVueVideoPlayer({
    sources: props.sources,
    tracks: props.tracks,
    poster: props.poster,
    autoplay: props.autoplay,
    muted: props.muted,
    controls: props.controls,
    playbackRate: props.playbackRate,
    preload: props.preload,
    onPlay: () => emit('play'),
    onPause: () => emit('pause'),
    onEnded: () => emit('ended'),
    onError: (error) => emit('error', error),
});

onMounted(() => {
    const handle = adapter.mount(videoRef.value);
    if (props.playbackRate && handle?.getElement()) {
        handle.getElement()!.playbackRate = props.playbackRate;
    }
});

const shellStyle = computed(() => ({
    aspectRatio: '16/9',
    borderRadius: '1rem',
    border: '1px solid var(--amc-video-border, #DDE2E8)',
    background: 'var(--amc-video-bg, #0F172A)',
    overflow: 'hidden',
}));
</script>

<style scoped>
.amc-video {
    display: block;
    width: 100%;
    height: 100%;
    outline-color: var(--amc-video-focus, #1d5394);
}
</style>
