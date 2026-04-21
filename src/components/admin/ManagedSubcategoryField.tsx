'use client';

import { useState } from 'react';
import { Check, ChevronDown, ChevronUp, Edit2, Plus, Trash2, X } from 'lucide-react';

export type ManagedSubcategoryFieldOption = {
    id: number;
    name: string;
};

type ManagedSubcategoryFieldProps = {
    valueId: number | null;
    options: ManagedSubcategoryFieldOption[];
    onSelect: (id: number | null) => void;
    onCreate: (name: string) => Promise<void>;
    onEdit: (id: number, name: string) => Promise<void>;
    onDelete?: (id: number) => Promise<void>;
    onMoveUp?: () => void;
    onMoveDown?: () => void;
    canMoveUp?: boolean;
    canMoveDown?: boolean;
    selectPlaceholder?: string;
    createPlaceholder?: string;
};

export default function ManagedSubcategoryField({
    valueId,
    options,
    onSelect,
    onCreate,
    onEdit,
    onDelete,
    onMoveUp,
    onMoveDown,
    canMoveUp = false,
    canMoveDown = false,
    selectPlaceholder = 'Wybierz podkategorię',
    createPlaceholder = 'Nazwa nowej podkategorii...',
}: ManagedSubcategoryFieldProps) {
    const [isAdding, setIsAdding] = useState(false);
    const [newName, setNewName] = useState('');
    const [saving, setSaving] = useState(false);

    const selected = options.find((item) => item.id === valueId) ?? null;

    return isAdding ? (
        <div className="flex items-center gap-2">
            <input
                type="text"
                value={newName}
                onChange={(event) => setNewName(event.target.value)}
                onKeyDown={(event) => {
                    if (event.key === 'Enter') {
                        event.preventDefault();
                        const trimmed = newName.trim();
                        if (!trimmed) return;
                        setSaving(true);
                        void onCreate(trimmed)
                            .then(() => {
                                setNewName('');
                                setIsAdding(false);
                            })
                            .finally(() => setSaving(false));
                    }
                    if (event.key === 'Escape') {
                        setIsAdding(false);
                        setNewName('');
                    }
                }}
                autoFocus
                placeholder={createPlaceholder}
                className="flex-1 px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
            />
            <button
                type="button"
                onClick={() => {
                    const trimmed = newName.trim();
                    if (!trimmed) return;
                    setSaving(true);
                    void onCreate(trimmed)
                        .then(() => {
                            setNewName('');
                            setIsAdding(false);
                        })
                        .finally(() => setSaving(false));
                }}
                disabled={saving || !newName.trim()}
                className="p-2 text-green-600 hover:bg-green-50 rounded-lg disabled:opacity-50"
                title="Utwórz"
            >
                <Check size={16} />
            </button>
            <button
                type="button"
                onClick={() => {
                    setIsAdding(false);
                    setNewName('');
                }}
                className="p-2 text-[#8FA0B4] hover:bg-[#E8ECF0] rounded-lg"
                title="Anuluj"
            >
                <X size={16} />
            </button>
        </div>
    ) : (
        <div className="flex items-center gap-2">
            <select
                value={valueId ?? ''}
                onChange={(event) => {
                    const nextId = event.target.value ? Number(event.target.value) : null;
                    onSelect(nextId);
                }}
                className="flex-1 px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent bg-white"
            >
                <option value="">{selectPlaceholder}</option>
                {options.map((item) => (
                    <option key={item.id} value={item.id}>
                        {item.name}
                    </option>
                ))}
            </select>
            <button
                type="button"
                onClick={() => setIsAdding(true)}
                className="p-2 text-[#1D5394] hover:bg-[#EAF1FB] rounded-lg"
                title="Dodaj podkategorię"
            >
                <Plus size={16} />
            </button>
            <button
                type="button"
                onClick={() => {
                    if (!selected) return;
                    const nextName = window
                        .prompt('Nowa nazwa podkategorii', selected.name)
                        ?.trim();
                    if (!nextName || nextName === selected.name) return;
                    setSaving(true);
                    void onEdit(selected.id, nextName).finally(() => setSaving(false));
                }}
                disabled={!selected || saving}
                className="p-2 text-[#5A6A7E] hover:bg-[#F0F4F8] rounded-lg disabled:opacity-50"
                title="Edytuj podkategorię"
            >
                <Edit2 size={16} />
            </button>
            {onDelete && (
                <button
                    type="button"
                    onClick={() => {
                        if (!selected) return;
                        if (!window.confirm(`Usunąć podkategorię „${selected.name}”?`)) return;
                        setSaving(true);
                        void onDelete(selected.id).finally(() => setSaving(false));
                    }}
                    disabled={!selected || saving}
                    className="p-2 text-red-600 hover:bg-red-50 rounded-lg disabled:opacity-50"
                    title="Usuń podkategorię"
                >
                    <Trash2 size={16} />
                </button>
            )}
            {onMoveUp && onMoveDown && (
                <>
                    <button
                        type="button"
                        onClick={onMoveUp}
                        disabled={!selected || saving || !canMoveUp}
                        className="p-2 text-[#5A6A7E] hover:bg-[#F0F4F8] rounded-lg disabled:opacity-50"
                        title="Przesuń podkategorię wyżej"
                    >
                        <ChevronUp size={16} />
                    </button>
                    <button
                        type="button"
                        onClick={onMoveDown}
                        disabled={!selected || saving || !canMoveDown}
                        className="p-2 text-[#5A6A7E] hover:bg-[#F0F4F8] rounded-lg disabled:opacity-50"
                        title="Przesuń podkategorię niżej"
                    >
                        <ChevronDown size={16} />
                    </button>
                </>
            )}
        </div>
    );
}
