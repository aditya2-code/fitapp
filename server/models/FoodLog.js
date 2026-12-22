const mongoose = require('mongoose');

const foodLogSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    date: {
      type: String,         // stored as 'YYYY-MM-DD' for easy daily queries
      required: true,
    },
    mealType: {
      type: String,
      required: true,
      enum: ['Breakfast', 'Lunch', 'Dinner', 'Snacks'],
    },

    // ── Food details ────────────────────────────────────
    foodName: {
      type: String,
      required: true,
    },
    quantity: {
      type: Number,
      required: true,
    },
    unit: {
      type: String,
      default: 'g',         // 'g', 'roti', 'katori', 'bowl', 'piece', 'cup', etc.
    },
    grams: {
      type: Number,         // resolved total weight in grams (optional for legacy logs)
      default: null,
    },

    // ── Macros (for the logged quantity) ───────────────
    calories:      { type: Number, default: 0 },
    protein:       { type: Number, default: 0 },    // grams
    carbohydrates: { type: Number, default: 0 },    // grams
    fat:           { type: Number, default: 0 },    // grams
  },
  { timestamps: true }
);

module.exports = mongoose.model('FoodLog', foodLogSchema);