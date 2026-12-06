const path = require('path');
const fs = require('fs');
const mongoose = require('mongoose');

let memoryServer = null;

/**
 * Starts a throwaway MongoDB for local development / tests.
 *
 * The data directory is kept inside the project (`.mongo-memory/`, gitignored)
 * rather than the OS temp folder: on some Windows setups mongod is denied write
 * access to %TEMP%, which makes the in-memory server fail with exit code 100.
 * A per-process suffix keeps concurrent runs isolated.
 */
const createMemoryServer = async () => {
  // Lazy require: mongodb-memory-server is a devDependency.
  const { MongoMemoryServer } = require('mongodb-memory-server');

  const dbPath =
    process.env.MEMORY_DB_PATH ||
    path.join(__dirname, '..', '.mongo-memory', `run-${process.pid}`);
  fs.mkdirSync(dbPath, { recursive: true });

  return MongoMemoryServer.create({ instance: { dbPath } });
};

/**
 * Connect to MongoDB.
 *
 * Uses MONGODB_URI when it is set. In development, if no URI is configured the
 * server boots a throwaway in-memory MongoDB so the API is runnable with zero
 * external setup. Production always requires a real URI.
 */
const connectDB = async () => {
  let uri = (process.env.MONGODB_URI || '').trim();

  if (!uri) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('MONGODB_URI must be set in production');
    }

    memoryServer = await createMemoryServer();
    uri = memoryServer.getUri('hashnode');
    console.warn(
      '[db] MONGODB_URI is not set - started an in-memory MongoDB. Data is lost when the process exits.'
    );
  }

  mongoose.set('strictQuery', true);

  const conn = await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 10000,
  });

  conn.connection.on('error', (err) => {
    console.error('[db] MongoDB connection error:', err.message);
  });

  console.log(
    `[db] MongoDB connected: ${conn.connection.host}/${conn.connection.name}`
  );

  return conn.connection;
};

/**
 * Stops an in-memory server and removes the data directory it created.
 * `mongod` preallocates ~300 MB per run, so leaving those folders behind would
 * quietly fill the disk.
 */
const stopMemoryServer = async (server) => {
  if (!server) return;
  const dbPath = server.instanceInfo && server.instanceInfo.dbPath;
  await server.stop();
  if (dbPath) {
    fs.rmSync(dbPath, { recursive: true, force: true });
  }
};

/** Close the Mongoose connection and any in-memory server started above. */
const disconnectDB = async () => {
  await mongoose.disconnect();
  if (memoryServer) {
    await stopMemoryServer(memoryServer);
    memoryServer = null;
  }
};

module.exports = { connectDB, disconnectDB, createMemoryServer, stopMemoryServer };
