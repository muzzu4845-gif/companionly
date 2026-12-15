import './config/env.js';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import { connectDB } from './config/db.js';
import User from './models/User.js';
import Booking from './models/Booking.js';
import Message from './models/Message.js';
import Favorite from './models/Favorite.js';
import Report from './models/Report.js';
import Connection from './models/Connection.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const seedDir = path.join(__dirname, 'uploads', 'seed');

const PALETTES = [
  ['#6C3CE9', '#FF5C9A'],
  ['#FF5C9A', '#FFB25C'],
  ['#6C3CE9', '#42C9B0'],
  ['#151326', '#6C3CE9'],
  ['#FF5C9A', '#6C3CE9'],
  ['#2E7DFF', '#42C9B0'],
  ['#FF8A3D', '#FF5C9A'],
  ['#7B5CFF', '#42C9B0'],
  ['#E94C8A', '#FFB25C'],
  ['#4A3AFF', '#FF5C9A'],
  ['#0EA5A4', '#6C3CE9'],
  ['#F97316', '#6C3CE9'],
];

const avatarSvg = (initials, [from, to]) => `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 600 600">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${from}"/>
      <stop offset="100%" stop-color="${to}"/>
    </linearGradient>
  </defs>
  <rect width="600" height="600" fill="url(#g)"/>
  <circle cx="300" cy="245" r="105" fill="rgba(255,255,255,0.22)"/>
  <path d="M300 375c-92 0-166 62-166 139v86h332v-86c0-77-74-139-166-139z" fill="rgba(255,255,255,0.22)"/>
  <text x="300" y="290" font-family="Segoe UI, Arial, sans-serif" font-size="110" font-weight="700"
        fill="rgba(255,255,255,0.95)" text-anchor="middle" dominant-baseline="middle">${initials}</text>
</svg>`;

const writeAvatar = (index, name) => {
  const initials = name
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
  const file = `seed/avatar-${index}.svg`;
  const full = path.join(seedDir, `avatar-${index}.svg`);
  fs.writeFileSync(full, avatarSvg(initials, PALETTES[index % PALETTES.length]));
  return `/uploads/${file}`;
};

const dobForAge = (age) => {
  const d = new Date();
  d.setFullYear(d.getFullYear() - age);
  d.setMonth(d.getMonth() - 2);
  return d;
};

const dateIn = (days) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
};

