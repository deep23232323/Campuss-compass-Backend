import express from 'express';
import { body, validationResult } from 'express-validator';
import Room from '../models/Room.js';
import Block from '../models/Block.js';

const router = express.Router();

// Find route between two locations
router.post('/route', [
  body('from').notEmpty().withMessage('Starting location is required'),
  body('to').notEmpty().withMessage('Destination is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { from, to } = req.body;

    // Find source and destination rooms/blocks
    const [fromLocation, toLocation] = await Promise.all([
      findLocation(from),
      findLocation(to)
    ]);

    if (!fromLocation) {
      return res.status(404).json({ message: 'Starting location not found' });
    }

    if (!toLocation) {
      return res.status(404).json({ message: 'Destination not found' });
    }

    // Calculate route
    const route = calculateRoute(fromLocation, toLocation);

    res.json({
      from: fromLocation,
      to: toLocation,
      route,
      estimatedTime: route.estimatedTime,
      distance: route.distance
    });
  } catch (error) {
    res.status(500).json({ message: 'Error calculating route', error: error.message });
  }
});

// Search locations
router.get('/search', async (req, res) => {
  try {
    const { query } = req.query;
    
    if (!query) {
      return res.status(400).json({ message: 'Search query is required' });
    }

    const searchRegex = new RegExp(query, 'i');

    const [rooms, blocks] = await Promise.all([
      Room.find({
        isActive: true,
        $or: [
          { name: searchRegex },
          { code: searchRegex }
        ]
      }).select('name code block floor type coordinates').limit(10),
      
      Block.find({
        isActive: true,
        $or: [
          { name: searchRegex },
          { code: searchRegex }
        ]
      }).select('name code description coordinates').limit(5)
    ]);

    const results = [
      ...rooms.map(room => ({
        id: room._id,
        name: room.name,
        code: room.code,
        type: 'room',
        block: room.block,
        floor: room.floor,
        coordinates: room.coordinates
      })),
      ...blocks.map(block => ({
        id: block._id,
        name: block.name,
        code: block.code,
        type: 'block',
        description: block.description,
        coordinates: block.coordinates
      }))
    ];

    res.json(results);
  } catch (error) {
    res.status(500).json({ message: 'Error searching locations', error: error.message });
  }
});

// Helper function to find location by name or code
async function findLocation(identifier) {
  // Try to find as room first
  let location = await Room.findOne({
    isActive: true,
    $or: [
      { name: new RegExp(identifier, 'i') },
      { code: new RegExp(identifier, 'i') }
    ]
  });

  if (location) {
    return {
      id: location._id,
      name: location.name,
      code: location.code,
      type: 'room',
      block: location.block,
      floor: location.floor,
      coordinates: location.coordinates
    };
  }

  // Try to find as block
  location = await Block.findOne({
    isActive: true,
    $or: [
      { name: new RegExp(identifier, 'i') },
      { code: new RegExp(identifier, 'i') }
    ]
  });

  if (location) {
    return {
      id: location._id,
      name: location.name,
      code: location.code,
      type: 'block',
      coordinates: location.coordinates
    };
  }

  return null;
}

// Helper function to calculate route
function calculateRoute(from, to) {
  const fromCoords = from.coordinates;
  const toCoords = to.coordinates;

  // Calculate distance using Euclidean distance
  const distance = Math.sqrt(
    Math.pow(toCoords.x - fromCoords.x, 2) + 
    Math.pow(toCoords.y - fromCoords.y, 2)
  );

  // Estimate time (assuming 1 unit = 10 meters, walking speed = 5 km/h)
  const estimatedTime = Math.ceil((distance * 10) / (5000 / 60)); // in minutes

  // Generate step-by-step directions
  const steps = generateDirections(from, to);

  return {
    steps,
    distance: Math.round(distance * 10), // in meters
    estimatedTime,
    path: [
      { x: fromCoords.x, y: fromCoords.y },
      { x: toCoords.x, y: toCoords.y }
    ]
  };
}

// Helper function to generate directions
function generateDirections(from, to) {
  const steps = [];
  
  steps.push(`Start at ${from.name} (${from.code})`);
  
  if (from.block !== to.block) {
    steps.push(`Exit ${from.block} block`);
    steps.push(`Walk towards ${to.block} block`);
    steps.push(`Enter ${to.block} block`);
  }
  
  if (from.floor && to.floor && from.floor !== to.floor) {
    if (to.floor > from.floor) {
      steps.push(`Go up to floor ${to.floor}`);
    } else {
      steps.push(`Go down to floor ${to.floor}`);
    }
  }
  
  steps.push(`Arrive at ${to.name} (${to.code})`);
  
  return steps;
}

export default router;