'use client';

import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Save, X } from 'lucide-react';

interface StaffMember {
    id: number;
    name: string;
    title: string;
    specialization: string | null;
    bio: string | null;
    email: string | null;
    phone: string | null;
    is_active: number;
    order_index: number;
}

export default function StaffManager({ token }: { token: string }) {
    const [staff, setStaff] = useState<StaffMember[]>([]);
    const [loading, setLoading] = useState(true);
    const [editing, setEditing] = useState<StaffMember | null>(null);
    const [creating, setCreating] = useState(false);
    const [form, setForm] = useState({
        name: '',
        title: '',
        specialization: '',
        bio: '',
        email: '',
        phone: '',
    });

    const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };

    const load = () => {
        setLoading(true);
        fetch('/api/staff?active_only=false', { headers })
            .then((r) => r.json())
            .then((d) => {
                if (d.success) setStaff(d.data);
            })
            .catch(console.error)
            .finally(() => setLoading(false));
    };

    useEffect(() => {
        load();
    }, []);

    const handleCreate = async () => {
        const res = await fetch('/api/staff', {
            method: 'POST',
            headers,
            body: JSON.stringify(form),
        });
        const d = await res.json();
        if (d.success) {
            setCreating(false);
            setForm({ name: '', title: '', specialization: '', bio: '', email: '', phone: '' });
            load();
        }
    };

    const handleUpdate = async () => {
        if (!editing) return;
        const res = await fetch(`/api/staff/${editing.id}`, {
            method: 'PUT',
            headers,
            body: JSON.stringify(editing),
        });
        const d = await res.json();
        if (d.success) {
            setEditing(null);
            load();
        }
    };

    const handleDelete = async (id: number) => {
        if (!confirm('Czy na pewno chcesz usunąć?')) return;
        await fetch(`/api/staff/${id}`, { method: 'DELETE', headers });
        load();
    };

    return (
        <div>
            <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold">Zarządzanie Zespołem</h2>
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
                            placeholder="Imię i nazwisko"
                            value={form.name}
                            onChange={(e) => setForm({ ...form, name: e.target.value })}
                            className="px-3 py-2 rounded-xl border border-border/30 bg-white/50 text-sm"
                        />
                        <input
                            placeholder="Tytuł"
                            value={form.title}
                            onChange={(e) => setForm({ ...form, title: e.target.value })}
                            className="px-3 py-2 rounded-xl border border-border/30 bg-white/50 text-sm"
                        />
                        <input
                            placeholder="Specjalizacja"
                            value={form.specialization}
                            onChange={(e) => setForm({ ...form, specialization: e.target.value })}
                            className="px-3 py-2 rounded-xl border border-border/30 bg-white/50 text-sm"
                        />
                        <input
                            placeholder="Email"
                            value={form.email}
                            onChange={(e) => setForm({ ...form, email: e.target.value })}
                            className="px-3 py-2 rounded-xl border border-border/30 bg-white/50 text-sm"
                        />
                    </div>
                    <textarea
                        placeholder="Bio"
                        value={form.bio}
                        onChange={(e) => setForm({ ...form, bio: e.target.value })}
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
                    {staff.map((member) => (
                        <div
                            key={member.id}
                            className="flex items-center justify-between p-4 bg-white/60 dark:bg-white/5 rounded-xl border border-border/20"
                        >
                            {editing?.id === member.id ? (
                                <div className="flex-1 grid grid-cols-1 md:grid-cols-3 gap-2 mr-4">
                                    <input
                                        value={editing.name}
                                        onChange={(e) =>
                                            setEditing({ ...editing, name: e.target.value })
                                        }
                                        className="px-2 py-1 rounded-lg border border-border/30 bg-white/50 text-sm"
                                    />
                                    <input
                                        value={editing.title}
                                        onChange={(e) =>
                                            setEditing({ ...editing, title: e.target.value })
                                        }
                                        className="px-2 py-1 rounded-lg border border-border/30 bg-white/50 text-sm"
                                    />
                                    <input
                                        value={editing.specialization || ''}
                                        onChange={(e) =>
                                            setEditing({
                                                ...editing,
                                                specialization: e.target.value,
                                            })
                                        }
                                        className="px-2 py-1 rounded-lg border border-border/30 bg-white/50 text-sm"
                                    />
                                </div>
                            ) : (
                                <div className="flex-1">
                                    <p className="font-semibold">{member.name}</p>
                                    <p className="text-sm text-muted-foreground">
                                        {member.title}
                                        {member.specialization ? ` · ${member.specialization}` : ''}
                                    </p>
                                </div>
                            )}
                            <div className="flex items-center gap-2">
                                {editing?.id === member.id ? (
                                    <>
                                        <button
                                            onClick={handleUpdate}
                                            className="p-2 text-green-600 hover:bg-green-500/10 rounded-lg"
                                        >
                                            <Save className="w-4 h-4" />
                                        </button>
                                        <button
                                            onClick={() => setEditing(null)}
                                            className="p-2 text-muted-foreground hover:bg-muted/50 rounded-lg"
                                        >
                                            <X className="w-4 h-4" />
                                        </button>
                                    </>
                                ) : (
                                    <>
                                        <button
                                            onClick={() => setEditing(member)}
                                            className="p-2 text-primary hover:bg-primary/10 rounded-lg"
                                        >
                                            <Pencil className="w-4 h-4" />
                                        </button>
                                        <button
                                            onClick={() => handleDelete(member.id)}
                                            className="p-2 text-red-500 hover:bg-red-500/10 rounded-lg"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
