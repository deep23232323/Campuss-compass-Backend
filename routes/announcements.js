import express from 'express';
import { body, validationResult } from 'express-validator';
import Announcement from '../models/Announcement.js';
import { auth, adminAuth } from '../middleware/auth.js';

const router = express.Router();

// Get all announcements
router.get('/', async (req, res) => {
  try {
    const { 
      department, 
      priority, 
      type, 
      targetAudience, 
      page = 1, 
      limit = 10,
      search 
    } = req.query;
    
    let query = { 
      isActive: true,
      $or: [
        { expiryDate: { $exists: false } },
        { expiryDate: null },
        { expiryDate: { $gte: new Date() } }
      ]
    };
    
    if (department && department !== 'All') {
      query.department = { $in: [department, 'All'] };
    }
    
    if (priority && priority !== 'all') {
      query.priority = priority;
    }
    
    if (type && type !== 'all') {
      query.type = type;
    }
    
    if (targetAudience && targetAudience !== 'All') {
      query.targetAudience = { $in: [targetAudience, 'All'] };
    }
    
    if (search) {
      query.$and = [
        query.$or ? { $or: query.$or } : {},
        {
          $or: [
            { title: { $regex: search, $options: 'i' } },
            { content: { $regex: search, $options: 'i' } }
          ]
        }
      ];
      delete query.$or;
    }
    
    const announcements = await Announcement.find(query)
      .populate('author', 'name email role')
      .select('-__v')
      .sort({ isPinned: -1, priority: -1, createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);
    
    const total = await Announcement.countDocuments(query);
    
    res.json({
      announcements,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total
    });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching announcements', error: error.message });
  }
});

// Get announcement by ID
router.get('/:id', async (req, res) => {
  try {
    const announcement = await Announcement.findById(req.params.id)
      .populate('author', 'name email role')
      .select('-__v');
    
    if (!announcement) {
      return res.status(404).json({ message: 'Announcement not found' });
    }
    
    res.json(announcement);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching announcement', error: error.message });
  }
});

// Create new announcement (Admin/Staff only)
router.post('/', 
  auth,
  [
    body('title').trim().notEmpty().withMessage('Title is required'),
    body('content').trim().notEmpty().withMessage('Content is required'),
    body('department').optional().isIn(['All', 'Engineering', 'Management', 'Pharma', 'Hotel Management']).withMessage('Valid department is required'),
    body('targetAudience').optional().isIn(['All', 'Students', 'Staff', 'Faculty']).withMessage('Valid target audience is required'),
    body('priority').optional().isIn(['low', 'medium', 'high', 'urgent']).withMessage('Valid priority is required'),
    body('type').optional().isIn(['general', 'academic', 'event', 'emergency', 'maintenance']).withMessage('Valid type is required'),
    body('expiryDate').optional().isISO8601().withMessage('Valid expiry date is required')
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }
      
      // Check if user has permission to create announcements
      if (req.user.role === 'student') {
        return res.status(403).json({ message: 'Students cannot create announcements' });
      }
      
      const announcementData = {
        ...req.body,
        author: req.user.id
      };
      
      const announcement = new Announcement(announcementData);
      await announcement.save();
      
      await announcement.populate('author', 'name email role');
      
      res.status(201).json({ message: 'Announcement created successfully', announcement });
    } catch (error) {
      res.status(500).json({ message: 'Error creating announcement', error: error.message });
    }
  }
);

