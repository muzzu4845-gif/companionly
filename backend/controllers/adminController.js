import User from '../models/User.js';
import Booking from '../models/Booking.js';
import Report from '../models/Report.js';
import Message from '../models/Message.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/ApiError.js';
import { disconnectUser } from '../utils/socket.js';

const startOfMonthsAgo = (n) => {
  const d = new Date();
  d.setUTCDate(1);
  d.setUTCHours(0, 0, 0, 0);
  d.setUTCMonth(d.getUTCMonth() - n);
  return d;
};

const monthlySeries = async (Model, months = 6, match = {}) => {
  const from = startOfMonthsAgo(months - 1);
  const rows = await Model.aggregate([
    { $match: { ...match, createdAt: { $gte: from } } },
    {
      $group: {
        _id: { y: { $year: '$createdAt' }, m: { $month: '$createdAt' } },
        count: { $sum: 1 },
      },
    },
  ]);

  const labels = [];
  for (let i = months - 1; i >= 0; i -= 1) {
    const d = new Date();
    d.setUTCDate(1);
    d.setUTCMonth(d.getUTCMonth() - i);
    labels.push({ y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, label: d.toLocaleString('en', { month: 'short' }) });
  }

  return labels.map((l) => ({
    label: l.label,
    count: rows.find((r) => r._id.y === l.y && r._id.m === l.m)?.count || 0,
  }));
};

/** GET /api/admin/dashboard */
export const dashboard = asyncHandler(async (_req, res) => {
  const [
    totalUsers,
    maleUsers,
    companions,
    verifiedCompanions,
    pendingVerifications,
    suspended,
    totalBookings,
    pendingBookings,
    acceptedBookings,
    completedBookings,
    openReports,
    totalMessages,
  ] = await Promise.all([
    User.countDocuments({ role: { $ne: 'admin' } }),
    User.countDocuments({ role: 'user', gender: 'male' }),
    User.countDocuments({ role: 'companion' }),
    User.countDocuments({ role: 'companion', isVerified: true }),
    User.countDocuments({ role: 'companion', verificationStatus: 'pending' }),
    User.countDocuments({ isActive: false }),
    Booking.countDocuments(),
    Booking.countDocuments({ status: 'pending' }),
    Booking.countDocuments({ status: 'accepted' }),
    Booking.countDocuments({ status: 'completed' }),
    Report.countDocuments({ status: 'pending' }),
    Message.countDocuments(),
  ]);

  const [signups, bookingsTrend, recentUsers, recentReports, topCities] = await Promise.all([
    monthlySeries(User, 6, { role: { $ne: 'admin' } }),
    monthlySeries(Booking, 6),
    User.find({ role: { $ne: 'admin' } }).sort({ createdAt: -1 }).limit(6),
    Report.find({ status: 'pending' })
      .sort({ createdAt: -1 })
      .limit(5)
      .populate('reporterId', 'name profileImage')
      .populate('reportedUserId', 'name profileImage role'),
    User.aggregate([
      { $match: { role: 'companion', 'location.city': { $nin: ['', null] } } },
      { $group: { _id: '$location.city', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 5 },
    ]),
  ]);

  res.json({
    success: true,
    data: {
      stats: {
        totalUsers,
        maleUsers,
        femaleUsers: await User.countDocuments({ gender: 'female', role: { $ne: 'admin' } }),
        companions,
        verifiedCompanions,
        pendingVerifications,
        suspended,
        totalBookings,
        pendingBookings,
        acceptedBookings,
        completedBookings,
        openReports,
        totalMessages,
      },
      signups,
      bookingsTrend,
      topCities: topCities.map((c) => ({ city: c._id, count: c.count })),
      recentUsers: recentUsers.map((u) => u.toPublic()),
      recentReports: recentReports.map((r) => ({
        id: r._id,
        reason: r.reason,
        createdAt: r.createdAt,
        reporter: r.reporterId?.name || 'Unknown',
        reported: r.reportedUserId?.name || 'Unknown',
        reportedRole: r.reportedUserId?.role,
      })),
    },
  });
});

/** GET /api/admin/users */
export const listUsers = asyncHandler(async (req, res) => {
  const { role, status, verified, q, page = 1, limit = 20 } = req.query;
  const filter = { role: { $ne: 'admin' } };
  if (role) filter.role = role;
  if (status === 'active') filter.isActive = true;
  if (status === 'suspended') filter.isActive = false;
  if (String(verified) === 'true') filter.isVerified = true;
  if (String(verified) === 'false') filter.isVerified = false;
  if (q) {
    const rx = new RegExp(String(q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ name: rx }, { email: rx }, { 'location.city': rx }];
  }

  const perPage = Math.min(Math.max(Number(limit) || 20, 1), 100);
  const current = Math.max(Number(page) || 1, 1);

  const [items, total] = await Promise.all([
    User.find(filter)
      .select('+phone')
      .sort({ createdAt: -1 })
      .skip((current - 1) * perPage)
      .limit(perPage),
    User.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: items.map((u) => ({
      ...u.toPublic(req.user),
      email: u.email,
      phone: u.phone,
    })),
    pagination: { page: current, limit: perPage, total, pages: Math.max(Math.ceil(total / perPage), 1) },
  });
});

/** PUT /api/admin/users/:id/status */
export const updateUserStatus = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id).select('+phone');
  if (!user) throw new ApiError(404, 'User not found.');
  if (user.role === 'admin') throw new ApiError(403, 'Admin accounts cannot be modified here.');

  const { isActive, verificationStatus, profileVisible } = req.body;
  if (typeof isActive === 'boolean') user.isActive = isActive;
  if (typeof profileVisible === 'boolean') user.profileVisible = profileVisible;

  if (verificationStatus !== undefined) {
    if (!['unverified', 'pending', 'verified', 'rejected'].includes(verificationStatus)) {
      throw new ApiError(400, 'Invalid verification status.');
    }
    user.verificationStatus = verificationStatus;
    user.isVerified = verificationStatus === 'verified';
  }

  await user.save({ validateBeforeSave: false });

  if (isActive === false) {
    // Existing sockets would otherwise keep relaying presence, typing and
    // receipts until they happened to reconnect.
    disconnectUser(req.app.get('io'), user._id, 'Account suspended');
  }

  res.json({
    success: true,
    message: 'Account updated.',
    data: { ...user.toPublic(req.user), email: user.email, phone: user.phone },
  });
});

