import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { assertAuthConfig } from '../utils/token.js';

/**
 * Load backend/.env from this file's location instead of process.cwd(),
 * so the server works even when it is started from the repository root.
 */
const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

// Refuse to boot with no signing secret, and refuse a production deployment
// whose secret is a placeholder or too short (that would be an auth outage).
assertAuthConfig();
