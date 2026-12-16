# Assignment 3 — Deployment Guide (MongoDB Atlas + Render + Vercel)

## 1. MongoDB Atlas (Database)
1. Create a free M0 cluster in MongoDB Atlas.
2. Create a database user (`waterboard_app`) with a strong password.
3. In **Network Access**, allow Render's outbound IPs (or `0.0.0.0/0` for student demo).
4. Copy the connection string:
   ```
   mongodb+srv://waterboard_app:<PASSWORD>@cluster0.xxxxx.mongodb.net/water-outage-board?retryWrites=true&w=majority
   ```
5. Seed initial demo data from `assignment3-mern/server`:
   ```bash
   MONGODB_URI="<your-atlas-uri>" npm run seed
   ```

## 2. Render (Express API)
Use [`render.yaml`](../render.yaml) or create a **Web Service**:
- **Root Directory:** `assignment3-mern/server`
- **Build Command:** `npm install`
- **Start Command:** `npm start`
- **Health Check Path:** `/api/health`
- **Environment Variables:**
  - `NODE_ENV=production`
  - `PORT=5000`
  - `MONGODB_URI=<your-atlas-uri>`
  - `JWT_SECRET=<random-32+-char-secret>`
  - `JWT_EXPIRY=2h`
  - `CLIENT_ORIGIN=https://<your-vercel-app>.vercel.app`

## 3. Vercel (React + Vite Frontend)
1. Import the GitHub repository in Vercel.
2. Set **Root Directory** to `assignment3-mern/client`.
3. **Build Command:** `npm run build` | **Output Directory:** `dist`
4. [`client/vercel.json`](../client/vercel.json) rewrites all routes to `/index.html` for React Router SPA navigation.
5. Configure `/api/*` rewrite or `VITE_API_BASE` if hosting on separate origins, and add the Vercel domain to `CLIENT_ORIGIN` on Render.