/** GET /api/admin/reports */
export const listReports = asyncHandler(async (req, res) => {
  const { status, page = 1, limit = 20 } = req.query;
  const filter = {};
  if (status) filter.status = status;

  const perPage = Math.min(Math.max(Number(limit) || 20, 1), 100);
  const current = Math.max(Number(page) || 1, 1);

  const [reports, total] = await Promise.all([
    Report.find(filter)
      .sort({ createdAt: -1 })
      .skip((current - 1) * perPage)
      .limit(perPage)
      .populate('reporterId', 'name email profileImage role')
      .populate('reportedUserId', 'name email profileImage role isActive'),
    Report.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: reports.map((r) => ({
      id: r._id,
      reason: r.reason,
      description: r.description,
      status: r.status,
      resolutionNote: r.resolutionNote,
      createdAt: r.createdAt,
      reporter: r.reporterId && {
        id: r.reporterId._id,
        name: r.reporterId.name,
        email: r.reporterId.email,
      },
      reportedUser: r.reportedUserId && {
        id: r.reportedUserId._id,
        name: r.reportedUserId.name,
        email: r.reportedUserId.email,
        role: r.reportedUserId.role,
        isActive: r.reportedUserId.isActive,
      },
    })),
    pagination: { page: current, limit: perPage, total, pages: Math.max(Math.ceil(total / perPage), 1) },
  });
});

/** PUT /api/admin/reports/:id */
export const updateReport = asyncHandler(async (req, res) => {
  const { status, resolutionNote = '' } = req.body;
  if (!['reviewed', 'resolved', 'dismissed'].includes(status)) {
    throw new ApiError(400, 'Invalid report status.');
  }
  const report = await Report.findById(req.params.id);
  if (!report) throw new ApiError(404, 'Report not found.');

  report.status = status;
  report.resolutionNote = String(resolutionNote).slice(0, 500);
  report.reviewedBy = req.user._id;
  await report.save();

  res.json({ success: true, message: 'Report updated.', data: { id: report._id, status: report.status } });
});

/** GET /api/admin/bookings */
export const listBookings = asyncHandler(async (req, res) => {
  const { status, page = 1, limit = 20 } = req.query;
  const filter = {};
  if (status) filter.status = status;

  const perPage = Math.min(Math.max(Number(limit) || 20, 1), 100);
  const current = Math.max(Number(page) || 1, 1);

  const [bookings, total] = await Promise.all([
    Booking.find(filter)
      .sort({ createdAt: -1 })
      .skip((current - 1) * perPage)
      .limit(perPage)
      .populate('userId', 'name email profileImage')
      .populate('companionId', 'name email profileImage'),
    Booking.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: bookings.map((b) => ({
      id: b._id,
      date: b.date,
      time: b.time,
      activity: b.activity,
      location: b.location,
      status: b.status,
      createdAt: b.createdAt,
      user: b.userId && { id: b.userId._id, name: b.userId.name, email: b.userId.email },
      companion: b.companionId && { id: b.companionId._id, name: b.companionId.name, email: b.companionId.email },
    })),
    pagination: { page: current, limit: perPage, total, pages: Math.max(Math.ceil(total / perPage), 1) },
  });
});
