import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

/**
 * Load backend/.env from this file's location instead of process.cwd(),
 * so the server works even when it is started from the repository root.
 */
const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

// Refuse to boot with no JWT signing secret instead of silently using a
// repository-known fallback that would let anyone forge sessions.
if (!String(process.env.JWT_SECRET || '').trim()) {
  throw new Error(
    'JWT_SECRET is not configured. Copy backend/.env.example to backend/.env and set a long random secret.'
  );
}
