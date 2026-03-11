import Database from 'better-sqlite3';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const db = new Database('practice.db');

// Initialize Database
db.exec(`
  CREATE TABLE IF NOT EXISTS clients (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    pan TEXT,
    gstin TEXT,
    tan TEXT,
    filing_frequency TEXT,
    email TEXT,
    phone TEXT,
    status TEXT DEFAULT 'active'
  );

  CREATE TABLE IF NOT EXISTS staff (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    role TEXT NOT NULL,
    email TEXT UNIQUE
  );

  CREATE TABLE IF NOT EXISTS tasks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    client_id INTEGER,
    title TEXT NOT NULL,
    category TEXT NOT NULL,
    maker_id INTEGER,
    checker_id INTEGER,
    approver_id INTEGER,
    budgeted_hours REAL,
    actual_hours REAL DEFAULT 0,
    status TEXT DEFAULT 'Pending Docs',
    deadline DATETIME,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(client_id) REFERENCES clients(id),
    FOREIGN KEY(maker_id) REFERENCES staff(id),
    FOREIGN KEY(checker_id) REFERENCES staff(id),
    FOREIGN KEY(approver_id) REFERENCES staff(id)
  );

  CREATE TABLE IF NOT EXISTS timesheets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    staff_id INTEGER,
    task_id INTEGER,
    hours REAL,
    date DATE DEFAULT CURRENT_DATE,
    description TEXT,
    FOREIGN KEY(staff_id) REFERENCES staff(id),
    FOREIGN KEY(task_id) REFERENCES tasks(id)
  );
`);

// Seed Data if empty
const clientCount = db.prepare('SELECT count(*) as count FROM clients').get() as { count: number };
if (clientCount.count === 0) {
  db.prepare('INSERT INTO staff (name, role, email) VALUES (?, ?, ?)').run('Alice Junior', 'Maker', 'alice@practice.com');
  db.prepare('INSERT INTO staff (name, role, email) VALUES (?, ?, ?)').run('Bob Senior', 'Checker', 'bob@practice.com');
  db.prepare('INSERT INTO staff (name, role, email) VALUES (?, ?, ?)').run('Charlie Partner', 'Approver', 'charlie@practice.com');

  db.prepare('INSERT INTO clients (name, pan, gstin, email) VALUES (?, ?, ?, ?)').run('Acme Corp', 'ABCDE1234F', '27ABCDE1234F1Z5', 'contact@acme.com');
  db.prepare('INSERT INTO clients (name, pan, gstin, email) VALUES (?, ?, ?, ?)').run('Globex Inc', 'FGHIJ5678K', '27FGHIJ5678K1Z5', 'info@globex.com');

  db.prepare('INSERT INTO tasks (client_id, title, category, maker_id, checker_id, approver_id, budgeted_hours, deadline, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
    .run(1, 'GST Filing Q1', 'GST', 1, 2, 3, 10, '2026-03-15', 'In-Progress');
  db.prepare('INSERT INTO tasks (client_id, title, category, maker_id, checker_id, approver_id, budgeted_hours, deadline, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
    .run(2, 'Income Tax Audit', 'Tax', 1, 2, 3, 40, '2026-03-20', 'Pending Docs');

  db.prepare('INSERT INTO timesheets (staff_id, task_id, hours, date, description) VALUES (?, ?, ?, ?, ?)')
    .run(1, 1, 4, '2026-03-10', 'Initial data entry');
  db.prepare('INSERT INTO timesheets (staff_id, task_id, hours, date, description) VALUES (?, ?, ?, ?, ?)')
    .run(2, 1, 2, '2026-03-11', 'Reviewing drafts');
}

async function startServer() {
  const app = express();
  app.use(express.json());

  // API Routes
  app.get('/api/dashboard/stats', (req, res) => {
    const stats = {
      urgentDeadlines: db.prepare("SELECT count(*) as count FROM tasks WHERE deadline < datetime('now', '+48 hours') AND status != 'Filed / Completed'").get(),
      pendingDocs: db.prepare("SELECT count(*) as count FROM tasks WHERE status = 'Pending Docs'").get(),
      totalWip: db.prepare("SELECT sum(budgeted_hours * 1000) as wip FROM tasks WHERE status != 'Filed / Completed'").get(), // Mock value
      staffUtilization: db.prepare("SELECT s.name, sum(t.hours) as total_hours FROM staff s LEFT JOIN timesheets t ON s.id = t.staff_id WHERE t.date >= date('now', '-7 days') GROUP BY s.id").all()
    };
    res.json(stats);
  });

  app.get('/api/tasks', (req, res) => {
    const tasks = db.prepare(`
      SELECT t.*, c.name as client_name, m.name as maker_name, ch.name as checker_name 
      FROM tasks t 
      JOIN clients c ON t.client_id = c.id
      JOIN staff m ON t.maker_id = m.id
      JOIN staff ch ON t.checker_id = ch.id
      ORDER BY t.deadline ASC
    `).all();
    res.json(tasks);
  });

  app.post('/api/tasks', (req, res) => {
    const { client_id, title, category, maker_id, checker_id, approver_id, budgeted_hours, deadline } = req.body;
    const info = db.prepare('INSERT INTO tasks (client_id, title, category, maker_id, checker_id, approver_id, budgeted_hours, deadline) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
      .run(client_id, title, category, maker_id, checker_id, approver_id, budgeted_hours, deadline);
    res.json({ id: info.lastInsertRowid });
  });

  app.get('/api/timesheets', (req, res) => {
    const timesheets = db.prepare(`
      SELECT ts.*, s.name as staff_name, t.title as task_title 
      FROM timesheets ts
      JOIN staff s ON ts.staff_id = s.id
      JOIN tasks t ON ts.task_id = t.id
      ORDER BY ts.date DESC
    `).all();
    res.json(timesheets);
  });

  app.get('/api/clients', (req, res) => {
    res.json(db.prepare('SELECT * FROM clients').all());
  });

  app.get('/api/staff', (req, res) => {
    res.json(db.prepare('SELECT * FROM staff').all());
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, 'dist')));
    app.get('*', (req, res) => res.sendFile(path.join(__dirname, 'dist', 'index.html')));
  }

  const PORT = 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
