const express = require("express");
const cors = require("cors");
const mysql = require("mysql2");
const bcrypt = require("bcryptjs");

require('dotenv').config(); // ADD THIS LINE

const app = express();
app.use(cors());
app.use(express.json());

// Database connection using environment variables
const db = mysql.createConnection({
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "", // Changed from DB_PASS to DB_PASSWORD
  database: process.env.DB_NAME || "railway",
  port: process.env.DB_PORT || 3306
});
// ----------------------



// Create tables if they don't exist
db.query(`
  CREATE TABLE IF NOT EXISTS staff (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(255) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )
`);

db.query(`
  CREATE TABLE IF NOT EXISTS orders (
    id INT AUTO_INCREMENT PRIMARY KEY,
    orderNumber VARCHAR(255) UNIQUE NOT NULL,
    customerName VARCHAR(255) NOT NULL,
    product VARCHAR(255) NOT NULL,
    quantity INT NOT NULL,
    orderDate DATE NOT NULL,
    status VARCHAR(50) DEFAULT 'Pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )
`, (err) => {
  if (err) {
    console.error("Table creation error:", err);
  } else {
    console.log("✅ Orders table ready");
  }
});






// AUTH ROUTES
// ----------------------
app.post("/api/register", async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password)
    return res.status(400).json({ message: "All fields required" });

  const hashedPassword = await bcrypt.hash(password, 10);
  db.query(
    "INSERT INTO staff (username, password) VALUES (?, ?)",
    [username, hashedPassword],
    (err) => {
      if (err) return res.status(500).json({ message: "Registration failed" });
      res.json({ message: "Registration successful" });
    }
  );
});

app.post("/api/login", (req, res) => {
  const { username, password } = req.body;
  db.query("SELECT * FROM staff WHERE username = ?", [username], async (err, results) => {
    if (err) return res.status(500).json({ message: "Database error" });
    if (results.length === 0) return res.status(400).json({ message: "User not found" });

    const user = results[0];
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(401).json({ message: "Invalid credentials" });

    res.json({ message: "Login successful", userId: user.id });
  });
});

// ----------------------
// ORDER ROUTES
// ----------------------
app.get("/api/orders", (req, res) => {
  db.query("SELECT * FROM orders ORDER BY id DESC", (err, results) => {
    if (err) return res.status(500).json({ error: "Database error" });
    res.json(results);
  });
});

app.post("/api/orders", (req, res) => {
  const { customerName, product, quantity, orderDate, status } = req.body;
  if (!customerName || !product || !quantity || !orderDate || !status)
    return res.status(400).json({ error: "All fields are required" });

  db.query("SELECT COUNT(*) AS count FROM orders", (err, result) => {
    if (err) return res.status(500).json({ error: "Database error" });
    const count = result[0].count + 1;
    const orderNumber = `ORD-${count.toString().padStart(4, "0")}`;

    db.query(
      "INSERT INTO orders (orderNumber, customerName, product, quantity, orderDate, status) VALUES (?, ?, ?, ?, ?, ?)",
      [orderNumber, customerName, product, quantity, orderDate, status],
      (err) => {
        if (err) return res.status(500).json({ error: "Insert failed" });
        res.json({ message: "Order added successfully", orderNumber });
      }
    );
  });
});

app.put("/api/orders/:id", (req, res) => {
  const { id } = req.params;
  const { customerName, product, quantity, orderDate, status } = req.body;
  db.query(
    "UPDATE orders SET customerName=?, product=?, quantity=?, orderDate=?, status=? WHERE id=?",
    [customerName, product, quantity, orderDate, status, id],
    (err) => {
      if (err) return res.status(500).json({ error: "Update failed" });
      res.json({ message: "Order updated successfully" });
    }
  );
});

app.patch("/api/orders/:id/status", (req, res) => {
  const { id } = req.params;
  const { status } = req.body;
  db.query("UPDATE orders SET status=? WHERE id=?", [status, id], (err) => {
    if (err) return res.status(500).json({ error: "Status update failed" });
    res.json({ message: "Order status updated" });
  });
});

app.delete("/api/orders/:id", (req, res) => {
  const { id } = req.params;
  db.query("DELETE FROM orders WHERE id=?", [id], (err) => {
    if (err) return res.status(500).json({ error: "Delete failed" });
    res.json({ message: "Order deleted successfully" });
  });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
