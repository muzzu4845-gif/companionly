/**
 * Public origin of the deployed site.
 *
 * - Split deployments set CLIENT_URL to the frontend origin.
 * - Single-service deploys derive it from the incoming request, so custom
 *   domains work without extra configuration.
 * - Fallbacks exist for scripts that run outside a request (e.g. mail:test).
 */
export const publicOrigin = (req) => {
  const configured = String(process.env.CLIENT_URL || '').trim();
  if (configured) return configured.replace(/\/+$/, '');
  if (req?.get) return `${req.protocol}://${req.get('host')}`;
  return String(process.env.RENDER_EXTERNAL_URL || 'http://localhost:5173').replace(/\/+$/, '');
};
