'use client';

import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
    adminApi,
    type ClientMessage,
    type ClientMessagesResponse,
    type ClientMessageStatus,
} from '../../services/adminApi';
import {
    AlertCircle,
    Archive,
    ArrowDown,
    ArrowUp,
    ArrowUpDown,
    Download,
    Eye,
    Mail,
    MailOpen,
    RefreshCw,
    Search,
    Trash2,
    X,
} from 'lucide-react';

type SortField = 'createdAt' | 'name' | 'email' | 'subject' | 'status';

interface ClientMessagesManagerProps {
    onUnreadCountChange?: (count: number) => void;
}

const EMPTY_RESPONSE: ClientMessagesResponse = {
    items: [],
    unreadCount: 0,
    page: 1,
    limit: 25,
    total: 0,
    totalPages: 1,
};

function formatDateTime(value: string) {
    return new Intl.DateTimeFormat('pl-PL', {
        dateStyle: 'medium',
        timeStyle: 'short',
    }).format(new Date(value));
}

function truncateMessage(value: string, maxLength = 120) {
    return value.length <= maxLength ? value : `${value.slice(0, maxLength - 1)}…`;
}

function getStatusClasses(status: ClientMessageStatus) {
    switch (status) {
        case 'new':
            return 'bg-[#EAF1FB] text-[#1D5394]';
        case 'read':
            return 'bg-[#EAF6EF] text-[#0F7A52]';
        case 'archived':
            return 'bg-[#F0F4F8] text-[#5A6A7E]';
        default:
            return 'bg-[#F0F4F8] text-[#5A6A7E]';
    }
}

function getNextUnreadCount(
    unreadCount: number,
    currentStatus: ClientMessageStatus,
    nextStatus: ClientMessageStatus
) {
    if (currentStatus === nextStatus) {
        return unreadCount;
    }

    if (currentStatus === 'new' && nextStatus !== 'new') {
        return Math.max(0, unreadCount - 1);
    }

    if (currentStatus !== 'new' && nextStatus === 'new') {
        return unreadCount + 1;
    }

    return unreadCount;
}

