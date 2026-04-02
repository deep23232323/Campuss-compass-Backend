import mongoose from 'mongoose';

const teacherSchema = new mongoose.Schema({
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
    enum: ['Engineering', 'Management', 'Pharma', 'Hotel Management'],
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
  expertise: [{
    type: String,
    trim: true
  }],
  subjects: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Subject'
  }],
  availability: {
    status: {
      type: String,
      enum: ['Available', 'In Class', 'In Meeting', 'Unavailable'],
      default: 'Available'
    },
    currentLocation: {
      type: String,
      default: ''
    },
    nextClass: {
      time: String,
      subject: String,
      room: String
    }
  },
  image: {
    type: String,
    default: ''
  },
  qualifications: [{
    degree: String,
    institution: String,
    year: Number
  }],
  experience: {
    type: Number,
    default: 0
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

export default mongoose.model('Teacher', teacherSchema);