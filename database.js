const sqlite3 = require('sqlite3').verbose();
const path = require('path');

// Create or open the SQLite database file
const dbPath = path.resolve(__dirname, 'database.sqlite');
const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('Error opening database', err.message);
    } else {
        console.log('Connected to the SQLite database.');
        initializeDatabase();
    }
});

function initializeDatabase() {
    db.serialize(() => {
        // Admin Users Table
        db.run(`CREATE TABLE IF NOT EXISTS admin_users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT NOT NULL UNIQUE,
            password TEXT NOT NULL
        )`);

        // Categories Table
        db.run(`CREATE TABLE IF NOT EXISTS categories (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL UNIQUE,
            image TEXT
        )`);

        // Breeds Table
        db.run(`CREATE TABLE IF NOT EXISTS breeds (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            category_id INTEGER,
            name TEXT NOT NULL,
            image TEXT,
            FOREIGN KEY(category_id) REFERENCES categories(id)
        )`);

        // Adoptions Table
        db.run(`CREATE TABLE IF NOT EXISTS adoptions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            breed_id INTEGER,
            adopter_name TEXT NOT NULL,
            email TEXT NOT NULL,
            phone TEXT NOT NULL,
            address TEXT NOT NULL,
            adoption_date DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY(breed_id) REFERENCES breeds(id)
        )`);

        // Seed Admin User (admin / admin123)
        const md5Password = require('crypto').createHash('md5').update('admin123').digest('hex');
        db.run(`INSERT OR IGNORE INTO admin_users (username, password) VALUES (?, ?)`, ['admin', md5Password]);

        // Seed Categories
        const categories = [
            { name: 'Dog', image: 'dog.jpg' },
            { name: 'Cat', image: 'cat.jpg' },
            { name: 'Rabbit', image: 'rabbit.jpg' },
            { name: 'Pigeon', image: 'pigeon.jpg' }
        ];

        const stmt = db.prepare(`INSERT OR IGNORE INTO categories (name, image) VALUES (?, ?)`);
        categories.forEach(cat => {
            stmt.run([cat.name, cat.image]);
        });
        stmt.finalize();

        // Check if breeds are empty, then seed
        db.get("SELECT COUNT(*) AS count FROM breeds", (err, row) => {
            if (row && row.count === 0) {
                console.log("Seeding breeds...");
                
                // Get category IDs
                db.all("SELECT id, name FROM categories", (err, rows) => {
                    if (rows) {
                        const catMap = {};
                        rows.forEach(r => catMap[r.name] = r.id);
                        
                        const breedsToInsert = [
                            { category: 'Dog', name: 'Golden Retriever', image: 'GR.jpg' },
                            { category: 'Dog', name: 'German Shepherd', image: 'GS.jpg' },
                            { category: 'Cat', name: 'Persian', image: 'persian.jpg' },
                            { category: 'Cat', name: 'Siamese', image: 'siamese.jpg' },
                            { category: 'Rabbit', name: 'Holland Lop', image: 'lop.jpg' },
                            { category: 'Pigeon', name: 'Fantail', image: 'fantail.jpg' }
                        ];

                        const breedStmt = db.prepare(`INSERT INTO breeds (category_id, name, image) VALUES (?, ?, ?)`);
                        breedsToInsert.forEach(b => {
                            if (catMap[b.category]) {
                                breedStmt.run([catMap[b.category], b.name, b.image]);
                            }
                        });
                        breedStmt.finalize();
                    }
                });
            }
        });

    });
}

module.exports = db;
