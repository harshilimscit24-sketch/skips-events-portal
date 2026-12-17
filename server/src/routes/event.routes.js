const express = require('express');
const { body } = require('express-validator');
const Event = require('../models/Event');
const { authenticate, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');

const router = express.Router();

// Public: list events
router.get('/', async (req, res, next) => {
  try {
    const { status } = req.query;
    const filter = status ? { status } : { status: { $ne: 'cancelled' } };
    const events = await Event.find(filter).sort({ date: 1, createdAt: -1 });
    res.json({ events });
  } catch (err) {
    next(err);
  }
});

// Public: single event
router.get('/:id', async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ message: 'Event not found' });
    res.json({ event });
  } catch (err) {
    next(err);
  }
});

const eventValidators = [
  body('title').trim().notEmpty().withMessage('Title is required'),
  body('description').trim().notEmpty().withMessage('Description is required'),
  body('date').trim().notEmpty().withMessage('Date is required'),
  body('time').trim().notEmpty().withMessage('Time is required'),
  body('venue').trim().notEmpty().withMessage('Venue is required'),
  body('price').isFloat({ min: 0 }).withMessage('Price must be 0 or greater'),
  body('capacity').isInt({ min: 1 }).withMessage('Capacity must be at least 1'),
  body('registrationDeadline').isISO8601().withMessage('Valid registration deadline is required'),
];

// Admin: create event
router.post('/', authenticate, authorize('admin'), eventValidators, validate, async (req, res, next) => {
  try {
    const event = await Event.create({
      ...req.body,
      createdBy: req.user._id,
    });
    res.status(201).json({ event });
  } catch (err) {
    next(err);
  }
});

// Admin: update event
router.put('/:id', authenticate, authorize('admin'), eventValidators, validate, async (req, res, next) => {
  try {
    const event = await Event.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!event) return res.status(404).json({ message: 'Event not found' });
    res.json({ event });
  } catch (err) {
    next(err);
  }
});

// Admin: delete event
router.delete('/:id', authenticate, authorize('admin'), async (req, res, next) => {
  try {
    const event = await Event.findByIdAndDelete(req.params.id);
    if (!event) return res.status(404).json({ message: 'Event not found' });
    res.json({ message: 'Event deleted' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
