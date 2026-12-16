# Assignment 3 — Live-Change Cheat Sheet (MERN)

Quick reference for 6 small live edits an examiner might request:

1. **Change stale threshold from 24 hours to 1 hour**
   - `server/src/constants/index.js`: `export const STALE_HOURS = 1;`
   - `server/src/models/Report.js` (line 115 virtual): `return hoursSinceUpdate >= 1;`
   - No re-seed required.

2. **Add a new issue type `"no-pressure"`**
   - `server/src/constants/index.js`: add `'no-pressure': 'No Pressure'` to `ISSUE_TYPES`.
   - `client/src/constants.js`: add `'no-pressure': 'No Pressure'` to `ISSUE_TYPES`.
   - No database migration required (Mongoose enum reads `ISSUE_TYPE_VALUES` dynamically).

3. **Change duplicate window to 6 hours**
   - `server/src/constants/index.js`: `export const DUPLICATE_WINDOW_SECONDS = 6 * 3600;`
   - `client/src/components/DuplicateDialog.jsx`: update `"last 2 hours"` text to `"last 6 hours"`.
   - No re-seed required.

4. **Require 20-character minimum description**
   - `server/src/constants/index.js`: `export const MIN_DESCRIPTION_LENGTH = 20;`
   - `server/src/models/Report.js`: `minlength: 20`
   - `client/src/constants.js`: `export const MIN_DESCRIPTION_LENGTH = 20;`
   - No re-seed required.

5. **Change login rate-limit to 3 attempts per 30 seconds**
   - `server/src/middleware/rateLimit.js` (`authLimiter`): set `windowMs: 30 * 1000, max: 3`.
   - No re-seed required.

6. **Show 5 reports per page**
   - `server/src/middleware/validate.js` (`reportsQuerySchema`): `limit: z.coerce.number().int().positive().max(100).default(5)`.
   - `client/src/context/BoardContext.jsx`: set `limit: 5` in `filters` initial state and `pagination`.
   - No re-seed required.
