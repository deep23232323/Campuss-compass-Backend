import express from 'express';
import { body, validationResult } from 'express-validator';
import Staff from '../models/Staff.js';
import { auth, adminAuth } from '../middleware/auth.js';

const router = express.Router();

// Get all staff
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
        { responsibility: { $regex: search, $options: 'i' } }
      ];
    }
    
    const staff = await Staff.find(query)
      .select('-__v')
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .sort({ name: 1 });
    
    const total = await Staff.countDocuments(query);
    
    res.json({
      staff,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total
    });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching staff', error: error.message });
  }
});

// Get staff by ID
router.get('/:id', async (req, res) => {
  try {
    const staff = await Staff.findById(req.params.id).select('-__v');
    
    if (!staff) {
      return res.status(404).json({ message: 'Staff member not found' });
    }
    
    res.json(staff);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching staff member', error: error.message });
  }
});

// Create new staff (Admin only)
router.post('/', 
  adminAuth,
  [
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('email').isEmail().withMessage('Valid email is required'),
    body('phone').notEmpty().withMessage('Phone is required'),
    body('employeeId').notEmpty().withMessage('Employee ID is required'),
    body('designation').notEmpty().withMessage('Designation is required'),
    body('department').isIn(['Administration', 'Library', 'IT Support', 'Maintenance', 'Security', 'Placement', 'Accounts']).withMessage('Valid department is required'),
    body('office.roomCode').notEmpty().withMessage('Office room code is required'),
    body('office.block').notEmpty().withMessage('Office block is required'),
    body('office.floor').isInt({ min: 1 }).withMessage('Valid floor number is required'),
    body('responsibility').notEmpty().withMessage('Responsibility is required')
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }
      
      const staff = new Staff(req.body);
      await staff.save();
      
      res.status(201).json({ message: 'Staff member created successfully', staff });
    } catch (error) {
      if (error.code === 11000) {
        return res.status(400).json({ message: 'Email or Employee ID already exists' });
      }
      res.status(500).json({ message: 'Error creating staff member', error: error.message });
    }
  }
);

// Update staff (Admin only)
router.put('/:id', adminAuth, async (req, res) => {
  try {
    const staff = await Staff.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    
    if (!staff) {
      return res.status(404).json({ message: 'Staff member not found' });
    }
    
    res.json({ message: 'Staff member updated successfully', staff });
  } catch (error) {
    res.status(500).json({ message: 'Error updating staff member', error: error.message });
  }
});

// Delete staff (Admin only)
router.delete('/:id', adminAuth, async (req, res) => {
  try {
    const staff = await Staff.findByIdAndUpdate(
      req.params.id,
      { isActive: false },
      { new: true }
    );
    
    if (!staff) {
      return res.status(404).json({ message: 'Staff member not found' });
    }
    
    res.json({ message: 'Staff member deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error deleting staff member', error: error.message });
  }
});

export default router;