'use client';

import {
    useCallback,
    useEffect,
    useId,
    useMemo,
    useRef,
    useState,
    type Dispatch,
    type ReactNode,
    type SetStateAction,
} from 'react';
import {
    AlertTriangle,
    GripVertical,
    Link2,
    ListChecks,
    Paperclip,
    Plus,
    RefreshCw,
    Save,
    ShieldCheck,
    X,
} from 'lucide-react';
import { useReducedMotion } from 'framer-motion';

import {
    createTempId,
    EDITORIAL_STATUS_OPTIONS,
    type ProcedureManagerViewModel,
} from '@/features/procedures/procedureManagerModal';
import { useFocusTrap } from '@/hooks/useFocusTrap';

import { renderDynamicField } from './renderDynamicFields';

import './procedure-manager-modal.css';

export interface ProcedureManagerGlassModalProps {
    isOpen: boolean;
    onClose: () => void;
    mode: 'create' | 'update';
    loading: boolean;
    saving: boolean;
    retrying?: boolean;
    errorMessage: string | null;
    closeOnBackdrop?: boolean;
    form: ProcedureManagerViewModel;
    onFormChange: Dispatch<SetStateAction<ProcedureManagerViewModel>>;
    validationErrors: string[];
    onSave: () => void | Promise<void>;
    /** Optional debounced sync (e.g. localStorage or parent store) — 400ms after last edit */
    onSyncDraft?: (draft: ProcedureManagerViewModel) => void;
}

function ProcedureManagerLoadingSkeleton() {
    return (
        <div className="grid gap-4" aria-busy="true" aria-live="polite">
            <div className="pm-skeleton h-10 w-full max-w-md" />
            <div className="grid gap-3 md:grid-cols-2">
                <div className="pm-skeleton h-28 w-full" />
                <div className="pm-skeleton h-28 w-full" />
            </div>
            <div className="pm-skeleton h-36 w-full" />
            <div className="pm-skeleton h-24 w-full" />
        </div>
    );
}

