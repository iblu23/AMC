import { logger } from '@/lib/client-logger';
import { useCallback, useDeferredValue, useEffect, useMemo, useState } from 'react';
import {
    adminApi,
    type Patient,
    type PatientBooking,
    type PatientCommunication,
    type Procedure,
    type Staff,
} from '../../services/adminApi';
import {
    Plus,
    Edit2,
    Trash2,
    X,
    Save,
    Search,
    Phone,
    Mail,
    Calendar,
    MessageSquare,
    User,
    FileText,
    Send,
    Clock,
} from 'lucide-react';
import SaveStatusBar from '../../components/admin/SaveStatusBar';
import { useTranslation } from 'react-i18next';
import { TableSkeleton, PatientNotesSkeleton } from '../../components/SkeletonLoader';
import { ADMIN_MODAL_HEADER_P6_CLASS } from '@/components/admin/sharedClasses';

export default function PatientsManager() {
    const { t } = useTranslation();
    const [patients, setPatients] = useState<Patient[]>([]);
    const [staff, setStaff] = useState<Staff[]>([]);
    const [procedures, setProcedures] = useState<Procedure[]>([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [showDetails, setShowDetails] = useState(false);
    const [showBookingForm, setShowBookingForm] = useState(false);
    const [showCommunicationForm, setShowCommunicationForm] = useState(false);
    const [editingPatient, setEditingPatient] = useState<Patient | null>(null);
    const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
    const [patientBookings, setPatientBookings] = useState<PatientBooking[]>([]);
    const [patientCommunications, setPatientCommunications] = useState<PatientCommunication[]>([]);
    const [searchQuery, setSearchQuery] = useState('');
    const deferredSearchQuery = useDeferredValue(searchQuery);
    const [activeTab, setActiveTab] = useState<'bookings' | 'communications' | 'history'>(
        'bookings'
    );

    const [formData, setFormData] = useState({
        first_name: '',
        last_name: '',
        email: '',
        phone: '',
        date_of_birth: '',
        pesel: '',
        address: '',
        notes: '',
    });

    const [bookingFormData, setBookingFormData] = useState({
        staff_id: '',
        procedure_id: '',
        booking_date: '',
        notes: '',
    });

    const [communicationFormData, setCommunicationFormData] = useState({
        type: 'note' as 'email' | 'sms' | 'call' | 'note',
        subject: '',
        content: '',
    });

    const [saving, setSaving] = useState(false);
    const [saveStatus, setSaveStatus] = useState<{
        type: 'success' | 'error';
        message: string;
    } | null>(null);
    const [loadingDetails, setLoadingDetails] = useState(false);

    const loadData = useCallback(async () => {
        try {
            const PAGE_SIZE = 50;
            const [allPatients, staffRes, proceduresRes] = await Promise.all([
                adminApi.fetchAllPages<Patient>((page) =>
                    adminApi.getPatients({ activeOnly: false, page, limit: PAGE_SIZE })
                ),
                adminApi.getStaff(false),
                adminApi.getProcedures({ activeOnly: true }),
            ]);
            setPatients(allPatients);
            setStaff(staffRes.data || []);
            setProcedures(proceduresRes.data || []);
        } catch (error) {
            logger.error('Failed to load data:', { error: error });
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void loadData();
    }, [loadData]);

    const handleEdit = useCallback((patient: Patient) => {
        setEditingPatient(patient);
        setFormData({
            first_name: patient.first_name,
            last_name: patient.last_name,
            email: patient.email || '',
            phone: patient.phone || '',
            date_of_birth: patient.date_of_birth || '',
            pesel: patient.pesel || '',
            address: patient.address || '',
            notes: patient.notes || '',
        });
        setShowForm(true);
    }, []);

    const handleNew = useCallback(() => {
        setEditingPatient(null);
        setFormData({
            first_name: '',
            last_name: '',
            email: '',
            phone: '',
            date_of_birth: '',
            pesel: '',
            address: '',
            notes: '',
        });
        setShowForm(true);
    }, []);

    const handleViewDetails = useCallback(async (patient: Patient) => {
        setSelectedPatient(patient);
        setActiveTab('bookings');
        // Show the panel immediately — patient header renders from the already-
        // loaded row data; tab content shows skeletons until API calls return.
        setLoadingDetails(true);
        setShowDetails(true);
        try {
            const [bookingsRes, communicationsRes] = await Promise.all([
                adminApi.getPatientBookings(patient.id),
                adminApi.getPatientCommunications(patient.id),
            ]);
            setPatientBookings(bookingsRes.data || []);
            setPatientCommunications(communicationsRes.data || []);
        } catch (error) {
            logger.error('Failed to load patient details:', { error: error });
        } finally {
            setLoadingDetails(false);
        }
    }, []);

    const handleSubmit = useCallback(
        async (e: React.FormEvent) => {
            e.preventDefault();
            setSaving(true);

            try {
                if (editingPatient) {
                    await adminApi.updatePatient(editingPatient.id, formData);
                } else {
                    await adminApi.createPatient(formData);
                }

                setShowForm(false);
                await loadData();
                setSaveStatus({
                    type: 'success',
                    message: editingPatient
                        ? t('admin.patients.status.patientUpdated')
                        : t('admin.patients.status.patientCreated'),
                });
                setTimeout(() => setSaveStatus(null), 4000);
            } catch (error) {
                logger.error('Failed to save patient:', { error: error });
                setSaveStatus({
                    type: 'error',
                    message: t('admin.patients.status.patientSaveFailed'),
                });
            } finally {
                setSaving(false);
            }
        },
        [editingPatient, formData, loadData, t]
    );

    const handleDelete = useCallback(
        async (id: number) => {
            if (!confirm(t('admin.patients.confirmDelete'))) return;

            try {
                await adminApi.deletePatient(id);
                await loadData();
                setSaveStatus({
                    type: 'success',
                    message: t('admin.patients.status.patientDeleted'),
                });
                setTimeout(() => setSaveStatus(null), 4000);
            } catch (error) {
                logger.error('Failed to delete patient:', { error: error });
                setSaveStatus({
                    type: 'error',
                    message: t('admin.patients.status.patientDeleteFailed'),
                });
            }
        },
        [loadData, t]
    );

    const handleCreateBooking = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedPatient) return;
        setSaving(true);

        try {
            await adminApi.createPatientBooking(selectedPatient.id, {
                staff_id: bookingFormData.staff_id ? parseInt(bookingFormData.staff_id) : undefined,
                procedure_id: bookingFormData.procedure_id
                    ? parseInt(bookingFormData.procedure_id)
                    : undefined,
                booking_date: bookingFormData.booking_date,
                notes: bookingFormData.notes || undefined,
            });

            const bookingsRes = await adminApi.getPatientBookings(selectedPatient.id);
            setPatientBookings(bookingsRes.data || []);
            setShowBookingForm(false);
            setBookingFormData({ staff_id: '', procedure_id: '', booking_date: '', notes: '' });
        } catch (error) {
            logger.error('Failed to create booking:', { error: error });
            alert(t('admin.patients.status.bookingCreateFailed'));
        } finally {
            setSaving(false);
        }
    };

    const handleUpdateBookingStatus = async (bookingId: number, status: string) => {
        if (!selectedPatient) return;

        // Optimistic: flip the status in local state immediately
        const snapshot = patientBookings;
        const typedStatus = status as PatientBooking['status'];
        setPatientBookings((prev) =>
            prev.map((b) => (b.id === bookingId ? { ...b, status: typedStatus } : b))
        );

        try {
            await adminApi.updatePatientBooking(selectedPatient.id, bookingId, { status });
            // Sync with server to get any server-computed fields
            const bookingsRes = await adminApi.getPatientBookings(selectedPatient.id);
            setPatientBookings(bookingsRes.data || []);
        } catch (error) {
            // Roll back
            setPatientBookings(snapshot);
            logger.error('Failed to update booking:', { error: error });
        }
    };

    const handleAddCommunication = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedPatient) return;
        setSaving(true);

        // --- Optimistic update: append a temporary entry immediately so the
        //     doctor sees their note without waiting for the server roundtrip.
        const snapshot = patientCommunications;
        const optimisticEntry: PatientCommunication = {
            id: -Date.now(), // temporary negative id
            patient_id: selectedPatient.id,
            ...communicationFormData,
            sent_at: new Date().toISOString(),
        };
        setPatientCommunications([optimisticEntry, ...patientCommunications]);
        setShowCommunicationForm(false);
        const pendingForm = { ...communicationFormData };
        setCommunicationFormData({ type: 'note', subject: '', content: '' });

        try {
            await adminApi.addPatientCommunication(selectedPatient.id, pendingForm);
            // Replace optimistic entry with canonical server data
            const communicationsRes = await adminApi.getPatientCommunications(selectedPatient.id);
            setPatientCommunications(communicationsRes.data || []);
        } catch (error) {
            // Roll back optimistic change
            setPatientCommunications(snapshot);
            setShowCommunicationForm(true);
            setCommunicationFormData(pendingForm);
            logger.error('Failed to add communication:', { error: error });
            setSaveStatus({
                type: 'error',
                message: t('admin.patients.status.communicationAddFailed'),
            });
            setTimeout(() => setSaveStatus(null), 4000);
        } finally {
            setSaving(false);
        }
    };

    const handleSendSms = async () => {
        if (!selectedPatient?.phone) {
            alert(t('admin.patients.status.noPhone'));
            return;
        }

        const message = prompt(t('admin.patients.prompts.smsContent'));
        if (!message) return;

        try {
            await adminApi.sendPatientSms(selectedPatient.id, message);
            alert(t('admin.patients.status.smsLogged'));
            const communicationsRes = await adminApi.getPatientCommunications(selectedPatient.id);
            setPatientCommunications(communicationsRes.data || []);
        } catch (error) {
            logger.error('Failed to send SMS:', { error: error });
            alert(t('admin.patients.status.smsSendFailed'));
        }
    };

    const handleSendEmail = async () => {
        if (!selectedPatient?.email) {
            alert(t('admin.patients.status.noEmail'));
            return;
        }

        const subject = prompt(t('admin.patients.prompts.emailSubject'));
        if (!subject) return;
        const message = prompt(t('admin.patients.prompts.emailContent'));
        if (!message) return;

        try {
            await adminApi.sendPatientEmail(selectedPatient.id, subject, message);
            alert(t('admin.patients.status.emailLogged'));
            const communicationsRes = await adminApi.getPatientCommunications(selectedPatient.id);
            setPatientCommunications(communicationsRes.data || []);
        } catch (error) {
            logger.error('Failed to send email:', { error: error });
            alert(t('admin.patients.status.emailSendFailed'));
        }
    };

    const filteredPatients = useMemo(() => {
        if (!deferredSearchQuery) return patients;
        const query = deferredSearchQuery.toLowerCase();
        return patients.filter((p) => {
            return (
                p.first_name.toLowerCase().includes(query) ||
                p.last_name.toLowerCase().includes(query) ||
                p.email?.toLowerCase().includes(query) ||
                p.phone?.includes(query)
            );
        });
    }, [deferredSearchQuery, patients]);

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'confirmed':
                return 'bg-[#EAF6EF] text-[#0F7A52]';
            case 'completed':
                return 'bg-[#EAF1FB] text-[#1D5394]';
            case 'cancelled':
                return 'bg-red-50 text-red-700';
            case 'no-show':
                return 'bg-[#FBF3EA] text-[#A0620D]';
            default:
                return 'bg-[#FBF3EA] text-[#A0620D]';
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

    const getCommunicationIcon = (type: string) => {
        switch (type) {
            case 'email':
                return <Mail size={16} className="text-blue-500" />;
            case 'sms':
                return <Phone size={16} className="text-green-500" />;
            case 'call':
                return <Phone size={16} className="text-[#1D5394]" />;
            default:
                return <FileText size={16} className="text-[#5A6A7E]" />;
        }
    };

    if (loading) {
        return (
            <div className="p-6 space-y-4">
                <div className="flex justify-between items-center">
                    <div className="h-7 w-40 rounded-lg bg-slate-200/60 animate-pulse" />
                    <div className="h-9 w-32 rounded-lg bg-slate-200/60 animate-pulse" />
                </div>
                <TableSkeleton rows={10} />
            </div>
        );
    }

    return (
        <div>
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-6">
                <h2 className="text-xl sm:text-2xl font-bold text-[#1A2332]">
                    {t('admin.patients.title')}
                </h2>
                <button
                    onClick={handleNew}
                    className="flex items-center gap-2 px-3 sm:px-4 py-2 bg-[#1D5394] text-white rounded-lg hover:bg-[#174680] transition-colors text-sm sm:text-base"
                >
                    <Plus size={18} /> {t('admin.patients.addPatient')}
                </button>
            </div>

            {/* Search */}
            <div className="bg-white border border-[#E8ECF0] rounded-xl shadow-[0_1px_4px_rgba(45,65,90,0.08)] p-4 mb-6">
                <div className="relative">
                    <Search
                        size={18}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8FA0B4]"
                    />
                    <input
                        type="text"
                        placeholder={t('admin.patients.searchPlaceholder')}
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                    />
                </div>
            </div>

            {/* Patients List - Mobile Cards */}
            <div className="lg:hidden space-y-3">
                {filteredPatients.map((patient) => (
                    <div
                        key={patient.id}
                        className="bg-white border border-[#E8ECF0] rounded-xl shadow-[0_1px_4px_rgba(45,65,90,0.08)] p-4"
                    >
                        <div className="flex items-start gap-3">
                            <div className="w-10 h-10 rounded-full bg-[#EAF1FB] flex items-center justify-center text-[#1D5394] font-bold flex-shrink-0">
                                {patient.first_name.charAt(0)}
                                {patient.last_name.charAt(0)}
                            </div>
                            <div className="flex-1 min-w-0">
                                <div className="font-medium text-[#1A2332]">
                                    {patient.first_name} {patient.last_name}
                                </div>
                                {patient.phone && (
                                    <div className="flex items-center gap-1 text-sm text-[#5A6A7E] mt-1">
                                        <Phone size={14} /> {patient.phone}
                                    </div>
                                )}
                                {patient.email && (
                                    <div className="flex items-center gap-1 text-xs text-[#5A6A7E] truncate">
                                        <Mail size={12} /> {patient.email}
                                    </div>
                                )}
                            </div>
                            <span
                                className={`px-2 py-1 text-xs rounded-full flex-shrink-0 ${patient.is_active ? 'bg-[#EAF6EF] text-[#0F7A52]' : 'bg-[#F0F4F8] text-[#5A6A7E]'}`}
                            >
                                {patient.is_active
                                    ? t('admin.patients.active')
                                    : t('admin.patients.inactive')}
                            </span>
                        </div>
                        <div className="flex items-center gap-2 mt-3 pt-3 border-t">
                            <button
                                onClick={() => handleViewDetails(patient)}
                                className="flex-1 flex items-center justify-center gap-1 p-2 text-[#1D5394] bg-blue-50 rounded-lg text-sm"
                            >
                                <User size={16} /> {t('admin.patients.details')}
                            </button>
                            <button
                                onClick={() => handleEdit(patient)}
                                className="p-2 text-[#8FA0B4] hover:text-[#1D5394] hover:bg-[#EAF1FB] rounded-lg"
                            >
                                <Edit2 size={18} />
                            </button>
                            <button
                                onClick={() => handleDelete(patient.id)}
                                className="p-2 text-[#8FA0B4] hover:text-red-600 hover:bg-red-50 rounded-lg"
                            >
                                <Trash2 size={18} />
                            </button>
                        </div>
                    </div>
                ))}
                {filteredPatients.length === 0 && (
                    <div className="text-center py-12 text-[#5A6A7E] bg-white border border-[#E8ECF0] rounded-xl shadow-[0_1px_4px_rgba(45,65,90,0.08)]">
                        {searchQuery
                            ? t('admin.patients.noResults')
                            : t('admin.patients.noPatients')}
                    </div>
                )}
            </div>

            {/* Patients List - Desktop Table */}
            <div className="hidden lg:block bg-white border border-[#E8ECF0] rounded-xl shadow-[0_1px_4px_rgba(45,65,90,0.08)] overflow-hidden">
                <table className="w-full">
                    <thead className="bg-[#F7F9FB]">
                        <tr>
                            <th className="px-4 py-3 text-left text-sm font-medium text-[#5A6A7E]">
                                {t('admin.patients.patient')}
                            </th>
                            <th className="px-4 py-3 text-left text-sm font-medium text-[#5A6A7E]">
                                {t('admin.patients.contact')}
                            </th>
                            <th className="px-4 py-3 text-left text-sm font-medium text-[#5A6A7E]">
                                {t('admin.patients.birthDate')}
                            </th>
                            <th className="px-4 py-3 text-center text-sm font-medium text-[#5A6A7E]">
                                {t('admin.patients.statusLabel')}
                            </th>
                            <th className="px-4 py-3 text-right text-sm font-medium text-[#5A6A7E]">
                                {t('admin.patients.actions')}
                            </th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E8ECF0]">
                        {filteredPatients.map((patient) => (
                            <tr key={patient.id} className="hover:bg-[#F7F9FB]">
                                <td className="px-4 py-3">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-full bg-[#EAF1FB] flex items-center justify-center text-[#1D5394] font-bold">
                                            {patient.first_name.charAt(0)}
                                            {patient.last_name.charAt(0)}
                                        </div>
                                        <div>
                                            <span className="font-medium text-[#1A2332]">
                                                {patient.first_name} {patient.last_name}
                                            </span>
                                            {patient.pesel && (
                                                <span className="text-xs text-[#5A6A7E] block">
                                                    {t('admin.patients.pesel')}: {patient.pesel}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </td>
                                <td className="px-4 py-3">
                                    <div className="text-sm">
                                        {patient.phone && (
                                            <div className="flex items-center gap-1 text-[#5A6A7E]">
                                                <Phone size={14} /> {patient.phone}
                                            </div>
                                        )}
                                        {patient.email && (
                                            <div className="flex items-center gap-1 text-[#5A6A7E] text-xs">
                                                <Mail size={12} /> {patient.email}
                                            </div>
                                        )}
                                    </div>
                                </td>
                                <td className="px-4 py-3 text-sm text-[#5A6A7E]">
                                    {patient.date_of_birth
                                        ? new Date(patient.date_of_birth).toLocaleDateString(
                                              'pl-PL'
                                          )
                                        : '-'}
                                </td>
                                <td className="px-4 py-3 text-center">
                                    <span
                                        className={`px-2 py-1 text-xs rounded-full ${patient.is_active ? 'bg-[#EAF6EF] text-[#0F7A52]' : 'bg-[#F0F4F8] text-[#5A6A7E]'}`}
                                    >
                                        {patient.is_active
                                            ? t('admin.patients.active')
                                            : t('admin.patients.inactive')}
                                    </span>
                                </td>
                                <td className="px-4 py-3">
                                    <div className="flex items-center justify-end gap-1">
                                        <button
                                            onClick={() => handleViewDetails(patient)}
                                            className="p-2 text-[#8FA0B4] hover:text-[#1D5394] hover:bg-blue-50 rounded-lg transition-colors"
                                            title={t('admin.patients.details')}
                                        >
                                            <User size={18} />
                                        </button>
                                        <button
                                            onClick={() => handleEdit(patient)}
                                            className="p-2 text-[#8FA0B4] hover:text-[#1D5394] hover:bg-[#EAF1FB] rounded-lg transition-colors"
                                            title={t('admin.patients.edit')}
                                        >
                                            <Edit2 size={18} />
                                        </button>
                                        <button
                                            onClick={() => handleDelete(patient.id)}
                                            className="p-2 text-[#8FA0B4] hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                            title={t('admin.patients.delete')}
                                        >
                                            <Trash2 size={18} />
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>

                {filteredPatients.length === 0 && (
                    <div className="text-center py-12 text-[#5A6A7E]">
                        {searchQuery
                            ? t('admin.patients.noResultsForSearch')
                            : t('admin.patients.noPatientsAddFirst')}
                    </div>
                )}
            </div>

            <SaveStatusBar
                hasChanges={false}
                saving={saving}
                onSave={() => {}}
                successMessage={saveStatus?.type === 'success' ? saveStatus.message : undefined}
                errorMessage={saveStatus?.type === 'error' ? saveStatus.message : undefined}
            />

            {/* Patient Form Modal */}
            {showForm && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white border border-[#E8ECF0] rounded-2xl shadow-[0_2px_16px_rgba(45,65,90,0.10)] w-full max-w-4xl max-h-[95vh] overflow-y-auto">
                        <div className={`${ADMIN_MODAL_HEADER_P6_CLASS} bg-white`}>
                            <h3 className="text-xl font-bold">
                                {editingPatient
                                    ? t('admin.patients.form.editTitle')
                                    : t('admin.patients.form.newTitle')}
                            </h3>
                            <button
                                onClick={() => setShowForm(false)}
                                className="p-2 hover:bg-[#F0F4F8] rounded-lg"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className="p-6 space-y-4">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                        {t('admin.patients.form.firstNameRequired')}
                                    </label>
                                    <input
                                        type="text"
                                        value={formData.first_name}
                                        onChange={(e) =>
                                            setFormData({ ...formData, first_name: e.target.value })
                                        }
                                        required
                                        className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                        {t('admin.patients.form.lastNameRequired')}
                                    </label>
                                    <input
                                        type="text"
                                        value={formData.last_name}
                                        onChange={(e) =>
                                            setFormData({ ...formData, last_name: e.target.value })
                                        }
                                        required
                                        className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                        {t('admin.patients.form.email')}
                                    </label>
                                    <input
                                        type="email"
                                        value={formData.email}
                                        onChange={(e) =>
                                            setFormData({ ...formData, email: e.target.value })
                                        }
                                        className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                        {t('admin.patients.form.phone')}
                                    </label>
                                    <input
                                        type="tel"
                                        value={formData.phone}
                                        onChange={(e) =>
                                            setFormData({ ...formData, phone: e.target.value })
                                        }
                                        className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                        {t('admin.patients.form.birthDate')}
                                    </label>
                                    <input
                                        type="date"
                                        value={formData.date_of_birth}
                                        onChange={(e) =>
                                            setFormData({
                                                ...formData,
                                                date_of_birth: e.target.value,
                                            })
                                        }
                                        className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                        {t('admin.patients.form.pesel')}
                                    </label>
                                    <input
                                        type="text"
                                        value={formData.pesel}
                                        onChange={(e) =>
                                            setFormData({ ...formData, pesel: e.target.value })
                                        }
                                        maxLength={11}
                                        className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                    {t('admin.patients.form.address')}
                                </label>
                                <textarea
                                    value={formData.address}
                                    onChange={(e) =>
                                        setFormData({ ...formData, address: e.target.value })
                                    }
                                    rows={4}
                                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent resize-y"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                    {t('admin.patients.form.notes')}
                                </label>
                                <textarea
                                    value={formData.notes}
                                    onChange={(e) =>
                                        setFormData({ ...formData, notes: e.target.value })
                                    }
                                    rows={8}
                                    placeholder={t('admin.patients.form.notesPlaceholder')}
                                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent resize-y"
                                />
                            </div>

                            <div className="flex justify-end gap-3 pt-4">
                                <button
                                    type="button"
                                    onClick={() => setShowForm(false)}
                                    className="px-4 py-2 text-[#5A6A7E] hover:bg-[#F0F4F8] rounded-lg transition-colors"
                                >
                                    {t('buttons.close')}
                                </button>
                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="flex items-center gap-2 px-4 py-2 bg-[#1D5394] text-white rounded-lg hover:bg-[#174680] transition-colors disabled:opacity-50"
                                >
                                    <Save size={18} />
                                    {saving ? t('admin.save.saving') : t('admin.save.saveChanges')}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Patient Details Modal */}
            {showDetails && selectedPatient && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white border border-[#E8ECF0] rounded-2xl shadow-[0_2px_16px_rgba(45,65,90,0.10)] w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
                        <div className="p-6 border-b flex justify-between items-center">
                            <div className="flex items-center gap-4">
                                <div className="w-14 h-14 rounded-full bg-[#EAF1FB] flex items-center justify-center text-[#1D5394] text-xl font-bold">
                                    {selectedPatient.first_name.charAt(0)}
                                    {selectedPatient.last_name.charAt(0)}
                                </div>
                                <div>
                                    <h3 className="text-xl font-bold">
                                        {selectedPatient.first_name} {selectedPatient.last_name}
                                    </h3>
                                    <div className="flex items-center gap-4 text-sm text-[#5A6A7E]">
                                        {selectedPatient.phone && (
                                            <span className="flex items-center gap-1">
                                                <Phone size={14} /> {selectedPatient.phone}
                                            </span>
                                        )}
                                        {selectedPatient.email && (
                                            <span className="flex items-center gap-1">
                                                <Mail size={14} /> {selectedPatient.email}
                                            </span>
                                        )}
                                    </div>
                                </div>
                            </div>
                            <div className="flex items-center gap-2">
                                <button
                                    onClick={handleSendSms}
                                    className="flex items-center gap-1 px-3 py-2 bg-[#EAF6EF] text-[#0F7A52] rounded-lg hover:bg-green-200 transition-colors text-sm"
                                >
                                    <Phone size={16} /> {t('admin.patients.communication.sms')}
                                </button>
                                <button
                                    onClick={handleSendEmail}
                                    className="flex items-center gap-1 px-3 py-2 bg-[#EAF1FB] text-[#1D5394] rounded-lg hover:bg-blue-200 transition-colors text-sm"
                                >
                                    <Mail size={16} /> {t('admin.patients.communication.email')}
                                </button>
                                <button
                                    onClick={() => setShowDetails(false)}
                                    className="p-2 hover:bg-[#F0F4F8] rounded-lg"
                                >
                                    <X size={20} />
                                </button>
                            </div>
                        </div>

                        {/* Tabs */}
                        <div className="border-b flex">
                            <button
                                onClick={() => setActiveTab('bookings')}
                                className={`px-6 py-3 text-sm font-medium transition-colors ${activeTab === 'bookings' ? 'border-2 border-[#E2E6EA] border-t-[#1D5394] text-[#1D5394]' : 'text-[#5A6A7E] hover:text-[#5A6A7E]'}`}
                            >
                                <Calendar size={16} className="inline mr-2" />
                                {t('admin.patients.tabs.bookings', {
                                    count: patientBookings.length,
                                })}
                            </button>
                            <button
                                onClick={() => setActiveTab('communications')}
                                className={`px-6 py-3 text-sm font-medium transition-colors ${activeTab === 'communications' ? 'border-2 border-[#E2E6EA] border-t-[#1D5394] text-[#1D5394]' : 'text-[#5A6A7E] hover:text-[#5A6A7E]'}`}
                            >
                                <MessageSquare size={16} className="inline mr-2" />
                                {t('admin.patients.tabs.communications', {
                                    count: patientCommunications.length,
                                })}
                            </button>
                        </div>

                        {/* Tab Content */}
                        <div className="flex-1 overflow-y-auto p-6">
                            {loadingDetails ? (
                                activeTab === 'communications' ? (
                                    <PatientNotesSkeleton />
                                ) : (
                                    <TableSkeleton rows={5} />
                                )
                            ) : (
                                activeTab === 'bookings' && (
                                    <div>
                                        <div className="flex justify-between items-center mb-4">
                                            <h4 className="font-semibold text-[#1A2332]">
                                                {t('admin.patients.detailsModal.bookingHistory')}
                                            </h4>
                                            <button
                                                onClick={() => setShowBookingForm(true)}
                                                className="flex items-center gap-1 px-3 py-2 bg-[#1D5394] text-white rounded-lg hover:bg-[#174680] transition-colors text-sm"
                                            >
                                                <Plus size={16} /> {t('admin.patients.booking.new')}
                                            </button>
                                        </div>

                                        {patientBookings.length === 0 ? (
                                            <p className="text-center py-8 text-[#5A6A7E]">
                                                {t('admin.bookings.noBookings')}
                                            </p>
                                        ) : (
                                            <div className="space-y-3">
                                                {patientBookings.map((booking) => (
                                                    <div
                                                        key={booking.id}
                                                        className="bg-[#F7F9FB] rounded-lg p-4 flex items-center justify-between"
                                                    >
                                                        <div>
                                                            <div className="flex items-center gap-2">
                                                                <span className="font-medium">
                                                                    {booking.procedure_name ||
                                                                        t(
                                                                            'admin.dashboard.consultation'
                                                                        )}
                                                                </span>
                                                                <span
                                                                    className={`px-2 py-0.5 text-xs rounded-full ${getStatusColor(booking.status)}`}
                                                                >
                                                                    {getStatusLabel(booking.status)}
                                                                </span>
                                                            </div>
                                                            <div className="text-sm text-[#5A6A7E] mt-1">
                                                                <span className="flex items-center gap-1">
                                                                    <Clock size={14} />
                                                                    {new Date(
                                                                        booking.booking_date
                                                                    ).toLocaleDateString('pl-PL', {
                                                                        weekday: 'long',
                                                                        day: 'numeric',
                                                                        month: 'long',
                                                                        year: 'numeric',
                                                                    })}
                                                                </span>
                                                                {booking.staff_name && (
                                                                    <span className="ml-4">
                                                                        {t(
                                                                            'admin.patients.booking.doctorLabel'
                                                                        )}
                                                                        : {booking.staff_name}
                                                                    </span>
                                                                )}
                                                            </div>
                                                            {booking.notes && (
                                                                <p className="text-sm text-[#5A6A7E] mt-1">
                                                                    {booking.notes}
                                                                </p>
                                                            )}
                                                        </div>
                                                        <div className="flex items-center gap-2">
                                                            <select
                                                                value={booking.status}
                                                                onChange={(e) =>
                                                                    handleUpdateBookingStatus(
                                                                        booking.id,
                                                                        e.target.value
                                                                    )
                                                                }
                                                                className="text-sm border rounded-lg px-2 py-1 focus:ring-2 focus:ring-[#1D5394]"
                                                            >
                                                                <option value="pending">
                                                                    {t('admin.status.pending')}
                                                                </option>
                                                                <option value="confirmed">
                                                                    {t('admin.status.confirmed')}
                                                                </option>
                                                                <option value="completed">
                                                                    {t('admin.status.completed')}
                                                                </option>
                                                                <option value="cancelled">
                                                                    {t('admin.status.cancelled')}
                                                                </option>
                                                                <option value="no-show">
                                                                    {t('admin.status.noShow')}
                                                                </option>
                                                            </select>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                )
                            )}

                            {!loadingDetails && activeTab === 'communications' && (
                                <div>
                                    <div className="flex justify-between items-center mb-4">
                                        <h4 className="font-semibold text-[#1A2332]">
                                            {t('admin.patients.detailsModal.communicationHistory')}
                                        </h4>
                                        <button
                                            onClick={() => setShowCommunicationForm(true)}
                                            className="flex items-center gap-1 px-3 py-2 bg-[#1D5394] text-white rounded-lg hover:bg-[#174680] transition-colors text-sm"
                                        >
                                            <Plus size={16} />{' '}
                                            {t('admin.patients.communication.addEntry')}
                                        </button>
                                    </div>

                                    {patientCommunications.length === 0 ? (
                                        <p className="text-center py-8 text-[#5A6A7E]">
                                            {t('admin.patients.communication.noEntries')}
                                        </p>
                                    ) : (
                                        <div className="space-y-3">
                                            {patientCommunications.map((comm) => (
                                                <div
                                                    key={comm.id}
                                                    className="bg-[#F7F9FB] rounded-lg p-4"
                                                >
                                                    <div className="flex items-center gap-2 mb-2">
                                                        {getCommunicationIcon(comm.type)}
                                                        <span className="font-medium capitalize">
                                                            {comm.type}
                                                        </span>
                                                        {comm.subject && (
                                                            <span className="text-[#5A6A7E]">
                                                                - {comm.subject}
                                                            </span>
                                                        )}
                                                        <span className="text-xs text-[#8FA0B4] ml-auto">
                                                            {new Date(
                                                                comm.sent_at
                                                            ).toLocaleDateString('pl-PL', {
                                                                day: 'numeric',
                                                                month: 'short',
                                                                hour: '2-digit',
                                                                minute: '2-digit',
                                                            })}
                                                        </span>
                                                    </div>
                                                    <p className="text-sm text-[#5A6A7E]">
                                                        {comm.content}
                                                    </p>
                                                    {comm.sent_by_name && (
                                                        <p className="text-xs text-[#8FA0B4] mt-2">
                                                            {t(
                                                                'admin.patients.communication.sentBy',
                                                                {
                                                                    name: comm.sent_by_name,
                                                                }
                                                            )}
                                                        </p>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* New Booking Form Modal */}
            {showBookingForm && selectedPatient && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[60] p-4">
                    <div className="bg-white border border-[#E8ECF0] rounded-2xl shadow-[0_2px_16px_rgba(45,65,90,0.10)] w-full max-w-2xl max-h-[92vh] overflow-y-auto">
                        <div className="p-6 border-b flex justify-between items-center">
                            <h3 className="text-lg font-bold">{t('admin.patients.booking.new')}</h3>
                            <button
                                onClick={() => setShowBookingForm(false)}
                                className="p-2 hover:bg-[#F0F4F8] rounded-lg"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <form onSubmit={handleCreateBooking} className="p-6 space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                    {t('admin.bookings.service')}
                                </label>
                                <select
                                    value={bookingFormData.procedure_id}
                                    onChange={(e) =>
                                        setBookingFormData({
                                            ...bookingFormData,
                                            procedure_id: e.target.value,
                                        })
                                    }
                                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                >
                                    <option value="">
                                        {t('admin.patients.booking.selectProcedure')}
                                    </option>
                                    {procedures.map((p) => (
                                        <option key={p.id} value={p.id}>
                                            {p.name} ({p.price.toFixed(2)} PLN)
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                    {t('admin.bookings.specialist')}
                                </label>
                                <select
                                    value={bookingFormData.staff_id}
                                    onChange={(e) =>
                                        setBookingFormData({
                                            ...bookingFormData,
                                            staff_id: e.target.value,
                                        })
                                    }
                                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                >
                                    <option value="">
                                        {t('admin.patients.booking.selectDoctor')}
                                    </option>
                                    {staff.map((s) => (
                                        <option key={s.id} value={s.id}>
                                            {s.name}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                    {t('admin.bookings.dateTime')} *
                                </label>
                                <input
                                    type="datetime-local"
                                    value={bookingFormData.booking_date}
                                    onChange={(e) =>
                                        setBookingFormData({
                                            ...bookingFormData,
                                            booking_date: e.target.value,
                                        })
                                    }
                                    required
                                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                    {t('admin.bookings.notes')}
                                </label>
                                <textarea
                                    value={bookingFormData.notes}
                                    onChange={(e) =>
                                        setBookingFormData({
                                            ...bookingFormData,
                                            notes: e.target.value,
                                        })
                                    }
                                    rows={6}
                                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent resize-y"
                                />
                            </div>

                            <div className="flex justify-end gap-3 pt-4">
                                <button
                                    type="button"
                                    onClick={() => setShowBookingForm(false)}
                                    className="px-4 py-2 text-[#5A6A7E] hover:bg-[#F0F4F8] rounded-lg transition-colors"
                                >
                                    {t('buttons.close')}
                                </button>
                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="flex items-center gap-2 px-4 py-2 bg-[#1D5394] text-white rounded-lg hover:bg-[#174680] transition-colors disabled:opacity-50"
                                >
                                    <Save size={18} />
                                    {saving
                                        ? t('admin.save.saving')
                                        : t('admin.patients.booking.create')}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Communication Form Modal */}
            {showCommunicationForm && selectedPatient && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[60] p-4">
                    <div className="bg-white border border-[#E8ECF0] rounded-2xl shadow-[0_2px_16px_rgba(45,65,90,0.10)] w-full max-w-2xl max-h-[92vh] overflow-y-auto">
                        <div className="p-6 border-b flex justify-between items-center">
                            <h3 className="text-lg font-bold">
                                {t('admin.patients.communication.addEntry')}
                            </h3>
                            <button
                                onClick={() => setShowCommunicationForm(false)}
                                className="p-2 hover:bg-[#F0F4F8] rounded-lg"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <form onSubmit={handleAddCommunication} className="p-6 space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                    {t('admin.patients.communication.type')}
                                </label>
                                <select
                                    value={communicationFormData.type}
                                    onChange={(e) =>
                                        setCommunicationFormData({
                                            ...communicationFormData,
                                            type: e.target.value as
                                                | 'email'
                                                | 'sms'
                                                | 'call'
                                                | 'note',
                                        })
                                    }
                                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                >
                                    <option value="note">
                                        {t('admin.patients.communication.note')}
                                    </option>
                                    <option value="call">
                                        {t('admin.patients.communication.call')}
                                    </option>
                                    <option value="email">
                                        {t('admin.patients.communication.email')}
                                    </option>
                                    <option value="sms">
                                        {t('admin.patients.communication.sms')}
                                    </option>
                                </select>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                    {t('admin.patients.communication.subject')}
                                </label>
                                <input
                                    type="text"
                                    value={communicationFormData.subject}
                                    onChange={(e) =>
                                        setCommunicationFormData({
                                            ...communicationFormData,
                                            subject: e.target.value,
                                        })
                                    }
                                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                    {t('admin.patients.communication.contentRequired')}
                                </label>
                                <textarea
                                    value={communicationFormData.content}
                                    onChange={(e) =>
                                        setCommunicationFormData({
                                            ...communicationFormData,
                                            content: e.target.value,
                                        })
                                    }
                                    required
                                    rows={10}
                                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent resize-y"
                                />
                            </div>

                            <div className="flex justify-end gap-3 pt-4">
                                <button
                                    type="button"
                                    onClick={() => setShowCommunicationForm(false)}
                                    className="px-4 py-2 text-[#5A6A7E] hover:bg-[#F0F4F8] rounded-lg transition-colors"
                                >
                                    {t('buttons.close')}
                                </button>
                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="flex items-center gap-2 px-4 py-2 bg-[#1D5394] text-white rounded-lg hover:bg-[#174680] transition-colors disabled:opacity-50"
                                >
                                    <Send size={18} />
                                    {saving
                                        ? t('admin.save.saving')
                                        : t('admin.patients.communication.add')}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
