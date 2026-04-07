dotenv.config();
import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from 'dotenv';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import multer from "multer";
import fs from "fs";
import path from "path";
import xlsx from "xlsx";
import { fileURLToPath } from "url";
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import User from './models/User.js';

const rawTimetableSchema = new mongoose.Schema({
  data: { type: Array, required: true },
  uploadedAt: { type: Date, default: Date.now }
});
const RawTimetable = mongoose.model('RawTimetable', rawTimetableSchema);

// Import routes
import authRoutes from './routes/auth.js';
import userRoutes from './routes/users.js';
import teacherRoutes from './routes/teachers.js';
import staffRoutes from './routes/staff.js';
import roomRoutes from './routes/rooms.js';
import timetableRoutes from './routes/timetable.js';
import eventRoutes from './routes/events.js';
import announcementRoutes from './routes/announcements.js';
import blockRoutes from './routes/blocks.js';
import navigationRoutes from './routes/navigation.js';



const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5000;

// Security middleware
app.use(helmet());

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100 // limit each IP to 100 requests per windowMs
});
app.use(limiter);

// CORS configuration
const allowedOrigins = [
  process.env.FRONTEND_URL ? process.env.FRONTEND_URL.replace(/\/$/, "") : "http://localhost:5173",
  "https://yourdomain.com"
];

app.use(cors({
  origin: allowedOrigins,
  credentials: true
}));

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Connect to MongoDB
mongoose.connect(process.env.MONGODB_URI)
  .then(() => console.log('Connected to MongoDB'))
  .catch((error) => console.error('MongoDB connection error:', error));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/teachers', teacherRoutes);
app.use('/api/staff', staffRoutes);
app.use('/api/rooms', roomRoutes);
app.use('/api/timetable', timetableRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/announcements', announcementRoutes);
app.use('/api/blocks', blockRoutes);
app.use('/api/navigation', navigationRoutes);


// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ 
    message: 'Something went wrong!', 
    error: process.env.NODE_ENV === 'development' ? err.message : {}
  });
});

const UPLOADS_FOLDER = path.join(__dirname, "../uploads");

// make sure folder exists
if (!fs.existsSync(UPLOADS_FOLDER)) {
  fs.mkdirSync(UPLOADS_FOLDER, { recursive: true });
}

// configure multer (store with original filename)
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, UPLOADS_FOLDER);
  },
  filename: (req, file, cb) => {
    cb(null, "timetable.xlsx"); // always save as this name
  }
});

const upload = multer({ storage });

app.post("/upload-timetable", upload.single("file"), async (req, res) => {
  const filePath = path.join(UPLOADS_FOLDER, "timetable.xlsx");
  if (!fs.existsSync(filePath)) {
    return res.status(400).json({ error: "No file uploaded" });
  }

  try {
    const workbook = xlsx.readFile(filePath);
    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];

    const rawData = xlsx.utils.sheet_to_json(sheet, { defval: "" });

    let currentDay = "";
    const cleaned = [];
    
    const firstRowKeys = rawData.length > 0 ? Object.keys(rawData[0]) : [];
    const firstKey = firstRowKeys.length > 0 ? firstRowKeys[0] : "f";

    for (const row of rawData) {
      const newRow = {};
      
      for (let key in row) {
        let newKey = key.replace(/\r?\n/g, " ").trim();
        
        // Standardize the day column key to "DAY"
        if (key === firstKey || newKey.toLowerCase() === "f" || newKey.toLowerCase() === "day") {
          newKey = "DAY";
        }

        if (!newKey.startsWith("__EMPTY")) {
          newRow[newKey] = row[key];
        }
      }

      // Forward fill the DAY string for merged cells
      if (newRow["DAY"] && typeof newRow["DAY"] === "string" && newRow["DAY"].trim() !== "") {
        currentDay = newRow["DAY"].trim().toUpperCase();
        newRow["DAY"] = currentDay;
      } else {
        newRow["DAY"] = currentDay;
      }

      // Skip the generic header row if it slipped into data
      if (newRow["Class"] && newRow["Class"].toString().trim().toUpperCase() === "CLASS") {
        continue;
      }

      cleaned.push(newRow); 
    }

    // Save to DB
    await RawTimetable.deleteMany({}); // clear previous
    await RawTimetable.create({ data: cleaned });

    // clean up the file
    fs.unlinkSync(filePath);

    res.json({ message: "Timetable uploaded and saved successfully!" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to process timetable" });
  }
});

app.get("/timetable", async (req, res) => {
  try {
    const doc = await RawTimetable.findOne().sort({ uploadedAt: -1 });
    if (!doc) {
      return res.status(404).json({ error: "No timetable uploaded yet" });
    }
    res.json(doc.data);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch timetable" });
  }
});



// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});