import type { AdminApiRequestClient } from '../core/types';
import type { BlockedTime, CalendarSlot, Staff, StaffCalendar, TimeSlot } from '../types';

export const createStaffModule = (client: Pick<AdminApiRequestClient, 'request'>) => ({
    getStaff(activeOnly = true, lang?: string) {
        const params = new URLSearchParams({ active_only: activeOnly.toString() });
        if (lang && lang !== 'pl') params.append('lang', lang);
        return client.request<Staff[]>(`/staff?${params}`);
    },

    getStaffMember(id: number, lang?: string) {
        const params = lang && lang !== 'pl' ? `?lang=${lang}` : '';
        return client.request<Staff>(`/staff/${id}${params}`);
    },

    createStaff(data: FormData) {
        return client.request<Staff>('/staff', { method: 'POST', body: data });
    },

    updateStaff(id: number, data: FormData) {
        return client.request<Staff>(`/staff/${id}`, { method: 'PUT', body: data });
    },

    deleteStaff(id: number) {
        return client.request<void>(`/staff/${id}`, { method: 'DELETE' });
    },

    reorderStaff(order: number[]) {
        return client.request<void>('/staff/reorder', {
            method: 'PATCH',
            body: JSON.stringify({ order }),
        });
    },

    getAvailableStaff() {
        return client.request<Staff[]>('/staff/available');
    },

    getAvailableDoctors() {
        return client.request<Staff[]>('/staff/available?doctors_only=true');
    },

    updateStaffConsultationStatus(id: number, status: 'available' | 'unavailable') {
        return client.request<Staff>(`/staff/${id}/consultation-status`, {
            method: 'PATCH',
            body: JSON.stringify({ consultation_status: status }),
        });
    },

    getStaffCalendar(id: number, startDate?: string, endDate?: string) {
        const params = new URLSearchParams();
        if (startDate) params.append('start_date', startDate);
        if (endDate) params.append('end_date', endDate);
        const queryString = params.toString();
        return client.request<StaffCalendar>(
            `/staff/${id}/calendar${queryString ? '?' + queryString : ''}`
        );
    },

    updateStaffCalendar(
        id: number,
        data: { weekly_schedule?: CalendarSlot[]; consultation_duration_minutes?: number }
    ) {
        return client.request<StaffCalendar>(`/staff/${id}/calendar-availability`, {
            method: 'PATCH',
            body: JSON.stringify(data),
        });
    },

    addBlockedTime(
        staffId: number,
        data: { start_datetime: string; end_datetime: string; reason?: string }
    ) {
        return client.request<BlockedTime>(`/staff/${staffId}/blocked-times`, {
            method: 'POST',
            body: JSON.stringify(data),
        });
    },

    deleteBlockedTime(staffId: number, blockedTimeId: number) {
        return client.request<void>(`/staff/${staffId}/blocked-times/${blockedTimeId}`, {
            method: 'DELETE',
        });
    },

    getStaffAvailableSlots(staffId: number, date: string) {
        return client.request<TimeSlot[]>(`/staff/${staffId}/available-slots?date=${date}`);
    },

    getStaffAvailableDates(staffId: number, startDate?: string, endDate?: string) {
        const params = new URLSearchParams();
        if (startDate) params.append('start_date', startDate);
        if (endDate) params.append('end_date', endDate);
        const queryString = params.toString();
        return client.request<string[]>(
            `/staff/${staffId}/available-dates${queryString ? '?' + queryString : ''}`
        );
    },

    getAvailableStaffAt(date: string, time?: string) {
        const params = new URLSearchParams({ date });
        if (time) params.append('time', time);
        return client.request<Staff[]>(`/staff/available-at?${params}`);
    },
});
