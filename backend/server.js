const http = require('http');
const { Server } = require('socket.io');
const app = require('./src/app');
const env = require('./src/config/environment');
const logger = require('./src/utils/logger');
const { connectDatabase } = require('./src/config/database');
const { startReminderJob } = require('./src/jobs/reminder.job');
const { startDailySummaryJob } = require('./src/jobs/dailySummary.job');

async function bootstrap() {
  await connectDatabase();

  const server = http.createServer(app);
  const io = new Server(server, {
    cors: { origin: env.corsOrigin },
  });

  io.on('connection', (socket) => {
    const userId = socket.handshake.query.userId || 'user_001';
    socket.join(String(userId));
    logger.info({ socketId: socket.id, userId }, 'Mobile client connected');
  });

  startReminderJob(io);
  startDailySummaryJob(io);

  server.listen(env.port, () => {
    logger.info(`DK AI Assistant backend running on http://localhost:${env.port}`);
  });
}

bootstrap();
