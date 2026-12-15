import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { yearsSince } from '../utils/age.js';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

const locationSchema = new mongoose.Schema(
  {
    city: { type: String, trim: true, default: '' },
    country: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Name is required'], trim: true, maxlength: 60 },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email'],
    },
    phone: { type: String, trim: true, default: '', select: false },
    password: { type: String, required: true, minlength: 8, select: false },
    dateOfBirth: { type: Date, required: true },
    gender: { type: String, enum: ['male', 'female', 'other'], required: true },
    role: { type: String, enum: ['user', 'companion', 'admin'], default: 'user' },

    profileImage: { type: String, default: '' },
    photos: { type: [String], default: [] },
    bio: { type: String, default: '', maxlength: 1200 },
    location: { type: locationSchema, default: () => ({}) },
    interests: { type: [String], default: [] },
    languages: { type: [String], default: [] },
    hobbies: { type: [String], default: [] },
    availability: { type: [{ type: String, enum: DAYS }], default: [] },
    availabilityNote: { type: String, default: '', maxlength: 200 },

    // Verification / account state
    emailVerified: { type: Boolean, default: false },
    verificationCodeHash: { type: String, select: false },
    verificationCodeExpires: { type: Date, select: false },
    resetPasswordHash: { type: String, select: false },
    resetPasswordExpires: { type: Date, select: false },

    verificationStatus: {
      type: String,
      enum: ['unverified', 'pending', 'verified', 'rejected'],
      default: 'unverified',
    },
    isVerified: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    profileVisible: { type: Boolean, default: true },
    acceptingBookings: { type: Boolean, default: true },
    showPhone: { type: Boolean, default: false },

    // Incremented whenever the password changes so older JWTs stop working.
    tokenVersion: { type: Number, default: 0 },

    blockedUsers: { type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }], default: [] },
    isOnline: { type: Boolean, default: false },
    lastSeen: { type: Date, default: Date.now },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

userSchema.virtual('age').get(function ageVirtual() {
  if (!this.dateOfBirth) return null;
  return yearsSince(this.dateOfBirth);
});

userSchema.index({ role: 1, 'location.city': 1, isActive: 1 });
userSchema.index({ name: 'text', bio: 'text', interests: 'text' });

userSchema.pre('save', async function hashPassword(next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  return next();
});

userSchema.methods.comparePassword = function comparePassword(candidate) {
  return bcrypt.compare(candidate, this.password);
};

/**
 * Public shape of a user. Private contact data is only included for the owner
 * (or, when explicitly enabled, a companion's phone for a confirmed booking).
 */
userSchema.methods.toPublic = function toPublic(viewer = null) {
  const isOwner = viewer && String(viewer._id) === String(this._id);
  const isAdmin = viewer && viewer.role === 'admin';

  const data = {
    id: this._id,
    name: this.name,
    gender: this.gender,
    role: this.role,
    age: this.age,
    profileImage: this.profileImage,
    photos: this.role === 'companion' ? this.photos : [],
    bio: this.bio,
    location: this.location,
    interests: this.interests,
    languages: this.languages,
    hobbies: this.role === 'companion' ? this.hobbies : [],
    availability: this.availability,
    availabilityNote: this.availabilityNote,
    isVerified: this.isVerified,
    verificationStatus: this.verificationStatus,
    profileVisible: this.profileVisible,
    acceptingBookings: this.acceptingBookings,
    isOnline: this.isOnline,
    lastSeen: this.lastSeen,
    createdAt: this.createdAt,
  };

  if (isOwner || isAdmin) {
    data.email = this.email;
    // Only emit phone when the document actually loaded it. Repositories that
    // select +phone for owner/admin responses must be used for this to appear.
    if (this.phone !== undefined) data.phone = this.phone;
    data.showPhone = this.showPhone;
    data.isActive = this.isActive;
    data.emailVerified = this.emailVerified;
  }

  return data;
};

userSchema.statics.DAYS = DAYS;

const User = mongoose.model('User', userSchema);
export default User;
export { DAYS };
