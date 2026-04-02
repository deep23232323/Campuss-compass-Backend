import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true
    },

    password: {
      type: String,
      required: true,
      minlength: 6
    },

    role: {
      type: String,
      enum: ["student", "staff", "admin"],
      default: "student",
      required: true
    },

    // STUDENT FIELDS
    studentId: {
      type: String,
      unique: true,
      sparse: true
    },

    semester: {
  type: String,
  enum: ["1", "2", "3", "4", "5", "6", "7", "8"],
  required: function () {
    return this.role === "student";
  }
},


    // COMMON
    department: {
      type: String,
      enum: [
        "Engineering",
        "Management",
        "Pharma",
        "Hotel Management",
        "Administration"
      ]
    },

    // STAFF
    phone: {
      type: String,
      trim: true
    },

    // ADMIN
    adminCode: {
      type: String
    },

    avatar: {
      type: String,
      default: ""
    },

    isActive: {
      type: Boolean,
      default: true
    },

    lastLogin: {
      type: Date
    },

    preferences: {
      notifications: {
        type: Boolean,
        default: true
      },
      theme: {
        type: String,
        enum: ["light", "dark"],
        default: "light"
      }
    }
  },
  { timestamps: true }
);


// Hash password before saving
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  
  try {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// Compare password method
userSchema.methods.comparePassword = async function(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

export default mongoose.model('User', userSchema);