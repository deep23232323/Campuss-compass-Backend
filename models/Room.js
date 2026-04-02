import mongoose from 'mongoose';

const roomSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  code: {
    type: String,
    required: true,
    unique: true,
    uppercase: true
  },
  block: {
    type: String,
    enum: ['Engineering', 'Management', 'Pharma', 'Hotel Management'],
    required: true
  },
  floor: {
    type: Number,
    required: true
  },
  capacity: {
    type: Number,
    required: true
  },
  type: {
    type: String,
    enum: ['Classroom', 'Laboratory', 'Conference', 'Auditorium', 'Office', 'Library', 'Cafeteria', 'Other'],
    required: true
  },
  facilities: [{
    type: String,
    trim: true
  }],
  coordinates: {
    x: {
      type: Number,
      required: true
    },
    y: {
      type: Number,
      required: true
    }
  },
  availability: {
    status: {
      type: String,
      enum: ['Available', 'Occupied', 'Maintenance', 'Reserved'],
      default: 'Available'
    },
    currentClass: {
      subject: String,
      teacher: String,
      startTime: String,
      endTime: String
    },
    nextClass: {
      subject: String,
      teacher: String,
      startTime: String,
      endTime: String
    }
  },
  images: [{
    type: String
  }],
  description: {
    type: String,
    trim: true
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

export default mongoose.model('Room', roomSchema);