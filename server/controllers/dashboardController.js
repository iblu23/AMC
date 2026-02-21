import db from '../config/database.js';

/**
 * Get dashboard statistics
 * GET /api/dashboard/stats
 */
export const getDashboardStats = async (req, res) => {
  try {
    // Get total bookings and today's bookings
    const today = new Date().toISOString().split('T')[0];
    
    const { rows: [bookingsStats] } = await db.query(`
      SELECT 
        COUNT(*) as total_bookings,
        SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending_bookings,
        SUM(CASE WHEN status = 'confirmed' THEN 1 ELSE 0 END) as confirmed_bookings,
        SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed_bookings,
        SUM(CASE WHEN booking_date = $1 THEN 1 ELSE 0 END) as bookings_today
      FROM bookings
    `, [today]);

    // Get revenue stats
    const { rows: [revenueStats] } = await db.query(`
      SELECT 
        COALESCE(SUM(CASE WHEN payment_status = 'paid' THEN amount ELSE 0 END), 0) as total_revenue,
        COALESCE(SUM(CASE WHEN payment_status = 'paid' AND booking_date >= CURRENT_DATE - INTERVAL '30 days' THEN amount ELSE 0 END), 0) as revenue_30_days,
        COALESCE(SUM(CASE WHEN payment_status = 'paid' AND booking_date >= CURRENT_DATE - INTERVAL '7 days' THEN amount ELSE 0 END), 0) as revenue_7_days
      FROM bookings
    `);

    // Get staff count
    const { rows: [staffCount] } = await db.query('SELECT COUNT(*) as count FROM staff WHERE is_active = 1');

    // Get news count
    const { rows: [newsCount] } = await db.query('SELECT COUNT(*) as count FROM news');

    // Get services count
    const { rows: [servicesCount] } = await db.query('SELECT COUNT(*) as count FROM services WHERE is_active = 1');

    // Get procedures count
    const { rows: [proceduresCount] } = await db.query('SELECT COUNT(*) as count FROM procedures WHERE is_active = 1');

    // Get patients count
    const { rows: [patientsCount] } = await db.query('SELECT COUNT(*) as count FROM patients WHERE is_active = 1');

    // Get patient bookings stats
    const { rows: [patientBookingsStats] } = await db.query(`
      SELECT 
        COUNT(*) as total,
        SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending,
        SUM(CASE WHEN status = 'confirmed' THEN 1 ELSE 0 END) as confirmed
      FROM patient_bookings
    `);

    // Get recent bookings
    const { rows: recentBookings } = await db.query(`
      SELECT 
        b.id, b.booking_reference, b.customer_name, b.booking_date, b.booking_time, 
        b.status, b.amount, s.name as staff_name, sv.name as service_name
      FROM bookings b
      LEFT JOIN staff s ON b.staff_id = s.id
      LEFT JOIN services sv ON b.service_id = sv.id
      ORDER BY b.created_at DESC
      LIMIT 5
    `);

    // Get upcoming bookings for today
    const { rows: upcomingToday } = await db.query(`
      SELECT 
        b.id, b.booking_reference, b.customer_name, b.booking_time, 
        b.status, s.name as staff_name, sv.name as service_name
      FROM bookings b
      LEFT JOIN staff s ON b.staff_id = s.id
      LEFT JOIN services sv ON b.service_id = sv.id
      WHERE b.booking_date = $1 AND b.status IN ('pending', 'confirmed')
      ORDER BY b.booking_time ASC
    `, [today]);

    // Get bookings by category (last 30 days)
    const { rows: bookingsByCategory } = await db.query(`
      SELECT 
        COALESCE(sv.category, 'Inne') as category,
        COUNT(*) as count,
        SUM(b.amount) as revenue
      FROM bookings b
      LEFT JOIN services sv ON b.service_id = sv.id
      WHERE b.booking_date >= CURRENT_DATE - INTERVAL '30 days'
      GROUP BY sv.category
      ORDER BY count DESC
    `);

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
export const getRevenueReport = async (req, res) => {
  try {
    const { period = '30days' } = req.query;

    let dateFilter;
    switch (period) {
      case '7days':
        dateFilter = "CURRENT_DATE - INTERVAL '7 days'";
        break;
      case '90days':
        dateFilter = "CURRENT_DATE - INTERVAL '90 days'";
        break;
      case 'year':
        dateFilter = "CURRENT_DATE - INTERVAL '1 year'";
        break;
      default:
        dateFilter = "CURRENT_DATE - INTERVAL '30 days'";
    }

    const { rows: dailyRevenue } = await db.query(`
      SELECT 
        booking_date as date,
        COUNT(*) as bookings,
        SUM(CASE WHEN payment_status = 'paid' THEN amount ELSE 0 END) as revenue
      FROM bookings
      WHERE booking_date >= ${dateFilter}
      GROUP BY booking_date
      ORDER BY booking_date ASC
    `);

    const { rows: categoryRevenue } = await db.query(`
      SELECT 
        COALESCE(sv.category, 'Inne') as category,
        COUNT(*) as bookings,
        SUM(CASE WHEN b.payment_status = 'paid' THEN b.amount ELSE 0 END) as revenue
      FROM bookings b
      LEFT JOIN services sv ON b.service_id = sv.id
      WHERE b.booking_date >= ${dateFilter}
      GROUP BY sv.category
      ORDER BY revenue DESC
    `);

    const { rows: staffRevenue } = await db.query(`
      SELECT 
        COALESCE(s.name, 'Nieprzypisany') as staff_name,
        COUNT(*) as bookings,
        SUM(CASE WHEN b.payment_status = 'paid' THEN b.amount ELSE 0 END) as revenue
      FROM bookings b
      LEFT JOIN staff s ON b.staff_id = s.id
      WHERE b.booking_date >= ${dateFilter}
      GROUP BY b.staff_id, s.name
      ORDER BY revenue DESC
    `);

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
