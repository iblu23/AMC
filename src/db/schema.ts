import {
    pgTable,
    serial,
    text,
    integer,
    timestamp,
    decimal,
    json,
    boolean,
    index,
    uniqueIndex,
    varchar,
    pgEnum,
    type AnyPgColumn,
} from 'drizzle-orm/pg-core';
import { relations, sql } from 'drizzle-orm';
import type { ManagedTaxonomyLocaleLabels } from '@/lib/pricing/taxonomyTranslation';

// Enums
export const bookingStatusEnum = pgEnum('booking_status', [
    'pending',
    'confirmed',
    'completed',
    'cancelled',
    'no-show',
]);

/** RBAC role hierarchy: superadmin > admin > user (deny-by-default). */
export const adminUserRoleEnum = pgEnum('admin_user_role', ['superadmin', 'admin', 'user']);
export const paymentStatusEnum = pgEnum('payment_status', ['unpaid', 'paid', 'refunded', 'failed']);
export const consultationStatusEnum = pgEnum('consultation_status', [
    'available',
    'unavailable',
    'by_appointment',
]);
export const locationTypeEnum = pgEnum('location_type', [
    'city',
    'region',
    'country',
    'metro_area',
    'district',
]);
export const contentTypeEnum = pgEnum('content_entity_type', [
    'procedure',
    'staff',
    'news',
    'patient_content',
    'service',
]);
export const aiContentStatusEnum = pgEnum('ai_content_status', [
    'pending',
    'generating',
    'review_required',
    'approved',
    'published',
    'rejected',
]);
export const medicalEntityTypeEnum = pgEnum('medical_entity_type', [
    'patient_profiles',
    'clinic_directories',
    'travel_itineraries',
    'recovery_plans',
    'insurance_details',
    'mobility_mappings',
]);
export const auditOperationEnum = pgEnum('audit_operation', ['create', 'read', 'update', 'delete']);
export const superadminAuditStatusEnum = pgEnum('superadmin_audit_status', [
    'success',
    'failure',
    'warning',
]);
export const gdprLawfulBasisEnum = pgEnum('gdpr_lawful_basis', [
    'consent',
    'contract',
    'legal_obligation',
    'vital_interests',
    'public_task',
    'legitimate_interests',
]);
export const gdprSpecialCategoryBasisEnum = pgEnum('gdpr_special_category_basis', [
    'explicit_consent',
    'healthcare_treatment',
    'public_health',
    'legal_claims',
    'not_applicable',
]);
export const gdprDataRequestTypeEnum = pgEnum('gdpr_data_request_type', [
    'access',
    'rectification',
    'erasure',
    'restriction',
    'portability',
    'objection',
    'withdraw_consent',
]);
export const gdprDataRequestStatusEnum = pgEnum('gdpr_data_request_status', [
    'received',
    'in_review',
    'identity_verification_required',
    'in_progress',
    'completed',
    'rejected',
]);
export const contactMessageStatusEnum = pgEnum('contact_message_status', [
    'new',
    'read',
    'archived',
]);
export const priceChangeTypeEnum = pgEnum('price_change_type', [
    'create',
    'update',
    'bulk_update',
    'archive',
    'restore',
    'delete',
    'duplicate',
    'doctor_override_create',
    'doctor_override_update',
    'doctor_override_delete',
]);
export const procedureTreatmentStatusEnum = pgEnum('procedure_treatment_status', [
    'draft',
    'in_review',
    'approved',
    'scheduled',
    'published',
    'archived',
]);
export const procedureTreatmentBlockTypeEnum = pgEnum('procedure_treatment_block_type', [
    'rich_text',
    'image',
    'diagram',
    'link',
    'document',
    'embed',
    'faq',
]);

// Staff Table
export const staff = pgTable(
    'staff',
    {
        id: serial('id').primaryKey(),
        name: text('name').notNull(),
        title: text('title').notNull(),
        specialization: text('specialization'),
        specialties: text('specialties'),
        topSkills: text('top_skills'),
        achievements: text('achievements'),
        patientStyle: text('patient_style'),
        groupsClubs: text('groups_clubs'),
        bestProcedures: text('best_procedures'),
        totalSurgeries: integer('total_surgeries'),
        happyPatientsPercent: integer('happy_patients_percent'),
        bio: text('bio'),
        imageUrl: text('image_url'),
        email: text('email'),
        phone: text('phone'),
        isActive: integer('is_active').default(1).notNull(),
        isDoctor: integer('is_doctor').default(0).notNull(),
        consultationStatus: text('consultation_status').default('available'),
        consultationDurationMinutes: integer('consultation_duration_minutes').default(30),
        orderIndex: integer('order_index').default(0).notNull(),
        slug: text('slug'),
        seoTitle: text('seo_title'),
        seoDescription: text('seo_description'),
        seoKeywords: text('seo_keywords'),
        canonicalUrl: text('canonical_url'),
        ogTitle: text('og_title'),
        ogDescription: text('og_description'),
        ogImageUrl: text('og_image_url'),
        ogImageAlt: text('og_image_alt'),
        imageAlt: text('image_alt'),
        seoScore: integer('seo_score').default(0),
        seoData: json('seo_data'),
        createdAt: timestamp('created_at').defaultNow().notNull(),
        updatedAt: timestamp('updated_at').defaultNow().notNull(),
    },
    (table) => ({
        orderIdx: index('staff_order_idx').on(table.orderIndex),
        activeIdx: index('staff_active_idx').on(table.isActive),
        isDoctorIdx: index('staff_is_doctor_idx').on(table.isDoctor),
        slugIdx: uniqueIndex('staff_slug_idx').on(table.slug),
    })
);

// News Table
export const news = pgTable(
    'news',
    {
        id: serial('id').primaryKey(),
        title: text('title').notNull(),
        slug: text('slug').notNull(),
        excerpt: text('excerpt'),
        content: text('content').notNull(),
        imageUrl: text('image_url'),
        imageAlt: text('image_alt'),
        authorId: integer('author_id').references(() => staff.id, { onDelete: 'set null' }),
        isPublished: integer('is_published').default(0).notNull(),
        isFeatured: integer('is_featured').default(0).notNull(),
        publishedAt: timestamp('published_at'),
        displayPublishedAt: timestamp('display_published_at'),
        seoMetadata: json('seo_metadata'),
        headings: json('headings'),
        createdAt: timestamp('created_at').defaultNow().notNull(),
        updatedAt: timestamp('updated_at').defaultNow().notNull(),
    },
    (table) => ({
        slugIdx: uniqueIndex('news_slug_idx').on(table.slug),
        publishedIdx: index('news_published_idx').on(table.isPublished),
        featuredIdx: index('news_featured_idx').on(
            table.isFeatured,
            table.isPublished,
            table.publishedAt
        ),
    })
);

// Services Table
export const services = pgTable(
    'services',
    {
        id: serial('id').primaryKey(),
        name: text('name').notNull(),
        slug: text('slug').notNull(),
        description: text('description'),
        durationMinutes: integer('duration_minutes').notNull(),
        price: decimal('price', { precision: 10, scale: 2 }).notNull(),
        category: text('category'),
        imageUrl: text('image_url'),
        isActive: integer('is_active').default(1).notNull(),
        requiresConsultation: integer('requires_consultation').default(0).notNull(),
        createdAt: timestamp('created_at').defaultNow().notNull(),
        updatedAt: timestamp('updated_at').defaultNow().notNull(),
    },
    (table) => ({
        slugIdx: uniqueIndex('services_slug_idx').on(table.slug),
        categoryIdx: index('services_category_idx').on(table.category),
        activeIdx: index('services_active_idx').on(table.isActive),
    })
);

// Procedures Table
export const procedures = pgTable(
    'procedures',
    {
        id: serial('id').primaryKey(),
        name: text('name').notNull(),
        slug: text('slug').notNull(),
        description: text('description'),
        detailedDescription: text('detailed_description'),
        category: text('category'),
        subcategory: text('subcategory'),
        categoryId: integer('category_id').references(() => procedureCategories.id, {
            onDelete: 'set null',
        }),
        requirements: text('requirements'),
        preparations: text('preparations'),
        contraindications: text('contraindications'),
        adverseEvents: text('adverse_events'),
        serviceId: integer('service_id').references(() => services.id, { onDelete: 'set null' }),
        duration: text('duration'),
        durationMinutes: integer('duration_minutes'),
        recoveryTime: text('recovery_time'),
        results: text('results'),
        price: decimal('price', { precision: 10, scale: 2 }),
        priceRange: text('price_range'),
        priceText: text('price_text'),
        pricingConfig: json('pricing_config'),
        imageUrl: text('image_url'),
        beforeAfterImages: json('before_after_images'),
        isActive: integer('is_active').default(1).notNull(),
        isFeatured: integer('is_featured').default(0).notNull(),
        orderIndex: integer('order_index').default(0).notNull(),
        staffIds: json('staff_ids'),
        seoTitle: text('seo_title'),
        seoDescription: text('seo_description'),
        seoKeywords: text('seo_keywords'),
        canonicalUrl: text('canonical_url'),
        ogTitle: text('og_title'),
        ogDescription: text('og_description'),
        ogImageUrl: text('og_image_url'),
        ogImageAlt: text('og_image_alt'),
        imageAlt: text('image_alt'),
        seoScore: integer('seo_score').default(0),
        seoData: json('seo_data'),
        schemaMarkup: json('schema_markup'),
        isArchived: integer('is_archived').default(0).notNull(),
        medicallyReviewedBy: integer('medically_reviewed_by').references(() => staff.id, {
            onDelete: 'set null',
        }),
        medicallyReviewedAt: timestamp('medically_reviewed_at'),
        lastUpdatedAt: timestamp('last_updated_at'),
        citations: json('citations'),
        createdAt: timestamp('created_at').defaultNow().notNull(),
        updatedAt: timestamp('updated_at').defaultNow().notNull(),
    },
    (table) => ({
        slugIdx: uniqueIndex('procedures_slug_idx').on(table.slug),
        medicallyReviewedByIdx: index('procedures_medically_reviewed_by_idx').on(
            table.medicallyReviewedBy
        ),
        categoryIdx: index('procedures_category_idx').on(table.category),
        categoryIdIdx: index('procedures_category_id_idx').on(table.categoryId),
        featuredIdx: index('procedures_featured_idx').on(table.isFeatured),
        activeIdx: index('procedures_active_idx').on(table.isActive),
        archivedIdx: index('procedures_archived_idx').on(table.isArchived),
    })
);

// Procedure SEO Metadata Table
export const procedureSeoMetadata = pgTable(
    'procedure_seo_metadata',
    {
        id: serial('id').primaryKey(),
        procedureId: integer('procedure_id')
            .references(() => procedures.id, { onDelete: 'cascade' })
            .notNull(),
        metaTitle: text('meta_title'),
        metaDescription: text('meta_description'),
        seoKeywords: text('seo_keywords'),
        canonicalUrl: text('canonical_url'),
        ogTitle: text('og_title'),
        ogDescription: text('og_description'),
        ogImageUrl: text('og_image_url'),
        ogImageAlt: text('og_image_alt'),
        imageAlt: text('image_alt'),
        seoScore: integer('seo_score').default(0),
        seoData: json('seo_data'),
        createdAt: timestamp('created_at').defaultNow().notNull(),
        updatedAt: timestamp('updated_at').defaultNow().notNull(),
    },
    (table) => ({
        uniqueProcedureIdx: uniqueIndex('procedure_seo_metadata_procedure_unique_idx').on(
            table.procedureId
        ),
        canonicalIdx: index('procedure_seo_metadata_canonical_idx').on(table.canonicalUrl),
    })
);

// Procedure Slug Redirects Table
export const procedureSlugRedirects = pgTable(
    'procedure_slug_redirects',
    {
        id: serial('id').primaryKey(),
        procedureId: integer('procedure_id')
            .references(() => procedures.id, { onDelete: 'cascade' })
            .notNull(),
        oldSlug: text('old_slug').notNull(),
        newSlug: text('new_slug').notNull(),
        createdAt: timestamp('created_at').defaultNow().notNull(),
        updatedAt: timestamp('updated_at').defaultNow().notNull(),
    },
    (table) => ({
        oldSlugUniqueIdx: uniqueIndex('procedure_slug_redirects_old_slug_unique_idx').on(
            table.oldSlug
        ),
        procedureIdx: index('procedure_slug_redirects_procedure_idx').on(table.procedureId),
        newSlugIdx: index('procedure_slug_redirects_new_slug_idx').on(table.newSlug),
    })
);

// General Redirects Table (comprehensive URL redirect management)
export const redirectTypeEnum = pgEnum('redirect_type', [
    'permanent',
    'temporary',
    'permanent_repost',
]);

export const redirects = pgTable(
    'redirects',
    {
        id: serial('id').primaryKey(),
        sourcePath: text('source_path').notNull(), // e.g., "/old-procedure-name"
        destinationPath: text('destination_path').notNull(), // e.g., "/zabiegi/new-procedure-name"
        type: redirectTypeEnum('type').default('permanent').notNull(), // 301=permanent, 302=temporary, 308=permanent_repost
        isActive: integer('is_active').default(1).notNull(),
        hitCount: integer('hit_count').default(0).notNull(), // Track usage
        lastHitAt: timestamp('last_hit_at'), // When last accessed
        notes: text('notes'), // Admin notes about why redirect exists
        createdAt: timestamp('created_at').defaultNow().notNull(),
        updatedAt: timestamp('updated_at').defaultNow().notNull(),
    },
    (table) => ({
        sourcePathUniqueIdx: uniqueIndex('redirects_source_path_unique_idx').on(table.sourcePath),
        sourcePathIdx: index('redirects_source_path_idx').on(table.sourcePath),
        destinationIdx: index('redirects_destination_idx').on(table.destinationPath),
        activeIdx: index('redirects_active_idx').on(table.isActive),
        lastHitIdx: index('redirects_last_hit_idx').on(table.lastHitAt),
    })
);

// Procedure Categories Table
export const procedureCategories = pgTable(
    'procedure_categories',
    {
        id: serial('id').primaryKey(),
        name: text('name').notNull(),
        slug: text('slug').notNull(),
        description: text('description'),
        backgroundImageUrl: text('background_image_url'),
        iconUrl: text('icon_url'),
        orderIndex: integer('order_index').default(0).notNull(),
        isActive: integer('is_active').default(1).notNull(),
        createdAt: timestamp('created_at').defaultNow().notNull(),
        updatedAt: timestamp('updated_at').defaultNow().notNull(),
    },
    (table) => ({
        slugIdx: uniqueIndex('procedure_categories_slug_idx').on(table.slug),
    })
);

// Procedure Steps Table
export const procedureSteps = pgTable(
    'procedure_steps',
    {
        id: serial('id').primaryKey(),
        procedureId: integer('procedure_id')
            .references(() => procedures.id, { onDelete: 'cascade' })
            .notNull(),
        title: text('title'),
        instructions: text('instructions'),
        imageId: integer('image_id').references(() => images.id, { onDelete: 'set null' }),
        orderIndex: integer('order_index').default(0).notNull(),
        createdAt: timestamp('created_at').defaultNow().notNull(),
        updatedAt: timestamp('updated_at').defaultNow().notNull(),
    },
    (table) => ({
        procedureIdx: index('procedure_steps_procedure_idx').on(table.procedureId),
        orderIdx: index('procedure_steps_order_idx').on(table.orderIndex),
    })
);

// Procedure Treatments Table (editorially rich structured content)
export const procedureTreatments = pgTable(
    'procedure_treatments',
    {
        id: serial('id').primaryKey(),
        procedureId: integer('procedure_id')
            .references(() => procedures.id, { onDelete: 'cascade' })
            .notNull(),
        locale: varchar('locale', { length: 10 }).default('pl').notNull(),
        duration: text('duration'),
        objective: text('objective'),
        scope: text('scope'),
        aboutProcedure: text('about_procedure'),
        indications: text('indications'),
        effects: text('effects'),
        procedureCourse: text('procedure_course'),
        consultationAndQualification: text('consultation_and_qualification'),
        preparationForProcedure: text('preparation_for_procedure'),
        convalescence: text('convalescence'),
        contraindications: text('contraindications'),
        possibleComplications: text('possible_complications'),
        prerequisites: json('prerequisites').$type<string[]>(),
        workflowInputs: json('workflow_inputs').$type<
            Array<{
                id: string;
                name: string;
                type: string;
                required: boolean;
                defaultValue?: string | number | boolean | null;
                description?: string;
            }>
        >(),
        workflowOutputs: json('workflow_outputs').$type<
            Array<{
                id: string;
                name: string;
                type: string;
                required?: boolean;
                description?: string;
            }>
        >(),
        workflowSteps: json('workflow_steps').$type<
            Array<{
                id: string;
                order: number;
                title: string;
                description?: string;
                details?: string;
                roleId?: string;
            }>
        >(),
        workflowRoles: json('workflow_roles').$type<
            Array<{
                id: string;
                name: string;
                responsibilities?: string[];
            }>
        >(),
        workflowResponsibilities: json('workflow_responsibilities').$type<
            Array<{
                id: string;
                roleId: string;
                summary: string;
            }>
        >(),
        workflowApprovals: json('workflow_approvals').$type<
            Array<{
                id: string;
                roleId: string;
                status: 'pending' | 'approved' | 'rejected' | 'not_required';
                note?: string;
                approvedAt?: string | null;
                approvedBy?: number | null;
            }>
        >(),
        workflowDependencies: json('workflow_dependencies').$type<
            Array<{
                id: string;
                procedureId: number;
                relation: 'blocks' | 'requires' | 'related';
                note?: string;
            }>
        >(),
        workflowAttachments: json('workflow_attachments').$type<
            Array<{
                id: string;
                name: string;
                url: string;
                mimeType?: string;
                sizeBytes?: number;
                safe: boolean;
            }>
        >(),
        customFieldDefinitions: json('custom_field_definitions').$type<
            Array<{
                id: string;
                key: string;
                label: string;
                type: string;
                section?: string;
                required?: boolean;
                condition?: Record<string, unknown> | null;
                children?: unknown[];
            }>
        >(),
        runtimeFieldSchema: json('runtime_field_schema').$type<Record<string, unknown> | null>(),
        runtimeFieldValues: json('runtime_field_values').$type<Record<string, unknown> | null>(),
        workflowVersion: integer('workflow_version').default(1).notNull(),
        richContentBlocks: json('rich_content_blocks').$type<
            Array<{
                id: string;
                type: 'rich_text' | 'image' | 'diagram' | 'link' | 'document' | 'embed' | 'faq';
                title?: string;
                content?: string;
                url?: string;
                imageId?: number;
                alt?: string;
                orderIndex?: number;
                metadata?: Record<string, unknown>;
            }>
        >(),
        editorialStatus: procedureTreatmentStatusEnum('editorial_status')
            .default('draft')
            .notNull(),
        editorialNotes: text('editorial_notes'),
        contentTags: json('content_tags').$type<string[]>(),
        contentCategories: json('content_categories').$type<string[]>(),
        relatedTreatments: json('related_treatments').$type<number[]>(),
        scheduledPublishAt: timestamp('scheduled_publish_at'),
        publishedAt: timestamp('published_at'),
        unpublishedAt: timestamp('unpublished_at'),
        approvedBy: integer('approved_by').references(() => adminUsers.id, {
            onDelete: 'set null',
        }),
        approvedAt: timestamp('approved_at'),
        createdBy: integer('created_by').references(() => adminUsers.id, {
            onDelete: 'set null',
        }),
        updatedBy: integer('updated_by').references(() => adminUsers.id, {
            onDelete: 'set null',
        }),
        createdAt: timestamp('created_at').defaultNow().notNull(),
        updatedAt: timestamp('updated_at').defaultNow().notNull(),
    },
    (table) => ({
        uniqueProcedureLocaleIdx: uniqueIndex(
            'procedure_treatments_procedure_locale_unique_idx'
        ).on(table.procedureId, table.locale),
        statusIdx: index('procedure_treatments_status_idx').on(table.editorialStatus),
        publishedAtIdx: index('procedure_treatments_published_at_idx').on(table.publishedAt),
        scheduledAtIdx: index('procedure_treatments_scheduled_at_idx').on(table.scheduledPublishAt),
    })
);

export const procedureTreatmentVersions = pgTable(
    'procedure_treatment_versions',
    {
        id: serial('id').primaryKey(),
        treatmentId: integer('treatment_id')
            .references(() => procedureTreatments.id, { onDelete: 'cascade' })
            .notNull(),
        procedureId: integer('procedure_id')
            .references(() => procedures.id, { onDelete: 'cascade' })
            .notNull(),
        locale: varchar('locale', { length: 10 }).default('pl').notNull(),
        versionNumber: integer('version_number').notNull(),
        snapshot: json('snapshot').notNull(),
        changeSummary: text('change_summary'),
        createdBy: integer('created_by').references(() => adminUsers.id, {
            onDelete: 'set null',
        }),
        createdAt: timestamp('created_at').defaultNow().notNull(),
    },
    (table) => ({
        treatmentVersionUniqueIdx: uniqueIndex('procedure_treatment_versions_unique_idx').on(
            table.treatmentId,
            table.versionNumber
        ),
        procedureVersionIdx: index('procedure_treatment_versions_procedure_idx').on(
            table.procedureId
        ),
    })
);

export const procedureTreatmentComments = pgTable(
    'procedure_treatment_comments',
    {
        id: serial('id').primaryKey(),
        treatmentId: integer('treatment_id')
            .references(() => procedureTreatments.id, { onDelete: 'cascade' })
            .notNull(),
        procedureId: integer('procedure_id')
            .references(() => procedures.id, { onDelete: 'cascade' })
            .notNull(),
        locale: varchar('locale', { length: 10 }).default('pl').notNull(),
        comment: text('comment').notNull(),
        isResolved: integer('is_resolved').default(0).notNull(),
        createdBy: integer('created_by').references(() => adminUsers.id, {
            onDelete: 'set null',
        }),
        resolvedBy: integer('resolved_by').references(() => adminUsers.id, {
            onDelete: 'set null',
        }),
        resolvedAt: timestamp('resolved_at'),
        createdAt: timestamp('created_at').defaultNow().notNull(),
        updatedAt: timestamp('updated_at').defaultNow().notNull(),
    },
    (table) => ({
        treatmentCommentIdx: index('procedure_treatment_comments_treatment_idx').on(
            table.treatmentId
        ),
        resolvedIdx: index('procedure_treatment_comments_resolved_idx').on(table.isResolved),
    })
);

export const procedureTreatmentAuditLogs = pgTable(
    'procedure_treatment_audit_logs',
    {
        id: serial('id').primaryKey(),
        treatmentId: integer('treatment_id').references(() => procedureTreatments.id, {
            onDelete: 'cascade',
        }),
        procedureId: integer('procedure_id')
            .references(() => procedures.id, { onDelete: 'cascade' })
            .notNull(),
        locale: varchar('locale', { length: 10 }).default('pl').notNull(),
        action: varchar('action', { length: 64 }).notNull(),
        actorId: integer('actor_id').references(() => adminUsers.id, {
            onDelete: 'set null',
        }),
        diff: json('diff'),
        metadata: json('metadata'),
        createdAt: timestamp('created_at').defaultNow().notNull(),
    },
    (table) => ({
        procedureAuditIdx: index('procedure_treatment_audit_logs_procedure_idx').on(
            table.procedureId
        ),
        actionIdx: index('procedure_treatment_audit_logs_action_idx').on(table.action),
        createdAtIdx: index('procedure_treatment_audit_logs_created_at_idx').on(table.createdAt),
    })
);

// Staff Procedures Junction Table
export const staffProcedures = pgTable(
    'staff_procedures',
    {
        id: serial('id').primaryKey(),
        staffId: integer('staff_id')
            .references(() => staff.id, { onDelete: 'cascade' })
            .notNull(),
        procedureId: integer('procedure_id')
            .references(() => procedures.id, { onDelete: 'cascade' })
            .notNull(),
        createdAt: timestamp('created_at').defaultNow().notNull(),
    },
    (table) => ({
        staffIdx: index('staff_procedures_staff_idx').on(table.staffId),
        procedureIdx: index('staff_procedures_procedure_idx').on(table.procedureId),
        uniqueStaffProcedure: uniqueIndex('staff_procedures_unique_idx').on(
            table.staffId,
            table.procedureId
        ),
    })
);

