import { logger } from '../../lib/client-logger';
import {
    useState,
    useEffect,
    useDeferredValue,
    useMemo,
    useCallback,
    useRef,
    lazy,
    Suspense,
} from 'react';
import Image from 'next/image';
import {
    adminApi,
    AdminApiError,
    type Procedure,
    type Staff,
    type ProcedureCategory,
} from '../../services/adminApi';
import {
    Plus,
    Edit2,
    Trash2,
    X,
    Save,
    Upload,
    Users,
    Search,
    ChevronDown,
    ChevronUp,
    ChevronRight,
    FileEdit,
    Image as ImageIcon,
    Layers,
    CheckSquare,
    Square,
    FolderX,
    AlertTriangle,
    Check,
    Film,
    GripVertical,
    Star,
} from 'lucide-react';
import {
    DndContext,
    PointerSensor,
    KeyboardSensor,
    closestCenter,
    useSensor,
    useSensors,
    type DragEndEvent,
} from '@dnd-kit/core';
import {
    SortableContext,
    useSortable,
    sortableKeyboardCoordinates,
    verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import ActionMenu from './ActionMenu';
// Heavy components — loaded lazily so the Procedures list view is not blocked
const ProcedureEditor = lazy(() => import('./ProcedureEditor'));
const TranslationTabs = lazy(() => import('../../components/admin/TranslationTabs'));
const AIFormFillButton = lazy(() => import('../../components/admin/AIFormFillButton'));
import SaveStatusBar from '../../components/admin/SaveStatusBar';
const CategoryEditor = lazy(() => import('../../components/admin/CategoryEditor'));
import ProcedureCategorySelect, {
    invalidateProcedureCategoryCache,
} from '../../components/admin/ProcedureCategorySelect';
import ProcedureNameSelect, {
    invalidateProcedureNameCache,
} from '../../components/admin/ProcedureNameSelect';
import type { SeoFormData } from '../../components/admin/ProcedureSeoFields';
const ProcedureSeoFields = lazy(() => import('../../components/admin/ProcedureSeoFields'));
const ProcedureImagePicker = lazy(() => import('../../components/admin/ProcedureImagePicker'));
import ManagedSubcategoryField from '../../components/admin/ManagedSubcategoryField';
const ProcedureDesignerModal = lazy(() => import('../../components/admin/ProcedureDesignerModal'));
const FeaturedProceduresPanel = lazy(
    () => import('../../components/admin/FeaturedProceduresPanel')
);
import { generateSeoSlug, analyzeSeo } from '../../lib/procedureSeo';
import { ADMIN_MODAL_HEADER_P6_CLASS } from '@/components/admin/sharedClasses';
import { useManagedSubcategories } from '@/hooks/useManagedSubcategories';

const CRITICAL_LOAD_TIMEOUT_MS = 15000;
const SECONDARY_LOAD_TIMEOUT_MS = 8000;

const withTimeout = async <T,>(task: Promise<T>, timeoutMs: number, label: string): Promise<T> => {
    let timeoutId: ReturnType<typeof setTimeout> | null = null;
    try {
        const timeoutPromise = new Promise<never>((_, reject) => {
            timeoutId = setTimeout(() => {
                reject(
                    new Error(`[ProceduresManager] ${label} request timed out after ${timeoutMs}ms`)
                );
            }, timeoutMs);
        });

        return await Promise.race([task, timeoutPromise]);
    } finally {
        if (timeoutId) {
            clearTimeout(timeoutId);
        }
    }
};

const ensureArray = (val: unknown): number[] => {
    const normalize = (input: unknown[]): number[] =>
        input
            .map((item) => {
                if (typeof item === 'number') return Number.isInteger(item) ? item : NaN;
                if (typeof item === 'string' && item.trim() !== '') {
                    return Number.parseInt(item, 10);
                }
                return NaN;
            })
            .filter((item) => Number.isInteger(item));

    if (Array.isArray(val)) return normalize(val);
    if (typeof val === 'string') {
        try {
            const parsed = JSON.parse(val);
            return Array.isArray(parsed) ? normalize(parsed) : [];
        } catch {
            return [];
        }
    }
    return [];
};

const normalizeOrderKey = (value: string): string => value.trim().toLocaleLowerCase('pl-PL');

const getReorderErrorMessage = (fallback: string, error: unknown): string => {
    if (!(error instanceof AdminApiError)) {
        return fallback;
    }

    if (error.status === 403 && error.code === 'AUTH_FORBIDDEN') {
        return '403 Brak uprawnień administracyjnych (AUTH_FORBIDDEN). Zaloguj się ponownie kontem admin/superadmin.';
    }

    if (error.status === 403 && error.wafAction === 'challenge') {
        return '403 WAF wymaga weryfikacji bota (challenge). Odśwież stronę i spróbuj ponownie po pełnym logowaniu.';
    }

    if (error.status === 403 && error.wafAction === 'block') {
        const scoreSuffix = typeof error.wafScore === 'number' ? ` (score=${error.wafScore})` : '';
        return `403 WAF zablokował żądanie${scoreSuffix}. Sprawdź nagłówki x-waf-action/x-waf-score w odpowiedzi API.`;
    }

    return `${fallback} (${error.message})`;
};

const getProcedureSaveErrorMessage = (error: unknown): string => {
    if (!(error instanceof AdminApiError)) {
        if (error instanceof Error && error.message.trim().length > 0) {
            return error.message;
        }
        return 'Nie udało się zapisać zabiegu';
    }

    if (error.status === 403 && error.code === 'AUTH_FORBIDDEN') {
        return 'Brak uprawnień do zapisu zabiegów. Zaloguj się kontem admin/superadmin.';
    }

    if (error.status === 403 && error.wafAction === 'challenge') {
        return 'WAF wymaga dodatkowej weryfikacji sesji. Odśwież panel i spróbuj ponownie.';
    }

    if (error.status === 403 && error.wafAction === 'block') {
        const scoreSuffix = typeof error.wafScore === 'number' ? ` (score=${error.wafScore})` : '';
        return `WAF zablokował żądanie zapisu${scoreSuffix}. Skontaktuj się z administratorem.`;
    }

    const baseMessage = error.message
        .replace(/^\d{3}\s+/u, '')
        .replace(/\s*\(request_id:[^)]+\)\s*$/iu, '')
        .trim();

    if (baseMessage.length > 0) {
        return baseMessage;
    }

    return `Błąd zapisu (${error.status})`;
};

const _mergeOrderedNames = (previous: string[], preferred: string[]): string[] => {
    const preferredByKey = new Map<string, string>();
    for (const name of preferred) {
        const key = normalizeOrderKey(name);
        if (!key || preferredByKey.has(key)) continue;
        preferredByKey.set(key, name.trim());
    }

    const merged: string[] = [];
    const seen = new Set<string>();

    for (const name of previous) {
        const key = normalizeOrderKey(name);
        const canonical = preferredByKey.get(key);
        if (!canonical || seen.has(key)) continue;
        merged.push(canonical);
        seen.add(key);
    }

    for (const name of preferred) {
        const key = normalizeOrderKey(name);
        const canonical = preferredByKey.get(key);
        if (!canonical || seen.has(key)) continue;
        merged.push(canonical);
        seen.add(key);
    }

    return merged;
};

/** Drag handle used for category / subcategory rows (whole-row reference not needed there). */
function SortableDragHandle({ id, label }: { id: string | number; label: string }) {
    const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
        id,
    });

    return (
        <button
            ref={setNodeRef}
            type="button"
            style={{
                transform: CSS.Transform.toString(transform),
                transition,
                opacity: isDragging ? 0.5 : 1,
            }}
            {...attributes}
            {...listeners}
            className="cursor-grab active:cursor-grabbing rounded-md p-1 text-[#8FA0B4] hover:bg-[#EAF1FB] hover:text-[#1D5394] transition-colors"
            aria-label={label}
            title={label}
        >
            <GripVertical size={12} />
        </button>
    );
}

/**
 * Procedure card with proper dnd-kit wiring:
 * setNodeRef + style go on the whole card so the full card area participates
 * in collision detection.  The grip button only carries listeners.
 * Mirrors the SortableEntryRow pattern from PriceEntryList.
 */
type SortableProcedureCardProps = {
    procedure: Procedure;
    selectedProcedureIds: number[];
    onOpenEditor: (id: number) => void;
    onToggleSelect: (id: number) => void;
    onToggleFeatured: (id: number) => void;
    onEdit: (procedure: Procedure) => void;
    onMediaUpload: (procedure: Procedure) => void;
    onManageStaff: (procedure: Procedure) => void;
    onDeleteConfirm: (procedure: Procedure) => void;
};

