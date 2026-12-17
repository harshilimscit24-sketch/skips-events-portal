const mongoose = require('mongoose');

const eventSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    posterUrl: { type: String, default: '' },
    date: { type: String, required: true },
    time: { type: String, required: true },
    venue: { type: String, required: true, trim: true },
    price: { type: Number, required: true, min: 0, default: 0 },
    capacity: { type: Number, required: true, min: 1 },
    registeredCount: { type: Number, default: 0, min: 0 },
    maxTicketsPerUser: { type: Number, default: 5, min: 1 },
    registrationDeadline: { type: Date, required: true },
    status: {
      type: String,
      enum: ['upcoming', 'closed', 'cancelled', 'completed'],
      default: 'upcoming',
    },
    category: { type: String, default: 'General' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Event', eventSchema);
