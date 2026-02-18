'use client';

import { useState, useEffect, useOptimistic, useTransition } from 'react';
import { syncTestimonials, SyncResult } from '@/app/actions/syncTestimonials';
import { RefreshCw, Trash2, Star, CheckCircle, XCircle, Clock } from 'lucide-react';

interface Testimonial {
  id: string;
  externalId: string;
  author: string;
  text: string;
  rating: number;
  source: string;
  date: string;
  isApproved: boolean;
  createdAt: string;
  updatedAt: string;
}

interface TestimonialsManagerProps {
  token: string;
}

export default function TestimonialsManager({ token }: TestimonialsManagerProps) {
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [syncResult, setSyncResult] = useState<SyncResult | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const [isPending, startTransition] = useTransition();

  const [optimisticTestimonials, setOptimisticApproval] = useOptimistic(
    testimonials,
    (state: Testimonial[], { id, isApproved }: { id: string; isApproved: boolean }) =>
      state.map((t) => (t.id === id ? { ...t, isApproved } : t))
  );

  const fetchTestimonials = async () => {
    try {
      const res = await fetch('/api/testimonials', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success) {
        setTestimonials(data.data);
      }
    } catch (err) {
      console.error('Failed to fetch testimonials:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTestimonials();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  // Cooldown timer
  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const handleSync = async () => {
    if (syncing || cooldown > 0) return;
    setSyncing(true);
    setSyncResult(null);

    try {
      const result = await syncTestimonials();
      setSyncResult(result);
      if (result.cooldownRemaining) {
        setCooldown(result.cooldownRemaining);
      } else if (result.success) {
        setCooldown(300); // 5 min cooldown on success
        await fetchTestimonials();
      }
    } catch {
      setSyncResult({ success: false, synced: 0, total: 0, error: 'Sync failed unexpectedly' });
    } finally {
      setSyncing(false);
    }
  };

  const handleToggleApproval = async (id: string, currentApproved: boolean) => {
    const newApproved = !currentApproved;

    startTransition(async () => {
      setOptimisticApproval({ id, isApproved: newApproved });

      try {
        const res = await fetch(`/api/testimonials/${id}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ isApproved: newApproved }),
        });
        const data = await res.json();
        if (data.success) {
          setTestimonials((prev) =>
            prev.map((t) => (t.id === id ? { ...t, isApproved: newApproved } : t))
          );
        }
      } catch (err) {
        console.error('Failed to toggle approval:', err);
        // Revert on error
        setTestimonials((prev) => [...prev]);
      }
    });
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Czy na pewno chcesz usunąć tę opinię?')) return;

    try {
      const res = await fetch(`/api/testimonials/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success) {
        setTestimonials((prev) => prev.filter((t) => t.id !== id));
      }
    } catch (err) {
      console.error('Failed to delete testimonial:', err);
    }
  };

  const approvedCount = optimisticTestimonials.filter((t) => t.isApproved).length;
  const avgRating =
    optimisticTestimonials.length > 0
      ? (optimisticTestimonials.reduce((sum, t) => sum + t.rating, 0) / optimisticTestimonials.length).toFixed(1)
      : '0';

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-pulse text-muted-foreground">Ładowanie opinii...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-foreground">Opinie pacjentów</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Zarządzaj opiniami z Google Maps zsynchronizowanymi przez Apify
          </p>
        </div>
        <button
          onClick={handleSync}
          disabled={syncing || cooldown > 0}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary text-primary-foreground rounded-xl font-semibold text-sm shadow-md hover:shadow-lg transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {syncing ? (
            <RefreshCw className="w-4 h-4 animate-spin" />
          ) : cooldown > 0 ? (
            <Clock className="w-4 h-4" />
          ) : (
            <RefreshCw className="w-4 h-4" />
          )}
          {syncing
            ? 'Synchronizacja...'
            : cooldown > 0
              ? `Odczekaj ${Math.floor(cooldown / 60)}:${String(cooldown % 60).padStart(2, '0')}`
              : 'Synchronizuj z Google'}
        </button>
      </div>

      {/* Sync Result Banner */}
      {syncResult && (
        <div
          className={`p-4 rounded-xl border ${
            syncResult.success
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700'
              : 'bg-red-500/10 border-red-500/30 text-red-700'
          }`}
        >
          {syncResult.success
            ? `Zsynchronizowano ${syncResult.synced} z ${syncResult.total} opinii.`
            : `Błąd: ${syncResult.error}`}
        </div>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white/80 dark:bg-white/5 border border-border/20 rounded-xl p-4">
          <p className="text-xs text-muted-foreground uppercase tracking-wider">Łącznie opinii</p>
          <p className="text-2xl font-bold text-foreground mt-1">{optimisticTestimonials.length}</p>
        </div>
        <div className="bg-white/80 dark:bg-white/5 border border-border/20 rounded-xl p-4">
          <p className="text-xs text-muted-foreground uppercase tracking-wider">Zatwierdzone</p>
          <p className="text-2xl font-bold text-emerald-600 mt-1">{approvedCount}</p>
        </div>
        <div className="bg-white/80 dark:bg-white/5 border border-border/20 rounded-xl p-4">
          <p className="text-xs text-muted-foreground uppercase tracking-wider">Średnia ocena</p>
          <p className="text-2xl font-bold text-amber-500 mt-1 flex items-center gap-1">
            <Star className="w-5 h-5 fill-amber-400 text-amber-400" />
            {avgRating}
          </p>
        </div>
      </div>

      {/* Table */}
      {optimisticTestimonials.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground">
          <p className="text-lg">Brak opinii</p>
          <p className="text-sm mt-1">Kliknij &quot;Synchronizuj z Google&quot; aby pobrać opinie.</p>
        </div>
      ) : (
        <div className="bg-white/80 dark:bg-white/5 border border-border/20 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border/20 bg-muted/30">
                  <th className="text-left px-4 py-3 font-semibold text-muted-foreground">Autor</th>
                  <th className="text-left px-4 py-3 font-semibold text-muted-foreground">Opinia</th>
                  <th className="text-center px-4 py-3 font-semibold text-muted-foreground">Ocena</th>
                  <th className="text-center px-4 py-3 font-semibold text-muted-foreground">Źródło</th>
                  <th className="text-center px-4 py-3 font-semibold text-muted-foreground">Data</th>
                  <th className="text-center px-4 py-3 font-semibold text-muted-foreground">Status</th>
                  <th className="text-center px-4 py-3 font-semibold text-muted-foreground">Akcje</th>
                </tr>
              </thead>
              <tbody>
                {optimisticTestimonials.map((t) => (
                  <tr
                    key={t.id}
                    className="border-b border-border/10 hover:bg-muted/20 transition-colors"
                  >
                    <td className="px-4 py-3 font-medium text-foreground whitespace-nowrap">
                      {t.author}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground max-w-md">
                      <p className="line-clamp-2">{t.text}</p>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <div className="flex items-center justify-center gap-0.5">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star
                            key={i}
                            className={`w-3.5 h-3.5 ${
                              i < t.rating
                                ? 'fill-amber-400 text-amber-400'
                                : 'text-muted-foreground/30'
                            }`}
                          />
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-blue-500/10 text-blue-600">
                        {t.source}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center text-muted-foreground whitespace-nowrap">
                      {new Date(t.date).toLocaleDateString('pl-PL')}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <button
                        onClick={() => handleToggleApproval(t.id, t.isApproved)}
                        disabled={isPending}
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold transition-all duration-200 ${
                          t.isApproved
                            ? 'bg-emerald-500/15 text-emerald-600 hover:bg-emerald-500/25'
                            : 'bg-orange-500/15 text-orange-600 hover:bg-orange-500/25'
                        }`}
                      >
                        {t.isApproved ? (
                          <>
                            <CheckCircle className="w-3.5 h-3.5" />
                            Widoczna
                          </>
                        ) : (
                          <>
                            <XCircle className="w-3.5 h-3.5" />
                            Ukryta
                          </>
                        )}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <button
                        onClick={() => handleDelete(t.id)}
                        className="p-1.5 rounded-lg text-red-500/60 hover:text-red-500 hover:bg-red-500/10 transition-colors"
                        title="Usuń opinię"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
