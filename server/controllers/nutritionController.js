const axios           = require('axios');
const FoodLog         = require('../models/FoodLog');
const FoodItem        = require('../models/FoodItem');
const FoodSearchCache = require('../models/FoodSearchCache');
const { indianFoods } = require('../seed/indianFoods');

const EXTERNAL_TIMEOUT_MS = 5000;
const RETRY_DELAY_MS      = 250;

// ── Helpers ───────────────────────────────────────────────────
const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const isTransientError = (error) => {
    const status = error.response?.status;
    if (status === 429 || status === 400 || status === 401 || status === 403 || status === 404) {
        return false;
    }
    if (status && status >= 500) return true;
    return ['ECONNABORTED', 'ETIMEDOUT', 'ECONNRESET', 'EAI_AGAIN'].includes(error.code);
};

const classifyError = (error) => {
    if (error.response?.status === 429) return 'rate_limited';
    if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') return 'timeout';
    return 'failed';
};

const axiosGetWithRetry = async (url, config, retries = 1) => {
    try {
        return await axios.get(url, config);
    } catch (error) {
        if (retries > 0 && isTransientError(error)) {
            await delay(RETRY_DELAY_MS);
            return axiosGetWithRetry(url, config, retries - 1);
        }
        throw error;
    }
};

const roundNutrient = (val) => Math.max(0, Math.round(Number(val) || 0));

const formatFoodDoc = (doc) => ({
    id:           `${doc.isCustom ? 'custom' : 'local'}-${doc._id}`,
    fdcId:        `${doc.isCustom ? 'custom' : 'local'}-${doc._id}`,
    source:       doc.isCustom ? 'custom' : 'local',
    label:        doc.label,
    category:     doc.category || 'General',
    nutrients: {
        calories: roundNutrient(doc.nutrients?.calories),
        protein:  roundNutrient(doc.nutrients?.protein),
        carbs:    roundNutrient(doc.nutrients?.carbs),
        fat:      roundNutrient(doc.nutrients?.fat),
    },
    servingUnits: Array.isArray(doc.servingUnits) ? doc.servingUnits : [],
});

const searchLocalFoods = async (rawQuery, userId) => {
    const regex = new RegExp(escapeRegex(rawQuery), 'i');

    const docs = await FoodItem.find({
        $and: [
            {
                $or: [
                    { isCustom: false },
                    { createdBy: userId },
                ],
            },
            {
                $or: [
                    { label: regex },
                    { aliases: regex },
                    { category: regex },
                ],
            },
        ],
    })
        .sort({ isCustom: -1, label: 1 })
        .limit(20)
        .lean();

    if (docs.length > 0) {
        return docs.map(formatFoodDoc);
    }

    // Fallback in case the seed script has not been run in this environment yet
    const hasSeededLocal = await FoodItem.exists({ source: 'local' });
    if (hasSeededLocal) {
        return [];
    }

    const q = rawQuery.toLowerCase();
    return indianFoods
        .filter((food) =>
            food.label.toLowerCase().includes(q) ||
            food.category.toLowerCase().includes(q) ||
            food.aliases.some((alias) => alias.toLowerCase().includes(q))
        )
        .slice(0, 20)
        .map((food, idx) => ({
            id:           `local-static-${idx}-${food.label.toLowerCase().replace(/\s+/g, '-')}`,
            fdcId:        `local-static-${idx}`,
            source:       'local',
            label:        food.label,
            category:     food.category,
            nutrients: {
                calories: roundNutrient(food.nutrients.calories),
                protein:  roundNutrient(food.nutrients.protein),
                carbs:    roundNutrient(food.nutrients.carbs),
                fat:      roundNutrient(food.nutrients.fat),
            },
            servingUnits: food.servingUnits || [],
        }));
};

