const asyncHandler = require('express-async-handler');
const { pool } = require('../config/db');

// @desc    Fetch all services
// @route   GET /api/services
// @access  Public
const getServices = asyncHandler(async (req, res) => {
    const { category, search } = req.query;
    let query = 'SELECT id as _id, name, description, price, category, duration, image, created_at FROM services';
    let params = [];

    if (category) {
        query += ' WHERE category = ?';
        params.push(category);
    }

    if (search) {
        query += params.length ? ' AND ' : ' WHERE ';
        query += 'name LIKE ?';
        params.push(`%${search}%`);
    }

    const [services] = await pool.query(query, params);
    res.json({ services });
});

// @desc    Fetch single service
// @route   GET /api/services/:id
// @access  Public
const getServiceById = asyncHandler(async (req, res) => {
    const [services] = await pool.query('SELECT id as _id, name, description, price, category, duration, image, created_at FROM services WHERE id = ?', [req.params.id]);
    const service = services[0];

    if (service) {
        res.json(service);
    } else {
        res.status(404);
        throw new Error('Service not found');
    }
});

// @desc    Create a service
// @route   POST /api/services
// @access  Private/Admin
const createService = asyncHandler(async (req, res) => {
    const { name, description, price, category, duration, image } = req.body;

    const [result] = await pool.query(
        'INSERT INTO services (name, description, price, category, duration, image) VALUES (?, ?, ?, ?, ?, ?)',
        [name, description, price, category, duration, image]
    );

    const [newService] = await pool.query('SELECT id as _id, name, description, price, category, duration, image, created_at FROM services WHERE id = ?', [result.insertId]);
    res.status(201).json(newService[0]);
});

// @desc    Update a service
// @route   PUT /api/services/:id
// @access  Private/Admin
const updateService = asyncHandler(async (req, res) => {
    const { name, description, price, category, duration, image } = req.body;

    const [service] = await pool.query('SELECT * FROM services WHERE id = ?', [req.params.id]);

    if (service.length === 0) {
        res.status(404);
        throw new Error('Service not found');
    }

    await pool.query(
        'UPDATE services SET name = ?, description = ?, price = ?, category = ?, duration = ?, image = ? WHERE id = ?',
        [name, description, price, category, duration, image, req.params.id]
    );

    const [updatedService] = await pool.query('SELECT id as _id, name, description, price, category, duration, image, created_at FROM services WHERE id = ?', [req.params.id]);
    res.json(updatedService[0]);
});

// @desc    Delete a service
// @route   DELETE /api/services/:id
// @access  Private/Admin
const deleteService = asyncHandler(async (req, res) => {
    const [service] = await pool.query('SELECT * FROM services WHERE id = ?', [req.params.id]);

    if (service.length === 0) {
        res.status(404);
        throw new Error('Service not found');
    }

    await pool.query('DELETE FROM services WHERE id = ?', [req.params.id]);
    res.json({ message: 'Service removed' });
});

module.exports = {
    getServices,
    getServiceById,
    createService,
    updateService,
    deleteService,
};