// Update announcement (Admin/Author only)
router.put('/:id', 
  auth,
  [
    body('title').optional().trim().notEmpty().withMessage('Title cannot be empty'),
    body('content').optional().trim().notEmpty().withMessage('Content cannot be empty'),
    body('department').optional().isIn(['All', 'Engineering', 'Management', 'Pharma', 'Hotel Management']).withMessage('Valid department is required'),
    body('targetAudience').optional().isIn(['All', 'Students', 'Staff', 'Faculty']).withMessage('Valid target audience is required'),
    body('priority').optional().isIn(['low', 'medium', 'high', 'urgent']).withMessage('Valid priority is required'),
    body('type').optional().isIn(['general', 'academic', 'event', 'emergency', 'maintenance']).withMessage('Valid type is required')
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }
      
      const announcement = await Announcement.findById(req.params.id);
      
      if (!announcement) {
        return res.status(404).json({ message: 'Announcement not found' });
      }
      
      // Check if user has permission to update
      if (req.user.role !== 'admin' && announcement.author.toString() !== req.user.id) {
        return res.status(403).json({ message: 'Not authorized to update this announcement' });
      }
      
      const updatedAnnouncement = await Announcement.findByIdAndUpdate(
        req.params.id,
        req.body,
        { new: true, runValidators: true }
      ).populate('author', 'name email role');
      
      res.json({ message: 'Announcement updated successfully', announcement: updatedAnnouncement });
    } catch (error) {
      res.status(500).json({ message: 'Error updating announcement', error: error.message });
    }
  }
);

// Mark announcement as viewed
router.post('/:id/view', auth, async (req, res) => {
  try {
    const announcement = await Announcement.findById(req.params.id);
    
    if (!announcement) {
      return res.status(404).json({ message: 'Announcement not found' });
    }
    
    // Check if user already viewed this announcement
    const alreadyViewed = announcement.views.some(
      view => view.user.toString() === req.user.id
    );
    
    if (!alreadyViewed) {
      announcement.views.push({ user: req.user.id });
      await announcement.save();
    }
    
    res.json({ message: 'Announcement marked as viewed' });
  } catch (error) {
    res.status(500).json({ message: 'Error marking announcement as viewed', error: error.message });
  }
});

// Pin/Unpin announcement (Admin only)
router.patch('/:id/pin', adminAuth, async (req, res) => {
  try {
    const { isPinned } = req.body;
    
    const announcement = await Announcement.findByIdAndUpdate(
      req.params.id,
      { isPinned },
      { new: true }
    ).populate('author', 'name email role');
    
    if (!announcement) {
      return res.status(404).json({ message: 'Announcement not found' });
    }
    
    res.json({ 
      message: `Announcement ${isPinned ? 'pinned' : 'unpinned'} successfully`, 
      announcement 
    });
  } catch (error) {
    res.status(500).json({ message: 'Error updating pin status', error: error.message });
  }
});

// Delete announcement (Admin/Author only)
router.delete('/:id', auth, async (req, res) => {
  try {
    const announcement = await Announcement.findById(req.params.id);
    
    if (!announcement) {
      return res.status(404).json({ message: 'Announcement not found' });
    }
    
    // Check if user has permission to delete
    if (req.user.role !== 'admin' && announcement.author.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized to delete this announcement' });
    }
    
    await Announcement.findByIdAndUpdate(
      req.params.id,
      { isActive: false }
    );
    
    res.json({ message: 'Announcement deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error deleting announcement', error: error.message });
  }
});

// Get announcement statistics (Admin only)
router.get('/stats/overview', adminAuth, async (req, res) => {
  try {
    const totalAnnouncements = await Announcement.countDocuments({ isActive: true });
    const urgentAnnouncements = await Announcement.countDocuments({ 
      isActive: true, 
      priority: 'urgent' 
    });
    const pinnedAnnouncements = await Announcement.countDocuments({ 
      isActive: true, 
      isPinned: true 
    });
    
    const recentAnnouncements = await Announcement.find({ isActive: true })
      .populate('author', 'name')
      .sort({ createdAt: -1 })
      .limit(5)
      .select('title createdAt views priority');
    
    res.json({
      totalAnnouncements,
      urgentAnnouncements,
      pinnedAnnouncements,
      recentAnnouncements
    });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching announcement statistics', error: error.message });
  }
});

export default router;