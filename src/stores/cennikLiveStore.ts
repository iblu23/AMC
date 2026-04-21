'use client';

import { create } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';

export type CennikLiveStatus = 'connecting' | 'connected' | 'disconnected';

interface CennikLiveState {
    status: CennikLiveStatus;
    lastRevision: number | null;
    liveUpdateNoticeVisible: boolean;
}

interface CennikLiveActions {
    setStatus: (status: CennikLiveStatus) => void;
    setLastRevision: (revision: number | null) => void;
    showLiveUpdateNotice: () => void;
    hideLiveUpdateNotice: () => void;
}

export type CennikLiveStore = CennikLiveState & CennikLiveActions;

export const useCennikLiveStore = create<CennikLiveStore>()(
    subscribeWithSelector((set) => ({
        status: 'disconnected',
        lastRevision: null,
        liveUpdateNoticeVisible: false,
        setStatus: (status) => set({ status }),
        setLastRevision: (revision) => set({ lastRevision: revision }),
        showLiveUpdateNotice: () => set({ liveUpdateNoticeVisible: true }),
        hideLiveUpdateNotice: () => set({ liveUpdateNoticeVisible: false }),
    }))
);

export const cennikLiveSelectors = {
    status: (state: CennikLiveStore) => state.status,
    lastRevision: (state: CennikLiveStore) => state.lastRevision,
    liveUpdateNoticeVisible: (state: CennikLiveStore) => state.liveUpdateNoticeVisible,
    setStatus: (state: CennikLiveStore) => state.setStatus,
    setLastRevision: (state: CennikLiveStore) => state.setLastRevision,
    showLiveUpdateNotice: (state: CennikLiveStore) => state.showLiveUpdateNotice,
    hideLiveUpdateNotice: (state: CennikLiveStore) => state.hideLiveUpdateNotice,
};
