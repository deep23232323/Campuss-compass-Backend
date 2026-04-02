import express from 'express';
import { body, validationResult } from 'express-validator';
import Room from '../models/Room.js';
import { auth, adminAuth } from '../middleware/auth.js';

const router = express.Router();

// Get all rooms
router.get('/', async (req, res) => {
  try {
    const { block, type, availability, search, page = 1, limit = 20 } = req.query;
    
    let query = { isActive: true };
    
    if (block && block !== 'all') {
      query.block = block;
    }
    
    if (type && type !== 'all') {
      query.type = type;
    }
    
    if (availability && availability !== 'all') {
      query['availability.status'] = availability;
    }
    
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { code: { $regex: search, $options: 'i' } }
      ];
    }
    
    const rooms = await Room.find(query)
      .select('-__v')
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .sort({ block: 1, floor: 1, code: 1 });
    
    const total = await Room.countDocuments(query);
    
    res.json({
      rooms,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total
    });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching rooms', error: error.message });
  }
});

// Get room by ID
router.get('/:id', async (req, res) => {
  try {
    const room = await Room.findById(req.params.id).select('-__v');
    
    if (!room) {
      return res.status(404).json({ message: 'Room not found' });
    }
    
    res.json(room);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching room', error: error.message });
  }
});

// Create new room (Admin only)
router.post('/', 
  adminAuth,
  [
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('code').trim().notEmpty().withMessage('Room code is required'),
    body('block').isIn(['Engineering', 'Management', 'Pharma', 'Hotel Management']).withMessage('Valid block is required'),
    body('floor').isInt({ min: 1 }).withMessage('Valid floor number is required'),
    body('capacity').isInt({ min: 1 }).withMessage('Valid capacity is required'),
    body('type').isIn(['Classroom', 'Laboratory', 'Conference', 'Auditorium', 'Office', 'Library', 'Cafeteria', 'Other']).withMessage('Valid type is required'),
    body('coordinates.x').isNumeric().withMessage('Valid X coordinate is required'),
    body('coordinates.y').isNumeric().withMessage('Valid Y coordinate is required')
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }
      
      const room = new Room(req.body);
      await room.save();
      
      res.status(201).json({ message: 'Room created successfully', room });
    } catch (error) {
      if (error.code === 11000) {
        return res.status(400).json({ message: 'Room code already exists' });
      }
      res.status(500).json({ message: 'Error creating room', error: error.message });
    }
  }
);

// Update room (Admin only)
router.put('/:id', adminAuth, async (req, res) => {
  try {
    const room = await Room.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    
    if (!room) {
      return res.status(404).json({ message: 'Room not found' });
    }
    
    res.json({ message: 'Room updated successfully', room });
  } catch (error) {
    res.status(500).json({ message: 'Error updating room', error: error.message });
  }
});

// Update room availability
router.patch('/:id/availability', auth, async (req, res) => {
  try {
    const { status, currentClass, nextClass } = req.body;
    
    const room = await Room.findByIdAndUpdate(
      req.params.id,
      { 
        'availability.status': status,
        'availability.currentClass': currentClass,
        'availability.nextClass': nextClass
      },
      { new: true }
    );
    
    if (!room) {
      return res.status(404).json({ message: 'Room not found' });
    }
    
    res.json({ message: 'Room availability updated successfully', room });
  } catch (error) {
    res.status(500).json({ message: 'Error updating room availability', error: error.message });
  }
});

// Delete room (Admin only)
router.delete('/:id', adminAuth, async (req, res) => {
  try {
    const room = await Room.findByIdAndUpdate(
      req.params.id,
      { isActive: false },
      { new: true }
    );
    
    if (!room) {
      return res.status(404).json({ message: 'Room not found' });
    }
    
    res.json({ message: 'Room deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error deleting room', error: error.message });
  }
});

export default router;