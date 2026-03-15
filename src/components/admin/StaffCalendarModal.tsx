import { logger } from '@/lib/client-logger';
import { useState, useEffect } from 'react';
import { X, Save, Plus, Trash2, Calendar, Clock, Ban } from 'lucide-react';
import { adminApi, type CalendarSlot, type BlockedTime, type Staff } from '../../services/adminApi';

interface StaffCalendarModalProps {
    staff: Staff;
    onClose: () => void;
    onSave: () => void;
}

const DAYS_OF_WEEK = [
    { value: 1, label: 'Poniedziałek', short: 'Pon' },
    { value: 2, label: 'Wtorek', short: 'Wt' },
    { value: 3, label: 'Środa', short: 'Śr' },
    { value: 4, label: 'Czwartek', short: 'Czw' },
    { value: 5, label: 'Piątek', short: 'Pt' },
    { value: 6, label: 'Sobota', short: 'Sob' },
    { value: 7, label: 'Niedziela', short: 'Nd' },
];

const DURATION_OPTIONS = [
    { value: 15, label: '15 min' },
    { value: 30, label: '30 min' },
    { value: 45, label: '45 min' },
    { value: 60, label: '60 min' },
    { value: 90, label: '90 min' },
    { value: 120, label: '120 min' },
];

export default function StaffCalendarModal({ staff, onClose, onSave }: StaffCalendarModalProps) {
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [weeklySchedule, setWeeklySchedule] = useState<CalendarSlot[]>([]);
    const [blockedTimes, setBlockedTimes] = useState<BlockedTime[]>([]);
    const [duration, setDuration] = useState(30);
    const [activeTab, setActiveTab] = useState<'schedule' | 'blocked'>('schedule');

    // New blocked time form
    const [newBlockedTime, setNewBlockedTime] = useState({
        start_date: '',
        start_time: '09:00',
        end_date: '',
        end_time: '17:00',
        reason: '',
    });

    useEffect(() => {
        loadCalendar();
    }, [staff.id]);

    const loadCalendar = async () => {
        try {
            const response = await adminApi.getStaffCalendar(staff.id);
            if (response.data) {
                setWeeklySchedule(
                    (response.data.weekly_schedule || []).map((slot) => ({
                        ...slot,
                        is_recurring:
                            typeof slot.is_recurring === 'boolean'
                                ? slot.is_recurring
                                : Number(slot.is_recurring ?? 1) !== 0,
                    }))
                );
                setBlockedTimes(response.data.blocked_times || []);
                setDuration(response.data.consultation_duration_minutes || 30);
            }
        } catch (error) {
            logger.error('Failed to load calendar:', { error: error });
        } finally {
            setLoading(false);
        }
    };

    const getScheduleForDay = (dayOfWeek: number): CalendarSlot[] => {
        return weeklySchedule.filter((slot) => slot.day_of_week === dayOfWeek);
    };

    const addTimeSlot = (dayOfWeek: number) => {
        const newSlot: CalendarSlot = {
            day_of_week: dayOfWeek,
            start_time: '09:00',
            end_time: '17:00',
            is_recurring: true,
        };
        setWeeklySchedule([...weeklySchedule, newSlot]);
    };

    const updateTimeSlot = (index: number, field: 'start_time' | 'end_time', value: string) => {
        const updated = [...weeklySchedule];
        updated[index] = { ...updated[index], [field]: value };
        setWeeklySchedule(updated);
    };

    const removeTimeSlot = (index: number) => {
        setWeeklySchedule(weeklySchedule.filter((_, i) => i !== index));
    };

    const handleSaveSchedule = async () => {
        setSaving(true);
        try {
            await adminApi.updateStaffCalendar(staff.id, {
                weekly_schedule: weeklySchedule.map((slot) => ({
                    ...slot,
                    is_recurring:
                        typeof slot.is_recurring === 'boolean'
                            ? slot.is_recurring
                            : Number(slot.is_recurring ?? 1) !== 0,
                })),
                consultation_duration_minutes: duration,
            });
            onSave();
            alert('Harmonogram został zapisany');
        } catch (error) {
            logger.error('Failed to save schedule:', { error: error });
            alert('Nie udało się zapisać harmonogramu');
        } finally {
            setSaving(false);
        }
    };

    const handleAddBlockedTime = async () => {
        if (!newBlockedTime.start_date || !newBlockedTime.end_date) {
            alert('Proszę podać daty rozpoczęcia i zakończenia');
            return;
        }

        try {
            const start_datetime = `${newBlockedTime.start_date} ${newBlockedTime.start_time}:00`;
            const end_datetime = `${newBlockedTime.end_date} ${newBlockedTime.end_time}:00`;

            const response = await adminApi.addBlockedTime(staff.id, {
                start_datetime,
                end_datetime,
                reason: newBlockedTime.reason || undefined,
            });

            if (response.data) {
                setBlockedTimes([...blockedTimes, response.data]);
                setNewBlockedTime({
                    start_date: '',
                    start_time: '09:00',
                    end_date: '',
                    end_time: '17:00',
                    reason: '',
                });
            }
        } catch (error) {
            logger.error('Failed to add blocked time:', { error: error });
            alert('Nie udało się dodać blokady');
        }
    };

    const handleDeleteBlockedTime = async (blockedTimeId: number) => {
        if (!confirm('Czy na pewno chcesz usunąć tę blokadę?')) return;

        try {
            await adminApi.deleteBlockedTime(staff.id, blockedTimeId);
            setBlockedTimes(blockedTimes.filter((bt) => bt.id !== blockedTimeId));
        } catch (error) {
            logger.error('Failed to delete blocked time:', { error: error });
            alert('Nie udało się usunąć blokady');
        }
    };

    const formatDateTime = (datetime: string) => {
        const date = new Date(datetime);
        return date.toLocaleString('pl-PL', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        });
    };

    if (loading) {
        return (
            <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                <div className="bg-white rounded-2xl p-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-2 border-[#E2E6EA] border-t-[#1D5394] mx-auto"></div>
                </div>
            </div>
        );
    }

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white border border-[#E8ECF0] rounded-2xl shadow-[0_2px_16px_rgba(45,65,90,0.10)] w-full max-w-6xl max-h-[95vh] overflow-hidden flex flex-col">
                {/* Header */}
                <div className="p-6 border-b bg-[#1D5394] text-white">
                    <div className="flex justify-between items-center">
                        <div>
                            <h3 className="text-xl font-bold flex items-center gap-2">
                                <Calendar size={24} />
                                Kalendarz dostępności
                            </h3>
                            <p className="text-[#EAF1FB] mt-1">
                                {staff.name} - {staff.title}
                            </p>
                        </div>
                        <button
                            onClick={onClose}
                            className="p-2 hover:bg-white/20 rounded-lg transition-colors"
                        >
                            <X size={24} />
                        </button>
                    </div>

                    {/* Status Badge */}
                    <div className="mt-4 flex items-center gap-4">
                        <span
                            className={`px-3 py-1 rounded-full text-sm font-medium ${
                                staff.consultation_status === 'available'
                                    ? 'bg-green-500/20 text-green-100'
                                    : 'bg-red-500/20 text-red-100'
                            }`}
                        >
                            {staff.consultation_status === 'available'
                                ? '✓ Dostępny do konsultacji'
                                : '✗ Niedostępny do konsultacji'}
                        </span>
                    </div>
                </div>

                {/* Tabs */}
                <div className="flex border-b">
                    <button
                        onClick={() => setActiveTab('schedule')}
                        className={`flex-1 px-6 py-3 font-medium transition-colors flex items-center justify-center gap-2 ${
                            activeTab === 'schedule'
                                ? 'text-[#1D5394] border-2 border-[#E2E6EA] border-t-[#1D5394] bg-[#EAF1FB]'
                                : 'text-[#5A6A7E] hover:text-[#5A6A7E]'
                        }`}
                    >
                        <Clock size={18} />
                        Harmonogram tygodniowy
                    </button>
                    <button
                        onClick={() => setActiveTab('blocked')}
                        className={`flex-1 px-6 py-3 font-medium transition-colors flex items-center justify-center gap-2 ${
                            activeTab === 'blocked'
                                ? 'text-[#1D5394] border-2 border-[#E2E6EA] border-t-[#1D5394] bg-[#EAF1FB]'
                                : 'text-[#5A6A7E] hover:text-[#5A6A7E]'
                        }`}
                    >
                        <Ban size={18} />
                        Zablokowane terminy ({blockedTimes.length})
                    </button>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto p-6">
                    {activeTab === 'schedule' && (
                        <div className="space-y-6">
                            {/* Duration Setting */}
                            <div className="bg-[#F7F9FB] rounded-xl p-4">
                                <label className="block text-sm font-medium text-[#5A6A7E] mb-2">
                                    <Clock size={16} className="inline mr-2" />
                                    Czas trwania konsultacji
                                </label>
                                <select
                                    value={duration}
                                    onChange={(e) => setDuration(Number(e.target.value))}
                                    className="w-full md:w-48 px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                >
                                    {DURATION_OPTIONS.map((opt) => (
                                        <option key={opt.value} value={opt.value}>
                                            {opt.label}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            {/* Weekly Schedule */}
                            <div className="space-y-4">
                                <h4 className="font-semibold text-[#1A2332]">
                                    Godziny dostępności
                                </h4>

                                {DAYS_OF_WEEK.map((day) => {
                                    const daySlots = getScheduleForDay(day.value);

                                    return (
                                        <div
                                            key={day.value}
                                            className="bg-white border rounded-xl p-4"
                                        >
                                            <div className="flex items-center justify-between mb-3">
                                                <span className="font-medium text-[#1A2332]">
                                                    {day.label}
                                                </span>
                                                <button
                                                    onClick={() => addTimeSlot(day.value)}
                                                    className="flex items-center gap-1 text-sm text-[#1D5394] hover:text-[#1D5394]"
                                                >
                                                    <Plus size={16} />
                                                    Dodaj przedział
                                                </button>
                                            </div>

                                            {daySlots.length === 0 ? (
                                                <p className="text-sm text-[#8FA0B4] italic">
                                                    Brak dostępności - dzień wolny
                                                </p>
                                            ) : (
                                                <div className="space-y-2">
                                                    {weeklySchedule.map((slot, index) => {
                                                        if (slot.day_of_week !== day.value)
                                                            return null;

                                                        return (
                                                            <div
                                                                key={index}
                                                                className="flex items-center gap-2"
                                                            >
                                                                <input
                                                                    type="time"
                                                                    value={slot.start_time}
                                                                    onChange={(e) =>
                                                                        updateTimeSlot(
                                                                            index,
                                                                            'start_time',
                                                                            e.target.value
                                                                        )
                                                                    }
                                                                    className="px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                                                />
                                                                <span className="text-[#8FA0B4]">
                                                                    -
                                                                </span>
                                                                <input
                                                                    type="time"
                                                                    value={slot.end_time}
                                                                    onChange={(e) =>
                                                                        updateTimeSlot(
                                                                            index,
                                                                            'end_time',
                                                                            e.target.value
                                                                        )
                                                                    }
                                                                    className="px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                                                />
                                                                <button
                                                                    onClick={() =>
                                                                        removeTimeSlot(index)
                                                                    }
                                                                    className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                                                                >
                                                                    <Trash2 size={16} />
                                                                </button>
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}

                    {activeTab === 'blocked' && (
                        <div className="space-y-6">
                            {/* Add New Blocked Time */}
                            <div className="bg-[#F7F9FB] rounded-xl p-4">
                                <h4 className="font-semibold text-[#1A2332] mb-4">
                                    Dodaj nową blokadę
                                </h4>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                            Data rozpoczęcia
                                        </label>
                                        <input
                                            type="date"
                                            value={newBlockedTime.start_date}
                                            onChange={(e) =>
                                                setNewBlockedTime({
                                                    ...newBlockedTime,
                                                    start_date: e.target.value,
                                                })
                                            }
                                            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                            Godzina rozpoczęcia
                                        </label>
                                        <input
                                            type="time"
                                            value={newBlockedTime.start_time}
                                            onChange={(e) =>
                                                setNewBlockedTime({
                                                    ...newBlockedTime,
                                                    start_time: e.target.value,
                                                })
                                            }
                                            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                            Data zakończenia
                                        </label>
                                        <input
                                            type="date"
                                            value={newBlockedTime.end_date}
                                            onChange={(e) =>
                                                setNewBlockedTime({
                                                    ...newBlockedTime,
                                                    end_date: e.target.value,
                                                })
                                            }
                                            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                            Godzina zakończenia
                                        </label>
                                        <input
                                            type="time"
                                            value={newBlockedTime.end_time}
                                            onChange={(e) =>
                                                setNewBlockedTime({
                                                    ...newBlockedTime,
                                                    end_time: e.target.value,
                                                })
                                            }
                                            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                        />
                                    </div>
                                    <div className="md:col-span-2">
                                        <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                            Powód (opcjonalnie)
                                        </label>
                                        <input
                                            type="text"
                                            value={newBlockedTime.reason}
                                            onChange={(e) =>
                                                setNewBlockedTime({
                                                    ...newBlockedTime,
                                                    reason: e.target.value,
                                                })
                                            }
                                            placeholder="np. Urlop, Konferencja, Szkolenie..."
                                            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                        />
                                    </div>
                                </div>
                                <button
                                    onClick={handleAddBlockedTime}
                                    className="mt-4 flex items-center gap-2 px-4 py-2 bg-[#1D5394] text-white rounded-lg hover:bg-[#174680] transition-colors"
                                >
                                    <Plus size={18} />
                                    Dodaj blokadę
                                </button>
                            </div>

                            {/* List of Blocked Times */}
                            <div>
                                <h4 className="font-semibold text-[#1A2332] mb-4">
                                    Zablokowane terminy
                                </h4>
                                {blockedTimes.length === 0 ? (
                                    <p className="text-[#5A6A7E] text-center py-8">
                                        Brak zablokowanych terminów
                                    </p>
                                ) : (
                                    <div className="space-y-2">
                                        {blockedTimes.map((bt) => (
                                            <div
                                                key={bt.id}
                                                className="flex items-center justify-between bg-red-50 border border-red-100 rounded-xl p-4"
                                            >
                                                <div>
                                                    <div className="font-medium text-[#1A2332]">
                                                        {formatDateTime(bt.start_datetime)} →{' '}
                                                        {formatDateTime(bt.end_datetime)}
                                                    </div>
                                                    {bt.reason && (
                                                        <p className="text-sm text-[#5A6A7E] mt-1">
                                                            {bt.reason}
                                                        </p>
                                                    )}
                                                </div>
                                                <button
                                                    onClick={() => handleDeleteBlockedTime(bt.id)}
                                                    className="p-2 text-red-600 hover:bg-red-100 rounded-lg transition-colors"
                                                >
                                                    <Trash2 size={18} />
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="p-6 border-t bg-[#F7F9FB] flex justify-end gap-3">
                    <button
                        onClick={onClose}
                        className="px-4 py-2 text-[#5A6A7E] hover:bg-[#E8ECF0] rounded-lg transition-colors"
                    >
                        Zamknij
                    </button>
                    {activeTab === 'schedule' && (
                        <button
                            onClick={handleSaveSchedule}
                            disabled={saving}
                            className="flex items-center gap-2 px-6 py-2 bg-[#1D5394] text-white rounded-lg hover:bg-[#174680] transition-colors disabled:opacity-50"
                        >
                            <Save size={18} />
                            {saving ? 'Zapisywanie...' : 'Zapisz harmonogram'}
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}
