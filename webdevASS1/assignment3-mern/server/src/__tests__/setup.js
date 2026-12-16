import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { jest } from '@jest/globals';

let mongod;

// Global test setup
beforeAll(async () => {
  // Set a much longer timeout for MongoDB startup (first run downloads binary)
  jest.setTimeout(300000);
  // Set test environment
  process.env.NODE_ENV = 'test';
  process.env.MONGODB_URI = '';
  process.env.JWT_SECRET = 'test-secret-key-for-testing-only';
  process.env.PORT = '0';
  process.env.CLIENT_ORIGIN = '*';

  // Start in-memory MongoDB on an available ephemeral port
  mongod = await MongoMemoryServer.create({
    instance: {
      dbName: 'water-outage-test',
    },
  });

  const uri = mongod.getUri();
  process.env.MONGODB_URI = uri;

  // Connect mongoose
  await mongoose.connect(uri, {
    maxPoolSize: 10,
    serverSelectionTimeoutMS: 5000,
    socketTimeoutMS: 45000,
  });

  console.log('Test MongoDB connected:', uri);
});

// Global test teardown
afterAll(async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.dropDatabase();
    await mongoose.connection.close();
  }
  if (mongod) {
    await mongod.stop();
  }
  console.log('Test MongoDB disconnected');
});

// Clear all collections between tests
beforeEach(async () => {
  const collections = mongoose.connection.collections;
  for (const key in collections) {
    await collections[key].deleteMany({});
  }
});