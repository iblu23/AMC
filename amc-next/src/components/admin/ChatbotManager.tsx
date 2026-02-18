'use client';

import { useEffect, useState } from 'react';
import { Save, Bot } from 'lucide-react';

interface ChatbotConfig {
    enabled: boolean;
    model: string;
    systemPrompt: string;
    maxTokens: number;
    temperature: number;
    welcomeMessage: string;
}

export default function ChatbotManager({ token }: { token: string }) {
    const [config, setConfig] = useState<ChatbotConfig>({
        enabled: false,
        model: 'gpt-4o-mini',
        systemPrompt: '',
        maxTokens: 500,
        temperature: 0.7,
        welcomeMessage: 'Witaj! Jak mogę Ci pomóc?',
    });
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };

    useEffect(() => {
        fetch('/api/chatbot/config', { headers })
            .then((r) => r.json())
            .then((d) => {
                if (d.success && d.data) setConfig({ ...config, ...d.data });
            })
            .finally(() => setLoading(false));
    }, []);

    const handleSave = async () => {
        setSaving(true);
        await fetch('/api/chatbot/config', {
            method: 'PUT',
            headers,
            body: JSON.stringify(config),
        });
        setSaving(false);
    };

    if (loading) return <div className="animate-pulse h-64 rounded-2xl bg-muted/30" />;

    return (
        <div>
            <div className="flex items-center gap-3 mb-6">
                <Bot className="w-6 h-6 text-primary" />
                <h2 className="text-2xl font-bold">AI Chatbot</h2>
            </div>
            <div className="bg-white/60 dark:bg-white/5 rounded-2xl border border-border/20 p-6 space-y-6">
                <div className="flex items-center justify-between">
                    <div>
                        <p className="font-semibold">Chatbot aktywny</p>
                        <p className="text-sm text-muted-foreground">
                            Włącz/wyłącz chatbot na stronie
                        </p>
                    </div>
                    <button
                        onClick={() => setConfig({ ...config, enabled: !config.enabled })}
                        className={`w-12 h-6 rounded-full transition-colors ${config.enabled ? 'bg-primary' : 'bg-muted'}`}
                    >
                        <div
                            className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${config.enabled ? 'translate-x-6' : 'translate-x-0.5'}`}
                        />
                    </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-semibold mb-1">Model</label>
                        <select
                            value={config.model}
                            onChange={(e) => setConfig({ ...config, model: e.target.value })}
                            className="w-full px-3 py-2 rounded-xl border border-border/30 bg-white/50 text-sm"
                        >
                            <option value="gpt-4o-mini">GPT-4o Mini</option>
                            <option value="gpt-4o">GPT-4o</option>
                            <option value="gpt-3.5-turbo">GPT-3.5 Turbo</option>
                        </select>
                    </div>
                    <div>
                        <label className="block text-sm font-semibold mb-1">
                            Temperatura ({config.temperature})
                        </label>
                        <input
                            type="range"
                            min="0"
                            max="1"
                            step="0.1"
                            value={config.temperature}
                            onChange={(e) =>
                                setConfig({ ...config, temperature: parseFloat(e.target.value) })
                            }
                            className="w-full"
                        />
                    </div>
                </div>
                <div>
                    <label className="block text-sm font-semibold mb-1">Wiadomość powitalna</label>
                    <input
                        value={config.welcomeMessage}
                        onChange={(e) => setConfig({ ...config, welcomeMessage: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-border/30 bg-white/50 text-sm"
                    />
                </div>
                <div>
                    <label className="block text-sm font-semibold mb-1">System Prompt</label>
                    <textarea
                        value={config.systemPrompt}
                        onChange={(e) => setConfig({ ...config, systemPrompt: e.target.value })}
                        rows={6}
                        className="w-full px-3 py-2 rounded-xl border border-border/30 bg-white/50 text-sm resize-none font-mono"
                    />
                </div>
                <button
                    onClick={handleSave}
                    disabled={saving}
                    className="flex items-center gap-2 px-6 py-2 bg-primary text-primary-foreground rounded-xl text-sm font-semibold disabled:opacity-50"
                >
                    <Save className="w-4 h-4" /> {saving ? 'Zapisywanie...' : 'Zapisz konfigurację'}
                </button>
            </div>
        </div>
    );
}
