export const publicOrigin = (req) => {
  const configured = String(process.env.CLIENT_URL || '').trim();
  if (configured) return configured.replace(/\/+$/, '');
  if (req?.get) return `${req.protocol}://${req.get('host')}`;
  return String(process.env.RENDER_EXTERNAL_URL || 'http://localhost:5173').replace(/\/+$/, '');
};
