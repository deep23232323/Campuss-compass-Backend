import express from 'express';
import { body, validationResult } from 'express-validator';
import Timetable from '../models/Timetable.js';
import Teacher from '../models/Teacher.js';
import Room from '../models/Room.js';
import { auth, adminAuth } from '../middleware/auth.js';

const router = express.Router();

// Get timetable
router.get('/', async (req, res) => {
  try {
    const { 
      day, 
      department, 
      semester, 
      teacher, 
      room,
      academicYear,
      search 
    } = req.query;
    
    let query = { isActive: true };
    
    if (day && day !== 'all') {
      query.day = day;
    }
    
    if (department && department !== 'all') {
      query.department = department;
    }
    
    if (semester && semester !== 'all') {
      query.semester = semester;
    }
    
    if (teacher) {
      query.teacher = teacher;
    }
    
    if (room) {
      query.room = room;
    }
    
    if (academicYear) {
      query.academicYear = academicYear;
    } else {
      // Default to current academic year
      const currentYear = new Date().getFullYear();
      query.academicYear = `${currentYear}-${currentYear + 1}`;
    }
    
    let timetableQuery = Timetable.find(query)
      .populate('teacher', 'name designation')
      .populate('room', 'name code block')
      .select('-__v')
      .sort({ day: 1, 'timeSlot.start': 1 });
    
    if (search) {
      const searchRegex = new RegExp(search, 'i');
      timetableQuery = timetableQuery.where({
        $or: [
          { 'subject.name': searchRegex },
          { 'subject.code': searchRegex }
        ]
      });
    }
    
    const timetable = await timetableQuery;
    
    res.json(timetable);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching timetable', error: error.message });
  }
});

// Get timetable by day
router.get('/day/:day', async (req, res) => {
  try {
    const { day } = req.params;
    const { department, semester } = req.query;
    
    let query = { 
      day: day,
      isActive: true 
    };
    
    if (department && department !== 'all') {
      query.department = department;
    }
    
    if (semester && semester !== 'all') {
      query.semester = semester;
    }
    
    const timetable = await Timetable.find(query)
      .populate('teacher', 'name designation availability')
      .populate('room', 'name code block availability')
      .select('-__v')
      .sort({ 'timeSlot.start': 1 });
    
    res.json(timetable);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching day timetable', error: error.message });
  }
});

// Get teacher's timetable
router.get('/teacher/:teacherId', async (req, res) => {
  try {
    const { teacherId } = req.params;
    const { day } = req.query;
    
    let query = { 
      teacher: teacherId,
      isActive: true 
    };
    
    if (day) {
      query.day = day;
    }
    
    const timetable = await Timetable.find(query)
      .populate('room', 'name code block')
      .select('-__v')
      .sort({ day: 1, 'timeSlot.start': 1 });
    
    res.json(timetable);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching teacher timetable', error: error.message });
  }
});

// Get room's timetable
router.get('/room/:roomId', async (req, res) => {
  try {
    const { roomId } = req.params;
    const { day } = req.query;
    
    let query = { 
      room: roomId,
      isActive: true 
    };
    
    if (day) {
      query.day = day;
    }
    
    const timetable = await Timetable.find(query)
      .populate('teacher', 'name designation')
      .select('-__v')
      .sort({ day: 1, 'timeSlot.start': 1 });
    
    res.json(timetable);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching room timetable', error: error.message });
  }
});

// Create timetable entry (Admin only)
router.post('/', 
  adminAuth,
  [
    body('day').isIn(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']).withMessage('Valid day is required'),
    body('timeSlot.start').notEmpty().withMessage('Start time is required'),
    body('timeSlot.end').notEmpty().withMessage('End time is required'),
    body('subject.name').trim().notEmpty().withMessage('Subject name is required'),
    body('subject.code').trim().notEmpty().withMessage('Subject code is required'),
    body('teacher').isMongoId().withMessage('Valid teacher ID is required'),
    body('room').isMongoId().withMessage('Valid room ID is required'),
    body('department').isIn(['Engineering', 'Management', 'Pharma', 'Hotel Management']).withMessage('Valid department is required'),
    body('semester').isIn(['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th']).withMessage('Valid semester is required'),
    body('academicYear').notEmpty().withMessage('Academic year is required')
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }
      
      // Check if teacher exists
      const teacher = await Teacher.findById(req.body.teacher);
      if (!teacher) {
        return res.status(400).json({ message: 'Teacher not found' });
      }
      
      // Check if room exists
      const room = await Room.findById(req.body.room);
      if (!room) {
        return res.status(400).json({ message: 'Room not found' });
      }
      
      const timetableEntry = new Timetable(req.body);
      await timetableEntry.save();
      
      await timetableEntry.populate('teacher', 'name designation');
      await timetableEntry.populate('room', 'name code block');
      
      res.status(201).json({ message: 'Timetable entry created successfully', timetableEntry });
    } catch (error) {
      if (error.code === 11000) {
        return res.status(400).json({ message: 'Time slot conflict detected' });
      }
      res.status(500).json({ message: 'Error creating timetable entry', error: error.message });
    }
  }
);

