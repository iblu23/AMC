# Tenant Assets

This directory contains per-tenant public asset overlays.

## Layout

```
tenant-assets/
  {tenant-slug}/
    public/        # mirrors public/; copied/merged at build time
      images/
      icons/
      fonts/
      manifests/
```

## AMC Assets

The `tenant-assets/amc/` directory contains the Art Medical Center asset overlay:

- `public/images/` — clinic photos, logos, team portraits
- `public/icons/` — favicons and app icons
- `public/fonts/` — custom brand fonts
- `public/manifests/` — PWA manifests

## Build-Time Behavior

During the build, the platform merges `public/` with `tenant-assets/{tenant-slug}/public/`. Tenant-specific assets override generic fallbacks. The tenant is selected by the build environment or by `tenant.config.json`.

## Adding a New Tenant

1. Create `tenant-assets/{tenant-slug}/public/`.
2. Place the tenant's logos, images, fonts, and manifests.
3. Reference assets via relative paths in `tenant.config.json`.
