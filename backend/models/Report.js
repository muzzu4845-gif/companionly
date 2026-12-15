import mongoose from 'mongoose';

export const REPORT_REASONS = [
  'Inappropriate behaviour',
  'Sexual content or solicitation',
  'Fake profile or impersonation',
  'Harassment or abuse',
  'Spam or scam',
  'Underage user',
  'Other',
];

const reportSchema = new mongoose.Schema(
  {
    reporterId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    reportedUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    reason: { type: String, enum: REPORT_REASONS, required: true },
    description: { type: String, default: '', maxlength: 1000 },
    status: { type: String, enum: ['pending', 'reviewed', 'resolved', 'dismissed'], default: 'pending', index: true },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    resolutionNote: { type: String, default: '', maxlength: 500 },
  },
  { timestamps: true }
);

reportSchema.statics.REASONS = REPORT_REASONS;
const Report = mongoose.model('Report', reportSchema);
export default Report;
