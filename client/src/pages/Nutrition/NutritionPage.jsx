import { useState, useEffect, useCallback } from 'react';
import { useAuth }                           from '../../context/AuthContext';
import { nutritionAPI }                      from '../../api';
import Spinner                               from '../../components/common/Spinner';
import toast                                 from 'react-hot-toast';

const MEALS = ['Breakfast', 'Lunch', 'Dinner', 'Snacks'];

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

const NutritionPage = () => {
    const { user }  = useAuth();
    const today     = new Date().toISOString().split('T')[0];

    const [selectedDate,  setSelectedDate]  = useState(today);
    const [dailyLog,      setDailyLog]      = useState(null);
    const [searchQuery,   setSearchQuery]   = useState('');
    const [searchResults, setSearchResults] = useState([]);
    const [searching,     setSearching]     = useState(false);
    const [loading,       setLoading]       = useState(true);
    const [selectedMeal,  setSelectedMeal]  = useState('Breakfast');
    const [selectedFood,  setSelectedFood]  = useState(null);
    const [quantity,      setQuantity]      = useState(100);
    const [logging,       setLogging]       = useState(false);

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

    useEffect(() => {
        fetchDailyLog();
    }, [fetchDailyLog]);

    const handleSearch = async () => {
        if (!searchQuery.trim()) return;
        setSearching(true);
        try {
            const res = await nutritionAPI.search(searchQuery);
            setSearchResults(res.data);
        } catch {
            toast.error('Food search failed');
        } finally {
            setSearching(false);
        }
    };

    const handleLogFood = async () => {
        if (!selectedFood) return toast.error('Select a food first');
        setLogging(true);
        try {
            await nutritionAPI.logFood({
                date:          selectedDate,
                mealType:      selectedMeal,
                foodName:      selectedFood.label,
                quantity,
                unit:          'g',
                calories:      selectedFood.nutrients.calories,
                protein:       selectedFood.nutrients.protein,
                carbohydrates: selectedFood.nutrients.carbs,
                fat:           selectedFood.nutrients.fat,
            });
            toast.success('Food logged!');
            setSelectedFood(null);
            setSearchResults([]);
            setSearchQuery('');
            fetchDailyLog();
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to log food');
        } finally {
            setLogging(false);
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

    const totals = dailyLog?.totals || {
        calories: 0, protein: 0, carbohydrates: 0, fat: 0,
    };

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

            {/* Food Search */}
            <div className="bg-card border border-border rounded-sm p-6 sm:p-8 space-y-5">
                <div className="flex items-center justify-between">
                    <h2 className="font-display font-bold text-base uppercase tracking-wider text-ink">
                        Add Food
                    </h2>
                    <span className="text-[10px] uppercase tracking-[0.18em] text-muted">
                        DATABASE SEARCH
                    </span>
                </div>

                {/* Meal Selector */}
                <div className="flex gap-2 flex-wrap">
                    {MEALS.map((meal) => (
                        <button
                            key={meal}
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

                {/* Search Bar */}
                <div className="flex flex-col sm:flex-row gap-2">
                    <input
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                        placeholder="Search food... e.g. banana, chicken"
                        className="flex-1 bg-canvas border border-border rounded-full px-5 py-3 text-sm text-ink placeholder-muted/70 focus:border-ink"
                    />
                    <button
                        onClick={handleSearch}
                        disabled={searching}
                        className="bg-cta text-cta-ink px-7 py-3 rounded-full text-[10px] font-semibold uppercase tracking-[0.18em] hover:opacity-85 transition disabled:opacity-50 flex items-center justify-center"
                    >
                        {searching ? <Spinner size="sm" light /> : 'Search'}
                    </button>
                </div>

                {/* Search Results */}
                {searchResults.length > 0 && (
                    <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                        {searchResults.map((food) => (
                            <div
                                key={food.fdcId}
                                onClick={() => setSelectedFood(food)}
                                className={`p-4 rounded-sm border cursor-pointer transition ${
                                    selectedFood?.fdcId === food.fdcId
                                        ? 'border-ink bg-stone'
                                        : 'border-border bg-canvas hover:border-ink'
                                }`}
                            >
                                <div className="flex items-center justify-between gap-2">
                                    <p className="text-ink text-sm font-medium">
                                        {food.label}
                                    </p>
                                    <span className="px-2.5 py-0.5 rounded-full bg-card border border-border text-ink text-[11px] font-bold whitespace-nowrap">
                                        {food.nutrients.calories} kcal
                                    </span>
                                </div>
                                <p className="text-muted text-xs mt-1 uppercase tracking-[0.1em]">
                                    P:{food.nutrients.protein}g · C:{food.nutrients.carbs}g · F:{food.nutrients.fat}g
                                    <span className="ml-1">(per 100g)</span>
                                </p>
                            </div>
                        ))}
                    </div>
                )}

                {/* Log Selected Food */}
                {selectedFood && (
                    <div className="bg-stone border border-ink rounded-sm p-5 space-y-4">
                        <p className="text-ink font-semibold text-sm uppercase tracking-wide">
                            Selected: {selectedFood.label}
                        </p>
                        <div className="flex items-center gap-4">
                            <div className="flex-1">
                                <label className="block text-[10px] uppercase tracking-[0.18em] text-muted mb-1">
                                    Quantity (grams)
                                </label>
                                <input
                                    type="number"
                                    value={quantity}
                                    onChange={(e) => setQuantity(Number(e.target.value))}
                                    className="w-full bg-card border border-border rounded-lg px-3.5 py-2 text-ink text-sm focus:border-ink"
                                />
                            </div>
                            <div className="text-right">
                                <p className="font-display text-ink font-bold text-xl">
                                    {Math.round(selectedFood.nutrients.calories * quantity / 100)} kcal
                                </p>
                                <p className="text-muted text-[10px] uppercase tracking-[0.14em]">
                                    for {quantity}g
                                </p>
                            </div>
                        </div>
                        <button
                            onClick={handleLogFood}
                            disabled={logging}
                            className="w-full bg-cta text-cta-ink text-[10px] font-semibold uppercase tracking-[0.18em] py-3 rounded-full hover:opacity-85 transition disabled:opacity-50 flex items-center justify-center gap-2"
                        >
                            {logging ? <Spinner size="sm" light /> : `Add to ${selectedMeal} →`}
                        </button>
                    </div>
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
                                                    {entry.quantity}{entry.unit} · P:{entry.protein}g C:{entry.carbohydrates}g F:{entry.fat}g
                                                </p>
                                            </div>
                                            <div className="flex items-center gap-3">
                                                <span className="text-ink text-xs font-semibold">
                                                    {entry.calories} kcal
                                                </span>
                                                <button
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
