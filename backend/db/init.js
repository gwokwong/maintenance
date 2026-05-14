const Database = require('better-sqlite3');
const path = require('path');

const dbPath = path.join(__dirname, 'maintenance.db');
const db = new Database(dbPath);

db.pragma('journal_mode = WAL');

function initTables() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS projects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_name TEXT NOT NULL,
      client_unit TEXT NOT NULL,
      supplier TEXT NOT NULL,
      supplier_manager TEXT NOT NULL,
      supplier_phone TEXT NOT NULL,
      service_manager TEXT NOT NULL,
      service_phone TEXT NOT NULL,
      acceptance_date TEXT,
      warranty_end_date TEXT,
      maintenance_leader TEXT,
      qrcode_id TEXT UNIQUE,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS tickets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id INTEGER NOT NULL,
      reporter_name TEXT NOT NULL,
      reporter_phone TEXT,
      fault_description TEXT NOT NULL,
      fault_images TEXT,
      status TEXT DEFAULT 'pending',
      handler_id INTEGER,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
      completed_at TEXT,
      FOREIGN KEY (project_id) REFERENCES projects (id)
    );

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      role TEXT NOT NULL,
      name TEXT NOT NULL,
      phone TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS feedbacks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      ticket_id INTEGER NOT NULL,
      satisfaction INTEGER,
      comment TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (ticket_id) REFERENCES tickets (id)
    );

    CREATE TABLE IF NOT EXISTS ticket_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      ticket_id INTEGER NOT NULL,
      action TEXT NOT NULL,
      operator TEXT,
      remark TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (ticket_id) REFERENCES tickets (id)
    );
  `);

  insertSampleData();
}

function insertSampleData() {
  const count = db.prepare('SELECT COUNT(*) as count FROM projects').get();
  if (count.count === 0) {
    const insertProject = db.prepare(`
      INSERT INTO projects 
      (project_name, client_unit, supplier, supplier_manager, supplier_phone, 
       service_manager, service_phone, acceptance_date, warranty_end_date, 
       maintenance_leader, qrcode_id) 
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    
    insertProject.run(
      '医院门诊楼设备维保项目',
      'XX市第一人民医院',
      'XX医疗设备有限公司',
      '张经理',
      '13800138000',
      '李工',
      '13900139000',
      '2025-01-15',
      '2027-01-14',
      '王主管',
      'PRJ001'
    );

    const insertUser = db.prepare('INSERT INTO users (username, password, role, name, phone) VALUES (?, ?, ?, ?, ?)');
    insertUser.run('admin', 'admin123', 'admin', '系统管理员', '13800000000');
    insertUser.run('engineer1', '123456', 'engineer', '维修工程师A', '13700000001');

    console.log('示例数据已插入');
  }
}

initTables();

module.exports = db;
