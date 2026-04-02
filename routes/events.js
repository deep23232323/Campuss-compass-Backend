import express from 'express';
import { body, validationResult } from 'express-validator';
import Event from '../models/Event.js';
import { auth, adminAuth } from '../middleware/auth.js';

const router = express.Router();

// Get all events
router.get('/', async (req, res) => {
  try {
    const { 
      category, 
      department, 
      priority, 
      status,
      startDate,
      endDate,
      page = 1, 
      limit = 10,
      search 
    } = req.query;
    
    let query = { isActive: true };
    
    if (category && category !== 'all') {
      query.category = category;
    }
    
    if (department && department !== 'All') {
      query.department = { $in: [department, 'All'] };
    }
    
    if (priority && priority !== 'all') {
      query.priority = priority;
    }
    
    if (status && status !== 'all') {
      query.status = status;
    }
    
    if (startDate && endDate) {
      query.date = {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      };
    } else if (startDate) {
      query.date = { $gte: new Date(startDate) };
    } else if (endDate) {
      query.date = { $lte: new Date(endDate) };
    }
    
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { location: { $regex: search, $options: 'i' } }
      ];
    }
    
    const events = await Event.find(query)
      .populate('organizer', 'name email')
      .select('-__v')
      .sort({ date: 1, 'time.start': 1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);
    
    const total = await Event.countDocuments(query);
    
    res.json({
      events,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total
    });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching events', error: error.message });
  }
});

// Get event by ID
router.get('/:id', async (req, res) => {
  try {
    const event = await Event.findById(req.params.id)
      .populate('organizer', 'name email role')
      .populate('registeredAttendees.user', 'name email')
      .select('-__v');
    
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }
    
    res.json(event);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching event', error: error.message });
  }
});

// Create new event (Admin/Staff only)
router.post('/', 
  auth,
  [
    body('title').trim().notEmpty().withMessage('Title is required'),
    body('description').trim().notEmpty().withMessage('Description is required'),
    body('date').isISO8601().withMessage('Valid date is required'),
    body('time.start').notEmpty().withMessage('Start time is required'),
    body('time.end').notEmpty().withMessage('End time is required'),
    body('location').trim().notEmpty().withMessage('Location is required'),
    body('category').isIn(['Festival', 'Workshop', 'Sports', 'Cultural', 'Educational', 'Social', 'Academic']).withMessage('Valid category is required'),
    body('priority').optional().isIn(['low', 'medium', 'high']).withMessage('Valid priority is required'),
    body('department').optional().isIn(['All', 'Engineering', 'Management', 'Pharma', 'Hotel Management']).withMessage('Valid department is required'),
    body('maxAttendees').optional().isInt({ min: 0 }).withMessage('Max attendees must be a positive number')
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }
      
      // Check if user has permission to create events
      if (req.user.role === 'student') {
        return res.status(403).json({ message: 'Students cannot create events' });
      }
      
      const eventData = {
        ...req.body,
        organizer: req.user.id
      };
      
      const event = new Event(eventData);
      await event.save();
      
      await event.populate('organizer', 'name email role');
      
      res.status(201).json({ message: 'Event created successfully', event });
    } catch (error) {
      res.status(500).json({ message: 'Error creating event', error: error.message });
    }
  }
);

// Update event (Admin/Organizer only)
router.put('/:id', 
  auth,
  [
    body('title').optional().trim().notEmpty().withMessage('Title cannot be empty'),
    body('description').optional().trim().notEmpty().withMessage('Description cannot be empty'),
    body('date').optional().isISO8601().withMessage('Valid date is required'),
    body('location').optional().trim().notEmpty().withMessage('Location cannot be empty'),
    body('category').optional().isIn(['Festival', 'Workshop', 'Sports', 'Cultural', 'Educational', 'Social', 'Academic']).withMessage('Valid category is required'),
    body('priority').optional().isIn(['low', 'medium', 'high']).withMessage('Valid priority is required'),
    body('maxAttendees').optional().isInt({ min: 0 }).withMessage('Max attendees must be a positive number')
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }
      
      const event = await Event.findById(req.params.id);
      
      if (!event) {
        return res.status(404).json({ message: 'Event not found' });
      }
      
      // Check if user has permission to update
      if (req.user.role !== 'admin' && event.organizer.toString() !== req.user.id) {
        return res.status(403).json({ message: 'Not authorized to update this event' });
      }
      
      const updatedEvent = await Event.findByIdAndUpdate(
        req.params.id,
        req.body,
        { new: true, runValidators: true }
      ).populate('organizer', 'name email role');
      
      res.json({ message: 'Event updated successfully', event: updatedEvent });
    } catch (error) {
      res.status(500).json({ message: 'Error updating event', error: error.message });
    }
  }
);

