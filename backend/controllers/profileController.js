import fs from 'fs';
import mongoose from 'mongoose';
import User from '../models/User.js';
import Favorite from '../models/Favorite.js';
import Report from '../models/Report.js';
import Connection from '../models/Connection.js';
import { ACTIVITIES } from '../models/Booking.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/ApiError.js';

const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const sanitizeList = (value, max = 15) => {
  if (!value) return [];
  const arr = Array.isArray(value) ? value : String(value).split(',');
  return [...new Set(arr.map((v) => String(v).trim()).filter(Boolean))].slice(0, max);
};

const dobRangeForAge = (minAge, maxAge) => {
  const now = new Date();
  const range = {};
  if (minAge) {
    const d = new Date(now);
    d.setUTCFullYear(d.getUTCFullYear() - Number(minAge));
    range.$lte = d;
  }
  if (maxAge) {
    const d = new Date(now);
    d.setUTCFullYear(d.getUTCFullYear() - Number(maxAge) - 1);
    range.$gte = d;
  }
  return Object.keys(range).length ? range : null;
};

/** GET /api/profiles */
export const listProfiles = asyncHandler(async (req, res) => {
  const {
    q,
    city,
    minAge,
    maxAge,
    interests,
    languages,
    availability,
    verified,
    sort = 'newest',
    page = 1,
    limit = 12,
  } = req.query;

  const filter = {
    role: 'companion',
    profileVisible: true,
    isActive: true,
  };

  if (req.user) {
    filter._id = { $ne: req.user._id };
    // Hide companions who blocked the viewer, and anyone the viewer blocked.
    filter.blockedUsers = { $nin: [req.user._id] };
    const blockedByViewer = (req.user.blockedUsers || []).map(String);
    if (blockedByViewer.length) filter._id.$nin = blockedByViewer;
  }
  if (String(verified) === 'true') filter.isVerified = true;
  if (city) filter['location.city'] = new RegExp(`^${escapeRegex(String(city).trim())}`, 'i');

  const interestList = sanitizeList(interests);
  if (interestList.length) filter.interests = { $in: interestList.map((i) => new RegExp(escapeRegex(i), 'i')) };

  const languageList = sanitizeList(languages);
  if (languageList.length) {
    filter.languages = { $in: languageList.map((l) => new RegExp(escapeRegex(l), 'i')) };
  }

  const dayList = sanitizeList(availability);
  if (dayList.length) filter.availability = { $in: dayList };

  const dobRange = dobRangeForAge(minAge, maxAge);
  if (dobRange) filter.dateOfBirth = dobRange;

  if (q) {
    const rx = new RegExp(escapeRegex(String(q).trim()), 'i');
    filter.$or = [{ name: rx }, { bio: rx }, { 'location.city': rx }, { interests: rx }];
  }

  const sorts = {
    newest: { createdAt: -1 },
    age_asc: { dateOfBirth: -1 },
    age_desc: { dateOfBirth: 1 },
    name: { name: 1 },
  };

  const perPage = Math.min(Math.max(Number(limit) || 12, 1), 48);
  const current = Math.max(Number(page) || 1, 1);

  const [items, total] = await Promise.all([
    User.find(filter)
      .sort(sorts[sort] || sorts.newest)
      .skip((current - 1) * perPage)
      .limit(perPage),
    User.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: items.map((u) => u.toPublic(req.user)),
    pagination: {
      page: current,
      limit: perPage,
      total,
      pages: Math.max(Math.ceil(total / perPage), 1),
    },
  });
});

/** GET /api/profiles/meta - filter options */
export const getMeta = asyncHandler(async (_req, res) => {
  const [cities, interests, languages] = await Promise.all([
    User.distinct('location.city', { role: 'companion', isActive: true, profileVisible: true }),
    User.distinct('interests', { role: 'companion', isActive: true, profileVisible: true }),
    User.distinct('languages', { role: 'companion', isActive: true, profileVisible: true }),
  ]);

  res.json({
    success: true,
    data: {
      cities: cities.filter(Boolean).sort(),
      interests: interests.filter(Boolean).sort(),
      languages: languages.filter(Boolean).sort(),
      activities: ACTIVITIES,
    },
  });
});

