'use client';

import { useEffect, useState } from 'react';
import { Plus, Search, Save, X } from 'lucide-react';

interface Patient {
    id: number;
    firstName: string;
    lastName: string;
    email: string | null;
    phone: string | null;
    isActive: number;
}

export default function PatientsManager({ token }: { token: string }) {
    const [patients, setPatients] = useState<Patient[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [creating, setCreating] = useState(false);
    const [form, setForm] = useState({ first_name: '', last_name: '', email: '', phone: '' });
    const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };

    const load = () => {
        setLoading(true);
        const url = search ? `/api/patients?search=${encodeURIComponent(search)}` : '/api/patients';
        fetch(url, { headers })
            .then((r) => r.json())
            .then((d) => {
                if (d.success) setPatients(d.data);
            })
            .finally(() => setLoading(false));
    };
    useEffect(() => {
        load();
    }, [search]);

    const handleCreate = async () => {
        const res = await fetch('/api/patients', {
            method: 'POST',
            headers,
            body: JSON.stringify(form),
        });
        if ((await res.json()).success) {
            setCreating(false);
            setForm({ first_name: '', last_name: '', email: '', phone: '' });
            load();
        }
    };

    return (
        <div>
            <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold">Pacjenci</h2>
                <div className="flex gap-2">
                    <div className="relative">
                        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                        <input
                            placeholder="Szukaj..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="pl-9 pr-3 py-2 rounded-xl border border-border/30 bg-white/50 text-sm w-48"
                        />
                    </div>
                    <button
                        onClick={() => setCreating(true)}
                        className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-xl text-sm font-semibold"
                    >
                        <Plus className="w-4 h-4" /> Dodaj
                    </button>
                </div>
            </div>
            {creating && (
                <div className="mb-6 p-6 bg-white/60 dark:bg-white/5 rounded-2xl border border-border/20 space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <input
                            placeholder="Imię"
                            value={form.first_name}
                            onChange={(e) => setForm({ ...form, first_name: e.target.value })}
                            className="px-3 py-2 rounded-xl border border-border/30 bg-white/50 text-sm"
                        />
                        <input
                            placeholder="Nazwisko"
                            value={form.last_name}
                            onChange={(e) => setForm({ ...form, last_name: e.target.value })}
                            className="px-3 py-2 rounded-xl border border-border/30 bg-white/50 text-sm"
                        />
                        <input
                            placeholder="Email"
                            value={form.email}
                            onChange={(e) => setForm({ ...form, email: e.target.value })}
                            className="px-3 py-2 rounded-xl border border-border/30 bg-white/50 text-sm"
                        />
                        <input
                            placeholder="Telefon"
                            value={form.phone}
                            onChange={(e) => setForm({ ...form, phone: e.target.value })}
                            className="px-3 py-2 rounded-xl border border-border/30 bg-white/50 text-sm"
                        />
                    </div>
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
                        <div key={i} className="animate-pulse h-14 rounded-xl bg-muted/30" />
                    ))}
                </div>
            ) : (
                <div className="space-y-2">
                    {patients.map((p) => (
                        <div
                            key={p.id}
                            className="flex items-center justify-between p-3 bg-white/60 dark:bg-white/5 rounded-xl border border-border/20"
                        >
                            <div>
                                <p className="font-semibold text-sm">
                                    {p.firstName} {p.lastName}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                    {p.email || '—'} · {p.phone || '—'}
                                </p>
                            </div>
                        </div>
                    ))}
                    {patients.length === 0 && (
                        <p className="text-center text-muted-foreground py-8">Brak pacjentów</p>
                    )}
                </div>
            )}
        </div>
    );
}
