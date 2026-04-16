export type VideoSourceType =
    | 'video/mp4'
    | 'video/webm'
    | 'application/vnd.apple.mpegurl'
    | 'application/dash+xml'
    | (string & {});

export type VideoSource = {
    src: string;
    type?: VideoSourceType;
    label?: string;
    default?: boolean;
};

export type VideoTrack = {
    src: string;
    kind: 'captions' | 'subtitles';
    srclang: string;
    label: string;
    default?: boolean;
};

export type VideoPlayerTheme = {
    radius?: string;
    borderColor?: string;
    focusColor?: string;
    background?: string;
};

export type VideoPlayerEvents = {
    onPlay?: () => void;
    onPause?: () => void;
    onEnded?: () => void;
    onError?: (error: unknown) => void;
};

export type VideoPlayerConfig = VideoPlayerEvents & {
    sources: VideoSource[];
    tracks?: VideoTrack[];
    poster?: string;
    autoplay?: boolean;
    muted?: boolean;
    controls?: boolean;
    playbackRate?: number;
    preload?: 'none' | 'metadata' | 'auto';
    loop?: boolean;
};

export type VideoPlayerHandle = {
    play: () => Promise<void>;
    pause: () => void;
    seek: (seconds: number) => void;
    getElement: () => HTMLVideoElement | null;
};
