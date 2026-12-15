import mongoose from 'mongoose';

export const ACTIVITIES = [
  'Coffee Meetup',
  'Dinner Date',
  'Movie Outing',
  'Shopping Companion',
  'Event Companion',
  'City Tour',
  'Public Social Meetup',
];

export const BOOKING_STATUSES = ['pending', 'accepted', 'rejected', 'cancelled', 'completed'];

const bookingSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    companionId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    date: { type: String, required: [true, 'Date is required'] }, // YYYY-MM-DD
    time: { type: String, required: [true, 'Time is required'] }, // HH:mm
    activity: { type: String, enum: ACTIVITIES, required: true },
    location: { type: String, required: [true, 'Meeting location is required'], trim: true, maxlength: 200 },
    message: { type: String, default: '', maxlength: 1000 },
    status: { type: String, enum: BOOKING_STATUSES, default: 'pending', index: true },
    responseMessage: { type: String, default: '', maxlength: 500 },
    respondedAt: { type: Date },
    cancelledBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    // Present only while the request is open; a unique sparse index makes
    // duplicate open requests impossible even under concurrent submissions.
    activeKey: { type: String, unique: true, sparse: true, select: false },
  },
  { timestamps: true }
);

bookingSchema.pre('save', function setActiveKey(next) {
  if (this.status === 'pending' || this.status === 'accepted') {
    this.activeKey = `${this.userId}:${this.companionId}:${this.date}:${this.time}`;
  } else {
    this.activeKey = undefined;
  }
  return next();
});

bookingSchema.index({ userId: 1, companionId: 1, date: 1, time: 1 });
bookingSchema.index({ companionId: 1, status: 1, date: 1 });

bookingSchema.statics.ACTIVITIES = ACTIVITIES;
bookingSchema.statics.STATUSES = BOOKING_STATUSES;

const Booking = mongoose.model('Booking', bookingSchema);
export default Booking;
