**Admin Dashboard — Frontend Options**

- **Purpose:** Frontend admin dashboard provides UI for managing site content and settings used by the public site. It is intended for admins with appropriate permissions and is implemented as a set of pages under `src/pages/admin`.

**Access & Authentication**:
- Login page: [src/pages/admin/AdminLogin.tsx](src/pages/admin/AdminLogin.tsx)
- Authentication is enforced by middleware components on the server and protected routes on the client; admin pages are rendered behind an admin layout.

**Primary Admin Pages (frontend)**
- **Dashboard / Overview**: [src/pages/admin/Dashboard.tsx](src/pages/admin/Dashboard.tsx)
  - Quick stats, recent activity, links to editors and managers.
- **Admin Dashboard shell**: [src/pages/admin/AdminDashboard.tsx](src/pages/admin/AdminDashboard.tsx)
- **News Manager**: [src/pages/admin/NewsManager.tsx](src/pages/admin/NewsManager.tsx)
  - Create / edit / delete articles, image upload, publish toggles, preview.
- **Gallery & Images**:
  - Image Manager: [src/pages/admin/ImageManager.tsx](src/pages/admin/ImageManager.tsx)
  - Gallery Sections Manager: [src/pages/admin/GallerySectionsManager.tsx](src/pages/admin/GallerySectionsManager.tsx)
  - Upload, crop/optimize hooks, move images to categories.
- **Services / Specialties**:
  - Service Manager: [src/pages/admin/ServiceManager.tsx](src/pages/admin/ServiceManager.tsx)
  - Price Manager: [src/pages/admin/PriceManager.tsx](src/pages/admin/PriceManager.tsx)
  - Procedure Editor & Manager: [src/pages/admin/ProcedureEditor.tsx](src/pages/admin/ProcedureEditor.tsx), [src/pages/admin/ProceduresManager.tsx](src/pages/admin/ProceduresManager.tsx)
- **Staff Management**: [src/pages/admin/StaffManager.tsx](src/pages/admin/StaffManager.tsx)
  - Add staff, assign specialties, set visibility, upload portraits.
- **Bookings / Patients**:
  - Booking Manager: [src/pages/admin/BookingManager.tsx](src/pages/admin/BookingManager.tsx)
  - Patients Manager: [src/pages/admin/PatientsManager.tsx](src/pages/admin/PatientsManager.tsx)
- **Theming & Fonts**: [src/pages/admin/FontManager.tsx](src/pages/admin/FontManager.tsx)
- **Section Backgrounds / Layout**: [src/pages/admin/SectionBackgroundsManager.tsx](src/pages/admin/SectionBackgroundsManager.tsx)

**Common UI Patterns & Features**
- List views with pagination, search and filters.
- Inline edit modals and full-page editors (rich text for news/procedures).
- Image uploads using the image middleware and client helpers.
- Publish / draft toggles and scheduling fields (published_at).
- Drag-and-drop ordering for lists where applicable (galleries, procedures).
- Bulk actions (delete, publish) and confirm dialogs.
- Client-side validation and server error feedback.

**Frontend ↔ API mapping (server routes)**
- News: `GET /api/news`, `POST /api/news`, `PUT /api/news/:id`, `DELETE /api/news/:id` — see [server/routes/news.js](server/routes/news.js)
- Services: `GET /api/services`, `POST /api/services` — [server/routes/services.js](server/routes/services.js)
- Procedures: [server/routes/procedures.js](server/routes/procedures.js)
- Staff: [server/routes/staff.js](server/routes/staff.js)
- Images: `POST /api/images` and helpers — [server/routes/images.js](server/routes/images.js)
- Bookings & Patients: [server/routes/bookings.js](server/routes/bookings.js), [server/routes/patients.js](server/routes/patients.js)
- Settings & Section backgrounds: [server/routes/settings.js](server/routes/settings.js), [server/routes/sectionBackgrounds.js](server/routes/sectionBackgrounds.js)

**Key Frontend Files / Components to Review**
- Admin layout, guards: `src/components/AdminLayout.tsx` (if present) or layout used by admin pages.
- Admin page implementations: files under `src/pages/admin/*` (listed above).
- Shared admin UI components may live in `src/components/admin` or `src/components/*`.

**Permissions & Roles**
- Admin actions require authenticated admin users; the backend enforces permission checks (e.g., `PERMISSIONS.NEWS_MANAGE`, `PERMISSIONS.SERVICES_MANAGE`). Frontend shows/hides UI based on auth state.

**Notes & Recommendations**
- Keep editors lightweight by reusing form components and `useApi` hooks located in `src/hooks/services`.
- Ensure image uploads use the same optimization pipeline as public uploads (server `upload` middleware).
- Add audit logs or a changelog view for critical actions (delete, publish) if not already present.
- Add role-based UI controls if multiple admin roles are required.

**Where to start**
- Review the main admin pages: [src/pages/admin/AdminDashboard.tsx](src/pages/admin/AdminDashboard.tsx) and [src/pages/admin/Dashboard.tsx](src/pages/admin/Dashboard.tsx).
- Then open each manager page under `src/pages/admin` to document specific fields and actions if deeper per-page documentation is required.

---

_Last updated: automated summary generated on project state._
