const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const db = require('./db');
const logger = require('./utils/logger');
const errorHandler = require('./middleware/errorHandler');
const authRoutes = require('./routes/auth.routes');
const usersRoutes = require('./routes/users.routes');
const contasRoutes = require('./routes/contas.routes');
const modelosRoutes = require('./routes/modelos.routes');
const tarefasRoutes = require('./routes/tarefas.routes');
const logsRoutes = require('./routes/logs.routes');
const dashboardRoutes = require('./routes/dashboard.routes');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({ origin: process.env.ALLOWED_ORIGINS === '*' ? '*' : process.env.ALLOWED_ORIGINS.split(',') }));
app.use(express.json());
app.use(rateLimit({ windowMs: 15 * 60 * 1000, max: 500 }));

// Static files
app.use(express.static(path.join(__dirname, '../public')));

// Health check
app.get('/health', (req, res) => res.json({ ok: true, ts: Date.now() }));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/contas', contasRoutes);
app.use('/api/modelos', modelosRoutes);
app.use('/api/tarefas', tarefasRoutes);
app.use('/api/logs', logsRoutes);
app.use('/api/dashboard', dashboardRoutes);

// Error handler
app.use(errorHandler);

// Start
async function start() {
  try {
    await db.init();
    app.listen(PORT, () => {
      logger.info(`[API] SK+ PRO SaaS rodando em http://localhost:${PORT}`);
    });
  } catch (err) {
    logger.error(`Falha ao iniciar: ${err.message}`);
    process.exit(1);
  }
}

start();

module.exports = app;
