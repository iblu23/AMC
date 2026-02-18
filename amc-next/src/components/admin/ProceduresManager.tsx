'use client';

import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Save, X } from 'lucide-react';

interface Procedure {
    id: number;
    name: string;
    slug: string;
    category: string | null;
    price: number;
    price_text: string | null;
    duration_minutes: number;
    is_active: number;
    is_featured: number;
}

export default function ProceduresManager({ token }: { token: string }) {
    const [procedures, setProcedures] = useState<Procedure[]>([]);
    const [loading, setLoading] = useState(true);
    const [creating, setCreating] = useState(false);
    const [form, setForm] = useState({
        name: '',
        category: '',
        price: '',
        duration_minutes: '60',
        description: '',
    });
    const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };

    const load = () => {
        setLoading(true);
        fetch('/api/procedures?active_only=false', { headers })
            .then((r) => r.json())
            .then((d) => {
                if (d.success) setProcedures(d.data);
            })
            .finally(() => setLoading(false));
    };
    useEffect(() => {
        load();
    }, []);

    const handleCreate = async () => {
        const res = await fetch('/api/procedures', {
            method: 'POST',
            headers,
            body: JSON.stringify(form),
        });
        if ((await res.json()).success) {
            setCreating(false);
            setForm({ name: '', category: '', price: '', duration_minutes: '60', description: '' });
            load();
        }
    };

    const handleDelete = async (id: number) => {
        if (!confirm('Usunąć?')) return;
        await fetch(`/api/procedures/${id}`, { method: 'DELETE', headers });
        load();
    };

    return (
        <div>
            <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold">Zarządzanie Zabiegami</h2>
                <button
                    onClick={() => setCreating(true)}
                    className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-xl text-sm font-semibold"
                >
                    <Plus className="w-4 h-4" /> Dodaj
                </button>
            </div>
            {creating && (
                <div className="mb-6 p-6 bg-white/60 dark:bg-white/5 rounded-2xl border border-border/20 space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <input
                            placeholder="Nazwa"
                            value={form.name}
                            onChange={(e) => setForm({ ...form, name: e.target.value })}
                            className="px-3 py-2 rounded-xl border border-border/30 bg-white/50 text-sm"
                        />
                        <input
                            placeholder="Kategoria"
                            value={form.category}
                            onChange={(e) => setForm({ ...form, category: e.target.value })}
                            className="px-3 py-2 rounded-xl border border-border/30 bg-white/50 text-sm"
                        />
                        <input
                            placeholder="Cena (PLN)"
                            type="number"
                            value={form.price}
                            onChange={(e) => setForm({ ...form, price: e.target.value })}
                            className="px-3 py-2 rounded-xl border border-border/30 bg-white/50 text-sm"
                        />
                        <input
                            placeholder="Czas (min)"
                            type="number"
                            value={form.duration_minutes}
                            onChange={(e) => setForm({ ...form, duration_minutes: e.target.value })}
                            className="px-3 py-2 rounded-xl border border-border/30 bg-white/50 text-sm"
                        />
                    </div>
                    <textarea
                        placeholder="Opis"
                        value={form.description}
                        onChange={(e) => setForm({ ...form, description: e.target.value })}
                        rows={3}
                        className="w-full px-3 py-2 rounded-xl border border-border/30 bg-white/50 text-sm resize-none"
                    />
                    <div className="flex gap-2">
                        <button
                            onClick={handleCreate}
                            className="flex items-center gap-1 px-4 py-2 bg-primary text-primary-foreground rounded-xl text-sm"
                        >
                            <Save className="w-3 h-3" /> Zapisz
                        </button>
                        <button
                            onClick={() => setCreating(false)}
                            className="flex items-center gap-1 px-4 py-2 bg-muted/50 rounded-xl text-sm"
                        >
                            <X className="w-3 h-3" /> Anuluj
                        </button>
                    </div>
                </div>
            )}
            {loading ? (
                <div className="space-y-3">
                    {[1, 2, 3].map((i) => (
                        <div key={i} className="animate-pulse h-16 rounded-xl bg-muted/30" />
                    ))}
                </div>
            ) : (
                <div className="space-y-3">
                    {procedures.map((proc) => (
                        <div
                            key={proc.id}
                            className="flex items-center justify-between p-4 bg-white/60 dark:bg-white/5 rounded-xl border border-border/20"
                        >
                            <div className="flex-1">
                                <div className="flex items-center gap-2">
                                    <p className="font-semibold">{proc.name}</p>
                                    {proc.is_featured === 1 && (
                                        <span className="px-2 py-0.5 text-xs bg-yellow-500/10 text-yellow-600 rounded-full">
                                            Wyróżniony
                                        </span>
                                    )}
                                    {proc.is_active !== 1 && (
                                        <span className="px-2 py-0.5 text-xs bg-red-500/10 text-red-500 rounded-full">
                                            Nieaktywny
                                        </span>
                                    )}
                                </div>
                                <p className="text-sm text-muted-foreground">
                                    {proc.category || 'Brak kategorii'} ·{' '}
                                    {proc.price_text || `${proc.price} PLN`} ·{' '}
                                    {proc.duration_minutes} min
                                </p>
                            </div>
                            <div className="flex items-center gap-2">
                                <button className="p-2 text-primary hover:bg-primary/10 rounded-lg">
                                    <Pencil className="w-4 h-4" />
                                </button>
                                <button
                                    onClick={() => handleDelete(proc.id)}
                                    className="p-2 text-red-500 hover:bg-red-500/10 rounded-lg"
                                >
                                    <Trash2 className="w-4 h-4" />
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
