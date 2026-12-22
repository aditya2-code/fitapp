const mongoose = require('mongoose');

const servingUnitSchema = new mongoose.Schema(
    {
        unit: {
            type: String,
            required: true,
            trim: true,
        },
        grams: {
            type: Number,
            required: true,
            min: 1,
        },
    },
    { _id: false }
);

const foodItemSchema = new mongoose.Schema(
    {
        label: {
            type: String,
            required: true,
            trim: true,
        },
        aliases: {
            type: [String],
            default: [],
        },
        category: {
            type: String,
            default: 'General',
            trim: true,
        },
        source: {
            type: String,
            enum: ['local', 'custom', 'usda', 'openfoodfacts'],
            default: 'local',
        },
        externalId: {
            type: String,
            default: null,
        },
        // All nutrient values are normalized per 100g
        nutrients: {
            calories: { type: Number, default: 0 },
            protein:  { type: Number, default: 0 },
            carbs:    { type: Number, default: 0 },
            fat:      { type: Number, default: 0 },
        },
        servingUnits: {
            type: [servingUnitSchema],
            default: [],
        },
        isCustom: {
            type: Boolean,
            default: false,
        },
        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            default: null,
        },
    },
    { timestamps: true }
);

foodItemSchema.index({ label: 1, source: 1 });
foodItemSchema.index({ createdBy: 1, isCustom: 1 });
foodItemSchema.index({ aliases: 1 });

module.exports = mongoose.model('FoodItem', foodItemSchema);
