import db from './server/config/database.js';
import crypto from 'crypto';

console.log('Testing consultation booking...');

try {
    // Check existing services
    const services = db.prepare('SELECT id, name, slug, price FROM services').all();
    console.log('Existing services:', services);
    
    // Check existing bookings
    const bookings = db.prepare('SELECT id, booking_reference FROM bookings ORDER BY id DESC LIMIT 5').all();
    console.log('Recent bookings:', bookings);
    
    // Test consultation booking creation
    const testBooking = {
        customer_name: 'Test User',
        customer_email: 'test@example.com',
        customer_phone: '123456789',
        booking_date: '2026-02-15',
        booking_time: '10:00',
        notes: 'Test consultation'
    };
    
    console.log('Creating test consultation booking...');
    
    // Generate booking reference
    const generateBookingReference = () => {
        const timestamp = Date.now().toString(36).toUpperCase();
        const random = require('crypto').randomBytes(4).toString('hex').toUpperCase();
        return `AMC-${timestamp}-${random}`;
    };
    
    const booking_reference = generateBookingReference();
    console.log('Generated reference:', booking_reference);
    
    // Check if reference exists
    const existingRef = db.prepare('SELECT id FROM bookings WHERE booking_reference = ?').get(booking_reference);
    console.log('Reference exists:', existingRef);
    
    // Find or create consultation service
    let consultationService = db.prepare('SELECT id FROM services WHERE slug LIKE ? AND price = 0 LIMIT 1').get('%konsultacja%');
    console.log('Found consultation service:', consultationService);
    
    if (!consultationService) {
        consultationService = db.prepare('SELECT id FROM services WHERE price = 0 LIMIT 1').get();
        console.log('Found free service:', consultationService);
    }
    
    if (!consultationService) {
        console.log('Creating new consultation service...');
        const result = db.prepare(`
            INSERT INTO services (name, slug, description, duration_minutes, price, category, is_active)
            VALUES (?, ?, ?, ?, ?, ?, 1)
        `).run(
            'Bezpłatna Konsultacja',
            `bezplatna-konsultacja-${Date.now()}`,
            'Bezpłatna konsultacja online lub telefoniczna.',
            60,
            0,
            'Konsultacje'
        );
        consultationService = { id: result.lastInsertRowid };
        console.log('Created service with ID:', consultationService.id);
    }
    
    console.log('Using service ID:', consultationService.id);
    
    // Insert booking
    const result = db.prepare(`
        INSERT INTO bookings (
            booking_reference, service_id, staff_id, customer_name, customer_email, 
            customer_phone, booking_date, booking_time, duration_minutes, notes, amount, payment_status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
        booking_reference,
        consultationService.id,
        null,
        testBooking.customer_name,
        testBooking.customer_email,
        testBooking.customer_phone,
        testBooking.booking_date,
        testBooking.booking_time,
        60,
        testBooking.notes || 'Bezpłatna konsultacja',
        0,
        'paid'
    );
    
    console.log('Booking created with ID:', result.lastInsertRowid);
    
    // Verify booking
    const newBooking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(result.lastInsertRowid);
    console.log('New booking:', newBooking);
    
} catch (error) {
    console.error('Error:', error);
} finally {
    process.exit(0);
}