const COMPANIONS = [
  {
    name: 'Priya Sharma',
    email: 'priya@example.com',
    city: 'Mumbai',
    country: 'India',
    age: 27,
    bio: 'Marketing consultant who loves long conversations over filter coffee, art galleries and weekend city walks. I enjoy meeting new people and sharing the best hidden cafés in Mumbai.',
    interests: ['Coffee', 'Art', 'Travel', 'Photography'],
    languages: ['English', 'Hindi', 'Marathi'],
    hobbies: ['Painting', 'Cycling', 'Reading'],
    availability: ['Friday', 'Saturday', 'Sunday'],
    verified: true,
  },
  {
    name: 'Ananya Iyer',
    email: 'ananya@example.com',
    city: 'Bengaluru',
    country: 'India',
    age: 29,
    bio: 'Software engineer by day, live-music lover by night. Always up for a concert, a bookstore browse or a long dinner with good food and better company.',
    interests: ['Music', 'Dinner', 'Books', 'Tech'],
    languages: ['English', 'Tamil', 'Kannada'],
    hobbies: ['Guitar', 'Trekking', 'Cooking'],
    availability: ['Wednesday', 'Saturday'],
    verified: true,
  },
  {
    name: 'Riya Kapoor',
    email: 'riya@example.com',
    city: 'Delhi',
    country: 'India',
    age: 25,
    bio: 'Fashion stylist with a soft spot for heritage markets and street food tours. Let me show you the real Delhi — the colours, the chaos and the chai.',
    interests: ['Shopping', 'Food', 'Fashion', 'Movies'],
    languages: ['English', 'Hindi', 'Punjabi'],
    hobbies: ['Styling', 'Dancing', 'Sketching'],
    availability: ['Thursday', 'Friday', 'Saturday'],
    verified: true,
  },
  {
    name: 'Meera Nair',
    email: 'meera@example.com',
    city: 'Kochi',
    country: 'India',
    age: 31,
    bio: 'Marine biologist and amateur chef. I love quiet seaside walks, seafood dinners and talking about the ocean, travel and everything in between.',
    interests: ['Beach', 'Food', 'Travel', 'Nature'],
    languages: ['English', 'Malayalam', 'Hindi'],
    hobbies: ['Surfing', 'Cooking', 'Photography'],
    availability: ['Monday', 'Tuesday', 'Sunday'],
    verified: true,
  },
  {
    name: 'Sana Sheikh',
    email: 'sana@example.com',
    city: 'Hyderabad',
    country: 'India',
    age: 26,
    bio: 'Architect who is obsessed with old buildings and new restaurants. Great company for a museum afternoon, a rooftop dinner or a random road trip.',
    interests: ['Architecture', 'Food', 'Movies', 'Travel'],
    languages: ['English', 'Hindi', 'Telugu', 'Urdu'],
    hobbies: ['Sketching', 'Café hopping', 'Badminton'],
    availability: ['Friday', 'Saturday'],
    verified: false,
  },
  {
    name: 'Ishita Bose',
    email: 'ishita@example.com',
    city: 'Pune',
    country: 'India',
    age: 28,
    bio: 'Yoga teacher and plant mom. Happiest on a slow morning walk with coffee, or at a stand-up comedy show laughing at terrible puns.',
    interests: ['Yoga', 'Comedy', 'Coffee', 'Nature'],
    languages: ['English', 'Bengali', 'Hindi'],
    hobbies: ['Gardening', 'Hiking', 'Writing'],
    availability: ['Tuesday', 'Thursday', 'Sunday'],
    verified: true,
  },
  {
    name: 'Nandini Rao',
    email: 'nandini@example.com',
    city: 'Goa',
    country: 'India',
    age: 30,
    bio: 'Event planner in Goa. Sunsets, live music and long beach dinners are my love language. Happy to be your guide for a relaxed evening out.',
    interests: ['Beach', 'Music', 'Events', 'Food'],
    languages: ['English', 'Konkani', 'Hindi'],
    hobbies: ['Dancing', 'Sailing', 'Photography'],
    availability: ['Wednesday', 'Friday', 'Saturday'],
    verified: true,
  },
  {
    name: 'Aditi Verma',
    email: 'aditi@example.com',
    city: 'Jaipur',
    country: 'India',
    age: 24,
    bio: 'History graduate and full-time chai enthusiast. Ask me about forts, folk music or the best kachori in Jaipur. Movie nights are always a good idea.',
    interests: ['History', 'Movies', 'Food', 'Music'],
    languages: ['English', 'Hindi'],
    hobbies: ['Reading', 'Travel', 'Dancing'],
    availability: ['Saturday', 'Sunday'],
    verified: false,
  },
];

const MEMBERS = [
  {
    name: 'Arjun Mehta',
    email: 'arjun@example.com',
    city: 'Mumbai',
    age: 32,
    bio: 'Product manager, runner and amateur cook. Looking for good conversation and new friends in the city.',
    interests: ['Running', 'Food', 'Tech'],
  },
  {
    name: 'Rahul Desai',
    email: 'rahul@example.com',
    city: 'Bengaluru',
    age: 35,
    bio: 'Startup founder who spends too much time in cafés. Always up for live music and a good dinner.',
    interests: ['Music', 'Coffee', 'Startups'],
  },
  {
    name: 'Kabir Anand',
    email: 'kabir@example.com',
    city: 'Delhi',
    age: 30,
    bio: 'Journalist and weekend photographer. New in town and exploring one neighbourhood at a time.',
    interests: ['Photography', 'Books', 'Travel'],
  },
];

