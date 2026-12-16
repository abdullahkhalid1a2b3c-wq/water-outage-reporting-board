import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';

const PORT = Number(process.env.PORT || 5000);
process.env.NODE_ENV = process.env.NODE_ENV || 'development';
process.env.PORT = String(PORT);
process.env.JWT_SECRET = process.env.JWT_SECRET || 'demo-jwt-secret-key-at-least-32-chars';
process.env.CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || 'http://localhost:5173';

const mongod = await MongoMemoryServer.create({
  instance: { dbName: 'water-outage-demo' },
});
const uri = mongod.getUri();
process.env.MONGODB_URI = uri;

await mongoose.connect(uri);

const [{ default: app }, { seedDatabase }] = await Promise.all([
  import('../src/app.js'),
  import('./seed.js'),
]);

const counts = await seedDatabase();
console.log('Demo MongoDB seeded:', counts);

const server = app.listen(PORT, () => {
  console.log(`Demo API server listening on http://localhost:${PORT}`);
});

const shutdown = async () => {
  server.close();
  await mongoose.disconnect();
  await mongod.stop();
  process.exit(0);
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
