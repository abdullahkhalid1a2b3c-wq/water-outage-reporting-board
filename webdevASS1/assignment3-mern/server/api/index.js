let cachedApp = null;
let isConnected = false;

export default async function handler(req, res) {
  try {
    if (!cachedApp) {
      const { default: app } = await import('../src/app.js');
      cachedApp = app;
    }
    if (!isConnected) {
      const { connectDB } = await import('../src/config/db.js');
      await connectDB();
      isConnected = true;
    }
    return cachedApp(req, res);
  } catch (err) {
    console.error('Vercel startup/request error:', err);
    return res.status(500).json({
      error: err.message,
      stack: err.stack,
    });
  }
}