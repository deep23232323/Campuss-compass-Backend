import mongoose from 'mongoose';

const timetableSchema = new mongoose.Schema({
  day: {
    type: String,
    enum: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
    required: true
  },
  timeSlot: {
    start: {
      type: String,
      required: true
    },
    end: {
      type: String,
      required: true
    }
  },
  subject: {
    name: {
      type: String,
      required: true
    },
    code: {
      type: String,
      required: true
    }
  },
  teacher: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Teacher',
    required: true
  },
  room: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Room',
    required: true
  },
  department: {
    type: String,
    enum: ['Engineering', 'Management', 'Pharma', 'Hotel Management'],
    required: true
  },
  semester: {
    type: String,
    enum: ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'],
    required: true
  },
  section: {
    type: String,
    default: 'A'
  },
  type: {
    type: String,
    enum: ['lecture', 'practical', 'tutorial', 'lab'],
    default: 'lecture'
  },
  isActive: {
    type: Boolean,
    default: true
  },
  academicYear: {
    type: String,
    required: true
  }
}, {
  timestamps: true
});

// Compound index to prevent scheduling conflicts
timetableSchema.index({ 
  day: 1, 
  'timeSlot.start': 1, 
  'timeSlot.end': 1, 
  room: 1 
}, { unique: true });

timetableSchema.index({ 
  day: 1, 
  'timeSlot.start': 1, 
  'timeSlot.end': 1, 
  teacher: 1 
}, { unique: true });

export default mongoose.model('Timetable', timetableSchema);