// Register for event
router.post('/:id/register', auth, async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);
    
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }
    
    // Check if event is still open for registration
    if (event.status === 'completed' || event.status === 'cancelled') {
      return res.status(400).json({ message: 'Event is not open for registration' });
    }
    
    // Check if user is already registered
    const alreadyRegistered = event.registeredAttendees.some(
      attendee => attendee.user.toString() === req.user.id
    );
    
    if (alreadyRegistered) {
      return res.status(400).json({ message: 'Already registered for this event' });
    }
    
    // Check if event is full
    if (event.maxAttendees > 0 && event.registeredAttendees.length >= event.maxAttendees) {
      return res.status(400).json({ message: 'Event is full' });
    }
    
    event.registeredAttendees.push({ user: req.user.id });
    await event.save();
    
    res.json({ message: 'Successfully registered for event' });
  } catch (error) {
    res.status(500).json({ message: 'Error registering for event', error: error.message });
  }
});

// Unregister from event
router.delete('/:id/register', auth, async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);
    
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }
    
    event.registeredAttendees = event.registeredAttendees.filter(
      attendee => attendee.user.toString() !== req.user.id
    );
    
    await event.save();
    
    res.json({ message: 'Successfully unregistered from event' });
  } catch (error) {
    res.status(500).json({ message: 'Error unregistering from event', error: error.message });
  }
});

// Update event status (Admin/Organizer only)
router.patch('/:id/status', auth, async (req, res) => {
  try {
    const { status } = req.body;
    
    if (!['draft', 'published', 'ongoing', 'completed', 'cancelled'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status' });
    }
    
    const event = await Event.findById(req.params.id);
    
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }
    
    // Check if user has permission to update status
    if (req.user.role !== 'admin' && event.organizer.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized to update event status' });
    }
    
    event.status = status;
    await event.save();
    
    res.json({ message: 'Event status updated successfully', event });
  } catch (error) {
    res.status(500).json({ message: 'Error updating event status', error: error.message });
  }
});

// Delete event (Admin/Organizer only)
router.delete('/:id', auth, async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);

    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    // Check if user has permission to delete
    if (req.user.role !== 'admin' && event.organizer.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized to delete this event' });
    }

    // Hard delete (remove from DB)
    await Event.findByIdAndDelete(req.params.id);

    res.json({ message: 'Event deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error deleting event', error: error.message });
  }
});


// Get upcoming events
router.get('/upcoming/list', async (req, res) => {
  try {
    const { limit = 5 } = req.query;
    
    const events = await Event.find({
      isActive: true,
      status: { $in: ['published', 'ongoing'] },
      date: { $gte: new Date() }
    })
    .populate('organizer', 'name')
    .select('title date time location category priority registeredAttendees')
    .sort({ date: 1, 'time.start': 1 })
    .limit(parseInt(limit));
    
    res.json(events);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching upcoming events', error: error.message });
  }
});

// Get event statistics (Admin only)
router.get('/stats/overview', adminAuth, async (req, res) => {
  try {
    const totalEvents = await Event.countDocuments({ isActive: true });
    const upcomingEvents = await Event.countDocuments({
      isActive: true,
      date: { $gte: new Date() },
      status: { $in: ['published', 'ongoing'] }
    });
    const ongoingEvents = await Event.countDocuments({
      isActive: true,
      status: 'ongoing'
    });
    
    const eventsByCategory = await Event.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: '$category', count: { $sum: 1 } } }
    ]);
    
    res.json({
      totalEvents,
      upcomingEvents,
      ongoingEvents,
      eventsByCategory
    });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching event statistics', error: error.message });
  }
});

export default router;