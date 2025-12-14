require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('./database');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Middleware to verify JWT token
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access denied. No token provided.' });
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid token.' });
    }
    req.user = user;
    next();
  });
};

// Middleware to check if user is admin
const isAdmin = (req, res, next) => {
  if (!req.user.isAdmin) {
    return res.status(403).json({ error: 'Access denied. Admin only.' });
  }
  next();
};

// ===== AUTH ROUTES =====

// Register
app.post('/api/auth/register', (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required.' });
  }

  if (password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters.' });
  }

  const hashedPassword = bcrypt.hashSync(password, 10);

  db.run(
    'INSERT INTO users (username, password) VALUES (?, ?)',
    [username, hashedPassword],
    function(err) {
      if (err) {
        if (err.message.includes('UNIQUE')) {
          return res.status(400).json({ error: 'Username already exists.' });
        }
        return res.status(500).json({ error: 'Error creating user.' });
      }
      
      res.status(201).json({ 
        message: 'User registered successfully!',
        userId: this.lastID 
      });
    }
  );
});

// Login
app.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required.' });
  }

  db.get(
    'SELECT * FROM users WHERE username = ?',
    [username],
    (err, user) => {
      if (err) {
        return res.status(500).json({ error: 'Database error.' });
      }

      if (!user) {
        return res.status(401).json({ error: 'Invalid username or password.' });
      }

      const validPassword = bcrypt.compareSync(password, user.password);
      if (!validPassword) {
        return res.status(401).json({ error: 'Invalid username or password.' });
      }

      const token = jwt.sign(
        { id: user.id, username: user.username, isAdmin: user.isAdmin },
        process.env.JWT_SECRET,
        { expiresIn: '24h' }
      );

      res.json({
        message: 'Login successful!',
        token,
        user: {
          id: user.id,
          username: user.username,
          isAdmin: user.isAdmin
        }
      });
    }
  );
});

// ===== SWEETS ROUTES =====

// Get all sweets
app.get('/api/sweets', authenticateToken, (req, res) => {
  db.all('SELECT * FROM sweets ORDER BY name', [], (err, sweets) => {
    if (err) {
      return res.status(500).json({ error: 'Error fetching sweets.' });
    }
    res.json(sweets);
  });
});

// Search sweets
app.get('/api/sweets/search', authenticateToken, (req, res) => {
  const { name, category, minPrice, maxPrice } = req.query;
  
  let query = 'SELECT * FROM sweets WHERE 1=1';
  const params = [];

  if (name) {
    query += ' AND name LIKE ?';
    params.push(`%${name}%`);
  }

  if (category) {
    query += ' AND category LIKE ?';
    params.push(`%${category}%`);
  }

  if (minPrice) {
    query += ' AND price >= ?';
    params.push(parseFloat(minPrice));
  }

  if (maxPrice) {
    query += ' AND price <= ?';
    params.push(parseFloat(maxPrice));
  }

  query += ' ORDER BY name';

  db.all(query, params, (err, sweets) => {
    if (err) {
      return res.status(500).json({ error: 'Error searching sweets.' });
    }
    res.json(sweets);
  });
});

// Add new sweet (Admin only)
app.post('/api/sweets', authenticateToken, isAdmin, (req, res) => {
  const { name, category, price, quantity, description } = req.body;

  if (!name || !category || price === undefined || quantity === undefined) {
    return res.status(400).json({ error: 'Name, category, price, and quantity are required.' });
  }

  db.run(
    'INSERT INTO sweets (name, category, price, quantity, description) VALUES (?, ?, ?, ?, ?)',
    [name, category, price, quantity, description || ''],
    function(err) {
      if (err) {
        return res.status(500).json({ error: 'Error adding sweet.' });
      }
      res.status(201).json({
        message: 'Sweet added successfully!',
        id: this.lastID
      });
    }
  );
});

// Update sweet (Admin only)
app.put('/api/sweets/:id', authenticateToken, isAdmin, (req, res) => {
  const { id } = req.params;
  const { name, category, price, quantity, description } = req.body;

  db.run(
    'UPDATE sweets SET name = ?, category = ?, price = ?, quantity = ?, description = ? WHERE id = ?',
    [name, category, price, quantity, description, id],
    function(err) {
      if (err) {
        return res.status(500).json({ error: 'Error updating sweet.' });
      }
      if (this.changes === 0) {
        return res.status(404).json({ error: 'Sweet not found.' });
      }
      res.json({ message: 'Sweet updated successfully!' });
    }
  );
});

// Delete sweet (Admin only)
app.delete('/api/sweets/:id', authenticateToken, isAdmin, (req, res) => {
  const { id } = req.params;

  db.run('DELETE FROM sweets WHERE id = ?', [id], function(err) {
    if (err) {
      return res.status(500).json({ error: 'Error deleting sweet.' });
    }
    if (this.changes === 0) {
      return res.status(404).json({ error: 'Sweet not found.' });
    }
    res.json({ message: 'Sweet deleted successfully!' });
  });
});

// Purchase sweet
app.post('/api/sweets/:id/purchase', authenticateToken, (req, res) => {
  const { id } = req.params;
  const { quantity } = req.body;

  if (!quantity || quantity < 1) {
    return res.status(400).json({ error: 'Valid quantity is required.' });
  }

  db.get('SELECT * FROM sweets WHERE id = ?', [id], (err, sweet) => {
    if (err) {
      return res.status(500).json({ error: 'Database error.' });
    }
    if (!sweet) {
      return res.status(404).json({ error: 'Sweet not found.' });
    }
    if (sweet.quantity < quantity) {
      return res.status(400).json({ error: 'Insufficient quantity in stock.' });
    }

    db.run(
      'UPDATE sweets SET quantity = quantity - ? WHERE id = ?',
      [quantity, id],
      function(err) {
        if (err) {
          return res.status(500).json({ error: 'Error processing purchase.' });
        }
        res.json({ 
          message: 'Purchase successful!',
          remainingQuantity: sweet.quantity - quantity
        });
      }
    );
  });
});

// Restock sweet (Admin only)
app.post('/api/sweets/:id/restock', authenticateToken, isAdmin, (req, res) => {
  const { id } = req.params;
  const { quantity } = req.body;

  if (!quantity || quantity < 1) {
    return res.status(400).json({ error: 'Valid quantity is required.' });
  }

  db.run(
    'UPDATE sweets SET quantity = quantity + ? WHERE id = ?',
    [quantity, id],
    function(err) {
      if (err) {
        return res.status(500).json({ error: 'Error restocking sweet.' });
      }
      if (this.changes === 0) {
        return res.status(404).json({ error: 'Sweet not found.' });
      }
      res.json({ message: 'Sweet restocked successfully!' });
    }
  );
});

// Start server
app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});