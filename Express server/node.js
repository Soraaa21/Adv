const express = require('express');
const mysql = require('mysql2/promise'); // Using promise-based client
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const cors = require('cors');

const app = express();
const PORT = 4000;
const JWT_SECRET = 'your_super_secret_jwt_key_please_change'; // ! IMPORTANT: Use a complex secret key

app.use(express.json());

// Configure CORS for Next.js frontend (adjust origin in production)
app.use(cors({
    origin: 'http://localhost:3000', // Assuming your Next.js runs on port 3000
    credentials: true,
}));

// --- MySQL Database Configuration ---
const dbConfig = {
    host: 'localhost',
    user: 'root',
    password: 'your_mysql_password', // ! IMPORTANT: Update this
    database: 'shoeverse_db'
};

let pool;
async function connectToDb() {
    try {
        pool = mysql.createPool(dbConfig);
        console.log('✅ Connected to MySQL Database.');
    } catch (error) {
        console.error('❌ Failed to connect to MySQL:', error);
        process.exit(1);
    }
}
connectToDb();

// --- 1. JWT Middleware for Authentication ---
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // Expects: Bearer TOKEN

    if (token == null) return res.sendStatus(401).json({ message: 'Authentication required.' });

    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) return res.sendStatus(403).json({ message: 'Invalid or expired token.' });
        req.user = user; // user object now contains { id: <user_id> }
        next();
    });
};

// --- 2. AUTHENTICATION ROUTES ---

// POST /api/register
app.post('/api/register', async (req, res) => {
    const { username, email, password } = req.body;
    if (!username || !email || !password) {
        return res.status(400).json({ message: 'Missing required fields.' });
    }

    try {
        const passwordHash = await bcrypt.hash(password, 10);
        const [result] = await pool.execute(
            'INSERT INTO users (username, email, password_hash) VALUES (?, ?, ?)',
            [username, email, passwordHash]
        );
        res.status(201).json({ message: 'User registered successfully!', userId: result.insertId });
    } catch (error) {
        console.error('Registration error:', error);
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({ message: 'Email or username already exists.' });
        }
        res.status(500).json({ message: 'Server error during registration.' });
    }
});

// POST /api/login
app.post('/api/login', async (req, res) => {
    const { email, password } = req.body;

    try {
        const [rows] = await pool.execute('SELECT id, password_hash FROM users WHERE email = ?', [email]);
        const user = rows[0];

        if (!user || !(await bcrypt.compare(password, user.password_hash))) {
            return res.status(401).json({ message: 'Invalid credentials.' });
        }

        // Generate and send JWT
        const token = jwt.sign({ id: user.id }, JWT_SECRET, { expiresIn: '1h' });
        res.json({ token, userId: user.id, message: 'Login successful' });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ message: 'Server error during login.' });
    }
});

// --- 3. CRUD ROUTES (User-Scoped) ---

// All CRUD routes use the authenticateToken middleware

// CREATE: POST /api/items (Add a new item)
app.post('/api/items', authenticateToken, async (req, res) => {
    const { name, description } = req.body;
    const user_id = req.user.id; // User ID is extracted from the JWT

    try {
        const [result] = await pool.execute(
            'INSERT INTO items (user_id, name, description) VALUES (?, ?, ?)',
            [user_id, name, description]
        );
        res.status(201).json({ id: result.insertId, name, description, user_id, message: 'Item created.' });
    } catch (error) {
        console.error('Create item error:', error);
        res.status(500).json({ message: 'Error creating item.' });
    }
});

// READ: GET /api/items (Get all items for the logged-in user)
app.get('/api/items', authenticateToken, async (req, res) => {
    const user_id = req.user.id;

    try {
        // Crucial: Only select items where user_id matches the authenticated user's ID
        const [items] = await pool.execute('SELECT id, name, description, is_completed, created_at FROM items WHERE user_id = ?', [user_id]);
        res.json(items);
    } catch (error) {
        console.error('Read items error:', error);
        res.status(500).json({ message: 'Error fetching items.' });
    }
});

// UPDATE: PUT /api/items/:id (Update a specific item)
app.put('/api/items/:id', authenticateToken, async (req, res) => {
    const itemId = req.params.id;
    const { name, description, is_completed } = req.body;
    const user_id = req.user.id;

    try {
        // Crucial: Update only if the item ID AND the user_id match
        const [result] = await pool.execute(
            'UPDATE items SET name = ?, description = ?, is_completed = ? WHERE id = ? AND user_id = ?',
            [name, description, is_completed, itemId, user_id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Item not found or unauthorized.' });
        }
        res.json({ message: 'Item updated successfully.' });
    } catch (error) {
        console.error('Update item error:', error);
        res.status(500).json({ message: 'Error updating item.' });
    }
});

// DELETE: DELETE /api/items/:id (Delete a specific item)
app.delete('/api/items/:id', authenticateToken, async (req, res) => {
    const itemId = req.params.id;
    const user_id = req.user.id;

    try {
        // Crucial: Delete only if the item ID AND the user_id match
        const [result] = await pool.execute(
            'DELETE FROM items WHERE id = ? AND user_id = ?',
            [itemId, user_id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Item not found or unauthorized.' });
        }
        res.json({ message: 'Item deleted successfully.' });
    } catch (error) {
        console.error('Delete item error:', error);
        res.status(500).json({ message: 'Error deleting item.' });
    }
});

// Start the server
app.listen(PORT, () => {
    console.log(`🚀 Node.js API running on http://localhost:${PORT}`);
});