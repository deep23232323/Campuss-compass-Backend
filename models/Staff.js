import mongoose from 'mongoose';

const staffSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true
  },
  phone: {
    type: String,
    required: true
  },
  employeeId: {
    type: String,
    required: true,
    unique: true
  },
  designation: {
    type: String,
    required: true
  },
  department: {
    type: String,
    enum: ['Administration', 'Library', 'IT Support', 'Maintenance', 'Security', 'Placement', 'Accounts'],
    required: true
  },
  office: {
    roomCode: {
      type: String,
      required: true
    },
    block: {
      type: String,
      required: true
    },
    floor: {
      type: Number,
      required: true
    }
  },
  responsibility: {
    type: String,
    required: true
  },
  availability: {
    status: {
      type: String,
      enum: ['Available', 'In Meeting', 'On Leave', 'Busy'],
      default: 'Available'
    },
    workingHours: {
      start: String,
      end: String
    }
  },
  image: {
    type: String,
    default: ''
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

export default mongoose.model('Staff', staffSchema);