export function ProcedureManagerGlassModal({
    isOpen,
    onClose,
    mode,
    loading,
    saving,
    retrying = false,
    errorMessage,
    closeOnBackdrop = true,
    form,
    onFormChange,
    validationErrors,
    onSave,
    onSyncDraft,
}: ProcedureManagerGlassModalProps) {
    const modalRef = useRef<HTMLDivElement>(null);
    const headingRef = useRef<HTMLHeadingElement>(null);
    const prefersReducedMotion = useReducedMotion();
    const errorId = useId();
    const statusId = useId();
    const [showAdvanced, setShowAdvanced] = useState(false);
    const [draggedStepId, setDraggedStepId] = useState<string | null>(null);

    useFocusTrap(modalRef, isOpen);

    useEffect(() => {
        if (!isOpen) return;

        const body = document.body;
        const html = document.documentElement;
        const scrollY = window.scrollY;
        const originalBodyOverflow = body.style.overflow;
        const originalBodyPosition = body.style.position;
        const originalBodyTop = body.style.top;
        const originalBodyWidth = body.style.width;
        const originalBodyTouchAction = body.style.touchAction;
        const originalHtmlOverflow = html.style.overflow;

        // iOS-safe scroll locking: keep visual position stable and prevent
        // background touch scrolling while allowing scroll inside the modal.
        body.style.overflow = 'hidden';
        body.style.position = 'fixed';
        body.style.top = `-${scrollY}px`;
        body.style.width = '100%';
        body.style.touchAction = 'none';
        html.style.overflow = 'hidden';

        const previousActive = document.activeElement as HTMLElement | null;
        const focusTimer = window.setTimeout(() => {
            headingRef.current?.focus();
        }, 0);

        return () => {
            window.clearTimeout(focusTimer);
            body.style.overflow = originalBodyOverflow;
            body.style.position = originalBodyPosition;
            body.style.top = originalBodyTop;
            body.style.width = originalBodyWidth;
            body.style.touchAction = originalBodyTouchAction;
            html.style.overflow = originalHtmlOverflow;
            window.scrollTo(0, scrollY);
            previousActive?.focus();
        };
    }, [isOpen]);

    useEffect(() => {
        const handler = (event: KeyboardEvent) => {
            if (!isOpen) return;
            if (event.key === 'Escape') {
                event.preventDefault();
                onClose();
            }
        };

        window.addEventListener('keydown', handler);
        return () => window.removeEventListener('keydown', handler);
    }, [isOpen, onClose]);

    useEffect(() => {
        if (!onSyncDraft || !isOpen) return;
        const t = window.setTimeout(() => onSyncDraft(form), 400);
        return () => window.clearTimeout(t);
    }, [form, isOpen, onSyncDraft]);

    const reorderSteps = useCallback((sourceId: string, targetId: string) => {
        if (sourceId === targetId) return;

        onFormChange((prev) => {
            const next = [...prev.steps];
            const sourceIndex = next.findIndex((step) => step.id === sourceId);
            const targetIndex = next.findIndex((step) => step.id === targetId);
            if (sourceIndex < 0 || targetIndex < 0) return prev;

            const [moved] = next.splice(sourceIndex, 1);
            next.splice(targetIndex, 0, moved);
            return {
                ...prev,
                steps: next.map((step, index) => ({ ...step, order: index })),
            };
        });
    }, [onFormChange]);

    const updateSimpleList = useCallback(
        (
            key:
                | 'prerequisites'
                | 'outputs'
                | 'rolesAndResponsibilities'
                | 'approvals'
                | 'dependencies',
            index: number,
            value: string
        ) => {
            onFormChange((prev) => {
                const current = [...prev[key]];
                current[index] = value;
                return { ...prev, [key]: current };
            });
        },
        [onFormChange]
    );

    const addSimpleListRow = useCallback(
        (
            key:
                | 'prerequisites'
                | 'outputs'
                | 'rolesAndResponsibilities'
                | 'approvals'
                | 'dependencies'
        ) => {
            onFormChange((prev) => ({ ...prev, [key]: [...prev[key], ''] }));
        },
        [onFormChange]
    );

    const primaryAlert = useMemo(() => {
        if (errorMessage) return errorMessage;
        if (validationErrors.length > 0) return validationErrors[0];
        return null;
    }, [errorMessage, validationErrors]);

    const disabled = loading || saving;

    if (!isOpen) return null;

    const heading =
        mode === 'update' ? 'Update procedure blueprint' : 'Create procedure blueprint';

    return (
        <div
            className="pm-modal pm-backdrop fixed inset-0 z-[70] overflow-y-auto overscroll-contain p-3 sm:p-5 md:p-8"
            onMouseDown={(event) => {
                if (!closeOnBackdrop) return;
                if (event.target === event.currentTarget) onClose();
            }}
        >
            <div className="flex min-h-full items-start justify-center py-1 sm:items-center sm:py-0">
            <div
                ref={modalRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby="procedure-manager-glass-title"
                aria-describedby={primaryAlert ? errorId : undefined}
                className="pm-shell relative flex max-h-[calc(100dvh-0.5rem)] w-full max-w-6xl flex-col overflow-hidden sm:max-h-[95vh]"
            >
                <div className="pm-shell-glow" aria-hidden="true" />
                <div className="pm-shell-inner-ring" aria-hidden="true" />
                <div
                    className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(119,82,98,0.04),transparent_45%),radial-gradient(circle_at_85%_15%,rgba(206,163,120,0.12),transparent_38%)] dark:bg-[radial-gradient(circle_at_top_left,rgba(174,145,157,0.06),transparent_45%),radial-gradient(circle_at_85%_15%,rgba(206,163,120,0.1),transparent_35%)]"
                    aria-hidden="true"
                />

                <header className="relative z-10 flex items-center justify-between gap-4 border-b border-[var(--pm-border)] px-4 py-4 sm:px-6">
                    <h2
                        id="procedure-manager-glass-title"
                        ref={headingRef}
                        tabIndex={-1}
                        className="pm-title-lg focus:outline-none"
                    >
                        {heading}
                    </h2>
                    <button
                        type="button"
                        onClick={onClose}
                        className="pm-btn-icon shrink-0"
                        aria-label="Close procedure manager"
                    >
                        <X size={22} aria-hidden="true" />
                    </button>
                </header>

                <div className="relative z-10 grid flex-1 gap-4 overflow-y-auto p-4 sm:p-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:gap-5 lg:p-6">
                    <section className="pm-panel grid min-w-0 gap-5 p-4 sm:p-5">
                        {loading ? (
                            <ProcedureManagerLoadingSkeleton />
                        ) : (
                            <>
                                <div className="grid gap-4">
                                    <div className="grid gap-4" role="group" aria-labelledby={statusId}>
                                        <p id={statusId} className="sr-only">
                                            Procedure status and scheduling
                                        </p>
                                        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                                            <div className="grid gap-1.5">
                                                <label htmlFor="pm-duration" className="pm-label">
                                                    Duration (minutes)
                                                </label>
                                                <input
                                                    id="pm-duration"
                                                    className="pm-input"
                                                    type="number"
                                                    inputMode="numeric"
                                                    min={0}
                                                    disabled={disabled}
                                                    value={form.durationMinutes}
                                                    onChange={(e) =>
                                                        onFormChange((prev) => ({
                                                            ...prev,
                                                            durationMinutes: Math.max(
                                                                0,
                                                                Number.parseInt(e.target.value, 10) ||
                                                                    0
                                                            ),
                                                        }))
                                                    }
                                                />
                                            </div>
                                            <div className="grid gap-1.5">
                                                <label htmlFor="pm-editorial" className="pm-label">
                                                    Editorial status
                                                </label>
                                                <select
                                                    id="pm-editorial"
                                                    className="pm-select"
                                                    disabled={disabled}
                                                    value={form.editorialStatus}
                                                    onChange={(e) =>
                                                        onFormChange((prev) => ({
                                                            ...prev,
                                                            editorialStatus: e.target
                                                                .value as ProcedureManagerViewModel['editorialStatus'],
                                                        }))
                                                    }
                                                >
                                                    {EDITORIAL_STATUS_OPTIONS.map((o) => (
                                                        <option key={o.value} value={o.value}>
                                                            {o.label}
                                                        </option>
                                                    ))}
                                                </select>
                                            </div>
                                            <div className="flex flex-col justify-end">
                                                <label className="pm-label flex min-h-[44px] cursor-pointer items-center gap-3">
                                                    <input
                                                        type="checkbox"
                                                        className="h-5 w-5 rounded border-[var(--pm-border-strong)]"
                                                        checked={form.isActive}
                                                        disabled={disabled}
                                                        onChange={(e) =>
                                                            onFormChange((prev) => ({
                                                                ...prev,
                                                                isActive: e.target.checked,
                                                            }))
                                                        }
                                                    />
                                                    Active listing
                                                </label>
                                            </div>
                                        </div>
                                        <div className="grid gap-3 sm:grid-cols-2">
                                            <div className="grid gap-1.5">
                                                <label htmlFor="pm-price" className="pm-label">
                                                    Estimated price (PLN)
                                                </label>
                                                <input
                                                    id="pm-price"
                                                    className="pm-input"
                                                    type="number"
                                                    inputMode="decimal"
                                                    min={0}
                                                    step="0.01"
                                                    disabled={disabled}
                                                    value={form.estimatedPrice}
                                                    onChange={(e) =>
                                                        onFormChange((prev) => ({
                                                            ...prev,
                                                            estimatedPrice: Math.max(
                                                                0,
                                                                Number.parseFloat(e.target.value) ||
                                                                    0
                                                            ),
                                                        }))
                                                    }
                                                />
                                            </div>
                                            <div className="grid gap-1.5">
                                                <label htmlFor="pm-price-text" className="pm-label">
                                                    Price display text
                                                </label>
                                                <input
                                                    id="pm-price-text"
                                                    className="pm-input"
                                                    type="text"
                                                    disabled={disabled}
                                                    value={form.priceText}
                                                    placeholder="Optional label, e.g. from"
                                                    onChange={(e) =>
                                                        onFormChange((prev) => ({
                                                            ...prev,
                                                            priceText: e.target.value,
                                                        }))
                                                    }
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    <div className="grid gap-1.5">
                                        <label htmlFor="procedure-title" className="pm-label">
                                            Title *
                                        </label>
                                        <input
                                            id="procedure-title"
                                            className="pm-input"
                                            value={form.title}
                                            disabled={disabled}
                                            onChange={(e) =>
                                                onFormChange((prev) => ({
                                                    ...prev,
                                                    title: e.target.value,
                                                }))
                                            }
                                        />
                                    </div>

                                    <div className="grid gap-3 md:grid-cols-2">
                                        <div className="grid gap-1.5">
                                            <label htmlFor="procedure-objective" className="pm-label">
                                                Description / objective
                                            </label>
                                            <textarea
                                                id="procedure-objective"
                                                rows={4}
                                                className="pm-textarea"
                                                disabled={disabled}
                                                value={form.objective}
                                                onChange={(e) =>
                                                    onFormChange((prev) => ({
                                                        ...prev,
                                                        objective: e.target.value,
                                                    }))
                                                }
                                            />
                                        </div>
                                        <div className="grid gap-1.5">
                                            <label htmlFor="procedure-scope" className="pm-label">
                                                Scope
                                            </label>
                                            <textarea
                                                id="procedure-scope"
                                                rows={4}
                                                className="pm-textarea"
                                                disabled={disabled}
                                                value={form.scope}
                                                onChange={(e) =>
                                                    onFormChange((prev) => ({
                                                        ...prev,
                                                        scope: e.target.value,
                                                    }))
                                                }
                                            />
                                        </div>
                                    </div>
                                </div>

                                <div className="grid gap-3">
                                    <div className="flex flex-wrap items-center justify-between gap-3">
                                        <h3 className="pm-label m-0 text-[0.9375rem]">Workflow steps</h3>
                                        <button
                                            type="button"
                                            disabled={disabled}
                                            className="pm-btn-ghost"
                                            onClick={() =>
                                                onFormChange((prev) => ({
                                                    ...prev,
                                                    steps: [
                                                        ...prev.steps,
                                                        {
                                                            id: createTempId(),
                                                            order: prev.steps.length,
                                                            title: '',
                                                            description: '',
                                                            details: '',
                                                        },
                                                    ],
                                                }))
                                            }
                                        >
                                            <Plus size={16} className="mr-1 inline" aria-hidden />
                                            Add step
                                        </button>
                                    </div>
                                    <ul className="grid gap-3" aria-label="Procedure workflow steps">
                                        {form.steps.map((step, index) => (
                                            <li
                                                key={step.id}
                                                draggable={!disabled}
                                                onDragStart={() =>
                                                    disabled ? undefined : setDraggedStepId(step.id)
                                                }
                                                onDragOver={(event) => event.preventDefault()}
                                                onDrop={() => {
                                                    if (disabled || !draggedStepId) return;
                                                    reorderSteps(draggedStepId, step.id);
                                                    setDraggedStepId(null);
                                                }}
                                                className="pm-panel rounded-[1rem] p-3 sm:p-4"
                                            >
                                                <div className="mb-2 flex items-center gap-2">
                                                    <GripVertical
                                                        size={18}
                                                        className="text-[var(--pm-text-muted)]"
                                                        aria-hidden="true"
                                                    />
                                                    <span className="pm-badge">Step {index + 1}</span>
                                                </div>
                                                <input
                                                    className="pm-input"
                                                    value={step.title}
                                                    disabled={disabled}
                                                    placeholder="Step title"
                                                    aria-label={`Step ${index + 1} title`}
                                                    onChange={(e) =>
                                                        onFormChange((prev) => ({
                                                            ...prev,
                                                            steps: prev.steps.map((c) =>
                                                                c.id === step.id
                                                                    ? { ...c, title: e.target.value }
                                                                    : c
                                                            ),
                                                        }))
                                                    }
                                                />
                                                <textarea
                                                    className="pm-textarea mt-2"
                                                    rows={2}
                                                    value={step.details ?? ''}
                                                    disabled={disabled}
                                                    placeholder="Detailed instructions"
                                                    aria-label={`Step ${index + 1} details`}
                                                    onChange={(e) =>
                                                        onFormChange((prev) => ({
                                                            ...prev,
                                                            steps: prev.steps.map((c) =>
                                                                c.id === step.id
                                                                    ? { ...c, details: e.target.value }
                                                                    : c
                                                            ),
                                                        }))
                                                    }
                                                />
                                            </li>
                                        ))}
                                    </ul>
                                </div>

                                <button
                                    type="button"
                                    className="pm-btn-ghost justify-self-start"
                                    aria-expanded={showAdvanced}
                                    aria-controls="procedure-manager-advanced"
                                    disabled={disabled}
                                    onClick={() => setShowAdvanced((v) => !v)}
                                >
                                    {showAdvanced ? 'Hide workflow details' : 'Show workflow details'}
                                </button>

                                {showAdvanced ? (
                                    <div
                                        id="procedure-manager-advanced"
                                        className="grid gap-5 border-t border-[var(--pm-border)] pt-5"
                                    >
                                        <SimpleListBlock
                                            title="Prerequisites"
                                            ariaLabel="Prerequisites"
                                            values={form.prerequisites}
                                            disabled={disabled}
                                            onChange={(i, v) =>
                                                updateSimpleList('prerequisites', i, v)
                                            }
                                            onAdd={() => addSimpleListRow('prerequisites')}
                                        />
                                        <SimpleListBlock
                                            title="Expected outputs"
                                            ariaLabel="Expected outputs"
                                            values={form.outputs}
                                            disabled={disabled}
                                            onChange={(i, v) => updateSimpleList('outputs', i, v)}
                                            onAdd={() => addSimpleListRow('outputs')}
                                        />
                                        <SimpleListBlock
                                            title="Approvals"
                                            ariaLabel="Approval notes"
                                            values={form.approvals}
                                            disabled={disabled}
                                            onChange={(i, v) => updateSimpleList('approvals', i, v)}
                                            onAdd={() => addSimpleListRow('approvals')}
                                            icon={<ShieldCheck size={18} aria-hidden />}
                                        />
                                        <SimpleListBlock
                                            title="Dependencies"
                                            ariaLabel="Dependencies"
                                            values={form.dependencies}
                                            disabled={disabled}
                                            onChange={(i, v) =>
                                                updateSimpleList('dependencies', i, v)
                                            }
                                            onAdd={() => addSimpleListRow('dependencies')}
                                            icon={<Link2 size={18} aria-hidden />}
                                        />
                                        <SimpleListBlock
                                            title="Roles & responsibilities"
                                            ariaLabel="Roles and responsibilities"
                                            values={form.rolesAndResponsibilities}
                                            disabled={disabled}
                                            onChange={(i, v) =>
                                                updateSimpleList('rolesAndResponsibilities', i, v)
                                            }
                                            onAdd={() => addSimpleListRow('rolesAndResponsibilities')}
                                            icon={<ListChecks size={18} aria-hidden />}
                                        />

                                        <WorkflowInputsBlock
                                            form={form}
                                            disabled={disabled}
                                            onFormChange={onFormChange}
                                        />

                                        <AttachmentsBlock
                                            form={form}
                                            disabled={disabled}
                                            onFormChange={onFormChange}
                                        />

                                        <div className="grid gap-3">
                                            <h4 className="pm-label m-0">Custom fields</h4>
                                            <div className="grid gap-4">
                                                {form.runtimeFieldSchema.map((def) =>
                                                    renderDynamicField(
                                                        def,
                                                        form.runtimeFieldValues,
                                                        (updater) => {
                                                            onFormChange((prev) => ({
                                                                ...prev,
                                                                runtimeFieldValues:
                                                                    typeof updater === 'function'
                                                                        ? updater(
                                                                              prev.runtimeFieldValues
                                                                          )
                                                                        : updater,
                                                            }));
                                                        },
                                                        disabled
                                                    )
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                ) : null}
                            </>
                        )}
                    </section>

                    <aside className="pm-panel grid min-h-0 content-start gap-4 p-4 sm:p-5">
                        <h3 className="pm-label m-0 text-xs uppercase tracking-[0.12em] text-[var(--pm-text-muted)]">
                            Live preview
                        </h3>
                        <div className="rounded-[var(--pm-radius-panel)] border border-[var(--pm-border)] bg-[rgba(255,253,250,0.55)] p-4 dark:bg-[rgba(22,11,18,0.45)]">
                            <p className="pm-prose font-semibold">
                                {form.title || 'Untitled procedure'}
                            </p>
                            <p className="pm-muted mt-2 max-w-[65ch]">
                                {form.objective || 'Objective will appear here.'}
                            </p>
                            <dl className="mt-3 grid gap-2 text-sm text-[var(--pm-text-muted)]">
                                <div className="flex justify-between gap-2">
                                    <dt>Duration</dt>
                                    <dd>{form.durationMinutes} min</dd>
                                </div>
                                <div className="flex justify-between gap-2">
                                    <dt>Est. price</dt>
                                    <dd>
                                        {form.estimatedPrice} PLN
                                        {form.priceText ? ` · ${form.priceText}` : ''}
                                    </dd>
                                </div>
                                <div className="flex justify-between gap-2">
                                    <dt>Status</dt>
                                    <dd className="text-right capitalize">
                                        {form.editorialStatus.replace('_', ' ')}
                                    </dd>
                                </div>
                            </dl>
                            <ol className="mt-4 list-decimal space-y-1 pl-5 text-sm text-[var(--pm-text)]">
                                {form.steps.map((step) => (
                                    <li key={`preview-${step.id}`} className="max-w-[60ch]">
                                        {step.title || 'Untitled step'}
                                    </li>
                                ))}
                            </ol>
                        </div>

                        {primaryAlert ? (
                            <div
                                id={errorId}
                                className="rounded-[var(--pm-radius-panel)] border border-[#e8b9b2] bg-[#fff2f0] p-3 text-sm text-[#8b2f26] dark:border-[#7f1d1d] dark:bg-[#2a1210] dark:text-[#fecaca]"
                                role="alert"
                                aria-live="assertive"
                            >
                                <div className="flex items-start gap-2">
                                    <AlertTriangle size={18} className="mt-0.5 shrink-0" />
                                    <span>{primaryAlert}</span>
                                </div>
                            </div>
                        ) : null}

                        {retrying ? (
                            <p className="pm-muted flex items-center gap-2">
                                <RefreshCw size={16} className="animate-spin" aria-hidden />
                                Retrying…
                            </p>
                        ) : null}

                        <div className="grid gap-2">
                            <button
                                type="button"
                                className="pm-btn-primary"
                                disabled={disabled}
                                onClick={() => void onSave()}
                            >
                                <Save size={16} className="mr-2 inline" aria-hidden />
                                {saving
                                    ? 'Saving…'
                                    : mode === 'update'
                                      ? 'Save changes'
                                      : 'Create procedure'}
                            </button>
                            <button type="button" className="pm-btn-ghost" onClick={onClose}>
                                Cancel
                            </button>
                        </div>
                    </aside>
                </div>

                {!prefersReducedMotion ? (
                    <span className="pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-[rgba(252,248,242,0.95)] to-transparent dark:from-[rgba(16,8,14,0.9)]" />
                ) : null}
            </div>
            </div>
        </div>
    );
}

function SimpleListBlock({
    title,
    ariaLabel,
    values,
    disabled,
    onChange,
    onAdd,
    icon,
}: {
    title: string;
    ariaLabel: string;
    values: string[];
    disabled: boolean;
    onChange: (index: number, value: string) => void;
    onAdd: () => void;
    icon?: ReactNode;
}) {
    return (
        <div className="grid gap-2">
            <div className="flex items-center gap-2">
                {icon}
                <h4 className="pm-label m-0">{title}</h4>
            </div>
            <div className="grid gap-2" role="group" aria-label={ariaLabel}>
                {values.map((item, index) => (
                    <input
                        key={`${title}-${index}`}
                        className="pm-input"
                        value={item}
                        disabled={disabled}
                        onChange={(e) => onChange(index, e.target.value)}
                    />
                ))}
            </div>
            <button type="button" className="pm-btn-ghost justify-self-start" disabled={disabled} onClick={onAdd}>
                <Plus size={14} className="mr-1 inline" />
                Add row
            </button>
        </div>
    );
}

function WorkflowInputsBlock({
    form,
    disabled,
    onFormChange,
}: {
    form: ProcedureManagerViewModel;
    disabled: boolean;
    onFormChange: Dispatch<SetStateAction<ProcedureManagerViewModel>>;
}) {
    return (
        <div className="grid gap-2">
            <h4 className="pm-label m-0">Workflow inputs</h4>
            <ul className="grid gap-3" aria-label="Workflow inputs">
                {form.inputs.map((input) => (
                    <li key={input.id} className="pm-panel rounded-[1rem] p-3">
                        <div className="grid gap-2 sm:grid-cols-2">
                            <input
                                className="pm-input"
                                placeholder="Name"
                                disabled={disabled}
                                value={input.name}
                                aria-label={`Input ${input.name || 'unnamed'} name`}
                                onChange={(e) =>
                                    onFormChange((prev) => ({
                                        ...prev,
                                        inputs: prev.inputs.map((row) =>
                                            row.id === input.id
                                                ? { ...row, name: e.target.value }
                                                : row
                                        ),
                                    }))
                                }
                            />
                            <input
                                className="pm-input"
                                placeholder="Type"
                                disabled={disabled}
                                value={input.type}
                                onChange={(e) =>
                                    onFormChange((prev) => ({
                                        ...prev,
                                        inputs: prev.inputs.map((row) =>
                                            row.id === input.id
                                                ? { ...row, type: e.target.value }
                                                : row
                                        ),
                                    }))
                                }
                            />
                        </div>
                        <label className="mt-2 flex min-h-[44px] items-center gap-3">
                            <input
                                type="checkbox"
                                checked={input.required}
                                disabled={disabled}
                                onChange={(e) =>
                                    onFormChange((prev) => ({
                                        ...prev,
                                        inputs: prev.inputs.map((row) =>
                                            row.id === input.id
                                                ? { ...row, required: e.target.checked }
                                                : row
                                        ),
                                    }))
                                }
                            />
                            <span className="pm-muted">Required</span>
                        </label>
                        <input
                            className="pm-input mt-2"
                            placeholder="Default value"
                            disabled={disabled}
                            value={input.default ?? ''}
                            onChange={(e) =>
                                onFormChange((prev) => ({
                                    ...prev,
                                    inputs: prev.inputs.map((row) =>
                                        row.id === input.id
                                            ? { ...row, default: e.target.value }
                                            : row
                                    ),
                                }))
                            }
                        />
                    </li>
                ))}
            </ul>
            <button
                type="button"
                className="pm-btn-ghost justify-self-start"
                disabled={disabled}
                onClick={() =>
                    onFormChange((prev) => ({
                        ...prev,
                        inputs: [
                            ...prev.inputs,
                            {
                                id: createTempId(),
                                name: '',
                                type: 'text',
                                required: false,
                                default: '',
                            },
                        ],
                    }))
                }
            >
                <Plus size={14} className="mr-1 inline" />
                Add input
            </button>
        </div>
    );
}

function AttachmentsBlock({
    form,
    disabled,
    onFormChange,
}: {
    form: ProcedureManagerViewModel;
    disabled: boolean;
    onFormChange: Dispatch<SetStateAction<ProcedureManagerViewModel>>;
}) {
    return (
        <div className="grid gap-2">
            <div className="flex items-center gap-2">
                <Paperclip size={18} aria-hidden />
                <h4 className="pm-label m-0">Attachments</h4>
            </div>
            <ul className="grid gap-3">
                {form.attachments.map((att) => (
                    <li key={att.id} className="pm-panel rounded-[1rem] p-3">
                        <input
                            className="pm-input"
                            placeholder="Label"
                            disabled={disabled}
                            value={att.name}
                            onChange={(e) =>
                                onFormChange((prev) => ({
                                    ...prev,
                                    attachments: prev.attachments.map((a) =>
                                        a.id === att.id ? { ...a, name: e.target.value } : a
                                    ),
                                }))
                            }
                        />
                        <input
                            className="pm-input mt-2"
                            placeholder="https://…"
                            disabled={disabled}
                            value={att.url}
                            onChange={(e) =>
                                onFormChange((prev) => ({
                                    ...prev,
                                    attachments: prev.attachments.map((a) =>
                                        a.id === att.id ? { ...a, url: e.target.value } : a
                                    ),
                                }))
                            }
                        />
                    </li>
                ))}
            </ul>
            <button
                type="button"
                className="pm-btn-ghost justify-self-start"
                disabled={disabled}
                onClick={() =>
                    onFormChange((prev) => ({
                        ...prev,
                        attachments: [
                            ...prev.attachments,
                            {
                                id: createTempId(),
                                name: '',
                                url: '',
                                safe: true,
                            },
                        ],
                    }))
                }
            >
                <Plus size={14} className="mr-1 inline" />
                Add attachment
            </button>
        </div>
    );
}
