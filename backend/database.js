const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcryptjs');

// Create database connection
const db = new sqlite3.Database('./sweetshop.db', (err) => {
  if (err) {
    console.error('Error opening database:', err);
  } else {
    console.log('Connected to SQLite database');
    initializeDatabase();
  }
});

// Initialize database tables
function initializeDatabase() {
  // Create users table
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      isAdmin INTEGER DEFAULT 0,
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Create sweets table
  db.run(`
    CREATE TABLE IF NOT EXISTS sweets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      price REAL NOT NULL,
      quantity INTEGER NOT NULL,
      description TEXT,
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `, (err) => {
    if (err) {
      console.error('Error creating sweets table:', err);
    } else {
      // Add sample data
      addSampleData();
    }
  });
}

// Add sample data
// Add sample data
function addSampleData() {
  // Check if admin user exists
  db.get('SELECT id FROM users WHERE username = ?', ['admin'], (err, row) => {
    if (!row) {
      const hashedPassword = bcrypt.hashSync('admin123', 10);
      db.run(
        'INSERT INTO users (username, password, isAdmin) VALUES (?, ?, ?)',
        ['admin', hashedPassword, 1],
        (err) => {
          if (err) console.error('Error creating admin user:', err);
          else console.log('Admin user created (username: admin, password: admin123)');
        }
      );
    }
  });

  // Check if sweets exist
  db.get('SELECT id FROM sweets', (err, row) => {
    if (!row) {
      const indianSweets = [
        // Milk-based Sweets
        ['Gulab Jamun', 'Milk-based', 320, 50, 'Soft, spongy balls soaked in sweet syrup - 500g'],
        ['Rasgulla', 'Milk-based', 280, 45, 'Soft cottage cheese balls in sugar syrup - 500g'],
        ['Kaju Katli', 'Dry Fruits', 650, 30, 'Diamond-shaped cashew fudge with silver leaf - 500g'],
        ['Soan Papdi', 'Milk-based', 250, 60, 'Flaky, crispy sweet with ghee flavor - 500g'],
        ['Mysore Pak', 'Milk-based', 380, 40, 'Rich ghee-based sweet from Karnataka - 500g'],
        
        // Fried Sweets
        ['Jalebi', 'Fried', 220, 70, 'Crispy orange coils soaked in sugar syrup - 500g'],
        ['Imarti', 'Fried', 260, 55, 'Flower-shaped sweet made from urad dal - 500g'],
        ['Balushahi', 'Fried', 300, 45, 'Flaky, layered sweet similar to doughnut - 500g'],
        
        // Barfi Varieties
        ['Chocolate Barfi', 'Chocolate', 420, 35, 'Fusion chocolate-flavored milk fudge - 500g'],
        ['Pista Barfi', 'Dry Fruits', 580, 25, 'Pistachio flavored creamy fudge - 500g'],
        ['Coconut Barfi', 'Milk-based', 310, 50, 'Fresh coconut and milk sweet - 500g'],
        ['Kesar Peda', 'Milk-based', 450, 40, 'Saffron-flavored milk sweets - 500g'],
        
        // Ladoo Varieties
        ['Besan Ladoo', 'Ladoo', 290, 60, 'Gram flour balls with ghee and nuts - 500g'],
        ['Rava Ladoo', 'Ladoo', 270, 55, 'Semolina balls with cardamom flavor - 500g'],
        ['Boondi Ladoo', 'Ladoo', 310, 50, 'Tiny fried gram flour balls - 500g'],
        ['Motichoor Ladoo', 'Ladoo', 330, 45, 'Fine boondi with saffron color - 500g'],
        
        // Festival Specials
        ['Modak', 'Festival Special', 280, 30, 'Ganesh Chaturthi special coconut sweet - 250g'],
        ['Gujiya', 'Festival Special', 320, 35, 'Holi special stuffed pastry - 250g'],
        ['Sandesh', 'Festival Special', 350, 40, 'Bengali cottage cheese sweet - 500g'],
        ['Kalakand', 'Milk-based', 380, 35, 'Milk cake with granular texture - 500g']
      ];

      const stmt = db.prepare('INSERT INTO sweets (name, category, price, quantity, description) VALUES (?, ?, ?, ?, ?)');
      
      indianSweets.forEach(sweet => {
        stmt.run(sweet);
      });
      
      stmt.finalize(() => {
        console.log('Indian sweets added to database');
      });
    }
  });


  // Check if sweets exist
  db.get('SELECT id FROM sweets', (err, row) => {
    if (!row) {
      const sampleSweets = [
        ['Chocolate Bar', 'Chocolate', 2.50, 100, 'Delicious milk chocolate'],
        ['Gummy Bears', 'Gummies', 1.99, 150, 'Fruity gummy bears'],
        ['Lollipop', 'Hard Candy', 0.99, 200, 'Colorful swirl lollipop'],
        ['Caramel Toffee', 'Toffee', 3.50, 80, 'Soft chewy caramel'],
        ['Mint Candy', 'Hard Candy', 1.50, 120, 'Refreshing mint candy']
      ];

      const stmt = db.prepare('INSERT INTO sweets (name, category, price, quantity, description) VALUES (?, ?, ?, ?, ?)');
      
      sampleSweets.forEach(sweet => {
        stmt.run(sweet);
      });
      
      stmt.finalize(() => {
        console.log('Sample sweets added to database');
      });
    }
  });
}

module.exports = db;