export default function ClientMessagesManager({ onUnreadCountChange }: ClientMessagesManagerProps) {
    const { t } = useTranslation();
    const [data, setData] = useState<ClientMessagesResponse>(EMPTY_RESPONSE);
    const [loading, setLoading] = useState(true);
    const [searchInput, setSearchInput] = useState('');
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState<'all' | ClientMessageStatus>('all');
    const [fromDate, setFromDate] = useState('');
    const [toDate, setToDate] = useState('');
    const [sortBy, setSortBy] = useState<SortField>('createdAt');
    const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
    const [page, setPage] = useState(1);
    const [selectedMessage, setSelectedMessage] = useState<ClientMessage | null>(null);
    const [statusMessage, setStatusMessage] = useState<{
        type: 'success' | 'error';
        text: string;
    } | null>(null);
    const [isExporting, setIsExporting] = useState(false);
    const [actionMessageId, setActionMessageId] = useState<number | null>(null);

    useEffect(() => {
        const timeoutId = window.setTimeout(() => {
            setPage(1);
            setSearch(searchInput.trim());
        }, 300);

        return () => window.clearTimeout(timeoutId);
    }, [searchInput]);

    useEffect(() => {
        void loadMessages();
    }, [page, search, statusFilter, fromDate, toDate, sortBy, sortOrder]);

    useEffect(() => {
        onUnreadCountChange?.(data.unreadCount);
    }, [data.unreadCount, onUnreadCountChange]);

    const activeFilters = useMemo(
        () => ({
            search: search || undefined,
            status: statusFilter === 'all' ? undefined : statusFilter,
            from: fromDate || undefined,
            to: toDate || undefined,
            sortBy,
            sortOrder,
        }),
        [fromDate, search, sortBy, sortOrder, statusFilter, toDate]
    );

    const loadMessages = async () => {
        try {
            setLoading(true);
            const response = await adminApi.getClientMessages({
                ...activeFilters,
                page,
                limit: 25,
            });

            if (response.data) {
                setData(response.data);
                if (selectedMessage) {
                    const refreshedSelection = response.data.items.find(
                        (item) => item.id === selectedMessage.id
                    );
                    setSelectedMessage(refreshedSelection ?? selectedMessage);
                }
            }
        } catch (error) {
            const message =
                error instanceof Error
                    ? error.message
                    : t('admin.clientMessages.loadError', {
                          defaultValue: 'Nie udało się załadować wiadomości klientów.',
                      });
            setStatusMessage({ type: 'error', text: message });
        } finally {
            setLoading(false);
        }
    };

    const handleSort = (field: SortField) => {
        setPage(1);
        if (sortBy === field) {
            setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
            return;
        }
        setSortBy(field);
        setSortOrder(field === 'createdAt' ? 'desc' : 'asc');
    };

    const getSortIcon = (field: SortField) => {
        if (sortBy !== field) {
            return <ArrowUpDown size={14} className="text-[#8FA0B4]" />;
        }

        return sortOrder === 'asc' ? (
            <ArrowUp size={14} className="text-[#1D5394]" />
        ) : (
            <ArrowDown size={14} className="text-[#1D5394]" />
        );
    };

    const syncUpdatedMessage = (updated: ClientMessage, previousStatus: ClientMessageStatus) => {
        setData((current) => ({
            ...current,
            items: current.items.map((item) => (item.id === updated.id ? updated : item)),
            unreadCount: getNextUnreadCount(current.unreadCount, previousStatus, updated.status),
        }));
        setSelectedMessage((current) => (current?.id === updated.id ? updated : current));
    };

    const handleUpdateStatus = async (
        message: ClientMessage,
        status: ClientMessageStatus,
        options?: { quiet?: boolean }
    ) => {
        if (message.status === status) {
            return;
        }

        try {
            setActionMessageId(message.id);
            const response = await adminApi.updateClientMessageStatus(message.id, status);
            if (response.data) {
                syncUpdatedMessage(response.data, message.status);
                if (!options?.quiet) {
                    setStatusMessage({
                        type: 'success',
                        text: t('admin.clientMessages.statusUpdated', {
                            defaultValue: 'Status wiadomości został zaktualizowany.',
                        }),
                    });
                }
            }
        } catch (error) {
            setStatusMessage({
                type: 'error',
                text:
                    error instanceof Error
                        ? error.message
                        : t('admin.clientMessages.statusUpdateError', {
                              defaultValue: 'Nie udało się zaktualizować statusu wiadomości.',
                          }),
            });
        } finally {
            setActionMessageId(null);
        }
    };

    const handleDelete = async (message: ClientMessage) => {
        const confirmed = window.confirm(
            t('admin.clientMessages.confirmDelete', {
                defaultValue: 'Czy na pewno chcesz usunąć tę wiadomość?',
            })
        );
        if (!confirmed) {
            return;
        }

        try {
            setActionMessageId(message.id);
            await adminApi.deleteClientMessage(message.id);
            setData((current) => {
                const nextItems = current.items.filter((item) => item.id !== message.id);
                const nextTotal = Math.max(0, current.total - 1);
                const nextUnreadCount =
                    message.status === 'new'
                        ? Math.max(0, current.unreadCount - 1)
                        : current.unreadCount;

                return {
                    ...current,
                    items: nextItems,
                    total: nextTotal,
                    unreadCount: nextUnreadCount,
                    totalPages: Math.max(1, Math.ceil(nextTotal / current.limit)),
                };
            });
            setSelectedMessage((current) => (current?.id === message.id ? null : current));
            setStatusMessage({
                type: 'success',
                text: t('admin.clientMessages.deleted', {
                    defaultValue: 'Wiadomość została usunięta.',
                }),
            });

            if (data.items.length === 1 && page > 1) {
                setPage((current) => Math.max(1, current - 1));
            }
        } catch (error) {
            setStatusMessage({
                type: 'error',
                text:
                    error instanceof Error
                        ? error.message
                        : t('admin.clientMessages.deleteError', {
                              defaultValue: 'Nie udało się usunąć wiadomości.',
                          }),
            });
        } finally {
            setActionMessageId(null);
        }
    };

    const handleExport = async () => {
        try {
            setIsExporting(true);
            const response = await adminApi.exportClientMessages(activeFilters);
            if (!response.data) {
                throw new Error(
                    t('admin.clientMessages.exportError', {
                        defaultValue: 'Eksport wiadomości nie powiódł się.',
                    })
                );
            }

            const url = URL.createObjectURL(response.data);
            const link = document.createElement('a');
            link.href = url;
            link.download = `client-messages-${new Date().toISOString().slice(0, 10)}.csv`;
            link.click();
            URL.revokeObjectURL(url);
        } catch (error) {
            setStatusMessage({
                type: 'error',
                text:
                    error instanceof Error
                        ? error.message
                        : t('admin.clientMessages.exportError', {
                              defaultValue: 'Eksport wiadomości nie powiódł się.',
                          }),
            });
        } finally {
            setIsExporting(false);
        }
    };

    const handleSelectMessage = async (message: ClientMessage) => {
        setSelectedMessage(message);
        if (message.status === 'new') {
            await handleUpdateStatus(message, 'read', { quiet: true });
        }
    };

    if (loading && data.total === 0) {
        return (
            <div className="flex justify-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-2 border-[#E2E6EA] border-t-[#1D5394]" />
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                <div>
                    <h2 className="text-xl sm:text-2xl font-bold text-[#1A2332]">
                        {t('admin.clientMessages.title', {
                            defaultValue: 'Wiadomości klientów',
                        })}
                    </h2>
                    <p className="mt-1 text-sm text-[#5A6A7E]">
                        {t('admin.clientMessages.subtitle', {
                            defaultValue:
                                'Przeglądaj zgłoszenia z formularza kontaktowego, oznaczaj je jako przeczytane i eksportuj do CSV.',
                        })}
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <div className="inline-flex items-center gap-2 px-3 py-2 rounded-full bg-[#EAF1FB] text-[#1D5394] text-sm font-medium">
                        <Mail size={16} />
                        {t('admin.clientMessages.unreadCount', {
                            defaultValue: 'Nieprzeczytane: {{count}}',
                            count: data.unreadCount,
                        })}
                    </div>
                    <button
                        onClick={() => void loadMessages()}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#DDE2E8] bg-white text-[#1A2332] hover:bg-[#F7F9FB]"
                    >
                        <RefreshCw size={16} />
                        {t('admin.clientMessages.refresh', { defaultValue: 'Odśwież' })}
                    </button>
                    <button
                        onClick={() => void handleExport()}
                        disabled={isExporting}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#1D5394] text-white hover:bg-[#174680] disabled:opacity-60"
                    >
                        <Download size={16} />
                        {isExporting
                            ? t('admin.clientMessages.exporting', { defaultValue: 'Eksport...' })
                            : t('admin.clientMessages.export', { defaultValue: 'Eksport CSV' })}
                    </button>
                </div>
            </div>

            {statusMessage && (
                <div
                    className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-sm ${
                        statusMessage.type === 'error'
                            ? 'border-red-200 bg-red-50 text-red-700'
                            : 'border-[#D1E7D9] bg-[#EAF6EF] text-[#0F7A52]'
                    }`}
                    role="alert"
                >
                    <AlertCircle size={16} className="mt-0.5 flex-shrink-0" />
                    <span>{statusMessage.text}</span>
                </div>
            )}

            <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_360px] gap-6">
                <div className="bg-white border border-[#E8ECF0] rounded-2xl shadow-[0_1px_4px_rgba(45,65,90,0.08)] overflow-hidden">
                    <div className="p-4 sm:p-5 border-b border-[#E8ECF0] space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-3">
                            <label className="relative xl:col-span-2">
                                <Search
                                    size={16}
                                    className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8FA0B4]"
                                />
                                <input
                                    value={searchInput}
                                    onChange={(event) => setSearchInput(event.target.value)}
                                    placeholder={t('admin.clientMessages.searchPlaceholder', {
                                        defaultValue:
                                            'Szukaj po nadawcy, emailu, temacie lub treści',
                                    })}
                                    className="w-full rounded-lg border border-[#DDE2E8] bg-white pl-10 pr-3 py-2.5 text-sm text-[#1A2332] outline-none focus:border-[#1D5394]"
                                />
                            </label>

                            <select
                                value={statusFilter}
                                onChange={(event) => {
                                    setPage(1);
                                    setStatusFilter(
                                        event.target.value as 'all' | ClientMessageStatus
                                    );
                                }}
                                className="rounded-lg border border-[#DDE2E8] bg-white px-3 py-2.5 text-sm text-[#1A2332] outline-none focus:border-[#1D5394]"
                            >
                                <option value="all">
                                    {t('admin.clientMessages.filters.allStatuses', {
                                        defaultValue: 'Wszystkie statusy',
                                    })}
                                </option>
                                <option value="new">
                                    {t('admin.clientMessages.status.new', {
                                        defaultValue: 'Nowa',
                                    })}
                                </option>
                                <option value="read">
                                    {t('admin.clientMessages.status.read', {
                                        defaultValue: 'Przeczytana',
                                    })}
                                </option>
                                <option value="archived">
                                    {t('admin.clientMessages.status.archived', {
                                        defaultValue: 'Zarchiwizowana',
                                    })}
                                </option>
                            </select>

                            <input
                                type="date"
                                value={fromDate}
                                onChange={(event) => {
                                    setPage(1);
                                    setFromDate(event.target.value);
                                }}
                                className="rounded-lg border border-[#DDE2E8] bg-white px-3 py-2.5 text-sm text-[#1A2332] outline-none focus:border-[#1D5394]"
                                aria-label={t('admin.clientMessages.filters.from', {
                                    defaultValue: 'Data od',
                                })}
                            />

                            <input
                                type="date"
                                value={toDate}
                                onChange={(event) => {
                                    setPage(1);
                                    setToDate(event.target.value);
                                }}
                                className="rounded-lg border border-[#DDE2E8] bg-white px-3 py-2.5 text-sm text-[#1A2332] outline-none focus:border-[#1D5394]"
                                aria-label={t('admin.clientMessages.filters.to', {
                                    defaultValue: 'Data do',
                                })}
                            />
                        </div>

                        <div className="flex items-center justify-between text-sm text-[#5A6A7E]">
                            <span>
                                {t('admin.clientMessages.totalCount', {
                                    defaultValue: 'Łącznie wiadomości: {{count}}',
                                    count: data.total,
                                })}
                            </span>
                            <span>
                                {t('admin.clientMessages.pageInfo', {
                                    defaultValue: 'Strona {{page}} z {{totalPages}}',
                                    page: data.page,
                                    totalPages: data.totalPages,
                                })}
                            </span>
                        </div>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="min-w-full text-sm">
                            <thead className="bg-[#F7F9FB] text-[#5A6A7E]">
                                <tr>
                                    {(
                                        [
                                            ['name', 'Nadawca'],
                                            ['email', 'Email'],
                                            ['subject', 'Temat'],
                                            ['status', 'Status'],
                                            ['createdAt', 'Data'],
                                        ] as const
                                    ).map(([field, label]) => (
                                        <th
                                            key={field}
                                            className="px-4 py-3 text-left font-semibold whitespace-nowrap"
                                        >
                                            <button
                                                onClick={() => handleSort(field)}
                                                className="inline-flex items-center gap-1.5"
                                            >
                                                <span>
                                                    {t(`admin.clientMessages.columns.${field}`, {
                                                        defaultValue: label,
                                                    })}
                                                </span>
                                                {getSortIcon(field)}
                                            </button>
                                        </th>
                                    ))}
                                    <th className="px-4 py-3 text-left font-semibold">
                                        {t('admin.clientMessages.columns.message', {
                                            defaultValue: 'Treść',
                                        })}
                                    </th>
                                    <th className="px-4 py-3 text-right font-semibold">
                                        {t('admin.clientMessages.columns.actions', {
                                            defaultValue: 'Akcje',
                                        })}
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {data.items.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan={7}
                                            className="px-4 py-12 text-center text-[#8FA0B4]"
                                        >
                                            {t('admin.clientMessages.empty', {
                                                defaultValue:
                                                    'Brak wiadomości spełniających wybrane kryteria.',
                                            })}
                                        </td>
                                    </tr>
                                ) : (
                                    data.items.map((message) => (
                                        <tr
                                            key={message.id}
                                            className={`border-t border-[#EEF2F6] hover:bg-[#FAFBFC] ${message.status === 'new' ? 'bg-[#FCFDFF]' : ''}`}
                                        >
                                            <td className="px-4 py-3 align-top">
                                                <div className="font-medium text-[#1A2332]">
                                                    {message.name}
                                                </div>
                                            </td>
                                            <td className="px-4 py-3 align-top text-[#1D5394]">
                                                <a href={`mailto:${message.email}`}>
                                                    {message.email}
                                                </a>
                                            </td>
                                            <td className="px-4 py-3 align-top text-[#1A2332]">
                                                {message.subject}
                                            </td>
                                            <td className="px-4 py-3 align-top">
                                                <span
                                                    className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${getStatusClasses(message.status)}`}
                                                >
                                                    {t(
                                                        `admin.clientMessages.status.${message.status}`,
                                                        {
                                                            defaultValue:
                                                                message.status === 'new'
                                                                    ? 'Nowa'
                                                                    : message.status === 'read'
                                                                      ? 'Przeczytana'
                                                                      : 'Zarchiwizowana',
                                                        }
                                                    )}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3 align-top whitespace-nowrap text-[#5A6A7E]">
                                                {formatDateTime(message.createdAt)}
                                            </td>
                                            <td className="px-4 py-3 align-top text-[#5A6A7E] max-w-[22rem]">
                                                {truncateMessage(message.message)}
                                            </td>
                                            <td className="px-4 py-3 align-top">
                                                <div className="flex justify-end gap-2">
                                                    <button
                                                        onClick={() =>
                                                            void handleSelectMessage(message)
                                                        }
                                                        className="inline-flex items-center gap-1 rounded-lg border border-[#DDE2E8] px-3 py-2 text-[#1A2332] hover:bg-[#F7F9FB]"
                                                        aria-label={t(
                                                            'admin.clientMessages.actions.view',
                                                            {
                                                                defaultValue: 'Pokaż szczegóły',
                                                            }
                                                        )}
                                                    >
                                                        <Eye size={15} />
                                                    </button>
                                                    {message.status === 'new' && (
                                                        <button
                                                            onClick={() =>
                                                                void handleUpdateStatus(
                                                                    message,
                                                                    'read'
                                                                )
                                                            }
                                                            disabled={
                                                                actionMessageId === message.id
                                                            }
                                                            className="inline-flex items-center gap-1 rounded-lg border border-[#DDE2E8] px-3 py-2 text-[#1A2332] hover:bg-[#F7F9FB] disabled:opacity-50"
                                                            aria-label={t(
                                                                'admin.clientMessages.actions.markRead',
                                                                {
                                                                    defaultValue:
                                                                        'Oznacz jako przeczytaną',
                                                                }
                                                            )}
                                                        >
                                                            <MailOpen size={15} />
                                                        </button>
                                                    )}
                                                    <button
                                                        onClick={() => void handleDelete(message)}
                                                        disabled={actionMessageId === message.id}
                                                        className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-3 py-2 text-red-700 hover:bg-red-50 disabled:opacity-50"
                                                        aria-label={t(
                                                            'admin.clientMessages.actions.delete',
                                                            {
                                                                defaultValue: 'Usuń wiadomość',
                                                            }
                                                        )}
                                                    >
                                                        <Trash2 size={15} />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    <div className="flex items-center justify-between px-4 py-4 border-t border-[#E8ECF0] bg-[#FBFCFD]">
                        <button
                            onClick={() => setPage((current) => Math.max(1, current - 1))}
                            disabled={page <= 1}
                            className="px-4 py-2 rounded-lg border border-[#DDE2E8] text-[#1A2332] hover:bg-white disabled:opacity-50"
                        >
                            {t('admin.clientMessages.pagination.previous', {
                                defaultValue: 'Poprzednia',
                            })}
                        </button>
                        <button
                            onClick={() =>
                                setPage((current) => Math.min(data.totalPages, current + 1))
                            }
                            disabled={page >= data.totalPages}
                            className="px-4 py-2 rounded-lg border border-[#DDE2E8] text-[#1A2332] hover:bg-white disabled:opacity-50"
                        >
                            {t('admin.clientMessages.pagination.next', {
                                defaultValue: 'Następna',
                            })}
                        </button>
                    </div>
                </div>

                <div className="bg-white border border-[#E8ECF0] rounded-2xl shadow-[0_1px_4px_rgba(45,65,90,0.08)] overflow-hidden">
                    <div className="flex items-center justify-between px-5 py-4 border-b border-[#E8ECF0]">
                        <div>
                            <h3 className="text-lg font-semibold text-[#1A2332]">
                                {t('admin.clientMessages.detailsTitle', {
                                    defaultValue: 'Szczegóły wiadomości',
                                })}
                            </h3>
                            <p className="text-sm text-[#8FA0B4]">
                                {selectedMessage
                                    ? formatDateTime(selectedMessage.createdAt)
                                    : t('admin.clientMessages.detailsPlaceholder', {
                                          defaultValue:
                                              'Wybierz wiadomość z listy, aby zobaczyć pełną treść.',
                                      })}
                            </p>
                        </div>
                        {selectedMessage && (
                            <button
                                onClick={() => setSelectedMessage(null)}
                                className="rounded-lg p-2 text-[#8FA0B4] hover:bg-[#F7F9FB]"
                                aria-label={t('admin.clientMessages.closeDetails', {
                                    defaultValue: 'Zamknij szczegóły',
                                })}
                            >
                                <X size={18} />
                            </button>
                        )}
                    </div>

                    {selectedMessage ? (
                        <div className="p-5 space-y-5">
                            <div className="space-y-3">
                                <div>
                                    <p className="text-xs uppercase tracking-widest text-[#8FA0B4] font-semibold">
                                        {t('admin.clientMessages.columns.name', {
                                            defaultValue: 'Nadawca',
                                        })}
                                    </p>
                                    <p className="mt-1 text-[#1A2332] font-medium">
                                        {selectedMessage.name}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-xs uppercase tracking-widest text-[#8FA0B4] font-semibold">
                                        Email
                                    </p>
                                    <a
                                        href={`mailto:${selectedMessage.email}?subject=${encodeURIComponent(`Re: ${selectedMessage.subject}`)}`}
                                        className="mt-1 inline-flex text-[#1D5394] hover:underline"
                                    >
                                        {selectedMessage.email}
                                    </a>
                                </div>
                                <div>
                                    <p className="text-xs uppercase tracking-widest text-[#8FA0B4] font-semibold">
                                        {t('admin.clientMessages.columns.subject', {
                                            defaultValue: 'Temat',
                                        })}
                                    </p>
                                    <p className="mt-1 text-[#1A2332]">{selectedMessage.subject}</p>
                                </div>
                                <div>
                                    <p className="text-xs uppercase tracking-widest text-[#8FA0B4] font-semibold">
                                        {t('admin.clientMessages.columns.status', {
                                            defaultValue: 'Status',
                                        })}
                                    </p>
                                    <span
                                        className={`mt-2 inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${getStatusClasses(selectedMessage.status)}`}
                                    >
                                        {t(
                                            `admin.clientMessages.status.${selectedMessage.status}`,
                                            {
                                                defaultValue:
                                                    selectedMessage.status === 'new'
                                                        ? 'Nowa'
                                                        : selectedMessage.status === 'read'
                                                          ? 'Przeczytana'
                                                          : 'Zarchiwizowana',
                                            }
                                        )}
                                    </span>
                                </div>
                            </div>

                            <div>
                                <p className="text-xs uppercase tracking-widest text-[#8FA0B4] font-semibold mb-2">
                                    {t('admin.clientMessages.columns.message', {
                                        defaultValue: 'Treść',
                                    })}
                                </p>
                                <div className="rounded-xl border border-[#E8ECF0] bg-[#FBFCFD] p-4 text-sm leading-6 text-[#1A2332] whitespace-pre-wrap break-words">
                                    {selectedMessage.message}
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <button
                                    onClick={() => void handleUpdateStatus(selectedMessage, 'read')}
                                    disabled={
                                        selectedMessage.status === 'read' ||
                                        actionMessageId === selectedMessage.id
                                    }
                                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#DDE2E8] px-4 py-3 text-[#1A2332] hover:bg-[#F7F9FB] disabled:opacity-50"
                                >
                                    <MailOpen size={16} />
                                    {t('admin.clientMessages.actions.markRead', {
                                        defaultValue: 'Oznacz jako przeczytaną',
                                    })}
                                </button>
                                <button
                                    onClick={() =>
                                        void handleUpdateStatus(selectedMessage, 'archived')
                                    }
                                    disabled={
                                        selectedMessage.status === 'archived' ||
                                        actionMessageId === selectedMessage.id
                                    }
                                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#DDE2E8] px-4 py-3 text-[#1A2332] hover:bg-[#F7F9FB] disabled:opacity-50"
                                >
                                    <Archive size={16} />
                                    {t('admin.clientMessages.actions.archive', {
                                        defaultValue: 'Archiwizuj',
                                    })}
                                </button>
                            </div>

                            <button
                                onClick={() => void handleDelete(selectedMessage)}
                                disabled={actionMessageId === selectedMessage.id}
                                className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-red-600 px-4 py-3 text-white hover:bg-red-700 disabled:opacity-50"
                            >
                                <Trash2 size={16} />
                                {t('admin.clientMessages.actions.delete', {
                                    defaultValue: 'Usuń wiadomość',
                                })}
                            </button>
                        </div>
                    ) : (
                        <div className="p-8 text-center text-[#8FA0B4]">
                            <Mail size={28} className="mx-auto mb-3 opacity-70" />
                            <p>
                                {t('admin.clientMessages.detailsPlaceholder', {
                                    defaultValue:
                                        'Wybierz wiadomość z listy, aby zobaczyć pełną treść.',
                                })}
                            </p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
