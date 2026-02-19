const asyncHandler = require('express-async-handler');
const { pool } = require('../config/db');
const { sendNewBookingNotifications } = require('../utils/emailService');
const { 
    notifyAgentsAboutNewBooking, 
    notifyAdminsAboutNewBooking,
    notifyUserAboutBookingStatus 
} = require('./notificationController');

// Helper to format booking object
const formatBooking = (row) => {
    if (!row) return null;
    return {
        _id: row.id,
        status: row.status,
        date: row.date,
        time: row.time,
        address: row.address, // Correct: Booking address
        notes: row.notes,
        totalAmount: row.total_price,
        subtotal: row.subtotal,
        tax: row.tax,
        platformFee: row.platform_fee,
        created_at: row.created_at,
        service: {
            _id: row.service_id,
            name: row.service_name,
            description: row.service_desc,
            price: row.service_price || row.subtotal,
            image: row.service_image,
            duration: row.service_duration
        },
        user: {
            _id: row.user_id,
            name: row.user_name,
            email: row.user_email,
            phone: row.user_phone
            // address removed as it does not exist on users table
        },
        agent: row.agent_id ? {
            _id: row.agent_id,
            name: row.agent_name,
            email: row.agent_email,
            phone: row.agent_phone
        } : null
    };
};

// @desc    Create new booking
// @route   POST /api/bookings
const createBooking = asyncHandler(async (req, res) => {
    const { service_id, date, time, address, notes } = req.body;

    const [service] = await pool.query('SELECT * FROM services WHERE id = ?', [service_id]);
    if (!service.length) {
        res.status(404);
        throw new Error('Service not found');
    }
    const price = Number(service[0].price);
    const subtotal = price;
    const tax = subtotal * 0.18;
    const platform_fee = 49.00;
    const total_price = subtotal + tax + platform_fee;

    // SQLite auto-increments ID, so we use the result.insertId from the wrapper
    const [result] = await pool.query(
        'INSERT INTO bookings (user_id, service_id, date, time, address, notes, subtotal, tax, platform_fee, total_price, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, "pending")',
        [req.user.id, service_id, date, time, address, notes, subtotal, tax, platform_fee, total_price]
    );

    // Fetch complete details
    const query = `
        SELECT b.*, 
        s.name as service_name, s.description as service_desc, s.image as service_image, s.duration as service_duration, s.price as service_price,
        u.name as user_name, u.email as user_email, u.phone as user_phone
        FROM bookings b 
        JOIN services s ON b.service_id = s.id 
        JOIN users u ON b.user_id = u.id 
        WHERE b.id = ?
    `;
    const [booking] = await pool.query(query, [result.insertId]);
    
    // Send notifications to agents and admins
    const bookingData = booking[0];
    
    // Notify all agents about new booking
    await notifyAgentsAboutNewBooking(
        bookingData.id,
        bookingData.service_name,
        bookingData.user_name,
        bookingData.date,
        bookingData.time
    );
    
    // Notify all admins about new booking
    await notifyAdminsAboutNewBooking(
        bookingData.id,
        bookingData.service_name,
        bookingData.user_name,
        bookingData.date,
        bookingData.time,
        bookingData.total_price
    );
    
    // Send email notifications (async, don't wait)
    sendNewBookingNotifications(result.insertId, pool).catch(err => {
        console.error('Email notification error:', err);
    });
    
    res.status(201).json(formatBooking(booking[0]));
});

// @desc    Get my bookings (User or Agent)
// @route   GET /api/bookings/my
const getMyBookings = asyncHandler(async (req, res) => {
    let query = '';
    let params = [req.user.id];

    if (req.user.role === 'agent') {
        // Agent gets jobs assigned to them
        query = `
            SELECT b.*, 
            s.name as service_name, s.image as service_image, s.price as service_price,
            u.name as user_name, u.email as user_email, u.phone as user_phone
            FROM bookings b 
            JOIN services s ON b.service_id = s.id 
            JOIN users u ON b.user_id = u.id 
            LEFT JOIN users a ON b.agent_id = a.id
            WHERE b.agent_id = ? 
            ORDER BY b.date DESC, b.time ASC
        `;
    } else {
        // User gets their requested bookings
        query = `
            SELECT b.*, 
            s.name as service_name, s.image as service_image, s.price as service_price,
            a.name as agent_name, a.email as agent_email, a.phone as agent_phone,
            u.name as user_name, u.email as user_email
            FROM bookings b 
            JOIN services s ON b.service_id = s.id 
            JOIN users u ON b.user_id = u.id
            LEFT JOIN users a ON b.agent_id = a.id 
            WHERE b.user_id = ? 
            ORDER BY b.date DESC, b.time ASC
        `;
    }

    const [bookings] = await pool.query(query, params);
    res.json(bookings.map(formatBooking));
});

// @desc    Get available bookings (Agent)
// @route   GET /api/bookings/available
const getAvailableBookings = asyncHandler(async (req, res) => {
    const query = `
        SELECT b.*, 
        s.name as service_name, s.description as service_desc, s.image as service_image, s.price as service_price,
        u.name as user_name, u.phone as user_phone
        FROM bookings b 
        JOIN services s ON b.service_id = s.id 
        JOIN users u ON b.user_id = u.id 
        WHERE b.status = 'pending' AND b.agent_id IS NULL 
        ORDER BY b.date ASC
    `;
    const [bookings] = await pool.query(query);
    res.json(bookings.map(formatBooking));
});

