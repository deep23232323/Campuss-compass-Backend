import mongoose from 'mongoose';

const blockSchema = new mongoose.Schema({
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
  description: {
    type: String,
    required: true
  },
  coordinates: {
    x: {
      type: Number,
      required: true
    },
    y: {
      type: Number,
      required: true
    },
    width: {
      type: Number,
      required: true
    },
    height: {
      type: Number,
      required: true
    }
  },
  floors: {
    type: Number,
    required: true,
    min: 1
  },
  totalRooms: {
    type: Number,
    required: true
  },
  facilities: [{
    type: String,
    trim: true
  }],
  departments: [{
    type: String,
    enum: ['Engineering', 'Management', 'Pharma', 'Hotel Management']
  }],
  color: {
    type: String,
    required: true,
    default: '#3B82F6'
  },
  images: [{
    type: String
  }],
  entrances: [{
    name: String,
    coordinates: {
      x: Number,
      y: Number
    }
  }],
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

export default mongoose.model('Block', blockSchema);