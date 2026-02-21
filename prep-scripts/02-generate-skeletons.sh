#!/bin/bash
# =============================================================================
# Next.js Migration Prep — Generate App Router Skeleton Directories
# Run: bash prep-scripts/02-generate-skeletons.sh
# This creates EMPTY skeleton files mirroring the Next.js App Router structure.
# =============================================================================

set -e

BASE="next-skeletons/src/app"

echo "Creating Next.js App Router skeleton structure..."

# Root layout and pages
mkdir -p "$BASE"

# Locale-based public pages
LOCALES=("pl" "en" "de")
PAGES=("nasze-centrum" "zespol" "zabiegi" "dla-pacjentow" "cennik" "aktualnosci" "galeria" "kontakt" "rezerwacja" "konsultacja")

for locale in "${LOCALES[@]}"; do
  mkdir -p "$BASE/[locale]"
  for page in "${PAGES[@]}"; do
    mkdir -p "$BASE/[locale]/$page"
  done
done

# Dynamic procedure detail page
mkdir -p "$BASE/[locale]/zabiegi/[slug]"

# Admin pages
ADMIN_PAGES=("login" "staff" "news" "procedures" "bookings" "gallery" "patients" "chatbot" "settings" "services" "testimonials" "pricing" "fonts" "images" "section-backgrounds" "procedure-editor")
for page in "${ADMIN_PAGES[@]}"; do
  mkdir -p "$BASE/admin/$page"
done

# API routes
API_ROUTES=("auth/login" "auth/register" "auth/me" "staff" "staff/[id]" "news" "news/[slug]" "procedures" "procedures/[id]" "services" "services/[id]" "bookings" "bookings/available-slots" "payments" "payments/webhook" "contact" "chatbot" "chatbot/config" "chatbot/conversations" "gallery-sections" "gallery-sections/[sectionKey]/photos" "section-backgrounds/[pageKey]" "images/upload" "settings" "settings/theme-presets" "settings/theme-presets/active" "specialties" "translations" "ai/fill-form" "profiles-media/[entityType]/[entityId]/upload" "testimonials" "testimonials/[id]" "procedure-categories" "patients" "patients/[id]" "dashboard" "data/export" "data/import" "staff-certifications/[staffId]" "audit-logs" "consent" "data-erasure" "security-check")

for route in "${API_ROUTES[@]}"; do
  mkdir -p "$BASE/api/$route"
done

# Lib directory
mkdir -p "next-skeletons/src/lib"
mkdir -p "next-skeletons/src/components"
mkdir -p "next-skeletons/src/middleware"
mkdir -p "next-skeletons/prisma"
mkdir -p "next-skeletons/messages"
mkdir -p "next-skeletons/public"

echo ""
echo "Skeleton structure created at next-skeletons/"
echo ""
find next-skeletons -type d | head -80
echo "..."
echo ""
echo "Total directories: $(find next-skeletons -type d | wc -l)"
