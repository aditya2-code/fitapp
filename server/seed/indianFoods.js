const mongoose = require('mongoose');
const dotenv   = require('dotenv');
const FoodItem = require('../models/FoodItem');

dotenv.config();

// Nutritional values are approximate per 100g (based on IFCT 2017 / ICMR-NIN & common cooked preparations)
const indianFoods = [
    // ── Breads & Rotis ──────────────────────────────────────────
    {
        label: 'Roti (Whole Wheat Chapati)',
        aliases: ['chapati', 'phulka', 'gehu roti', 'wheat roti', 'roti'],
        category: 'Indian Breads',
        nutrients: { calories: 297, protein: 9.6, carbs: 55.8, fat: 3.7 },
        servingUnits: [{ unit: 'roti', grams: 40 }],
    },
    {
        label: 'Tandoori Roti',
        aliases: ['tandoor roti', 'roti tandoori'],
        category: 'Indian Breads',
        nutrients: { calories: 260, protein: 9, carbs: 50, fat: 2.5 },
        servingUnits: [{ unit: 'roti', grams: 50 }],
    },
    {
        label: 'Plain Paratha',
        aliases: ['paratha', 'parantha', 'wheat paratha'],
        category: 'Indian Breads',
        nutrients: { calories: 326, protein: 7.5, carbs: 45, fat: 12.5 },
        servingUnits: [{ unit: 'paratha', grams: 75 }],
    },
    {
        label: 'Aloo Paratha',
        aliases: ['potato paratha', 'alu paratha'],
        category: 'Indian Breads',
        nutrients: { calories: 245, protein: 5.5, carbs: 35, fat: 9 },
        servingUnits: [{ unit: 'paratha', grams: 120 }],
    },
    {
        label: 'Paneer Paratha',
        aliases: ['cottage cheese paratha'],
        category: 'Indian Breads',
        nutrients: { calories: 265, protein: 10.5, carbs: 30, fat: 11.5 },
        servingUnits: [{ unit: 'paratha', grams: 130 }],
    },
    {
        label: 'Gobi Paratha',
        aliases: ['cauliflower paratha'],
        category: 'Indian Breads',
        nutrients: { calories: 225, protein: 6, carbs: 31, fat: 8.5 },
        servingUnits: [{ unit: 'paratha', grams: 125 }],
    },
    {
        label: 'Butter Naan',
        aliases: ['naan', 'garlic naan', 'tandoori naan'],
        category: 'Indian Breads',
        nutrients: { calories: 310, protein: 9, carbs: 48, fat: 9 },
        servingUnits: [{ unit: 'naan', grams: 90 }],
    },
    {
        label: 'Puri (Whole Wheat, Fried)',
        aliases: ['poori', 'puri'],
        category: 'Indian Breads',
        nutrients: { calories: 390, protein: 7.5, carbs: 42, fat: 21 },
        servingUnits: [{ unit: 'piece', grams: 35 }],
    },
    {
        label: 'Bhakri (Jowar)',
        aliases: ['jowar roti', 'sorghum flatbread', 'bhakri'],
        category: 'Indian Breads',
        nutrients: { calories: 235, protein: 7, carbs: 47, fat: 2 },
        servingUnits: [{ unit: 'roti', grams: 60 }],
    },
    {
        label: 'Bajra Roti',
        aliases: ['pearl millet roti', 'bajra bhakri'],
        category: 'Indian Breads',
        nutrients: { calories: 245, protein: 7.5, carbs: 45, fat: 3.5 },
        servingUnits: [{ unit: 'roti', grams: 60 }],
    },
    {
        label: 'Ragi Roti',
        aliases: ['finger millet roti', 'nachni roti'],
        category: 'Indian Breads',
        nutrients: { calories: 220, protein: 5.5, carbs: 44, fat: 2.5 },
        servingUnits: [{ unit: 'roti', grams: 60 }],
    },
    {
        label: 'Besan Chilla',
        aliases: ['gram flour pancake', 'chilla', 'cheela', 'besan cheela'],
        category: 'Indian Breakfast',
        nutrients: { calories: 195, protein: 9.5, carbs: 24, fat: 6.5 },
        servingUnits: [{ unit: 'piece', grams: 80 }],
    },
    {
        label: 'Moong Dal Chilla',
        aliases: ['moong cheela', 'pesarattu'],
        category: 'Indian Breakfast',
        nutrients: { calories: 170, protein: 9, carbs: 22, fat: 5 },
        servingUnits: [{ unit: 'piece', grams: 80 }],
    },

    // ── Rice & Grain Dishes ─────────────────────────────────────
    {
        label: 'Steamed White Rice (Basmati, Cooked)',
        aliases: ['chawal', 'rice', 'steamed rice', 'boiled rice', 'basmati rice'],
        category: 'Rice & Grains',
        nutrients: { calories: 130, protein: 2.7, carbs: 28.2, fat: 0.3 },
        servingUnits: [{ unit: 'katori', grams: 150 }, { unit: 'bowl', grams: 250 }],
    },
    {
        label: 'Brown Rice (Cooked)',
        aliases: ['brown chawal'],
        category: 'Rice & Grains',
        nutrients: { calories: 112, protein: 2.6, carbs: 23.5, fat: 0.9 },
        servingUnits: [{ unit: 'katori', grams: 150 }, { unit: 'bowl', grams: 250 }],
    },
    {
        label: 'Jeera Rice',
        aliases: ['cumin rice', 'zeera rice'],
        category: 'Rice & Grains',
        nutrients: { calories: 165, protein: 3, carbs: 27, fat: 5 },
        servingUnits: [{ unit: 'katori', grams: 150 }, { unit: 'bowl', grams: 250 }],
    },
    {
        label: 'Khichdi (Moong Dal Rice)',
        aliases: ['dal khichdi', 'khichri'],
        category: 'Rice & Grains',
        nutrients: { calories: 120, protein: 4.5, carbs: 19, fat: 3 },
        servingUnits: [{ unit: 'katori', grams: 150 }, { unit: 'bowl', grams: 250 }],
    },
    {
        label: 'Veg Pulao',
        aliases: ['vegetable pulao', 'pulav', 'pulao'],
        category: 'Rice & Grains',
        nutrients: { calories: 160, protein: 3.5, carbs: 26, fat: 4.5 },
        servingUnits: [{ unit: 'bowl', grams: 250 }, { unit: 'katori', grams: 150 }],
    },
    {
        label: 'Chicken Biryani',
        aliases: ['biryani', 'hyderabadi chicken biryani', 'murgh biryani'],
        category: 'Rice & Grains',
        nutrients: { calories: 175, protein: 9.5, carbs: 21, fat: 5.8 },
        servingUnits: [{ unit: 'bowl', grams: 300 }, { unit: 'plate', grams: 350 }],
    },
    {
        label: 'Veg Biryani',
        aliases: ['vegetable biryani'],
        category: 'Rice & Grains',
        nutrients: { calories: 155, protein: 3.8, carbs: 24, fat: 4.8 },
        servingUnits: [{ unit: 'bowl', grams: 300 }, { unit: 'plate', grams: 350 }],
    },
    {
        label: 'Curd Rice (Thayir Sadam)',
        aliases: ['dahi chawal', 'curd rice', 'thayir sadam'],
        category: 'Rice & Grains',
        nutrients: { calories: 125, protein: 3.5, carbs: 20, fat: 3.5 },
        servingUnits: [{ unit: 'katori', grams: 150 }, { unit: 'bowl', grams: 250 }],
    },

    // ── South Indian ────────────────────────────────────────────
    {
        label: 'Idli (Steamed Rice Cake)',
        aliases: ['idli', 'idly'],
        category: 'South Indian',
        nutrients: { calories: 146, protein: 4.5, carbs: 30, fat: 0.7 },
        servingUnits: [{ unit: 'idli', grams: 40 }, { unit: 'piece', grams: 40 }],
    },
    {
        label: 'Plain Dosa',
        aliases: ['dosa', 'sada dosa', 'dosai'],
        category: 'South Indian',
        nutrients: { calories: 168, protein: 3.9, carbs: 29, fat: 3.7 },
        servingUnits: [{ unit: 'dosa', grams: 80 }],
    },
    {
        label: 'Masala Dosa',
        aliases: ['aloo dosa', 'masala dosai'],
        category: 'South Indian',
        nutrients: { calories: 192, protein: 4, carbs: 30, fat: 6 },
        servingUnits: [{ unit: 'dosa', grams: 170 }],
    },
    {
        label: 'Uttapam (Onion/Veg)',
        aliases: ['uthappam', 'uttapam'],
        category: 'South Indian',
        nutrients: { calories: 175, protein: 4.5, carbs: 28, fat: 4.8 },
        servingUnits: [{ unit: 'piece', grams: 120 }],
    },
    {
        label: 'Sambar',
        aliases: ['sambhar', 'dal sambar'],
        category: 'South Indian',
        nutrients: { calories: 65, protein: 3, carbs: 9.5, fat: 1.5 },
        servingUnits: [{ unit: 'katori', grams: 150 }, { unit: 'bowl', grams: 220 }],
    },
    {
        label: 'Coconut Chutney',
        aliases: ['nariyal chutney', 'idli chutney'],
        category: 'South Indian',
        nutrients: { calories: 185, protein: 2.5, carbs: 8, fat: 16 },
        servingUnits: [{ unit: 'tbsp', grams: 20 }, { unit: 'katori', grams: 50 }],
    },
    {
        label: 'Medu Vada',
        aliases: ['vada', 'urad vada', 'uzhunnu vada'],
        category: 'South Indian',
        nutrients: { calories: 290, protein: 9.5, carbs: 29, fat: 15 },
        servingUnits: [{ unit: 'piece', grams: 55 }],
    },
    {
        label: 'Upma (Rava/Sooji)',
        aliases: ['upma', 'uppittu', 'suji upma', 'rava upma'],
        category: 'Indian Breakfast',
        nutrients: { calories: 145, protein: 3.5, carbs: 23, fat: 4.3 },
        servingUnits: [{ unit: 'katori', grams: 150 }, { unit: 'bowl', grams: 200 }],
    },
    {
        label: 'Poha (Flattened Rice)',
        aliases: ['poha', 'avalakki', 'kanda poha', 'chivda'],
        category: 'Indian Breakfast',
        nutrients: { calories: 130, protein: 2.8, carbs: 23, fat: 3 },
        servingUnits: [{ unit: 'katori', grams: 150 }, { unit: 'plate', grams: 200 }],
    },

    // ── Dals & Legumes ──────────────────────────────────────────
    {
        label: 'Yellow Dal Tadka (Cooked)',
        aliases: ['dal', 'toor dal', 'arhar dal', 'dal fry', 'dal tadka', 'yellow dal'],
        category: 'Dals & Legumes',
        nutrients: { calories: 115, protein: 5.8, carbs: 14, fat: 3.8 },
        servingUnits: [{ unit: 'katori', grams: 150 }, { unit: 'bowl', grams: 250 }],
    },
    {
        label: 'Moong Dal (Cooked)',
        aliases: ['green moong dal', 'yellow moong dal', 'mung dal'],
        category: 'Dals & Legumes',
        nutrients: { calories: 105, protein: 6.5, carbs: 14.5, fat: 2.2 },
        servingUnits: [{ unit: 'katori', grams: 150 }, { unit: 'bowl', grams: 250 }],
    },
    {
        label: 'Masoor Dal (Red Lentils, Cooked)',
        aliases: ['masoor dal', 'red lentil dal'],
        category: 'Dals & Legumes',
        nutrients: { calories: 112, protein: 6.8, carbs: 15.5, fat: 2.5 },
        servingUnits: [{ unit: 'katori', grams: 150 }, { unit: 'bowl', grams: 250 }],
    },
    {
        label: 'Dal Makhani',
        aliases: ['black dal', 'maa ki dal', 'urad dal makhani'],
        category: 'Dals & Legumes',
        nutrients: { calories: 155, protein: 5.8, carbs: 15, fat: 8 },
        servingUnits: [{ unit: 'katori', grams: 150 }, { unit: 'bowl', grams: 250 }],
    },
    {
        label: 'Rajma Masala (Kidney Beans Curry)',
        aliases: ['rajma', 'rajma chawal', 'kidney beans'],
        category: 'Dals & Legumes',
        nutrients: { calories: 132, protein: 6.2, carbs: 18, fat: 3.8 },
        servingUnits: [{ unit: 'katori', grams: 150 }, { unit: 'bowl', grams: 250 }],
    },
    {
        label: 'Chole / Chana Masala (Chickpea Curry)',
        aliases: ['chole', 'chana', 'chana masala', 'kabuli chana'],
        category: 'Dals & Legumes',
        nutrients: { calories: 148, protein: 6.4, carbs: 20, fat: 4.6 },
        servingUnits: [{ unit: 'katori', grams: 150 }, { unit: 'bowl', grams: 250 }],
    },
    {
        label: 'Kala Chana (Boiled)',
        aliases: ['black chickpea', 'brown chana', 'desi chana'],
        category: 'Dals & Legumes',
        nutrients: { calories: 164, protein: 8.9, carbs: 27, fat: 2.6 },
        servingUnits: [{ unit: 'katori', grams: 150 }],
    },
    {
        label: 'Sprouted Moong (Steamed/Raw)',
        aliases: ['moong sprouts', 'sprouts'],
        category: 'Dals & Legumes',
        nutrients: { calories: 85, protein: 7, carbs: 13, fat: 0.5 },
        servingUnits: [{ unit: 'katori', grams: 100 }, { unit: 'bowl', grams: 150 }],
    },
    {
        label: 'Soya Chunks (Dry)',
        aliases: ['soy chunks', 'nutrela', 'soya badi', 'meal maker'],
        category: 'High Protein',
        nutrients: { calories: 345, protein: 52, carbs: 33, fat: 0.5 },
        servingUnits: [{ unit: 'katori', grams: 30 }, { unit: 'cup', grams: 50 }],
    },
    {
        label: 'Soya Chunks (Boiled)',
        aliases: ['cooked soya chunks', 'boiled nutrela'],
        category: 'High Protein',
        nutrients: { calories: 115, protein: 17, carbs: 11, fat: 0.2 },
        servingUnits: [{ unit: 'katori', grams: 100 }],
    },

    // ── Paneer, Dairy & Eggs ────────────────────────────────────
    {
        label: 'Paneer (Indian Cottage Cheese)',
        aliases: ['paneer', 'cottage cheese', 'malai paneer'],
        category: 'Dairy & Protein',
        nutrients: { calories: 265, protein: 18.3, carbs: 1.2, fat: 20.8 },
        servingUnits: [{ unit: 'piece', grams: 25 }, { unit: 'katori', grams: 100 }],
    },
    {
        label: 'Low-Fat Paneer',
        aliases: ['diet paneer', 'toned paneer'],
        category: 'Dairy & Protein',
        nutrients: { calories: 175, protein: 21, carbs: 2, fat: 9 },
        servingUnits: [{ unit: 'katori', grams: 100 }],
    },
    {
        label: 'Palak Paneer',
        aliases: ['spinach paneer', 'saag paneer'],
        category: 'Indian Curries',
        nutrients: { calories: 145, protein: 8.5, carbs: 6, fat: 10 },
        servingUnits: [{ unit: 'katori', grams: 150 }, { unit: 'bowl', grams: 250 }],
    },
    {
        label: 'Paneer Butter Masala',
        aliases: ['paneer makhani', 'shahi paneer'],
        category: 'Indian Curries',
        nutrients: { calories: 195, protein: 7.5, carbs: 8.5, fat: 14.5 },
        servingUnits: [{ unit: 'katori', grams: 150 }, { unit: 'bowl', grams: 250 }],
    },
    {
        label: 'Paneer Bhurji',
        aliases: ['scrambled paneer'],
        category: 'Indian Curries',
        nutrients: { calories: 205, protein: 13.5, carbs: 5.5, fat: 14.5 },
        servingUnits: [{ unit: 'katori', grams: 120 }],
    },
    {
        label: 'Dahi / Curd (Plain, Whole Milk)',
        aliases: ['dahi', 'curd', 'yogurt', 'yoghurt'],
        category: 'Dairy & Protein',
        nutrients: { calories: 61, protein: 3.5, carbs: 4.7, fat: 3.3 },
        servingUnits: [{ unit: 'katori', grams: 150 }, { unit: 'cup', grams: 200 }],
    },
    {
        label: 'Chaas / Buttermilk (Salted)',
        aliases: ['chaas', 'buttermilk', 'mattha', 'taak'],
        category: 'Beverages',
        nutrients: { calories: 25, protein: 1.5, carbs: 2.5, fat: 1 },
        servingUnits: [{ unit: 'glass', grams: 250 }],
    },
    {
        label: 'Sweet Lassi',
        aliases: ['lassi', 'punjabi lassi'],
        category: 'Beverages',
        nutrients: { calories: 95, protein: 3, carbs: 14, fat: 3 },
        servingUnits: [{ unit: 'glass', grams: 250 }],
    },
    {
        label: 'Toned Milk (Cow/Buffalo)',
        aliases: ['doodh', 'milk', 'toned milk'],
        category: 'Dairy & Protein',
        nutrients: { calories: 58, protein: 3.1, carbs: 4.8, fat: 3 },
        servingUnits: [{ unit: 'glass', grams: 250 }, { unit: 'cup', grams: 200 }],
    },
    {
        label: 'Ghee (Clarified Butter)',
        aliases: ['desi ghee', 'ghee', 'cow ghee'],
        category: 'Fats & Oils',
        nutrients: { calories: 900, protein: 0, carbs: 0, fat: 100 },
        servingUnits: [{ unit: 'tsp', grams: 5 }, { unit: 'tbsp', grams: 14 }],
    },
    {
        label: 'Egg Bhurji (Indian Scrambled Eggs)',
        aliases: ['anda bhurji', 'egg bhurji'],
        category: 'Dairy & Protein',
        nutrients: { calories: 175, protein: 11.5, carbs: 3.5, fat: 12.5 },
        servingUnits: [{ unit: 'katori', grams: 120 }],
    },
    {
        label: 'Boiled Egg',
        aliases: ['anda', 'boiled anda', 'egg'],
        category: 'Dairy & Protein',
        nutrients: { calories: 155, protein: 12.6, carbs: 1.1, fat: 10.6 },
        servingUnits: [{ unit: 'egg', grams: 50 }, { unit: 'piece', grams: 50 }],
    },

    // ── Non-Veg Curries & Tandoori ──────────────────────────────
    {
        label: 'Chicken Curry (Homestyle)',
        aliases: ['murgh curry', 'chicken gravy', 'chicken masala'],
        category: 'Indian Curries',
        nutrients: { calories: 145, protein: 16, carbs: 4.5, fat: 7 },
        servingUnits: [{ unit: 'katori', grams: 150 }, { unit: 'bowl', grams: 250 }],
    },
    {
        label: 'Butter Chicken (Murgh Makhani)',
        aliases: ['butter chicken', 'chicken makhani'],
        category: 'Indian Curries',
        nutrients: { calories: 185, protein: 14, carbs: 7, fat: 11.5 },
        servingUnits: [{ unit: 'katori', grams: 150 }, { unit: 'bowl', grams: 250 }],
    },
    {
        label: 'Chicken Tikka (Tandoori)',
        aliases: ['tandoori chicken', 'chicken tikka', 'grilled chicken'],
        category: 'High Protein',
        nutrients: { calories: 165, protein: 25, carbs: 3, fat: 5.5 },
        servingUnits: [{ unit: 'piece', grams: 45 }, { unit: 'plate', grams: 200 }],
    },
    {
        label: 'Fish Curry (Indian Style)',
        aliases: ['machli', 'fish masala', 'fish curry'],
        category: 'Indian Curries',
        nutrients: { calories: 135, protein: 15, carbs: 4, fat: 6.5 },
        servingUnits: [{ unit: 'katori', grams: 150 }, { unit: 'bowl', grams: 250 }],
    },
    {
        label: 'Mutton Curry',
        aliases: ['lamb curry', 'goat curry', 'gosht'],
        category: 'Indian Curries',
        nutrients: { calories: 195, protein: 17, carbs: 4, fat: 12.5 },
        servingUnits: [{ unit: 'katori', grams: 150 }, { unit: 'bowl', grams: 250 }],
    },

    // ── Sabzi / Vegetables ──────────────────────────────────────
    {
        label: 'Aloo Gobi',
        aliases: ['potato cauliflower', 'gobhi aloo'],
        category: 'Sabzi',
        nutrients: { calories: 95, protein: 2.2, carbs: 13, fat: 3.8 },
        servingUnits: [{ unit: 'katori', grams: 150 }],
    },
    {
        label: 'Bhindi Masala (Okra)',
        aliases: ['bhindi', 'ladyfinger', 'okra'],
        category: 'Sabzi',
        nutrients: { calories: 88, protein: 2.5, carbs: 9.5, fat: 4.5 },
        servingUnits: [{ unit: 'katori', grams: 120 }],
    },
    {
        label: 'Baingan Bharta',
        aliases: ['eggplant bharta', 'brinjal bharta'],
        category: 'Sabzi',
        nutrients: { calories: 92, protein: 1.8, carbs: 9, fat: 5.5 },
        servingUnits: [{ unit: 'katori', grams: 150 }],
    },
    {
        label: 'Mix Veg Sabzi',
        aliases: ['mixed vegetable curry', 'mix veg'],
        category: 'Sabzi',
        nutrients: { calories: 105, protein: 2.8, carbs: 11, fat: 5.5 },
        servingUnits: [{ unit: 'katori', grams: 150 }],
    },
    {
        label: 'Kadhi Pakora',
        aliases: ['kadhi', 'punjabi kadhi'],
        category: 'Indian Curries',
        nutrients: { calories: 110, protein: 3.5, carbs: 11, fat: 5.8 },
        servingUnits: [{ unit: 'katori', grams: 150 }, { unit: 'bowl', grams: 250 }],
    },

    // ── Snacks & Drinks ─────────────────────────────────────────
    {
        label: 'Samosa (Potato, Fried)',
        aliases: ['samosa', 'punjabi samosa'],
        category: 'Indian Snacks',
        nutrients: { calories: 262, protein: 4.5, carbs: 32, fat: 13 },
        servingUnits: [{ unit: 'piece', grams: 80 }],
    },
    {
        label: 'Makhana (Roasted Fox Nuts)',
        aliases: ['makhana', 'fox nuts', 'lotus seeds'],
        category: 'Indian Snacks',
        nutrients: { calories: 347, protein: 9.7, carbs: 76.9, fat: 0.1 },
        servingUnits: [{ unit: 'katori', grams: 25 }, { unit: 'bowl', grams: 35 }],
    },
    {
        label: 'Roasted Chana (Bhuna Chana)',
        aliases: ['bhuna chana', 'roasted gram', 'chana snack'],
        category: 'Indian Snacks',
        nutrients: { calories: 369, protein: 22.5, carbs: 58, fat: 5.2 },
        servingUnits: [{ unit: 'katori', grams: 35 }, { unit: 'handful', grams: 30 }],
    },
    {
        label: 'Peanut Chikki',
        aliases: ['chikki', 'moongfali chikki', 'groundnut chikki'],
        category: 'Indian Snacks',
        nutrients: { calories: 475, protein: 13, carbs: 52, fat: 24 },
        servingUnits: [{ unit: 'piece', grams: 25 }],
    },
    {
        label: 'Sattu Drink (Roasted Gram Flour)',
        aliases: ['sattu', 'sattu sharbat', 'chana sattu'],
        category: 'High Protein',
        nutrients: { calories: 372, protein: 21, carbs: 60, fat: 5.5 },
        servingUnits: [{ unit: 'tbsp', grams: 15 }, { unit: 'glass', grams: 40 }],
    },
    {
        label: 'Masala Chai (With Milk & Sugar)',
        aliases: ['chai', 'tea', 'milk tea', 'indian tea'],
        category: 'Beverages',
        nutrients: { calories: 48, protein: 1.6, carbs: 6.8, fat: 1.6 },
        servingUnits: [{ unit: 'cup', grams: 150 }],
    },
    {
        label: 'Banana (Robusta / Yelakki)',
        aliases: ['kela', 'banana'],
        category: 'Fruits',
        nutrients: { calories: 89, protein: 1.1, carbs: 22.8, fat: 0.3 },
        servingUnits: [{ unit: 'piece', grams: 118 }],
    },
    {
        label: 'Oats (Rolled, Dry)',
        aliases: ['oats', 'masala oats', 'rolled oats'],
        category: 'Rice & Grains',
        nutrients: { calories: 389, protein: 16.9, carbs: 66.3, fat: 6.9 },
        servingUnits: [{ unit: 'katori', grams: 40 }, { unit: 'cup', grams: 80 }],
    },
];

const seedIndianFoods = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log('MongoDB connected for seeding Indian foods...');

        const ops = indianFoods.map((food) => ({
            updateOne: {
                filter: { label: food.label, source: 'local' },
                update: {
                    $set: {
                        ...food,
                        source: 'local',
                        isCustom: false,
                        createdBy: null,
                    },
                },
                upsert: true,
            },
        }));

        const result = await FoodItem.bulkWrite(ops);
        console.log(
            `✅ Seeded Indian foods: ${result.upsertedCount} inserted, ${result.modifiedCount} updated (${indianFoods.length} total)`
        );
        process.exit(0);
    } catch (error) {
        console.error('Indian food seed error:', error.message);
        process.exit(1);
    }
};

if (require.main === module) {
    seedIndianFoods();
}

module.exports = { indianFoods, seedIndianFoods };
