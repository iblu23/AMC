export interface NavigationLocationLike {
    origin: string;
    pathname: string;
    search: string;
    hash: string;
}

export interface NavigationAnchorLike {
    href: string;
    target?: string | null;
    download?: string | null;
    hasDownloadAttribute?: boolean;
}

export interface ReloadShortcutLike {
    key: string;
    ctrlKey?: boolean;
    metaKey?: boolean;
    altKey?: boolean;
    shiftKey?: boolean;
}

const JAVASCRIPT_PROTOCOL = ['java', 'script:'].join('');
const NON_DOCUMENT_PROTOCOLS = new Set([
    'mailto:',
    'tel:',
    'sms:',
    JAVASCRIPT_PROTOCOL,
    'blob:',
    'data:',
]);

export function isReloadShortcut(event: ReloadShortcutLike): boolean {
    if (event.altKey || event.shiftKey) {
        return false;
    }

    if (event.key === 'F5') {
        return true;
    }

    return Boolean(event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'r';
}

export function shouldShowOverlayForAnchorNavigation(
    anchor: NavigationAnchorLike,
    currentLocation: NavigationLocationLike
): boolean {
    if (!anchor.href || anchor.hasDownloadAttribute || Boolean(anchor.download)) {
        return false;
    }

    const target = anchor.target?.trim().toLowerCase();
    if (target && target !== '_self') {
        return false;
    }

    const url = new URL(
        anchor.href,
        `${currentLocation.origin}${currentLocation.pathname}${currentLocation.search}${currentLocation.hash}`
    );

    if (NON_DOCUMENT_PROTOCOLS.has(url.protocol)) {
        return false;
    }

    if (url.origin !== currentLocation.origin) {
        return true;
    }

    const isSameDocument =
        url.pathname === currentLocation.pathname && url.search === currentLocation.search;

    if (isSameDocument) {
        return false;
    }

    return false;
}
