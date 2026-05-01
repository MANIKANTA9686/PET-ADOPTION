const express = require('express');
const router = express.Router();
const db = require('../database');
const crypto = require('crypto');

// Middleware to simulate simple authentication (in a real app, use JWT)
const checkAuth = (req, res, next) => {
    // For simplicity, we just pass through. In production, check Authorization header.
    next();
};

// GET all categories
router.get('/categories', (req, res) => {
    db.all("SELECT * FROM categories", (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ data: rows });
    });
});

// GET breeds (optionally filtered by category_id)
router.get('/breeds', (req, res) => {
    const category_id = req.query.category_id;
    let sql = `
        SELECT b.*, c.name as category_name 
        FROM breeds b 
        JOIN categories c ON b.category_id = c.id
    `;
    const params = [];
    
    if (category_id) {
        sql += " WHERE b.category_id = ?";
        params.push(category_id);
    }
    
    db.all(sql, params, (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ data: rows });
    });
});

// GET single breed
router.get('/breeds/:id', (req, res) => {
    const breed_id = req.params.id;
    const sql = `
        SELECT b.*, c.name as category_name 
        FROM breeds b 
        JOIN categories c ON b.category_id = c.id
        WHERE b.id = ?
    `;
    
    db.get(sql, [breed_id], (err, row) => {
        if (err) return res.status(500).json({ error: err.message });
        if (!row) return res.status(404).json({ error: "Breed not found" });
        res.json({ data: row });
    });
});

// POST adopt
router.post('/adopt', (req, res) => {
    const { breed_id, adopter_name, email, phone, address } = req.body;
    
    if (!breed_id || !adopter_name || !email || !phone || !address) {
        return res.status(400).json({ error: "All fields are required" });
    }
    
    const sql = `INSERT INTO adoptions (breed_id, adopter_name, email, phone, address) VALUES (?, ?, ?, ?, ?)`;
    db.run(sql, [breed_id, adopter_name, email, phone, address], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ 
            message: "Adoption request submitted successfully", 
            adoption_id: this.lastID 
        });
    });
});

// POST admin login
router.post('/admin/login', (req, res) => {
    const { username, password } = req.body;
    
    if (!username || !password) {
        return res.status(400).json({ error: "Username and password required" });
    }
    
    const md5Password = crypto.createHash('md5').update(password).digest('hex');
    
    db.get("SELECT * FROM admin_users WHERE username = ? AND password = ?", [username, md5Password], (err, row) => {
        if (err) return res.status(500).json({ error: err.message });
        
        if (row) {
            // Success
            res.json({ message: "Login successful", token: "mock_token_" + row.id });
        } else {
            res.status(401).json({ error: "Invalid credentials" });
        }
    });
});

// GET admin stats
router.get('/admin/stats', checkAuth, (req, res) => {
    const stats = { adoptions: 0, breeds: 0, categories: 0 };
    
    db.get("SELECT COUNT(*) as count FROM adoptions", (err, row) => {
        if (row) stats.adoptions = row.count;
        
        db.get("SELECT COUNT(*) as count FROM breeds", (err, row) => {
            if (row) stats.breeds = row.count;
            
            db.get("SELECT COUNT(*) as count FROM categories", (err, row) => {
                if (row) stats.categories = row.count;
                res.json({ data: stats });
            });
        });
    });
});

// GET admin adoptions list
router.get('/admin/adoptions', checkAuth, (req, res) => {
    const sql = `
        SELECT a.*, b.name as breed_name, c.name as category_name 
        FROM adoptions a
        JOIN breeds b ON a.breed_id = b.id
        JOIN categories c ON b.category_id = c.id
        ORDER BY a.adoption_date DESC
    `;
    
    db.all(sql, [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ data: rows });
    });
});

module.exports = router;
