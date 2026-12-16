/**
 * Server entry point.
 * Connects to MongoDB and starts the Express server.
 */

import { env } from './config/env.js';
import { connectDB } from './config/db.js';
import app from './app.js';

async function startServer() {
  try {
    // Connect to MongoDB
    await connectDB();

    // Start HTTP server
    const server = app.listen(env.port, () => {
      console.log(`Server running in ${env.nodeEnv} mode on port ${env.port}`);
      console.log(`API available at http://localhost:${env.port}/api`);
    });

    // Graceful shutdown
    const shutdown = async (signal) => {
      console.log(`${signal} received, shutting down gracefully...`);
      server.close(async () => {
        console.log('HTTP server closed');
        const { default: mongoose } = await import('mongoose');
        await mongoose.connection.close();
        console.log('MongoDB connection closed');
        process.exit(0);
      });

      // Force close after 10 seconds
      setTimeout(() => {
        console.error('Forced shutdown after timeout');
        process.exit(1);
      }, 10000);
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));

    return server;
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
}

// Export app for testing
export default app;

// Export test helper
export const createServer = startServer;

// Only start server if not in test environment (tests will call createServer after setup)
if (process.env.NODE_ENV !== 'test') {
  startServer();
}