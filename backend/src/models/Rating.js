const mongoose = require('mongoose');

const ratingSchema = new mongoose.Schema(
  {
    ride: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Ride',
      required: true,
    },
    fromUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    toUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    rating: {
      type: Number,
      required: [true, 'Rating is required'],
      min: 1,
      max: 5,
    },
    review: {
      type: String,
      default: '',
      trim: true,
    },
    type: {
      type: String,
      enum: ['driver', 'passenger'],
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

ratingSchema.index({ ride: 1, fromUser: 1, type: 1 }, { unique: true });

module.exports = mongoose.model('Rating', ratingSchema);

