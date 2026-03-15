-- Add composite indexes for booking conflict checks, slot lookups, and patient booking history queries
-- Idempotent migration: safe to run multiple times

CREATE INDEX IF NOT EXISTS bookings_staff_date_time_idx
    ON bookings (staff_id, booking_date, booking_time);

CREATE INDEX IF NOT EXISTS bookings_date_status_idx
    ON bookings (booking_date, status);

CREATE INDEX IF NOT EXISTS patient_bookings_patient_date_idx
    ON patient_bookings (patient_id, booking_date);

CREATE INDEX IF NOT EXISTS patient_bookings_patient_status_idx
    ON patient_bookings (patient_id, status);
