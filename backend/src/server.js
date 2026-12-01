import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import morgan from 'morgan';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { connectMongo, migrateLegacyCustomers } from './config/mongo.js';
import { getJwtSecret } from './config/security.js';
import authRoutes from './routes/authRoutes.js';
import accountRoutes from './routes/accountRoutes.js';
import transactionRoutes from './routes/transactionRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import contactRoutes from './routes/contactRoutes.js';
import dojahRoutes from './routes/dojahRoutes.js';
import adminRoutes from './routes/adminRoutes.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.disable('x-powered-by');
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');
  next();
});

const corsOptions = {
  origin: true,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
};

app.use(morgan('dev'));
app.use(express.json());
app.use(cors(corsOptions));
app.options('*', cors(corsOptions));

app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'Welcome to AdeTech Banking API'
  });
});

app.get('/api/health', (req, res) => {
  res.json({
    status: 'online',
    service: 'AdeTech Digital Banking Backend API',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development'
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/account', accountRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/contact', contactRoutes);
app.use('/api/dojah', dojahRoutes);
app.use('/api/admin', adminRoutes);

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Endpoint ${req.originalUrl} not found on AdeTech API server.`
  });
});

app.use((err, req, res, next) => {
  console.error('Unhandled Application Error:', err);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal Server Error'
  });
});

export async function startServer() {
  console.log('[Server] Checking JWT configuration...');
  getJwtSecret();

  console.log('[Server] Connecting to MongoDB...');
  await connectMongo();

  console.log('[Server] Running customer migration...');
  await migrateLegacyCustomers();

  console.log('[Server] Starting Express server...');

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log('====================================================');
    console.log(' AdeTech Digital Banking Backend API Server Running ');
    console.log(` Environment : ${process.env.NODE_ENV || 'development'}`);
    console.log(` Port        : ${PORT}`);
    console.log(` Root URL    : http://localhost:${PORT}/`);
    console.log(` Health URL  : http://localhost:${PORT}/api/health`);
    console.log(` Client URL  : ${process.env.CLIENT_URL || 'http://localhost:5173'}`);
    console.log('====================================================');
  });

  return server;
}

const isMainModule =
  process.argv[1] &&
  pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;

if (isMainModule) {
  startServer().catch((error) => {
    console.error('[Server] Startup failed:', error);
    process.exitCode = 1;
  });
}

export default app;
