import dns from 'node:dns';
import mongoose from 'mongoose';

const PUBLIC_DNS = ['8.8.8.8', '1.1.1.1'];
const configured = (process.env.DNS_SERVERS || '')
  .split(',')
  .map((server) => server.trim())
  .filter(Boolean);

if (configured.length) {
  dns.setServers(configured);
  console.log(`[db] using DNS servers: ${configured.join(', ')}`);
}

const isSrvLookupFailure = (err) =>
  err?.syscall === 'querySrv' || err?.code === 'ECONNREFUSED' || /querySrv/i.test(err?.message || '');

const options = { serverSelectionTimeoutMS: 15000 };

export const connectDB = async (uri) => {
  mongoose.set('strictQuery', true);

  try {
    await mongoose.connect(uri, options);
  } catch (err) {
    if (!uri.startsWith('mongodb+srv://') || !isSrvLookupFailure(err)) throw err;

    console.warn('[db] SRV DNS lookup was refused by the system resolver — retrying with public DNS.');

    const previousServers = dns.getServers();
    try {
      dns.setServers(PUBLIC_DNS);
      await mongoose.connect(uri, options);
    } finally {
      dns.setServers(previousServers);
    }
  }

  console.log(`[db] connected to ${mongoose.connection.host}/${mongoose.connection.name}`);
  return mongoose.connection;
};

export const disconnectDB = async () => {
  await mongoose.connection.close();
};
