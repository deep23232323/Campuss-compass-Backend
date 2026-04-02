import express from 'express';
import { body, validationResult } from 'express-validator';
import Teacher from '../models/Teacher.js';
import { auth, adminAuth } from '../middleware/auth.js';

const router = express.Router();

// Get all teachers
router.get('/', async (req, res) => {
  try {
    const { department, search, page = 1, limit = 10 } = req.query;
    
    let query = { isActive: true };
    
    if (department && department !== 'all') {
      query.department = department;
    }
    
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { designation: { $regex: search, $options: 'i' } },
        { expertise: { $in: [new RegExp(search, 'i')] } }
      ];
    }
    
    const teachers = await Teacher.find(query)
      .select('-__v')
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .sort({ name: 1 });
    
    const total = await Teacher.countDocuments(query);
    
    res.json({
      teachers,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total
    });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching teachers', error: error.message });
  }
});

// Get teacher by ID
router.get('/:id', async (req, res) => {
  try {
    const teacher = await Teacher.findById(req.params.id).select('-__v');
    
    if (!teacher) {
      return res.status(404).json({ message: 'Teacher not found' });
    }
    
    res.json(teacher);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching teacher', error: error.message });
  }
});

// Create new teacher (Admin only)
router.post('/', 
  adminAuth,
  [
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('email').isEmail().withMessage('Valid email is required'),
    body('phone').notEmpty().withMessage('Phone is required'),
    body('employeeId').notEmpty().withMessage('Employee ID is required'),
    body('designation').notEmpty().withMessage('Designation is required'),
    body('department').isIn(['Engineering', 'Management', 'Pharma', 'Hotel Management']).withMessage('Valid department is required'),
    body('office.roomCode').notEmpty().withMessage('Office room code is required'),
    body('office.block').notEmpty().withMessage('Office block is required'),
    body('office.floor').isInt({ min: 1 }).withMessage('Valid floor number is required')
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }
      
      const teacher = new Teacher(req.body);
      await teacher.save();
      
      res.status(201).json({ message: 'Teacher created successfully', teacher });
    } catch (error) {
      if (error.code === 11000) {
        return res.status(400).json({ message: 'Email or Employee ID already exists' });
      }
      res.status(500).json({ message: 'Error creating teacher', error: error.message });
    }
  }
);

// Update teacher (Admin only)
router.put('/:id', 
  adminAuth,
  [
    body('name').optional().trim().notEmpty().withMessage('Name cannot be empty'),
    body('email').optional().isEmail().withMessage('Valid email is required'),
    body('phone').optional().notEmpty().withMessage('Phone cannot be empty'),
    body('employeeId').optional().notEmpty().withMessage('Employee ID cannot be empty'),
    body('designation').optional().notEmpty().withMessage('Designation cannot be empty'),
    body('department')
      .optional()
      .isIn(['Engineering', 'Management', 'Pharma', 'Hotel Management'])
      .withMessage('Valid department is required'),
    body('office.roomCode').optional().notEmpty().withMessage('Office room code cannot be empty'),
    body('office.block').optional().notEmpty().withMessage('Office block cannot be empty'),
    body('office.floor')
      .optional()
      .isInt({ min: 1 })
      .withMessage('Valid floor number is required'),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const teacher = await Teacher.findByIdAndUpdate(
        req.params.id,
        req.body,
        { new: true, runValidators: true }
      );

      if (!teacher) {
        return res.status(404).json({ message: 'Teacher not found' });
      }

      res.json({ message: 'Teacher updated successfully', teacher });
    } catch (error) {
      res.status(500).json({ message: 'Error updating teacher', error: error.message });
    }
  }
);


// Update teacher availability
router.patch('/:id/availability', 
  auth,
  async (req, res) => {
    try {
      const { status, currentLocation, nextClass } = req.body;
      
      const teacher = await Teacher.findByIdAndUpdate(
        req.params.id,
        { 
          'availability.status': status,
          'availability.currentLocation': currentLocation,
          'availability.nextClass': nextClass
        },
        { new: true }
      );
      
      if (!teacher) {
        return res.status(404).json({ message: 'Teacher not found' });
      }
      
      res.json({ message: 'Availability updated successfully', teacher });
    } catch (error) {
      res.status(500).json({ message: 'Error updating availability', error: error.message });
    }
  }
);

// Delete teacher (Admin only)
router.delete('/:id', adminAuth, async (req, res) => {
  try {
    const teacher = await Teacher.findByIdAndUpdate(
      req.params.id,
      { isActive: false },
      { new: true }
    );
    
    if (!teacher) {
      return res.status(404).json({ message: 'Teacher not found' });
    }
    
    res.json({ message: 'Teacher deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error deleting teacher', error: error.message });
  }
});

// Find teacher location
router.get('/:id/location', async (req, res) => {
  try {
    const teacher = await Teacher.findById(req.params.id).select('availability office');
    
    if (!teacher) {
      return res.status(404).json({ message: 'Teacher not found' });
    }
    
    res.json({
      currentLocation: teacher.availability.currentLocation || teacher.office.roomCode,
      status: teacher.availability.status,
      office: teacher.office,
      nextClass: teacher.availability.nextClass
    });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching teacher location', error: error.message });
  }
});

export default router;