const fetchUSDAFoods = async (query) => {
    if (!process.env.USDA_API_KEY) {
        return { status: 'skipped', foods: [] };
    }

    try {
        const response = await axiosGetWithRetry(
            'https://api.nal.usda.gov/fdc/v1/foods/search',
            {
                timeout: EXTERNAL_TIMEOUT_MS,
                params: {
                    query,
                    api_key:  process.env.USDA_API_KEY,
                    dataType: 'Foundation,SR Legacy,Survey (FNDDS)',
                    pageSize: 12,
                },
            }
        );

        const list = response.data?.foods || [];

        const getNutrient = (nutrients, numbers) => {
            if (!Array.isArray(nutrients)) return 0;
            for (const num of numbers) {
                const found = nutrients.find((n) => n.nutrientNumber === num);
                if (found && found.value !== undefined && found.value !== null) {
                    return roundNutrient(found.value);
                }
            }
            return 0;
        };

        const foods = list.map((food) => ({
            id:       `usda-${food.fdcId}`,
            fdcId:    food.fdcId,
            source:   'usda',
            label:    food.description,
            category: food.foodCategory || 'General',
            nutrients: {
                calories: getNutrient(food.foodNutrients, ['208', '957', '958']),
                protein:  getNutrient(food.foodNutrients, ['203']),
                fat:      getNutrient(food.foodNutrients, ['204']),
                carbs:    getNutrient(food.foodNutrients, ['205']),
            },
            servingUnits: [],
        }));

        return { status: 'ok', foods };
    } catch (error) {
        const status = classifyError(error);
        console.error(`USDA search error (${status}):`, error.message);
        return { status, foods: [] };
    }
};

const fetchOpenFoodFacts = async (query) => {
    try {
        const response = await axiosGetWithRetry(
            'https://world.openfoodfacts.org/cgi/search.pl',
            {
                timeout: EXTERNAL_TIMEOUT_MS,
                headers: {
                    'User-Agent': 'FitnessAppNutrition/1.0',
                },
                params: {
                    search_terms:  query,
                    search_simple: 1,
                    action:        'process',
                    json:          1,
                    page_size:     10,
                    fields:        'code,product_name,product_name_en,brands,nutriments,serving_quantity',
                },
            }
        );

        const products = response.data?.products || [];
        const foods = [];

        for (const p of products) {
            const rawName = (p.product_name_en || p.product_name || '').trim();
            if (!rawName) continue;

            const n = p.nutriments || {};
            const kcalRaw =
                n['energy-kcal_100g'] ??
                (n.energy_100g !== undefined ? Number(n.energy_100g) / 4.184 : undefined);

            const calories = roundNutrient(kcalRaw);
            const protein  = roundNutrient(n.proteins_100g);
            const carbs    = roundNutrient(n.carbohydrates_100g);
            const fat      = roundNutrient(n.fat_100g);

            // Skip entries missing all nutrition values
            if (calories === 0 && protein === 0 && carbs === 0 && fat === 0) continue;

            const brand = (p.brands || '').split(',')[0].trim();
            const label = brand && !rawName.toLowerCase().includes(brand.toLowerCase())
                ? `${rawName} (${brand})`
                : rawName;

            const servingQty = Number(p.serving_quantity);
            const servingUnits =
                Number.isFinite(servingQty) && servingQty >= 1 && servingQty <= 1000
                    ? [{ unit: 'serving', grams: Math.round(servingQty) }]
                    : [];

            foods.push({
                id:       `off-${p.code || rawName.toLowerCase().replace(/\s+/g, '-')}`,
                fdcId:    `off-${p.code || rawName.toLowerCase().replace(/\s+/g, '-')}`,
                source:   'openfoodfacts',
                label,
                category: 'Packaged Food',
                nutrients: { calories, protein, carbs, fat },
                servingUnits,
            });
        }

        return { status: 'ok', foods };
    } catch (error) {
        const status = classifyError(error);
        console.error(`Open Food Facts search error (${status}):`, error.message);
        return { status, foods: [] };
    }
};

const deduplicateFoods = (lists) => {
    const seen = new Set();
    const merged = [];

    for (const list of lists) {
        for (const item of list) {
            const key = item.label.trim().toLowerCase();
            if (seen.has(key)) continue;
            seen.add(key);
            merged.push(item);
        }
    }

    return merged;
};

