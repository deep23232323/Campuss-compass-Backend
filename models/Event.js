import mongoose from 'mongoose';

const eventSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    required: true
  },
  date: {
    type: Date,
    required: true
  },
  time: {
    start: {
      type: String,
      required: true
    },
    end: {
      type: String,
      required: true
    }
  },
  location: {
    type: String,
    required: true
  },
  category: {
    type: String,
    enum: ['Festival', 'Workshop', 'Sports', 'Cultural', 'Educational', 'Social', 'Academic'],
    required: true
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high'],
    default: 'medium'
  },
  organizer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  department: {
    type: String,
    enum: ['All', 'Engineering', 'Management', 'Pharma', 'Hotel Management'],
    default: 'All'
  },
  maxAttendees: {
    type: Number,
    default: 0
  },
  registeredAttendees: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    registeredAt: {
      type: Date,
      default: Date.now
    }
  }],
  images: [{
    type: String
  }],
  requirements: [{
    type: String
  }],
  contact: {
    name: String,
    phone: String,
    email: String
  },
  status: {
    type: String,
    enum: ['draft', 'published', 'ongoing', 'completed', 'cancelled'],
    default: 'draft'
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

export default mongoose.model('Event', eventSchema);