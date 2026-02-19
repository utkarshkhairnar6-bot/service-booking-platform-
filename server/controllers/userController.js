const asyncHandler = require('express-async-handler');
const { pool } = require('../config/db');

// @desc    Get all users (Admin)
// @route   GET /api/users
// @access  Private/Admin
const getAllUsers = asyncHandler(async (req, res) => {
    const [users] = await pool.query('SELECT id as _id, name, email, role, phone, created_at FROM users');
    res.json({ users });
});

module.exports = { getAllUsers };
