const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

app.use(express.static(path.join(__dirname, '../frontend')));

const projectsRouter = require('./routes/projects');
const ticketsRouter = require('./routes/tickets');

app.use('/api/projects', projectsRouter);
app.use('/api/tickets', ticketsRouter);

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/user/index.html'));
});

app.get('/admin', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/admin/index.html'));
});

app.get('/dashboard', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/dashboard/index.html'));
});

app.listen(PORT, () => {
  console.log(`服务器运行在 http://localhost:${PORT}`);
  console.log(`用户端: http://localhost:${PORT}/user/index.html?qrcode=PRJ001`);
  console.log(`管理后台: http://localhost:${PORT}/admin`);
  console.log(`数据大屏: http://localhost:${PORT}/dashboard`);
});