/** GET /api/profiles/:id */
export const getProfile = asyncHandler(async (req, res) => {
  // +phone is only ever serialised for the owner/admin by toPublic().
  const user = await User.findById(req.params.id).select('+phone');
  if (!user) throw new ApiError(404, 'Profile not found.');

  const viewer = req.user;
  const isOwner = viewer && String(viewer._id) === String(user._id);
  const isAdmin = viewer && viewer.role === 'admin';

  if (!isOwner && !isAdmin) {
    if (user.role !== 'companion') throw new ApiError(403, 'This profile is private.');
    if (!user.profileVisible) throw new ApiError(404, 'This profile is currently hidden.');
    if (!user.isActive) throw new ApiError(404, 'This profile is unavailable.');
    if (viewer && (user.blockedUsers || []).some((id) => String(id) === String(viewer._id))) {
      throw new ApiError(403, 'You cannot view this profile.');
    }
  }

  let isFavorite = false;
  let connectionStatus = null;
  if (viewer && !isOwner) {
    const [fav, conn] = await Promise.all([
      Favorite.exists({ userId: viewer._id, companionId: user._id }),
      Connection.findOne({
        $or: [
          { requesterId: viewer._id, companionId: user._id },
          { requesterId: user._id, companionId: viewer._id },
        ],
      }),
    ]);
    isFavorite = Boolean(fav);
    connectionStatus = conn ? conn.status : null;
  }

  res.json({
    success: true,
    data: { ...user.toPublic(viewer), isFavorite, connectionStatus, isOwner },
  });
});

/** PUT /api/profiles/:id (owner only) */
export const updateProfile = asyncHandler(async (req, res) => {
  if (String(req.user._id) !== String(req.params.id) && req.user.role !== 'admin') {
    throw new ApiError(403, 'You can only edit your own profile.');
  }

  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'Profile not found.');

  const {
    name,
    phone,
    bio,
    location,
    interests,
    languages,
    hobbies,
    availability,
    availabilityNote,
    profileImage,
    photos,
    profileVisible,
    acceptingBookings,
    showPhone,
  } = req.body;

  if (name !== undefined) user.name = String(name).trim().slice(0, 60) || user.name;
  if (phone !== undefined) user.phone = String(phone).trim().slice(0, 24);
  if (bio !== undefined) user.bio = String(bio).slice(0, 1200);
  if (location) {
    user.location = {
      // Only fall back to the stored value when the field is absent; explicit
      // empty strings clear the value as the user intended.
      city:
        location.city === undefined
          ? user.location?.city || ''
          : String(location.city).slice(0, 60),
      country:
        location.country === undefined
          ? user.location?.country || ''
          : String(location.country).slice(0, 60),
    };
  }
  if (interests !== undefined) user.interests = sanitizeList(interests);
  if (languages !== undefined) user.languages = sanitizeList(languages, 10);
  if (hobbies !== undefined) user.hobbies = sanitizeList(hobbies);
  if (availability !== undefined) user.availability = sanitizeList(availability, 7);
  if (availabilityNote !== undefined) user.availabilityNote = String(availabilityNote).slice(0, 200);
  if (profileImage !== undefined) user.profileImage = String(profileImage).slice(0, 500);
  if (photos !== undefined) user.photos = (Array.isArray(photos) ? photos : []).slice(0, 8).map(String);
  if (typeof profileVisible === 'boolean') user.profileVisible = profileVisible;
  if (typeof acceptingBookings === 'boolean') user.acceptingBookings = acceptingBookings;
  if (typeof showPhone === 'boolean') user.showPhone = showPhone;

  await user.save();
  res.json({ success: true, message: 'Profile updated.', data: user.toPublic(user) });
});

