import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema(
  {
    roomId: {
      type: String,
      required: true,
      match: /^[a-z0-9-]{1,40}$/,
    },
    senderUid: {
      type: String,
      required: true,
      maxlength: 128,
    },
    senderName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 60,
    },
    role: {
      type: String,
      enum: ['user', 'agent'],
      default: 'user',
    },
    text: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 1000,
    },
  },
  { timestamps: true },
);

export const Message = mongoose.model('Message', messageSchema);