// ─────────────────────────────────────────────────────────────
// @desc    Search foods across Local Indian DB, Custom Foods,
//          cached external results, USDA & Open Food Facts
// @route   GET /api/nutrition/search?q=
// @access  Private
// ─────────────────────────────────────────────────────────────
const searchFood = async (req, res) => {
    try {
        const rawQuery = (req.query.q || '').trim();

        if (!rawQuery) {
            return res.status(400).json({ message: 'Search query is required' });
        }

        const cacheKey = rawQuery.toLowerCase();
        const warnings = [];
        const sources  = {
            local:         'ok',
            usda:          'skipped',
            openfoodfacts: 'skipped',
        };
        let cached = false;

        // 1. Always search local MongoDB foods + user's custom foods
        const localResults = await searchLocalFoods(rawQuery, req.user._id);

        // 2. Check MongoDB cache for external API results
        let externalResults = [];
        const cachedEntry = await FoodSearchCache.findOne({ query: cacheKey }).lean();

        if (cachedEntry) {
            cached                = true;
            externalResults       = cachedEntry.results || [];
            sources.usda          = cachedEntry.sources?.usda || 'ok';
            sources.openfoodfacts = cachedEntry.sources?.openfoodfacts || 'ok';
        } else {
            const [usdaSettled, offSettled] = await Promise.allSettled([
                fetchUSDAFoods(rawQuery),
                fetchOpenFoodFacts(rawQuery),
            ]);

            const usdaRes = usdaSettled.status === 'fulfilled'
                ? usdaSettled.value
                : { status: 'failed', foods: [] };
            const offRes = offSettled.status === 'fulfilled'
                ? offSettled.value
                : { status: 'failed', foods: [] };

            sources.usda          = usdaRes.status;
            sources.openfoodfacts = offRes.status;

            externalResults = [...usdaRes.foods, ...offRes.foods];

            // Cache only when at least one external source succeeded
            if (usdaRes.status === 'ok' || offRes.status === 'ok') {
                await FoodSearchCache.findOneAndUpdate(
                    { query: cacheKey },
                    {
                        $set: {
                            query:     cacheKey,
                            results:   externalResults,
                            sources: {
                                usda:          usdaRes.status,
                                openfoodfacts: offRes.status,
                            },
                            createdAt: new Date(),
                        },
                    },
                    { upsert: true }
                ).catch((err) => console.error('Food cache write error:', err.message));
            }
        }

        if (sources.usda === 'rate_limited') {
            warnings.push('USDA API rate limit reached — showing local and fallback results.');
        } else if (sources.usda === 'timeout' || sources.usda === 'failed') {
            warnings.push('USDA database is temporarily unavailable — showing available results.');
        }

        if (sources.openfoodfacts === 'timeout' || sources.openfoodfacts === 'failed') {
            warnings.push('Open Food Facts is temporarily unavailable.');
        }

        const customList = localResults.filter((f) => f.source === 'custom');
        const localList  = localResults.filter((f) => f.source === 'local');
        const usdaList   = externalResults.filter((f) => f.source === 'usda');
        const offList    = externalResults.filter((f) => f.source === 'openfoodfacts');

        const results = deduplicateFoods([customList, localList, usdaList, offList]);

        return res.status(200).json({
            results,
            meta: {
                cached,
                degraded: warnings.length > 0,
                sources,
                warnings,
            },
        });
    } catch (error) {
        console.error('Food search error:', error.message);
        res.status(500).json({ message: 'Error searching for food items' });
    }
};


// ─────────────────────────────────────────────────────────────
// @desc    Get logged-in user's saved custom foods
// @route   GET /api/nutrition/custom-foods
// @access  Private
// ─────────────────────────────────────────────────────────────
const getCustomFoods = async (req, res) => {
    try {
        const docs = await FoodItem.find({
            isCustom:  true,
            createdBy: req.user._id,
        })
            .sort({ createdAt: -1 })
            .lean();

        res.status(200).json(docs.map(formatFoodDoc));
    } catch (error) {
        console.error('Get custom foods error:', error.message);
        res.status(500).json({ message: 'Server error' });
    }
};


