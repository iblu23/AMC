export function createBlurDataURL(seed: string): string {
    const normalizedSeed = encodeURIComponent(seed.slice(0, 64));

    return `data:image/svg+xml;charset=utf-8,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 16'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0%25' stop-color='%23775262' stop-opacity='0.24'/%3E%3Cstop offset='52%25' stop-color='%23fcf8f2' stop-opacity='0.34'/%3E%3Cstop offset='100%25' stop-color='%23cea378' stop-opacity='0.24'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='24' height='16' fill='url(%23g)'/%3E%3Ctext x='1' y='15' font-size='2' fill='rgba(46,25,43,0.08)'%3E${normalizedSeed}%3C/text%3E%3C/svg%3E`;
}

export function getBlurDataURL(sourceKey: string, seed?: string): string {
    return createBlurDataURL(seed ?? sourceKey);
}
