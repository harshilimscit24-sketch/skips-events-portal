const express = require('express');
const crypto = require('crypto');
const Razorpay = require('razorpay');
const { v4: uuidv4 } = require('uuid');
const { body } = require('express-validator');
const Event = require('../models/Event');
const Payment = require('../models/Payment');
const Ticket = require('../models/Ticket');
const { authenticate } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { signQrToken, generateQrDataUrl } = require('../utils/qr');
const { sendTicketEmail } = require('../utils/mailer');

const router = express.Router();

const getRazorpayInstance = () => {
  if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
    return null;
  }
  return new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
  });
};

router.post(
  '/create-order',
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
      if (event.price <= 0) {
        return res.status(400).json({ message: 'This event is free' });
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
      if (event.registeredCount + quantity > event.capacity) {
        return res.status(400).json({ message: 'Not enough seats available' });
      }

      const razorpay = getRazorpayInstance();
      if (!razorpay) {
        return res.status(503).json({ message: 'Razorpay is not configured on the server' });
      }

      const amount = event.price * quantity;
      const order = await razorpay.orders.create({
        amount: Math.round(amount * 100), // paise
        currency: 'INR',
        receipt: `skips_${Date.now()}`,
      });

      await Payment.create({
        userId: req.user._id,
        eventId: event._id,
        quantity,
        amount,
        razorpayOrderId: order.id,
        status: 'created',
      });

      res.json({
        orderId: order.id,
        amount: order.amount,
        currency: order.currency,
        keyId: process.env.RAZORPAY_KEY_ID,
      });
    } catch (err) {
      next(err);
    }
  }
);

router.post(
  '/verify',
  authenticate,
  [
    body('razorpay_order_id').notEmpty(),
    body('razorpay_payment_id').notEmpty(),
    body('razorpay_signature').notEmpty(),
  ],
  validate,
  async (req, res, next) => {
    try {
      const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

      const expectedSig = crypto
        .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
        .update(`${razorpay_order_id}|${razorpay_payment_id}`)
        .digest('hex');

      if (expectedSig !== razorpay_signature) {
        return res.status(400).json({ message: 'Payment signature verification failed' });
      }

      const payment = await Payment.findOne({
        razorpayOrderId: razorpay_order_id,
        userId: req.user._id,
      });
      if (!payment) return res.status(404).json({ message: 'Payment record not found' });
      if (payment.status === 'paid') {
        return res.status(400).json({ message: 'Payment already processed' });
      }

      const updatedEvent = await Event.findOneAndUpdate(
        {
          _id: payment.eventId,
          $expr: { $lte: [{ $add: ['$registeredCount', payment.quantity] }, '$capacity'] },
        },
        { $inc: { registeredCount: payment.quantity } },
        { new: true }
      );
      if (!updatedEvent) {
        return res.status(400).json({ message: 'Seats sold out before payment completion' });
      }

      payment.status = 'paid';
      payment.razorpayPaymentId = razorpay_payment_id;
      payment.razorpaySignature = razorpay_signature;
      await payment.save();

      const ticketDocs = [];
      for (let i = 0; i < payment.quantity; i++) {
        const ticketId = uuidv4();
        const qrToken = signQrToken({
          ticketId,
          eventId: updatedEvent._id,
          userId: req.user._id,
        });
        ticketDocs.push({
          ticketId,
          eventId: updatedEvent._id,
          userId: req.user._id,
          paymentId: payment._id,
          qrToken,
          ticketType: 'Paid Pass',
          status: 'valid',
        });
      }

      const created = await Ticket.insertMany(ticketDocs);
      sendTicketEmail({ user: req.user, event: updatedEvent, tickets: created }).catch((e) =>
        console.error('Email send error:', e.message)
      );

      const withQr = await Promise.all(
        created.map(async (t) => ({
          ...t.toObject(),
          qrDataUrl: await generateQrDataUrl(t.qrToken),
        }))
      );

      res.json({ tickets: withQr });
    } catch (err) {
      next(err);
    }
  }
);

module.exports = router;
