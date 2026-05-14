const express = require('express');
const router = express.Router();
const db = require('../db/init');

router.get('/qrcode/:qrcodeId', (req, res) => {
  const { qrcodeId } = req.params;
  try {
    const project = db.prepare('SELECT * FROM projects WHERE qrcode_id = ?').get(qrcodeId);
    if (!project) {
      return res.status(404).json({ error: '项目不存在' });
    }
    res.json(project);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/', (req, res) => {
  try {
    const projects = db.prepare('SELECT * FROM projects ORDER BY id DESC').all();
    res.json(projects);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/', (req, res) => {
  const { project_name, client_unit, supplier, supplier_manager, supplier_phone, 
          service_manager, service_phone, acceptance_date, warranty_end_date, 
          maintenance_leader, qrcode_id } = req.body;
  
  try {
    const stmt = db.prepare(`
      INSERT INTO projects 
      (project_name, client_unit, supplier, supplier_manager, supplier_phone, 
       service_manager, service_phone, acceptance_date, warranty_end_date, 
       maintenance_leader, qrcode_id) 
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    
    const result = stmt.run(project_name, client_unit, supplier, supplier_manager, supplier_phone,
                            service_manager, service_phone, acceptance_date, warranty_end_date,
                            maintenance_leader, qrcode_id);
    
    res.json({ id: result.lastInsertRowid, message: '项目创建成功' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
