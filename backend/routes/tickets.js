const express = require('express');
const router = express.Router();
const db = require('../db/init');

router.get('/', (req, res) => {
  const { status, project_id } = req.query;
  let sql = `SELECT t.*, p.project_name FROM tickets t 
             LEFT JOIN projects p ON t.project_id = p.id WHERE 1=1`;
  const params = [];
  
  if (status) {
    sql += ' AND t.status = ?';
    params.push(status);
  }
  if (project_id) {
    sql += ' AND t.project_id = ?';
    params.push(project_id);
  }
  sql += ' ORDER BY t.created_at DESC';
  
  try {
    const tickets = db.prepare(sql).all(...params);
    res.json(tickets);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/:id', (req, res) => {
  const { id } = req.params;
  try {
    const ticket = db.prepare(`
      SELECT t.*, p.project_name, p.client_unit, p.supplier, 
             p.service_manager, p.service_phone 
      FROM tickets t 
      LEFT JOIN projects p ON t.project_id = p.id 
      WHERE t.id = ?
    `).get(id);
    
    if (!ticket) {
      return res.status(404).json({ error: '工单不存在' });
    }
    
    const logs = db.prepare('SELECT * FROM ticket_logs WHERE ticket_id = ? ORDER BY created_at').all(id);
    ticket.logs = logs || [];
    
    res.json(ticket);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/', (req, res) => {
  const { project_id, reporter_name, reporter_phone, fault_description, fault_images } = req.body;
  
  try {
    const insertTicket = db.prepare(`
      INSERT INTO tickets 
      (project_id, reporter_name, reporter_phone, fault_description, fault_images) 
      VALUES (?, ?, ?, ?, ?)
    `);
    
    const result = insertTicket.run(project_id, reporter_name, reporter_phone, fault_description, fault_images);
    const ticketId = result.lastInsertRowid;
    
    const insertLog = db.prepare('INSERT INTO ticket_logs (ticket_id, action, operator, remark) VALUES (?, ?, ?, ?)');
    insertLog.run(ticketId, 'create', reporter_name, '用户提交报修');
    
    res.json({ id: ticketId, message: '报修提交成功' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/:id/status', (req, res) => {
  const { id } = req.params;
  const { status, handler_id, operator, remark } = req.body;
  
  const now = new Date().toISOString();
  let sql = 'UPDATE tickets SET status = ?, updated_at = ?';
  const params = [status, now];
  
  if (handler_id) {
    sql += ', handler_id = ?';
    params.push(handler_id);
  }
  if (status === 'completed') {
    sql += ', completed_at = ?';
    params.push(now);
  }
  sql += ' WHERE id = ?';
  params.push(id);
  
  try {
    db.prepare(sql).run(...params);
    
    const statusText = {
      'pending': '待受理',
      'accepted': '已受理',
      'processing': '处理中',
      'completed': '已完成',
      'closed': '已关闭'
    };
    
    const insertLog = db.prepare('INSERT INTO ticket_logs (ticket_id, action, operator, remark) VALUES (?, ?, ?, ?)');
    insertLog.run(id, status, operator || '系统', remark || `状态更新为${statusText[status] || status}`);
    
    res.json({ message: '状态更新成功' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/stats/summary', (req, res) => {
  const today = new Date().toISOString().split('T')[0];
  
  try {
    const sql = `
      SELECT 
        COUNT(*) as total_tickets,
        SUM(CASE WHEN DATE(created_at) = ? THEN 1 ELSE 0 END) as today_tickets,
        SUM(CASE WHEN DATE(created_at) BETWEEN date('now','start of month') AND date('now','end of month') THEN 1 ELSE 0 END) as month_tickets,
        SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed_tickets,
        SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending_tickets
      FROM tickets
    `;
    
    const stats = db.prepare(sql).get(today);
    res.json(stats);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
