const express = require('express');
const { body } = require('express-validator');
const Event = require('../models/Event');
const Ticket = require('../models/Ticket');
const Payment = require('../models/Payment');
const User = require('../models/User');
const { authenticate, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { sendTicketEmail } = require('../utils/mailer');

const router = express.Router();

router.use(authenticate, authorize('admin'));

// Dashboard stats + chart data
router.get('/dashboard', async (req, res, next) => {
  try {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const [totalEvents, totalRegistrations, checkInsToday, paidPayments, events] =
      await Promise.all([
        Event.countDocuments(),
        Ticket.countDocuments({ status: { $ne: 'cancelled' } }),
        Ticket.countDocuments({ status: 'used', checkedInAt: { $gte: startOfToday } }),
        Payment.find({ status: 'paid' }).select('amount'),
        Event.find().select('title capacity registeredCount price status').sort({ date: 1 }),
      ]);

    const totalRevenue = paidPayments.reduce((sum, p) => sum + p.amount, 0);

    const eventStats = await Promise.all(
      events.map(async (ev) => {
        const checkedIn = await Ticket.countDocuments({ eventId: ev._id, status: 'used' });
        return {
          _id: ev._id,
          title: ev.title,
          registered: ev.registeredCount,
          capacity: ev.capacity,
          checkedIn,
          status: ev.status,
        };
      })
    );

    res.json({
      stats: { totalEvents, totalRegistrations, totalRevenue, checkInsToday },
      eventStats,
    });
  } catch (err) {
    next(err);
  }
});

// Registrations per event
router.get('/events/:eventId/registrations', async (req, res, next) => {
  try {
    const { eventId } = req.params;
    const { status, search } = req.query;
    const filter = { eventId };
    if (status && status !== 'all') filter.status = status;

    let tickets = await Ticket.find(filter)
      .populate('userId', 'name email phone enrollmentOrCollege')
      .populate('checkedInBy', 'name')
      .sort({ createdAt: -1 });

    if (search) {
      const q = search.toLowerCase();
      tickets = tickets.filter(
        (t) =>
          t.ticketId.toLowerCase().includes(q) ||
          t.userId?.name?.toLowerCase().includes(q) ||
          t.userId?.email?.toLowerCase().includes(q) ||
          t.userId?.enrollmentOrCollege?.toLowerCase().includes(q)
      );
    }

    const total = tickets.length;
    const checkedIn = tickets.filter((t) => t.status === 'used').length;

    res.json({ tickets, summary: { total, checkedIn, pending: total - checkedIn } });
  } catch (err) {
    next(err);
  }
});

// CSV Export for an event
router.get('/events/:eventId/export', async (req, res, next) => {
  try {
    const { eventId } = req.params;
    const event = await Event.findById(eventId);
    if (!event) return res.status(404).json({ message: 'Event not found' });

    const tickets = await Ticket.find({ eventId })
      .populate('userId', 'name email phone enrollmentOrCollege')
      .sort({ createdAt: -1 });

    const escapeCsv = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const headers = [
      'Ticket ID',
      'Participant Name',
      'Email',
      'Phone',
      'Enrollment/College',
      'Ticket Type',
      'Status',
      'Checked In At',
      'Booked At',
    ];
    const rows = tickets.map((t) => [
      t.ticketId,
      t.userId?.name,
      t.userId?.email,
      t.userId?.phone,
      t.userId?.enrollmentOrCollege,
      t.ticketType,
      t.status,
      t.checkedInAt ? new Date(t.checkedInAt).toISOString() : '',
      new Date(t.createdAt).toISOString(),
    ]);

    const csv = [headers.map(escapeCsv).join(','), ...rows.map((r) => r.map(escapeCsv).join(','))].join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="registrations-${event.title.replace(/[^a-z0-9]/gi, '_')}.csv"`
    );
    res.send(csv);
  } catch (err) {
    next(err);
  }
});

// Cancel ticket
router.post('/tickets/:id/cancel', async (req, res, next) => {
  try {
    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) return res.status(404).json({ message: 'Ticket not found' });
    if (ticket.status === 'cancelled') {
      return res.status(400).json({ message: 'Ticket is already cancelled' });
    }
    ticket.status = 'cancelled';
    await ticket.save();
    await Event.findByIdAndUpdate(ticket.eventId, { $inc: { registeredCount: -1 } });
    res.json({ ticket });
  } catch (err) {
    next(err);
  }
});

// Resend ticket email
router.post('/tickets/:id/resend', async (req, res, next) => {
  try {
    const ticket = await Ticket.findById(req.params.id)
      .populate('userId')
      .populate('eventId');
    if (!ticket) return res.status(404).json({ message: 'Ticket not found' });

    const result = await sendTicketEmail({
      user: ticket.userId,
      event: ticket.eventId,
      tickets: [ticket],
    });
    res.json({ message: result.skipped ? 'SMTP not configured; email skipped' : 'Ticket email resent' });
  } catch (err) {
    next(err);
  }
});

// Volunteer management
router.get('/volunteers', async (req, res, next) => {
  try {
    const volunteers = await User.find({ role: 'volunteer' })
      .select('-password')
      .sort({ createdAt: -1 });
    res.json({ volunteers });
  } catch (err) {
    next(err);
  }
});

router.post(
  '/volunteers',
  [
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  ],
  validate,
  async (req, res, next) => {
    try {
      const { name, email, phone, password } = req.body;
      const existing = await User.findOne({ email });
      if (existing) return res.status(409).json({ message: 'Email already exists' });

      const volunteer = await User.create({
        name,
        email,
        phone: phone || '',
        enrollmentOrCollege: 'SKIPS Volunteer',
        password,
        role: 'volunteer',
      });
      res.status(201).json({
        volunteer: {
          _id: volunteer._id,
          name: volunteer.name,
          email: volunteer.email,
          phone: volunteer.phone,
          role: volunteer.role,
          isActive: volunteer.isActive,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

router.delete('/volunteers/:id', async (req, res, next) => {
  try {
    await User.findOneAndDelete({ _id: req.params.id, role: 'volunteer' });
    res.json({ message: 'Volunteer removed' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
