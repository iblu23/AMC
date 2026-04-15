import type { Dispatch, SetStateAction } from 'react';

import type { DynamicFieldDefinition } from '@/features/procedures/procedureManagerModal';

export function renderDynamicField(
    definition: DynamicFieldDefinition,
    values: Record<string, unknown>,
    setValues: Dispatch<SetStateAction<Record<string, unknown>>>,
    disabled?: boolean
) {
    if (definition.condition) {
        const currentValue = values[definition.condition.field];
        if (currentValue !== definition.condition.equals) {
            return null;
        }
    }

    if (definition.type === 'section' || definition.type === 'group') {
        return (
            <fieldset
                key={definition.id}
                className="pm-panel rounded-[var(--pm-radius-panel)] border border-[var(--pm-border)] p-4"
            >
                <legend className="pm-label px-2">{definition.label}</legend>
                <div className="mt-3 grid gap-4">
                    {definition.children?.map((child) =>
                        renderDynamicField(child, values, setValues, disabled)
                    )}
                </div>
            </fieldset>
        );
    }

    const value = values[definition.key];
    const label = (
        <label htmlFor={definition.id} className="pm-label">
            {definition.label}
            {definition.required ? ' *' : ''}
        </label>
    );

    if (definition.type === 'checkbox') {
        return (
            <div key={definition.id} className="flex min-h-[44px] items-center gap-3">
                <input
                    id={definition.id}
                    type="checkbox"
                    className="h-5 w-5 rounded border-[var(--pm-border-strong)] text-[var(--pm-plum-deep)] focus-visible:ring-2 focus-visible:ring-[var(--pm-plum-deep)]"
                    checked={Boolean(value)}
                    disabled={disabled}
                    onChange={(event) =>
                        setValues((prev) => ({ ...prev, [definition.key]: event.target.checked }))
                    }
                />
                {label}
            </div>
        );
    }

    if (definition.type === 'textarea') {
        return (
            <div key={definition.id} className="grid gap-1.5">
                {label}
                <textarea
                    id={definition.id}
                    className="pm-textarea"
                    rows={3}
                    value={typeof value === 'string' ? value : ''}
                    disabled={disabled}
                    onChange={(event) =>
                        setValues((prev) => ({ ...prev, [definition.key]: event.target.value }))
                    }
                />
            </div>
        );
    }

    if (definition.type === 'select') {
        return (
            <div key={definition.id} className="grid gap-1.5">
                {label}
                <select
                    id={definition.id}
                    className="pm-select"
                    value={typeof value === 'string' ? value : ''}
                    disabled={disabled}
                    onChange={(event) =>
                        setValues((prev) => ({ ...prev, [definition.key]: event.target.value }))
                    }
                >
                    <option value="">Select</option>
                    {definition.options?.map((option) => (
                        <option key={option.value} value={option.value}>
                            {option.label}
                        </option>
                    ))}
                </select>
            </div>
        );
    }

    return (
        <div key={definition.id} className="grid gap-1.5">
            {label}
            <input
                id={definition.id}
                className="pm-input"
                type={definition.type === 'number' ? 'number' : 'text'}
                value={typeof value === 'string' || typeof value === 'number' ? String(value) : ''}
                disabled={disabled}
                onChange={(event) =>
                    setValues((prev) => ({
                        ...prev,
                        [definition.key]:
                            definition.type === 'number'
                                ? Number(event.target.value)
                                : event.target.value,
                    }))
                }
            />
            {definition.description ? <p className="pm-muted">{definition.description}</p> : null}
        </div>
    );
}
