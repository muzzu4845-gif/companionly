import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema(
  {
    senderId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    receiverId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    message: { type: String, required: true, trim: true, maxlength: 2000 },
    readStatus: { type: Boolean, default: false },
    conversationKey: { type: String, required: true, index: true },
  },
  { timestamps: true }
);

messageSchema.pre('validate', function setKey(next) {
  if (this.senderId && this.receiverId) {
    const ids = [String(this.senderId), String(this.receiverId)].sort();
    this.conversationKey = ids.join(':');
  }
  next();
});

messageSchema.index({ conversationKey: 1, createdAt: -1 });

const Message = mongoose.model('Message', messageSchema);
export default Message;