/** POST /api/profiles/upload */
export const uploadProfileImage = asyncHandler(async (req, res) => {
  if (!req.file) throw new ApiError(400, 'Please choose an image to upload.');
  const url = `/uploads/${req.file.filename}`;
  const target = req.body?.field === 'photo' ? 'photos' : 'profileImage';
  const cleanup = () => fs.promises.unlink(req.file.path).catch(() => {});

  if (target === 'photos' && req.user.photos.length >= 8) {
    await cleanup();
    throw new ApiError(400, 'You can upload up to 8 photos.');
  }

  if (target === 'photos') req.user.photos.push(url);
  else req.user.profileImage = url;

  try {
    await req.user.save();
  } catch (err) {
    // Never leave an orphan file behind when persistence fails.
    await cleanup();
    throw err;
  }
  res.status(201).json({ success: true, message: 'Image uploaded.', url, user: req.user.toPublic(req.user) });
});

/** POST /api/profiles/:id/block  (toggle) */
export const toggleBlock = asyncHandler(async (req, res) => {
  const target = await User.findById(req.params.id);
  if (!target) throw new ApiError(404, 'Profile not found.');
  if (String(target._id) === String(req.user._id)) throw new ApiError(400, 'You cannot block yourself.');

  const blocked = req.user.blockedUsers.some((id) => String(id) === String(target._id));
  if (blocked) {
    req.user.blockedUsers = req.user.blockedUsers.filter((id) => String(id) !== String(target._id));
  } else {
    req.user.blockedUsers.push(target._id);
  }
  await req.user.save({ validateBeforeSave: false });

  res.json({ success: true, blocked: !blocked, message: blocked ? 'User unblocked.' : 'User blocked.' });
});

/** GET /api/profiles/:id/block-status */
export const getBlockStatus = asyncHandler(async (req, res) => {
  const blocked = req.user.blockedUsers.some((id) => String(id) === String(req.params.id));
  res.json({ success: true, blocked });
});

/** POST /api/profiles/:id/report */
export const reportProfile = asyncHandler(async (req, res) => {
  const target = await User.findById(req.params.id);
  if (!target) throw new ApiError(404, 'Profile not found.');
  if (String(target._id) === String(req.user._id)) throw new ApiError(400, 'You cannot report yourself.');

  const { reason, description = '' } = req.body;
  if (!Report.REASONS.includes(reason)) throw new ApiError(400, 'Please choose a valid reason.');

  await Report.create({
    reporterId: req.user._id,
    reportedUserId: target._id,
    reason,
    description: String(description).slice(0, 1000),
  });

  res.status(201).json({ success: true, message: 'Report submitted. Our moderators will review it.' });
});

/** POST /api/favorites/:id  (toggle) */
export const toggleFavorite = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new ApiError(400, 'Invalid profile id.');
  const companion = await User.findOne({
    _id: req.params.id,
    role: 'companion',
    isActive: true,
    profileVisible: true,
    blockedUsers: { $nin: [req.user._id] },
  });
  if (!companion) throw new ApiError(404, 'Companion not found.');

  const existing = await Favorite.findOne({ userId: req.user._id, companionId: companion._id });
  if (existing) {
    await existing.deleteOne();
    return res.json({ success: true, favorited: false, message: 'Removed from favorites.' });
  }
  await Favorite.create({ userId: req.user._id, companionId: companion._id });
  return res.status(201).json({ success: true, favorited: true, message: 'Added to favorites.' });
});

/** GET /api/favorites */
export const listFavorites = asyncHandler(async (req, res) => {
  const favorites = await Favorite.find({ userId: req.user._id })
    .sort({ createdAt: -1 })
    .populate('companionId');

  const blockedByViewer = new Set((req.user.blockedUsers || []).map(String));
  const viewerId = String(req.user._id);

  res.json({
    success: true,
    data: favorites
      .filter((f) => {
        const companion = f.companionId;
        if (!companion) return false;
        // Favourites must honour the same visibility rules as the public list.
        if (companion.role !== 'companion' || !companion.isActive || !companion.profileVisible) return false;
        if (blockedByViewer.has(String(companion._id))) return false;
        return !(companion.blockedUsers || []).some((id) => String(id) === viewerId);
      })
      .map((f) => ({ ...f.companionId.toPublic(req.user), favoriteId: f._id })),
  });
});
