# Procedure Media + Reusable Video Player

## Overview

This implementation adds:

- Procedure media asset management (images + videos)
- Resumable/chunked uploads for large files
- Admin-configurable media quotas and storage policies
- Audit logging for media lifecycle events
- A reusable framework-agnostic video player core with React and Vue adapters

## Code Structure

- Backend schema: `src/db/schema.ts`
    - `procedure_media_assets`
    - `procedure_media_upload_sessions`
    - `media_quota_policies`
- Backend repository: `src/server/repositories/procedureMedia.repository.ts`
- Backend service: `src/server/services/procedureMediaService.ts`
- Backend controller: `src/server/controllers/procedureMedia.ts`
- API routes:
    - `src/app/api/procedures/[slugOrId]/media/route.ts`
    - `src/app/api/procedures/[slugOrId]/media/[mediaId]/route.ts`
    - `src/app/api/procedures/[slugOrId]/media/uploads/initiate/route.ts`
    - `src/app/api/procedures/[slugOrId]/media/uploads/[uploadId]/chunk/[chunkIndex]/route.ts`
    - `src/app/api/procedures/[slugOrId]/media/uploads/[uploadId]/complete/route.ts`
    - `src/app/api/procedures/[slugOrId]/media/uploads/[uploadId]/abort/route.ts`
    - `src/app/api/admin/media/quotas/route.ts`
- Admin UI:
    - `src/components/admin/ProcedureMediaManager.tsx`
    - Integrated into `src/components/admin/ProceduresManager.tsx`
- Video player:
    - `src/lib/video-player/core.ts`
    - `src/lib/video-player/react.tsx`
    - `src/lib/video-player/vue.ts`
    - `src/lib/video-player/VideoPlayer.vue`
    - `src/lib/video-player/types.ts`

## API Contracts

### List media

- `GET /api/procedures/:slugOrId/media?type=image|video&status=active&search=...`
- Response: `{ success: true, data: ProcedureMediaAsset[] }`

### Direct upload (multi-file)

- `POST /api/procedures/:slugOrId/media`
- Multipart:
    - `files` (multiple)
- Response: `{ success: true, data: ProcedureMediaAsset[] }`

### Replace media

- `PUT /api/procedures/:slugOrId/media/:mediaId`
- Multipart:
    - `file`
- Response: `{ success: true, data: ProcedureMediaAsset }`

### Delete media

- `DELETE /api/procedures/:slugOrId/media/:mediaId`
- Response: `{ success: true, data: ProcedureMediaAsset }`

### Resumable upload

1. Initiate:

- `POST /api/procedures/:slugOrId/media/uploads/initiate`
- Body: `{ mimeType, originalName, totalBytes, totalChunks, chunkSizeBytes }`
- Response: `{ success: true, data: { uploadId, chunkSizeBytes, expiresAt } }`

2. Upload chunk:

- `PUT /api/procedures/:slugOrId/media/uploads/:uploadId/chunk/:chunkIndex`
- Multipart:
    - `chunk`
- Response: progress payload with `uploadedChunkCount`, `totalChunks`, `complete`

3. Complete:

- `POST /api/procedures/:slugOrId/media/uploads/:uploadId/complete`
- Response: `{ success: true, data: ProcedureMediaAsset }`

4. Abort:

- `POST /api/procedures/:slugOrId/media/uploads/:uploadId/abort`

### Quota controls

- `GET /api/admin/media/quotas?scope_type=organization&scope_id=default`
- `PUT /api/admin/media/quotas`
- Body:
    - `scopeType`: `global | organization | user`
    - `scopeId`: string
    - `maxAssets`: number|null
    - `maxBytes`: number|null
    - `maxFileSizeBytes`: number|null
    - `allowedMimeTypes`: string[]
    - `uploadsPerMinute`: number

## Security and Abuse Protection

- MIME allowlist enforcement per policy
- Optional max file size per policy
- Per-scope quotas: total files and total bytes
- Per-scope rate limiting (`uploadsPerMinute`)
- Audit logging in `admin_audit_log` for:
    - upload initiated/completed/aborted
    - quota exhausted
    - asset created/replaced/deleted
    - quota updated
- Request IDs (`x-request-id`) flow through logs

## Reusable Video Player API

### Props

- `sources: { src, type?, label?, default? }[]`
- `tracks?: { src, kind, srclang, label, default? }[]`
- `poster?: string`
- `autoplay?: boolean`
- `muted?: boolean`
- `controls?: boolean`
- `playbackRate?: number`
- `preload?: none | metadata | auto`

### Events

- `onPlay`
- `onPause`
- `onEnded`
- `onError`

### Methods

- `play()`
- `pause()`
- `seek(seconds)`

## React Example

```tsx
import { useRef } from 'react';
import { ReactVideoPlayer, type VideoPlayerHandle } from '@/lib/video-player';

const ref = useRef<VideoPlayerHandle>(null);

<ReactVideoPlayer
    ref={ref}
    sources={[
        { src: '/videos/procedure.m3u8', type: 'application/vnd.apple.mpegurl' },
        { src: '/videos/procedure.mp4', type: 'video/mp4' },
    ]}
    tracks={[
        {
            src: '/captions/pl.vtt',
            kind: 'captions',
            srclang: 'pl',
            label: 'Polski',
            default: true,
        },
    ]}
    poster="/images/poster.jpg"
    controls
    preload="metadata"
/>;
```

## Vue Example

```vue
<VideoPlayer
    :sources="[{ src: '/videos/procedure.mp4', type: 'video/mp4' }]"
    :tracks="[{ src: '/captions/en.vtt', kind: 'subtitles', srclang: 'en', label: 'English' }]"
    poster="/images/poster.jpg"
    :controls="true"
    preload="metadata"
    @play="onPlay"
    @pause="onPause"
/>
```

## Performance Targets

- Upload chunk size default: 5MB
- UI progress updates every chunk
- Video default `preload=metadata`
- Responsive rendering with fixed ratio containers
- Keep LCP-impacting media below-the-fold unless explicitly prioritized

## CSP and Validation Notes

- Ensure CSP `media-src` includes your CDN/R2 host
- Reject unsupported MIME types server-side regardless of client checks
- Sanitize all metadata written to audit logs

## Migration Path

1. Run Drizzle migration for newly added schema tables.
2. Deploy backend routes and service/repository changes.
3. Enable admin quotas by setting organization/global defaults.
4. Roll out Procedures Manager media modal.
5. Replace raw `<video>` usage with `ReactVideoPlayer` gradually.

## Deployment Notes

- Requires R2 environment variables already used by image uploads:
    - `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`, `R2_PUBLIC_URL`
- Requires writable temp dir at runtime for chunk staging (`.tmp/procedure-media`).
- For serverless environments, prefer direct-to-storage signed uploads in a follow-up iteration.
