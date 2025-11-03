// migration.js
const mysql = require('mysql2');

const connection = mysql.createConnection({
  host: process.env.MYSQLHOST,
  user: process.env.MYSQLUSER,
  password: process.env.MYSQLPASSWORD,
  database: process.env.MYSQLDATABASE,
  port: process.env.MYSQLPORT
});

const migrationSQL = `
CREATE TABLE IF NOT EXISTS staff (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(255) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS orders (
  id INT AUTO_INCREMENT PRIMARY KEY,
  orderNumber VARCHAR(255) UNIQUE NOT NULL,
  customerName VARCHAR(255) NOT NULL,
  product VARCHAR(255) NOT NULL,
  quantity INT NOT NULL,
  orderDate DATE NOT NULL,
  status VARCHAR(50) DEFAULT 'Pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
`;

connection.connect((err) => {
  if (err) {
    console.error('❌ Database connection failed:', err);
    process.exit(1);
  }
  
  console.log('✅ Connected to Railway MySQL');
  
  const statements = migrationSQL.split(';').filter(stmt => stmt.trim());
  
  let completed = 0;
  statements.forEach((statement) => {
    if (statement.trim()) {
      connection.execute(statement + ';', (err) => {
        if (err) {
          console.error('❌ Migration failed:', err);
          process.exit(1);
        }
        completed++;
        console.log(`✅ Executed: ${statement.trim().substring(0, 50)}...`);
        
        if (completed === statements.length) {
          console.log('🎉 All migrations completed successfully!');
          connection.end();
          process.exit(0);
        }
      });
    }
  });
});