// Bookings Table
export const bookings = pgTable(
    'bookings',
    {
        id: serial('id').primaryKey(),
        bookingReference: text('booking_reference').notNull(),
        serviceId: integer('service_id').references(() => services.id, { onDelete: 'set null' }),
        staffId: integer('staff_id').references(() => staff.id, { onDelete: 'set null' }),
        customerName: text('customer_name').notNull(),
        customerEmail: text('customer_email').notNull(),
        customerPhone: text('customer_phone').notNull(),
        bookingDate: text('booking_date').notNull(),
        bookingTime: text('booking_time').notNull(),
        durationMinutes: integer('duration_minutes'),
        status: text('status').default('pending').notNull(),
        paymentStatus: text('payment_status').default('unpaid').notNull(),
        amount: decimal('amount', { precision: 10, scale: 2 }).default('0').notNull(),
        notes: text('notes'),
        stripePaymentIntentId: text('stripe_payment_intent_id'),
        createdAt: timestamp('created_at').defaultNow().notNull(),
        updatedAt: timestamp('updated_at').defaultNow().notNull(),
    },
    (table) => ({
        referenceIdx: uniqueIndex('bookings_reference_idx').on(table.bookingReference),
        dateIdx: index('bookings_date_idx').on(table.bookingDate),
        statusIdx: index('bookings_status_idx').on(table.status),
        paymentStatusIdx: index('bookings_payment_status_idx').on(table.paymentStatus),
        staffDateTimeIdx: index('bookings_staff_date_time_idx').on(
            table.staffId,
            table.bookingDate,
            table.bookingTime
        ),
        dateStatusIdx: index('bookings_date_status_idx').on(table.bookingDate, table.status),
    })
);

// Patients Table
export const patients = pgTable(
    'patients',
    {
        id: serial('id').primaryKey(),
        firstName: text('first_name').notNull(),
        lastName: text('last_name').notNull(),
        email: text('email'),
        phone: text('phone'),
        dateOfBirth: text('date_of_birth'),
        pesel: text('pesel'),
        address: text('address'),
        medicalHistory: text('medical_history'),
        notes: text('notes'),
        isActive: integer('is_active').default(1).notNull(),
        isDeleted: integer('is_deleted').default(0).notNull(),
        deletedAt: timestamp('deleted_at'),
        retentionUntil: timestamp('retention_until'),
        createdAt: timestamp('created_at').defaultNow().notNull(),
        updatedAt: timestamp('updated_at').defaultNow().notNull(),
    },
    (table) => ({
        emailIdx: index('patients_email_idx').on(table.email),
        peselIdx: index('patients_pesel_idx').on(table.pesel),
        deletedIdx: index('patients_is_deleted_idx').on(table.isDeleted),
        retentionUntilIdx: index('patients_retention_until_idx').on(table.retentionUntil),
    })
);

// Patient Bookings Table
export const patientBookings = pgTable(
    'patient_bookings',
    {
        id: serial('id').primaryKey(),
        patientId: integer('patient_id')
            .references(() => patients.id, { onDelete: 'cascade' })
            .notNull(),
        staffId: integer('staff_id').references(() => staff.id, { onDelete: 'set null' }),
        procedureId: integer('procedure_id').references(() => procedures.id, {
            onDelete: 'set null',
        }),
        bookingDate: text('booking_date').notNull(),
        status: text('status').default('pending').notNull(),
        notes: text('notes'),
        createdAt: timestamp('created_at').defaultNow().notNull(),
        updatedAt: timestamp('updated_at').defaultNow().notNull(),
    },
    (table) => ({
        patientIdx: index('patient_bookings_patient_idx').on(table.patientId),
        dateIdx: index('patient_bookings_date_idx').on(table.bookingDate),
        patientDateIdx: index('patient_bookings_patient_date_idx').on(
            table.patientId,
            table.bookingDate
        ),
        patientStatusIdx: index('patient_bookings_patient_status_idx').on(
            table.patientId,
            table.status
        ),
    })
);

// Patient Communications Table
export const patientCommunications = pgTable(
    'patient_communications',
    {
        id: serial('id').primaryKey(),
        patientId: integer('patient_id')
            .references(() => patients.id, { onDelete: 'cascade' })
            .notNull(),
        type: text('type').notNull(),
        subject: text('subject'),
        content: text('content').notNull(),
        sentBy: integer('sent_by').references(() => adminUsers.id, { onDelete: 'set null' }),
        sentAt: timestamp('sent_at').defaultNow().notNull(),
        createdAt: timestamp('created_at').defaultNow().notNull(),
    },
    (table) => ({
        patientIdx: index('patient_communications_patient_idx').on(table.patientId),
        typeIdx: index('patient_communications_type_idx').on(table.type),
    })
);

// Contact Messages Table
export const contactMessages = pgTable(
    'contact_messages',
    {
        id: serial('id').primaryKey(),
        name: text('name').notNull(),
        email: text('email').notNull(),
        subject: text('subject').notNull(),
        message: text('message').notNull(),
        status: contactMessageStatusEnum('status').default('new').notNull(),
        submissionHash: text('submission_hash').notNull(),
        ipAddress: text('ip_address'),
        userAgent: text('user_agent'),
        readAt: timestamp('read_at'),
        archivedAt: timestamp('archived_at'),
        createdAt: timestamp('created_at').defaultNow().notNull(),
        updatedAt: timestamp('updated_at').defaultNow().notNull(),
    },
    (table) => ({
        statusIdx: index('contact_messages_status_idx').on(table.status),
        emailIdx: index('contact_messages_email_idx').on(table.email),
        createdAtIdx: index('contact_messages_created_at_idx').on(table.createdAt),
        submissionHashIdx: index('contact_messages_submission_hash_idx').on(
            table.submissionHash,
            table.createdAt
        ),
    })
);

// Admin Users Table
export const adminUsers = pgTable(
    'admin_users',
    {
        id: serial('id').primaryKey(),
        name: text('name').notNull(),
        email: text('email').notNull(),
        passwordHash: text('password_hash').notNull(),
        role: text('role').default('admin').notNull(),
        permissions: json('permissions').$type<string[]>().default([]).notNull(),
        isActive: integer('is_active').default(1).notNull(),
        failedLoginAttempts: integer('failed_login_attempts').default(0).notNull(),
        lastFailedLoginAt: timestamp('last_failed_login_at'),
        lockedUntil: timestamp('locked_until'),
        totpEnabled: integer('totp_enabled').default(0).notNull(),
        totpSecretEncrypted: text('totp_secret_encrypted'),
        backupCodesEncrypted: text('backup_codes_encrypted'),
        isEmailVerified: integer('is_email_verified').default(0).notNull(),
        emailVerifiedAt: timestamp('email_verified_at'),
        lastLoginIp: text('last_login_ip'),
        lastLoginFingerprint: text('last_login_fingerprint'),
        lastLogin: timestamp('last_login'),
        createdAt: timestamp('created_at').defaultNow().notNull(),
        updatedAt: timestamp('updated_at').defaultNow().notNull(),
    },
    (table) => ({
        emailIdx: uniqueIndex('admin_users_email_idx').on(table.email),
        lockoutIdx: index('admin_users_lockout_idx').on(table.lockedUntil),
    })
);

export const authSessions = pgTable(
    'auth_sessions',
    {
        id: serial('id').primaryKey(),
        adminUserId: integer('admin_user_id')
            .references(() => adminUsers.id, { onDelete: 'cascade' })
            .notNull(),
        refreshTokenHash: text('refresh_token_hash').notNull(),
        ipAddress: text('ip_address'),
        userAgent: text('user_agent'),
        deviceFingerprint: text('device_fingerprint'),
        expiresAt: timestamp('expires_at').notNull(),
        revokedAt: timestamp('revoked_at'),
        lastRotatedAt: timestamp('last_rotated_at').defaultNow().notNull(),
        createdAt: timestamp('created_at').defaultNow().notNull(),
        updatedAt: timestamp('updated_at').defaultNow().notNull(),
    },
    (table) => ({
        refreshHashIdx: uniqueIndex('auth_sessions_refresh_hash_idx').on(table.refreshTokenHash),
        userSessionIdx: index('auth_sessions_user_idx').on(table.adminUserId),
        expiryIdx: index('auth_sessions_expiry_idx').on(table.expiresAt),
    })
);

export const authAuditLog = pgTable(
    'auth_audit_log',
    {
        id: serial('id').primaryKey(),
        adminUserId: integer('admin_user_id').references(() => adminUsers.id, {
            onDelete: 'set null',
        }),
        eventType: text('event_type').notNull(),
        status: text('status').notNull(),
        requestId: text('request_id'),
        ipAddress: text('ip_address'),
        userAgent: text('user_agent'),
        detailJson: json('detail_json').$type<Record<string, unknown>>().notNull().default({}),
        createdAt: timestamp('created_at').defaultNow().notNull(),
    },
    (table) => ({
        eventTypeIdx: index('auth_audit_event_type_idx').on(table.eventType),
        statusIdx: index('auth_audit_status_idx').on(table.status),
        actorIdx: index('auth_audit_actor_idx').on(table.adminUserId),
        createdIdx: index('auth_audit_created_idx').on(table.createdAt),
    })
);

// Password History Table (reuse prevention)
export const passwordHistory = pgTable(
    'password_history',
    {
        id: serial('id').primaryKey(),
        adminUserId: integer('admin_user_id')
            .references(() => adminUsers.id, { onDelete: 'cascade' })
            .notNull(),
        passwordHash: text('password_hash').notNull(),
        createdAt: timestamp('created_at').defaultNow().notNull(),
    },
    (table) => ({
        userIdx: index('password_history_user_idx').on(table.adminUserId, table.createdAt),
    })
);

export const adminEmailVerificationTokens = pgTable(
    'admin_email_verification_tokens',
    {
        id: serial('id').primaryKey(),
        adminUserId: integer('admin_user_id')
            .references(() => adminUsers.id, { onDelete: 'cascade' })
            .notNull(),
        tokenHash: text('token_hash').notNull(),
        expiresAt: timestamp('expires_at').notNull(),
        consumedAt: timestamp('consumed_at'),
        createdAt: timestamp('created_at').defaultNow().notNull(),
    },
    (table) => ({
        hashIdx: uniqueIndex('admin_email_verification_tokens_hash_idx').on(table.tokenHash),
        userIdx: index('admin_email_verification_tokens_user_idx').on(table.adminUserId),
        expiresIdx: index('admin_email_verification_tokens_expires_idx').on(table.expiresAt),
    })
);

export const adminAuditLog = pgTable(
    'admin_audit_log',
    {
        id: serial('id').primaryKey(),
        eventType: text('event_type').notNull(),
        requestId: text('request_id').notNull(),
        status: text('status').notNull(),
        createdAt: timestamp('created_at').defaultNow().notNull(),
        metadata: json('metadata'),
    },
    (table) => ({
        eventTypeIdx: index('admin_audit_log_event_type_idx').on(table.eventType),
        createdAtIdx: index('admin_audit_log_created_at_idx').on(table.createdAt),
    })
);

export const superadminActivityLog = pgTable(
    'superadmin_activity_log',
    {
        id: serial('id').primaryKey(),
        userId: integer('user_id').references(() => adminUsers.id, {
            onDelete: 'set null',
        }),
        action: text('action').notNull(),
        resourceType: text('resource_type').notNull(),
        resourceId: text('resource_id').notNull(),
        status: superadminAuditStatusEnum('status').notNull().default('success'),
        requestId: text('request_id'),
        ipAddress: text('ip_address'),
        userAgent: text('user_agent'),
        beforeState: json('before_state').$type<Record<string, unknown> | null>(),
        afterState: json('after_state').$type<Record<string, unknown> | null>(),
        metadata: json('metadata').$type<Record<string, unknown> | null>(),
        occurredAt: timestamp('occurred_at').defaultNow().notNull(),
        createdAt: timestamp('created_at').defaultNow().notNull(),
    },
    (table) => ({
        actionIdx: index('superadmin_activity_action_idx').on(table.action),
        actorIdx: index('superadmin_activity_user_idx').on(table.userId),
        resourceIdx: index('superadmin_activity_resource_idx').on(
            table.resourceType,
            table.resourceId
        ),
        statusIdx: index('superadmin_activity_status_idx').on(table.status),
        occurredAtIdx: index('superadmin_activity_occurred_idx').on(table.occurredAt),
    })
);

export const adminWebauthnCredentials = pgTable(
    'admin_webauthn_credentials',
    {
        id: serial('id').primaryKey(),
        adminUserId: integer('admin_user_id')
            .references(() => adminUsers.id, { onDelete: 'cascade' })
            .notNull(),
        credentialId: text('credential_id').notNull(),
        credentialPublicKeyEncrypted: text('credential_public_key_encrypted').notNull(),
        counter: integer('counter').default(0).notNull(),
        transports: text('transports'),
        aaguid: text('aaguid'),
        attestationFormat: text('attestation_format').notNull(),
        deviceType: text('device_type').notNull(),
        backedUp: integer('backed_up').default(0).notNull(),
        nickname: text('nickname'),
        lastUsedAt: timestamp('last_used_at'),
        revokedAt: timestamp('revoked_at'),
        createdAt: timestamp('created_at').defaultNow().notNull(),
        updatedAt: timestamp('updated_at').defaultNow().notNull(),
    },
    (table) => ({
        credentialIdIdx: uniqueIndex('admin_webauthn_credentials_credential_id_idx').on(
            table.credentialId
        ),
        userIdx: index('admin_webauthn_credentials_user_idx').on(table.adminUserId),
        revokedIdx: index('admin_webauthn_credentials_revoked_idx').on(table.revokedAt),
    })
);

export const adminWebauthnChallenges = pgTable(
    'admin_webauthn_challenges',
    {
        id: serial('id').primaryKey(),
        adminUserId: integer('admin_user_id')
            .references(() => adminUsers.id, { onDelete: 'cascade' })
            .notNull(),
        challengeType: text('challenge_type').notNull(),
        operation: text('operation'),
        challenge: text('challenge').notNull(),
        expiresAt: timestamp('expires_at').notNull(),
        consumedAt: timestamp('consumed_at'),
        createdAt: timestamp('created_at').defaultNow().notNull(),
    },
    (table) => ({
        userTypeIdx: index('admin_webauthn_challenges_user_type_idx').on(
            table.adminUserId,
            table.challengeType
        ),
        expiresIdx: index('admin_webauthn_challenges_expires_idx').on(table.expiresAt),
    })
);

// Site Visits Table
export const siteVisits = pgTable(
    'site_visits',
    {
        id: serial('id').primaryKey(),
        visitDate: text('visit_date').notNull(),
        count: integer('count').default(0).notNull(),
        createdAt: timestamp('created_at').defaultNow().notNull(),
        updatedAt: timestamp('updated_at').defaultNow().notNull(),
    },
    (table) => ({
        visitDateIdx: uniqueIndex('site_visits_visit_date_idx').on(table.visitDate),
    })
);

export const siteVisitEvents = pgTable(
    'site_visit_events',
    {
        id: serial('id').primaryKey(),
        eventDate: text('event_date').notNull(),
        eventAt: timestamp('event_at').defaultNow().notNull(),
        path: text('path').notNull(),
        fullPath: text('full_path'),
        queryString: text('query_string'),
        pageTitle: text('page_title'),
        eventType: text('event_type').notNull().default('page_view'),
        visitorId: text('visitor_id').notNull(),
        sessionId: text('session_id').notNull(),
        landingPath: text('landing_path'),
        referrer: text('referrer'),
        referrerDomain: text('referrer_domain'),
        trafficSource: text('traffic_source').notNull().default('direct'),
        utmSource: text('utm_source'),
        utmMedium: text('utm_medium'),
        utmCampaign: text('utm_campaign'),
        utmTerm: text('utm_term'),
        utmContent: text('utm_content'),
        browser: text('browser'),
        operatingSystem: text('operating_system'),
        language: text('language'),
        timezone: text('timezone'),
        userAgent: text('user_agent'),
        platform: text('platform'),
        deviceType: text('device_type'),
        screenResolution: text('screen_resolution'),
        viewportWidth: integer('viewport_width'),
        viewportHeight: integer('viewport_height'),
        screenWidth: integer('screen_width'),
        screenHeight: integer('screen_height'),
        colorDepth: integer('color_depth'),
        pixelRatioX100: integer('pixel_ratio_x100'),
        hardwareConcurrency: integer('hardware_concurrency'),
        deviceMemoryGb: integer('device_memory_gb'),
        connectionEffectiveType: text('connection_effective_type'),
        networkRttMs: integer('network_rtt_ms'),
        networkDownlinkKbps: integer('network_downlink_kbps'),
        country: text('country'),
        city: text('city'),
        isConversion: integer('is_conversion').default(0).notNull(),
        createdAt: timestamp('created_at').defaultNow().notNull(),
        updatedAt: timestamp('updated_at').defaultNow().notNull(),
    },
    (table) => ({
        eventDateIdx: index('site_visit_events_event_date_idx').on(table.eventDate),
        visitorIdx: index('site_visit_events_visitor_idx').on(table.visitorId),
        sessionIdx: index('site_visit_events_session_idx').on(table.sessionId),
        sourceIdx: index('site_visit_events_source_idx').on(table.trafficSource),
        eventTypeIdx: index('site_visit_events_event_type_idx').on(table.eventType),
        utmSourceIdx: index('site_visit_events_utm_source_idx').on(table.utmSource),
    })
);

// Testimonials Table
export const testimonials = pgTable(
    'testimonials',
    {
        id: serial('id').primaryKey(),
        author: text('author').notNull(),
        content: text('content').notNull(),
        rating: integer('rating').default(5).notNull(),
        procedureName: text('procedure_name'),
        doctorName: text('doctor_name'),
        reviewDate: text('review_date'),
        source: text('source').default('manual'),
        externalId: text('external_id'),
        isVisible: integer('is_visible').default(1).notNull(),
        orderIndex: integer('order_index').default(0).notNull(),
        createdAt: timestamp('created_at').defaultNow().notNull(),
        updatedAt: timestamp('updated_at').defaultNow().notNull(),
    },
    (table) => ({
        visibleIdx: index('testimonials_visible_idx').on(table.isVisible),
        sourceExternalIdx: uniqueIndex('testimonials_source_external_idx').on(
            table.source,
            table.externalId
        ),
    })
);

// Gallery Sections Table
export const gallerySections = pgTable(
    'gallery_sections',
    {
        id: serial('id').primaryKey(),
        sectionKey: text('section_key').notNull(),
        title: text('title').notNull(),
        description: text('description'),
        orderIndex: integer('order_index').default(0).notNull(),
        isActive: integer('is_active').default(1).notNull(),
        createdAt: timestamp('created_at').defaultNow().notNull(),
        updatedAt: timestamp('updated_at').defaultNow().notNull(),
    },
    (table) => ({
        sectionKeyIdx: uniqueIndex('gallery_sections_key_idx').on(table.sectionKey),
        orderIdx: index('gallery_sections_order_idx').on(table.orderIndex),
    })
);

// Gallery Section Photos Table
export const gallerySectionPhotos = pgTable(
    'gallery_section_photos',
    {
        id: serial('id').primaryKey(),
        sectionKey: text('section_key')
            .references(() => gallerySections.sectionKey, { onDelete: 'cascade' })
            .notNull(),
        filename: text('filename'),
        url: text('url').notNull(),
        thumbnailUrl: text('thumbnail_url'),
        originalName: text('original_name'),
        originalUrl: text('original_url'),
        webpUrl: text('webp_url'),
        avifUrl: text('avif_url'),
        storageFolder: text('storage_folder'),
        altText: text('alt_text'),
        caption: text('caption'),
        orderIndex: integer('order_index').default(0).notNull(),
        size: integer('size'),
        mimeType: text('mime_type'),
        width: integer('width'),
        height: integer('height'),
        createdAt: timestamp('created_at').defaultNow().notNull(),
    },
    (table) => ({
        sectionIdx: index('gallery_photos_section_idx').on(table.sectionKey),
        orderIdx: index('gallery_photos_order_idx').on(table.orderIndex),
    })
);

// Images Table
export const images = pgTable(
    'images',
    {
        id: serial('id').primaryKey(),
        filename: text('filename').notNull(),
        url: text('url').notNull(),
        originalName: text('original_name'),
        originalUrl: text('original_url'),
        webpUrl: text('webp_url'),
        avifUrl: text('avif_url'),
        storageFolder: text('storage_folder'),
        altText: text('alt_text'),
        category: text('category'),
        size: integer('size'),
        mimeType: text('mime_type'),
        width: integer('width'),
        height: integer('height'),
        createdAt: timestamp('created_at').defaultNow().notNull(),
    },
    (table) => ({
        categoryIdx: index('images_category_idx').on(table.category),
    })
);

// Section Backgrounds Table
export const sectionBackgrounds = pgTable(
    'section_backgrounds',
    {
        id: serial('id').primaryKey(),
        pageKey: text('page_key').notNull(),
        filename: text('filename').notNull(),
        originalName: text('original_name'),
        url: text('url').notNull(),
        size: integer('size'),
        mimeType: text('mime_type'),
        width: integer('width'),
        height: integer('height'),
        createdAt: timestamp('created_at').defaultNow().notNull(),
        updatedAt: timestamp('updated_at').defaultNow().notNull(),
    },
    (table) => ({
        pageKeyIdx: uniqueIndex('section_backgrounds_page_key_idx').on(table.pageKey),
    })
);

// Profiles Media Table
export const profilesMedia = pgTable(
    'profiles_media',
    {
        id: serial('id').primaryKey(),
        entityType: text('entity_type').notNull(),
        entityId: integer('entity_id').notNull(),
        mediaType: text('media_type').notNull(),
        url: text('url').notNull(),
        altText: text('alt_text'),
        orderIndex: integer('order_index').default(0).notNull(),
        createdAt: timestamp('created_at').defaultNow().notNull(),
    },
    (table) => ({
        entityIdx: index('profiles_media_entity_idx').on(table.entityType, table.entityId),
    })
);

// Procedure Media Assets Table
export const procedureMediaAssets = pgTable(
    'procedure_media_assets',
    {
        id: serial('id').primaryKey(),
        procedureId: integer('procedure_id')
            .references(() => procedures.id, { onDelete: 'cascade' })
            .notNull(),
        mediaType: text('media_type').notNull(), // image | video
        storageProvider: text('storage_provider').default('r2').notNull(),
        scopeType: text('scope_type').default('organization').notNull(), // global | organization | user
        scopeId: text('scope_id').default('default').notNull(),
        originalName: text('original_name'),
        filename: text('filename').notNull(),
        url: text('url').notNull(),
        cdnUrl: text('cdn_url'),
        storageKey: text('storage_key'),
        mimeType: text('mime_type').notNull(),
        sizeBytes: integer('size_bytes').notNull(),
        width: integer('width'),
        height: integer('height'),
        durationSeconds: integer('duration_seconds'),
        posterUrl: text('poster_url'),
        captions: json('captions'),
        tags: json('tags'),
        status: text('status').default('active').notNull(), // active | archived | deleted
        createdBy: integer('created_by').references(() => adminUsers.id, { onDelete: 'set null' }),
        createdAt: timestamp('created_at').defaultNow().notNull(),
        updatedAt: timestamp('updated_at').defaultNow().notNull(),
        deletedAt: timestamp('deleted_at'),
    },
    (table) => ({
        procedureIdx: index('procedure_media_assets_procedure_idx').on(table.procedureId),
        mediaTypeIdx: index('procedure_media_assets_media_type_idx').on(table.mediaType),
        scopeIdx: index('procedure_media_assets_scope_idx').on(table.scopeType, table.scopeId),
        statusIdx: index('procedure_media_assets_status_idx').on(table.status),
        createdAtIdx: index('procedure_media_assets_created_at_idx').on(table.createdAt),
    })
);