// Update timetable entry (Admin only)
router.put('/:id', 
  adminAuth,
  [
    body('day').optional().isIn(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']).withMessage('Valid day is required'),
    body('timeSlot.start').optional().notEmpty().withMessage('Start time cannot be empty'),
    body('timeSlot.end').optional().notEmpty().withMessage('End time cannot be empty'),
    body('subject.name').optional().trim().notEmpty().withMessage('Subject name cannot be empty'),
    body('subject.code').optional().trim().notEmpty().withMessage('Subject code cannot be empty'),
    body('teacher').optional().isMongoId().withMessage('Valid teacher ID is required'),
    body('room').optional().isMongoId().withMessage('Valid room ID is required'),
    body('department').optional().isIn(['Engineering', 'Management', 'Pharma', 'Hotel Management']).withMessage('Valid department is required'),
    body('semester').optional().isIn(['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th']).withMessage('Valid semester is required')
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }
      
      const timetableEntry = await Timetable.findByIdAndUpdate(
        req.params.id,
        req.body,
        { new: true, runValidators: true }
      )
      .populate('teacher', 'name designation')
      .populate('room', 'name code block');
      
      if (!timetableEntry) {
        return res.status(404).json({ message: 'Timetable entry not found' });
      }
      
      res.json({ message: 'Timetable entry updated successfully', timetableEntry });
    } catch (error) {
      if (error.code === 11000) {
        return res.status(400).json({ message: 'Time slot conflict detected' });
      }
      res.status(500).json({ message: 'Error updating timetable entry', error: error.message });
    }
  }
);

// Delete timetable entry (Admin only)
router.delete('/:id', adminAuth, async (req, res) => {
  try {
    const timetableEntry = await Timetable.findByIdAndUpdate(
      req.params.id,
      { isActive: false },
      { new: true }
    );
    
    if (!timetableEntry) {
      return res.status(404).json({ message: 'Timetable entry not found' });
    }
    
    res.json({ message: 'Timetable entry deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error deleting timetable entry', error: error.message });
  }
});

// Find teacher's current location
router.get('/teacher/:teacherId/location', async (req, res) => {
  try {
    const { teacherId } = req.params;
    const currentTime = new Date();
    const currentDay = currentTime.toLocaleDateString('en-US', { weekday: 'long' });
    const currentHour = currentTime.getHours();
    const currentMinute = currentTime.getMinutes();
    const currentTimeString = `${currentHour.toString().padStart(2, '0')}:${currentMinute.toString().padStart(2, '0')}`;
    
    // Find current class
    const currentClass = await Timetable.findOne({
      teacher: teacherId,
      day: currentDay,
      isActive: true,
      $expr: {
        $and: [
          { $lte: [{ $dateFromString: { dateString: '$timeSlot.start' } }, { $dateFromString: { dateString: currentTimeString } }] },
          { $gte: [{ $dateFromString: { dateString: '$timeSlot.end' } }, { $dateFromString: { dateString: currentTimeString } }] }
        ]
      }
    })
    .populate('room', 'name code block')
    .populate('teacher', 'name office');
    
    if (currentClass) {
      return res.json({
        status: 'In Class',
        location: currentClass.room.code,
        subject: currentClass.subject.name,
        timeSlot: currentClass.timeSlot,
        room: currentClass.room
      });
    }
    
    // Find next class
    const nextClass = await Timetable.findOne({
      teacher: teacherId,
      day: currentDay,
      isActive: true,
      'timeSlot.start': { $gt: currentTimeString }
    })
    .populate('room', 'name code block')
    .sort({ 'timeSlot.start': 1 });
    
    const teacher = await Teacher.findById(teacherId).select('office availability');
    
    res.json({
      status: teacher?.availability?.status || 'Available',
      location: teacher?.office?.roomCode || 'Office',
      nextClass: nextClass ? {
        subject: nextClass.subject.name,
        timeSlot: nextClass.timeSlot,
        room: nextClass.room
      } : null
    });
  } catch (error) {
    res.status(500).json({ message: 'Error finding teacher location', error: error.message });
  }
});

// Get timetable conflicts
router.get('/conflicts/check', adminAuth, async (req, res) => {
  try {
    const { academicYear } = req.query;
    
    let query = { isActive: true };
    if (academicYear) {
      query.academicYear = academicYear;
    }
    
    // Find room conflicts
    const roomConflicts = await Timetable.aggregate([
      { $match: query },
      {
        $group: {
          _id: {
            day: '$day',
            timeSlot: '$timeSlot',
            room: '$room'
          },
          count: { $sum: 1 },
          entries: { $push: '$$ROOT' }
        }
      },
      { $match: { count: { $gt: 1 } } }
    ]);
    
    // Find teacher conflicts
    const teacherConflicts = await Timetable.aggregate([
      { $match: query },
      {
        $group: {
          _id: {
            day: '$day',
            timeSlot: '$timeSlot',
            teacher: '$teacher'
          },
          count: { $sum: 1 },
          entries: { $push: '$$ROOT' }
        }
      },
      { $match: { count: { $gt: 1 } } }
    ]);
    
    res.json({
      roomConflicts,
      teacherConflicts,
      totalConflicts: roomConflicts.length + teacherConflicts.length
    });
  } catch (error) {
    res.status(500).json({ message: 'Error checking conflicts', error: error.message });
  }
});

export default router;