// ─────────────────────────────────────────────────────────────
// @desc    Create a user custom food (stored normalized per 100g)
// @route   POST /api/nutrition/custom-foods
// @access  Private
// ─────────────────────────────────────────────────────────────
const createCustomFood = async (req, res) => {
    try {
        const {
            label,
            category,
            calories,
            protein,
            carbs,
            fat,
            servingUnit,
            servingGrams,
        } = req.body;

        const cleanLabel = (label || '').trim();
        if (!cleanLabel) {
            return res.status(400).json({ message: 'Food name is required' });
        }

        const grams = Number(servingGrams) > 0 ? Number(servingGrams) : 100;
        const scale = 100 / grams;

        const servingUnits = [];
        const cleanUnit = (servingUnit || '').trim().toLowerCase();
        if (cleanUnit && cleanUnit !== 'g') {
            servingUnits.push({ unit: cleanUnit, grams });
        }

        const food = await FoodItem.create({
            label:        cleanLabel,
            category:     (category || 'Custom').trim(),
            source:       'custom',
            isCustom:     true,
            createdBy:    req.user._id,
            nutrients: {
                calories: roundNutrient(Number(calories) * scale),
                protein:  roundNutrient(Number(protein)  * scale),
                carbs:    roundNutrient(Number(carbs)    * scale),
                fat:      roundNutrient(Number(fat)      * scale),
            },
            servingUnits,
        });

        res.status(201).json(formatFoodDoc(food));
    } catch (error) {
        console.error('Create custom food error:', error.message);
        res.status(500).json({ message: 'Server error' });
    }
};


// ─────────────────────────────────────────────────────────────
// @desc    Delete a user's custom food
// @route   DELETE /api/nutrition/custom-foods/:id
// @access  Private
// ─────────────────────────────────────────────────────────────
const deleteCustomFood = async (req, res) => {
    try {
        const food = await FoodItem.findById(req.params.id);

        if (!food || !food.isCustom) {
            return res.status(404).json({ message: 'Custom food not found' });
        }

        if (food.createdBy.toString() !== req.user._id.toString()) {
            return res.status(403).json({ message: 'Not authorized to delete this food' });
        }

        await food.deleteOne();
        res.status(200).json({ message: 'Custom food deleted successfully' });
    } catch (error) {
        console.error('Delete custom food error:', error.message);
        res.status(500).json({ message: 'Server error' });
    }
};


// ─────────────────────────────────────────────────────────────
// @desc    Log a food item to a user's daily log
// @route   POST /api/nutrition/log
// @access  Private
// ─────────────────────────────────────────────────────────────
const logFood = async (req, res) => {
    try {
        const {
            date,
            mealType,
            foodName,
            quantity,
            unit,
            gramsPerUnit,
            isDirectEntry,
            calories,
            protein,
            carbohydrates,
            fat,
        } = req.body;

        const qty = Number(quantity);

        if (!date || !mealType || !foodName || !qty || qty <= 0) {
            return res.status(400).json({
                message: 'Date, meal type, food name and a valid quantity are required',
            });
        }

        const validMeals = ['Breakfast', 'Lunch', 'Dinner', 'Snacks'];
        if (!validMeals.includes(mealType)) {
            return res.status(400).json({
                message: 'Meal type must be Breakfast, Lunch, Dinner or Snacks',
            });
        }

        let resolvedGrams = null;
        let factor = 1;

        if (!isDirectEntry) {
            const perUnit = Number(gramsPerUnit) > 0 ? Number(gramsPerUnit) : 1;
            resolvedGrams = Math.round(qty * perUnit);
            factor = resolvedGrams / 100;
        } else if (Number(gramsPerUnit) > 0) {
            resolvedGrams = Math.round(qty * Number(gramsPerUnit));
        }

        const entry = await FoodLog.create({
            user:          req.user._id,
            date,
            mealType,
            foodName,
            quantity:      qty,
            unit:          unit || 'g',
            grams:         resolvedGrams,
            calories:      calories      ? Math.round(Number(calories)      * factor) : 0,
            protein:       protein       ? Math.round(Number(protein)       * factor) : 0,
            carbohydrates: carbohydrates ? Math.round(Number(carbohydrates) * factor) : 0,
            fat:           fat           ? Math.round(Number(fat)           * factor) : 0,
        });

        res.status(201).json(entry);

    } catch (error) {
        console.error('Log food error:', error.message);
        res.status(500).json({ message: 'Server error' });
    }
};