const seed = async () => {
  const fresh = process.argv.includes('--fresh');
  const uri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/companion_booking';

  // Wiping is destructive: never let a stray `npm run smoke` (which reseeds)
  // erase the production database, which may share an Atlas cluster with dev.
  let dbHost = '';
  let dbName = '';
  try {
    const parsed = new URL(uri);
    dbHost = parsed.hostname;
    dbName = decodeURIComponent(parsed.pathname.replace(/^\//, '').split('?')[0]);
  } catch {
    /* fall through: mongodb may use non-URL syntax */
  }
  const localHost = ['localhost', '127.0.0.1', '::1'].includes(dbHost);
  const devName = /(^|[-_])(dev|test|local)([-_]|$)/i.test(dbName) || dbName === 'companion_booking';
  console.log(`[seed] target database: ${dbHost || 'unknown'}/${dbName || 'unknown'}`);
  if (fresh && !localHost && !devName && process.env.ALLOW_REMOTE_SEED !== 'true') {
    console.error('[seed] Refused: --fresh would wipe a non-development database.');
    console.error('[seed] Point MONGO_URI at a dev database (e.g. companionly-dev) for seeding,');
    console.error('[seed] or set ALLOW_REMOTE_SEED=true when you really intend to wipe this one.');
    process.exit(1);
  }

  await connectDB(uri);

  const existing = await User.countDocuments();
  if (existing && !fresh) {
    console.log(`[seed] ${existing} users already exist. Run "npm run seed:fresh" to wipe and reseed.`);
    await mongoose.connection.close();
    return;
  }

  fs.mkdirSync(seedDir, { recursive: true });

  await Promise.all([
    User.deleteMany({}),
    Booking.deleteMany({}),
    Message.deleteMany({}),
    Favorite.deleteMany({}),
    Report.deleteMany({}),
    Connection.deleteMany({}),
  ]);

  const admin = await User.create({
    name: 'Platform Admin',
    email: 'admin@companionly.test',
    phone: '+91 90000 00000',
    password: 'Admin@1234',
    dateOfBirth: dobForAge(34),
    gender: 'male',
    role: 'admin',
    emailVerified: true,
    isVerified: true,
    verificationStatus: 'verified',
    location: { city: 'Mumbai', country: 'India' },
    bio: 'Platform administrator.',
    profileImage: writeAvatar(0, 'Platform Admin'),
  });

  const members = [];
  for (const [i, m] of MEMBERS.entries()) {
    members.push(
      await User.create({
        name: m.name,
        email: m.email,
        phone: `+91 98100 0000${i + 1}`,
        password: 'User@1234',
        dateOfBirth: dobForAge(m.age),
        gender: 'male',
        role: 'user',
        emailVerified: true,
        isVerified: true,
        verificationStatus: 'verified',
        location: { city: m.city, country: 'India' },
        bio: m.bio,
        interests: m.interests,
        languages: ['English', 'Hindi'],
        profileImage: writeAvatar(i + 1, m.name),
      })
    );
  }

  const companions = [];
  for (const [i, c] of COMPANIONS.entries()) {
    // Keep companion avatar indices disjoint from the member avatars above so
    // each seeded user gets its own generated image file.
    const image = writeAvatar(MEMBERS.length + i + 2, c.name);
    companions.push(
      await User.create({
        name: c.name,
        email: c.email,
        phone: `+91 98200 0000${i + 1}`,
        password: 'Companion@1234',
        dateOfBirth: dobForAge(c.age),
        gender: 'female',
        role: 'companion',
        emailVerified: true,
        verificationStatus: c.verified ? 'verified' : 'pending',
        isVerified: c.verified,
        location: { city: c.city, country: c.country },
        bio: c.bio,
        interests: c.interests,
        languages: c.languages,
        hobbies: c.hobbies,
        availability: c.availability,
        availabilityNote: 'Public places only. Please request at least 24 hours in advance.',
        profileImage: image,
        photos: [image],
        showPhone: false,
      })
    );
  }

  // Connections (accepted) unlock chat
  await Connection.create({
    requesterId: members[0]._id,
    companionId: companions[0]._id,
    status: 'accepted',
    message: 'Hi Priya, I would love to connect for a coffee meetup.',
  });
  await Connection.create({
    requesterId: members[1]._id,
    companionId: companions[1]._id,
    status: 'pending',
    message: 'Hello Ananya, are you free for a concert this weekend?',
  });

  const bookingsSeed = [
    { u: 0, c: 0, date: dateIn(3), time: '19:00', activity: 'Dinner Date', location: 'Bandra West, Mumbai', status: 'accepted', message: 'Would love to try the new Italian place on Hill Road.' },
    { u: 1, c: 1, date: dateIn(5), time: '17:30', activity: 'Coffee Meetup', location: 'Indiranagar, Bengaluru', status: 'pending', message: 'Coffee and a walk around the neighbourhood?' },
    { u: 2, c: 2, date: dateIn(7), time: '12:00', activity: 'Shopping Companion', location: 'Connaught Place, Delhi', status: 'pending', message: 'Need help picking an outfit for a wedding.' },
    { u: 0, c: 5, date: dateIn(-6), time: '18:00', activity: 'City Tour', location: 'Koregaon Park, Pune', status: 'completed', message: 'Show me the best spots in Pune.' },
    { u: 1, c: 0, date: dateIn(-12), time: '20:00', activity: 'Movie Outing', location: 'Lower Parel, Mumbai', status: 'completed', message: 'The new film at the PVR.' },
    { u: 2, c: 3, date: dateIn(-2), time: '11:00', activity: 'Public Social Meetup', location: 'Marine Drive, Kochi', status: 'rejected', message: 'Morning walk by the sea?', responseMessage: 'Sorry, I am travelling that week.' },
    { u: 0, c: 6, date: dateIn(10), time: '16:00', activity: 'Event Companion', location: 'Panjim, Goa', status: 'accepted', message: 'There is a food festival I would like to attend.' },
    { u: 1, c: 7, date: dateIn(-1), time: '19:30', activity: 'Dinner Date', location: 'Civil Lines, Jaipur', status: 'cancelled', message: 'Dinner at the rooftop place?', responseMessage: '' },
  ];

  const bookings = [];
  for (const b of bookingsSeed) {
    bookings.push(
      await Booking.create({
        userId: members[b.u]._id,
        companionId: companions[b.c]._id,
        date: b.date,
        time: b.time,
        activity: b.activity,
        location: b.location,
        message: b.message,
        status: b.status,
        responseMessage: b.responseMessage || '',
        respondedAt: b.status === 'pending' ? undefined : new Date(),
      })
    );
  }

  const chatSeed = [
    [members[0]._id, companions[0]._id, 'Hi Priya! I saw your profile — the art gallery walk sounds great.', 'in'],
    [companions[0]._id, members[0]._id, 'Hi Arjun! Yes, there is a lovely exhibition at the Jehangir Art Gallery this week.', 'out'],
    [members[0]._id, companions[0]._id, 'Perfect. Should we do coffee first and then walk over?', 'in'],
    [companions[0]._id, members[0]._id, 'Sounds like a plan. Friday at 6?', 'out'],
  ];

  for (const [sender, receiver, text] of chatSeed) {
    await Message.create({ senderId: sender, receiverId: receiver, message: text, readStatus: true });
  }

  await Favorite.create({ userId: members[0]._id, companionId: companions[0]._id });
  await Favorite.create({ userId: members[0]._id, companionId: companions[6]._id });
  await Favorite.create({ userId: members[1]._id, companionId: companions[1]._id });

  await Report.create({
    reporterId: members[2]._id,
    reportedUserId: companions[4]._id,
    reason: 'Fake profile or impersonation',
    description: 'The photos do not seem to match the person I met at the café.',
    status: 'pending',
  });

  console.log('\n[seed] sample data created\n');
  console.log('  Admin      admin@companionly.test / Admin@1234');
  console.log('  Member     arjun@example.com      / User@1234');
  console.log('  Companion  priya@example.com      / Companion@1234');
  console.log(`\n  ${companions.length} companions, ${members.length} members, ${bookings.length} bookings\n`);

  await mongoose.connection.close();
};

seed().catch(async (err) => {
  console.error('[seed] failed:', err);
  try {
    await mongoose.connection.close();
  } catch {
    /* ignore */
  }
  process.exit(1);
});
