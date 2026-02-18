'use client';

import { useEffect, useState } from 'react';
import { Save } from 'lucide-react';

export default function SettingsManager({ token }: { token: string }) {
    const [settings, setSettings] = useState<Record<string, string>>({});
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };

    useEffect(() => {
        fetch('/api/settings', { headers })
            .then((r) => r.json())
            .then((d) => {
                if (d.success) {
                    const map: Record<string, string> = {};
                    for (const s of d.data)
                        map[s.settingKey || s.setting_key] = s.settingValue || s.setting_value;
                    setSettings(map);
                }
            })
            .finally(() => setLoading(false));
    }, []);

    const handleSave = async (key: string, value: string) => {
        setSaving(true);
        await fetch('/api/settings', {
            method: 'PUT',
            headers,
            body: JSON.stringify({ key, value }),
        });
        setSaving(false);
    };

    if (loading) return <div className="animate-pulse h-64 rounded-2xl bg-muted/30" />;

    const settingFields = [
        { key: 'clinic_hours', label: 'Godziny otwarcia', placeholder: 'Pon-Pt: 8:00-18:00' },
        { key: 'clinic_address', label: 'Adres', placeholder: 'ul. Przykładowa 1, Szczecin' },
        { key: 'clinic_phone', label: 'Telefon', placeholder: '+48 91 XXX XX XX' },
        { key: 'clinic_email', label: 'Email', placeholder: 'kontakt@artmedicalcenter.pl' },
    ];

    return (
        <div>
            <h2 className="text-2xl font-bold mb-6">Ustawienia</h2>
            <div className="bg-white/60 dark:bg-white/5 rounded-2xl border border-border/20 p-6 space-y-6">
                {settingFields.map((field) => (
                    <div key={field.key}>
                        <label className="block text-sm font-semibold mb-1">{field.label}</label>
                        <div className="flex gap-2">
                            <input
                                value={settings[field.key] || ''}
                                onChange={(e) =>
                                    setSettings({ ...settings, [field.key]: e.target.value })
                                }
                                placeholder={field.placeholder}
                                className="flex-1 px-3 py-2 rounded-xl border border-border/30 bg-white/50 text-sm"
                            />
                            <button
                                onClick={() => handleSave(field.key, settings[field.key] || '')}
                                disabled={saving}
                                className="px-4 py-2 bg-primary text-primary-foreground rounded-xl text-sm font-semibold disabled:opacity-50"
                            >
                                <Save className="w-4 h-4" />
                            </button>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
