import express from 'express';
import { body, validationResult } from 'express-validator';
import Block from '../models/Block.js';
import { auth, adminAuth } from '../middleware/auth.js';

const router = express.Router();

// Get all blocks
router.get('/', async (req, res) => {
  try {
    const blocks = await Block.find({ isActive: true })
      .select('-__v')
      .sort({ name: 1 });
    
    res.json(blocks);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching blocks', error: error.message });
  }
});

// Get block by ID
router.get('/:id', async (req, res) => {
  try {
    const block = await Block.findById(req.params.id).select('-__v');
    
    if (!block) {
      return res.status(404).json({ message: 'Block not found' });
    }
    
    res.json(block);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching block', error: error.message });
  }
});

// Create new block (Admin only)
router.post('/', 
  adminAuth,
  [
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('code').trim().notEmpty().withMessage('Block code is required'),
    body('description').trim().notEmpty().withMessage('Description is required'),
    body('coordinates.x').isNumeric().withMessage('Valid X coordinate is required'),
    body('coordinates.y').isNumeric().withMessage('Valid Y coordinate is required'),
    body('coordinates.width').isNumeric().withMessage('Valid width is required'),
    body('coordinates.height').isNumeric().withMessage('Valid height is required'),
    body('floors').isInt({ min: 1 }).withMessage('Valid floor count is required'),
    body('totalRooms').isInt({ min: 1 }).withMessage('Valid room count is required')
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }
      
      const block = new Block(req.body);
      await block.save();
      
      res.status(201).json({ message: 'Block created successfully', block });
    } catch (error) {
      if (error.code === 11000) {
        return res.status(400).json({ message: 'Block code already exists' });
      }
      res.status(500).json({ message: 'Error creating block', error: error.message });
    }
  }
);

// Update block (Admin only)
router.put('/:id', adminAuth, async (req, res) => {
  try {
    const block = await Block.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    
    if (!block) {
      return res.status(404).json({ message: 'Block not found' });
    }
    
    res.json({ message: 'Block updated successfully', block });
  } catch (error) {
    res.status(500).json({ message: 'Error updating block', error: error.message });
  }
});

// Delete block (Admin only)
router.delete('/:id', adminAuth, async (req, res) => {
  try {
    const block = await Block.findByIdAndUpdate(
      req.params.id,
      { isActive: false },
      { new: true }
    );
    
    if (!block) {
      return res.status(404).json({ message: 'Block not found' });
    }
    
    res.json({ message: 'Block deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error deleting block', error: error.message });
  }
});

export default router;