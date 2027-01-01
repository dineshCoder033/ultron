const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const pinoHttp = require('pino-http');
const env = require('./config/environment');
const logger = require('./utils/logger');
const apiRoutes = require('./routes');
const { errorMiddleware } = require('./middleware/error.middleware');

const app = express();

app.use(helmet());
app.use(cors({ origin: env.corsOrigin }));
app.use(express.json({ limit: '2mb' }));
app.use(pinoHttp({ logger }));

app.use(
  '/api/',
  rateLimit({
    windowMs: 60 * 1000,
    max: 120,
    standardHeaders: true,
    legacyHeaders: false,
  })
);

app.use('/api/v1', apiRoutes);

app.get('/', (_req, res) => {
  res.json({
    name: 'DK AI Assistant (Ultron) API',
    version: '1.0.0',
    docs: '/api/v1/health',
  });
});

app.use(errorMiddleware);

module.exports = app;
