import { useState, useEffect, useCallback } from 'react';
import { useAuth }                           from '../../context/AuthContext';
import { nutritionAPI }                      from '../../api';
import Spinner                               from '../../components/common/Spinner';
import toast                                 from 'react-hot-toast';

const MEALS = ['Breakfast', 'Lunch', 'Dinner', 'Snacks'];

const SOURCE_LABELS = {
    custom:        { text: 'MY FOOD',        className: 'bg-cta text-cta-ink border-cta' },
    local:         { text: 'INDIAN / LOCAL', className: 'bg-stone border-border text-ink' },
    usda:          { text: 'USDA',           className: 'bg-card border-border text-muted' },
    openfoodfacts: { text: 'OFF',            className: 'bg-card border-border text-muted' },
};

const MacroBar = ({ label, value, max, color }) => (
    <div>
        <div className="flex justify-between text-[11px] uppercase tracking-[0.14em] mb-1.5">
            <span className="text-muted">{label}</span>
            <span className="text-ink font-semibold">{value}g / {max}g</span>
        </div>
        <div className="h-2 bg-stone-soft border border-border/60 rounded-full overflow-hidden">
            <div
                className={`h-full rounded-full transition-all ${color}`}
                style={{ width: `${Math.min((value / max) * 100, 100)}%` }}
            />
        </div>
    </div>
);

const EMPTY_MANUAL_FORM = {
    label:        '',
    calories:     '',
    protein:      '',
    carbs:        '',
    fat:          '',
    servingUnit:  'serving',
    servingGrams: '100',
    saveToMyFoods: true,
};

