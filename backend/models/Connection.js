import mongoose from 'mongoose';

/**
 * A connection request is the opt-in step that unlocks chat between a member
 * and a companion before any booking exists.
 */
const connectionSchema = new mongoose.Schema(
  {
    requesterId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    companionId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    message: { type: String, default: '', maxlength: 500 },
    status: { type: String, enum: ['pending', 'accepted', 'declined'], default: 'pending', index: true },
  },
  { timestamps: true }
);

connectionSchema.index({ requesterId: 1, companionId: 1 }, { unique: true });

const Connection = mongoose.model('Connection', connectionSchema);
export default Connection;