// Procedure Media Upload Sessions (resumable/chunked)
export const procedureMediaUploadSessions = pgTable(
    'procedure_media_upload_sessions',
    {
        id: text('id').primaryKey(),
        procedureId: integer('procedure_id')
            .references(() => procedures.id, { onDelete: 'cascade' })
            .notNull(),
        scopeType: text('scope_type').default('organization').notNull(),
        scopeId: text('scope_id').default('default').notNull(),
        uploadType: text('upload_type').notNull(), // image | video
        status: text('status').default('pending').notNull(), // pending | uploading | completed | aborted
        mimeType: text('mime_type').notNull(),
        originalName: text('original_name').notNull(),
        filename: text('filename').notNull(),
        totalBytes: integer('total_bytes').notNull(),
        chunkSizeBytes: integer('chunk_size_bytes').notNull(),
        totalChunks: integer('total_chunks').notNull(),
        receivedChunks: json('received_chunks'),
        assembledPath: text('assembled_path'),
        /** R2 / S3 multipart UploadId issued by the storage provider. */
        storageUploadId: text('storage_upload_id'),
        /** Object key the multipart upload is writing to. */
        storageObjectKey: text('storage_object_key'),
        /** Per-part metadata ({ partNumber, etag, sizeBytes }) returned by the storage provider. */
        storageParts: json('storage_parts'),
        createdBy: integer('created_by').references(() => adminUsers.id, { onDelete: 'set null' }),
        expiresAt: timestamp('expires_at').notNull(),
        createdAt: timestamp('created_at').defaultNow().notNull(),
        updatedAt: timestamp('updated_at').defaultNow().notNull(),
    },
    (table) => ({
        procedureIdx: index('procedure_media_upload_sessions_procedure_idx').on(table.procedureId),
        statusIdx: index('procedure_media_upload_sessions_status_idx').on(table.status),
        scopeIdx: index('procedure_media_upload_sessions_scope_idx').on(
            table.scopeType,
            table.scopeId
        ),
        expiresIdx: index('procedure_media_upload_sessions_expires_at_idx').on(table.expiresAt),
    })
);

// Media Quota Policies (defaults unlimited, optional scoped overrides)
export const mediaQuotaPolicies = pgTable(
    'media_quota_policies',
    {
        id: serial('id').primaryKey(),
        scopeType: text('scope_type').notNull(), // global | organization | user
        scopeId: text('scope_id').notNull(),
        maxAssets: integer('max_assets'), // null means unlimited
        maxBytes: integer('max_bytes'), // null means unlimited
        maxFileSizeBytes: integer('max_file_size_bytes'), // null means fallback/default
        allowedMimeTypes: json('allowed_mime_types'),
        uploadsPerMinute: integer('uploads_per_minute').default(30).notNull(),
        isActive: integer('is_active').default(1).notNull(),
        updatedBy: integer('updated_by').references(() => adminUsers.id, { onDelete: 'set null' }),
        createdAt: timestamp('created_at').defaultNow().notNull(),
        updatedAt: timestamp('updated_at').defaultNow().notNull(),
    },
    (table) => ({
        uniqueScopeIdx: uniqueIndex('media_quota_policies_unique_scope_idx').on(
            table.scopeType,
            table.scopeId
        ),
        activeIdx: index('media_quota_policies_active_idx').on(table.isActive),
    })
);

// Specialties Table
export const specialties = pgTable(
    'specialties',
    {
        id: serial('id').primaryKey(),
        labelKey: text('label_key').notNull(),
        imageUrl: text('image_url'),
        panelImageUrl: text('panel_image_url'),
        orderIndex: integer('order_index').default(0).notNull(),
        isActive: integer('is_active').default(1).notNull(),
        createdAt: timestamp('created_at').defaultNow().notNull(),
        updatedAt: timestamp('updated_at').defaultNow().notNull(),
    },
    (table) => ({
        labelKeyIdx: uniqueIndex('specialties_label_key_idx').on(table.labelKey),
        orderIdx: index('specialties_order_idx').on(table.orderIndex),
    })
);

// Content Translations Table
export const contentTranslations = pgTable(
    'content_translations',
    {
        id: serial('id').primaryKey(),
        entityType: text('entity_type').notNull(),
        entityId: integer('entity_id').notNull(),
        lang: text('lang').notNull(),
        locale: text('locale').default('und').notNull(),
        fieldName: text('field_name').notNull(),
        value: text('value'),
        autoTranslated: integer('auto_translated').default(0).notNull(),
        humanVerified: integer('human_verified').default(0).notNull(),
        sourceLang: text('source_lang'),
        sourceLocale: text('source_locale'),
        sourceValue: text('source_value'),
        translationProvider: text('translation_provider'),
        translationEngine: text('translation_engine'),
        translationConfidence: integer('translation_confidence'),
        linguisticScore: integer('linguistic_score'),
        culturalScore: integer('cultural_score'),
        validationStatus: text('validation_status').default('pending').notNull(),
        validationIssues: text('validation_issues'),
        verificationNotes: text('verification_notes'),
        verifiedAt: timestamp('verified_at'),
        verifiedBy: integer('verified_by').references(() => adminUsers.id, {
            onDelete: 'set null',
        }),
        slug: text('slug'),
        slugEncoded: text('slug_encoded'),
        isRtl: integer('is_rtl').default(0).notNull(),
        createdAt: timestamp('created_at').defaultNow().notNull(),
        updatedAt: timestamp('updated_at').defaultNow().notNull(),
    },
    (table) => ({
        entityIdx: index('content_translations_entity_idx').on(table.entityType, table.entityId),
        langIdx: index('content_translations_lang_idx').on(table.lang),
        localeIdx: index('content_translations_locale_idx').on(table.locale),
        langLocaleIdx: index('content_translations_lang_locale_idx').on(table.lang, table.locale),
        verificationIdx: index('content_translations_verification_idx').on(
            table.autoTranslated,
            table.humanVerified,
            table.validationStatus
        ),
        sourceLangLocaleIdx: index('content_translations_source_locale_idx').on(
            table.sourceLang,
            table.sourceLocale
        ),
        uniqueTranslation: uniqueIndex('content_translations_unique_idx').on(
            table.entityType,
            table.entityId,
            table.lang,
            table.fieldName
        ),
    })
);

