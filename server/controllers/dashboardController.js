import db from '../config/database.js';

/**
 * Get dashboard statistics
 * GET /api/dashboard/stats
 */
export const getDashboardStats = (req, res) => {
  try {
    // Get total bookings and today's bookings
    const today = new Date().toISOString().split('T')[0];
    
    const bookingsStats = db.prepare(`
      SELECT 
        COUNT(*) as total_bookings,
        SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending_bookings,
        SUM(CASE WHEN status = 'confirmed' THEN 1 ELSE 0 END) as confirmed_bookings,
        SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed_bookings,
        SUM(CASE WHEN booking_date = ? THEN 1 ELSE 0 END) as bookings_today
      FROM bookings
    `).get(today);

    // Get revenue stats
    const revenueStats = db.prepare(`
      SELECT 
        COALESCE(SUM(CASE WHEN payment_status = 'paid' THEN amount ELSE 0 END), 0) as total_revenue,
        COALESCE(SUM(CASE WHEN payment_status = 'paid' AND booking_date >= date('now', '-30 days') THEN amount ELSE 0 END), 0) as revenue_30_days,
        COALESCE(SUM(CASE WHEN payment_status = 'paid' AND booking_date >= date('now', '-7 days') THEN amount ELSE 0 END), 0) as revenue_7_days
      FROM bookings
    `).get();

    // Get staff count
    const staffCount = db.prepare('SELECT COUNT(*) as count FROM staff WHERE is_active = 1').get();

    // Get news count
    const newsCount = db.prepare('SELECT COUNT(*) as count FROM news').get();

    // Get services count
    const servicesCount = db.prepare('SELECT COUNT(*) as count FROM services WHERE is_active = 1').get();

    // Get procedures count
    const proceduresCount = db.prepare('SELECT COUNT(*) as count FROM procedures WHERE is_active = 1').get();

    // Get patients count
    const patientsCount = db.prepare('SELECT COUNT(*) as count FROM patients WHERE is_active = 1').get();

    // Get patient bookings stats
    const patientBookingsStats = db.prepare(`
      SELECT 
        COUNT(*) as total,
        SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending,
        SUM(CASE WHEN status = 'confirmed' THEN 1 ELSE 0 END) as confirmed
      FROM patient_bookings
    `).get();

    // Get recent bookings
    const recentBookings = db.prepare(`
      SELECT 
        b.id, b.booking_reference, b.customer_name, b.booking_date, b.booking_time, 
        b.status, b.amount, s.name as staff_name, sv.name as service_name
      FROM bookings b
      LEFT JOIN staff s ON b.staff_id = s.id
      LEFT JOIN services sv ON b.service_id = sv.id
      ORDER BY b.created_at DESC
      LIMIT 5
    `).all();

    // Get upcoming bookings for today
    const upcomingToday = db.prepare(`
      SELECT 
        b.id, b.booking_reference, b.customer_name, b.booking_time, 
        b.status, s.name as staff_name, sv.name as service_name
      FROM bookings b
      LEFT JOIN staff s ON b.staff_id = s.id
      LEFT JOIN services sv ON b.service_id = sv.id
      WHERE b.booking_date = ? AND b.status IN ('pending', 'confirmed')
      ORDER BY b.booking_time ASC
    `).all(today);

    // Get bookings by category (last 30 days)
    const bookingsByCategory = db.prepare(`
      SELECT 
        COALESCE(sv.category, 'Inne') as category,
        COUNT(*) as count,
        SUM(b.amount) as revenue
      FROM bookings b
      LEFT JOIN services sv ON b.service_id = sv.id
      WHERE b.booking_date >= date('now', '-30 days')
      GROUP BY sv.category
      ORDER BY count DESC
    `).all();

    res.json({
      success: true,
      data: {
        bookings: {
          total: bookingsStats?.total_bookings || 0,
          pending: bookingsStats?.pending_bookings || 0,
          confirmed: bookingsStats?.confirmed_bookings || 0,
          completed: bookingsStats?.completed_bookings || 0,
          today: bookingsStats?.bookings_today || 0
        },
        revenue: {
          total: revenueStats?.total_revenue || 0,
          last30Days: revenueStats?.revenue_30_days || 0,
          last7Days: revenueStats?.revenue_7_days || 0
        },
        counts: {
          staff: staffCount?.count || 0,
          news: newsCount?.count || 0,
          services: servicesCount?.count || 0,
          procedures: proceduresCount?.count || 0,
          patients: patientsCount?.count || 0
        },
        patientBookings: {
          total: patientBookingsStats?.total || 0,
          pending: patientBookingsStats?.pending || 0,
          confirmed: patientBookingsStats?.confirmed || 0
        },
        recentBookings,
        upcomingToday,
        bookingsByCategory
      }
    });
  } catch (error) {
    console.error('Error fetching dashboard stats:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch dashboard stats' });
  }
};

/**
 * Get revenue report
 * GET /api/dashboard/revenue
 */
export const getRevenueReport = (req, res) => {
  try {
    const { period = '30days' } = req.query;

    let dateFilter;
    switch (period) {
      case '7days':
        dateFilter = "date('now', '-7 days')";
        break;
      case '90days':
        dateFilter = "date('now', '-90 days')";
        break;
      case 'year':
        dateFilter = "date('now', '-1 year')";
        break;
      default:
        dateFilter = "date('now', '-30 days')";
    }

    const dailyRevenue = db.prepare(`
      SELECT 
        booking_date as date,
        COUNT(*) as bookings,
        SUM(CASE WHEN payment_status = 'paid' THEN amount ELSE 0 END) as revenue
      FROM bookings
      WHERE booking_date >= ${dateFilter}
      GROUP BY booking_date
      ORDER BY booking_date ASC
    `).all();

    const categoryRevenue = db.prepare(`
      SELECT 
        COALESCE(sv.category, 'Inne') as category,
        COUNT(*) as bookings,
        SUM(CASE WHEN b.payment_status = 'paid' THEN b.amount ELSE 0 END) as revenue
      FROM bookings b
      LEFT JOIN services sv ON b.service_id = sv.id
      WHERE b.booking_date >= ${dateFilter}
      GROUP BY sv.category
      ORDER BY revenue DESC
    `).all();

    const staffRevenue = db.prepare(`
      SELECT 
        COALESCE(s.name, 'Nieprzypisany') as staff_name,
        COUNT(*) as bookings,
        SUM(CASE WHEN b.payment_status = 'paid' THEN b.amount ELSE 0 END) as revenue
      FROM bookings b
      LEFT JOIN staff s ON b.staff_id = s.id
      WHERE b.booking_date >= ${dateFilter}
      GROUP BY b.staff_id
      ORDER BY revenue DESC
    `).all();

    res.json({
      success: true,
      data: {
        dailyRevenue,
        categoryRevenue,
        staffRevenue
      }
    });
  } catch (error) {
    console.error('Error fetching revenue report:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch revenue report' });
  }
};
