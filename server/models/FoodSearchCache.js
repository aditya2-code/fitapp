const mongoose = require('mongoose');

const foodSearchCacheSchema = new mongoose.Schema({
    query: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true,
    },
    results: {
        type: [mongoose.Schema.Types.Mixed],
        default: [],
    },
    sources: {
        usda:          { type: String, default: 'skipped' },
        openfoodfacts: { type: String, default: 'skipped' },
    },
    createdAt: {
        type: Date,
        default: Date.now,
        // Automatically expire cached external search results after 7 days
        expires: 60 * 60 * 24 * 7,
    },
});

module.exports = mongoose.model('FoodSearchCache', foodSearchCacheSchema);