// ─────────────────────────────────────────────────────────────
// @desc    Get all food entries for a user on a specific date
// @route   GET /api/nutrition/log/:userId/:date
// @access  Private
// ─────────────────────────────────────────────────────────────
const getDailyLog = async (req, res) => {
    try {
        const { userId, date } = req.params;

        const entries = await FoodLog.find({ user: userId, date }).sort({
            createdAt: 1,
        });

        const grouped = {
            Breakfast: [],
            Lunch:     [],
            Dinner:    [],
            Snacks:    [],
        };

        entries.forEach((entry) => {
            grouped[entry.mealType].push(entry);
        });

        const totals = entries.reduce(
            (acc, entry) => {
                acc.calories      += entry.calories;
                acc.protein       += entry.protein;
                acc.carbohydrates += entry.carbohydrates;
                acc.fat           += entry.fat;
                return acc;
            },
            { calories: 0, protein: 0, carbohydrates: 0, fat: 0 }
        );

        res.status(200).json({
            date,
            grouped,
            totals,
        });

    } catch (error) {
        console.error('Get daily log error:', error.message);
        res.status(500).json({ message: 'Server error' });
    }
};


// ─────────────────────────────────────────────────────────────
// @desc    Delete a food log entry
// @route   DELETE /api/nutrition/log/:entryId
// @access  Private
// ─────────────────────────────────────────────────────────────
const deleteFoodEntry = async (req, res) => {
    try {
        const entry = await FoodLog.findById(req.params.entryId);

        if (!entry) {
            return res.status(404).json({ message: 'Food entry not found' });
        }

        if (entry.user.toString() !== req.user._id.toString()) {
            return res.status(403).json({ message: 'Not authorized to delete this entry' });
        }

        await entry.deleteOne();
        res.status(200).json({ message: 'Food entry deleted successfully' });

    } catch (error) {
        console.error('Delete food entry error:', error.message);
        res.status(500).json({ message: 'Server error' });
    }
};


// ─────────────────────────────────────────────────────────────
// @desc    Get nutrition summary for a date range (for charts)
// @route   GET /api/nutrition/summary/:userId?startDate=&endDate=
// @access  Private
// ─────────────────────────────────────────────────────────────
const getNutritionSummary = async (req, res) => {
    try {
        const { userId }             = req.params;
        const { startDate, endDate } = req.query;

        if (!startDate || !endDate) {
            return res.status(400).json({ message: 'startDate and endDate are required' });
        }

        const entries = await FoodLog.find({
            user: userId,
            date: { $gte: startDate, $lte: endDate },
        });

        const summaryMap = {};

        entries.forEach((entry) => {
            if (!summaryMap[entry.date]) {
                summaryMap[entry.date] = {
                    calories: 0, protein: 0, carbohydrates: 0, fat: 0,
                };
            }
            summaryMap[entry.date].calories      += entry.calories;
            summaryMap[entry.date].protein       += entry.protein;
            summaryMap[entry.date].carbohydrates += entry.carbohydrates;
            summaryMap[entry.date].fat           += entry.fat;
        });

        const summary = Object.entries(summaryMap)
            .map(([date, macros]) => ({ date, ...macros }))
            .sort((a, b) => new Date(a.date) - new Date(b.date));

        res.status(200).json(summary);

    } catch (error) {
        console.error('Nutrition summary error:', error.message);
        res.status(500).json({ message: 'Server error' });
    }
};

module.exports = {
    searchFood,
    getCustomFoods,
    createCustomFood,
    deleteCustomFood,
    logFood,
    getDailyLog,
    deleteFoodEntry,
    getNutritionSummary,
};
