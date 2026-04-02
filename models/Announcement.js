import mongoose from 'mongoose';

const announcementSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true
  },
  content: {
    type: String,
    required: true
  },
  author: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  department: {
    type: String,
    enum: ['All', 'Engineering', 'Management', 'Pharma', 'Hotel Management'],
    default: 'All'
  },
  targetAudience: {
    type: String,
    enum: ['All', 'Students', 'Staff', 'Faculty'],
    default: 'All'
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high', 'urgent'],
    default: 'medium'
  },
  type: {
    type: String,
    enum: ['general', 'academic', 'event', 'emergency', 'maintenance'],
    default: 'general'
  },
  expiryDate: {
    type: Date
  },
  attachments: [{
    filename: String,
    url: String,
    size: Number
  }],
  views: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    viewedAt: {
      type: Date,
      default: Date.now
    }
  }],
  isActive: {
    type: Boolean,
    default: true
  },
  isPinned: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

export default mongoose.model('Announcement', announcementSchema);