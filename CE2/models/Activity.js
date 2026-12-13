import mongoose from 'mongoose';

const activitySchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    id: {
      type: String,
      required: true,
      index: true
    },
    text: {
      type: String,
      required: [true, 'Activity description is required'],
      trim: true
    },
    type: {
      type: String,
      enum: ['info', 'move', 'unlock', 'blocked', 'add', 'edit', 'delete', 'system'],
      default: 'info'
    },
    timestamp: {
      type: String,
      default: () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    }
  },
  {
    timestamps: true,
    toJSON: {
      transform: (doc, ret) => {
        delete ret.__v;
        return ret;
      }
    }
  }
);

activitySchema.index({ userId: 1, id: 1 }, { unique: true });

const Activity = mongoose.model('Activity', activitySchema);

export default Activity;
