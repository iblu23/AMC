import { logger } from '@/lib/client-logger';
import { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { useVirtualizer } from '@tanstack/react-virtual';
import { adminApi, type Booking } from '../../services/adminApi';
import {
    Calendar,
    Clock,
    User,
    Phone,
    Mail,
    Check,
    X,
    AlertCircle,
    Trash2,
    ShieldAlert,
    ArrowUpDown,
    ArrowUp,
    ArrowDown,
} from 'lucide-react';
import SaveStatusBar from '../../components/admin/SaveStatusBar';

/** Booking count above which the desktop table uses row virtualization. */
const VIRTUALIZE_TABLE_THRESHOLD = 50;

/** Max visible height (px) of the virtualized table container. */
const VIRTUALIZED_TABLE_HEIGHT = 600;

/** Estimated row height (px) for initial virtualizer layout. */
const ROW_ESTIMATE_HEIGHT = 56;

/* ---------- Virtualized booking table sub-component ---------- */

interface BookingTableProps {
    bookings: Booking[];
    selectedIds: number[];
    toggleSelectAll: () => void;
    toggleSelect: (id: number, e: React.MouseEvent) => void;
    setSelectedBooking: (booking: Booking) => void;
    handleSort: (col: 'date' | 'specialist' | 'status' | 'payment_status' | 'created') => void;
    getSortIcon: (
        col: 'date' | 'specialist' | 'status' | 'payment_status' | 'created'
    ) => React.ReactNode;
    getStatusColor: (status: string) => string;
    getStatusLabel: (status: string) => string;
    getPaymentStatusColor: (status: string) => string;
    getPaymentStatusLabel: (status: string) => string;
    t: (key: string, opts?: Record<string, unknown>) => string;
}

function BookingTable({
    bookings,
    selectedIds,
    toggleSelectAll,
    toggleSelect,
    setSelectedBooking,
    handleSort,
    getSortIcon,
    getStatusColor,
    getStatusLabel,
    getPaymentStatusColor,
    getPaymentStatusLabel,
    t,
}: BookingTableProps) {
    const tableContainerRef = useRef<HTMLDivElement>(null);
    const isVirtualized = bookings.length > VIRTUALIZE_TABLE_THRESHOLD;

    const rowVirtualizer = useVirtualizer({
        count: bookings.length,
        getScrollElement: () => tableContainerRef.current,
        estimateSize: () => ROW_ESTIMATE_HEIGHT,
        overscan: 10,
        getItemKey: (index) => bookings[index].id,
    });

    const virtualItems = rowVirtualizer.getVirtualItems();

    const paddingTop = isVirtualized && virtualItems.length > 0 ? virtualItems[0].start : 0;
    const paddingBottom =
        isVirtualized && virtualItems.length > 0
            ? rowVirtualizer.getTotalSize() - virtualItems[virtualItems.length - 1].end
            : 0;

    const renderRow = (
        booking: Booking,
        refCallback?: (node: HTMLTableRowElement | null) => void,
        dataIndex?: number
    ) => (
        <tr
            key={booking.id}
            ref={refCallback}
            data-index={dataIndex}
            onClick={() => setSelectedBooking(booking)}
            className={`hover:bg-[#F7F9FB] cursor-pointer transition-colors ${selectedIds.includes(booking.id) ? 'bg-[#EAF1FB]/50' : ''}`}
        >
            <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                <input
                    type="checkbox"
                    checked={selectedIds.includes(booking.id)}
                    onChange={(e) => toggleSelect(booking.id, e as unknown as React.MouseEvent)}
                    className="rounded border-[#DDE2E8] text-[#1D5394] focus:ring-[#1D5394] cursor-pointer w-4 h-4"
                />
            </td>
            <td className="px-4 py-3">
                <span className="font-mono text-sm text-[#1D5394] font-medium">
                    {booking.booking_reference}
                </span>
            </td>
            <td className="px-4 py-3">
                <div className="text-sm font-medium text-[#1A2332]">{booking.customer_name}</div>
                <div className="text-xs text-[#5A6A7E]">{booking.customer_email}</div>
            </td>
            <td className="px-4 py-3">
                <div className="text-sm text-[#5A6A7E]">
                    {booking.staff_name || (
                        <span className="text-[#8FA0B4] italic">
                            {t('admin.bookings.unassigned')}
                        </span>
                    )}
                </div>
            </td>
            <td className="px-4 py-3">
                <div className="flex items-center gap-2 text-sm text-[#1A2332]">
                    <Calendar size={14} className="text-[#8FA0B4]" />
                    {new Date(booking.booking_date).toLocaleDateString('pl-PL')}
                </div>
                <div className="flex items-center gap-2 text-sm text-[#5A6A7E]">
                    <Clock size={14} className="text-[#8FA0B4]" />
                    {booking.booking_time}
                </div>
            </td>
            <td className="px-4 py-3">
                <span
                    className={`inline-flex px-2.5 py-0.5 text-xs font-medium rounded-full ${getStatusColor(booking.status)}`}
                >
                    {getStatusLabel(booking.status)}
                </span>
            </td>
            <td className="px-4 py-3">
                <span
                    className={`inline-flex px-2.5 py-0.5 text-xs font-medium rounded-full ${getPaymentStatusColor(booking.payment_status)}`}
                >
                    {getPaymentStatusLabel(booking.payment_status)}
                </span>
            </td>
            <td className="px-4 py-3 text-sm font-semibold text-[#1A2332] text-right">
                {booking.amount.toFixed(2)} PLN
            </td>
        </tr>
    );

    const theadContent = (
        <thead
            className="bg-[#F7F9FB] border-b"
            style={isVirtualized ? { position: 'sticky', top: 0, zIndex: 1 } : undefined}
        >
            <tr>
                <th className="px-4 py-3 text-left w-10">
                    <input
                        type="checkbox"
                        checked={selectedIds.length === bookings.length && bookings.length > 0}
                        onChange={toggleSelectAll}
                        className="rounded border-[#DDE2E8] text-[#1D5394] focus:ring-[#1D5394] cursor-pointer w-4 h-4"
                    />
                </th>
                <th
                    className="px-4 py-3 text-left text-xs font-medium text-[#5A6A7E] uppercase tracking-wider cursor-pointer hover:bg-[#F0F4F8] transition-colors"
                    onClick={() => handleSort('created')}
                >
                    <div className="flex items-center gap-2">
                        {t('admin.bookings.bookingRef')}
                        {getSortIcon('created')}
                    </div>
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-[#5A6A7E] uppercase tracking-wider">
                    {t('admin.bookings.client')}
                </th>
                <th
                    className="px-4 py-3 text-left text-xs font-medium text-[#5A6A7E] uppercase tracking-wider cursor-pointer hover:bg-[#F0F4F8] transition-colors"
                    onClick={() => handleSort('specialist')}
                >
                    <div className="flex items-center gap-2">
                        {t('admin.bookings.specialist')}
                        {getSortIcon('specialist')}
                    </div>
                </th>
                <th
                    className="px-4 py-3 text-left text-xs font-medium text-[#5A6A7E] uppercase tracking-wider cursor-pointer hover:bg-[#F0F4F8] transition-colors"
                    onClick={() => handleSort('date')}
                >
                    <div className="flex items-center gap-2">
                        {t('admin.bookings.dateTime')}
                        {getSortIcon('date')}
                    </div>
                </th>
                <th
                    className="px-4 py-3 text-left text-xs font-medium text-[#5A6A7E] uppercase tracking-wider cursor-pointer hover:bg-[#F0F4F8] transition-colors"
                    onClick={() => handleSort('status')}
                >
                    <div className="flex items-center gap-2">
                        {t('admin.bookings.status')}
                        {getSortIcon('status')}
                    </div>
                </th>
                <th
                    className="px-4 py-3 text-left text-xs font-medium text-[#5A6A7E] uppercase tracking-wider cursor-pointer hover:bg-[#F0F4F8] transition-colors"
                    onClick={() => handleSort('payment_status')}
                >
                    <div className="flex items-center gap-2">
                        {t('admin.bookings.payment')}
                        {getSortIcon('payment_status')}
                    </div>
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-[#5A6A7E] uppercase tracking-wider">
                    {t('admin.bookings.amount')}
                </th>
            </tr>
        </thead>
    );

    if (!isVirtualized) {
        return (
            <>
                <table className="w-full">
                    {theadContent}
                    <tbody className="divide-y divide-[#E8ECF0]">
                        {bookings.map((booking) => renderRow(booking))}
                    </tbody>
                </table>
                {bookings.length === 0 && (
                    <div className="text-center py-16 text-[#5A6A7E]">
                        <Calendar className="mx-auto h-12 w-12 text-[#8FA0B4] mb-4" />
                        <p className="text-lg">{t('admin.bookings.noBookingsForFilters')}</p>
                    </div>
                )}
            </>
        );
    }

    return (
        <>
            <div
                ref={tableContainerRef}
                className="overflow-auto"
                style={{ maxHeight: VIRTUALIZED_TABLE_HEIGHT }}
            >
                <table className="w-full">
                    {theadContent}
                    <tbody className="divide-y divide-[#E8ECF0]">
                        {paddingTop > 0 && (
                            <tr>
                                <td style={{ height: paddingTop }} colSpan={8} />
                            </tr>
                        )}
                        {virtualItems.map((virtualRow) => {
                            const booking = bookings[virtualRow.index];
                            return renderRow(
                                booking,
                                (node) => rowVirtualizer.measureElement(node),
                                virtualRow.index
                            );
                        })}
                        {paddingBottom > 0 && (
                            <tr>
                                <td style={{ height: paddingBottom }} colSpan={8} />
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
            {bookings.length === 0 && (
                <div className="text-center py-16 text-[#5A6A7E]">
                    <Calendar className="mx-auto h-12 w-12 text-[#8FA0B4] mb-4" />
                    <p className="text-lg">{t('admin.bookings.noBookingsForFilters')}</p>
                </div>
            )}
        </>
    );
}

export default function BookingManager() {
    const { t } = useTranslation();
    const [bookings, setBookings] = useState<Booking[]>([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState<string>('all');
    const [sortBy, setSortBy] = useState<
        'date' | 'specialist' | 'status' | 'payment_status' | 'created'
    >('created');
    const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
    const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
    const [selectedIds, setSelectedIds] = useState<number[]>([]);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [password, setPassword] = useState('');
    const [deleting, setDeleting] = useState(false);
    const [deleteError, setDeleteError] = useState('');
    const [saveStatus, setSaveStatus] = useState<{
        type: 'success' | 'error';
        message: string;
    } | null>(null);

    useEffect(() => {
        loadBookings();
    }, [filter, sortBy, sortOrder]);

    const loadBookings = async () => {
        try {
            const PAGE_SIZE = 50;
            const baseParams: {
                status?: string;
                sort_by?: 'date' | 'specialist' | 'status' | 'payment_status' | 'created';
                sort_order?: 'asc' | 'desc';
            } = {
                sort_by: sortBy,
                sort_order: sortOrder,
            };
            if (filter !== 'all') {
                baseParams.status = filter;
            }
            const allBookings = await adminApi.fetchAllPages<Booking>((page) =>
                adminApi.getBookings({ ...baseParams, page, limit: PAGE_SIZE })
            );
            setBookings(allBookings);
            setSelectedIds([]); // Reset selection when filter changes or data refreshes
        } catch (error) {
            logger.error('Failed to load bookings:', { error: error });
        } finally {
            setLoading(false);
        }
    };

    const handleStatusChange = async (id: number, status: string) => {
        try {
            await adminApi.updateBookingStatus(id, status);
            loadBookings();
            setSelectedBooking(null);
            setSaveStatus({ type: 'success', message: 'Status rezerwacji zaktualizowany' });
            setTimeout(() => setSaveStatus(null), 4000);
        } catch (error) {
            logger.error('Failed to update booking:', { error: error });
            setSaveStatus({ type: 'error', message: 'Nie udało się zaktualizować rezerwacji' });
        }
    };

    const toggleSelectAll = () => {
        if (selectedIds.length === bookings.length) {
            setSelectedIds([]);
        } else {
            setSelectedIds(bookings.map((b) => b.id));
        }
    };

    const toggleSelect = (id: number, e: React.MouseEvent) => {
        e.stopPropagation();
        setSelectedIds((prev) =>
            prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
        );
    };

    const handleBulkDelete = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!password) {
            setDeleteError(t('admin.bookings.passwordRequired'));
            return;
        }

        setDeleting(true);
        setDeleteError('');

        try {
            await adminApi.bulkDeleteBookings(selectedIds, password);
            await loadBookings();
            setShowDeleteModal(false);
            setPassword('');
            setSelectedIds([]);
            setSaveStatus({
                type: 'success',
                message: `Usunięto ${selectedIds.length} rezerwacji`,
            });
            setTimeout(() => setSaveStatus(null), 4000);
        } catch (error: any) {
            logger.error('Bulk delete error:', { error: error });
            setDeleteError(error.message || 'Błąd podczas usuwania. Sprawdź hasło.');
        } finally {
            setDeleting(false);
        }
    };

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'pending':
                return 'bg-[#FBF3EA] text-[#A0620D]';
            case 'confirmed':
                return 'bg-[#EAF1FB] text-[#1D5394]';
            case 'completed':
                return 'bg-[#EAF6EF] text-[#0F7A52]';
            case 'cancelled':
                return 'bg-red-50 text-red-700';
            case 'no-show':
                return 'bg-[#F0F4F8] text-[#5A6A7E]';
            default:
                return 'bg-[#F0F4F8] text-[#5A6A7E]';
        }
    };

    const getStatusLabel = (status: string) => {
        switch (status) {
            case 'pending':
                return t('admin.status.pending');
            case 'confirmed':
                return t('admin.status.confirmed');
            case 'completed':
                return t('admin.status.completed');
            case 'cancelled':
                return t('admin.status.cancelled');
            case 'no-show':
                return t('admin.status.noShow');
            default:
                return status;
        }
    };

    const getPaymentStatusLabel = (status: string) => {
        switch (status) {
            case 'paid':
                return t('admin.payment.paid');
            case 'refunded':
                return t('admin.payment.refunded');
            default:
                return t('admin.payment.unpaid');
        }
    };

    const getPaymentStatusColor = (status: string) => {
        switch (status) {
            case 'paid':
                return 'bg-[#EAF6EF] text-[#0F7A52]';
            case 'unpaid':
                return 'bg-red-50 text-red-700';
            case 'refunded':
                return 'bg-[#F0F4F8] text-[#5A6A7E]';
            default:
                return 'bg-[#F0F4F8] text-[#5A6A7E]';
        }
    };

    const handleSort = (field: 'date' | 'specialist' | 'status' | 'payment_status' | 'created') => {
        if (sortBy === field) {
            setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
        } else {
            setSortBy(field);
            setSortOrder('desc');
        }
    };

    const getSortIcon = (
        field: 'date' | 'specialist' | 'status' | 'payment_status' | 'created'
    ) => {
        if (sortBy !== field) {
            return <ArrowUpDown size={14} className="text-[#8FA0B4]" />;
        }
        return sortOrder === 'asc' ? (
            <ArrowUp size={14} className="text-[#1D5394]" />
        ) : (
            <ArrowDown size={14} className="text-[#1D5394]" />
        );
    };

    if (loading) {
        return (
            <div className="flex justify-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-2 border-[#E2E6EA] border-t-[#1D5394]"></div>
            </div>
        );
    }

    return (
        <div>
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-6">
                <h2 className="text-xl sm:text-2xl font-bold text-[#1A2332]">
                    {t('admin.nav.bookings')}
                </h2>
                {selectedIds.length > 0 && (
                    <button
                        onClick={() => setShowDeleteModal(true)}
                        className="flex items-center gap-2 px-3 sm:px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors shadow-md text-sm sm:text-base"
                    >
                        <Trash2 size={18} />
                        {t('admin.bookings.deleteSelected', { count: selectedIds.length })}
                    </button>
                )}
            </div>

            {/* Filters */}
            <div className="flex gap-2 mb-6 flex-wrap overflow-x-auto pb-2 -mx-4 px-4 lg:mx-0 lg:px-0">
                {['all', 'pending', 'confirmed', 'completed', 'cancelled'].map((status) => (
                    <button
                        key={status}
                        onClick={() => setFilter(status)}
                        className={`px-4 py-2 rounded-lg transition-colors ${filter === status ? 'bg-[#1D5394] text-white' : 'bg-[#F0F4F8] hover:bg-[#E8ECF0] text-[#5A6A7E]'}`}
                    >
                        {status === 'all' ? t('admin.bookings.all') : getStatusLabel(status)}
                    </button>
                ))}
            </div>

            {/* Bookings List - Mobile Cards */}
            <div className="lg:hidden space-y-3">
                {/* Mobile Select All */}
                <div className="flex items-center gap-3 px-1">
                    <input
                        type="checkbox"
                        checked={selectedIds.length === bookings.length && bookings.length > 0}
                        onChange={toggleSelectAll}
                        className="rounded border-[#DDE2E8] text-[#1D5394] focus:ring-[#1D5394] w-4 h-4"
                    />
                    <span className="text-sm text-[#5A6A7E]">{t('admin.bookings.selectAll')}</span>
                </div>
                {bookings.map((booking) => (
                    <div
                        key={booking.id}
                        onClick={() => setSelectedBooking(booking)}
                        className={`bg-white border border-[#E8ECF0] rounded-xl shadow-[0_1px_4px_rgba(45,65,90,0.08)] p-4 cursor-pointer transition-colors ${selectedIds.includes(booking.id) ? 'ring-2 ring-[#1D5394] bg-[#EAF1FB]/30' : ''}`}
                    >
                        <div className="flex items-start justify-between mb-3">
                            <div className="flex items-center gap-3">
                                <input
                                    type="checkbox"
                                    checked={selectedIds.includes(booking.id)}
                                    onChange={(e) => toggleSelect(booking.id, e as any)}
                                    onClick={(e) => e.stopPropagation()}
                                    className="rounded border-[#DDE2E8] text-[#1D5394] focus:ring-[#1D5394] w-4 h-4"
                                />
                                <span className="font-mono text-sm text-[#1D5394] font-medium">
                                    {booking.booking_reference}
                                </span>
                            </div>
                            <span className="text-sm font-semibold text-[#1A2332]">
                                {booking.amount.toFixed(2)} PLN
                            </span>
                        </div>
                        <div className="space-y-2">
                            <div className="flex items-center gap-2">
                                <User size={14} className="text-[#8FA0B4] flex-shrink-0" />
                                <span className="text-sm font-medium text-[#1A2332] truncate">
                                    {booking.customer_name}
                                </span>
                            </div>
                            <div className="flex items-center gap-2 text-sm text-[#5A6A7E]">
                                <Mail size={14} className="text-[#8FA0B4] flex-shrink-0" />
                                <span className="truncate">{booking.customer_email}</span>
                            </div>
                            <div className="flex items-center gap-4 text-sm">
                                <div className="flex items-center gap-1 text-[#5A6A7E]">
                                    <Calendar size={14} className="text-[#8FA0B4]" />
                                    {new Date(booking.booking_date).toLocaleDateString('pl-PL')}
                                </div>
                                <div className="flex items-center gap-1 text-[#5A6A7E]">
                                    <Clock size={14} className="text-[#8FA0B4]" />
                                    {booking.booking_time}
                                </div>
                            </div>
                            {booking.staff_name && (
                                <div className="text-xs text-[#5A6A7E]">
                                    {t('admin.bookings.specialist')}: {booking.staff_name}
                                </div>
                            )}
                        </div>
                        <div className="flex items-center gap-2 mt-3 pt-3 border-t">
                            <span
                                className={`inline-flex px-2.5 py-0.5 text-xs font-medium rounded-full ${getStatusColor(booking.status)}`}
                            >
                                {getStatusLabel(booking.status)}
                            </span>
                            <span
                                className={`inline-flex px-2.5 py-0.5 text-xs font-medium rounded-full ${getPaymentStatusColor(booking.payment_status)}`}
                            >
                                {getPaymentStatusLabel(booking.payment_status)}
                            </span>
                        </div>
                    </div>
                ))}
                {bookings.length === 0 && (
                    <div className="text-center py-16 text-[#5A6A7E] bg-white border border-[#E8ECF0] rounded-xl shadow-[0_1px_4px_rgba(45,65,90,0.08)]">
                        <Calendar className="mx-auto h-12 w-12 text-[#8FA0B4] mb-4" />
                        <p className="text-lg">{t('admin.bookings.noBookings')}</p>
                    </div>
                )}
            </div>

            {/* Bookings List - Desktop Table */}
            <div className="hidden lg:block bg-white border border-[#E8ECF0] rounded-xl shadow-[0_1px_4px_rgba(45,65,90,0.08)] overflow-hidden">
                <BookingTable
                    bookings={bookings}
                    selectedIds={selectedIds}
                    toggleSelectAll={toggleSelectAll}
                    toggleSelect={toggleSelect}
                    setSelectedBooking={setSelectedBooking}
                    handleSort={handleSort}
                    getSortIcon={getSortIcon}
                    getStatusColor={getStatusColor}
                    getStatusLabel={getStatusLabel}
                    getPaymentStatusColor={getPaymentStatusColor}
                    getPaymentStatusLabel={getPaymentStatusLabel}
                    t={t}
                />
            </div>

            {/* Bulk Delete Confirmation Modal */}
            {showDeleteModal && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[60] p-4">
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden"
                    >
                        <div className="bg-red-50 p-6 flex items-center gap-4 text-red-600 border-b border-red-100">
                            <div className="w-12 h-12 rounded-full bg-red-100 flex items-center justify-center">
                                <ShieldAlert size={28} />
                            </div>
                            <div>
                                <h3 className="text-xl font-bold">
                                    {t('admin.bookings.confirmDeleteTitle')}
                                </h3>
                                <p className="text-sm">{t('admin.bookings.confirmDeleteDesc')}</p>
                            </div>
                        </div>

                        <form onSubmit={handleBulkDelete} className="p-6 space-y-4">
                            <p className="text-[#5A6A7E]">
                                {t('admin.bookings.confirmDeletePrefix', {
                                    count: selectedIds.length,
                                })}
                            </p>

                            <div>
                                <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                    {t('admin.bookings.adminPassword')}
                                </label>
                                <input
                                    type="password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent outline-none transition-all"
                                    placeholder={t('admin.bookings.adminPasswordPlaceholder')}
                                    autoFocus
                                />
                                {deleteError && (
                                    <p className="text-red-600 text-xs mt-1 flex items-center gap-1">
                                        <AlertCircle size={12} /> {deleteError}
                                    </p>
                                )}
                            </div>

                            <div className="flex gap-3 pt-2">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setShowDeleteModal(false);
                                        setPassword('');
                                        setDeleteError('');
                                    }}
                                    className="flex-1 py-2.5 px-4 rounded-xl border border-[#DDE2E8] text-[#5A6A7E] font-medium hover:bg-[#F7F9FB] transition-colors"
                                >
                                    {t('buttons.close')}
                                </button>
                                <button
                                    type="submit"
                                    disabled={deleting || !password}
                                    className="flex-1 py-2.5 px-4 rounded-xl bg-red-600 text-white font-medium hover:bg-red-700 disabled:opacity-50 transition-colors shadow-md"
                                >
                                    {deleting
                                        ? t('admin.bookings.deleting')
                                        : t('admin.bookings.deleteForever')}
                                </button>
                            </div>
                        </form>
                    </motion.div>
                </div>
            )}

            <SaveStatusBar
                hasChanges={false}
                saving={false}
                onSave={() => {}}
                successMessage={saveStatus?.type === 'success' ? saveStatus.message : undefined}
                errorMessage={saveStatus?.type === 'error' ? saveStatus.message : undefined}
            />

            {/* Booking Detail Modal */}
            {selectedBooking && !showDeleteModal && (
                <div
                    className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4"
                    onClick={() => setSelectedBooking(null)}
                >
                    <div
                        className="bg-white border border-[#E8ECF0] rounded-2xl shadow-[0_2px_16px_rgba(45,65,90,0.10)] w-full max-w-3xl max-h-[92vh] overflow-y-auto"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="p-6 border-b flex justify-between items-center bg-[#F7F9FB]">
                            <div>
                                <h3 className="text-xl font-bold">
                                    {t('admin.bookings.detailsTitle')}
                                </h3>
                                <p className="text-sm text-[#1D5394] font-mono font-medium">
                                    {selectedBooking.booking_reference}
                                </p>
                            </div>
                            <button
                                onClick={() => setSelectedBooking(null)}
                                className="p-2 hover:bg-[#E8ECF0] rounded-lg transition-colors"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <div className="p-6 space-y-6">
                            <div className="grid grid-cols-2 gap-6">
                                <div>
                                    <p className="text-xs text-[#5A6A7E] uppercase tracking-wider mb-1 font-semibold">
                                        {t('admin.bookings.service')}
                                    </p>
                                    <p className="font-medium text-[#1A2332]">
                                        {selectedBooking.service_name ||
                                            t('admin.bookings.freeConsultation')}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-xs text-[#5A6A7E] uppercase tracking-wider mb-1 font-semibold">
                                        {t('admin.bookings.amount')}
                                    </p>
                                    <p className="font-bold text-[#1A2332]">
                                        {selectedBooking.amount.toFixed(2)} PLN
                                    </p>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-6">
                                <div>
                                    <p className="text-xs text-[#5A6A7E] uppercase tracking-wider mb-1 font-semibold">
                                        {t('admin.bookings.date')}
                                    </p>
                                    <p className="font-medium flex items-center gap-2 text-[#1A2332]">
                                        <Calendar size={16} className="text-[#1D5394]" />
                                        {new Date(selectedBooking.booking_date).toLocaleDateString(
                                            'pl-PL'
                                        )}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-xs text-[#5A6A7E] uppercase tracking-wider mb-1 font-semibold">
                                        {t('admin.bookings.time')}
                                    </p>
                                    <p className="font-medium flex items-center gap-2 text-[#1A2332]">
                                        <Clock size={16} className="text-[#1D5394]" />
                                        {selectedBooking.booking_time} (
                                        {selectedBooking.duration_minutes}{' '}
                                        {t('procedureModal.minutes')})
                                    </p>
                                </div>
                            </div>

                            <div className="bg-[#F7F9FB] p-4 rounded-xl space-y-3">
                                <p className="text-xs text-[#5A6A7E] uppercase tracking-wider mb-1 font-semibold border-b pb-1 border-[#DDE2E8]">
                                    {t('admin.bookings.clientData')}
                                </p>
                                <div className="space-y-2">
                                    <p className="flex items-center gap-3 text-sm">
                                        <User size={16} className="text-[#8FA0B4]" />
                                        <span className="font-medium">
                                            {selectedBooking.customer_name}
                                        </span>
                                    </p>
                                    <p className="flex items-center gap-3 text-sm">
                                        <Mail size={16} className="text-[#8FA0B4]" />
                                        <span>{selectedBooking.customer_email}</span>
                                    </p>
                                    <p className="flex items-center gap-3 text-sm">
                                        <Phone size={16} className="text-[#8FA0B4]" />
                                        <span>{selectedBooking.customer_phone}</span>
                                    </p>
                                </div>
                            </div>

                            {selectedBooking.notes && (
                                <div>
                                    <p className="text-xs text-[#5A6A7E] uppercase tracking-wider mb-1 font-semibold">
                                        {t('admin.bookings.notes')}
                                    </p>
                                    <p className="text-sm text-[#5A6A7E] bg-[#EAF1FB] p-3 rounded-lg border border-[#E8ECF0] italic">
                                        "{selectedBooking.notes}"
                                    </p>
                                </div>
                            )}

                            <div>
                                <p className="text-xs text-[#5A6A7E] uppercase tracking-wider mb-2 font-semibold">
                                    {t('admin.bookings.changeStatus')}
                                </p>
                                <div className="grid grid-cols-2 gap-2">
                                    <button
                                        onClick={() =>
                                            handleStatusChange(selectedBooking.id, 'confirmed')
                                        }
                                        className="flex items-center justify-center gap-2 px-3 py-2 bg-[#EAF1FB] text-[#1D5394] rounded-lg hover:bg-blue-200 transition-colors font-medium text-sm"
                                    >
                                        <Check size={16} /> {t('admin.bookings.confirmAction')}
                                    </button>
                                    <button
                                        onClick={() =>
                                            handleStatusChange(selectedBooking.id, 'completed')
                                        }
                                        className="flex items-center justify-center gap-2 px-3 py-2 bg-[#EAF6EF] text-[#0F7A52] rounded-lg hover:bg-green-200 transition-colors font-medium text-sm"
                                    >
                                        <Check size={16} /> {t('admin.bookings.completeAction')}
                                    </button>
                                    <button
                                        onClick={() =>
                                            handleStatusChange(selectedBooking.id, 'cancelled')
                                        }
                                        className="flex items-center justify-center gap-2 px-3 py-2 bg-red-50 text-red-700 rounded-lg hover:bg-red-200 transition-colors font-medium text-sm"
                                    >
                                        <X size={16} /> {t('admin.bookings.cancelAction')}
                                    </button>
                                    <button
                                        onClick={() =>
                                            handleStatusChange(selectedBooking.id, 'no-show')
                                        }
                                        className="flex items-center justify-center gap-2 px-3 py-2 bg-[#F0F4F8] text-[#5A6A7E] rounded-lg hover:bg-[#E8ECF0] transition-colors font-medium text-sm"
                                    >
                                        <AlertCircle size={16} /> {t('admin.status.noShow')}
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