function SortableProcedureCard({
    procedure,
    selectedProcedureIds,
    onOpenEditor,
    onToggleSelect,
    onToggleFeatured,
    onEdit,
    onMediaUpload,
    onManageStaff,
    onDeleteConfirm,
}: SortableProcedureCardProps) {
    const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
        id: procedure.id,
    });

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.5 : 1,
        zIndex: isDragging ? 50 : undefined,
        position: isDragging ? ('relative' as const) : undefined,
    };

    return (
        <div
            ref={setNodeRef}
            style={style}
            className="bg-white rounded shadow-[0_1px_3px_rgba(45,65,90,0.07)] hover:shadow-[0_2px_6px_rgba(45,65,90,0.12)] transition-all border border-[#E8ECF0] group flex flex-col overflow-hidden relative"
        >
            {/* Grip handle — only attributes/listeners here, NOT setNodeRef */}
            <div className="absolute top-1 right-1 z-10">
                <button
                    type="button"
                    {...attributes}
                    {...listeners}
                    className="cursor-grab active:cursor-grabbing rounded-md p-1 text-[#8FA0B4] hover:bg-[#EAF1FB] hover:text-[#1D5394] transition-colors"
                    aria-label={`Przeciągnij aby zmienić kolejność zabiegu ${procedure.name}`}
                    title={`Przeciągnij aby zmienić kolejność zabiegu ${procedure.name}`}
                >
                    <GripVertical size={12} />
                </button>
            </div>
            {/* Selection Checkbox */}
            <div className="absolute top-1 left-1 z-10">
                <button
                    onClick={(e) => {
                        e.stopPropagation();
                        onToggleSelect(procedure.id);
                    }}
                    className="p-0.5 bg-white/90 backdrop-blur-sm rounded shadow-sm hover:bg-white transition-colors"
                >
                    {selectedProcedureIds.includes(procedure.id) ? (
                        <CheckSquare size={11} className="text-[#1D5394]" />
                    ) : (
                        <Square size={11} className="text-[#8FA0B4]" />
                    )}
                </button>
            </div>
            {/* Card Image Area — shorter aspect + denser grid ≈ 50% smaller cards */}
            <div
                onClick={() => onOpenEditor(procedure.id)}
                className="aspect-[2/1] bg-[#F0F4F8] relative overflow-hidden cursor-pointer"
            >
                {procedure.image_url ? (
                    <Image
                        src={procedure.image_url}
                        alt={procedure.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        fill
                        sizes="(max-width: 640px) 25vw, (max-width: 1024px) 16vw, 12vw"
                        unoptimized
                    />
                ) : (
                    <div className="w-full h-full flex items-center justify-center text-[#8FA0B4]">
                        <ImageIcon size={22} strokeWidth={1} />
                    </div>
                )}
                <div className="absolute top-1 right-1 flex items-center gap-1">
                    <button
                        type="button"
                        onClick={(e) => {
                            e.stopPropagation();
                            onToggleFeatured(procedure.id);
                        }}
                        className={`p-0.5 rounded transition-colors backdrop-blur-sm ${
                            procedure.is_featured
                                ? 'text-amber-500 hover:text-amber-600'
                                : 'text-white/70 hover:text-amber-400'
                        }`}
                        aria-label={
                            procedure.is_featured
                                ? `Usuń ${procedure.name} z wyróżnionych`
                                : `Wyróżnij zabieg ${procedure.name}`
                        }
                        title={procedure.is_featured ? 'Usuń z wyróżnionych' : 'Wyróżnij'}
                    >
                        <Star size={11} className={procedure.is_featured ? 'fill-amber-500' : ''} />
                    </button>
                    {procedure.is_featured && (
                        <span className="px-1 py-px text-[8px] font-medium rounded-full backdrop-blur-md bg-amber-500/10 text-amber-700 border border-amber-200 leading-none">
                            Wyróżniony
                        </span>
                    )}
                    <span
                        className={`px-1 py-px text-[8px] font-medium rounded-full backdrop-blur-md leading-none ${procedure.is_active ? 'bg-green-500/10 text-green-700 border border-green-200' : 'bg-[#F7F9FB]/80 text-[#5A6A7E] border border-[#DDE2E8]'}`}
                    >
                        {procedure.is_active ? 'Aktywny' : 'Wersja robocza'}
                    </span>
                    <ActionMenu
                        ariaLabel={`Akcje dla zabiegu ${procedure.name}`}
                        items={[
                            {
                                key: 'full-editor',
                                label: 'Pełny edytor',
                                onSelect: () => onOpenEditor(procedure.id),
                                icon: <FileEdit size={11} />,
                            },
                            {
                                key: 'quick-edit',
                                label: 'Edytuj',
                                onSelect: () => onEdit(procedure),
                                icon: <Edit2 size={11} />,
                            },
                            {
                                key: 'upload-card',
                                label: 'Media: zdjęcia i wideo',
                                onSelect: () => onMediaUpload(procedure),
                                icon: <ImageIcon size={11} />,
                            },
                            {
                                key: 'manage-staff',
                                label: 'Przypisz personel',
                                onSelect: () => onManageStaff(procedure),
                                icon: <Users size={11} />,
                            },
                            {
                                key: 'delete',
                                label: 'Usuń zabieg',
                                onSelect: () => onDeleteConfirm(procedure),
                                icon: <Trash2 size={11} />,
                                tone: 'danger',
                            },
                        ]}
                        triggerClassName="rounded bg-white/90 p-0.5 text-[#5A6A7E] shadow-sm backdrop-blur-sm hover:bg-white"
                    />
                </div>
            </div>
            {/* Card Content */}
            <div
                onClick={() => onOpenEditor(procedure.id)}
                className="p-1.5 flex-1 flex flex-col cursor-pointer"
            >
                <h4 className="font-semibold text-[11px] text-[#1A2332] mb-1 line-clamp-2 leading-snug group-hover:text-[#1D5394] transition-colors min-h-[2rem]">
                    {procedure.name}
                </h4>
                <p className="text-[10px] text-[#5A6A7E] line-clamp-2 mb-1.5 flex-1 leading-snug">
                    {procedure.description || 'Brak opisu'}
                </p>
                {(procedure.preparations ||
                    procedure.contraindications ||
                    procedure.adverse_events) && (
                    <div className="space-y-px mb-1">
                        {procedure.preparations && (
                            <p className="text-[9px] text-[#5A6A7E] line-clamp-1">
                                <span className="font-semibold">Przygotowania:</span>{' '}
                                {procedure.preparations}
                            </p>
                        )}
                        {procedure.contraindications && (
                            <p className="text-[9px] text-[#5A6A7E] line-clamp-1">
                                <span className="font-semibold">Przeciwwskazania:</span>{' '}
                                {procedure.contraindications}
                            </p>
                        )}
                        {procedure.adverse_events && (
                            <p className="text-[9px] text-[#5A6A7E] line-clamp-1">
                                <span className="font-semibold">Zdarzenia:</span>{' '}
                                {procedure.adverse_events}
                            </p>
                        )}
                    </div>
                )}
                <div className="flex items-center justify-between pt-1.5 border-t border-[#E8ECF0] mt-auto">
                    <div className="flex items-center gap-1.5 text-[9px] text-[#5A6A7E]">
                        <span className="flex items-center gap-0.5" title="Liczba kroków">
                            <Layers size={10} className="text-[#8FA0B4]" />
                            {procedure.step_count || 0} kroków
                        </span>
                    </div>
                    <button
                        type="button"
                        onClick={(event) => {
                            event.stopPropagation();
                            onMediaUpload(procedure);
                        }}
                        className="inline-flex items-center gap-0.5 rounded border border-[#DDE2E8] bg-white px-1.5 py-px text-[9px] font-medium text-[#1D5394] transition-colors duration-200 ease-in-out hover:bg-[#F4F7FA]"
                        aria-label={`Otwórz media dla zabiegu ${procedure.name}`}
                    >
                        <Film size={10} />
                        Media
                    </button>
                </div>
            </div>
        </div>
    );
}

/**
 * Encapsulates procedure-level DnD for a single subcategory group.
 * Mirrors CategoryEntriesTable from PriceEntryList — owns its own sensors
 * and DndContext so it never conflicts with the outer category / subcategory
 * DndContext instances.  The drag-end result is surfaced as plain IDs so the
 * parent can handle state without touching DragEndEvent internals.
 */
type SortableProcedureGroupProps = {
    procedures: Procedure[];
    selectedProcedureIds: number[];
    onDragEnd: (activeId: number, overId: number) => void;
    onOpenEditor: (id: number) => void;
    onToggleSelect: (id: number) => void;
    onToggleFeatured: (id: number) => void;
    onEdit: (procedure: Procedure) => void;
    onMediaUpload: (procedure: Procedure) => void;
    onManageStaff: (procedure: Procedure) => void;
    onDeleteConfirm: (procedure: Procedure) => void;
};

