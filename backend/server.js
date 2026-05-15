require('dotenv').config();
const express    = require('express');
const cors       = require('cors');
const helmet     = require('helmet');
const morgan     = require('morgan');
const path       = require('path');
const rateLimit  = require('express-rate-limit');

const { sequelize } = require('./models');
const logger        = require('./utils/logger');

// ── Route imports ──────────────────────────────────────────────────────────
const authRoutes        = require('./routes/auth.routes');
const userRoutes        = require('./routes/user.routes');
const articleRoutes     = require('./routes/article.routes');
const categoryRoutes    = require('./routes/category.routes');
const tagRoutes         = require('./routes/tag.routes');
const searchRoutes      = require('./routes/search.routes');
const fileRoutes        = require('./routes/file.routes');
const approvalRoutes    = require('./routes/approval.routes');
const commentRoutes     = require('./routes/comment.routes');
const analyticsRoutes   = require('./routes/analytics.routes');
const dashboardRoutes   = require('./routes/dashboard.routes');

const app  = express();
const PORT = process.env.PORT || 5000;

// ── Security middleware ────────────────────────────────────────────────────
app.use(helmet());
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:3000',
  credentials: true,
  methods: ['GET','POST','PUT','PATCH','DELETE','OPTIONS'],
  allowedHeaders: ['Content-Type','Authorization'],
}));

// ── Rate limiting ──────────────────────────────────────────────────────────
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 200,
  message: { success: false, message: 'Too many requests, please try again later.' },
});
app.use('/api/', limiter);

// Auth-specific stricter limiter
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: { success: false, message: 'Too many login attempts, please try again after 15 minutes.' },
});

// ── Body parsing ───────────────────────────────────────────────────────────
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// ── Logging ────────────────────────────────────────────────────────────────
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('combined', { stream: { write: msg => logger.info(msg.trim()) } }));
}

// ── Static files (uploads) ────────────────────────────────────────────────
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// ── API Routes ────────────────────────────────────────────────────────────
app.use('/api/auth',       authLimiter, authRoutes);
app.use('/api/users',      userRoutes);
app.use('/api/articles',   articleRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/tags',       tagRoutes);
app.use('/api/search',     searchRoutes);
app.use('/api/files',      fileRoutes);
app.use('/api/approvals',  approvalRoutes);
app.use('/api/comments',   commentRoutes);
app.use('/api/analytics',  analyticsRoutes);
app.use('/api/dashboard',  dashboardRoutes);

// ── Health check ──────────────────────────────────────────────────────────
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: 'EKBMS API is running',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV,
  });
});

// ── 404 handler ────────────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ success: false, message: `Route ${req.originalUrl} not found` });
});

// ── Global error handler ───────────────────────────────────────────────────
app.use((err, req, res, next) => {
  logger.error(`${err.status || 500} - ${err.message} - ${req.originalUrl} - ${req.method}`);
  const status = err.status || 500;
  res.status(status).json({
    success: false,
    message: err.message || 'Internal Server Error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
});

// ── Database + Server start ───────────────────────────────────────────────
async function startServer() {
  try {
    await sequelize.authenticate();
    logger.info('✅ MySQL database connected successfully');
    await sequelize.sync({ alter: process.env.NODE_ENV === 'development' });
    logger.info('✅ Database models synchronized');
    app.listen(PORT, () => {
      logger.info(`🚀 EKBMS Server running on http://localhost:${PORT}`);
      logger.info(`📚 API docs available at http://localhost:${PORT}/api/health`);
    });
  } catch (error) {
    logger.error('❌ Unable to connect to database:', error);
    process.exit(1);
  }
}

startServer();

module.exports = app;
