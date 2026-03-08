type WorkerRequest = {
    images: PhotoGridImage[];
    width: number;
    height: number;
};

type PhotoGridImage = {
    src: string;
    width?: number;
    height?: number;
};

type RowConfig = {
    rowIndex: number;
    images: PhotoGridImage[];
    speed: number;
    direction: 'left' | 'right';
    entryDelay: number;
};

function seededRandom(seed: number) {
    let s = seed;
    return () => {
        s = (s * 16807 + 0) % 2147483647;
        return (s - 1) / 2147483646;
    };
}

self.onmessage = (event: MessageEvent<WorkerRequest>) => {
    const { images, width, height } = event.data;

    if (!images.length) {
        self.postMessage([] satisfies RowConfig[]);
        return;
    }

    const TILE_W = 220;
    const TILE_H = 150;
    const GAP = 12;
    const MIN_SPEED = 15;
    const MAX_SPEED = 30;

    const cols = Math.ceil(width / (TILE_W + GAP)) + 2;
    const rowCount = Math.ceil(height / (TILE_H + GAP)) + 1;

    const builtRows: RowConfig[] = [];

    for (let rowIndex = 0; rowIndex < rowCount; rowIndex++) {
        const rng = seededRandom(rowIndex * 7919 + 1301);

        const pool = [...images];
        for (let i = pool.length - 1; i > 0; i--) {
            const j = Math.floor(rng() * (i + 1));
            [pool[i], pool[j]] = [pool[j], pool[i]];
        }

        const rowImages: PhotoGridImage[] = [];
        for (let i = 0; i < cols; i++) {
            rowImages.push(pool[i % pool.length]);
        }

        builtRows.push({
            rowIndex,
            images: rowImages,
            speed: MIN_SPEED + rng() * (MAX_SPEED - MIN_SPEED),
            direction: rowIndex % 2 === 0 ? 'left' : 'right',
            entryDelay: rowIndex * 150,
        });
    }

    self.postMessage(builtRows);
};