function SortableProcedureGroup({
    procedures,
    selectedProcedureIds,
    onDragEnd,
    onOpenEditor,
    onToggleSelect,
    onToggleFeatured,
    onEdit,
    onMediaUpload,
    onManageStaff,
    onDeleteConfirm,
}: SortableProcedureGroupProps) {
    const groupSensors = useSensors(
        useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
        useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
    );

    const handleDragEnd = (event: DragEndEvent) => {
        const { active, over } = event;
        if (over && active.id !== over.id) {
            onDragEnd(active.id as number, over.id as number);
        }
    };

    return (
        <DndContext
            sensors={groupSensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
        >
            <SortableContext
                items={procedures.map((p) => p.id)}
                strategy={verticalListSortingStrategy}
            >
                <div className="grid grid-cols-4 lg:grid-cols-6 xl:grid-cols-8 2xl:grid-cols-10 gap-1.5 sm:gap-2">
                    {procedures.map((procedure) => (
                        <SortableProcedureCard
                            key={procedure.id}
                            procedure={procedure}
                            selectedProcedureIds={selectedProcedureIds}
                            onOpenEditor={onOpenEditor}
                            onToggleSelect={onToggleSelect}
                            onToggleFeatured={onToggleFeatured}
                            onEdit={onEdit}
                            onMediaUpload={onMediaUpload}
                            onManageStaff={onManageStaff}
                            onDeleteConfirm={onDeleteConfirm}
                        />
                    ))}
                </div>
            </SortableContext>
        </DndContext>
    );
}

export default function ProceduresManager() {
    const [procedures, setProcedures] = useState<Procedure[]>([]);
    const [staff, setStaff] = useState<Staff[]>([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [showStaffModal, setShowStaffModal] = useState(false);
    const [editingProcedure] = useState<Procedure | null>(null);
    const [savedProcedureId, setSavedProcedureId] = useState<number | null>(null);
    const [selectedProcedure, setSelectedProcedure] = useState<Procedure | null>(null);
    const [searchQuery, setSearchQuery] = useState('');
    const deferredSearchQuery = useDeferredValue(searchQuery);
    const [editorView, setEditorView] = useState<{ show: boolean; procedureId?: number }>({
        show: false,
    });
    const [categoryFilter, _setCategoryFilter] = useState('');
    const [subcategoryFilter, _setSubcategoryFilter] = useState('');
    const [, setCategories] = useState<{ category: string; subcategory: string; count: number }[]>(
        []
    );
    const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set());
    const [expandedSubcategories, setExpandedSubcategories] = useState<Set<string>>(new Set());
    const [designerModal, setDesignerModal] = useState<{
        open: boolean;
        procedureId?: number;
    }>({ open: false });
    const [showFeaturedPanel, setShowFeaturedPanel] = useState(false);

    const [formData, setFormData] = useState({
        name: '',
        category: '',
        subcategory: '',
        description: '',
        requirements: '',
        preparations: '',
        contraindications: '',
        adverse_events: '',
        duration_minutes: 60,
        /** Patient-facing time line; synced to `treatment.duration` (modal / catalog). */
        procedure_duration_display: '',
        staff_ids: [] as number[],
        is_active: true,
        is_featured: false,
    });
    const [seoData, setSeoData] = useState<SeoFormData>({
        seo_title: '',
        seo_description: '',
        seo_keywords: '',
        canonical_url: '',
        og_title: '',
        og_description: '',
        og_image_alt: '',
        image_alt: '',
        schema_markup: '',
    });
    const [procedureSlug, setProcedureSlug] = useState('');
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [imagePreview, setImagePreview] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);
    const [saveStatus, setSaveStatus] = useState<{
        type: 'success' | 'error';
        message: string;
    } | null>(null);
    const [selectedStaffIds, setSelectedStaffIds] = useState<number[]>([]);
    const [selectedProcedureIds, setSelectedProcedureIds] = useState<number[]>([]);
    const [showImagePicker, setShowImagePicker] = useState(false);
    const [imagePickerContext, setImagePickerContext] = useState<'form' | 'media'>('form');
    const [showCategoryEditor, setShowCategoryEditor] = useState(false);
    const [editingCategory, setEditingCategory] = useState<ProcedureCategory | null>(null);
    const [managedCategories, setManagedCategories] = useState<ProcedureCategory[]>([]);
    const [addingProcedureName, setAddingProcedureName] = useState(false);
    const [newProcedureName, setNewProcedureName] = useState('');
    const [creatingProcedureName, setCreatingProcedureName] = useState(false);
    const [deleteConfirm, setDeleteConfirm] = useState<{
        show: boolean;
        category: string;
        subcategory?: string;
        displayName: string;
        procedureCount: number;
    } | null>(null);
    const [deletingCategory, setDeletingCategory] = useState(false);
    const [procedureDeleteConfirm, setProcedureDeleteConfirm] = useState<Procedure | null>(null);
    const [deletingProcedureId, setDeletingProcedureId] = useState<number | null>(null);
    const {
        subcategories: managedSubcategories,
        createSubcategory,
        updateSubcategory,
        deleteSubcategory,
        reorderSubcategories,
    } = useManagedSubcategories();
    const [categoryOrder, setCategoryOrder] = useState<string[]>([]);
    const [subcategoryOrder, setSubcategoryOrder] = useState<string[]>([]);
    const latestLoadRequestRef = useRef(0);
    const reorderQueueRef = useRef<Promise<void>>(Promise.resolve());

    const orderedManagedSubcategories = useMemo(
        () =>
            [...managedSubcategories]
                .filter((item) => item.name?.trim() && !item.is_deleted)
                .sort(
                    (left, right) =>
                        left.order_index - right.order_index ||
                        left.name.localeCompare(right.name, 'pl', { sensitivity: 'base' })
                ),
        [managedSubcategories]
    );

    const selectedManagedSubcategory = useMemo(() => {
        const current = formData.subcategory.trim().toLocaleLowerCase('pl-PL');
        if (!current) return null;
        return (
            orderedManagedSubcategories.find(
                (item) => item.name.trim().toLocaleLowerCase('pl-PL') === current
            ) ?? null
        );
    }, [formData.subcategory, orderedManagedSubcategories]);

    // Stable reference — never changes across renders; safe to list in useCallback deps.
    const loadData = useCallback(async () => {
        const loadRequestId = latestLoadRequestRef.current + 1;
        latestLoadRequestRef.current = loadRequestId;

        try {
            logger.debug('[ProceduresManager] Loading data...');

            // Critical path: procedures + managed categories must arrive together so
            // the categoryOrder effect never fires with an empty managedCategories list
            // (which would silently reset the display order to alphabetical before the
            // real data lands, causing the "order reverts on reload" symptom).
            const [proceduresRes, categoriesRes, managedCategoriesRes] = await Promise.all([
                withTimeout(
                    adminApi.getProcedures({ activeOnly: true }),
                    CRITICAL_LOAD_TIMEOUT_MS,
                    'procedures'
                ),
                withTimeout(
                    adminApi.getProcedureCategoryStats(),
                    CRITICAL_LOAD_TIMEOUT_MS,
                    'procedure category stats'
                ),
                withTimeout(
                    adminApi.getProcedureCategories(false),
                    CRITICAL_LOAD_TIMEOUT_MS,
                    'managed procedure categories'
                ),
            ]);
            if (latestLoadRequestRef.current !== loadRequestId) return;

            logger.log('[ProceduresManager] Procedures response:', proceduresRes);
            logger.log('[ProceduresManager] Procedures count:', proceduresRes.data?.length || 0);
            logger.log('[ProceduresManager] First procedure:', proceduresRes.data?.[0]);

            setProcedures(proceduresRes.data || []);
            setCategories(categoriesRes.data || []);
            setManagedCategories(managedCategoriesRes.data || []);

            // Expand all categories and subcategories by default as soon as procedure data lands.
            const allCategories = new Set(
                (proceduresRes.data || []).map((p) => p.category || 'Inne')
            );
            const allSubcategoryKeys = new Set(
                (proceduresRes.data || []).map(
                    (p) => `${p.category || 'Inne'}|||${p.subcategory || 'Ogólne'}`
                )
            );
            logger.log('[ProceduresManager] Categories to expand:', Array.from(allCategories));
            setExpandedCategories(allCategories);
            setExpandedSubcategories(allSubcategoryKeys);
            setLoading(false);

            // Secondary data (staff) should never block initial manager rendering.
            const [staffRes] = await Promise.allSettled([
                withTimeout(adminApi.getStaff(false), SECONDARY_LOAD_TIMEOUT_MS, 'staff'),
            ]);
            if (latestLoadRequestRef.current !== loadRequestId) return;

            if (staffRes.status === 'fulfilled') {
                setStaff(staffRes.value.data || []);
            } else {
                logger.warn('[ProceduresManager] Failed to load staff (non-blocking):', {
                    error:
                        staffRes.reason instanceof Error
                            ? staffRes.reason
                            : new Error(String(staffRes.reason)),
                });
                setStaff([]);
            }
        } catch (error) {
            if (latestLoadRequestRef.current !== loadRequestId) return;
            logger.error('[ProceduresManager] Failed to load data:', {
                error: error instanceof Error ? error : new Error(String(error)),
            });
            if (error instanceof Error) {
                logger.error('[ProceduresManager] Error details:', {
                    error,
                    message: error.message,
                    stack: error.stack,
                });
            }
            setSaveStatus({
                type: 'error',
                message: 'Nie udało się załadować listy zabiegów. Spróbuj ponownie.',
            });
            setTimeout(() => setSaveStatus(null), 4000);
        } finally {
            if (latestLoadRequestRef.current === loadRequestId) {
                setLoading(false);
            }
        }
    }, []);

    const handleToggleFeatured = useCallback(
        async (id: number) => {
            const previous = procedures;
            // Optimistic update — flip is_featured immediately
            setProcedures((prev) =>
                prev.map((p) => (p.id === id ? { ...p, is_featured: !p.is_featured } : p))
            );
            try {
                await adminApi.toggleProcedureFeatured(id);
                void loadData();
            } catch {
                // Roll back on failure
                setProcedures(previous);
                setSaveStatus({
                    type: 'error',
                    message: 'Nie udało się zmienić statusu wyróżnienia',
                });
                setTimeout(() => setSaveStatus(null), 4000);
            }
        },
        [procedures, loadData]
    );

    useEffect(() => {
        void loadData();
    }, [loadData]);

    const closeForm = () => {
        setShowForm(false);
        setSavedProcedureId(null);
        setSaveStatus(null);
    };

    const openProcedureEditor = (procedureId?: number) => {
        setDesignerModal({ open: false });
        closeForm();
        setEditorView({ show: true, procedureId });
    };

    const handleEdit = (procedure: Procedure) => {
        openProcedureEditor(procedure.id);
    };

    const handleNew = () => {
        openProcedureEditor();
    };

    const handleOptimisticDesignerChange = ({
        mode,
        procedure,
    }: {
        mode: 'create' | 'update';
        procedure: Procedure;
    }) => {
        const previous = procedures;

        if (mode === 'create') {
            setProcedures((prev) => [procedure, ...prev]);
        } else {
            setProcedures((prev) =>
                prev.map((item) => (item.id === procedure.id ? { ...item, ...procedure } : item))
            );
        }

        return () => setProcedures(previous);
    };

    const handleDesignerPersisted = (persisted: Procedure) => {
        setProcedures((prev) => {
            const hasExisting = prev.some((item) => item.id === persisted.id);

            if (hasExisting) {
                return prev.map((item) => (item.id === persisted.id ? persisted : item));
            }

            const withoutOptimistic = prev.filter(
                (item) => !(item.id < 0 && item.name.trim() === persisted.name.trim())
            );

            return [persisted, ...withoutOptimistic];
        });

        setSaveStatus({
            type: 'success',
            message: persisted.id ? 'Zabieg zapisany w nowym edytorze' : 'Zabieg utworzony',
        });
        setTimeout(() => setSaveStatus(null), 4000);
    };

    const handleManageStaff = (procedure: Procedure) => {
        setSelectedProcedure(procedure);
        setSelectedStaffIds(ensureArray(procedure.assigned_staff_ids ?? procedure.staff_ids));
        setShowStaffModal(true);
    };

    const handleSaveStaff = async () => {
        if (!selectedProcedure) return;

        try {
            await adminApi.assignStaffToProcedure(
                selectedProcedure.id,
                ensureArray(selectedStaffIds)
            );
            setShowStaffModal(false);
            void loadData();
        } catch (error) {
            logger.error('Failed to assign staff', { error });
            alert('Nie udało się przypisać personelu');
        }
    };

    const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            setImageFile(file);
            setImagePreview(URL.createObjectURL(file));
        }
    };

    const handleCreateManagedSubcategory = useCallback(
        async (name: string) => {
            const created = await createSubcategory({ name, is_visible: true });
            setFormData((prev) => ({ ...prev, subcategory: created?.name ?? name }));
        },
        [createSubcategory]
    );

    const handleEditManagedSubcategory = useCallback(
        async (id: number, name: string) => {
            const updated = await updateSubcategory(id, { name, is_visible: true });
            setFormData((prev) => ({ ...prev, subcategory: updated?.name ?? name }));
        },
        [updateSubcategory]
    );

    const handleDeleteManagedSubcategory = useCallback(
        async (id: number) => {
            await deleteSubcategory(id);
            setFormData((prev) => ({ ...prev, subcategory: '' }));
        },
        [deleteSubcategory]
    );

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);

        try {
            const data = new FormData();
            data.append('name', formData.name);
            data.append('category', formData.category);
            data.append('subcategory', formData.subcategory);
            data.append('description', formData.description);
            data.append('requirements', formData.requirements);
            data.append('preparations', formData.preparations);
            data.append('contraindications', formData.contraindications);
            data.append('adverse_events', formData.adverse_events);
            data.append('duration_minutes', String(formData.duration_minutes));
            const durationDisplay =
                formData.procedure_duration_display.trim() || `${formData.duration_minutes} min`;
            data.append(
                'treatment',
                JSON.stringify({
                    locale: 'pl' as const,
                    duration: durationDisplay,
                })
            );
            data.append('staff_ids', JSON.stringify(formData.staff_ids));
            data.append('is_active', formData.is_active ? 'true' : 'false');
            data.append('is_featured', formData.is_featured ? 'true' : 'false');

            const resolvedSlug = (procedureSlug.trim() || generateSeoSlug(formData.name)).trim();
            const generatedSlug = generateSeoSlug(formData.name).trim();
            const hasManualSlugOverride =
                Boolean(procedureSlug.trim()) && resolvedSlug !== generatedSlug;
            if (resolvedSlug) {
                data.append('slug', resolvedSlug);
                if (hasManualSlugOverride) {
                    data.append('slug_override_confirmed', 'true');
                    data.append(
                        'slug_override_reason',
                        'Manual override from ProceduresManager admin form'
                    );
                }
                if (!procedureSlug.trim()) {
                    setProcedureSlug(resolvedSlug);
                }
            }

            // SEO fields
            const seoAnalysis = analyzeSeo({
                name: formData.name,
                seoTitle: seoData.seo_title,
                seoDescription: seoData.seo_description,
                seoKeywords: seoData.seo_keywords,
                slug: procedureSlug,
                canonicalUrl: seoData.canonical_url,
                ogTitle: seoData.og_title,
                ogDescription: seoData.og_description,
                imageAlt: seoData.image_alt,
                hasImage: Boolean(imagePreview),
                description: formData.description,
            });
            data.append('seo_title', seoData.seo_title);
            data.append('seo_description', seoData.seo_description);
            data.append('seo_keywords', seoData.seo_keywords);
            data.append(
                'canonical_url',
                seoData.canonical_url || (resolvedSlug ? `/zabiegi/${resolvedSlug}` : '')
            );
            data.append('og_title', seoData.og_title);
            data.append('og_description', seoData.og_description);
            data.append('og_image_alt', seoData.og_image_alt);
            data.append('image_alt', seoData.image_alt);
            data.append('schema_markup', seoData.schema_markup);
            data.append('seo_score', String(seoAnalysis.overall.score));

            // If there's a new image file, upload it first and get the URL
            if (imageFile) {
                try {
                    const uploadResult = await adminApi.uploadImage(imageFile, 'procedure');
                    logger.debug('Procedure image upload result', { uploadResult });
                    if (uploadResult.success && uploadResult.data?.url) {
                        data.append('image_url', uploadResult.data.url);
                    } else {
                        logger.warn('Procedure image upload may have failed', { uploadResult });
                    }
                } catch (uploadError) {
                    logger.error('Procedure image upload failed', { error: uploadError });
                    // Continue without image - it's optional
                }
            } else if (imagePreview) {
                // Image selected from library (URL, not a File upload)
                data.append('image_url', imagePreview);
            }

            let savedProcedure: Procedure | null = null;

            if (editingProcedure) {
                const result = await adminApi.updateProcedure(editingProcedure.id, data);
                if (!result.success || !result.data) {
                    throw new Error(result.error || 'Nie udało się zaktualizować zabiegu');
                }
                savedProcedure = result.data;
                invalidateProcedureNameCache();
                // Optimistically update the local list so changes are visible immediately
                setProcedures((prev) =>
                    prev.map((p) => (p.id === savedProcedure!.id ? savedProcedure! : p))
                );
            } else {
                const result = await adminApi.createProcedure(data);
                if (!result.success || !result.data) {
                    throw new Error(result.error || 'Nie udało się utworzyć zabiegu');
                }
                savedProcedure = result.data;
                invalidateProcedureNameCache();
                // Add new procedure so it appears in the current list instantly
                setProcedures((prev) => [...prev, savedProcedure!]);
                // Keep form open so user can immediately add translations
                setSavedProcedureId(savedProcedure.id);
            }

            if (editingProcedure) {
                setShowForm(false);
            }
            setSaveStatus({
                type: 'success',
                message: editingProcedure
                    ? 'Zabieg zaktualizowany'
                    : 'Zabieg zapisany — dodaj tłumaczenia poniżej',
            });
            if (editingProcedure) {
                setTimeout(() => setSaveStatus(null), 4000);
            }
        } catch (error) {
            logger.error('Failed to save procedure:', {
                error: error instanceof Error ? error : new Error(String(error)),
            });
            setSaveStatus({
                type: 'error',
                message: getProcedureSaveErrorMessage(error),
            });
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (id: number) => {
        try {
            setDeletingProcedureId(id);
            const result = await adminApi.deleteProcedure(id);
            if (!result.success) {
                throw new Error(result.error || 'Nie udało się usunąć zabiegu');
            }
            invalidateProcedureNameCache();
            void loadData();
            setSaveStatus({ type: 'success', message: 'Zabieg usunięty' });
            setTimeout(() => setSaveStatus(null), 4000);
        } catch (error) {
            logger.error('Failed to delete procedure', { error });
            const errorMessage =
                error instanceof Error ? error.message : 'Nie udało się usunąć zabiegu';
            setSaveStatus({ type: 'error', message: errorMessage });
        } finally {
            setDeletingProcedureId(null);
            setProcedureDeleteConfirm(null);
        }
    };

    const handleBulkDelete = async () => {
        if (selectedProcedureIds.length === 0) return;
        // Capture before any state change so the success message is correct
        const deletedCount = selectedProcedureIds.length;
        if (!confirm(`Czy na pewno chcesz usunąć ${deletedCount} zabiegów?`)) return;

        try {
            const result = await adminApi.bulkDeleteProcedures(selectedProcedureIds);
            if (!result.success) {
                throw new Error(result.error || 'Nie udało się usunąć zabiegów');
            }
            invalidateProcedureNameCache();
            setSelectedProcedureIds([]);
            void loadData();
            setSaveStatus({
                type: 'success',
                message: `Usunięto ${deletedCount} zabiegów`,
            });
            setTimeout(() => setSaveStatus(null), 4000);
        } catch (error) {
            logger.error('Failed to bulk delete procedures', { error });
            const errorMessage =
                error instanceof Error ? error.message : 'Nie udało się usunąć zabiegów';
            setSaveStatus({ type: 'error', message: errorMessage });
        }
    };

    const handleDeleteCategory = (category: string, subcategory?: string) => {
        const displayName = subcategory ? `${category} > ${subcategory}` : category;
        // Count procedures in this category/subcategory from the current data
        const count = procedures.filter((p) => {
            if (subcategory) {
                return p.category === category && p.subcategory === subcategory;
            }
            return p.category === category;
        }).length;

        setDeleteConfirm({
            show: true,
            category,
            subcategory,
            displayName,
            procedureCount: count,
        });
    };

    const confirmDeleteCategory = async () => {
        if (!deleteConfirm) return;

        setDeletingCategory(true);
        try {
            await adminApi.deleteCategory(deleteConfirm.category, deleteConfirm.subcategory);
            setDeleteConfirm(null);
            void loadData();
            setSaveStatus({
                type: 'success',
                message: `Usunięto kategorię "${deleteConfirm.displayName}"`,
            });
            setTimeout(() => setSaveStatus(null), 4000);
        } catch (error) {
            logger.error('Failed to delete category', { error });
            const errorMessage =
                error instanceof Error ? error.message : 'Nie udało się usunąć kategorii';
            setSaveStatus({ type: 'error', message: errorMessage });
        } finally {
            setDeletingCategory(false);
        }
    };

    const handleEditCategory = (categoryName: string) => {
        const category = managedCategories.find((c) => c.name === categoryName);
        setEditingCategory(category || null);
        setShowCategoryEditor(true);
    };

    const handleNewCategory = () => {
        setEditingCategory(null);
        setShowCategoryEditor(true);
    };

    const handleCategoryEditorClose = () => {
        setShowCategoryEditor(false);
        setEditingCategory(null);
    };

    const handleCategoryEditorSave = () => {
        invalidateProcedureCategoryCache();
        void loadData();
        setSaveStatus({ type: 'success', message: 'Kategoria zapisana' });
        setTimeout(() => setSaveStatus(null), 4000);
    };

    const handleMediaUpload = (procedure: Procedure) => {
        openProcedureEditor(procedure.id);
    };

    const handleInlineCreateProcedureName = async () => {
        const trimmed = newProcedureName.trim();
        if (!trimmed) return;

        setCreatingProcedureName(true);
        try {
            await adminApi.createManagedProcedureName(trimmed);
            invalidateProcedureNameCache();
            setFormData((prev) => ({ ...prev, name: trimmed }));
            setNewProcedureName('');
            setAddingProcedureName(false);
        } catch (error) {
            logger.error('Failed to create managed procedure name', { error });
            const errorMessage =
                error instanceof Error ? error.message : 'Nie udało się dodać nazwy zabiegu';
            setSaveStatus({ type: 'error', message: errorMessage });
        } finally {
            setCreatingProcedureName(false);
        }
    };

    const handleImagePickerSelect = (imageUrl: string) => {
        if (imagePickerContext === 'form') {
            setImageFile(null);
            setImagePreview(imageUrl);
        }
        setShowImagePicker(false);
    };

    const toggleSelectProcedure = (id: number) => {
        setSelectedProcedureIds((prev) =>
            prev.includes(id) ? prev.filter((pid) => pid !== id) : [...prev, id]
        );
    };

    const toggleCategory = (category: string) => {
        setExpandedCategories((prev) => {
            const next = new Set(prev);
            if (next.has(category)) {
                next.delete(category);
            } else {
                next.add(category);
            }
            return next;
        });
    };

    const toggleSubcategory = (category: string, subcategory: string) => {
        const key = `${category}|||${subcategory}`;
        setExpandedSubcategories((prev) => {
            const next = new Set(prev);
            if (next.has(key)) {
                next.delete(key);
            } else {
                next.add(key);
            }
            return next;
        });
    };

    useEffect(() => {
        // Always apply DB order_index directly — mergeOrderedNames would preserve a stale
        // alphabetical pass that ran before managedCategories finished loading (secondary path),
        // causing the admin panel to silently ignore the saved category order on every page load.
        const managedNames = [...managedCategories]
            .filter((item) => item.name?.trim())
            .sort(
                (left, right) =>
                    left.order_index - right.order_index ||
                    left.name.localeCompare(right.name, 'pl', { sensitivity: 'base' })
            )
            .map((item) => item.name.trim());
        const existing = new Set(managedNames.map((name) => name.toLocaleLowerCase('pl-PL')));
        const fromProcedures = Array.from(
            new Set(
                procedures
                    .map((procedure) => procedure.category?.trim())
                    .filter((name): name is string => Boolean(name))
                    .filter((name) => !existing.has(name.toLocaleLowerCase('pl-PL')))
            )
        ).sort((a, b) => a.localeCompare(b, 'pl', { sensitivity: 'base' }));
        setCategoryOrder([...managedNames, ...fromProcedures]);
    }, [managedCategories, procedures]);

    useEffect(() => {
        // Same rationale: always rebuild subcategory order from the DB-sourced managed list.
        const ordered = orderedManagedSubcategories.map((item) => item.name.trim());
        const managedSet = new Set(ordered.map((name) => name.toLocaleLowerCase('pl-PL')));
        const fromProcedures = Array.from(
            new Set(
                procedures
                    .map((procedure) => procedure.subcategory?.trim())
                    .filter((name): name is string => Boolean(name))
                    .filter((name) => !managedSet.has(name.toLocaleLowerCase('pl-PL')))
            )
        ).sort((a, b) => a.localeCompare(b, 'pl', { sensitivity: 'base' }));
        const extra = fromProcedures.filter(
            (name) => normalizeOrderKey(name) !== normalizeOrderKey('Ogólne')
        );
        // Only prepend 'Ogólne' when it is not already present as a managed subcategory.
        // If it is managed it already appears in `ordered` at its saved position; prepending
        // again would produce a duplicate DnD item whose ID appears twice in the reorder
        // payload, causing the API to throw "Subcategory order contains duplicates".
        const ogolneIsManaged = managedSet.has(normalizeOrderKey('Ogólne'));
        setSubcategoryOrder([...(ogolneIsManaged ? [] : ['Ogólne']), ...ordered, ...extra]);
    }, [orderedManagedSubcategories, procedures]);

    const handleCategoryDragEnd = useCallback(
        async (event: DragEndEvent) => {
            const { active, over } = event;
            if (!over || active.id === over.id) return;

            const oldIndex = categoryOrder.indexOf(String(active.id));
            const newIndex = categoryOrder.indexOf(String(over.id));
            if (oldIndex === -1 || newIndex === -1) return;

            // Optimistic update — immediately reflects in UI
            const next = [...categoryOrder];
            const [moved] = next.splice(oldIndex, 1);
            next.splice(newIndex, 0, moved);
            setCategoryOrder(next);

            const managedMap = new Map(
                managedCategories.map(
                    (item) => [item.name.toLocaleLowerCase('pl-PL'), item.id] as const
                )
            );
            const orderedIds = next
                .map((name) => managedMap.get(name.toLocaleLowerCase('pl-PL')))
                .filter((id): id is number => typeof id === 'number');

            if (orderedIds.length > 0) {
                try {
                    await adminApi.reorderProcedureCategories(orderedIds);
                    await loadData();
                } catch (error) {
                    // Roll back optimistic update on failure
                    setCategoryOrder((prev) => {
                        const reverted = [...prev];
                        const [back] = reverted.splice(newIndex, 1);
                        reverted.splice(oldIndex, 0, back);
                        return reverted;
                    });
                    setSaveStatus({
                        type: 'error',
                        message: getReorderErrorMessage(
                            'Nie udało się zapisać kolejności kategorii',
                            error
                        ),
                    });
                    setTimeout(() => setSaveStatus(null), 4000);
                }
            }
        },
        [categoryOrder, managedCategories, loadData]
    );

    const handleSubcategoryDragEnd = useCallback(
        async (event: DragEndEvent) => {
            const { active, over } = event;
            if (!over || active.id === over.id) return;

            const oldIndex = subcategoryOrder.indexOf(String(active.id));
            const newIndex = subcategoryOrder.indexOf(String(over.id));
            if (oldIndex === -1 || newIndex === -1) return;

            // Optimistic update
            const next = [...subcategoryOrder];
            const [moved] = next.splice(oldIndex, 1);
            next.splice(newIndex, 0, moved);
            setSubcategoryOrder(next);

            const managedByName = new Map(
                orderedManagedSubcategories.map(
                    (item) => [item.name.toLocaleLowerCase('pl-PL'), item.id] as const
                )
            );
            const ids = next
                .map((name) => managedByName.get(name.toLocaleLowerCase('pl-PL')))
                .filter((id): id is number => typeof id === 'number');
            if (ids.length > 0) {
                try {
                    await reorderSubcategories(ids);
                    await loadData();
                } catch (error) {
                    // Roll back
                    setSubcategoryOrder((prev) => {
                        const reverted = [...prev];
                        const [back] = reverted.splice(newIndex, 1);
                        reverted.splice(oldIndex, 0, back);
                        return reverted;
                    });
                    setSaveStatus({
                        type: 'error',
                        message: getReorderErrorMessage(
                            'Nie udało się zapisać kolejności podkategorii',
                            error
                        ),
                    });
                    setTimeout(() => setSaveStatus(null), 4000);
                }
            }
        },
        [orderedManagedSubcategories, reorderSubcategories, subcategoryOrder, loadData]
    );

    // ── Shared helper: apply a category order change, persist it, roll back on error ──
    const applyCategoryOrder = useCallback(
        async (next: string[]) => {
            setCategoryOrder(next);
            const managedMap = new Map(
                managedCategories.map((c) => [c.name.toLocaleLowerCase('pl-PL'), c.id] as const)
            );
            const orderedIds = next
                .map((name) => managedMap.get(name.toLocaleLowerCase('pl-PL')))
                .filter((id): id is number => typeof id === 'number');
            if (orderedIds.length === 0) return;
            try {
                await adminApi.reorderProcedureCategories(orderedIds);
                await loadData();
            } catch (error) {
                setCategoryOrder(categoryOrder); // roll back
                setSaveStatus({
                    type: 'error',
                    message: getReorderErrorMessage(
                        'Nie udało się zapisać kolejności kategorii',
                        error
                    ),
                });
                setTimeout(() => setSaveStatus(null), 4000);
            }
        },
        [categoryOrder, managedCategories, loadData]
    );

    const handleMoveCategoryUp = useCallback(
        async (name: string) => {
            const idx = categoryOrder.indexOf(name);
            if (idx <= 0) return;
            const next = [...categoryOrder];
            [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
            await applyCategoryOrder(next);
        },
        [categoryOrder, applyCategoryOrder]
    );

    const handleMoveCategoryDown = useCallback(
        async (name: string) => {
            const idx = categoryOrder.indexOf(name);
            if (idx < 0 || idx >= categoryOrder.length - 1) return;
            const next = [...categoryOrder];
            [next[idx + 1], next[idx]] = [next[idx], next[idx + 1]];
            await applyCategoryOrder(next);
        },
        [categoryOrder, applyCategoryOrder]
    );

    // ── Shared helper: apply a subcategory order change, persist it, roll back on error ──
    const applySubcategoryOrder = useCallback(
        async (next: string[]) => {
            setSubcategoryOrder(next);
            const managedByName = new Map(
                orderedManagedSubcategories.map(
                    (item) => [item.name.toLocaleLowerCase('pl-PL'), item.id] as const
                )
            );
            const ids = next
                .map((name) => managedByName.get(name.toLocaleLowerCase('pl-PL')))
                .filter((id): id is number => typeof id === 'number');
            if (ids.length === 0) return;
            try {
                await reorderSubcategories(ids);
                await loadData();
            } catch (error) {
                setSubcategoryOrder(subcategoryOrder); // roll back
                setSaveStatus({
                    type: 'error',
                    message: getReorderErrorMessage(
                        'Nie udało się zapisać kolejności podkategorii',
                        error
                    ),
                });
                setTimeout(() => setSaveStatus(null), 4000);
            }
        },
        [subcategoryOrder, orderedManagedSubcategories, reorderSubcategories, loadData]
    );

    const handleMoveSubcategoryUp = useCallback(
        async (name: string) => {
            const idx = subcategoryOrder.indexOf(name);
            // "Ogólne" is always pinned first (index 0); prevent moving it or past it
            if (idx <= 1) return;
            const next = [...subcategoryOrder];
            [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
            await applySubcategoryOrder(next);
        },
        [subcategoryOrder, applySubcategoryOrder]
    );

    const handleMoveSubcategoryDown = useCallback(
        async (name: string) => {
            const idx = subcategoryOrder.indexOf(name);
            if (idx < 0 || idx >= subcategoryOrder.length - 1) return;
            const next = [...subcategoryOrder];
            [next[idx + 1], next[idx]] = [next[idx], next[idx + 1]];
            await applySubcategoryOrder(next);
        },
        [subcategoryOrder, applySubcategoryOrder]
    );

    // Ref so drag handler always reads the latest procedures without being recreated on every
    // render — prevents DnD context instability when procedures state changes.
    const proceduresRef = useRef(procedures);
    proceduresRef.current = procedures;

    // Mirrors onEntryDragEnd in PriceManager — receives already-resolved numeric IDs
    // from SortableProcedureGroup so no DragEndEvent parsing is needed here.
    const handleProcedureDragEnd = useCallback(
        (category: string, subcategory: string, activeId: number, overId: number) => {
            const scoped = proceduresRef.current.filter(
                (item) =>
                    (item.category || 'Inne') === category &&
                    (item.subcategory || 'Ogólne') === subcategory
            );
            const oldIndex = scoped.findIndex((item) => item.id === activeId);
            const newIndex = scoped.findIndex((item) => item.id === overId);
            if (oldIndex === -1 || newIndex === -1) return;

            const reordered = [...scoped];
            const [moved] = reordered.splice(oldIndex, 1);
            reordered.splice(newIndex, 0, moved);
            const previousProcedures = proceduresRef.current;

            // Optimistic update: assign new order_index values so filteredProcedures
            // re-sorts immediately without waiting for an API round-trip.
            const newOrderMap = new Map(reordered.map((item, index) => [item.id, index]));
            setProcedures((prev) =>
                prev.map((item) => {
                    const newIdx = newOrderMap.get(item.id);
                    return newIdx === undefined ? item : { ...item, order_index: newIdx };
                })
            );

            const items = reordered.map((item, index) => ({
                id: item.id,
                order_index: index,
            }));

            reorderQueueRef.current = reorderQueueRef.current.then(async () => {
                setSaving(true);
                try {
                    await adminApi.reorderProcedures(items);
                    setSaveStatus({ type: 'success', message: 'Kolejność zabiegów zapisana' });
                    setTimeout(() => setSaveStatus(null), 4000);
                    await loadData();
                } catch (error) {
                    setProcedures(previousProcedures);
                    setSaveStatus({
                        type: 'error',
                        message: getReorderErrorMessage(
                            'Nie udało się zapisać kolejności zabiegów',
                            error
                        ),
                    });
                    setTimeout(() => setSaveStatus(null), 4000);
                    await loadData();
                } finally {
                    setSaving(false);
                }
            });
        },
        [loadData]
    );

    const categoryPosition = new Map(
        categoryOrder.map((name, index) => [name.toLocaleLowerCase('pl-PL'), index] as const)
    );
    const subcategoryPosition = new Map(
        subcategoryOrder.map((name, index) => [name.toLocaleLowerCase('pl-PL'), index] as const)
    );

    // Subcategories available within the currently selected category (for the filter dropdown).
    const _subcategoriesInSelectedCategory = useMemo(() => {
        if (!categoryFilter) return [];
        const names = new Set<string>();
        for (const p of procedures) {
            if (p.category === categoryFilter) {
                names.add(p.subcategory?.trim() || 'Ogólne');
            }
        }
        return subcategoryOrder.filter((name) => names.has(name));
    }, [categoryFilter, procedures, subcategoryOrder]);

    const filteredProcedures = procedures
        .filter((p) => {
            const matchesSearch =
                !deferredSearchQuery ||
                p.name.toLowerCase().includes(deferredSearchQuery.toLowerCase()) ||
                p.description?.toLowerCase().includes(deferredSearchQuery.toLowerCase());
            const matchesCategory = !categoryFilter || p.category === categoryFilter;
            const matchesSubcategory =
                !subcategoryFilter || (p.subcategory || 'Ogólne') === subcategoryFilter;
            return matchesSearch && matchesCategory && matchesSubcategory;
        })
        .sort((a, b) => {
            const categoryA = (a.category || 'Inne').trim();
            const categoryB = (b.category || 'Inne').trim();
            const categoryOrderA =
                categoryPosition.get(categoryA.toLocaleLowerCase('pl-PL')) ??
                Number.MAX_SAFE_INTEGER;
            const categoryOrderB =
                categoryPosition.get(categoryB.toLocaleLowerCase('pl-PL')) ??
                Number.MAX_SAFE_INTEGER;
            if (categoryOrderA !== categoryOrderB) {
                return categoryOrderA - categoryOrderB;
            }
            if (categoryA !== categoryB) {
                return categoryA.localeCompare(categoryB, 'pl', { sensitivity: 'base' });
            }

            const subA = (a.subcategory || 'Ogólne').trim();
            const subB = (b.subcategory || 'Ogólne').trim();
            const subOrderA =
                subcategoryPosition.get(subA.toLocaleLowerCase('pl-PL')) ?? Number.MAX_SAFE_INTEGER;
            const subOrderB =
                subcategoryPosition.get(subB.toLocaleLowerCase('pl-PL')) ?? Number.MAX_SAFE_INTEGER;
            if (subOrderA !== subOrderB) {
                return subOrderA - subOrderB;
            }
            if (subA !== subB) {
                return subA.localeCompare(subB, 'pl', { sensitivity: 'base' });
            }

            const orderA = a.order_index ?? Number.MAX_SAFE_INTEGER;
            const orderB = b.order_index ?? Number.MAX_SAFE_INTEGER;
            if (orderA !== orderB) {
                return orderA - orderB;
            }

            return a.name.toLowerCase().localeCompare(b.name.toLowerCase(), 'pl', {
                sensitivity: 'base',
            });
        });

    const toggleSelectAll = () => {
        if (selectedProcedureIds.length === filteredProcedures.length) {
            setSelectedProcedureIds([]);
        } else {
            setSelectedProcedureIds(filteredProcedures.map((p) => p.id));
        }
    };

    const groupedProcedures = filteredProcedures.reduce(
        (acc, procedure) => {
            const category = procedure.category?.trim() || 'Inne';
            if (!acc[category]) acc[category] = {};
            const subcategory = procedure.subcategory?.trim() || 'Ogólne';
            if (!acc[category][subcategory]) acc[category][subcategory] = [];
            acc[category][subcategory].push(procedure);
            return acc;
        },
        {} as Record<string, Record<string, Procedure[]>>
    );

    const sensors = useSensors(
        useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
        useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
    );
    const orderedCategories = categoryOrder
        .filter((category) => groupedProcedures[category])
        .map((category) => [category, groupedProcedures[category]] as const);

    if (loading) {
        return (
            <div className="flex justify-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-2 border-[#E2E6EA] border-t-[#1D5394]"></div>
            </div>
        );
    }

    // Show full editor if editorView is active
    if (editorView.show) {
        return (
            <Suspense
                fallback={
                    <div className="flex justify-center py-12">
                        <div className="animate-spin rounded-full h-8 w-8 border-2 border-[#E2E6EA] border-t-[#1D5394]" />
                    </div>
                }
            >
                <ProcedureEditor
                    procedureId={editorView.procedureId}
                    onBack={() => setEditorView({ show: false })}
                    onSave={() => void loadData()}
                />
            </Suspense>
        );
    }

    return (
        <div>
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-6">
                <div>
                    <h2 className="text-xl sm:text-2xl font-bold text-[#1A2332]">
                        Zarządzanie zabiegami
                    </h2>
                    {selectedProcedureIds.length > 0 && (
                        <p className="text-sm text-[#1D5394] mt-1">
                            Zaznaczono: {selectedProcedureIds.length}
                        </p>
                    )}
                </div>
                <div className="flex flex-wrap gap-2">
                    {selectedProcedureIds.length > 0 && (
                        <button
                            onClick={handleBulkDelete}
                            className="flex items-center gap-2 px-3 sm:px-4 py-2 bg-red-50 text-red-700 rounded-lg hover:bg-red-200 transition-colors text-sm sm:text-base"
                        >
                            <Trash2 size={18} /> Usuń zaznaczone ({selectedProcedureIds.length})
                        </button>
                    )}
                    <button
                        onClick={toggleSelectAll}
                        className="flex items-center gap-2 px-3 sm:px-4 py-2 bg-[#F0F4F8] text-[#5A6A7E] rounded-lg hover:bg-[#E8ECF0] transition-colors text-sm sm:text-base"
                    >
                        {selectedProcedureIds.length === filteredProcedures.length &&
                        filteredProcedures.length > 0 ? (
                            <>
                                <CheckSquare size={18} /> Odznacz wszystkie
                            </>
                        ) : (
                            <>
                                <Square size={18} /> Zaznacz wszystkie
                            </>
                        )}
                    </button>
                    <button
                        onClick={() => setShowFeaturedPanel(true)}
                        className="flex items-center gap-2 px-3 sm:px-4 py-2 bg-amber-50 text-amber-700 rounded-lg hover:bg-amber-100 transition-colors text-sm sm:text-base border border-amber-200"
                        title="Zarządzaj wyróżnionymi zabiegami"
                    >
                        <Star size={16} className="fill-amber-500 stroke-amber-500" />
                        Wyróżnione
                        {procedures.filter((p) => p.is_featured).length > 0 && (
                            <span className="text-xs font-bold bg-amber-200 text-amber-800 rounded-full px-1.5 py-px leading-none">
                                {procedures.filter((p) => p.is_featured).length}
                            </span>
                        )}
                    </button>
                    <button
                        onClick={handleNewCategory}
                        className="flex items-center gap-2 px-3 sm:px-4 py-2 bg-[#EAF1FB] text-indigo-700 rounded-lg hover:bg-indigo-200 transition-colors text-sm sm:text-base"
                        title="Dodaj nową kategorię z ikoną i tłem"
                    >
                        <Plus size={18} /> Kategoria
                    </button>
                    <button
                        onClick={() => openProcedureEditor()}
                        className="flex items-center gap-2 px-3 sm:px-4 py-2 bg-[#EAF1FB] text-[#1D5394] rounded-lg hover:bg-[#D6E5F8] transition-colors text-sm sm:text-base"
                    >
                        <FileEdit size={18} /> <span className="hidden sm:inline">Pełny</span>{' '}
                        Edytor
                    </button>
                    <button
                        onClick={handleNew}
                        className="flex items-center gap-2 px-3 sm:px-4 py-2 bg-[#1D5394] text-white rounded-lg hover:bg-[#174680] transition-colors text-sm sm:text-base"
                    >
                        <Plus size={18} /> Zabieg
                    </button>
                </div>
            </div>

            {/* Search and Filter */}
            <div className="bg-white border border-[#E8ECF0] rounded-xl shadow-[0_1px_4px_rgba(45,65,90,0.08)] p-3 sm:p-4 mb-6 flex flex-col sm:flex-row gap-3 sm:gap-4">
                <div className="flex-1 relative">
                    <Search
                        size={18}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8FA0B4]"
                    />
                    <input
                        type="text"
                        placeholder="Szukaj zabiegu..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                    />
                </div>
            </div>

            <p className="mb-6 rounded-xl border border-[#DDE2E8] bg-[#F9FBFD] px-4 py-3 text-sm text-[#5A6A7E]">
                Upload wideo i zdjęć: kliknij przycisk "Media: zdjęcia i wideo" na karcie zabiegu
                lub wybierz tę samą opcję z menu akcji.
            </p>

            {/* Procedures by Category */}
            <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragEnd={(event) => void handleCategoryDragEnd(event)}
            >
                <SortableContext
                    items={orderedCategories.map(([category]) => category)}
                    strategy={verticalListSortingStrategy}
                >
                    {orderedCategories.map(([category, subcategories]) => (
                        <div key={category} className="mb-6">
                            <div className="flex items-center gap-2 mb-2">
                                <SortableDragHandle
                                    id={category}
                                    label={`Przeciągnij aby zmienić kolejność kategorii ${category}`}
                                />
                                <button
                                    onClick={() => toggleCategory(category)}
                                    className="flex items-center gap-2 flex-1 text-left p-3 bg-[#F0F4F8] hover:bg-[#E8ECF0] rounded-lg transition-colors"
                                >
                                    {expandedCategories.has(category) ? (
                                        <ChevronDown size={20} />
                                    ) : (
                                        <ChevronRight size={20} />
                                    )}
                                    <span className="font-semibold text-[#1A2332]">{category}</span>
                                    <span className="text-sm text-[#5A6A7E]">
                                        ({Object.values(subcategories).flat().length} zabiegów)
                                    </span>
                                </button>
                                <ActionMenu
                                    ariaLabel={`Akcje dla kategorii ${category}`}
                                    items={[
                                        {
                                            key: 'move-up',
                                            label: 'Przesuń wyżej',
                                            onSelect: () => void handleMoveCategoryUp(category),
                                            icon: <ChevronUp size={14} />,
                                            disabled: categoryOrder.indexOf(category) <= 0,
                                        },
                                        {
                                            key: 'move-down',
                                            label: 'Przesuń niżej',
                                            onSelect: () => void handleMoveCategoryDown(category),
                                            icon: <ChevronDown size={14} />,
                                            disabled:
                                                categoryOrder.indexOf(category) >=
                                                categoryOrder.length - 1,
                                        },
                                        {
                                            key: 'edit-category',
                                            label: 'Edytuj kategorię',
                                            onSelect: () => handleEditCategory(category),
                                            icon: <Edit2 size={14} />,
                                        },
                                        {
                                            key: 'delete-category',
                                            label: 'Usuń kategorię',
                                            onSelect: () => handleDeleteCategory(category),
                                            icon: <FolderX size={14} />,
                                            tone: 'danger',
                                        },
                                    ]}
                                />
                            </div>

                            {expandedCategories.has(category) && (
                                <div className="ml-4 space-y-4">
                                    <DndContext
                                        sensors={sensors}
                                        collisionDetection={closestCenter}
                                        onDragEnd={(event) => void handleSubcategoryDragEnd(event)}
                                    >
                                        <SortableContext
                                            items={Object.keys(subcategories).sort(
                                                (left, right) => {
                                                    const leftOrder =
                                                        subcategoryPosition.get(
                                                            left.toLocaleLowerCase('pl-PL')
                                                        ) ?? Number.MAX_SAFE_INTEGER;
                                                    const rightOrder =
                                                        subcategoryPosition.get(
                                                            right.toLocaleLowerCase('pl-PL')
                                                        ) ?? Number.MAX_SAFE_INTEGER;
                                                    if (leftOrder !== rightOrder) {
                                                        return leftOrder - rightOrder;
                                                    }
                                                    return left.localeCompare(right, 'pl', {
                                                        sensitivity: 'base',
                                                    });
                                                }
                                            )}
                                            strategy={verticalListSortingStrategy}
                                        >
                                            {Object.keys(subcategories)
                                                .sort((left, right) => {
                                                    const leftOrder =
                                                        subcategoryPosition.get(
                                                            left.toLocaleLowerCase('pl-PL')
                                                        ) ?? Number.MAX_SAFE_INTEGER;
                                                    const rightOrder =
                                                        subcategoryPosition.get(
                                                            right.toLocaleLowerCase('pl-PL')
                                                        ) ?? Number.MAX_SAFE_INTEGER;
                                                    if (leftOrder !== rightOrder) {
                                                        return leftOrder - rightOrder;
                                                    }
                                                    return left.localeCompare(right, 'pl', {
                                                        sensitivity: 'base',
                                                    });
                                                })
                                                .map((subcategory) => {
                                                    const subcategoryProcedures =
                                                        subcategories[subcategory];
                                                    const subcategoryKey = `${category}|||${subcategory}`;
                                                    const isSubcategoryExpanded =
                                                        expandedSubcategories.has(subcategoryKey);
                                                    return (
                                                        <div key={subcategory}>
                                                            <div className="flex items-center justify-between mb-2 ml-2">
                                                                <div className="flex items-center gap-2">
                                                                    {subcategory !== 'Ogólne' && (
                                                                        <SortableDragHandle
                                                                            id={subcategory}
                                                                            label={`Przeciągnij aby zmienić kolejność podkategorii ${subcategory}`}
                                                                        />
                                                                    )}
                                                                    <button
                                                                        onClick={() =>
                                                                            toggleSubcategory(
                                                                                category,
                                                                                subcategory
                                                                            )
                                                                        }
                                                                        className="flex items-center gap-1.5 text-left hover:text-[#1D5394] transition-colors"
                                                                        aria-expanded={
                                                                            isSubcategoryExpanded
                                                                        }
                                                                        aria-label={`${isSubcategoryExpanded ? 'Zwiń' : 'Rozwiń'} podkategorię ${subcategory}`}
                                                                    >
                                                                        {isSubcategoryExpanded ? (
                                                                            <ChevronDown
                                                                                size={14}
                                                                                className="text-[#5A6A7E]"
                                                                            />
                                                                        ) : (
                                                                            <ChevronRight
                                                                                size={14}
                                                                                className="text-[#5A6A7E]"
                                                                            />
                                                                        )}
                                                                        <h4 className="text-sm font-medium text-[#5A6A7E]">
                                                                            {subcategory}
                                                                            <span className="ml-1.5 text-xs font-normal text-[#8898A8]">
                                                                                (
                                                                                {
                                                                                    subcategoryProcedures.length
                                                                                }
                                                                                )
                                                                            </span>
                                                                        </h4>
                                                                    </button>
                                                                </div>
                                                                {subcategory !== 'Ogólne' && (
                                                                    <ActionMenu
                                                                        ariaLabel={`Akcje dla podkategorii ${subcategory}`}
                                                                        items={[
                                                                            {
                                                                                key: 'sub-move-up',
                                                                                label: 'Przesuń wyżej',
                                                                                onSelect: () =>
                                                                                    void handleMoveSubcategoryUp(
                                                                                        subcategory
                                                                                    ),
                                                                                icon: (
                                                                                    <ChevronUp
                                                                                        size={14}
                                                                                    />
                                                                                ),
                                                                                disabled:
                                                                                    subcategoryOrder.indexOf(
                                                                                        subcategory
                                                                                    ) <= 1,
                                                                            },
                                                                            {
                                                                                key: 'sub-move-down',
                                                                                label: 'Przesuń niżej',
                                                                                onSelect: () =>
                                                                                    void handleMoveSubcategoryDown(
                                                                                        subcategory
                                                                                    ),
                                                                                icon: (
                                                                                    <ChevronDown
                                                                                        size={14}
                                                                                    />
                                                                                ),
                                                                                disabled:
                                                                                    subcategoryOrder.indexOf(
                                                                                        subcategory
                                                                                    ) >=
                                                                                    subcategoryOrder.length -
                                                                                        1,
                                                                            },
                                                                            {
                                                                                key: 'delete-subcategory',
                                                                                label: 'Usuń podkategorię',
                                                                                onSelect: () =>
                                                                                    handleDeleteCategory(
                                                                                        category,
                                                                                        subcategory
                                                                                    ),
                                                                                icon: (
                                                                                    <FolderX
                                                                                        size={14}
                                                                                    />
                                                                                ),
                                                                                tone: 'danger',
                                                                            },
                                                                        ]}
                                                                    />
                                                                )}
                                                            </div>
                                                            {isSubcategoryExpanded && (
                                                                <SortableProcedureGroup
                                                                    procedures={
                                                                        subcategoryProcedures
                                                                    }
                                                                    selectedProcedureIds={
                                                                        selectedProcedureIds
                                                                    }
                                                                    onDragEnd={(activeId, overId) =>
                                                                        handleProcedureDragEnd(
                                                                            category,
                                                                            subcategory,
                                                                            activeId,
                                                                            overId
                                                                        )
                                                                    }
                                                                    onOpenEditor={
                                                                        openProcedureEditor
                                                                    }
                                                                    onToggleSelect={
                                                                        toggleSelectProcedure
                                                                    }
                                                                    onToggleFeatured={
                                                                        handleToggleFeatured
                                                                    }
                                                                    onEdit={handleEdit}
                                                                    onMediaUpload={
                                                                        handleMediaUpload
                                                                    }
                                                                    onManageStaff={
                                                                        handleManageStaff
                                                                    }
                                                                    onDeleteConfirm={
                                                                        setProcedureDeleteConfirm
                                                                    }
                                                                />
                                                            )}
                                                        </div>
                                                    );
                                                })}
                                        </SortableContext>
                                    </DndContext>
                                </div>
                            )}
                        </div>
                    ))}
                </SortableContext>
            </DndContext>

            {filteredProcedures.length === 0 && (
                <div className="text-center py-12 text-[#5A6A7E]">
                    {searchQuery || categoryFilter || subcategoryFilter
                        ? 'Brak wyników dla podanych filtrów'
                        : 'Brak zabiegów. Kliknij "Dodaj zabieg" aby dodać pierwszy.'}
                </div>
            )}

            <SaveStatusBar
                hasChanges={false}
                saving={saving}
                onSave={() => undefined}
                successMessage={saveStatus?.type === 'success' ? saveStatus.message : undefined}
                errorMessage={saveStatus?.type === 'error' ? saveStatus.message : undefined}
            />

            <Suspense fallback={null}>
                <ProcedureDesignerModal
                    isOpen={designerModal.open}
                    procedureId={designerModal.procedureId}
                    onClose={() => setDesignerModal({ open: false })}
                    onOptimisticChange={handleOptimisticDesignerChange}
                    onPersisted={handleDesignerPersisted}
                />
            </Suspense>

            {/* Form Modal */}
            {showForm && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white border border-[#E8ECF0] rounded-2xl shadow-[0_2px_16px_rgba(45,65,90,0.10)] w-full max-w-5xl max-h-[95vh] overflow-y-auto">
                        <div className={`${ADMIN_MODAL_HEADER_P6_CLASS} bg-white`}>
                            <div className="flex items-center gap-3">
                                <h3 className="text-xl font-bold">
                                    {editingProcedure ? 'Edytuj zabieg' : 'Nowy zabieg'}
                                </h3>
                                <Suspense fallback={null}>
                                    <AIFormFillButton
                                        formType="procedure"
                                        onFill={(data) => {
                                            const newName = String(data.name || '');
                                            setFormData((prev) => ({
                                                ...prev,
                                                name: String(data.name || prev.name),
                                                category: String(data.category || prev.category),
                                                subcategory: String(
                                                    data.subcategory || prev.subcategory
                                                ),
                                                description: String(
                                                    data.description || prev.description
                                                ),
                                                requirements: String(
                                                    data.requirements || prev.requirements
                                                ),
                                                preparations: String(
                                                    data.preparations || prev.preparations
                                                ),
                                                contraindications: String(
                                                    data.contraindications || prev.contraindications
                                                ),
                                                adverse_events: String(
                                                    data.adverse_events || prev.adverse_events
                                                ),
                                                duration_minutes:
                                                    Number(data.duration_minutes) ||
                                                    prev.duration_minutes,
                                            }));
                                            // Auto-generate SEO from AI-filled data
                                            if (newName) {
                                                const slug = generateSeoSlug(newName);
                                                setProcedureSlug(slug);
                                                const desc = String(data.description || '');
                                                const cat = String(data.category || '');
                                                const seoTitle =
                                                    `${newName} | Art Medical Center`.substring(
                                                        0,
                                                        60
                                                    );
                                                const seoDesc = desc
                                                    ? desc
                                                          .replace(/\n+/g, ' ')
                                                          .replace(/\s+/g, ' ')
                                                          .trim()
                                                          .substring(0, 160)
                                                    : `${newName} — profesjonalny zabieg w Art Medical Center.`.substring(
                                                          0,
                                                          160
                                                      );
                                                const keywords = [
                                                    newName,
                                                    cat,
                                                    'zabieg',
                                                    'Art Medical Center',
                                                ]
                                                    .filter(Boolean)
                                                    .join(', ');
                                                setSeoData((prev) => ({
                                                    ...prev,
                                                    seo_title: prev.seo_title || seoTitle,
                                                    seo_description:
                                                        prev.seo_description || seoDesc,
                                                    seo_keywords: prev.seo_keywords || keywords,
                                                    og_title: prev.og_title || seoTitle,
                                                    og_description: prev.og_description || seoDesc,
                                                    canonical_url:
                                                        prev.canonical_url || `/zabiegi/${slug}`,
                                                }));
                                            }
                                        }}
                                    />
                                </Suspense>
                            </div>
                            <button
                                onClick={closeForm}
                                className="p-2 hover:bg-[#F0F4F8] rounded-lg"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className="p-6 space-y-4">
                            {/* Image Upload */}
                            <div className="flex items-center gap-4">
                                <div className="w-24 h-24 rounded-lg bg-gray-200 overflow-hidden flex-shrink-0">
                                    {imagePreview ? (
                                        <Image
                                            src={imagePreview}
                                            alt="Preview"
                                            className="w-full h-full object-cover"
                                            width={96}
                                            height={96}
                                            unoptimized
                                        />
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center text-[#8FA0B4]">
                                            <Upload size={24} />
                                        </div>
                                    )}
                                </div>
                                <div className="flex flex-wrap gap-2">
                                    <label className="block">
                                        <span className="px-4 py-2 bg-[#F0F4F8] hover:bg-[#E8ECF0] rounded-lg cursor-pointer inline-flex items-center gap-2 transition-colors">
                                            <Upload size={16} />
                                            Prześlij nowe
                                        </span>
                                        <input
                                            type="file"
                                            accept="image/*"
                                            onChange={handleImageChange}
                                            className="hidden"
                                        />
                                    </label>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setImagePickerContext('form');
                                            setShowImagePicker(true);
                                        }}
                                        className="px-4 py-2 bg-[#EDE8F5] hover:bg-[#DDD5F0] text-[#5A6A7E] rounded-lg inline-flex items-center gap-2 transition-colors"
                                    >
                                        <Layers size={16} />Z biblioteki
                                    </button>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div className="col-span-2">
                                    <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                        Nazwa zabiegu *
                                    </label>
                                    {addingProcedureName ? (
                                        <div className="flex items-center gap-2">
                                            <input
                                                type="text"
                                                value={newProcedureName}
                                                onChange={(e) =>
                                                    setNewProcedureName(e.target.value)
                                                }
                                                onKeyDown={(e) => {
                                                    if (e.key === 'Enter') {
                                                        e.preventDefault();
                                                        void handleInlineCreateProcedureName();
                                                    }
                                                    if (e.key === 'Escape') {
                                                        setAddingProcedureName(false);
                                                        setNewProcedureName('');
                                                    }
                                                }}
                                                autoFocus
                                                required
                                                placeholder="Dodaj nową nazwę zabiegu..."
                                                className="flex-1 px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                            />
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    void handleInlineCreateProcedureName()
                                                }
                                                disabled={
                                                    creatingProcedureName ||
                                                    !newProcedureName.trim()
                                                }
                                                className="p-2 text-green-600 hover:bg-green-50 rounded-lg disabled:opacity-50"
                                                title="Utwórz nazwę"
                                            >
                                                <Check size={16} />
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setAddingProcedureName(false);
                                                    setNewProcedureName('');
                                                }}
                                                className="p-2 text-[#8FA0B4] hover:bg-[#E8ECF0] rounded-lg"
                                                title="Anuluj"
                                            >
                                                <X size={16} />
                                            </button>
                                        </div>
                                    ) : (
                                        <div className="flex items-center gap-2">
                                            <ProcedureNameSelect
                                                value={formData.name}
                                                onChange={(val) =>
                                                    setFormData({ ...formData, name: val })
                                                }
                                                required
                                            />
                                            <button
                                                type="button"
                                                onClick={() => setAddingProcedureName(true)}
                                                className="p-2 text-[#1D5394] hover:bg-[#EAF1FB] rounded-lg flex-shrink-0"
                                                title="Dodaj nową nazwę zabiegu"
                                            >
                                                <Plus size={16} />
                                            </button>
                                        </div>
                                    )}
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                        Kategoria
                                    </label>
                                    <ProcedureCategorySelect
                                        value={formData.category}
                                        onChange={(val) =>
                                            setFormData({ ...formData, category: val })
                                        }
                                        allowDelete
                                        onDeleteSuccess={() =>
                                            setFormData((prev) => ({
                                                ...prev,
                                                category: '',
                                                subcategory: '',
                                            }))
                                        }
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                        Podkategoria
                                    </label>
                                    <ManagedSubcategoryField
                                        valueId={selectedManagedSubcategory?.id ?? null}
                                        options={orderedManagedSubcategories}
                                        onSelect={(id) => {
                                            const selected = orderedManagedSubcategories.find(
                                                (item) => item.id === id
                                            );
                                            setFormData({
                                                ...formData,
                                                subcategory: selected?.name ?? '',
                                            });
                                        }}
                                        onCreate={handleCreateManagedSubcategory}
                                        onEdit={handleEditManagedSubcategory}
                                        onDelete={handleDeleteManagedSubcategory}
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                    Opis
                                </label>
                                <textarea
                                    value={formData.description}
                                    onChange={(e) =>
                                        setFormData({ ...formData, description: e.target.value })
                                    }
                                    rows={16}
                                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent resize-y"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                    Wymagania przygotowawcze
                                </label>
                                <input
                                    type="text"
                                    value={formData.requirements}
                                    onChange={(e) =>
                                        setFormData({ ...formData, requirements: e.target.value })
                                    }
                                    placeholder='np. "Na czczo", "Bez makijażu"'
                                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                    Przygotowania do zabiegu
                                </label>
                                <textarea
                                    value={formData.preparations}
                                    onChange={(e) =>
                                        setFormData({ ...formData, preparations: e.target.value })
                                    }
                                    rows={8}
                                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent resize-y"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                    Przeciwwskazania
                                </label>
                                <textarea
                                    value={formData.contraindications}
                                    onChange={(e) =>
                                        setFormData({
                                            ...formData,
                                            contraindications: e.target.value,
                                        })
                                    }
                                    rows={8}
                                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent resize-y"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                    Zdarzenia niepożądane
                                </label>
                                <textarea
                                    value={formData.adverse_events}
                                    onChange={(e) =>
                                        setFormData({ ...formData, adverse_events: e.target.value })
                                    }
                                    rows={8}
                                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent resize-y"
                                />
                            </div>

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div>
                                    <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                        Czas trwania (min)
                                    </label>
                                    <input
                                        type="number"
                                        value={formData.duration_minutes}
                                        onChange={(e) =>
                                            setFormData({
                                                ...formData,
                                                duration_minutes: parseInt(e.target.value) || 60,
                                            })
                                        }
                                        min="15"
                                        step="15"
                                        className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                    />
                                    <p className="mt-1 text-xs text-[#8A96A8]">
                                        Używane m.in. do ceny, SEO i sortowania.
                                    </p>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                        Czas zabiegu (tekst na stronie)
                                    </label>
                                    <input
                                        type="text"
                                        value={formData.procedure_duration_display}
                                        onChange={(e) =>
                                            setFormData({
                                                ...formData,
                                                procedure_duration_display: e.target.value,
                                            })
                                        }
                                        placeholder="np. 45 min, 1–2 h, ok. 90 minut"
                                        className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                    />
                                    <p className="mt-1 text-xs text-[#8A96A8]">
                                        To samo, co w modalu zabiegu na /zabiegi. Puste =
                                        automatycznie &quot;{formData.duration_minutes} min&quot;.
                                    </p>
                                </div>
                                <div className="flex flex-wrap items-end gap-4 sm:col-span-2">
                                    <label className="flex items-center gap-2 p-2">
                                        <input
                                            type="checkbox"
                                            checked={formData.is_active}
                                            onChange={(e) =>
                                                setFormData({
                                                    ...formData,
                                                    is_active: e.target.checked,
                                                })
                                            }
                                            className="w-4 h-4 text-[#1D5394] rounded focus:ring-[#1D5394]"
                                        />
                                        <span className="text-sm font-medium text-[#5A6A7E]">
                                            Aktywny
                                        </span>
                                    </label>
                                    <label className="flex items-center gap-2 p-2">
                                        <input
                                            type="checkbox"
                                            checked={formData.is_featured}
                                            onChange={(e) =>
                                                setFormData({
                                                    ...formData,
                                                    is_featured: e.target.checked,
                                                })
                                            }
                                            className="w-4 h-4 text-amber-500 rounded focus:ring-amber-500"
                                        />
                                        <span className="text-sm font-medium text-[#5A6A7E]">
                                            Wyróżniony
                                        </span>
                                    </label>
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                    Przypisany personel
                                </label>
                                <div className="grid grid-cols-2 gap-2 max-h-40 overflow-y-auto border rounded-lg p-2">
                                    {staff.map((member) => (
                                        <label
                                            key={member.id}
                                            className="flex items-center gap-2 p-2 hover:bg-[#F7F9FB] rounded cursor-pointer"
                                        >
                                            <input
                                                type="checkbox"
                                                checked={ensureArray(formData.staff_ids).includes(
                                                    member.id
                                                )}
                                                onChange={(e) => {
                                                    const ids = ensureArray(formData.staff_ids);
                                                    if (e.target.checked) {
                                                        setFormData({
                                                            ...formData,
                                                            staff_ids: [...ids, member.id],
                                                        });
                                                    } else {
                                                        setFormData({
                                                            ...formData,
                                                            staff_ids: ids.filter(
                                                                (id) => id !== member.id
                                                            ),
                                                        });
                                                    }
                                                }}
                                                className="w-4 h-4 text-[#1D5394] rounded focus:ring-[#1D5394]"
                                            />
                                            <div>
                                                <span className="text-sm">{member.name}</span>
                                                <span className="text-xs text-[#5A6A7E] block">
                                                    {member.specialization}
                                                </span>
                                            </div>
                                        </label>
                                    ))}
                                </div>
                            </div>

                            {/* SEO & Meta Fields */}
                            <Suspense
                                fallback={
                                    <div className="h-48 animate-pulse bg-[#F0F4F8] rounded-lg" />
                                }
                            >
                                <ProcedureSeoFields
                                    mode="full"
                                    name={formData.name}
                                    slug={procedureSlug || generateSeoSlug(formData.name)}
                                    description={formData.description}
                                    category={formData.category}
                                    hasImage={Boolean(imagePreview)}
                                    imageUrl={imagePreview || undefined}
                                    seoData={seoData}
                                    onSeoChange={setSeoData}
                                    onSlugChange={setProcedureSlug}
                                />
                            </Suspense>

                            {/* Translations — unlocked immediately after first save */}
                            {savedProcedureId && (
                                <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                                    <span className="mt-0.5 text-base">✅</span>
                                    <div>
                                        <span className="font-semibold">Zabieg zapisany!</span>{' '}
                                        Możesz teraz dodać tłumaczenia. Naciśnij{' '}
                                        <strong>Auto-tłumacz</strong>, aby wypełnić je
                                        automatycznie, lub wprowadź ręcznie. Kliknij{' '}
                                        <strong>Zapisz tłumaczenia</strong> gdy skończysz.
                                    </div>
                                </div>
                            )}
                            <Suspense
                                fallback={
                                    <div className="h-20 animate-pulse bg-[#F0F4F8] rounded-lg" />
                                }
                            >
                                <TranslationTabs
                                    entityType="procedures"
                                    entityId={savedProcedureId ?? editingProcedure?.id ?? null}
                                    fields={[
                                        /* ── Widoczne na karcie zabiegu (/zabiegi) ── */
                                        {
                                            key: 'name',
                                            label: '📋 Nazwa zabiegu — karta + nagłówek modalu',
                                            type: 'text',
                                            placeholder:
                                                'Nazwa widoczna na karcie i w nagłówku modalu',
                                        },
                                        {
                                            key: 'description',
                                            label: '📝 Opis skrócony — podgląd na karcie + sekcja „Opis" w modalu',
                                            type: 'textarea',
                                            placeholder:
                                                'Krótki opis wyświetlany na karcie i jako lead w modalu',
                                        },
                                        {
                                            key: 'procedure_duration_display',
                                            label: '⏱ Czas zabiegu — chip w nagłówku modalu',
                                            type: 'text',
                                            placeholder:
                                                'np. 45 min · 1–2 h (widoczne w nagłówku modalu)',
                                        },
                                        /* ── SEO — wpływa na wyniki wyszukiwania ── */
                                        {
                                            key: 'seo_title',
                                            label: '🔍 Tytuł SEO — zakładka przeglądarki + wyniki Google',
                                            type: 'text',
                                            placeholder:
                                                'Tytuł strony w wynikach wyszukiwania (max 60 znaków)',
                                        },
                                        {
                                            key: 'seo_description',
                                            label: '🔍 Meta description — opis pod tytułem w Google',
                                            type: 'textarea',
                                            placeholder:
                                                'Krótki opis wyświetlany pod tytułem w Google (max 160 znaków)',
                                        },
                                    ]}
                                    sourceValues={{
                                        name: formData.name,
                                        description: formData.description,
                                        procedure_duration_display:
                                            formData.procedure_duration_display,
                                        seo_title: seoData.seo_title,
                                        seo_description: seoData.seo_description,
                                    }}
                                />
                            </Suspense>

                            <div className="flex justify-end gap-3 pt-4">
                                <button
                                    type="button"
                                    onClick={closeForm}
                                    className="px-4 py-2 text-[#5A6A7E] hover:bg-[#F0F4F8] rounded-lg transition-colors"
                                >
                                    {savedProcedureId ? 'Zamknij' : 'Anuluj'}
                                </button>
                                {!savedProcedureId && (
                                    <button
                                        type="submit"
                                        disabled={saving}
                                        className="flex items-center gap-2 px-4 py-2 bg-[#1D5394] text-white rounded-lg hover:bg-[#174680] transition-colors disabled:opacity-50"
                                    >
                                        <Save size={18} />
                                        {saving ? 'Zapisywanie...' : 'Zapisz'}
                                    </button>
                                )}
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Staff Assignment Modal */}
            {showStaffModal && selectedProcedure && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white border border-[#E8ECF0] rounded-2xl shadow-[0_2px_16px_rgba(45,65,90,0.10)] w-full max-w-2xl max-h-[92vh] overflow-hidden">
                        <div className="p-6 border-b flex justify-between items-center">
                            <div>
                                <h3 className="text-xl font-bold">Przypisz personel</h3>
                                <p className="text-sm text-[#5A6A7E]">{selectedProcedure.name}</p>
                            </div>
                            <button
                                onClick={() => setShowStaffModal(false)}
                                className="p-2 hover:bg-[#F0F4F8] rounded-lg"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <div className="p-6 overflow-y-auto max-h-[72vh]">
                            <div className="space-y-2">
                                {staff.map((member) => (
                                    <label
                                        key={member.id}
                                        className={`flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-colors ${selectedStaffIds.includes(member.id) ? 'bg-[#EAF1FB] border-[#DDE2E8] border' : 'bg-[#F7F9FB] hover:bg-[#F0F4F8]'}`}
                                    >
                                        <input
                                            type="checkbox"
                                            checked={selectedStaffIds.includes(member.id)}
                                            onChange={(e) => {
                                                if (e.target.checked) {
                                                    setSelectedStaffIds([
                                                        ...selectedStaffIds,
                                                        member.id,
                                                    ]);
                                                } else {
                                                    setSelectedStaffIds(
                                                        selectedStaffIds.filter(
                                                            (id) => id !== member.id
                                                        )
                                                    );
                                                }
                                            }}
                                            className="w-4 h-4 text-[#1D5394] rounded focus:ring-[#1D5394]"
                                        />
                                        <div className="flex-1">
                                            <span className="font-medium">{member.name}</span>
                                            <span className="text-sm text-[#5A6A7E] block">
                                                {member.title} • {member.specialization}
                                            </span>
                                        </div>
                                    </label>
                                ))}
                            </div>
                        </div>

                        <div className="p-6 border-t flex justify-between items-center">
                            <span className="text-sm text-[#5A6A7E]">
                                {selectedStaffIds.length} osób wybranych
                            </span>
                            <div className="flex gap-3">
                                <button
                                    onClick={() => setShowStaffModal(false)}
                                    className="px-4 py-2 text-[#5A6A7E] hover:bg-[#F0F4F8] rounded-lg transition-colors"
                                >
                                    Anuluj
                                </button>
                                <button
                                    onClick={handleSaveStaff}
                                    className="flex items-center gap-2 px-4 py-2 bg-[#1D5394] text-white rounded-lg hover:bg-[#174680] transition-colors"
                                >
                                    <Save size={18} /> Zapisz
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Category Editor Modal */}
            {showCategoryEditor && (
                <Suspense
                    fallback={
                        <div className="fixed inset-0 flex items-center justify-center">
                            <div className="animate-spin rounded-full h-8 w-8 border-2 border-[#E2E6EA] border-t-[#1D5394]" />
                        </div>
                    }
                >
                    <CategoryEditor
                        category={editingCategory}
                        onClose={handleCategoryEditorClose}
                        onSave={handleCategoryEditorSave}
                    />
                </Suspense>
            )}

            {/* Delete Category Confirmation Modal */}
            {deleteConfirm?.show && (
                <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
                    <div className="bg-white/95 backdrop-blur-xl border border-[#E8ECF0] rounded-2xl shadow-[0_8px_32px_rgba(45,65,90,0.18)] w-full max-w-md overflow-hidden">
                        {/* Header */}
                        <div className="p-6 pb-4 flex items-start gap-4">
                            <div className="flex-shrink-0 w-12 h-12 rounded-xl bg-red-50 border border-red-100 flex items-center justify-center">
                                <AlertTriangle size={24} className="text-red-500" />
                            </div>
                            <div className="flex-1">
                                <h3 className="text-lg font-bold text-[#1A2332] mb-1">
                                    Usuń kategorię
                                </h3>
                                <p className="text-sm text-[#5A6A7E]">
                                    Czy na pewno chcesz usunąć kategorię{' '}
                                    <span className="font-semibold text-[#1A2332]">
                                        &ldquo;{deleteConfirm.displayName}&rdquo;
                                    </span>
                                    ?
                                </p>
                            </div>
                        </div>

                        {/* Warning */}
                        <div className="mx-6 mb-4 p-3 bg-red-50/80 border border-red-100 rounded-xl">
                            <p className="text-sm text-red-700 leading-relaxed">
                                <strong>{deleteConfirm.procedureCount}</strong>{' '}
                                {deleteConfirm.procedureCount === 1
                                    ? 'zabieg zostanie trwale usunięty'
                                    : 'zabiegów zostanie trwale usuniętych'}{' '}
                                wraz z krokami, zdjęciami i przypisanym personelem. Tej operacji nie
                                można cofnąć.
                            </p>
                        </div>

                        {/* Actions */}
                        <div className="px-6 pb-6 flex justify-end gap-3">
                            <button
                                onClick={() => setDeleteConfirm(null)}
                                disabled={deletingCategory}
                                className="px-4 py-2.5 text-sm font-medium text-[#5A6A7E] bg-[#F0F4F8] hover:bg-[#E8ECF0] rounded-xl transition-colors disabled:opacity-50"
                            >
                                Anuluj
                            </button>
                            <button
                                onClick={confirmDeleteCategory}
                                disabled={deletingCategory}
                                className="flex items-center gap-2 px-4 py-2.5 text-sm font-medium bg-red-600 text-white rounded-xl hover:bg-red-700 transition-colors disabled:opacity-50"
                            >
                                <Trash2 size={16} />
                                {deletingCategory ? 'Usuwanie...' : 'Usuń trwale'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {procedureDeleteConfirm && (
                <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
                    <div className="bg-white/95 backdrop-blur-xl border border-[#E8ECF0] rounded-2xl shadow-[0_8px_32px_rgba(45,65,90,0.18)] w-full max-w-md overflow-hidden">
                        <div className="p-6 pb-4 flex items-start gap-4">
                            <div className="flex-shrink-0 w-12 h-12 rounded-xl bg-red-50 border border-red-100 flex items-center justify-center">
                                <AlertTriangle size={24} className="text-red-500" />
                            </div>
                            <div className="flex-1">
                                <h3 className="text-lg font-bold text-[#1A2332] mb-1">
                                    Usuń zabieg
                                </h3>
                                <p className="text-sm text-[#5A6A7E]">
                                    Czy na pewno chcesz trwale usunąć zabieg
                                    <span className="font-semibold text-[#1A2332]">
                                        {' '}
                                        &ldquo;{procedureDeleteConfirm.name}&rdquo;
                                    </span>
                                    ?
                                </p>
                            </div>
                        </div>

                        <div className="mx-6 mb-4 p-3 bg-red-50/80 border border-red-100 rounded-xl">
                            <p className="text-sm text-red-700 leading-relaxed">
                                Operacja usunie rekord zabiegu z bazy danych wraz z powiązanymi
                                danymi zależnymi. Tej operacji nie można cofnąć.
                            </p>
                        </div>

                        <div className="px-6 pb-6 flex justify-end gap-3">
                            <button
                                onClick={() => setProcedureDeleteConfirm(null)}
                                disabled={deletingProcedureId === procedureDeleteConfirm.id}
                                className="px-4 py-2.5 text-sm font-medium text-[#5A6A7E] bg-[#F0F4F8] hover:bg-[#E8ECF0] rounded-xl transition-colors disabled:opacity-50"
                            >
                                Anuluj
                            </button>
                            <button
                                onClick={() => void handleDelete(procedureDeleteConfirm.id)}
                                disabled={deletingProcedureId === procedureDeleteConfirm.id}
                                className="flex items-center gap-2 px-4 py-2.5 text-sm font-medium bg-red-600 text-white rounded-xl hover:bg-red-700 transition-colors disabled:opacity-50"
                            >
                                <Trash2 size={16} />
                                {deletingProcedureId === procedureDeleteConfirm.id
                                    ? 'Usuwanie...'
                                    : 'Usuń trwale'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Image Picker Modal */}
            {showImagePicker && (
                <Suspense
                    fallback={
                        <div className="fixed inset-0 flex items-center justify-center">
                            <div className="animate-spin rounded-full h-8 w-8 border-2 border-[#E2E6EA] border-t-[#1D5394]" />
                        </div>
                    }
                >
                    <ProcedureImagePicker
                        onSelect={handleImagePickerSelect}
                        onClose={() => setShowImagePicker(false)}
                        category="procedure"
                    />
                </Suspense>
            )}
            {showFeaturedPanel && (
                <Suspense fallback={null}>
                    <FeaturedProceduresPanel
                        onClose={() => setShowFeaturedPanel(false)}
                        onProceduresMutated={() => void loadData()}
                    />
                </Suspense>
            )}
        </div>
    );
}