// Chatbot Conversations Table
export const chatbotConversations = pgTable('chatbot_conversations', {
    id: serial('id').primaryKey(),
    userMessage: text('user_message').notNull(),
    assistantReply: text('assistant_reply').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Staff Calendar Table
export const staffCalendar = pgTable(
    'staff_calendar',
    {
        id: serial('id').primaryKey(),
        staffId: integer('staff_id')
            .references(() => staff.id, { onDelete: 'cascade' })
            .notNull(),
        dayOfWeek: integer('day_of_week').notNull(),
        startTime: text('start_time').notNull(),
        endTime: text('end_time').notNull(),
        isRecurring: integer('is_recurring').default(1).notNull(),
        createdAt: timestamp('created_at').defaultNow().notNull(),
    },
    (table) => ({
        staffIdx: index('staff_calendar_staff_idx').on(table.staffId),
        dayIdx: index('staff_calendar_day_idx').on(table.dayOfWeek),
    })
);

// Price History Table
export const priceHistory = pgTable(
    'price_history',
    {
        id: serial('id').primaryKey(),
        procedureId: integer('procedure_id')
            .references(() => procedures.id, { onDelete: 'cascade' })
            .notNull(),
        oldPrice: decimal('old_price', { precision: 10, scale: 2 }),
        newPrice: decimal('new_price', { precision: 10, scale: 2 }),
        changedBy: integer('changed_by').references(() => adminUsers.id, { onDelete: 'set null' }),
        changedAt: timestamp('changed_at').defaultNow().notNull(),
    },
    (table) => ({
        procedureIdx: index('price_history_procedure_idx').on(table.procedureId),
    })
);

// Price Audit Log Table — comprehensive price change tracking
export const priceAuditLog = pgTable(
    'price_audit_log',
    {
        id: serial('id').primaryKey(),
        procedureId: integer('procedure_id').references(() => procedures.id, {
            onDelete: 'set null',
        }),
        staffId: integer('staff_id').references(() => staff.id, { onDelete: 'set null' }),
        changeType: priceChangeTypeEnum('change_type').notNull(),
        oldPrice: decimal('old_price', { precision: 10, scale: 2 }),
        newPrice: decimal('new_price', { precision: 10, scale: 2 }),
        oldPriceText: text('old_price_text'),
        newPriceText: text('new_price_text'),
        oldPricingConfig: json('old_pricing_config'),
        newPricingConfig: json('new_pricing_config'),
        metadata: json('metadata'),
        changedBy: integer('changed_by').references(() => adminUsers.id, { onDelete: 'set null' }),
        changedByName: text('changed_by_name'),
        ipAddress: text('ip_address'),
        userAgent: text('user_agent'),
        createdAt: timestamp('created_at').defaultNow().notNull(),
    },
    (table) => ({
        procedureIdx: index('price_audit_log_procedure_idx').on(table.procedureId),
        staffIdx: index('price_audit_log_staff_idx').on(table.staffId),
        changedByIdx: index('price_audit_log_changed_by_idx').on(table.changedBy),
        changeTypeIdx: index('price_audit_log_change_type_idx').on(table.changeType),
        createdAtIdx: index('price_audit_log_created_at_idx').on(table.createdAt),
    })
);

export const priceCatalogEntries = pgTable(
    'price_catalog_entries',
    {
        id: serial('id').primaryKey(),
        /** Optional backward-reference — NULL for standalone price-list items */
        procedureId: integer('procedure_id').references(() => procedures.id, {
            onDelete: 'set null',
        }),
        /** Self-contained display fields (decoupled from procedures) */
        procedureName: text('procedure_name'),
        name: text('name').notNull(),
        slug: text('slug'),
        category: text('category'),
        subcategory: text('subcategory'),
        subcategoryId: integer('subcategory_id'),
        categoryId: integer('category_id').references(() => procedureCategories.id, {
            onDelete: 'set null',
        }),
        shortDescription: text('short_description'),
        description: text('description'),
        additionalFields: json('additional_fields'),
        additionalCosts: json('additional_costs'),
        duration: text('duration'),
        durationMinutes: integer('duration_minutes'),
        imageUrl: text('image_url'),
        exactPrice: decimal('exact_price', { precision: 10, scale: 2 }),
        priceRangeMin: decimal('price_range_min', { precision: 10, scale: 2 }),
        priceRangeMax: decimal('price_range_max', { precision: 10, scale: 2 }),
        price: decimal('price', { precision: 10, scale: 2 }),
        priceText: text('price_text'),
        pricingConfig: json('pricing_config'),
        isActive: integer('is_active').default(1).notNull(),
        isArchived: integer('is_archived').default(0).notNull(),
        isPriceListOnly: integer('is_price_list_only').default(0).notNull(),
        displayOrder: integer('display_order').default(0).notNull(),
        createdAt: timestamp('created_at').defaultNow().notNull(),
        updatedAt: timestamp('updated_at').defaultNow().notNull(),
    },
    (table) => ({
        uniqueProcedureIdx: uniqueIndex('price_catalog_entries_unique_procedure_idx')
            .on(table.procedureId)
            .where(sql`${table.procedureId} IS NOT NULL`),
        procedureIdx: index('price_catalog_entries_procedure_idx').on(table.procedureId),
        nameIdx: index('price_catalog_entries_name_idx').on(table.name),
        slugIdx: index('price_catalog_entries_slug_idx').on(table.slug),
        categoryIdx: index('price_catalog_entries_category_idx').on(table.category),
        subcategoryIdx: index('price_catalog_entries_subcategory_idx').on(table.subcategory),
        subcategoryIdIdx: index('price_catalog_entries_subcategory_id_idx').on(table.subcategoryId),
        categoryIdIdx: index('price_catalog_entries_category_id_idx').on(table.categoryId),
        activeIdx: index('price_catalog_entries_active_idx').on(table.isActive),
        archivedIdx: index('price_catalog_entries_archived_idx').on(table.isArchived),
        priceListOnlyIdx: index('price_catalog_entries_price_list_only_idx').on(
            table.isPriceListOnly
        ),
        orderIdx: index('price_catalog_entries_display_order_idx').on(table.displayOrder),
    })
);

export const priceCatalogAdditionalFields = pgTable(
    'price_catalog_additional_fields',
    {
        id: serial('id').primaryKey(),
        priceCatalogEntryId: integer('price_catalog_entry_id')
            .references(() => priceCatalogEntries.id, { onDelete: 'cascade' })
            .notNull(),
        fieldKey: text('field_key').notNull(),
        fieldValue: text('field_value').notNull(),
        sortOrder: integer('sort_order').default(0).notNull(),
        createdAt: timestamp('created_at').defaultNow().notNull(),
        updatedAt: timestamp('updated_at').defaultNow().notNull(),
    },
    (table) => ({
        entryIdx: index('price_catalog_additional_fields_entry_idx').on(table.priceCatalogEntryId),
        uniqueEntryKeyIdx: uniqueIndex('price_catalog_additional_fields_entry_key_unique_idx').on(
            table.priceCatalogEntryId,
            table.fieldKey
        ),
    })
);

export const priceCatalogAdditionalCosts = pgTable(
    'price_catalog_additional_costs',
    {
        id: serial('id').primaryKey(),
        priceCatalogEntryId: integer('price_catalog_entry_id')
            .references(() => priceCatalogEntries.id, { onDelete: 'cascade' })
            .notNull(),
        label: text('label').notNull(),
        amount: decimal('amount', { precision: 10, scale: 2 }).notNull(),
        amountMode: text('amount_mode').default('exact').notNull(),
        amountMin: decimal('amount_min', { precision: 10, scale: 2 }),
        amountMax: decimal('amount_max', { precision: 10, scale: 2 }),
        sortOrder: integer('sort_order').default(0).notNull(),
        /** Included in minimum total (base + required costs); always selected for min sum */
        required: integer('required').default(0).notNull(),
        /** Counts toward maximum allowed amount (optional costs like anesthesia can count toward max) */
        countsTowardMax: integer('counts_toward_max').default(0).notNull(),
        createdAt: timestamp('created_at').defaultNow().notNull(),
        updatedAt: timestamp('updated_at').defaultNow().notNull(),
    },
    (table) => ({
        entryIdx: index('price_catalog_additional_costs_entry_idx').on(table.priceCatalogEntryId),
    })
);

export const priceCatalogDoctorOverrides = pgTable(
    'price_catalog_doctor_overrides',
    {
        id: serial('id').primaryKey(),
        priceCatalogEntryId: integer('price_catalog_entry_id')
            .references(() => priceCatalogEntries.id, { onDelete: 'cascade' })
            .notNull(),
        /** Optional backward-reference — may be NULL for standalone price items */
        procedureId: integer('procedure_id').references(() => procedures.id, {
            onDelete: 'set null',
        }),
        name: text('name'),
        staffId: integer('staff_id')
            .references(() => staff.id, { onDelete: 'cascade' })
            .notNull(),
        price: decimal('price', { precision: 10, scale: 2 }).notNull(),
        priceText: text('price_text'),
        pricingConfig: json('pricing_config'),
        priceMode: text('price_mode').default('exact'),
        priceRangeMin: decimal('price_range_min', { precision: 10, scale: 2 }),
        priceRangeMax: decimal('price_range_max', { precision: 10, scale: 2 }),
        createdAt: timestamp('created_at').defaultNow().notNull(),
        updatedAt: timestamp('updated_at').defaultNow().notNull(),
    },
    (table) => ({
        uniqueDoctorCatalogEntryIdx: uniqueIndex(
            'price_catalog_doctor_overrides_staff_entry_unique_idx'
        ).on(table.staffId, table.priceCatalogEntryId),
        priceCatalogEntryIdx: index('price_catalog_doctor_overrides_entry_idx').on(
            table.priceCatalogEntryId
        ),
        procedureIdx: index('price_catalog_doctor_overrides_procedure_idx').on(table.procedureId),
        staffIdx: index('price_catalog_doctor_overrides_staff_idx').on(table.staffId),
    })
);

// Price Catalog Entry ↔ Staff junction table — completes the triangle relationship
// between procedures, price catalog entries, and staff members.
export const priceCatalogEntryStaff = pgTable(
    'price_catalog_entry_staff',
    {
        id: serial('id').primaryKey(),
        priceCatalogEntryId: integer('price_catalog_entry_id')
            .references(() => priceCatalogEntries.id, { onDelete: 'cascade' })
            .notNull(),
        staffId: integer('staff_id')
            .references(() => staff.id, { onDelete: 'cascade' })
            .notNull(),
        createdAt: timestamp('created_at').defaultNow().notNull(),
    },
    (table) => ({
        entryIdx: index('pce_staff_entry_idx').on(table.priceCatalogEntryId),
        staffIdx: index('pce_staff_staff_idx').on(table.staffId),
        uniqueEntryStaff: uniqueIndex('pce_staff_unique_idx').on(
            table.priceCatalogEntryId,
            table.staffId
        ),
    })
);

export const priceManagerCategoryOptions = pgTable(
    'price_manager_category_options',
    {
        id: serial('id').primaryKey(),
        name: text('name').notNull(),
        orderIndex: integer('order_index').default(0).notNull(),
        createdAt: timestamp('created_at').defaultNow().notNull(),
        updatedAt: timestamp('updated_at').defaultNow().notNull(),
    },
    (table) => ({
        nameIdx: index('price_manager_category_options_name_idx').on(table.name),
        orderIdx: index('price_manager_category_options_order_idx').on(table.orderIndex),
    })
);

export const priceManagerAdditionalCostLabelOptions = pgTable(
    'price_manager_additional_cost_label_options',
    {
        id: serial('id').primaryKey(),
        name: text('name').notNull(),
        orderIndex: integer('order_index').default(0).notNull(),
        createdAt: timestamp('created_at').defaultNow().notNull(),
        updatedAt: timestamp('updated_at').defaultNow().notNull(),
    },
    (table) => ({
        nameIdx: index('price_manager_additional_cost_label_options_name_idx').on(table.name),
        orderIdx: index('price_manager_additional_cost_label_options_order_idx').on(
            table.orderIndex
        ),
    })
);

export const priceManagerProcedureNameOptions = pgTable(
    'price_manager_procedure_name_options',
    {
        id: serial('id').primaryKey(),
        name: text('name').notNull(),
        procedureId: integer('procedure_id').references(() => procedures.id, {
            onDelete: 'cascade',
        }),
        createdAt: timestamp('created_at').defaultNow().notNull(),
        updatedAt: timestamp('updated_at').defaultNow().notNull(),
    },
    (table) => ({
        uniqueNameProcedureIdx: uniqueIndex(
            'price_manager_procedure_name_options_name_proc_unique_idx'
        ).on(table.name, table.procedureId),
        procedureIdx: index('price_manager_procedure_name_options_procedure_idx').on(
            table.procedureId
        ),
    })
);

export const priceManagerSubcategoryOptions = pgTable(
    'price_manager_subcategory_options',
    {
        id: serial('id').primaryKey(),
        name: text('name').notNull(),
        slug: text('slug').notNull(),
        description: text('description'),
        localizedLabels: json('localized_labels').$type<ManagedTaxonomyLocaleLabels | null>(),
        orderIndex: integer('order_index').default(0).notNull(),
        isVisible: integer('is_visible').default(1).notNull(),
        isDeleted: integer('is_deleted').default(0).notNull(),
        createdAt: timestamp('created_at').defaultNow().notNull(),
        updatedAt: timestamp('updated_at').defaultNow().notNull(),
    },
    (table) => ({
        nameIdx: index('price_manager_subcategory_options_name_idx').on(table.name),
        slugIdx: uniqueIndex('price_manager_subcategory_options_slug_unique_idx').on(table.slug),
        orderIdx: index('price_manager_subcategory_options_order_idx').on(table.orderIndex),
        visibleIdx: index('price_manager_subcategory_options_visible_idx').on(table.isVisible),
    })
);

export const doctorProcedurePrices = pgTable(
    'doctor_procedure_prices',
    {
        id: serial('id').primaryKey(),
        procedureId: integer('procedure_id')
            .references(() => procedures.id, { onDelete: 'cascade' })
            .notNull(),
        staffId: integer('staff_id')
            .references(() => staff.id, { onDelete: 'cascade' })
            .notNull(),
        price: decimal('price', { precision: 10, scale: 2 }).notNull(),
        priceText: text('price_text'),
        pricingConfig: json('pricing_config'),
        createdAt: timestamp('created_at').defaultNow().notNull(),
        updatedAt: timestamp('updated_at').defaultNow().notNull(),
    },
    (table) => ({
        uniqueDoctorProcedureIdx: uniqueIndex('doctor_procedure_prices_unique_idx').on(
            table.staffId,
            table.procedureId
        ),
        procedureIdx: index('doctor_procedure_prices_procedure_idx').on(table.procedureId),
        staffIdx: index('doctor_procedure_prices_staff_idx').on(table.staffId),
    })
);

export const exchangeRates = pgTable(
    'exchange_rates',
    {
        id: serial('id').primaryKey(),
        baseCurrency: varchar('base_currency', { length: 3 }).default('PLN').notNull(),
        targetCurrency: varchar('target_currency', { length: 3 }).notNull(),
        rateValue: decimal('rate_value', { precision: 14, scale: 6 }).notNull(),
        source: text('source').default('manual').notNull(),
        updatedBy: integer('updated_by').references(() => adminUsers.id, { onDelete: 'set null' }),
        fetchedAt: timestamp('fetched_at').defaultNow().notNull(),
        createdAt: timestamp('created_at').defaultNow().notNull(),
        updatedAt: timestamp('updated_at').defaultNow().notNull(),
    },
    (table) => ({
        pairIdx: uniqueIndex('exchange_rates_pair_idx').on(
            table.baseCurrency,
            table.targetCurrency
        ),
        fetchedIdx: index('exchange_rates_fetched_idx').on(table.fetchedAt),
    })
);

export const currencyDisplayPreferences = pgTable(
    'currency_display_preferences',
    {
        id: serial('id').primaryKey(),
        adminUserId: integer('admin_user_id').references(() => adminUsers.id, {
            onDelete: 'cascade',
        }),
        visitorToken: text('visitor_token'),
        preferredCurrency: varchar('preferred_currency', { length: 3 }).default('PLN').notNull(),
        createdAt: timestamp('created_at').defaultNow().notNull(),
        updatedAt: timestamp('updated_at').defaultNow().notNull(),
    },
    (table) => ({
        adminUserIdx: uniqueIndex('currency_display_preferences_admin_user_idx').on(
            table.adminUserId
        ),
        visitorTokenIdx: uniqueIndex('currency_display_preferences_visitor_token_idx').on(
            table.visitorToken
        ),
        currencyIdx: index('currency_display_preferences_currency_idx').on(table.preferredCurrency),
    })
);

export const exchangeRateSettings = pgTable(
    'exchange_rate_settings',
    {
        id: serial('id').primaryKey(),
        baseCurrency: varchar('base_currency', { length: 3 }).default('PLN').notNull(),
        targetCurrency: varchar('target_currency', { length: 3 }).notNull(),
        marginBps: integer('margin_bps').default(0).notNull(),
        roundingMode: text('rounding_mode').default('HALF_UP').notNull(),
        roundingIncrement: decimal('rounding_increment', { precision: 10, scale: 4 })
            .default('0.01')
            .notNull(),
        isActive: integer('is_active').default(1).notNull(),
        updatedBy: integer('updated_by').references(() => adminUsers.id, { onDelete: 'set null' }),
        createdAt: timestamp('created_at').defaultNow().notNull(),
        updatedAt: timestamp('updated_at').defaultNow().notNull(),
    },
    (table) => ({
        pairIdx: uniqueIndex('exchange_rate_settings_pair_idx').on(
            table.baseCurrency,
            table.targetCurrency
        ),
        activeIdx: index('exchange_rate_settings_active_idx').on(table.isActive),
    })
);

export const exchangeRateAuditLog = pgTable(
    'exchange_rate_audit_log',
    {
        id: serial('id').primaryKey(),
        baseCurrency: varchar('base_currency', { length: 3 }).default('PLN').notNull(),
        targetCurrency: varchar('target_currency', { length: 3 }).notNull(),
        previousRate: decimal('previous_rate', { precision: 14, scale: 6 }),
        nextRate: decimal('next_rate', { precision: 14, scale: 6 }),
        previousMarginBps: integer('previous_margin_bps'),
        nextMarginBps: integer('next_margin_bps'),
        source: text('source').default('manual').notNull(),
        reason: text('reason'),
        updatedBy: integer('updated_by').references(() => adminUsers.id, { onDelete: 'set null' }),
        createdAt: timestamp('created_at').defaultNow().notNull(),
    },
    (table) => ({
        pairIdx: index('exchange_rate_audit_log_pair_idx').on(
            table.baseCurrency,
            table.targetCurrency
        ),
        createdIdx: index('exchange_rate_audit_log_created_idx').on(table.createdAt),
    })
);

// FX Rate Revisions Table — Phase 3 immutable snapshot revisions
export const fxRateRevisions = pgTable(
    'fx_rate_revisions',
    {
        id: serial('id').primaryKey(),
        revision: text('revision').notNull().unique(),
        effectiveDate: text('effective_date').notNull(),
        fetchedAt: text('fetched_at').notNull(),
        source: text('source').default('NBP').notNull(),
        rateCount: integer('rate_count').default(0).notNull(),
        ratesHash: text('rates_hash').default('').notNull(),
        createdAt: timestamp('created_at').defaultNow().notNull(),
    },
    (table) => ({
        effectiveDateIdx: index('fx_rate_revisions_effective_date_idx').on(table.effectiveDate),
        createdAtIdx: index('fx_rate_revisions_created_at_idx').on(table.createdAt),
    })
);

// FX Daily Snapshots — one canonical full-rate snapshot per business day (Europe/Warsaw)
export const fxDailySnapshots = pgTable(
    'fx_daily_snapshots',
    {
        id: serial('id').primaryKey(),
        businessDate: text('business_date').notNull().unique(),
        ratesJson: json('rates_json').notNull(),
        effectiveRatesJson: json('effective_rates_json').notNull(),
        settingsJson: json('settings_json').notNull(),
        source: text('source').default('NBP').notNull(),
        revision: text('revision').notNull(),
        rateCount: integer('rate_count').default(0).notNull(),
        isFallback: integer('is_fallback').default(0).notNull(),
        fetchedAt: text('fetched_at'),
        capturedAt: timestamp('captured_at').defaultNow().notNull(),
        createdAt: timestamp('created_at').defaultNow().notNull(),
    },
    (table) => ({
        businessDateIdx: index('fx_daily_snapshots_business_date_idx').on(table.businessDate),
        capturedAtIdx: index('fx_daily_snapshots_captured_at_idx').on(table.capturedAt),
    })
);

// Staff Blocked Times Table
export const staffBlockedTimes = pgTable(
    'staff_blocked_times',
    {
        id: serial('id').primaryKey(),
        staffId: integer('staff_id')
            .references(() => staff.id, { onDelete: 'cascade' })
            .notNull(),
        startDatetime: timestamp('start_datetime').notNull(),
        endDatetime: timestamp('end_datetime').notNull(),
        reason: text('reason'),
        createdAt: timestamp('created_at').defaultNow().notNull(),
    },
    (table) => ({
        staffIdx: index('staff_blocked_times_staff_idx').on(table.staffId),
        datetimeIdx: index('staff_blocked_times_datetime_idx').on(
            table.startDatetime,
            table.endDatetime
        ),
    })
);

// Site Settings Table
export const siteSettings = pgTable(
    'site_settings',
    {
        id: serial('id').primaryKey(),
        key: varchar('key', { length: 255 }).notNull(),
        value: text('value'),
        createdAt: timestamp('created_at').defaultNow().notNull(),
        updatedAt: timestamp('updated_at').defaultNow().notNull(),
    },
    (table) => ({
        keyIdx: uniqueIndex('site_settings_key_idx').on(table.key),
    })
);

// Patient Content Table — dynamic content for the "Dla Pacjentów" page
export const patientContent = pgTable(
    'patient_content',
    {
        id: serial('id').primaryKey(),
        contentType: text('content_type').notNull(), // 'guide' | 'preparation' | 'faq' | 'resource'
        title: text('title').notNull(),
        slug: text('slug').notNull(),
        summary: text('summary'),
        content: text('content'),
        iconKey: text('icon_key'), // lucide icon name
        category: text('category'), // e.g. 'before-visit', 'post-op', 'stay', 'finance'
        fileUrl: text('file_url'), // downloadable resource URL
        fileName: text('file_name'),
        imageUrl: text('image_url'),
        seoMetadata: json('seo_metadata'),
        orderIndex: integer('order_index').default(0).notNull(),
        isPublished: integer('is_published').default(0).notNull(),
        publishedAt: timestamp('published_at'),
        medicallyReviewedBy: integer('medically_reviewed_by').references(() => staff.id, {
            onDelete: 'set null',
        }),
        medicallyReviewedAt: timestamp('medically_reviewed_at'),
        lastUpdatedAt: timestamp('last_updated_at'),
        citations: json('citations'),
        createdAt: timestamp('created_at').defaultNow().notNull(),
        updatedAt: timestamp('updated_at').defaultNow().notNull(),
    },
    (table) => ({
        slugIdx: uniqueIndex('patient_content_slug_idx').on(table.slug),
        medicallyReviewedByIdx: index('patient_content_medically_reviewed_by_idx').on(
            table.medicallyReviewedBy
        ),
        typeIdx: index('patient_content_type_idx').on(table.contentType),
        categoryIdx: index('patient_content_category_idx').on(table.category),
        publishedIdx: index('patient_content_published_idx').on(table.isPublished),
        orderIdx: index('patient_content_order_idx').on(table.orderIndex),
    })
);

// ─── Location-Based SEO Tables ──────────────────────────────────────────────────

// Locations Table - Geographic entities for location-based landing pages
export const locations = pgTable(
    'locations',
    {
        id: serial('id').primaryKey(),
        name: text('name').notNull(),
        slug: text('slug').notNull(),
        type: locationTypeEnum('type').notNull().default('city'),
        country: text('country').notNull(),
        countryCode: text('country_code').notNull(), // ISO 3166-1 alpha-2
        region: text('region'), // State/Voivodeship
        regionCode: text('region_code'), // ISO 3166-2
        postalCode: text('postal_code'),
        latitude: decimal('latitude', { precision: 10, scale: 8 }),
        longitude: decimal('longitude', { precision: 11, scale: 8 }),
        population: integer('population'),
        distanceFromClinicKm: integer('distance_from_clinic_km'), // Pre-calculated
        isActive: integer('is_active').default(1).notNull(),
        isPrimary: integer('is_primary').default(0).notNull(), // Primary target locations
        orderIndex: integer('order_index').default(0).notNull(),
        // SEO Fields
        metaTitle: text('meta_title'),
        metaDescription: text('meta_description'),
        seoKeywords: text('seo_keywords'),
        // Location-specific content
        parkingInfo: text('parking_info'),
        publicTransportInfo: text('public_transport_info'),
        accommodationInfo: text('accommodation_info'),
        localInsurancePartners: json('local_insurance_partners'), // Array of {name, url, description}
        nearbyLandmarks: json('nearby_landmarks'), // Array of landmark names
        createdAt: timestamp('created_at').defaultNow().notNull(),
        updatedAt: timestamp('updated_at').defaultNow().notNull(),
    },
    (table) => ({
        slugIdx: uniqueIndex('locations_slug_idx').on(table.slug),
        countryIdx: index('locations_country_idx').on(table.country),
        typeIdx: index('locations_type_idx').on(table.type),
        activeIdx: index('locations_active_idx').on(table.isActive),
        primaryIdx: index('locations_primary_idx').on(table.isPrimary),
        distanceIdx: index('locations_distance_idx').on(table.distanceFromClinicKm),
        geoIdx: index('locations_geo_idx').on(table.latitude, table.longitude),
    })
);

// Content Location Junction Table - Links content to locations
export const contentLocations = pgTable(
    'content_locations',
    {
        id: serial('id').primaryKey(),
        entityType: contentTypeEnum('entity_type').notNull(),
        entityId: integer('entity_id').notNull(),
        locationId: integer('location_id')
            .references(() => locations.id, { onDelete: 'cascade' })
            .notNull(),
        // Location-specific content variants
        titleVariant: text('title_variant'), // Location-specific title
        descriptionVariant: text('description_variant'),
        contentVariant: text('content_variant'), // Additional location context
        // AI-generated content
        aiGeneratedContent: text('ai_generated_content'),
        aiContentStatus: aiContentStatusEnum('ai_content_status').default('pending'),
        aiGeneratedAt: timestamp('ai_generated_at'),
        aiReviewedAt: timestamp('ai_reviewed_at'),
        aiReviewedBy: integer('ai_reviewed_by').references(() => adminUsers.id),
        // Local testimonials references
        localTestimonialIds: json('local_testimonial_ids'), // Array of testimonial IDs
        // SEO
        canonicalUrl: text('canonical_url'),
        isCanonical: integer('is_canonical').default(0).notNull(), // Primary location for this content
        hreflangOverrides: json('hreflang_overrides'), // {en: '...', de: '...'}
        // Open Graph
        ogTitle: text('og_title'),
        ogDescription: text('og_description'),
        ogImageUrl: text('og_image_url'),
        ogImageAlt: text('og_image_alt'),
        // Twitter Card
        twitterTitle: text('twitter_title'),
        twitterDescription: text('twitter_description'),
        twitterImageUrl: text('twitter_image_url'),
        // Additional SEO
        focusKeywords: text('focus_keywords'), // Comma-separated
        robotsDirectives: text('robots_directives').default('index, follow'),
        h1Override: text('h1_override'),
        imageAlt: text('image_alt'),
        // Metadata
        pageViews: integer('page_views').default(0),
        lastViewedAt: timestamp('last_viewed_at'),
        // Admin management
        schemaMarkup: json('schema_markup'),
        isPublished: integer('is_published').default(1).notNull(),
        publishedAt: timestamp('published_at'),
        publishedBy: integer('published_by').references(() => adminUsers.id),
        isDeleted: integer('is_deleted').default(0).notNull(),
        deletedAt: timestamp('deleted_at'),
        deletedBy: integer('deleted_by').references(() => adminUsers.id),
        lastEditedBy: integer('last_edited_by').references(() => adminUsers.id),
        scheduledPublishAt: timestamp('scheduled_publish_at'),
        autoExpireAt: timestamp('auto_expire_at'),
        createdAt: timestamp('created_at').defaultNow().notNull(),
        updatedAt: timestamp('updated_at').defaultNow().notNull(),
    },
    (table) => ({
        entityIdx: index('content_locations_entity_idx').on(table.entityType, table.entityId),
        locationIdx: index('content_locations_location_idx').on(table.locationId),
        uniqueEntityLocation: uniqueIndex('content_locations_unique_idx').on(
            table.entityType,
            table.entityId,
            table.locationId
        ),
        canonicalIdx: index('content_locations_canonical_idx').on(table.canonicalUrl),
        statusIdx: index('content_locations_status_idx').on(table.aiContentStatus),
        deletedIdx: index('content_locations_is_deleted_idx').on(table.isDeleted),
        publishedIdx: index('content_locations_is_published_idx').on(table.isPublished),
        schedIdx: index('content_locations_sched_idx').on(table.scheduledPublishAt),
        expireIdx: index('content_locations_expire_idx').on(table.autoExpireAt),
    })
);

// Location FAQs Table - Location-specific FAQ content
export const locationFaqs = pgTable(
    'location_faqs',
    {
        id: serial('id').primaryKey(),
        locationId: integer('location_id')
            .references(() => locations.id, { onDelete: 'cascade' })
            .notNull(),
        entityType: contentTypeEnum('entity_type').notNull(),
        entityId: integer('entity_id').notNull(),
        question: text('question').notNull(),
        answer: text('answer').notNull(),
        questionEn: text('question_en'),
        answerEn: text('answer_en'),
        questionDe: text('question_de'),
        answerDe: text('answer_de'),
        // FAQ categorization
        category: text('category'), // 'parking', 'transport', 'insurance', 'recovery', 'general'
        orderIndex: integer('order_index').default(0).notNull(),
        isAiGenerated: integer('is_ai_generated').default(0).notNull(),
        aiPrompt: text('ai_prompt'), // Store the prompt for transparency
        // SEO
        speakableText: text('speakable_text'), // Optimized for voice search
        keywords: json('keywords'), // Array of keywords for this FAQ
        // Status
        isPublished: integer('is_published').default(1).notNull(),
        reviewedBy: integer('reviewed_by').references(() => adminUsers.id),
        reviewedAt: timestamp('reviewed_at'),
        createdAt: timestamp('created_at').defaultNow().notNull(),
        updatedAt: timestamp('updated_at').defaultNow().notNull(),
    },
    (table) => ({
        locationIdx: index('location_faqs_location_idx').on(table.locationId),
        entityIdx: index('location_faqs_entity_idx').on(table.entityType, table.entityId),
        categoryIdx: index('location_faqs_category_idx').on(table.category),
        publishedIdx: index('location_faqs_published_idx').on(table.isPublished),
    })
);

// Content Location Revisions Table - Audit trail for content location edits
export const contentLocationRevisions = pgTable(
    'content_location_revisions',
    {
        id: serial('id').primaryKey(),
        contentLocationId: integer('content_location_id')
            .references(() => contentLocations.id, { onDelete: 'cascade' })
            .notNull(),
        revisionNumber: integer('revision_number').default(1).notNull(),
        titleVariant: text('title_variant'),
        descriptionVariant: text('description_variant'),
        contentVariant: text('content_variant'),
        aiGeneratedContent: text('ai_generated_content'),
        canonicalUrl: text('canonical_url'),
        schemaMarkup: json('schema_markup'),
        hreflangOverrides: json('hreflang_overrides'),
        isCanonical: integer('is_canonical').default(0),
        isPublished: integer('is_published').default(1),
        changedBy: integer('changed_by').references(() => adminUsers.id),
        changedByEmail: text('changed_by_email'),
        changeSummary: text('change_summary'),
        createdAt: timestamp('created_at').defaultNow().notNull(),
    },
    (table) => ({
        contentLocationIdx: index('content_location_revisions_cl_idx').on(table.contentLocationId),
        changedByIdx: index('content_location_revisions_changed_by_idx').on(table.changedBy),
        uniqueRevision: uniqueIndex('content_location_revisions_unique_idx').on(
            table.contentLocationId,
            table.revisionNumber
        ),
    })
);

// Location Testimonials Table - Region-specific patient testimonials
export const locationTestimonials = pgTable(
    'location_testimonials',
    {
        id: serial('id').primaryKey(),
        locationId: integer('location_id')
            .references(() => locations.id, { onDelete: 'cascade' })
            .notNull(),
        // Can be linked to procedure or general
        procedureId: integer('procedure_id').references(() => procedures.id, {
            onDelete: 'set null',
        }),
        // Testimonial content
        patientName: text('patient_name').notNull(),
        patientLocation: text('patient_location'), // "Berlin, Germany"
        patientPhotoUrl: text('patient_photo_url'),
        procedureName: text('procedure_name'), // "Rhinoplasty"
        content: text('content').notNull(),
        contentEn: text('content_en'),
        contentDe: text('content_de'),
        rating: integer('rating'), // 1-5
        // Location context
        travelDistanceKm: integer('travel_distance_km'), // How far they traveled
        accommodationUsed: text('accommodation_used'), // Hotel name if applicable
        // Verification
        isVerified: integer('is_verified').default(0).notNull(),
        verifiedBy: integer('verified_by').references(() => adminUsers.id),
        verifiedAt: timestamp('verified_at'),
        consentObtained: integer('consent_obtained').default(0).notNull(),
        // Media
        beforeImageUrl: text('before_image_url'),
        afterImageUrl: text('after_image_url'),
        videoUrl: text('video_url'),
        // SEO
        isPublished: integer('is_published').default(0).notNull(),
        publishedAt: timestamp('published_at'),
        schemaMarkup: json('schema_markup'), // Pre-built Review schema
        createdAt: timestamp('created_at').defaultNow().notNull(),
        updatedAt: timestamp('updated_at').defaultNow().notNull(),
    },
    (table) => ({
        locationIdx: index('location_testimonials_location_idx').on(table.locationId),
        procedureIdx: index('location_testimonials_procedure_idx').on(table.procedureId),
        publishedIdx: index('location_testimonials_published_idx').on(table.isPublished),
        verifiedIdx: index('location_testimonials_verified_idx').on(table.isVerified),
    })
);

// Staff Locations Junction Table - Links staff members to supported locations
export const staffLocations = pgTable(
    'staff_locations',
    {
        id: serial('id').primaryKey(),
        staffId: integer('staff_id')
            .references(() => staff.id, { onDelete: 'cascade' })
            .notNull(),
        locationId: integer('location_id')
            .references(() => locations.id, { onDelete: 'cascade' })
            .notNull(),
        availabilityNote: text('availability_note'),
        isPrimary: integer('is_primary').default(0).notNull(),
        isActive: integer('is_active').default(1).notNull(),
        orderIndex: integer('order_index').default(0).notNull(),
        createdAt: timestamp('created_at').defaultNow().notNull(),
        updatedAt: timestamp('updated_at').defaultNow().notNull(),
    },
    (table) => ({
        staffIdx: index('staff_locations_staff_idx').on(table.staffId),
        locationIdx: index('staff_locations_location_idx').on(table.locationId),
        activeIdx: index('staff_locations_active_idx').on(table.isActive),
        uniqueStaffLocation: uniqueIndex('staff_locations_unique_idx').on(
            table.staffId,
            table.locationId
        ),
    })
);

// Doctor-Procedure-Location Landing Pages Table
// Drives URL: /locations/{location-slug}/{doctor-slug}-{procedure-slug}/
// Triple intersection: one doctor performing one procedure for patients from one location.
export const doctorProcedureLandingPages = pgTable(
    'doctor_procedure_landing_pages',
    {
        id: serial('id').primaryKey(),
        staffId: integer('staff_id')
            .references(() => staff.id, { onDelete: 'cascade' })
            .notNull(),
        procedureId: integer('procedure_id')
            .references(() => procedures.id, { onDelete: 'cascade' })
            .notNull(),
        locationId: integer('location_id')
            .references(() => locations.id, { onDelete: 'cascade' })
            .notNull(),
        // Computed slug: "{doctor-slug}-{procedure-slug}" — used as the URL segment
        pageSlug: text('page_slug').notNull(),
        // SEO fields
        titleVariant: text('title_variant'),
        descriptionVariant: text('description_variant'),
        h1Override: text('h1_override'),
        focusKeywords: text('focus_keywords'),
        canonicalUrl: text('canonical_url'),
        schemaMarkup: json('schema_markup'),
        // AI content
        aiGeneratedContent: text('ai_generated_content'),
        aiContentStatus: aiContentStatusEnum('ai_content_status').default('pending'),
        aiGeneratedAt: timestamp('ai_generated_at'),
        aiReviewedAt: timestamp('ai_reviewed_at'),
        aiReviewedBy: integer('ai_reviewed_by').references(() => adminUsers.id),
        // News/blog articles linked to this page for topical freshness
        linkedNewsIds: json('linked_news_ids').$type<number[]>(),
        // Publication state
        isPublished: integer('is_published').default(1).notNull(),
        isDeleted: integer('is_deleted').default(0).notNull(),
        deletedAt: timestamp('deleted_at'),
        createdAt: timestamp('created_at').defaultNow().notNull(),
        updatedAt: timestamp('updated_at').defaultNow().notNull(),
    },
    (table) => ({
        staffIdx: index('dplp_staff_idx').on(table.staffId),
        procedureIdx: index('dplp_procedure_idx').on(table.procedureId),
        locationIdx: index('dplp_location_idx').on(table.locationId),
        publishedIdx: index('dplp_published_idx').on(table.isPublished),
        deletedIdx: index('dplp_deleted_idx').on(table.isDeleted),
        slugIdx: index('dplp_slug_idx').on(table.pageSlug),
        uniqueTriple: uniqueIndex('dplp_unique_triple_idx').on(
            table.staffId,
            table.procedureId,
            table.locationId
        ),
        uniqueLocationSlug: uniqueIndex('dplp_location_slug_unique_idx').on(
            table.locationId,
            table.pageSlug
        ),
    })
);

// Local SEO Manual Selection Queue Table
// Gated generation workflow: manual selection of doctor/procedure/location combinations
export const localSeoManualSelectionQueue = pgTable(
    'local_seo_manual_selection_queue',
    {
        id: serial('id').primaryKey(),
        selectionType: varchar('selection_type', { length: 50 })
            .notNull()
            .$type<'doctor_procedure_location' | 'content_location'>(),
        // For doctor-procedure-location triplets
        staffId: integer('staff_id').references(() => staff.id, { onDelete: 'cascade' }),
        procedureId: integer('procedure_id').references(() => procedures.id, {
            onDelete: 'cascade',
        }),
        // For content locations (procedure/staff/news/patient_content + location)
        entityType: varchar('entity_type', { length: 50 }).$type<
            'procedure' | 'staff' | 'news' | 'patient_content'
        >(),
        entityId: integer('entity_id'),
        // Common: location is required for all selections
        locationId: integer('location_id')
            .references(() => locations.id, { onDelete: 'cascade' })
            .notNull(),
        // Selection status workflow
        status: varchar('status', { length: 50 })
            .notNull()
            .default('pending')
            .$type<'pending' | 'confirmed' | 'generating' | 'completed' | 'failed' | 'cancelled'>(),
        // Gating: all three parameters must be confirmed before generation
        doctorConfirmed: integer('doctor_confirmed').default(0).notNull(),
        procedureConfirmed: integer('procedure_confirmed').default(0).notNull(),
        locationConfirmed: integer('location_confirmed').default(0).notNull(),
        // Generation tracking
        generationAttempts: integer('generation_attempts').default(0).notNull(),
        generatedContentLocationId: integer('generated_content_location_id').references(
            () => contentLocations.id,
            { onDelete: 'set null' }
        ),
        generatedDplpId: integer('generated_dplp_id').references(
            () => doctorProcedureLandingPages.id,
            { onDelete: 'set null' }
        ),
        // Error tracking
        lastError: text('last_error'),
        // Audit
        selectedBy: integer('selected_by').references(() => adminUsers.id, {
            onDelete: 'set null',
        }),
        confirmedAt: timestamp('confirmed_at'),
        generatedAt: timestamp('generated_at'),
        createdAt: timestamp('created_at').defaultNow().notNull(),
        updatedAt: timestamp('updated_at').defaultNow().notNull(),
    },
    (table) => ({
        statusIdx: index('local_seo_queue_status_idx').on(table.status),
        typeIdx: index('local_seo_queue_type_idx').on(table.selectionType),
        staffIdx: index('local_seo_queue_staff_idx').on(table.staffId),
        procedureIdx: index('local_seo_queue_procedure_idx').on(table.procedureId),
        locationIdx: index('local_seo_queue_location_idx').on(table.locationId),
        entityIdx: index('local_seo_queue_entity_idx').on(table.entityType, table.entityId),
        pendingConfirmedIdx: index('local_seo_queue_pending_confirmed_idx').on(
            table.status,
            table.doctorConfirmed,
            table.procedureConfirmed,
            table.locationConfirmed
        ),
        // Unique constraints for pending/confirmed statuses
        uniqueDpl: uniqueIndex('local_seo_queue_unique_dpl_idx')
            .on(table.staffId, table.procedureId, table.locationId)
            .where(
                sql`${table.selectionType} = 'doctor_procedure_location' AND ${table.status} IN ('pending', 'confirmed')`
            ),
        uniqueCl: uniqueIndex('local_seo_queue_unique_cl_idx')
            .on(table.entityType, table.entityId, table.locationId)
            .where(
                sql`${table.selectionType} = 'content_location' AND ${table.entityId} IS NOT NULL AND ${table.status} IN ('pending', 'confirmed')`
            ),
    })
);

// AI Content Generation Queue Table
export const aiContentQueue = pgTable(
    'ai_content_queue',
    {
        id: serial('id').primaryKey(),
        entityType: contentTypeEnum('entity_type').notNull(),
        entityId: integer('entity_id').notNull(),
        locationId: integer('location_id').references(() => locations.id, { onDelete: 'cascade' }),
        taskType: text('task_type').notNull(), // 'procedure_location_page', 'faq_generation', 'testimonial_summary'
        status: text('status').notNull().default('pending'), // 'pending', 'processing', 'completed', 'failed'
        priority: integer('priority').default(5).notNull(), // 1-10, higher = more important
        // Request details
        promptTemplate: text('prompt_template'),
        customInstructions: text('custom_instructions'),
        // Response
        generatedContent: text('generated_content'),
        generatedMetadata: json('generated_metadata'), // {wordCount, readingLevel, keywords}
        errorMessage: text('error_message'),
        // Processing
        attempts: integer('attempts').default(0).notNull(),
        lastAttemptAt: timestamp('last_attempt_at'),
        processedAt: timestamp('processed_at'),
        processedBy: text('processed_by'), // Worker identifier
        // Review workflow
        reviewStatus: text('review_status'), // 'pending_review', 'approved', 'rejected'
        reviewedBy: integer('reviewed_by').references(() => adminUsers.id),
        reviewedAt: timestamp('reviewed_at'),
        reviewNotes: text('review_notes'),
        createdAt: timestamp('created_at').defaultNow().notNull(),
        updatedAt: timestamp('updated_at').defaultNow().notNull(),
    },
    (table) => ({
        entityIdx: index('ai_content_queue_entity_idx').on(table.entityType, table.entityId),
        locationIdx: index('ai_content_queue_location_idx').on(table.locationId),
        statusIdx: index('ai_content_queue_status_idx').on(table.status),
        priorityIdx: index('ai_content_queue_priority_idx').on(table.priority),
        reviewIdx: index('ai_content_queue_review_idx').on(table.reviewStatus),
    })
);

// Indexation Monitoring Table
export const indexationStatus = pgTable(
    'indexation_status',
    {
        id: serial('id').primaryKey(),
        url: text('url').notNull(),
        urlPattern: text('url_pattern'), // '/zabiegi/*/szczecin'
        entityType: contentTypeEnum('entity_type'),
        entityId: integer('entity_id'),
        locationId: integer('location_id').references(() => locations.id, { onDelete: 'cascade' }),
        // Indexation status
        isIndexed: integer('is_indexed'), // NULL = unknown, 0 = no, 1 = yes
        lastCheckedAt: timestamp('last_checked_at'),
        checkMethod: text('check_method'), // 'google_search_console', 'site:operator', 'api'
        // Google Search Console data
        gscImpressions: integer('gsc_impressions'),
        gscClicks: integer('gsc_clicks'),
        gscPosition: decimal('gsc_position', { precision: 5, scale: 2 }),
        gscLastUpdated: timestamp('gsc_last_updated'),
        // Crawl data
        lastCrawledAt: timestamp('last_crawled_at'),
        crawlStatus: text('crawl_status'), // 'success', 'error', 'redirect'
        httpStatus: integer('http_status'),
        // Issues
        hasIssues: integer('has_issues').default(0),
        issues: json('issues'), // Array of {type, message, severity}
        // Canonical
        canonicalUrl: text('canonical_url'),
        isCanonicalCorrect: integer('is_canonical_correct'),
        createdAt: timestamp('created_at').defaultNow().notNull(),
        updatedAt: timestamp('updated_at').defaultNow().notNull(),
    },
    (table) => ({
        urlIdx: uniqueIndex('indexation_status_url_idx').on(table.url),
        entityIdx: index('indexation_status_entity_idx').on(table.entityType, table.entityId),
        locationIdx: index('indexation_status_location_idx').on(table.locationId),
        indexedIdx: index('indexation_status_indexed_idx').on(table.isIndexed),
        checkedIdx: index('indexation_status_checked_idx').on(table.lastCheckedAt),
    })
);

// Duplicate Content Detection Table
export const duplicateContentGroups = pgTable(
    'duplicate_content_groups',
    {
        id: serial('id').primaryKey(),
        groupHash: text('group_hash').notNull(), // SimHash or similar
        similarityScore: decimal('similarity_score', { precision: 5, scale: 2 }).notNull(), // 0-100
        // Canonical URL (the one that should rank)
        canonicalUrl: text('canonical_url').notNull(),
        canonicalEntityType: contentTypeEnum('canonical_entity_type').notNull(),
        canonicalEntityId: integer('canonical_entity_id').notNull(),
        canonicalLocationId: integer('canonical_location_id').references(() => locations.id),
        // Duplicate URLs
        duplicateUrls: json('duplicate_urls').notNull(), // Array of {url, entityType, entityId, locationId}
        // Analysis
        analysisMethod: text('analysis_method').notNull(), // 'simhash', 'minhash', 'tfidf'
        commonContent: text('common_content'), // Shared text snippet
        detectedAt: timestamp('detected_at').defaultNow().notNull(),
        resolvedAt: timestamp('resolved_at'),
        resolution: text('resolution'), // 'canonicalized', 'merged', 'deleted', 'no_action'
        reviewedBy: integer('reviewed_by').references(() => adminUsers.id),
        createdAt: timestamp('created_at').defaultNow().notNull(),
        updatedAt: timestamp('updated_at').defaultNow().notNull(),
    },
    (table) => ({
        hashIdx: index('duplicate_content_hash_idx').on(table.groupHash),
        canonicalIdx: index('duplicate_content_canonical_idx').on(
            table.canonicalEntityType,
            table.canonicalEntityId
        ),
        resolvedIdx: index('duplicate_content_resolved_idx').on(table.resolvedAt),
    })
);

export const permitAuthorities = pgTable(
    'permit_authorities',
    {
        id: serial('id').primaryKey(),
        name: text('name').notNull(),
        jurisdiction: text('jurisdiction').notNull(),
        authorityCode: text('authority_code').notNull(),
        permitType: text('permit_type').notNull(),
        contactEmail: text('contact_email'),
        contactPhone: text('contact_phone'),
        officeLocation: text('office_location'),
        isActive: integer('is_active').default(1).notNull(),
        metadata: json('metadata'),
        createdAt: timestamp('created_at').defaultNow().notNull(),
        updatedAt: timestamp('updated_at').defaultNow().notNull(),
    },
    (table) => ({
        authorityCodeIdx: uniqueIndex('permit_authorities_code_idx').on(table.authorityCode),
        jurisdictionIdx: index('permit_authorities_jurisdiction_idx').on(table.jurisdiction),
        permitTypeIdx: index('permit_authorities_type_idx').on(table.permitType),
    })
);

export const feudalWaypoints = pgTable(
    'feudal_waypoints',
    {
        id: serial('id').primaryKey(),
        waypointCode: text('waypoint_code').notNull(),
        name: text('name').notNull(),
        territory: text('territory').notNull(),
        waypointType: text('waypoint_type').notNull(),
        latitude: decimal('latitude', { precision: 10, scale: 6 }),
        longitude: decimal('longitude', { precision: 10, scale: 6 }),
        tollCurrency: text('toll_currency'),
        tollAmount: decimal('toll_amount', { precision: 12, scale: 2 }),
        permitAuthorityId: integer('permit_authority_id').references(() => permitAuthorities.id, {
            onDelete: 'set null',
        }),
        riskLevel: text('risk_level').default('low').notNull(),
        metadata: json('metadata'),
        createdAt: timestamp('created_at').defaultNow().notNull(),
        updatedAt: timestamp('updated_at').defaultNow().notNull(),
    },
    (table) => ({
        waypointCodeIdx: uniqueIndex('feudal_waypoints_code_idx').on(table.waypointCode),
        territoryIdx: index('feudal_waypoints_territory_idx').on(table.territory),
        authorityIdx: index('feudal_waypoints_authority_idx').on(table.permitAuthorityId),
    })
);

export const tradeRoutes = pgTable(
    'trade_routes',
    {
        id: serial('id').primaryKey(),
        routeCode: text('route_code').notNull(),
        name: text('name').notNull(),
        originWaypointId: integer('origin_waypoint_id')
            .references(() => feudalWaypoints.id, { onDelete: 'restrict' })
            .notNull(),
        destinationWaypointId: integer('destination_waypoint_id')
            .references(() => feudalWaypoints.id, { onDelete: 'restrict' })
            .notNull(),
        expectedDurationDays: integer('expected_duration_days').notNull(),
        seasonalWindow: text('seasonal_window'),
        checkpointCount: integer('checkpoint_count').default(0).notNull(),
        activeFlag: integer('active_flag').default(1).notNull(),
        metadata: json('metadata'),
        createdAt: timestamp('created_at').defaultNow().notNull(),
        updatedAt: timestamp('updated_at').defaultNow().notNull(),
    },
    (table) => ({
        routeCodeIdx: uniqueIndex('trade_routes_code_idx').on(table.routeCode),
        originIdx: index('trade_routes_origin_idx').on(table.originWaypointId),
        destinationIdx: index('trade_routes_destination_idx').on(table.destinationWaypointId),
        activeIdx: index('trade_routes_active_idx').on(table.activeFlag),
    })
);

export const merchantCaravans = pgTable(
    'merchant_caravans',
    {
        id: serial('id').primaryKey(),
        caravanCode: text('caravan_code').notNull(),
        merchantGuild: text('merchant_guild').notNull(),
        primaryCommodity: text('primary_commodity').notNull(),
        caravanMaster: text('caravan_master').notNull(),
        routeId: integer('route_id').references(() => tradeRoutes.id, { onDelete: 'set null' }),
        currentWaypointId: integer('current_waypoint_id').references(() => feudalWaypoints.id, {
            onDelete: 'set null',
        }),
        totalWagons: integer('total_wagons').default(1).notNull(),
        guardCount: integer('guard_count').default(0).notNull(),
        status: text('status').default('assembled').notNull(),
        departedAt: timestamp('departed_at'),
        expectedArrivalAt: timestamp('expected_arrival_at'),
        metadata: json('metadata'),
        createdAt: timestamp('created_at').defaultNow().notNull(),
        updatedAt: timestamp('updated_at').defaultNow().notNull(),
    },
    (table) => ({
        caravanCodeIdx: uniqueIndex('merchant_caravans_code_idx').on(table.caravanCode),
        routeIdx: index('merchant_caravans_route_idx').on(table.routeId),
        waypointIdx: index('merchant_caravans_waypoint_idx').on(table.currentWaypointId),
        statusIdx: index('merchant_caravans_status_idx').on(table.status),
    })
);

export const pilgrimageItineraries = pgTable(
    'pilgrimage_itineraries',
    {
        id: serial('id').primaryKey(),
        itineraryCode: text('itinerary_code').notNull(),
        caravanId: integer('caravan_id')
            .references(() => merchantCaravans.id, { onDelete: 'cascade' })
            .notNull(),
        patronSaint: text('patron_saint'),
        destinationShrine: text('destination_shrine').notNull(),
        departureDate: timestamp('departure_date').notNull(),
        returnDate: timestamp('return_date'),
        routeNotes: text('route_notes'),
        status: text('status').default('draft').notNull(),
        metadata: json('metadata'),
        createdAt: timestamp('created_at').defaultNow().notNull(),
        updatedAt: timestamp('updated_at').defaultNow().notNull(),
    },
    (table) => ({
        itineraryCodeIdx: uniqueIndex('pilgrimage_itineraries_code_idx').on(table.itineraryCode),
        caravanIdx: index('pilgrimage_itineraries_caravan_idx').on(table.caravanId),
        departureIdx: index('pilgrimage_itineraries_departure_idx').on(table.departureDate),
    })
);

export const seasonalHazards = pgTable(
    'seasonal_hazards',
    {
        id: serial('id').primaryKey(),
        routeId: integer('route_id')
            .references(() => tradeRoutes.id, { onDelete: 'cascade' })
            .notNull(),
        hazardType: text('hazard_type').notNull(),
        severity: integer('severity').default(1).notNull(),
        startsOn: timestamp('starts_on').notNull(),
        endsOn: timestamp('ends_on').notNull(),
        mitigationProtocol: text('mitigation_protocol'),
        isActive: integer('is_active').default(1).notNull(),
        metadata: json('metadata'),
        createdAt: timestamp('created_at').defaultNow().notNull(),
        updatedAt: timestamp('updated_at').defaultNow().notNull(),
    },
    (table) => ({
        routeIdx: index('seasonal_hazards_route_idx').on(table.routeId),
        periodIdx: index('seasonal_hazards_period_idx').on(table.startsOn, table.endsOn),
        activeIdx: index('seasonal_hazards_active_idx').on(table.isActive),
    })
);

export const currencyExchanges = pgTable(
    'currency_exchanges',
    {
        id: serial('id').primaryKey(),
        waypointId: integer('waypoint_id')
            .references(() => feudalWaypoints.id, { onDelete: 'cascade' })
            .notNull(),
        baseCurrency: varchar('base_currency', { length: 3 }).notNull(),
        quoteCurrency: varchar('quote_currency', { length: 3 }).notNull(),
        rateValue: decimal('rate_value', { precision: 14, scale: 6 }).notNull(),
        spreadBps: integer('spread_bps').default(0).notNull(),
        validFrom: timestamp('valid_from').defaultNow().notNull(),
        validTo: timestamp('valid_to'),
        sourceLedger: text('source_ledger'),
        createdAt: timestamp('created_at').defaultNow().notNull(),
        updatedAt: timestamp('updated_at').defaultNow().notNull(),
    },
    (table) => ({
        waypointIdx: index('currency_exchanges_waypoint_idx').on(table.waypointId),
        pairIdx: index('currency_exchanges_pair_idx').on(table.baseCurrency, table.quoteCurrency),
        validFromIdx: index('currency_exchanges_valid_from_idx').on(table.validFrom),
    })
);

export const supplyChains = pgTable(
    'supply_chains',
    {
        id: serial('id').primaryKey(),
        chainCode: text('chain_code').notNull(),
        caravanId: integer('caravan_id')
            .references(() => merchantCaravans.id, { onDelete: 'cascade' })
            .notNull(),
        routeId: integer('route_id').references(() => tradeRoutes.id, { onDelete: 'set null' }),
        supplierName: text('supplier_name').notNull(),
        supplyCategory: text('supply_category').notNull(),
        quantityUnits: integer('quantity_units').default(0).notNull(),
        unitCostAmount: decimal('unit_cost_amount', { precision: 12, scale: 2 }),
        currencyCode: varchar('currency_code', { length: 3 }).default('DEN').notNull(),
        lastReplenishedAt: timestamp('last_replenished_at'),
        metadata: json('metadata'),
        createdAt: timestamp('created_at').defaultNow().notNull(),
        updatedAt: timestamp('updated_at').defaultNow().notNull(),
    },
    (table) => ({
        chainCodeIdx: uniqueIndex('supply_chains_code_idx').on(table.chainCode),
        caravanIdx: index('supply_chains_caravan_idx').on(table.caravanId),
        routeIdx: index('supply_chains_route_idx').on(table.routeId),
    })
);

export const travelerManifests = pgTable(
    'traveler_manifests',
    {
        id: serial('id').primaryKey(),
        manifestCode: text('manifest_code').notNull(),
        caravanId: integer('caravan_id')
            .references(() => merchantCaravans.id, { onDelete: 'cascade' })
            .notNull(),
        itineraryId: integer('itinerary_id').references(() => pilgrimageItineraries.id, {
            onDelete: 'set null',
        }),
        travelerName: text('traveler_name').notNull(),
        travelerRole: text('traveler_role').notNull(),
        homeFief: text('home_fief'),
        permitAuthorityId: integer('permit_authority_id').references(() => permitAuthorities.id, {
            onDelete: 'set null',
        }),
        permitNumber: text('permit_number'),
        permitIssuedAt: timestamp('permit_issued_at'),
        permitExpiresAt: timestamp('permit_expires_at'),
        medicalNotes: text('medical_notes'),
        status: text('status').default('active').notNull(),
        metadata: json('metadata'),
        createdAt: timestamp('created_at').defaultNow().notNull(),
        updatedAt: timestamp('updated_at').defaultNow().notNull(),
    },
    (table) => ({
        manifestCodeIdx: uniqueIndex('traveler_manifests_code_idx').on(table.manifestCode),
        caravanIdx: index('traveler_manifests_caravan_idx').on(table.caravanId),
        itineraryIdx: index('traveler_manifests_itinerary_idx').on(table.itineraryId),
        permitAuthorityIdx: index('traveler_manifests_authority_idx').on(table.permitAuthorityId),
        permitNumberIdx: index('traveler_manifests_permit_number_idx').on(table.permitNumber),
    })
);

export const medievalTravelAuditLog = pgTable(
    'medieval_travel_audit_log',
    {
        id: serial('id').primaryKey(),
        entityType: medicalEntityTypeEnum('entity_type').notNull(),
        entityId: integer('entity_id').notNull(),
        operation: auditOperationEnum('operation').notNull(),
        actorAdminUserId: integer('actor_admin_user_id').references(() => adminUsers.id, {
            onDelete: 'set null',
        }),
        actorEmail: text('actor_email'),
        actorRole: text('actor_role'),
        ipAddress: text('ip_address'),
        beforeState: json('before_state'),
        afterState: json('after_state'),
        stateDiff: json('state_diff'),
        sessionMetadata: json('session_metadata'),
        occurredAt: timestamp('occurred_at').defaultNow().notNull(),
        createdAt: timestamp('created_at').defaultNow().notNull(),
    },
    (table) => ({
        entityIdx: index('medieval_travel_audit_entity_idx').on(table.entityType, table.entityId),
        operationIdx: index('medieval_travel_audit_operation_idx').on(table.operation),
        actorIdx: index('medieval_travel_audit_actor_idx').on(table.actorAdminUserId),
        occurredAtIdx: index('medieval_travel_audit_occurred_idx').on(table.occurredAt),
    })
);

export const medievalTravelAuditArchive = pgTable(
    'medieval_travel_audit_archive',
    {
        id: serial('id').primaryKey(),
        sourceAuditId: integer('source_audit_id').notNull(),
        entityType: medicalEntityTypeEnum('entity_type').notNull(),
        entityId: integer('entity_id').notNull(),
        operation: auditOperationEnum('operation').notNull(),
        actorAdminUserId: integer('actor_admin_user_id').references(() => adminUsers.id, {
            onDelete: 'set null',
        }),
        actorEmail: text('actor_email'),
        actorRole: text('actor_role'),
        ipAddress: text('ip_address'),
        beforeState: json('before_state'),
        afterState: json('after_state'),
        stateDiff: json('state_diff'),
        sessionMetadata: json('session_metadata'),
        occurredAt: timestamp('occurred_at').notNull(),
        archivedAt: timestamp('archived_at').defaultNow().notNull(),
    },
    (table) => ({
        sourceAuditIdIdx: uniqueIndex('medieval_travel_audit_archive_source_idx').on(
            table.sourceAuditId
        ),
        entityIdx: index('medieval_travel_audit_archive_entity_idx').on(
            table.entityType,
            table.entityId
        ),
        occurredIdx: index('medieval_travel_audit_archive_occurred_idx').on(table.occurredAt),
        archivedIdx: index('medieval_travel_audit_archive_archived_idx').on(table.archivedAt),
    })
);

export const gdprProcessingActivities = pgTable(
    'gdpr_processing_activities',
    {
        id: serial('id').primaryKey(),
        activityName: text('activity_name').notNull(),
        purpose: text('purpose').notNull(),
        dataCategories: json('data_categories').notNull(),
        lawfulBasis: gdprLawfulBasisEnum('lawful_basis').notNull(),
        specialCategoryBasis: gdprSpecialCategoryBasisEnum('special_category_basis')
            .default('not_applicable')
            .notNull(),
        retentionPeriod: text('retention_period').notNull(),
        processorName: text('processor_name'),
        transferSafeguards: text('transfer_safeguards'),
        securityMeasures: json('security_measures').notNull(),
        dpiaRequired: integer('dpia_required').default(0).notNull(),
        dpiaCompletedAt: timestamp('dpia_completed_at'),
        dpoReviewedAt: timestamp('dpo_reviewed_at'),
        lastReviewedAt: timestamp('last_reviewed_at'),
        isActive: integer('is_active').default(1).notNull(),
        createdAt: timestamp('created_at').defaultNow().notNull(),
        updatedAt: timestamp('updated_at').defaultNow().notNull(),
    },
    (table) => ({
        activityNameIdx: uniqueIndex('gdpr_processing_activities_name_idx').on(table.activityName),
        lawfulBasisIdx: index('gdpr_processing_activities_lawful_basis_idx').on(table.lawfulBasis),
        specialBasisIdx: index('gdpr_processing_activities_special_basis_idx').on(
            table.specialCategoryBasis
        ),
        activeIdx: index('gdpr_processing_activities_active_idx').on(table.isActive),
    })
);

export const gdprDataRequests = pgTable(
    'gdpr_data_requests',
    {
        id: serial('id').primaryKey(),
        requestReference: text('request_reference').notNull(),
        requestType: gdprDataRequestTypeEnum('request_type').notNull(),
        requestStatus: gdprDataRequestStatusEnum('request_status').default('received').notNull(),
        requesterFullName: text('requester_full_name').notNull(),
        requesterEmail: text('requester_email').notNull(),
        requesterPhone: text('requester_phone'),
        requesterCountry: text('requester_country'),
        preferredLocale: varchar('preferred_locale', { length: 8 }),
        requestDetails: text('request_details'),
        legalNotes: text('legal_notes'),
        verificationToken: text('verification_token'),
        verificationCompletedAt: timestamp('verification_completed_at'),
        resolvedAt: timestamp('resolved_at'),
        dueAt: timestamp('due_at'),
        assignedToAdminUserId: integer('assigned_to_admin_user_id').references(
            () => adminUsers.id,
            {
                onDelete: 'set null',
            }
        ),
        createdAt: timestamp('created_at').defaultNow().notNull(),
        updatedAt: timestamp('updated_at').defaultNow().notNull(),
    },
    (table) => ({
        requestReferenceIdx: uniqueIndex('gdpr_data_requests_reference_idx').on(
            table.requestReference
        ),
        requesterEmailIdx: index('gdpr_data_requests_requester_email_idx').on(table.requesterEmail),
        requestTypeIdx: index('gdpr_data_requests_request_type_idx').on(table.requestType),
        requestStatusIdx: index('gdpr_data_requests_request_status_idx').on(table.requestStatus),
        dueAtIdx: index('gdpr_data_requests_due_at_idx').on(table.dueAt),
    })
);

// Relations
export const staffRelations = relations(staff, ({ many }) => ({
    news: many(news),
    staffProcedures: many(staffProcedures),
    bookings: many(bookings),
    patientBookings: many(patientBookings),
    blockedTimes: many(staffBlockedTimes),
    calendar: many(staffCalendar),
    doctorProcedurePrices: many(doctorProcedurePrices),
    priceCatalogDoctorOverrides: many(priceCatalogDoctorOverrides),
    priceCatalogEntryStaff: many(priceCatalogEntryStaff),
    staffLocations: many(staffLocations),
    doctorProcedureLandingPages: many(doctorProcedureLandingPages),
    founderPhotos: many(founderPhotos),
}));

export const newsRelations = relations(news, ({ one }) => ({
    author: one(staff, {
        fields: [news.authorId],
        references: [staff.id],
    }),
}));

export const servicesRelations = relations(services, ({ many }) => ({
    procedures: many(procedures),
    bookings: many(bookings),
}));

export const patientContentRelations = relations(patientContent, ({ one }) => ({
    reviewer: one(staff, {
        fields: [patientContent.medicallyReviewedBy],
        references: [staff.id],
    }),
}));

export const proceduresRelations = relations(procedures, ({ one, many }) => ({
    service: one(services, {
        fields: [procedures.serviceId],
        references: [services.id],
    }),
    procedureCategory: one(procedureCategories, {
        fields: [procedures.categoryId],
        references: [procedureCategories.id],
    }),
    staffProcedures: many(staffProcedures),
    doctorProcedurePrices: many(doctorProcedurePrices),
    priceCatalogEntries: many(priceCatalogEntries),
    priceCatalogDoctorOverrides: many(priceCatalogDoctorOverrides),
    managedProcedureNameOptions: many(priceManagerProcedureNameOptions),
    procedureSteps: many(procedureSteps),
    seoMetadata: one(procedureSeoMetadata),
    slugRedirects: many(procedureSlugRedirects),
    treatments: many(procedureTreatments),
    treatmentVersions: many(procedureTreatmentVersions),
    treatmentComments: many(procedureTreatmentComments),
    treatmentAuditLogs: many(procedureTreatmentAuditLogs),
    patientBookings: many(patientBookings),
    priceHistory: many(priceHistory),
    reviewer: one(staff, {
        fields: [procedures.medicallyReviewedBy],
        references: [staff.id],
    }),
}));

export const procedureSeoMetadataRelations = relations(procedureSeoMetadata, ({ one }) => ({
    procedure: one(procedures, {
        fields: [procedureSeoMetadata.procedureId],
        references: [procedures.id],
    }),
}));

export const procedureSlugRedirectsRelations = relations(procedureSlugRedirects, ({ one }) => ({
    procedure: one(procedures, {
        fields: [procedureSlugRedirects.procedureId],
        references: [procedures.id],
    }),
}));

export const procedureStepsRelations = relations(procedureSteps, ({ one }) => ({
    procedure: one(procedures, {
        fields: [procedureSteps.procedureId],
        references: [procedures.id],
    }),
    image: one(images, {
        fields: [procedureSteps.imageId],
        references: [images.id],
    }),
}));

export const procedureTreatmentsRelations = relations(procedureTreatments, ({ one, many }) => ({
    procedure: one(procedures, {
        fields: [procedureTreatments.procedureId],
        references: [procedures.id],
    }),
    approvedByUser: one(adminUsers, {
        fields: [procedureTreatments.approvedBy],
        references: [adminUsers.id],
    }),
    createdByUser: one(adminUsers, {
        fields: [procedureTreatments.createdBy],
        references: [adminUsers.id],
    }),
    updatedByUser: one(adminUsers, {
        fields: [procedureTreatments.updatedBy],
        references: [adminUsers.id],
    }),
    versions: many(procedureTreatmentVersions),
    comments: many(procedureTreatmentComments),
    auditLogs: many(procedureTreatmentAuditLogs),
}));

export const procedureTreatmentVersionsRelations = relations(
    procedureTreatmentVersions,
    ({ one }) => ({
        treatment: one(procedureTreatments, {
            fields: [procedureTreatmentVersions.treatmentId],
            references: [procedureTreatments.id],
        }),
        procedure: one(procedures, {
            fields: [procedureTreatmentVersions.procedureId],
            references: [procedures.id],
        }),
        createdByUser: one(adminUsers, {
            fields: [procedureTreatmentVersions.createdBy],
            references: [adminUsers.id],
        }),
    })
);

export const procedureTreatmentCommentsRelations = relations(
    procedureTreatmentComments,
    ({ one }) => ({
        treatment: one(procedureTreatments, {
            fields: [procedureTreatmentComments.treatmentId],
            references: [procedureTreatments.id],
        }),
        procedure: one(procedures, {
            fields: [procedureTreatmentComments.procedureId],
            references: [procedures.id],
        }),
        createdByUser: one(adminUsers, {
            fields: [procedureTreatmentComments.createdBy],
            references: [adminUsers.id],
        }),
        resolvedByUser: one(adminUsers, {
            fields: [procedureTreatmentComments.resolvedBy],
            references: [adminUsers.id],
        }),
    })
);

export const procedureTreatmentAuditLogsRelations = relations(
    procedureTreatmentAuditLogs,
    ({ one }) => ({
        treatment: one(procedureTreatments, {
            fields: [procedureTreatmentAuditLogs.treatmentId],
            references: [procedureTreatments.id],
        }),
        procedure: one(procedures, {
            fields: [procedureTreatmentAuditLogs.procedureId],
            references: [procedures.id],
        }),
        actor: one(adminUsers, {
            fields: [procedureTreatmentAuditLogs.actorId],
            references: [adminUsers.id],
        }),
    })
);

export const staffProceduresRelations = relations(staffProcedures, ({ one }) => ({
    staff: one(staff, {
        fields: [staffProcedures.staffId],
        references: [staff.id],
    }),
    procedure: one(procedures, {
        fields: [staffProcedures.procedureId],
        references: [procedures.id],
    }),
}));

export const bookingsRelations = relations(bookings, ({ one }) => ({
    service: one(services, {
        fields: [bookings.serviceId],
        references: [services.id],
    }),
    staff: one(staff, {
        fields: [bookings.staffId],
        references: [staff.id],
    }),
}));

export const patientsRelations = relations(patients, ({ many }) => ({
    patientBookings: many(patientBookings),
    patientCommunications: many(patientCommunications),
}));

export const patientBookingsRelations = relations(patientBookings, ({ one }) => ({
    patient: one(patients, {
        fields: [patientBookings.patientId],
        references: [patients.id],
    }),
    staff: one(staff, {
        fields: [patientBookings.staffId],
        references: [staff.id],
    }),
    procedure: one(procedures, {
        fields: [patientBookings.procedureId],
        references: [procedures.id],
    }),
}));

export const patientCommunicationsRelations = relations(patientCommunications, ({ one }) => ({
    patient: one(patients, {
        fields: [patientCommunications.patientId],
        references: [patients.id],
    }),
    sentByAdmin: one(adminUsers, {
        fields: [patientCommunications.sentBy],
        references: [adminUsers.id],
    }),
}));

export const gallerySectionsRelations = relations(gallerySections, ({ many }) => ({
    photos: many(gallerySectionPhotos),
}));

export const gallerySectionPhotosRelations = relations(gallerySectionPhotos, ({ one }) => ({
    section: one(gallerySections, {
        fields: [gallerySectionPhotos.sectionKey],
        references: [gallerySections.sectionKey],
    }),
}));

export const staffBlockedTimesRelations = relations(staffBlockedTimes, ({ one }) => ({
    staff: one(staff, {
        fields: [staffBlockedTimes.staffId],
        references: [staff.id],
    }),
}));

export const staffCalendarRelations = relations(staffCalendar, ({ one }) => ({
    staff: one(staff, {
        fields: [staffCalendar.staffId],
        references: [staff.id],
    }),
}));

export const priceHistoryRelations = relations(priceHistory, ({ one }) => ({
    procedure: one(procedures, {
        fields: [priceHistory.procedureId],
        references: [procedures.id],
    }),
    changedByAdmin: one(adminUsers, {
        fields: [priceHistory.changedBy],
        references: [adminUsers.id],
    }),
}));

export const doctorProcedurePricesRelations = relations(doctorProcedurePrices, ({ one }) => ({
    procedure: one(procedures, {
        fields: [doctorProcedurePrices.procedureId],
        references: [procedures.id],
    }),
    staff: one(staff, {
        fields: [doctorProcedurePrices.staffId],
        references: [staff.id],
    }),
}));

export const priceCatalogEntriesRelations = relations(priceCatalogEntries, ({ one, many }) => ({
    procedure: one(procedures, {
        fields: [priceCatalogEntries.procedureId],
        references: [procedures.id],
    }),
    procedureCategory: one(procedureCategories, {
        fields: [priceCatalogEntries.categoryId],
        references: [procedureCategories.id],
    }),
    subcategoryOption: one(priceManagerSubcategoryOptions, {
        fields: [priceCatalogEntries.subcategoryId],
        references: [priceManagerSubcategoryOptions.id],
    }),
    additionalFields: many(priceCatalogAdditionalFields),
    additionalCosts: many(priceCatalogAdditionalCosts),
    doctorOverrides: many(priceCatalogDoctorOverrides),
    assignedStaff: many(priceCatalogEntryStaff),
}));

export const priceCatalogAdditionalFieldsRelations = relations(
    priceCatalogAdditionalFields,
    ({ one }) => ({
        entry: one(priceCatalogEntries, {
            fields: [priceCatalogAdditionalFields.priceCatalogEntryId],
            references: [priceCatalogEntries.id],
        }),
    })
);

export const priceCatalogAdditionalCostsRelations = relations(
    priceCatalogAdditionalCosts,
    ({ one }) => ({
        entry: one(priceCatalogEntries, {
            fields: [priceCatalogAdditionalCosts.priceCatalogEntryId],
            references: [priceCatalogEntries.id],
        }),
    })
);

export const priceCatalogDoctorOverridesRelations = relations(
    priceCatalogDoctorOverrides,
    ({ one }) => ({
        entry: one(priceCatalogEntries, {
            fields: [priceCatalogDoctorOverrides.priceCatalogEntryId],
            references: [priceCatalogEntries.id],
        }),
        procedure: one(procedures, {
            fields: [priceCatalogDoctorOverrides.procedureId],
            references: [procedures.id],
        }),
        staff: one(staff, {
            fields: [priceCatalogDoctorOverrides.staffId],
            references: [staff.id],
        }),
    })
);

export const priceManagerProcedureNameOptionsRelations = relations(
    priceManagerProcedureNameOptions,
    ({ one }) => ({
        procedure: one(procedures, {
            fields: [priceManagerProcedureNameOptions.procedureId],
            references: [procedures.id],
        }),
    })
);

export const priceManagerSubcategoryOptionsRelations = relations(
    priceManagerSubcategoryOptions,
    ({ many }) => ({
        priceCatalogEntries: many(priceCatalogEntries),
    })
);

// ─── Location-Based SEO Relations ───────────────────────────────────────────────

export const locationsRelations = relations(locations, ({ many }) => ({
    contentLocations: many(contentLocations),
    locationFaqs: many(locationFaqs),
    locationTestimonials: many(locationTestimonials),
    staffLocations: many(staffLocations),
    doctorProcedureLandingPages: many(doctorProcedureLandingPages),
    aiContentQueue: many(aiContentQueue),
    indexationStatus: many(indexationStatus),
}));

export const staffLocationsRelations = relations(staffLocations, ({ one }) => ({
    staff: one(staff, {
        fields: [staffLocations.staffId],
        references: [staff.id],
    }),
    location: one(locations, {
        fields: [staffLocations.locationId],
        references: [locations.id],
    }),
}));

export const contentLocationsRelations = relations(contentLocations, ({ one }) => ({
    location: one(locations, {
        fields: [contentLocations.locationId],
        references: [locations.id],
    }),
    reviewedByAdmin: one(adminUsers, {
        fields: [contentLocations.aiReviewedBy],
        references: [adminUsers.id],
    }),
}));

export const locationFaqsRelations = relations(locationFaqs, ({ one }) => ({
    location: one(locations, {
        fields: [locationFaqs.locationId],
        references: [locations.id],
    }),
    reviewer: one(adminUsers, {
        fields: [locationFaqs.reviewedBy],
        references: [adminUsers.id],
    }),
}));

export const locationTestimonialsRelations = relations(locationTestimonials, ({ one }) => ({
    location: one(locations, {
        fields: [locationTestimonials.locationId],
        references: [locations.id],
    }),
    procedure: one(procedures, {
        fields: [locationTestimonials.procedureId],
        references: [procedures.id],
    }),
    verifier: one(adminUsers, {
        fields: [locationTestimonials.verifiedBy],
        references: [adminUsers.id],
    }),
}));

export const aiContentQueueRelations = relations(aiContentQueue, ({ one }) => ({
    location: one(locations, {
        fields: [aiContentQueue.locationId],
        references: [locations.id],
    }),
    reviewer: one(adminUsers, {
        fields: [aiContentQueue.reviewedBy],
        references: [adminUsers.id],
    }),
}));

export const doctorProcedureLandingPagesRelations = relations(
    doctorProcedureLandingPages,
    ({ one }) => ({
        staff: one(staff, {
            fields: [doctorProcedureLandingPages.staffId],
            references: [staff.id],
        }),
        procedure: one(procedures, {
            fields: [doctorProcedureLandingPages.procedureId],
            references: [procedures.id],
        }),
        location: one(locations, {
            fields: [doctorProcedureLandingPages.locationId],
            references: [locations.id],
        }),
        aiReviewer: one(adminUsers, {
            fields: [doctorProcedureLandingPages.aiReviewedBy],
            references: [adminUsers.id],
        }),
    })
);

export const localSeoManualSelectionQueueRelations = relations(
    localSeoManualSelectionQueue,
    ({ one }) => ({
        staff: one(staff, {
            fields: [localSeoManualSelectionQueue.staffId],
            references: [staff.id],
        }),
        procedure: one(procedures, {
            fields: [localSeoManualSelectionQueue.procedureId],
            references: [procedures.id],
        }),
        location: one(locations, {
            fields: [localSeoManualSelectionQueue.locationId],
            references: [locations.id],
        }),
        selectedByAdmin: one(adminUsers, {
            fields: [localSeoManualSelectionQueue.selectedBy],
            references: [adminUsers.id],
        }),
        generatedContentLocation: one(contentLocations, {
            fields: [localSeoManualSelectionQueue.generatedContentLocationId],
            references: [contentLocations.id],
        }),
        generatedDplp: one(doctorProcedureLandingPages, {
            fields: [localSeoManualSelectionQueue.generatedDplpId],
            references: [doctorProcedureLandingPages.id],
        }),
    })
);

export const indexationStatusRelations = relations(indexationStatus, ({ one }) => ({
    location: one(locations, {
        fields: [indexationStatus.locationId],
        references: [locations.id],
    }),
}));

// ─── Triangle Relations: Procedure Categories + Price Catalog Entry Staff ─────

export const procedureCategoriesRelations = relations(procedureCategories, ({ many }) => ({
    procedures: many(procedures),
    priceCatalogEntries: many(priceCatalogEntries),
}));

export const priceCatalogEntryStaffRelations = relations(priceCatalogEntryStaff, ({ one }) => ({
    entry: one(priceCatalogEntries, {
        fields: [priceCatalogEntryStaff.priceCatalogEntryId],
        references: [priceCatalogEntries.id],
    }),
    staff: one(staff, {
        fields: [priceCatalogEntryStaff.staffId],
        references: [staff.id],
    }),
}));

// ─── Founder Photos ──────────────────────────────────────────────────────────

export const founderPhotos = pgTable(
    'founder_photos',
    {
        id: serial('id').primaryKey(),
        staffId: integer('staff_id').references(() => staff.id, { onDelete: 'set null' }),
        displayName: text('display_name'),
        displayTitle: text('display_title'),
        filename: text('filename'),
        url: text('url').notNull(),
        thumbnailUrl: text('thumbnail_url'),
        originalName: text('original_name'),
        originalUrl: text('original_url'),
        webpUrl: text('webp_url'),
        avifUrl: text('avif_url'),
        storageFolder: text('storage_folder'),
        altText: text('alt_text'),
        caption: text('caption'),
        orderIndex: integer('order_index').default(0).notNull(),
        isFeatured: integer('is_featured').default(0).notNull(),
        isActive: integer('is_active').default(1).notNull(),
        size: integer('size'),
        mimeType: text('mime_type'),
        width: integer('width'),
        height: integer('height'),
        createdAt: timestamp('created_at').defaultNow().notNull(),
        updatedAt: timestamp('updated_at').defaultNow().notNull(),
    },
    (table) => ({
        staffIdx: index('founder_photos_staff_idx').on(table.staffId),
        orderIdx: index('founder_photos_order_idx').on(table.orderIndex),
        activeIdx: index('founder_photos_active_idx').on(table.isActive),
        featuredIdx: index('founder_photos_featured_idx').on(table.isFeatured),
    })
);

export const founderPhotosRelations = relations(founderPhotos, ({ one }) => ({
    staff: one(staff, {
        fields: [founderPhotos.staffId],
        references: [staff.id],
    }),
}));

// ── Module Registry ───────────────────────────────────────────────────────────
//
// Centralised catalogue of all application modules (admin panel pages/sections).
// Acts as the single source of truth for navigation, permission checks, and
// the access-control mapping layer.
//

export const appModules = pgTable(
    'app_modules',
    {
        id: serial('id').primaryKey(),
        /** URL-safe identifier — used as the foreign key in role_module_access. */
        slug: text('slug').notNull(),
        /** Human-readable display name (may be localised at the UI layer). */
        label: text('label').notNull(),
        /** Optional description of what the module covers. */
        description: text('description'),
        /** Icon identifier (e.g. Lucide icon name or custom token). */
        icon: text('icon'),
        /** Next.js route path for the module's primary page. */
        route: text('route'),
        /** Controls display order in navigation / listings. */
        sortOrder: integer('sort_order').default(0).notNull(),
        /** Soft-disable a module without removing it from the registry. */
        isActive: integer('is_active').default(1).notNull(),
        createdAt: timestamp('created_at').defaultNow().notNull(),
        updatedAt: timestamp('updated_at').defaultNow().notNull(),
    },
    (table) => ({
        slugIdx: uniqueIndex('app_modules_slug_idx').on(table.slug),
        sortIdx: index('app_modules_sort_idx').on(table.sortOrder),
        activeIdx: index('app_modules_active_idx').on(table.isActive),
    })
);

/**
 * Maps a role to the set of actions it may perform on an app module.
 *
 * allowedActions stores a JSON string array:
 *   ["*"]                     — superadmin wildcard (all actions)
 *   ["read"]                  — read-only
 *   ["read","write"]          — read + write
 *   ["read","write","delete"] — full CRUD
 *   []                        — explicitly denied (no access)
 */
export const roleModuleAccess = pgTable(
    'role_module_access',
    {
        id: serial('id').primaryKey(),
        /** Role string — must match one of the values in adminUserRoleEnum. */
        role: text('role').notNull(),
        /** Foreign key referencing app_modules.slug for human-readable joins. */
        moduleSlug: text('module_slug').notNull(),
        /**
         * JSON array of permitted actions.
         * Use ["*"] for superadmin full access, or explicit strings for scoped roles.
         */
        allowedActions: json('allowed_actions').$type<string[]>().notNull().default([]),
        createdAt: timestamp('created_at').defaultNow().notNull(),
        updatedAt: timestamp('updated_at').defaultNow().notNull(),
    },
    (table) => ({
        roleModuleIdx: uniqueIndex('role_module_access_role_slug_idx').on(
            table.role,
            table.moduleSlug
        ),
        roleIdx: index('role_module_access_role_idx').on(table.role),
        slugIdx: index('role_module_access_slug_idx').on(table.moduleSlug),
    })
);

export const appModulesRelations = relations(appModules, ({ many }) => ({
    roleAccess: many(roleModuleAccess),
}));

export const roleModuleAccessRelations = relations(roleModuleAccess, ({ one }) => ({
    module: one(appModules, {
        fields: [roleModuleAccess.moduleSlug],
        references: [appModules.slug],
    }),
}));

// ─── SEO Command Center — Page-Level Overrides ──────────────────────────────────
/**
 * Per-page, per-locale SEO overrides. Authored from the superadmin-only
 * "SEO Command Center" hub. Consumed at SSR by each pillar page's
 * `generateMetadata` via `loadPageSeoOverride(pageKey, locale)` and merged
 * *over* the hardcoded fallback defined in the page file.
 *
 * A missing row (or all-null fields) means "no override" — the hardcoded
 * fallback in `page.tsx` is used verbatim. This mirrors the existing
 * `price_list_seo_config` pattern but is strongly typed and indexed instead
 * of stuffed into a single `site_settings` JSON blob.
 */
export const pageSeoOverrides = pgTable(
    'page_seo_overrides',
    {
        id: serial('id').primaryKey(),
        /** Stable key for the page (e.g. 'home', 'kontakt', 'zespol'). */
        pageKey: text('page_key').notNull(),
        /** BCP-47 language code: 'pl' | 'en' | 'de'. */
        locale: text('locale').notNull(),
        // Basic on-page
        titleTag: text('title_tag'),
        metaDescription: text('meta_description'),
        canonicalUrl: text('canonical_url'),
        h1Override: text('h1_override'),
        focusKeywords: text('focus_keywords'),
        // Indexing
        metaRobots: text('meta_robots'), // e.g. 'index, follow'
        noindex: integer('noindex').default(0).notNull(),
        // Social
        ogTitle: text('og_title'),
        ogDescription: text('og_description'),
        ogImageUrl: text('og_image_url'),
        ogImageAlt: text('og_image_alt'),
        twitterCard: text('twitter_card'),
        twitterTitle: text('twitter_title'),
        twitterDescription: text('twitter_description'),
        // Structured data + alternates
        hreflangOverrides: json('hreflang_overrides'),
        schemaMarkup: json('schema_markup'),
        breadcrumbsEnabled: integer('breadcrumbs_enabled').default(1).notNull(),
        speakableEnabled: integer('speakable_enabled').default(0).notNull(),
        ampEnabled: integer('amp_enabled').default(0).notNull(),
        schemaIds: json('schema_ids').default(sql`'[]'::json`),
        // AI/Generation tracking
        aiGenerated: integer('ai_generated').default(0).notNull(),
        aiPrompt: text('ai_prompt'),
        lastAiGeneratedAt: timestamp('last_ai_generated_at'),
        validationErrors: json('validation_errors').default(sql`'[]'::json`),
        warnings: json('warnings').default(sql`'[]'::json`),
        // Local SEO / Geographic
        geographic: json('geographic'),
        localBusiness: json('local_business'),
        // Scoring / provenance
        seoScore: integer('seo_score'),
        updatedBy: integer('updated_by'),
        createdAt: timestamp('created_at').defaultNow().notNull(),
        updatedAt: timestamp('updated_at').defaultNow().notNull(),
    },
    (table) => ({
        pageLocaleIdx: uniqueIndex('page_seo_overrides_page_locale_idx').on(
            table.pageKey,
            table.locale
        ),
        pageIdx: index('page_seo_overrides_page_idx').on(table.pageKey),
    })
);

// SEO Link Issues Table — broken internal links, soft-404s, orphan pages
export const seoLinkIssues = pgTable(
    'seo_link_issues',
    {
        id: serial('id').primaryKey(),
        sourceEntity: text('source_entity').notNull(),
        sourceId: integer('source_id').notNull(),
        sourceSlug: text('source_slug'),
        sourceTitle: text('source_title'),
        issueType: text('issue_type').notNull(),
        href: text('href'),
        httpStatus: integer('http_status'),
        isResolved: integer('is_resolved').default(0).notNull(),
        resolvedAt: timestamp('resolved_at'),
        resolvedBy: integer('resolved_by').references(() => adminUsers.id, {
            onDelete: 'set null',
        }),
        firstSeenAt: timestamp('first_seen_at').defaultNow().notNull(),
        lastSeenAt: timestamp('last_seen_at').defaultNow().notNull(),
        lastScanAt: timestamp('last_scan_at').defaultNow().notNull(),
        createdAt: timestamp('created_at').defaultNow().notNull(),
        updatedAt: timestamp('updated_at').defaultNow().notNull(),
    },
    (table) => ({
        entityIdx: index('seo_link_issues_entity_idx').on(table.sourceEntity),
        issueTypeIdx: index('seo_link_issues_issue_type_idx').on(table.issueType),
        resolvedIdx: index('seo_link_issues_resolved_idx').on(table.isResolved),
        lastScanIdx: index('seo_link_issues_last_scan_idx').on(table.lastScanAt),
    })
);

// SEO Digest Log Table — weekly digest history
export const seoDigestLog = pgTable(
    'seo_digest_log',
    {
        id: serial('id').primaryKey(),
        digestPeriodStart: timestamp('digest_period_start').notNull(),
        digestPeriodEnd: timestamp('digest_period_end').notNull(),
        totalIssues: integer('total_issues').default(0).notNull(),
        newIssues: integer('new_issues').default(0).notNull(),
        resolvedIssues: integer('resolved_issues').default(0).notNull(),
        brokenLinks: integer('broken_links').default(0).notNull(),
        soft404s: integer('soft_404s').default(0).notNull(),
        orphanPages: integer('orphan_pages').default(0).notNull(),
        topAffectedEntities: json('top_affected_entities'),
        triggeredBy: text('triggered_by').default('manual').notNull(),
        triggeredByAdminId: integer('triggered_by_admin_id').references(() => adminUsers.id, {
            onDelete: 'set null',
        }),
        createdAt: timestamp('created_at').defaultNow().notNull(),
    },
    (table) => ({
        periodIdx: index('seo_digest_log_period_idx').on(table.digestPeriodStart),
    })
);

export const seoEngineResults = pgTable(
    'seo_engine_results',
    {
        id: serial('id').primaryKey(),
        contentType: text('content_type').notNull(),
        contentId: integer('content_id').notNull(),
        oldScore: integer('old_score'),
        newScore: integer('new_score'),
        scoreDiff: decimal('score_diff', { precision: 5, scale: 2 }).$type<number | null>(),
        oldIssues: json('old_issues')
            .default(sql`'{}'::json`)
            .$type<Record<string, unknown> | null>(),
        newIssues: json('new_issues')
            .default(sql`'{}'::json`)
            .$type<Record<string, unknown> | null>(),
        divergenceDetected: boolean('divergence_detected').default(false).notNull(),
        createdAt: timestamp('created_at').defaultNow().notNull(),
    },
    (table) => ({
        contentDateIdx: index('idx_seo_results_comparison').on(table.contentType, table.createdAt),
        contentIdx: index('idx_seo_results_content').on(table.contentType, table.contentId),
        createdAtIdx: index('idx_seo_results_date').on(table.createdAt),
    })
);

// Bulk Action Log — audit trail for all committed bulk SEO operations
export const bulkActionLog = pgTable(
    'bulk_action_log',
    {
        id: serial('id').primaryKey(),
        action: text('action').notNull(),
        entity: text('entity'),
        params: json('params'),
        affectedCount: integer('affected_count').default(0).notNull(),
        dryRun: integer('dry_run').default(0).notNull(),
        changeset: json('changeset'),
        triggeredBy: integer('triggered_by').references(() => adminUsers.id, {
            onDelete: 'set null',
        }),
        approvedBy: integer('approved_by').references(() => adminUsers.id, {
            onDelete: 'set null',
        }),
        createdAt: timestamp('created_at').defaultNow().notNull(),
    },
    (table) => ({
        actionIdx: index('bulk_action_log_action_idx').on(table.action),
        triggeredIdx: index('bulk_action_log_triggered_idx').on(table.triggeredBy),
        createdIdx: index('bulk_action_log_created_idx').on(table.createdAt),
    })
);

// Bulk Pending Approvals — ops touching >50 rows require a second superadmin
export const bulkPendingApprovals = pgTable(
    'bulk_pending_approvals',
    {
        id: serial('id').primaryKey(),
        action: text('action').notNull(),
        entity: text('entity'),
        params: json('params').notNull(),
        affectedCount: integer('affected_count').default(0).notNull(),
        preview: json('preview'),
        status: text('status').default('pending').notNull(),
        requestedBy: integer('requested_by').references(() => adminUsers.id, {
            onDelete: 'set null',
        }),
        reviewedBy: integer('reviewed_by').references(() => adminUsers.id, {
            onDelete: 'set null',
        }),
        reviewNote: text('review_note'),
        expiresAt: timestamp('expires_at').notNull(),
        createdAt: timestamp('created_at').defaultNow().notNull(),
        updatedAt: timestamp('updated_at').defaultNow().notNull(),
    },
    (table) => ({
        statusIdx: index('bulk_pending_approvals_status_idx').on(table.status),
        reqIdx: index('bulk_pending_approvals_req_idx').on(table.requestedBy),
        expIdx: index('bulk_pending_approvals_exp_idx').on(table.expiresAt),
    })
);

// Page Index Status Table — GSC URL Inspection cache
export const pageIndexStatus = pgTable(
    'page_index_status',
    {
        id: serial('id').primaryKey(),
        pageKey: text('page_key').notNull(),
        locale: text('locale').notNull().default('pl'),
        url: text('url').notNull(),
        indexStatus: text('index_status').notNull().default('unknown'),
        coverageState: text('coverage_state'),
        lastCrawl: timestamp('last_crawl'),
        sitemapSubmitted: integer('sitemap_submitted').default(0).notNull(),
        robotsTxtState: text('robots_txt_state'),
        googlebotBlocked: integer('googlebot_blocked').default(0).notNull(),
        pageFetchState: text('page_fetch_state'),
        crawledAs: text('crawled_as'),
        userDeclaredCanonical: text('user_declared_canonical'),
        googleSelectedCanonical: text('google_selected_canonical'),
        mobileUsability: text('mobile_usability'),
        richResults: json('rich_results'),
        enhancements: json('enhancements'),
        gscLastUpdated: timestamp('gsc_last_updated'),
        syncedAt: timestamp('synced_at').defaultNow().notNull(),
        createdAt: timestamp('created_at').defaultNow().notNull(),
        updatedAt: timestamp('updated_at').defaultNow().notNull(),
    },
    (table) => ({
        pageLocaleIdx: uniqueIndex('page_index_status_page_locale_idx').on(
            table.pageKey,
            table.locale
        ),
        statusIdx: index('page_index_status_status_idx').on(table.indexStatus),
        syncedIdx: index('page_index_status_synced_idx').on(table.syncedAt),
    })
);

// Partners Table — homepage partner logos managed via admin dashboard
export const partners = pgTable(
    'partners',
    {
        id: serial('id').primaryKey(),
        name: text('name').notNull(),
        logoUrl: text('logo_url').notNull(),
        logoAlt: text('logo_alt'),
        websiteUrl: text('website_url'),
        isActive: integer('is_active').default(1).notNull(),
        orderIndex: integer('order_index').default(0).notNull(),
        createdAt: timestamp('created_at').defaultNow().notNull(),
        updatedAt: timestamp('updated_at').defaultNow().notNull(),
    },
    (table) => ({
        activeOrderIdx: index('partners_active_order_idx').on(table.isActive, table.orderIndex),
    })
);

// ─── Local SEO Dominance Tables ──────────────────────────────────────────────

// Clinic NAP Settings — single-row table replacing hardcoded seoConfig.ts NAP
export const clinicNapSettings = pgTable('clinic_nap_settings', {
    id: serial('id').primaryKey(),
    clinicName: text('clinic_name').notNull().default('ART MEDICAL CENTER AMC'),
    legalName: text('legal_name'),
    email: text('email'),
    phonePrimary: text('phone_primary'),
    phonePrimaryFormatted: text('phone_primary_formatted'),
    phoneSecondary: text('phone_secondary'),
    phoneSecondaryFormatted: text('phone_secondary_formatted'),
    streetAddress: text('street_address'),
    addressLocality: text('address_locality'),
    addressRegion: text('address_region'),
    postalCode: text('postal_code'),
    addressCountry: text('address_country').default('PL'),
    latitude: decimal('latitude', { precision: 11, scale: 8 }),
    longitude: decimal('longitude', { precision: 11, scale: 8 }),
    openingHours: json('opening_hours'),
    priceRange: text('price_range'),
    foundingDate: text('founding_date'),
    mapUrl: text('map_url'),
    logoUrl: text('logo_url'),
    socialLinks: json('social_links'),
    gbpAccountId: text('gbp_account_id'),
    gbpLocationId: text('gbp_location_id'),
    gbpRefreshTokenEnc: text('gbp_refresh_token_enc'),
    gbpLastSyncedAt: timestamp('gbp_last_synced_at'),
    gbpSyncStatus: text('gbp_sync_status'),
    gbpNapDiff: json('gbp_nap_diff'),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
    updatedBy: integer('updated_by'),
});

// Citation Sources — directory NAP consistency tracking
export const citationSources = pgTable(
    'citation_sources',
    {
        id: serial('id').primaryKey(),
        name: text('name').notNull(),
        url: text('url').notNull(),
        category: text('category').notNull().default('general'),
        napStatus: text('nap_status').notNull().default('unchecked'),
        lastCheckedAt: timestamp('last_checked_at'),
        listedName: text('listed_name'),
        listedPhone: text('listed_phone'),
        listedAddress: text('listed_address'),
        notes: text('notes'),
        isMonitored: integer('is_monitored').notNull().default(1),
        orderIndex: integer('order_index').notNull().default(0),
        createdAt: timestamp('created_at').defaultNow().notNull(),
        updatedAt: timestamp('updated_at').defaultNow().notNull(),
    },
    (table) => ({
        urlIdx: uniqueIndex('citation_sources_url_idx').on(table.url),
        statusIdx: index('citation_sources_status_idx').on(table.napStatus),
        categoryIdx: index('citation_sources_category_idx').on(table.category),
    })
);

// Review Automation Config — single-row configuration
export const reviewAutomationConfig = pgTable('review_automation_config', {
    id: serial('id').primaryKey(),
    isEnabled: integer('is_enabled').notNull().default(0),
    delayDays: integer('delay_days').notNull().default(7),
    gbpReviewLink: text('gbp_review_link'),
    emailSubject: text('email_subject').notNull().default('Jak oceniasz wizytę w AMC?'),
    emailTemplateHtml: text('email_template_html'),
    emailTemplateText: text('email_template_text'),
    requireGdprMarketing: integer('require_gdpr_marketing').notNull().default(1),
    maxRequestsPerPatient: integer('max_requests_per_patient').notNull().default(1),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
    updatedBy: integer('updated_by'),
});

// Review Requests — post-visit review request tracking (no raw PII)
export const reviewRequests = pgTable(
    'review_requests',
    {
        id: serial('id').primaryKey(),
        bookingId: integer('booking_id'),
        patientEmailHash: text('patient_email_hash').notNull(),
        channel: text('channel').notNull().default('email'),
        status: text('status').notNull().default('pending'),
        gdprConsentConfirmed: integer('gdpr_consent_confirmed').notNull().default(0),
        sentAt: timestamp('sent_at'),
        openedAt: timestamp('opened_at'),
        completedAt: timestamp('completed_at'),
        unsubscribeToken: text('unsubscribe_token'),
        createdAt: timestamp('created_at').defaultNow().notNull(),
    },
    (table) => ({
        bookingIdx: index('review_requests_booking_idx').on(table.bookingId),
        statusIdx: index('review_requests_status_idx').on(table.status),
        hashIdx: index('review_requests_hash_idx').on(table.patientEmailHash),
        tokenIdx: uniqueIndex('review_requests_token_idx').on(table.unsubscribeToken),
    })
);

// Keyword Clusters — structured keyword management per entity/location
export const keywordClusters = pgTable(
    'keyword_clusters',
    {
        id: serial('id').primaryKey(),
        clusterName: text('cluster_name').notNull(),
        primaryKeyword: text('primary_keyword').notNull(),
        variants: json('variants')
            .$type<string[]>()
            .notNull()
            .default(sql`'[]'::json`),
        entityType: text('entity_type'),
        locationId: integer('location_id').references(() => locations.id, { onDelete: 'set null' }),
        assignedContentLocationId: integer('assigned_content_location_id').references(
            () => contentLocations.id,
            { onDelete: 'set null' }
        ),
        searchVolumeEstimate: integer('search_volume_estimate'),
        competitionLevel: text('competition_level'),
        isActive: integer('is_active').notNull().default(1),
        createdAt: timestamp('created_at').defaultNow().notNull(),
        updatedAt: timestamp('updated_at').defaultNow().notNull(),
    },
    (table) => ({
        entityIdx: index('keyword_clusters_entity_idx').on(table.entityType),
        locationIdx: index('keyword_clusters_location_idx').on(table.locationId),
        clIdx: index('keyword_clusters_cl_idx').on(table.assignedContentLocationId),
    })
);

// ============================================
// AI SEO GOVERNANCE LAYER
// ============================================

// AI Generation History — immutable audit trail for all AI content generations
export const aiGenerationHistory = pgTable(
    'ai_generation_history',
    {
        id: serial('id').primaryKey(),
        // Content reference
        entityType: contentTypeEnum('entity_type').notNull(),
        entityId: integer('entity_id').notNull(),
        // Generation metadata
        generationVersion: integer('generation_version').notNull(), // Auto-increment per entity
        promptVersion: text('prompt_version').notNull(), // e.g., "v2.1-procedure-gen"
        modelVersion: text('model_version').notNull(), // e.g., "hf:meta-llama-3.1-70b"
        // Input context
        inputPrompt: text('input_prompt').notNull(),
        inputContext: json('input_context'), // {sourceText, entityData, locationData}
        // Generated content
        generatedContent: text('generated_content').notNull(),
        generatedFields: json('generated_fields').notNull(), // {fieldName: value}
        // Trust scoring
        trustScore: integer('trust_score'), // 0-100, computed after generation
        hallucinationRiskLevel: text('hallucination_risk_level'), // 'low', 'medium', 'high', 'critical'
        hallucinationFlags: json('hallucination_flags'), // [{field, risk, reason}]
        // Processing metadata
        processingTimeMs: integer('processing_time_ms'),
        tokensUsed: integer('tokens_used'),
        temperature: decimal('temperature', { precision: 3, scale: 2 }),
        // Workflow state
        approvalStatus: text('approval_status').default('pending'), // 'pending', 'approved', 'rejected', 'needs_revision'
        medicalReviewStatus: text('medical_review_status'), // 'pending', 'approved', 'rejected'
        medicalReviewerId: integer('medical_reviewer_id').references(() => staff.id, {
            onDelete: 'set null',
        }),
        medicalReviewedAt: timestamp('medical_reviewed_at'),
        // Human approval
        approvedBy: integer('approved_by').references(() => adminUsers.id, {
            onDelete: 'set null',
        }),
        approvedAt: timestamp('approved_at'),
        approvalNotes: text('approval_notes'),
        // Rollback reference
        isActive: integer('is_active').default(1).notNull(), // 1 = current, 0 = superseded
        // Metadata
        createdAt: timestamp('created_at').defaultNow().notNull(),
    },
    (table) => ({
        entityIdx: index('ai_gen_history_entity_idx').on(table.entityType, table.entityId),
        versionIdx: index('ai_gen_history_version_idx').on(
            table.entityType,
            table.entityId,
            table.generationVersion
        ),
        approvalIdx: index('ai_gen_history_approval_idx').on(table.approvalStatus),
        medicalIdx: index('ai_gen_history_medical_idx').on(table.medicalReviewStatus),
        activeIdx: index('ai_gen_history_active_idx').on(table.isActive),
        createdIdx: index('ai_gen_history_created_idx').on(table.createdAt),
    })
);

// AI Content Diffs — tracks changes between generations for audit
export const aiContentDiffs = pgTable(
    'ai_content_diffs',
    {
        id: serial('id').primaryKey(),
        // Reference to generations being compared
        fromGenerationId: integer('from_generation_id')
            .references(() => aiGenerationHistory.id, { onDelete: 'cascade' })
            .notNull(),
        toGenerationId: integer('to_generation_id')
            .references(() => aiGenerationHistory.id, { onDelete: 'cascade' })
            .notNull(),
        // Diff summary
        fieldDiffs: json('field_diffs').notNull(), // [{field, fromValue, toValue, changeType}]
        overallChangeType: text('overall_change_type'), // 'minor', 'moderate', 'major', 'regeneration'
        changeSummary: text('change_summary'), // Human-readable summary
        // Metrics
        similarityScore: decimal('similarity_score', { precision: 5, scale: 2 }), // 0-100 text similarity
        fieldsChanged: integer('fields_changed').notNull().default(0),
        // Trigger
        diffTrigger: text('diff_trigger'), // 'human_edit', 'regeneration', 'model_update', 'rollback'
        triggeredBy: integer('triggered_by').references(() => adminUsers.id, {
            onDelete: 'set null',
        }),
        triggerReason: text('trigger_reason'),
        createdAt: timestamp('created_at').defaultNow().notNull(),
    },
    (table) => ({
        fromGenIdx: index('ai_content_diffs_from_idx').on(table.fromGenerationId),
        toGenIdx: index('ai_content_diffs_to_idx').on(table.toGenerationId),
        triggerIdx: index('ai_content_diffs_trigger_idx').on(table.diffTrigger),
    })
);

// AI Hallucination Flags — stored risk assessments for review
export const aiHallucinationFlags = pgTable(
    'ai_hallucination_flags',
    {
        id: serial('id').primaryKey(),
        generationId: integer('generation_id')
            .references(() => aiGenerationHistory.id, { onDelete: 'cascade' })
            .notNull(),
        // Risk assessment
        riskLevel: text('risk_level').notNull(), // 'low', 'medium', 'high', 'critical'
        riskScore: integer('risk_score').notNull(), // 0-100
        // Flag details
        flaggedFields: json('flagged_fields').notNull(), // [{field, riskType, description, severity}]
        // Risk factors identified
        riskFactors: json('risk_factors'), // [{factor, weight, detected}]
        // Validation status
        validationStatus: text('validation_status').default('pending'), // 'pending', 'validated', 'dismissed', 'false_positive'
        validatedBy: integer('validated_by').references(() => adminUsers.id, {
            onDelete: 'set null',
        }),
        validatedAt: timestamp('validated_at'),
        validationNotes: text('validation_notes'),
        // Resolution
        resolution: text('resolution'), // 'approved', 'revised', 'rejected'
        resolutionNotes: text('resolution_notes'),
        createdAt: timestamp('created_at').defaultNow().notNull(),
    },
    (table) => ({
        genIdx: index('ai_hallucination_flags_gen_idx').on(table.generationId),
        riskIdx: index('ai_hallucination_flags_risk_idx').on(table.riskLevel),
        statusIdx: index('ai_hallucination_flags_status_idx').on(table.validationStatus),
    })
);

// AI Approvals — human approval workflow with multi-stage sign-off
export const aiApprovals = pgTable(
    'ai_approvals',
    {
        id: serial('id').primaryKey(),
        generationId: integer('generation_id')
            .references(() => aiGenerationHistory.id, { onDelete: 'cascade' })
            .notNull(),
        // Approval stages
        stage: text('stage').notNull(), // 'content', 'medical', 'final'
        status: text('status').notNull().default('pending'), // 'pending', 'approved', 'rejected', 'changes_requested'
        // Approver info
        approverId: integer('approver_id').references(() => adminUsers.id, {
            onDelete: 'set null',
        }),
        approverRole: text('approver_role'), // 'admin', 'medical', 'quality'
        // Approval details
        decision: text('decision'), // 'approved', 'rejected', 'changes_requested'
        comments: text('comments'),
        // Timestamps
        requestedAt: timestamp('requested_at'),
        respondedAt: timestamp('responded_at'),
        // For medical review
        medicalReviewerId: integer('medical_reviewer_id').references(() => staff.id, {
            onDelete: 'set null',
        }),
        medicalCredentials: text('medical_credentials'), // e.g., "dr, plastic surgery specialist"
        // Metadata
        ipAddress: text('ip_address'),
        userAgent: text('user_agent'),
        createdAt: timestamp('created_at').defaultNow().notNull(),
    },
    (table) => ({
        genIdx: index('ai_approvals_gen_idx').on(table.generationId),
        stageIdx: index('ai_approvals_stage_idx').on(table.stage),
        statusIdx: index('ai_approvals_status_idx').on(table.status),
        approverIdx: index('ai_approvals_approver_idx').on(table.approverId),
    })
);

// AI Prompt Templates — versioned prompt management
export const aiPromptTemplates = pgTable(
    'ai_prompt_templates',
    {
        id: serial('id').primaryKey(),
        templateName: text('template_name').notNull(), // e.g., "procedure-generation-v2"
        templateVersion: text('template_version').notNull(), // e.g., "2.1.0"
        entityType: contentTypeEnum('entity_type').notNull(),
        // Prompt components
        systemPrompt: text('system_prompt').notNull(),
        userPromptTemplate: text('user_prompt_template').notNull(),
        // Configuration
        modelName: text('model_name').notNull(),
        temperature: decimal('temperature', { precision: 3, scale: 2 }).default('0.1'),
        maxTokens: integer('max_tokens').default(2048),
        // Validation rules
        validationRules: json('validation_rules'), // [{field, rule, message}]
        // Status
        isActive: integer('is_active').default(1).notNull(),
        isDefault: integer('is_default').default(0).notNull(),
        // Metadata
        description: text('description'),
        createdBy: integer('created_by').references(() => adminUsers.id, { onDelete: 'set null' }),
        createdAt: timestamp('created_at').defaultNow().notNull(),
        updatedAt: timestamp('updated_at').defaultNow().notNull(),
    },
    (table) => ({
        nameIdx: uniqueIndex('ai_prompt_templates_name_version_idx').on(
            table.templateName,
            table.templateVersion
        ),
        entityIdx: index('ai_prompt_templates_entity_idx').on(table.entityType),
        activeIdx: index('ai_prompt_templates_active_idx').on(table.isActive),
    })
);

// Relations
export const aiGenerationHistoryRelations = relations(aiGenerationHistory, ({ one, many }) => ({
    medicalReviewer: one(staff, {
        fields: [aiGenerationHistory.medicalReviewerId],
        references: [staff.id],
    }),
    approver: one(adminUsers, {
        fields: [aiGenerationHistory.approvedBy],
        references: [adminUsers.id],
    }),
    diffsFrom: many(aiContentDiffs),
    hallucinationFlags: many(aiHallucinationFlags),
    approvals: many(aiApprovals),
}));

export const aiContentDiffsRelations = relations(aiContentDiffs, ({ one }) => ({
    fromGeneration: one(aiGenerationHistory, {
        fields: [aiContentDiffs.fromGenerationId],
        references: [aiGenerationHistory.id],
    }),
    toGeneration: one(aiGenerationHistory, {
        fields: [aiContentDiffs.toGenerationId],
        references: [aiGenerationHistory.id],
    }),
    triggeredByUser: one(adminUsers, {
        fields: [aiContentDiffs.triggeredBy],
        references: [adminUsers.id],
    }),
}));

export const aiHallucinationFlagsRelations = relations(aiHallucinationFlags, ({ one }) => ({
    generation: one(aiGenerationHistory, {
        fields: [aiHallucinationFlags.generationId],
        references: [aiGenerationHistory.id],
    }),
    validator: one(adminUsers, {
        fields: [aiHallucinationFlags.validatedBy],
        references: [adminUsers.id],
    }),
}));

export const aiApprovalsRelations = relations(aiApprovals, ({ one }) => ({
    generation: one(aiGenerationHistory, {
        fields: [aiApprovals.generationId],
        references: [aiGenerationHistory.id],
    }),
    approver: one(adminUsers, {
        fields: [aiApprovals.approverId],
        references: [adminUsers.id],
    }),
    medicalReviewer: one(staff, {
        fields: [aiApprovals.medicalReviewerId],
        references: [staff.id],
    }),
}));

export const aiPromptTemplatesRelations = relations(aiPromptTemplates, ({ one }) => ({
    creator: one(adminUsers, {
        fields: [aiPromptTemplates.createdBy],
        references: [adminUsers.id],
    }),
}));

// ============================================
// INTERNAL LINK GRAPH ENGINE (Phase 6)
// ============================================

// Link Graph Nodes — Pages/content entities in the internal link graph
export const linkGraphNodes = pgTable(
    'link_graph_nodes',
    {
        id: serial('id').primaryKey(),
        entityType: text('entity_type').notNull(),
        entityId: integer('entity_id').notNull(),
        locale: text('locale').notNull().default('pl'),

        // Node metadata
        urlPath: text('url_path').notNull(),
        title: text('title'),
        metaDescription: text('meta_description'),
        contentHash: text('content_hash'),

        // SEO metrics
        authorityScore: decimal('authority_score', { precision: 5, scale: 2 }).default('0'),
        pagerankScore: decimal('pagerank_score', { precision: 8, scale: 6 }).default('0'),
        clickDepth: integer('click_depth').default(0),

        // Content analysis
        wordCount: integer('word_count').default(0),
        topicKeywords: json('topic_keywords')
            .$type<string[]>()
            .default(sql`'[]'::json`),
        semanticVector: json('semantic_vector').$type<number[]>(),

        // Status flags
        isOrphan: integer('is_orphan').default(0),
        isHub: integer('is_hub').default(0),
        isCornerstone: integer('is_cornerstone').default(0),

        // Analytics
        pageviews30d: integer('pageviews_30d').default(0),
        avgTimeOnPage: integer('avg_time_on_page').default(0),
        bounceRate: decimal('bounce_rate', { precision: 5, scale: 2 }).default('0'),

        // Timestamps
        firstSeenAt: timestamp('first_seen_at').defaultNow().notNull(),
        lastCrawledAt: timestamp('last_crawled_at'),
        lastUpdatedAt: timestamp('last_updated_at').defaultNow().notNull(),
    },
    (table) => ({
        entityIdx: uniqueIndex('link_nodes_entity_idx').on(
            table.entityType,
            table.entityId,
            table.locale
        ),
        typeIdx: index('link_nodes_type_idx').on(table.entityType),
        orphanIdx: index('link_nodes_orphan_idx').on(table.isOrphan),
        authorityIdx: index('link_nodes_authority_idx').on(table.authorityScore),
        hubIdx: index('link_nodes_hub_idx').on(table.isHub),
        cornerstoneIdx: index('link_nodes_cornerstone_idx').on(table.isCornerstone),
    })
);

// Link Graph Edges — Relationships between nodes
export const linkGraphEdges = pgTable(
    'link_graph_edges',
    {
        id: serial('id').primaryKey(),
        sourceNodeId: integer('source_node_id')
            .notNull()
            .references(() => linkGraphNodes.id, { onDelete: 'cascade' }),
        targetNodeId: integer('target_node_id')
            .notNull()
            .references(() => linkGraphNodes.id, { onDelete: 'cascade' }),

        // Link metadata
        linkType: text('link_type').notNull().default('contextual'),
        anchorText: text('anchor_text'),
        anchorTextHash: text('anchor_text_hash'),
        isOptimized: integer('is_optimized').default(0),

        // Relationship strength
        relevanceScore: decimal('relevance_score', { precision: 5, scale: 2 }).default('0'),
        clickProbability: decimal('click_probability', { precision: 5, scale: 2 }).default('0'),
        trafficValue: decimal('traffic_value', { precision: 10, scale: 2 }).default('0'),

        // Authority flow
        authorityFlow: decimal('authority_flow', { precision: 8, scale: 6 }).default('0'),

        // Status
        isActive: integer('is_active').default(1),
        isAutoGenerated: integer('is_auto_generated').default(0),
        isBroken: integer('is_broken').default(0),

        // Timestamps
        createdAt: timestamp('created_at').defaultNow().notNull(),
        lastValidatedAt: timestamp('last_validated_at'),
        lastClickedAt: timestamp('last_clicked_at'),
    },
    (table) => ({
        sourceIdx: index('link_edges_source_idx').on(table.sourceNodeId),
        targetIdx: index('link_edges_target_idx').on(table.targetNodeId),
        typeIdx: index('link_edges_type_idx').on(table.linkType),
        relevanceIdx: index('link_edges_relevance_idx').on(table.relevanceScore),
        activeIdx: index('link_edges_active_idx').on(table.isActive),
        brokenIdx: index('link_edges_broken_idx').on(table.isBroken),
        uniqueIdx: uniqueIndex('link_edges_unique_idx').on(
            table.sourceNodeId,
            table.targetNodeId,
            table.linkType
        ),
    })
);

// Content Clusters — Semantic topic groups
export const contentClusters = pgTable(
    'content_clusters',
    {
        id: serial('id').primaryKey(),
        clusterType: text('cluster_type').notNull(),

        // Cluster metadata
        name: text('name').notNull(),
        slug: text('slug').notNull().unique(),
        description: text('description'),
        locale: text('locale').notNull().default('pl'),

        // Semantic center
        topicKeywords: json('topic_keywords')
            .$type<string[]>()
            .default(sql`'[]'::json`),
        primaryKeyword: text('primary_keyword'),
        centroidVector: json('centroid_vector').$type<number[]>(),

        // Cluster metrics
        memberCount: integer('member_count').default(0),
        totalAuthority: decimal('total_authority', { precision: 10, scale: 2 }).default('0'),
        avgAuthority: decimal('avg_authority', { precision: 5, scale: 2 }).default('0'),
        internalLinkDensity: decimal('internal_link_density', { precision: 5, scale: 2 }).default(
            '0'
        ),

        // Hierarchy - self-reference declared after table creation to avoid circular type issues
        parentClusterId: integer('parent_cluster_id'),
        hierarchyLevel: integer('hierarchy_level').default(0),

        // Status
        isActive: integer('is_active').default(1),
        isAutoGenerated: integer('is_auto_generated').default(0),

        // Timestamps
        createdAt: timestamp('created_at').defaultNow().notNull(),
        updatedAt: timestamp('updated_at').defaultNow().notNull(),
    },
    (table) => ({
        typeIdx: index('clusters_type_idx').on(table.clusterType),
        localeIdx: index('clusters_locale_idx').on(table.locale),
        slugIdx: index('clusters_slug_idx').on(table.slug),
        parentIdx: index('clusters_parent_idx').on(table.parentClusterId),
        activeIdx: index('clusters_active_idx').on(table.isActive),
    })
);

// Cluster Memberships — Node to cluster relationships
export const clusterMemberships = pgTable(
    'cluster_memberships',
    {
        id: serial('id').primaryKey(),
        clusterId: integer('cluster_id')
            .notNull()
            .references(() => contentClusters.id, { onDelete: 'cascade' }),
        nodeId: integer('node_id')
            .notNull()
            .references(() => linkGraphNodes.id, { onDelete: 'cascade' }),

        // Membership metadata
        membershipType: text('membership_type').default('spoke'),

        // Relevance to cluster
        relevanceScore: decimal('relevance_score', { precision: 5, scale: 2 }).default('0'),
        semanticDistance: decimal('semantic_distance', { precision: 8, scale: 6 }).default('0'),

        // Cluster-specific metrics
        intraClusterLinks: integer('intra_cluster_links').default(0),
        clusterAuthorityContribution: decimal('cluster_authority_contribution', {
            precision: 5,
            scale: 2,
        }).default('0'),

        joinedAt: timestamp('joined_at').defaultNow().notNull(),
    },
    (table) => ({
        clusterIdx: index('cluster_members_cluster_idx').on(table.clusterId),
        nodeIdx: index('cluster_members_node_idx').on(table.nodeId),
        typeIdx: index('cluster_members_type_idx').on(table.membershipType),
        uniqueIdx: uniqueIndex('cluster_members_unique_idx').on(table.clusterId, table.nodeId),
    })
);

// Auto Link Recommendations — AI-generated internal link suggestions
export const autoLinkRecommendations = pgTable(
    'auto_link_recommendations',
    {
        id: serial('id').primaryKey(),
        sourceNodeId: integer('source_node_id')
            .notNull()
            .references(() => linkGraphNodes.id, { onDelete: 'cascade' }),
        targetNodeId: integer('target_node_id')
            .notNull()
            .references(() => linkGraphNodes.id, { onDelete: 'cascade' }),

        // Recommendation metadata
        recommendationType: text('recommendation_type').notNull(),

        // Suggestion details
        suggestedAnchorTexts: json('suggested_anchor_texts')
            .$type<string[]>()
            .default(sql`'[]'::json`),
        suggestedContext: text('suggested_context'),
        relevanceScore: decimal('relevance_score', { precision: 5, scale: 2 }).default('0'),
        expectedTrafficValue: decimal('expected_traffic_value', {
            precision: 10,
            scale: 2,
        }).default('0'),
        authorityImpact: decimal('authority_impact', { precision: 5, scale: 2 }).default('0'),

        // Status
        status: text('status').default('pending'),
        reviewedBy: integer('reviewed_by').references(() => adminUsers.id),
        reviewedAt: timestamp('reviewed_at'),
        implementationNotes: text('implementation_notes'),

        // Timestamps
        createdAt: timestamp('created_at').defaultNow().notNull(),
        expiresAt: timestamp('expires_at'),
    },
    (table) => ({
        sourceIdx: index('link_rec_source_idx').on(table.sourceNodeId),
        targetIdx: index('link_rec_target_idx').on(table.targetNodeId),
        typeIdx: index('link_rec_type_idx').on(table.recommendationType),
        statusIdx: index('link_rec_status_idx').on(table.status),
        scoreIdx: index('link_rec_score_idx').on(table.relevanceScore),
        uniqueIdx: uniqueIndex('link_rec_unique_idx').on(
            table.sourceNodeId,
            table.targetNodeId,
            table.recommendationType
        ),
    })
);

// Orphan Detection Log — Track pages without sufficient internal links
export const orphanDetectionLog = pgTable(
    'orphan_detection_log',
    {
        id: serial('id').primaryKey(),
        nodeId: integer('node_id')
            .notNull()
            .references(() => linkGraphNodes.id, { onDelete: 'cascade' }),

        // Orphan criteria
        detectionReason: text('detection_reason').notNull(),

        // Metrics at detection
        incomingLinkCount: integer('incoming_link_count').default(0),
        outgoingLinkCount: integer('outgoing_link_count').default(0),
        clickDepthAtDetection: integer('click_depth_at_detection').default(0),
        authorityScoreAtDetection: decimal('authority_score_at_detection', {
            precision: 5,
            scale: 2,
        }).default('0'),

        // Resolution
        resolvedAt: timestamp('resolved_at'),
        resolutionAction: text('resolution_action'),
        resolvedBy: integer('resolved_by').references(() => adminUsers.id),

        detectedAt: timestamp('detected_at').defaultNow().notNull(),
    },
    (table) => ({
        nodeIdx: index('orphan_log_node_idx').on(table.nodeId),
        reasonIdx: index('orphan_log_reason_idx').on(table.detectionReason),
        unresolvedIdx: index('orphan_log_unresolved_idx').on(table.resolvedAt),
    })
);

// Link Graph Computation Queue — Background processing jobs
export const linkGraphComputationQueue = pgTable(
    'link_graph_computation_queue',
    {
        id: serial('id').primaryKey(),
        computationType: text('computation_type').notNull(),

        priority: integer('priority').default(5),
        status: text('status').default('pending'),

        // Scope filtering
        entityTypeFilter: text('entity_type_filter'),
        clusterIdFilter: integer('cluster_id_filter'),
        localeFilter: text('locale_filter'),

        // Job data
        jobParams: json('job_params')
            .$type<Record<string, unknown>>()
            .default(sql`'{}'::json`),
        resultData: json('result_data')
            .$type<Record<string, unknown>>()
            .default(sql`'{}'::json`),
        errorMessage: text('error_message'),

        // Processing
        startedAt: timestamp('started_at'),
        completedAt: timestamp('completed_at'),
        processedBy: text('processed_by'),

        createdAt: timestamp('created_at').defaultNow().notNull(),
    },
    (table) => ({
        statusIdx: index('link_queue_status_idx').on(table.status),
        priorityIdx: index('link_queue_priority_idx').on(table.priority),
        pendingIdx: index('link_queue_pending_idx').on(table.status, table.priority),
    })
);

// ============================================
// LINK GRAPH RELATIONS
// ============================================

export const linkGraphNodesRelations = relations(linkGraphNodes, ({ many }) => ({
    outgoingEdges: many(linkGraphEdges, { relationName: 'sourceNode' }),
    incomingEdges: many(linkGraphEdges, { relationName: 'targetNode' }),
    clusterMemberships: many(clusterMemberships),
    orphanLogs: many(orphanDetectionLog),
}));

export const linkGraphEdgesRelations = relations(linkGraphEdges, ({ one }) => ({
    sourceNode: one(linkGraphNodes, {
        fields: [linkGraphEdges.sourceNodeId],
        references: [linkGraphNodes.id],
        relationName: 'sourceNode',
    }),
    targetNode: one(linkGraphNodes, {
        fields: [linkGraphEdges.targetNodeId],
        references: [linkGraphNodes.id],
        relationName: 'targetNode',
    }),
}));

export const contentClustersRelations = relations(contentClusters, ({ one, many }) => ({
    parentCluster: one(contentClusters, {
        fields: [contentClusters.parentClusterId],
        references: [contentClusters.id],
    }),
    childClusters: many(contentClusters),
    memberships: many(clusterMemberships),
}));

export const clusterMembershipsRelations = relations(clusterMemberships, ({ one }) => ({
    cluster: one(contentClusters, {
        fields: [clusterMemberships.clusterId],
        references: [contentClusters.id],
    }),
    node: one(linkGraphNodes, {
        fields: [clusterMemberships.nodeId],
        references: [linkGraphNodes.id],
    }),
}));

export const autoLinkRecommendationsRelations = relations(autoLinkRecommendations, ({ one }) => ({
    sourceNode: one(linkGraphNodes, {
        fields: [autoLinkRecommendations.sourceNodeId],
        references: [linkGraphNodes.id],
    }),
    targetNode: one(linkGraphNodes, {
        fields: [autoLinkRecommendations.targetNodeId],
        references: [linkGraphNodes.id],
    }),
    reviewer: one(adminUsers, {
        fields: [autoLinkRecommendations.reviewedBy],
        references: [adminUsers.id],
    }),
}));

export const orphanDetectionLogRelations = relations(orphanDetectionLog, ({ one }) => ({
    node: one(linkGraphNodes, {
        fields: [orphanDetectionLog.nodeId],
        references: [linkGraphNodes.id],
    }),
    resolver: one(adminUsers, {
        fields: [orphanDetectionLog.resolvedBy],
        references: [adminUsers.id],
    }),
}));

// ============================================
// SEO COMMAND CENTER V3 - UNIFIED SCHEMA & HREFLANG
// ============================================

// JSON-LD Schema Registry Table
// Self-reference handled via forward declaration to avoid circular type inference
const jsonLdSchemaColumns = {
    id: serial('id').primaryKey(),
    pageKey: text('page_key').notNull(),
    locale: text('locale').notNull().default('pl'),
    schemaType: text('schema_type').notNull(),
    name: text('name').notNull(),
    jsonLd: json('json_ld')
        .notNull()
        .default(sql`'{}'::json`),
    rawJson: text('raw_json').notNull().default(''),
    isActive: integer('is_active').notNull().default(1),
    priority: integer('priority').notNull().default(0),
    autoGenerate: integer('auto_generate').notNull().default(0),
    aiGenerated: integer('ai_generated').notNull().default(0),
    validated: integer('validated').notNull().default(0),
    validationErrors: json('validation_errors'),
    parentSchemaId: integer('parent_schema_id'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
    updatedBy: integer('updated_by').references(() => adminUsers.id, { onDelete: 'set null' }),
};

export const jsonLdSchemas = pgTable('json_ld_schemas', jsonLdSchemaColumns, (table) => ({
    pageKeyIdx: index('json_ld_schemas_page_key_idx').on(table.pageKey),
    localeIdx: index('json_ld_schemas_locale_idx').on(table.locale),
    pageLocaleIdx: index('json_ld_schemas_page_locale_idx').on(table.pageKey, table.locale),
    typeIdx: index('json_ld_schemas_type_idx').on(table.schemaType),
    activeIdx: index('json_ld_schemas_active_idx').on(table.isActive),
    uniquePageLocaleName: uniqueIndex('json_ld_schemas_page_locale_name_idx').on(
        table.pageKey,
        table.locale,
        table.name
    ),
    parentRefIdx: index('json_ld_schemas_parent_idx').on(table.parentSchemaId),
    // Self-referencing FK constraint applied via DB migration
}));

// Hreflang Configuration Table
export const hreflangConfigs = pgTable(
    'hreflang_configs',
    {
        id: serial('id').primaryKey(),
        pageKey: text('page_key').notNull(),
        locale: text('locale').notNull().default('pl'),
        url: text('url').notNull(),
        isCanonical: integer('is_canonical').notNull().default(0),
        isXDefault: integer('is_x_default').notNull().default(0),
        alternateLocales: json('alternate_locales')
            .notNull()
            .default(sql`'[]'::json`),
        overrides: json('overrides').default(sql`'{}'::json`),
        autoGenerated: integer('auto_generated').notNull().default(0),
        validated: integer('validated').notNull().default(0),
        lastValidatedAt: timestamp('last_validated_at'),
        createdAt: timestamp('created_at').defaultNow().notNull(),
        updatedAt: timestamp('updated_at').defaultNow().notNull(),
    },
    (table) => ({
        pageKeyIdx: index('hreflang_configs_page_key_idx').on(table.pageKey),
        localeIdx: index('hreflang_configs_locale_idx').on(table.locale),
        uniquePageLocale: uniqueIndex('hreflang_configs_page_locale_unique_idx').on(
            table.pageKey,
            table.locale
        ),
        canonicalIdx: index('hreflang_configs_canonical_idx').on(table.isCanonical),
        xdefaultIdx: index('hreflang_configs_xdefault_idx').on(table.isXDefault),
    })
);

// SEO Operation Log Table
export const seoOperationLog = pgTable(
    'seo_operation_log',
    {
        id: serial('id').primaryKey(),
        operationType: text('operation_type').notNull(),
        entityType: text('entity_type').notNull(),
        entityId: text('entity_id'),
        pageKey: text('page_key'),
        locale: text('locale'),
        adminId: integer('admin_id').references(() => adminUsers.id, { onDelete: 'set null' }),
        adminEmail: text('admin_email'),
        oldValues: json('old_values'),
        newValues: json('new_values'),
        metadata: json('metadata'),
        status: text('status').notNull().default('success'),
        errorMessage: text('error_message'),
        createdAt: timestamp('created_at').defaultNow().notNull(),
    },
    (table) => ({
        operationTypeIdx: index('seo_operation_log_type_idx').on(table.operationType),
        entityIdx: index('seo_operation_log_entity_idx').on(table.entityType, table.entityId),
        pageKeyIdx: index('seo_operation_log_page_key_idx').on(table.pageKey),
        adminIdx: index('seo_operation_log_admin_idx').on(table.adminId),
        createdAtIdx: index('seo_operation_log_created_at_idx').on(table.createdAt),
    })
);

// Schema Template Presets Table
export const schemaTemplatePresets = pgTable(
    'schema_template_presets',
    {
        id: serial('id').primaryKey(),
        templateId: text('template_id').notNull().unique(),
        schemaType: text('schema_type').notNull(),
        name: text('name').notNull(),
        description: text('description'),
        category: text('category').notNull().default('medical'),
        properties: json('properties')
            .notNull()
            .default(sql`'[]'::json`),
        templateJson: json('template_json')
            .notNull()
            .default(sql`'{}'::json`),
        medicalGuidelines: json('medical_guidelines'),
        isBuiltin: integer('is_builtin').notNull().default(1),
        isActive: integer('is_active').notNull().default(1),
        orderIndex: integer('order_index').notNull().default(0),
        createdAt: timestamp('created_at').defaultNow().notNull(),
        updatedAt: timestamp('updated_at').defaultNow().notNull(),
    },
    (table) => ({
        typeIdx: index('schema_template_presets_type_idx').on(table.schemaType),
        categoryIdx: index('schema_template_presets_category_idx').on(table.category),
        activeIdx: index('schema_template_presets_active_idx').on(table.isActive),
    })
);

// ─── CMS Pages — Content Management for Command Center v3 ─────────────────────
/**
 * CMS Pages table for managing dynamic pages with full metadata support.
 * Integrated with SEO Command Center v3 and AI HF translation module.
 * Supports pl, en, de languages with per-locale content storage.
 */
export const cmsPages = pgTable(
    'cms_pages',
    {
        id: serial('id').primaryKey(),
        /** Unique page identifier (e.g., 'about-us', 'services-detail') */
        pageKey: text('page_key').notNull().unique(),
        /** Page type for categorization */
        pageType: text('page_type').notNull().default('content'),
        /** Parent page for hierarchy (null = root) */
        parentId: integer('parent_id').references((): AnyPgColumn => cmsPages.id, { onDelete: 'set null' }),
        /** Display order within parent */
        orderIndex: integer('order_index').default(0).notNull(),
        /** Page status */
        isPublished: integer('is_published').default(0).notNull(),
        isVisibleInNav: integer('is_visible_in_nav').default(1).notNull(),
        /** Template identifier for rendering */
        template: text('template').default('default'),
        /** Featured image URL */
        featuredImage: text('featured_image'),
        /** SEO metadata in all languages */
        metaTitlePl: text('meta_title_pl'),
        metaTitleEn: text('meta_title_en'),
        metaTitleDe: text('meta_title_de'),
        metaDescriptionPl: text('meta_description_pl'),
        metaDescriptionEn: text('meta_description_en'),
        metaDescriptionDe: text('meta_description_de'),
        metaKeywordsPl: text('meta_keywords_pl'),
        metaKeywordsEn: text('meta_keywords_en'),
        metaKeywordsDe: text('meta_keywords_de'),
        canonicalUrlPl: text('canonical_url_pl'),
        canonicalUrlEn: text('canonical_url_en'),
        canonicalUrlDe: text('canonical_url_de'),
        /** OG/Twitter metadata */
        ogTitlePl: text('og_title_pl'),
        ogTitleEn: text('og_title_en'),
        ogTitleDe: text('og_title_de'),
        ogDescriptionPl: text('og_description_pl'),
        ogDescriptionEn: text('og_description_en'),
        ogDescriptionDe: text('og_description_de'),
        ogImageUrl: text('og_image_url'),
        twitterCardPl: text('twitter_card_pl'),
        twitterCardEn: text('twitter_card_en'),
        twitterCardDe: text('twitter_card_de'),
        /** AI translation tracking */
        aiTranslatedPl: integer('ai_translated_pl').default(0).notNull(),
        aiTranslatedEn: integer('ai_translated_en').default(0).notNull(),
        aiTranslatedDe: integer('ai_translated_de').default(0).notNull(),
        aiTranslationProvider: text('ai_translation_provider').default('huggingface'),
        lastAiTranslatedAt: timestamp('last_ai_translated_at'),
        /** Schema markup configuration */
        schemaIds: json('schema_ids').default(sql`'[]'::json`),
        customSchemaMarkup: json('custom_schema_markup'),
        /** Geographic/Local SEO */
        geographic: json('geographic'),
        localBusiness: json('local_business'),
        hreflangOverrides: json('hreflang_overrides'),
        /** Settings */
        breadcrumbsEnabled: integer('breadcrumbs_enabled').default(1).notNull(),
        speakableEnabled: integer('speakable_enabled').default(0).notNull(),
        ampEnabled: integer('amp_enabled').default(0).notNull(),
        metaRobots: text('meta_robots').default('index, follow'),
        noindex: integer('noindex').default(0).notNull(),
        /** SEO scoring */
        seoScorePl: integer('seo_score_pl'),
        seoScoreEn: integer('seo_score_en'),
        seoScoreDe: integer('seo_score_de'),
        validationErrors: json('validation_errors').default(sql`'[]'::json`),
        warnings: json('warnings').default(sql`'[]'::json`),
        /** Audit fields */
        createdBy: integer('created_by').references(() => adminUsers.id, { onDelete: 'set null' }),
        updatedBy: integer('updated_by').references(() => adminUsers.id, { onDelete: 'set null' }),
        createdAt: timestamp('created_at').defaultNow().notNull(),
        updatedAt: timestamp('updated_at').defaultNow().notNull(),
        publishedAt: timestamp('published_at'),
    },
    (table) => ({
        pageKeyIdx: uniqueIndex('cms_pages_page_key_idx').on(table.pageKey),
        typeIdx: index('cms_pages_type_idx').on(table.pageType),
        parentIdx: index('cms_pages_parent_idx').on(table.parentId),
        publishedIdx: index('cms_pages_published_idx').on(table.isPublished),
        orderIdx: index('cms_pages_order_idx').on(table.orderIndex),
    })
);

// ─── Page Content Translations ─────────────────────────────────────────────────
/**
 * Per-page, per-locale content translations for CMS pages.
 * Stores actual page content (title, body, sections) in all supported languages.
 * Integrated with AI HF translation module.
 */
export const pageContentTranslations = pgTable(
    'page_content_translations',
    {
        id: serial('id').primaryKey(),
        /** Reference to cms_pages */
        pageId: integer('page_id').notNull().references(() => cmsPages.id, { onDelete: 'cascade' }),
        /** BCP-47 language code: 'pl' | 'en' | 'de' */
        locale: text('locale').notNull(),
        /** Content fields */
        pageTitle: text('page_title'),
        pageSubtitle: text('page_subtitle'),
        heroTitle: text('hero_title'),
        heroSubtitle: text('hero_subtitle'),
        heroCtaText: text('hero_cta_text'),
        heroCtaUrl: text('hero_cta_url'),
        bodyContent: text('body_content'),
        sidebarContent: text('sidebar_content'),
        footerContent: text('footer_content'),
        /** Structured sections as JSON array */
        sections: json('sections')
            .notNull()
            .default(sql`'[]'::json`),
        /** FAQ items as JSON array */
        faqItems: json('faq_items')
            .notNull()
            .default(sql`'[]'::json`),
        /** CTA blocks */
        ctaTitle: text('cta_title'),
        ctaDescription: text('cta_description'),
        ctaButtonText: text('cta_button_text'),
        ctaButtonUrl: text('cta_button_url'),
        /** Translation tracking */
        autoTranslated: integer('auto_translated').default(0).notNull(),
        humanVerified: integer('human_verified').default(0).notNull(),
        translationProvider: text('translation_provider'),
        translationConfidence: decimal('translation_confidence', { precision: 4, scale: 3 }),
        sourceLocale: text('source_locale'),
        translatedAt: timestamp('translated_at'),
        verifiedAt: timestamp('verified_at'),
        verifiedBy: integer('verified_by').references(() => adminUsers.id, { onDelete: 'set null' }),
        /** Quality metrics */
        linguisticScore: decimal('linguistic_score', { precision: 4, scale: 3 }),
        culturalScore: decimal('cultural_score', { precision: 4, scale: 3 }),
        seoScore: integer('seo_score'),
        validationStatus: text('validation_status').default('pending'),
        validationIssues: json('validation_issues')
            .notNull()
            .default(sql`'[]'::json`),
        /** Audit fields */
        createdAt: timestamp('created_at').defaultNow().notNull(),
        updatedAt: timestamp('updated_at').defaultNow().notNull(),
    },
    (table) => ({
        pageLocaleIdx: uniqueIndex('page_content_trans_page_locale_idx').on(table.pageId, table.locale),
        pageIdx: index('page_content_trans_page_idx').on(table.pageId),
        localeIdx: index('page_content_trans_locale_idx').on(table.locale),
        autoTransIdx: index('page_content_trans_auto_idx').on(table.autoTranslated),
        verifiedIdx: index('page_content_trans_verified_idx').on(table.humanVerified),
    })
);

// ─── CMS Page Revisions ──────────────────────────────────────────────────────
/**
 * Version control for CMS page content - stores snapshots before edits
 */
export const cmsPageRevisions = pgTable(
    'cms_page_revisions',
    {
        id: serial('id').primaryKey(),
        pageId: integer('page_id').notNull().references(() => cmsPages.id, { onDelete: 'cascade' }),
        revisionNumber: integer('revision_number').notNull(),
        snapshot: json('snapshot').notNull(),
        changeSummary: text('change_summary'),
        createdBy: integer('created_by').references(() => adminUsers.id, { onDelete: 'set null' }),
        createdAt: timestamp('created_at').defaultNow().notNull(),
    },
    (table) => ({
        pageRevIdx: uniqueIndex('cms_page_revisions_page_rev_idx').on(table.pageId, table.revisionNumber),
        pageIdx: index('cms_page_revisions_page_idx').on(table.pageId),
        createdIdx: index('cms_page_revisions_created_idx').on(table.createdAt),
    })
);