const NutritionPage = () => {
    const { user } = useAuth();
    const today    = new Date().toISOString().split('T')[0];

    const [selectedDate,  setSelectedDate]  = useState(today);
    const [dailyLog,      setDailyLog]      = useState(null);
    const [loading,       setLoading]       = useState(true);
    const [selectedMeal,  setSelectedMeal]  = useState('Breakfast');

    // Add food mode: 'search' | 'manual'
    const [addMode,       setAddMode]       = useState('search');

    // Search state
    const [searchQuery,   setSearchQuery]   = useState('');
    const [searchResults, setSearchResults] = useState([]);
    const [searchMeta,    setSearchMeta]    = useState(null);
    const [hasSearched,   setHasSearched]   = useState(false);
    const [searching,     setSearching]     = useState(false);

    // Selected food & unit scaling state
    const [selectedFood,  setSelectedFood]  = useState(null);
    const [selectedUnit,  setSelectedUnit]  = useState('g');
    const [gramsPerUnit,  setGramsPerUnit]  = useState(1);
    const [quantity,      setQuantity]      = useState(100);
    const [logging,       setLogging]       = useState(false);

    // Custom / saved foods state
    const [customFoods,   setCustomFoods]   = useState([]);
    const [manualForm,    setManualForm]    = useState(EMPTY_MANUAL_FORM);

    const fetchDailyLog = useCallback(async () => {
        try {
            setLoading(true);
            const res = await nutritionAPI.getDailyLog(user._id, selectedDate);
            setDailyLog(res.data);
        } catch {
            toast.error('Failed to load nutrition data');
        } finally {
            setLoading(false);
        }
    }, [user._id, selectedDate]);

    const fetchCustomFoods = useCallback(async () => {
        try {
            const res = await nutritionAPI.getCustomFoods();
            setCustomFoods(Array.isArray(res.data) ? res.data : []);
        } catch {
            // Non-blocking: ignore custom food fetch errors silently
        }
    }, []);

    useEffect(() => {
        fetchDailyLog();
    }, [fetchDailyLog]);

    useEffect(() => {
        fetchCustomFoods();
    }, [fetchCustomFoods]);

    const selectFoodItem = (food) => {
        setSelectedFood(food);
        const firstUnit = food.servingUnits?.[0];
        if (firstUnit && firstUnit.unit && firstUnit.grams > 0) {
            setSelectedUnit(firstUnit.unit);
            setGramsPerUnit(firstUnit.grams);
            setQuantity(1);
        } else {
            setSelectedUnit('g');
            setGramsPerUnit(1);
            setQuantity(100);
        }
    };

    const handleUnitChange = (unitName) => {
        if (!selectedFood) return;
        if (unitName === 'g') {
            setSelectedUnit('g');
            setGramsPerUnit(1);
            setQuantity(100);
            return;
        }
        const match = (selectedFood.servingUnits || []).find((u) => u.unit === unitName);
        if (match) {
            setSelectedUnit(match.unit);
            setGramsPerUnit(match.grams);
            setQuantity(1);
        }
    };

    const handleSearch = async () => {
        const trimmed = searchQuery.trim();
        if (!trimmed) return;
        setSearching(true);
        setHasSearched(true);
        setSelectedFood(null);
        try {
            const res = await nutritionAPI.search(trimmed);
            if (Array.isArray(res.data)) {
                setSearchResults(res.data);
                setSearchMeta(null);
            } else {
                setSearchResults(res.data.results || []);
                setSearchMeta(res.data.meta || null);
            }
        } catch {
            setSearchResults([]);
            setSearchMeta({
                degraded: true,
                warnings: ['Food search is currently unreachable. You can still add food manually below.'],
            });
            toast.error('Food search failed — try manual entry');
        } finally {
            setSearching(false);
        }
    };

    const handleLogFood = async () => {
        if (!selectedFood) return toast.error('Select a food first');
        if (!quantity || Number(quantity) <= 0) return toast.error('Enter a valid quantity');
        setLogging(true);
        try {
            await nutritionAPI.logFood({
                date:          selectedDate,
                mealType:      selectedMeal,
                foodName:      selectedFood.label,
                quantity:      Number(quantity),
                unit:          selectedUnit,
                gramsPerUnit:  gramsPerUnit,
                calories:      selectedFood.nutrients.calories,
                protein:       selectedFood.nutrients.protein,
                carbohydrates: selectedFood.nutrients.carbs,
                fat:           selectedFood.nutrients.fat,
            });
            toast.success('Food logged!');
            setSelectedFood(null);
            setSearchResults([]);
            setSearchMeta(null);
            setHasSearched(false);
            setSearchQuery('');
            fetchDailyLog();
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to log food');
        } finally {
            setLogging(false);
        }
    };

    const handleManualSubmit = async (e) => {
        e.preventDefault();
        const label = manualForm.label.trim();
        if (!label) return toast.error('Enter a food name');

        const calories = Number(manualForm.calories) || 0;
        const protein  = Number(manualForm.protein)  || 0;
        const carbs    = Number(manualForm.carbs)    || 0;
        const fat      = Number(manualForm.fat)      || 0;
        const unit     = manualForm.servingUnit.trim() || 'serving';
        const grams    = Number(manualForm.servingGrams) > 0 ? Number(manualForm.servingGrams) : 100;

        setLogging(true);
        try {
            if (manualForm.saveToMyFoods) {
                await nutritionAPI.createCustomFood({
                    label,
                    calories,
                    protein,
                    carbs,
                    fat,
                    servingUnit:  unit,
                    servingGrams: grams,
                });
                fetchCustomFoods();
            }

            await nutritionAPI.logFood({
                date:          selectedDate,
                mealType:      selectedMeal,
                foodName:      label,
                quantity:      1,
                unit,
                gramsPerUnit:  grams,
                isDirectEntry: true,
                calories,
                protein,
                carbohydrates: carbs,
                fat,
            });

            toast.success(
                manualForm.saveToMyFoods
                    ? 'Food logged & saved to My Foods!'
                    : 'Food logged!'
            );
            setManualForm(EMPTY_MANUAL_FORM);
            fetchDailyLog();
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to log custom food');
        } finally {
            setLogging(false);
        }
    };

    const handleDeleteCustomFood = async (foodId, e) => {
        e.stopPropagation();
        const rawId = String(foodId).replace(/^custom-/, '');
        try {
            await nutritionAPI.deleteCustomFood(rawId);
            setCustomFoods((prev) => prev.filter((f) => f.id !== foodId));
            if (selectedFood?.id === foodId) {
                setSelectedFood(null);
            }
            toast.success('Removed from My Foods');
        } catch {
            toast.error('Failed to delete custom food');
        }
    };

    const handleDelete = async (entryId) => {
        try {
            await nutritionAPI.deleteEntry(entryId);
            toast.success('Entry removed');
            fetchDailyLog();
        } catch {
            toast.error('Failed to delete entry');
        }
    };

    const openManualWithQuery = () => {
        setManualForm((prev) => ({
            ...prev,
            label: searchQuery.trim() || prev.label,
        }));
        setAddMode('manual');
    };

    const totals = dailyLog?.totals || {
        calories: 0, protein: 0, carbohydrates: 0, fat: 0,
    };

    const previewGrams  = Math.round((Number(quantity) || 0) * gramsPerUnit);
    const previewFactor = previewGrams / 100;

    if (loading) return (
        <div className="flex justify-center items-center h-64">
            <Spinner size="lg" />
        </div>
    );

    return (
        <div className="max-w-5xl mx-auto space-y-8">

            {/* Editorial Header */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-border pb-6">
                <div>
                    <p className="text-[10px] uppercase tracking-[0.22em] text-muted">
                        FUEL & MACRONUTRIENTS
                    </p>
                    <h1 className="font-display font-black text-3xl sm:text-5xl uppercase tracking-wide text-ink mt-1">
                        NUTRITION
                    </h1>
                </div>
                <input
                    type="date"
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    className="bg-card border border-border rounded-full px-5 py-2.5 text-xs uppercase tracking-[0.14em] text-ink focus:border-ink"
                />
            </div>

            {/* Daily Summary */}
            <div className="bg-card border border-border rounded-sm p-6 sm:p-8">
                <div className="flex items-center justify-between mb-6">
                    <h2 className="font-display font-bold text-base uppercase tracking-wider text-ink">
                        Daily Summary
                    </h2>
                    <span className="px-3 py-1 rounded-full bg-stone-soft border border-border text-[10px] uppercase tracking-[0.16em] text-muted">
                        {selectedDate}
                    </span>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                    {[
                        { label: 'Calories', value: totals.calories,      unit: 'kcal', dark: true  },
                        { label: 'Protein',  value: totals.protein,       unit: 'g',    dark: false },
                        { label: 'Carbs',    value: totals.carbohydrates, unit: 'g',    dark: false },
                        { label: 'Fat',      value: totals.fat,           unit: 'g',    dark: true  },
                    ].map((macro) => (
                        <div
                            key={macro.label}
                            className={`rounded-sm p-5 border ${
                                macro.dark
                                    ? 'bg-cta border-cta text-cta-ink'
                                    : 'bg-stone border-border text-ink'
                            }`}
                        >
                            <p className={`text-[10px] uppercase tracking-[0.18em] ${
                                macro.dark ? 'opacity-70' : 'text-muted'
                            }`}>
                                {macro.label} ({macro.unit})
                            </p>
                            <p className="font-display text-3xl font-bold mt-2">
                                {macro.value}
                            </p>
                        </div>
                    ))}
                </div>

                <div className="space-y-4">
                    <MacroBar label="Protein"       value={totals.protein}       max={200} color="bg-cta" />
                    <MacroBar label="Carbohydrates" value={totals.carbohydrates} max={300} color="bg-neutral-500" />
                    <MacroBar label="Fat"           value={totals.fat}           max={100} color="bg-amber-600" />
                </div>
            </div>

            {/* Add Food */}
            <div className="bg-card border border-border rounded-sm p-6 sm:p-8 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <h2 className="font-display font-bold text-base uppercase tracking-wider text-ink">
                        Add Food
                    </h2>
                    <div className="flex gap-2">
                        <button
                            type="button"
                            onClick={() => setAddMode('search')}
                            className={`px-3.5 py-1.5 rounded-full text-[10px] uppercase tracking-[0.16em] font-medium border transition ${
                                addMode === 'search'
                                    ? 'bg-cta border-cta text-cta-ink'
                                    : 'bg-canvas border-border text-muted hover:border-ink hover:text-ink'
                            }`}
                        >
                            Search Database
                        </button>
                        <button
                            type="button"
                            onClick={() => setAddMode('manual')}
                            className={`px-3.5 py-1.5 rounded-full text-[10px] uppercase tracking-[0.16em] font-medium border transition ${
                                addMode === 'manual'
                                    ? 'bg-cta border-cta text-cta-ink'
                                    : 'bg-canvas border-border text-muted hover:border-ink hover:text-ink'
                            }`}
                        >
                            Manual / Custom
                        </button>
                    </div>
                </div>

                {/* Meal Selector */}
                <div className="flex gap-2 flex-wrap">
                    {MEALS.map((meal) => (
                        <button
                            key={meal}
                            type="button"
                            onClick={() => setSelectedMeal(meal)}
                            className={`px-4 py-1.5 rounded-full text-[10px] uppercase tracking-[0.16em] font-medium border transition ${
                                selectedMeal === meal
                                    ? 'bg-cta border-cta text-cta-ink'
                                    : 'bg-canvas border-border text-muted hover:border-ink hover:text-ink'
                            }`}
                        >
                            {meal}
                        </button>
                    ))}
                </div>

                {addMode === 'search' ? (
                    <>
                        {/* Search Bar */}
                        <div className="flex flex-col sm:flex-row gap-2">
                            <input
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                                placeholder="Search food... e.g. roti, dal, paneer, banana, chicken"
                                className="flex-1 bg-canvas border border-border rounded-full px-5 py-3 text-sm text-ink placeholder-muted/70 focus:border-ink"
                            />
                            <button
                                type="button"
                                onClick={handleSearch}
                                disabled={searching}
                                className="bg-cta text-cta-ink px-7 py-3 rounded-full text-[10px] font-semibold uppercase tracking-[0.18em] hover:opacity-85 transition disabled:opacity-50 flex items-center justify-center"
                            >
                                {searching ? <Spinner size="sm" light /> : 'Search'}
                            </button>
                        </div>

                        {/* My Saved Foods Quick Pick */}
                        {customFoods.length > 0 && !selectedFood && searchResults.length === 0 && (
                            <div className="space-y-2">
                                <p className="text-[10px] uppercase tracking-[0.18em] text-muted">
                                    My Saved Foods
                                </p>
                                <div className="flex flex-wrap gap-2">
                                    {customFoods.map((food) => (
                                        <div
                                            key={food.id}
                                            onClick={() => selectFoodItem(food)}
                                            className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-canvas border border-border text-xs text-ink cursor-pointer hover:border-ink transition"
                                        >
                                            <span>{food.label}</span>
                                            <span className="text-muted text-[10px]">
                                                {food.nutrients.calories} kcal/100g
                                            </span>
                                            <button
                                                type="button"
                                                onClick={(e) => handleDeleteCustomFood(food.id, e)}
                                                className="text-muted hover:text-red-500 transition leading-none"
                                                aria-label={`Remove ${food.label}`}
                                            >
                                                ✕
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Degraded API Warning Banner */}
                        {searchMeta?.degraded && searchMeta.warnings?.length > 0 && (
                            <div className="bg-amber-500/10 border border-amber-500/40 rounded-sm px-4 py-3 text-xs text-ink flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                <div className="space-y-0.5">
                                    {searchMeta.warnings.map((w, idx) => (
                                        <p key={idx}>{w}</p>
                                    ))}
                                </div>
                                <button
                                    type="button"
                                    onClick={openManualWithQuery}
                                    className="text-[10px] uppercase tracking-[0.16em] font-semibold underline whitespace-nowrap self-start sm:self-center"
                                >
                                    Add Manually →
                                </button>
                            </div>
                        )}

                        {/* Cache Hint */}
                        {searchMeta?.cached && !searchMeta?.degraded && searchResults.length > 0 && (
                            <p className="text-[10px] uppercase tracking-[0.16em] text-muted">
                                Showing instant cached & local results
                            </p>
                        )}

                        {/* Empty State */}
                        {hasSearched && !searching && searchResults.length === 0 && (
                            <div className="bg-canvas border border-border rounded-sm p-6 text-center space-y-3">
                                <p className="text-ink text-sm font-medium">
                                    No foods found for &ldquo;{searchQuery.trim()}&rdquo;
                                </p>
                                <p className="text-muted text-xs">
                                    Try another name (e.g. &ldquo;chapati&rdquo;, &ldquo;dahi&rdquo;, &ldquo;dal&rdquo;) or add it manually to save for next time.
                                </p>
                                <button
                                    type="button"
                                    onClick={openManualWithQuery}
                                    className="bg-cta text-cta-ink px-5 py-2 rounded-full text-[10px] font-semibold uppercase tracking-[0.18em] hover:opacity-85 transition"
                                >
                                    Add Manually →
                                </button>
                            </div>
                        )}

                        {/* Search Results */}
                        {searchResults.length > 0 && (
                            <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                                {searchResults.map((food) => {
                                    const itemKey = food.id || food.fdcId;
                                    const isSelected = (selectedFood?.id || selectedFood?.fdcId) === itemKey;
                                    const badge = SOURCE_LABELS[food.source] || SOURCE_LABELS.usda;
                                    return (
                                        <div
                                            key={itemKey}
                                            onClick={() => selectFoodItem(food)}
                                            className={`p-4 rounded-sm border cursor-pointer transition ${
                                                isSelected
                                                    ? 'border-ink bg-stone'
                                                    : 'border-border bg-canvas hover:border-ink'
                                            }`}
                                        >
                                            <div className="flex items-start justify-between gap-2">
                                                <div className="space-y-1">
                                                    <div className="flex items-center gap-2 flex-wrap">
                                                        <p className="text-ink text-sm font-medium">
                                                            {food.label}
                                                        </p>
                                                        <span className={`px-2 py-0.5 rounded-full border text-[9px] uppercase tracking-[0.16em] font-semibold ${badge.className}`}>
                                                            {badge.text}
                                                        </span>
                                                    </div>
                                                    <p className="text-muted text-xs uppercase tracking-[0.1em]">
                                                        P:{food.nutrients.protein}g · C:{food.nutrients.carbs}g · F:{food.nutrients.fat}g
                                                        <span className="ml-1">(per 100g)</span>
                                                        {food.servingUnits?.length > 0 && (
                                                            <span className="ml-2">
                                                                · 1 {food.servingUnits[0].unit} = {food.servingUnits[0].grams}g
                                                            </span>
                                                        )}
                                                    </p>
                                                </div>
                                                <span className="px-2.5 py-0.5 rounded-full bg-card border border-border text-ink text-[11px] font-bold whitespace-nowrap">
                                                    {food.nutrients.calories} kcal
                                                </span>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}

                        {/* Log Selected Food */}
                        {selectedFood && (
                            <div className="bg-stone border border-ink rounded-sm p-5 space-y-4">
                                <div className="flex items-start justify-between gap-2">
                                    <p className="text-ink font-semibold text-sm uppercase tracking-wide">
                                        Selected: {selectedFood.label}
                                    </p>
                                    <button
                                        type="button"
                                        onClick={() => setSelectedFood(null)}
                                        className="text-muted hover:text-ink text-xs"
                                    >
                                        Clear
                                    </button>
                                </div>

                                {/* Serving Unit Selector */}
                                <div className="flex flex-wrap gap-2">
                                    {(selectedFood.servingUnits || []).map((u) => (
                                        <button
                                            key={u.unit}
                                            type="button"
                                            onClick={() => handleUnitChange(u.unit)}
                                            className={`px-3 py-1 rounded-full text-[10px] uppercase tracking-[0.14em] border transition ${
                                                selectedUnit === u.unit
                                                    ? 'bg-cta border-cta text-cta-ink'
                                                    : 'bg-card border-border text-muted hover:border-ink hover:text-ink'
                                            }`}
                                        >
                                            {u.unit} ({u.grams}g)
                                        </button>
                                    ))}
                                    <button
                                        type="button"
                                        onClick={() => handleUnitChange('g')}
                                        className={`px-3 py-1 rounded-full text-[10px] uppercase tracking-[0.14em] border transition ${
                                            selectedUnit === 'g'
                                                ? 'bg-cta border-cta text-cta-ink'
                                                : 'bg-card border-border text-muted hover:border-ink hover:text-ink'
                                        }`}
                                    >
                                        grams (g)
                                    </button>
                                </div>

                                <div className="flex items-center gap-4">
                                    <div className="flex-1">
                                        <label className="block text-[10px] uppercase tracking-[0.18em] text-muted mb-1">
                                            Quantity ({selectedUnit})
                                        </label>
                                        <input
                                            type="number"
                                            min="0.1"
                                            step={selectedUnit === 'g' ? '1' : '0.5'}
                                            value={quantity}
                                            onChange={(e) => setQuantity(Number(e.target.value))}
                                            className="w-full bg-card border border-border rounded-lg px-3.5 py-2 text-ink text-sm focus:border-ink"
                                        />
                                    </div>
                                    <div className="text-right">
                                        <p className="font-display text-ink font-bold text-xl">
                                            {Math.round(selectedFood.nutrients.calories * previewFactor)} kcal
                                        </p>
                                        <p className="text-muted text-[10px] uppercase tracking-[0.14em]">
                                            P:{Math.round(selectedFood.nutrients.protein * previewFactor)}g ·{' '}
                                            C:{Math.round(selectedFood.nutrients.carbs * previewFactor)}g ·{' '}
                                            F:{Math.round(selectedFood.nutrients.fat * previewFactor)}g
                                        </p>
                                        {selectedUnit !== 'g' && (
                                            <p className="text-muted text-[10px] uppercase tracking-[0.14em]">
                                                ({previewGrams}g total)
                                            </p>
                                        )}
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={handleLogFood}
                                    disabled={logging}
                                    className="w-full bg-cta text-cta-ink text-[10px] font-semibold uppercase tracking-[0.18em] py-3 rounded-full hover:opacity-85 transition disabled:opacity-50 flex items-center justify-center gap-2"
                                >
                                    {logging ? <Spinner size="sm" light /> : `Add to ${selectedMeal} →`}
                                </button>
                            </div>
                        )}
                    </>
                ) : (
                    /* Manual / Custom Food Form */
                    <form onSubmit={handleManualSubmit} className="space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div className="sm:col-span-2">
                                <label className="block text-[10px] uppercase tracking-[0.18em] text-muted mb-1">
                                    Food Name
                                </label>
                                <input
                                    required
                                    value={manualForm.label}
                                    onChange={(e) => setManualForm({ ...manualForm, label: e.target.value })}
                                    placeholder="e.g. Homemade Dal Tadka, Amul Dahi, Protein Shake"
                                    className="w-full bg-canvas border border-border rounded-lg px-4 py-2.5 text-sm text-ink placeholder-muted/70 focus:border-ink"
                                />
                            </div>
                            <div>
                                <label className="block text-[10px] uppercase tracking-[0.18em] text-muted mb-1">
                                    Serving Unit (optional)
                                </label>
                                <input
                                    value={manualForm.servingUnit}
                                    onChange={(e) => setManualForm({ ...manualForm, servingUnit: e.target.value })}
                                    placeholder="e.g. katori, roti, bowl, piece"
                                    className="w-full bg-canvas border border-border rounded-lg px-4 py-2.5 text-sm text-ink placeholder-muted/70 focus:border-ink"
                                />
                            </div>
                            <div>
                                <label className="block text-[10px] uppercase tracking-[0.18em] text-muted mb-1">
                                    Serving Weight (grams)
                                </label>
                                <input
                                    type="number"
                                    min="1"
                                    value={manualForm.servingGrams}
                                    onChange={(e) => setManualForm({ ...manualForm, servingGrams: e.target.value })}
                                    placeholder="100"
                                    className="w-full bg-canvas border border-border rounded-lg px-4 py-2.5 text-sm text-ink placeholder-muted/70 focus:border-ink"
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                            <div>
                                <label className="block text-[10px] uppercase tracking-[0.18em] text-muted mb-1">
                                    Calories (kcal)
                                </label>
                                <input
                                    type="number"
                                    min="0"
                                    required
                                    value={manualForm.calories}
                                    onChange={(e) => setManualForm({ ...manualForm, calories: e.target.value })}
                                    placeholder="0"
                                    className="w-full bg-canvas border border-border rounded-lg px-3.5 py-2.5 text-sm text-ink focus:border-ink"
                                />
                            </div>
                            <div>
                                <label className="block text-[10px] uppercase tracking-[0.18em] text-muted mb-1">
                                    Protein (g)
                                </label>
                                <input
                                    type="number"
                                    min="0"
                                    value={manualForm.protein}
                                    onChange={(e) => setManualForm({ ...manualForm, protein: e.target.value })}
                                    placeholder="0"
                                    className="w-full bg-canvas border border-border rounded-lg px-3.5 py-2.5 text-sm text-ink focus:border-ink"
                                />
                            </div>
                            <div>
                                <label className="block text-[10px] uppercase tracking-[0.18em] text-muted mb-1">
                                    Carbs (g)
                                </label>
                                <input
                                    type="number"
                                    min="0"
                                    value={manualForm.carbs}
                                    onChange={(e) => setManualForm({ ...manualForm, carbs: e.target.value })}
                                    placeholder="0"
                                    className="w-full bg-canvas border border-border rounded-lg px-3.5 py-2.5 text-sm text-ink focus:border-ink"
                                />
                            </div>
                            <div>
                                <label className="block text-[10px] uppercase tracking-[0.18em] text-muted mb-1">
                                    Fat (g)
                                </label>
                                <input
                                    type="number"
                                    min="0"
                                    value={manualForm.fat}
                                    onChange={(e) => setManualForm({ ...manualForm, fat: e.target.value })}
                                    placeholder="0"
                                    className="w-full bg-canvas border border-border rounded-lg px-3.5 py-2.5 text-sm text-ink focus:border-ink"
                                />
                            </div>
                        </div>

                        <label className="flex items-center gap-2 text-xs text-muted cursor-pointer select-none">
                            <input
                                type="checkbox"
                                checked={manualForm.saveToMyFoods}
                                onChange={(e) => setManualForm({ ...manualForm, saveToMyFoods: e.target.checked })}
                                className="accent-black"
                            />
                            Save to My Foods for future searches
                        </label>

                        <button
                            type="submit"
                            disabled={logging}
                            className="w-full bg-cta text-cta-ink text-[10px] font-semibold uppercase tracking-[0.18em] py-3 rounded-full hover:opacity-85 transition disabled:opacity-50 flex items-center justify-center gap-2"
                        >
                            {logging ? <Spinner size="sm" light /> : `Log to ${selectedMeal} →`}
                        </button>
                    </form>
                )}
            </div>

            {/* Daily Meals */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {MEALS.map((meal) => {
                    const entries = dailyLog?.grouped?.[meal] || [];
                    return (
                        <div
                            key={meal}
                            className="bg-card border border-border rounded-sm p-6"
                        >
                            <div className="flex items-center justify-between pb-3 mb-4 border-b border-border">
                                <h3 className="font-display font-bold text-sm uppercase tracking-wider text-ink">
                                    {meal}
                                </h3>
                                <span className="px-2.5 py-0.5 rounded-full bg-stone-soft border border-border text-[10px] uppercase tracking-[0.14em] text-ink font-semibold">
                                    {entries.reduce((a, e) => a + e.calories, 0)} kcal
                                </span>
                            </div>

                            {entries.length === 0 ? (
                                <p className="text-muted text-xs uppercase tracking-[0.14em] py-4">
                                    Nothing logged yet
                                </p>
                            ) : (
                                <div className="space-y-2">
                                    {entries.map((entry) => (
                                        <div
                                            key={entry._id}
                                            className="flex items-center justify-between bg-canvas border border-border/70 rounded-sm px-4 py-2.5"
                                        >
                                            <div>
                                                <p className="text-ink text-sm font-medium">{entry.foodName}</p>
                                                <p className="text-muted text-[11px]">
                                                    {entry.quantity} {entry.unit}
                                                    {entry.grams && entry.unit !== 'g' ? ` (${entry.grams}g)` : ''}
                                                    {' '}· P:{entry.protein}g C:{entry.carbohydrates}g F:{entry.fat}g
                                                </p>
                                            </div>
                                            <div className="flex items-center gap-3">
                                                <span className="text-ink text-xs font-semibold">
                                                    {entry.calories} kcal
                                                </span>
                                                <button
                                                    type="button"
                                                    onClick={() => handleDelete(entry._id)}
                                                    className="text-muted hover:text-red-500 transition text-sm"
                                                >
                                                    ✕
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

export default NutritionPage;
