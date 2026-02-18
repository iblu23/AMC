'use client';

import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Save, X, Eye, EyeOff } from 'lucide-react';

interface Article {
    id: number;
    title: string;
    slug: string;
    excerpt: string | null;
    is_published: number;
    published_at: string | null;
    author_name: string | null;
}

export default function NewsManager({ token }: { token: string }) {
    const [news, setNews] = useState<Article[]>([]);
    const [loading, setLoading] = useState(true);
    const [creating, setCreating] = useState(false);
    const [form, setForm] = useState({ title: '', excerpt: '', content: '', is_published: false });
    const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };

    const load = () => {
        setLoading(true);
        fetch('/api/news?published_only=false&limit=50', { headers })
            .then((r) => r.json())
            .then((d) => {
                if (d.success) setNews(d.data);
            })
            .finally(() => setLoading(false));
    };
    useEffect(() => {
        load();
    }, []);

    const handleCreate = async () => {
        const res = await fetch('/api/news', {
            method: 'POST',
            headers,
            body: JSON.stringify(form),
        });
        if ((await res.json()).success) {
            setCreating(false);
            setForm({ title: '', excerpt: '', content: '', is_published: false });
            load();
        }
    };

    const handleDelete = async (slug: string) => {
        if (!confirm('Usunąć artykuł?')) return;
        await fetch(`/api/news/${slug}`, { method: 'DELETE', headers });
        load();
    };

    const togglePublish = async (article: Article) => {
        await fetch(`/api/news/${article.id}`, {
            method: 'PUT',
            headers,
            body: JSON.stringify({ is_published: article.is_published ? false : true }),
        });
        load();
    };

    return (
        <div>
            <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold">Zarządzanie Aktualnościami</h2>
                <button
                    onClick={() => setCreating(true)}
                    className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-xl text-sm font-semibold"
                >
                    <Plus className="w-4 h-4" /> Nowy artykuł
                </button>
            </div>
            {creating && (
                <div className="mb-6 p-6 bg-white/60 dark:bg-white/5 rounded-2xl border border-border/20 space-y-4">
                    <input
                        placeholder="Tytuł"
                        value={form.title}
                        onChange={(e) => setForm({ ...form, title: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-border/30 bg-white/50 text-sm"
                    />
                    <input
                        placeholder="Zajawka"
                        value={form.excerpt}
                        onChange={(e) => setForm({ ...form, excerpt: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-border/30 bg-white/50 text-sm"
                    />
                    <textarea
                        placeholder="Treść"
                        value={form.content}
                        onChange={(e) => setForm({ ...form, content: e.target.value })}
                        rows={6}
                        className="w-full px-3 py-2 rounded-xl border border-border/30 bg-white/50 text-sm resize-none"
                    />
                    <label className="flex items-center gap-2 text-sm">
                        <input
                            type="checkbox"
                            checked={form.is_published}
                            onChange={(e) => setForm({ ...form, is_published: e.target.checked })}
                        />{' '}
                        Opublikuj od razu
                    </label>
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
                    {news.map((article) => (
                        <div
                            key={article.id}
                            className="flex items-center justify-between p-4 bg-white/60 dark:bg-white/5 rounded-xl border border-border/20"
                        >
                            <div className="flex-1">
                                <div className="flex items-center gap-2">
                                    <p className="font-semibold">{article.title}</p>
                                    {article.is_published ? (
                                        <span className="px-2 py-0.5 text-xs bg-green-500/10 text-green-600 rounded-full">
                                            Opublikowany
                                        </span>
                                    ) : (
                                        <span className="px-2 py-0.5 text-xs bg-yellow-500/10 text-yellow-600 rounded-full">
                                            Szkic
                                        </span>
                                    )}
                                </div>
                                <p className="text-sm text-muted-foreground">
                                    {article.published_at
                                        ? new Date(article.published_at).toLocaleDateString('pl-PL')
                                        : 'Nie opublikowano'}
                                    {article.author_name ? ` · ${article.author_name}` : ''}
                                </p>
                            </div>
                            <div className="flex items-center gap-2">
                                <button
                                    onClick={() => togglePublish(article)}
                                    className="p-2 hover:bg-muted/50 rounded-lg"
                                >
                                    {article.is_published ? (
                                        <EyeOff className="w-4 h-4 text-yellow-500" />
                                    ) : (
                                        <Eye className="w-4 h-4 text-green-500" />
                                    )}
                                </button>
                                <button className="p-2 text-primary hover:bg-primary/10 rounded-lg">
                                    <Pencil className="w-4 h-4" />
                                </button>
                                <button
                                    onClick={() => handleDelete(article.slug)}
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