// @desc    Accept booking (Agent)
// @route   PATCH /api/bookings/:id/accept
const acceptBooking = asyncHandler(async (req, res) => {
    const [booking] = await pool.query('SELECT * FROM bookings WHERE id = ?', [req.params.id]);
    if (!booking.length) {
        res.status(404);
        throw new Error('Booking not found');
    }
    if (booking[0].status !== 'pending') {
        res.status(400);
        throw new Error('Booking already processed');
    }
    await pool.query('UPDATE bookings SET status = "accepted", agent_id = ? WHERE id = ?', [req.user.id, req.params.id]);

    const query = `
        SELECT b.*, 
        s.name as service_name, s.image as service_image, s.price as service_price,
        u.name as user_name, u.email as user_email, u.phone as user_phone, u.id as user_id
        FROM bookings b 
        JOIN services s ON b.service_id = s.id 
        JOIN users u ON b.user_id = u.id 
        WHERE b.id = ?
    `;
    const [updated] = await pool.query(query, [req.params.id]);
    
    // Notify user that booking was accepted
    await notifyUserAboutBookingStatus(
        updated[0].user_id,
        req.params.id,
        'accepted',
        updated[0].service_name,
        req.user.name
    );
    
    res.json(formatBooking(updated[0]));
});

// @desc    Start booking (Agent)
// @route   PATCH /api/bookings/:id/start
const startBooking = asyncHandler(async (req, res) => {
    const [booking] = await pool.query('SELECT * FROM bookings WHERE id = ?', [req.params.id]);
    if (!booking.length) {
        res.status(404);
        throw new Error('Booking not found');
    }
    if (booking[0].agent_id !== req.user.id) {
        res.status(401);
        throw new Error('Not authorized');
    }
    if (booking[0].status !== 'accepted') {
        res.status(400);
        throw new Error('Booking must be accepted first');
    }
    await pool.query('UPDATE bookings SET status = "in_progress" WHERE id = ?', [req.params.id]);

    const [updated] = await pool.query('SELECT * FROM bookings WHERE id = ?', [req.params.id]);
    res.json({ ...updated[0], _id: updated[0].id });
});

// @desc    Complete booking (Agent)
// @route   PATCH /api/bookings/:id/complete
const completeBooking = asyncHandler(async (req, res) => {
    const [booking] = await pool.query('SELECT * FROM bookings WHERE id = ?', [req.params.id]);
    if (!booking.length) {
        res.status(404);
        throw new Error('Booking not found');
    }
    if (booking[0].agent_id !== req.user.id) {
        res.status(401);
        throw new Error('Not authorized');
    }
    if (booking[0].status !== 'in_progress') {
        res.status(400);
        throw new Error('Booking must be in progress');
    }
    await pool.query('UPDATE bookings SET status = "completed" WHERE id = ?', [req.params.id]);

    const [updated] = await pool.query('SELECT * FROM bookings WHERE id = ?', [req.params.id]);
    res.json({ ...updated[0], _id: updated[0].id });
});

// @desc    Cancel booking (User)
// @route   PATCH /api/bookings/:id/cancel
const cancelBooking = asyncHandler(async (req, res) => {
    const [booking] = await pool.query('SELECT * FROM bookings WHERE id = ?', [req.params.id]);
    if (!booking.length) {
        res.status(404);
        throw new Error('Booking not found');
    }
    if (booking[0].user_id !== req.user.id && req.user.role !== 'admin') {
        res.status(401);
        throw new Error('Not authorized');
    }
    if (['completed', 'cancelled', 'in_progress'].includes(booking[0].status)) {
        res.status(400);
        throw new Error('Cannot cancel this booking');
    }
    await pool.query('UPDATE bookings SET status = "cancelled" WHERE id = ?', [req.params.id]);
    res.json({ message: 'Booking cancelled' });
});

// @desc    Get all bookings (Admin)
// @route   GET /api/bookings/all
const getAllBookings = asyncHandler(async (req, res) => {
    const query = `
        SELECT b.*, 
        s.name as service_name, s.price as service_price,
        u.name as user_name, u.email as user_email,
        a.name as agent_name, a.email as agent_email
        FROM bookings b 
        JOIN services s ON b.service_id = s.id 
        JOIN users u ON b.user_id = u.id 
        LEFT JOIN users a ON b.agent_id = a.id 
        ORDER BY b.date DESC
    `;
    const [bookings] = await pool.query(query);
    res.json(bookings.map(formatBooking));
});

// @desc    Get booking by ID
// @route   GET /api/bookings/:id
const getBookingById = asyncHandler(async (req, res) => {
    const query = `
        SELECT b.*, 
        s.name as service_name, s.description as service_desc, s.image as service_image, s.duration as service_duration, s.price as service_price,
        u.name as user_name, u.email as user_email, u.phone as user_phone,
        a.name as agent_name, a.email as agent_email, a.phone as agent_phone 
        FROM bookings b 
        JOIN services s ON b.service_id = s.id 
        JOIN users u ON b.user_id = u.id 
        LEFT JOIN users a ON b.agent_id = a.id 
        WHERE b.id = ?
    `;
    // Note: removed u.address
    const [booking] = await pool.query(query, [req.params.id]);

    if (booking[0]) {
        res.json(formatBooking(booking[0]));
    } else {
        res.status(404);
        throw new Error('Booking not found');
    }
});

module.exports = {
    createBooking,
    getMyBookings,
    getAvailableBookings,
    acceptBooking,
    startBooking,
    completeBooking,
    cancelBooking,
    getAllBookings,
    getBookingById
};
