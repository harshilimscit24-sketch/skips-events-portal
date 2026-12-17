const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { body } = require('express-validator');
const Event = require('../models/Event');
const Ticket = require('../models/Ticket');
const { authenticate, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { signQrToken, verifyQrToken, generateQrDataUrl } = require('../utils/qr');
const { sendTicketEmail } = require('../utils/mailer');

const router = express.Router();

// Book free event tickets
router.post(
  '/book-free',
  authenticate,
  [
    body('eventId').isMongoId().withMessage('Valid eventId is required'),
    body('quantity').optional().isInt({ min: 1, max: 10 }).withMessage('Quantity must be 1-10'),
  ],
  validate,
  async (req, res, next) => {
    try {
      const { eventId, quantity = 1 } = req.body;
      const event = await Event.findById(eventId);
      if (!event) return res.status(404).json({ message: 'Event not found' });
      if (event.price > 0) {
        return res.status(400).json({ message: 'This is a paid event. Use Razorpay checkout.' });
      }
      if (event.status !== 'upcoming') {
        return res.status(400).json({ message: 'Registrations are closed for this event' });
      }
      if (new Date() > new Date(event.registrationDeadline)) {
        return res.status(400).json({ message: 'Registration deadline has passed' });
      }
      if (quantity > event.maxTicketsPerUser) {
        return res.status(400).json({ message: `Maximum ${event.maxTicketsPerUser} tickets allowed per user` });
      }

      // Atomically reserve seats
      const updatedEvent = await Event.findOneAndUpdate(
        {
          _id: eventId,
          $expr: { $lte: [{ $add: ['$registeredCount', quantity] }, '$capacity'] },
        },
        { $inc: { registeredCount: quantity } },
        { new: true }
      );
      if (!updatedEvent) {
        return res.status(400).json({ message: 'Not enough seats available' });
      }

      const ticketDocs = [];
      for (let i = 0; i < quantity; i++) {
        const ticketId = uuidv4();
        const qrToken = signQrToken({
          ticketId,
          eventId: event._id,
          userId: req.user._id,
        });
        ticketDocs.push({
          ticketId,
          eventId: event._id,
          userId: req.user._id,
          qrToken,
          ticketType: 'Free Pass',
          status: 'valid',
        });
      }

      const created = await Ticket.insertMany(ticketDocs);
      sendTicketEmail({ user: req.user, event, tickets: created }).catch((e) =>
        console.error('Email send error:', e.message)
      );

      const withQr = await Promise.all(
        created.map(async (t) => ({
          ...t.toObject(),
          qrDataUrl: await generateQrDataUrl(t.qrToken),
        }))
      );

      res.status(201).json({ tickets: withQr });
    } catch (err) {
      next(err);
    }
  }
);

// Participant: My Tickets
router.get('/my', authenticate, async (req, res, next) => {
  try {
    const tickets = await Ticket.find({ userId: req.user._id })
      .populate('eventId', 'title date time venue price posterUrl status')
      .sort({ createdAt: -1 });

    const enriched = await Promise.all(
      tickets.map(async (t) => ({
        ...t.toObject(),
        qrDataUrl: await generateQrDataUrl(t.qrToken),
      }))
    );
    res.json({ tickets: enriched });
  } catch (err) {
    next(err);
  }
});

// Gate Scanner: verify and atomically mark ticket USED
router.post(
  '/scan',
  authenticate,
  authorize('admin', 'volunteer'),
  [
    body('eventId').isMongoId().withMessage('Selected eventId is required'),
    body('qrToken').optional().isString(),
    body('ticketId').optional().isString(),
  ],
  validate,
  async (req, res, next) => {
    try {
      const { eventId, qrToken, ticketId: manualTicketId } = req.body;
      let lookupTicketId = manualTicketId?.trim();

      if (qrToken) {
        const decoded = verifyQrToken(qrToken.trim());
        if (!decoded || !decoded.ticketId) {
          return res.status(200).json({
            result: 'INVALID',
            message: 'INVALID / FAKE QR',
          });
        }
        if (String(decoded.eventId) !== String(eventId)) {
          return res.status(200).json({
            result: 'WRONG_EVENT',
            message: 'WRONG EVENT',
          });
        }
        lookupTicketId = decoded.ticketId;
      }

      if (!lookupTicketId) {
        return res.status(200).json({
          result: 'INVALID',
          message: 'INVALID / FAKE QR',
        });
      }

      // First check if ticket exists at all
      const existing = await Ticket.findOne({ ticketId: lookupTicketId })
        .populate('userId', 'name email phone enrollmentOrCollege')
        .populate('eventId', 'title date time venue');

      if (!existing) {
        return res.status(200).json({
          result: 'INVALID',
          message: 'INVALID / FAKE QR',
        });
      }

      if (String(existing.eventId._id) !== String(eventId)) {
        return res.status(200).json({
          result: 'WRONG_EVENT',
          message: 'WRONG EVENT',
          eventTitle: existing.eventId.title,
        });
      }

      if (existing.status === 'cancelled') {
        return res.status(200).json({
          result: 'CANCELLED',
          message: 'CANCELLED',
          attendee: existing.userId,
        });
      }

      // Atomic transition: valid -> used
      const updated = await Ticket.findOneAndUpdate(
        { ticketId: lookupTicketId, eventId, status: 'valid' },
        {
          $set: {
            status: 'used',
            checkedInAt: new Date(),
            checkedInBy: req.user._id,
          },
        },
        { new: true }
      )
        .populate('userId', 'name email phone enrollmentOrCollege')
        .populate('eventId', 'title date time venue');

      if (!updated) {
        // Already used by another scan (or race condition)
        return res.status(200).json({
          result: 'ALREADY_USED',
          message: 'ALREADY USED',
          checkedInAt: existing.checkedInAt,
          attendee: existing.userId,
          event: existing.eventId,
        });
      }

      return res.status(200).json({
        result: 'VALID',
        message: 'VALID, Entry allowed',
        ticketType: updated.ticketType,
        checkedInAt: updated.checkedInAt,
        attendee: updated.userId,
        event: updated.eventId,
      });
    } catch (err) {
      next(err);
    }
  }
);

module.exports = router;
