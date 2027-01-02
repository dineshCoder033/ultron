const mongoose = require('mongoose');
const env = require('./environment');
const logger = require('../utils/logger');

let isConnected = false;

async function connectDatabase() {
  try {
    await mongoose.connect(env.mongodbUri, {
      serverSelectionTimeoutMS: 15000,
      family: 4,
    });
    isConnected = true;
    logger.info('MongoDB connected successfully');
  } catch (err) {
    isConnected = false;
    logger.warn(
      { err: err.message },
      'MongoDB unavailable — running with in-memory fallback store for development'
    );
  }
}

function getDbStatus() {
  return isConnected && mongoose.connection.readyState === 1;
}

module.exports = { connectDatabase, getDbStatus };
