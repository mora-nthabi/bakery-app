const express = require("express");
const cors = require("cors");
const mysql = require("mysql2");
const bcrypt = require("bcryptjs");

const app = express();
app.use(cors());
app.use(express.json());

// Database connection
const db = mysql.createConnection({
  host: "localhost",
  user: "root",
  password: "",
  database: "bakerydb",
});

db.connect((err) => {
  if (err) console.error("❌ Database connection failed:", err);
  else console.log("✅ Connected to MySQL database");
});

// ----------------------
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

// Get all orders
app.get("/api/orders", (req, res) => {
  db.query("SELECT * FROM orders ORDER BY id DESC", (err, results) => {
    if (err) return res.status(500).json({ error: "Database error" });
    res.json(results);
  });
});

// Add new order
app.post("/api/orders", (req, res) => {
  const { customerName, product, quantity, orderDate, status } = req.body;
  if (!customerName || !product || !quantity || !orderDate || !status)
    return res.status(400).json({ error: "All fields are required" });

  // Generate order number
  db.query("SELECT COUNT(*) AS count FROM orders", (err, result) => {
    if (err) return res.status(500).json({ error: "Database error" });
    const count = result[0].count + 1;
    const orderNumber = `ORD-${count.toString().padStart(4, "0")}`;

    db.query(
      "INSERT INTO orders (orderNumber, customerName, product, quantity, orderDate, status) VALUES (?, ?, ?, ?, ?, ?)",
      [orderNumber, customerName, product, quantity, orderDate, status],
      (err, result) => {
        if (err) return res.status(500).json({ error: "Insert failed" });
        res.json({ message: "Order added successfully", orderNumber });
      }
    );
  });
});

// Update order (full edit)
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

// Toggle status only
app.patch("/api/orders/:id/status", (req, res) => {
  const { id } = req.params;
  const { status } = req.body;
  db.query("UPDATE orders SET status=? WHERE id=?", [status, id], (err) => {
    if (err) return res.status(500).json({ error: "Status update failed" });
    res.json({ message: "Order status updated" });
  });
});

// Delete order
app.delete("/api/orders/:id", (req, res) => {
  const { id } = req.params;
  db.query("DELETE FROM orders WHERE id=?", [id], (err) => {
    if (err) return res.status(500).json({ error: "Delete failed" });
    res.json({ message: "Order deleted successfully" });
  });
});

const PORT = 5000;
app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
