import { useState, useEffect, useCallback } from 'react';
import { useAuth }                           from '../../context/AuthContext';
import { workoutAPI, exerciseAPI }           from '../../api';
import Spinner                               from '../../components/common/Spinner';
import toast                                 from 'react-hot-toast';

const MUSCLE_GROUPS = [
    'All','Chest','Back','Legs',
    'Shoulders','Arms','Core','Cardio','Full Body',
];
const EXERCISE_MUSCLE_GROUPS = MUSCLE_GROUPS.filter((mg) => mg !== 'All');
const CUSTOM_EXERCISE_VALUE = '__custom__';

const makeEmptyItem = (defaultExerciseId = CUSTOM_EXERCISE_VALUE, defaultMuscleGroup = 'Full Body') => ({
    exerciseId:        defaultExerciseId,
    customName:        '',
    customMuscleGroup: defaultMuscleGroup,
    sets:              [{ reps: '', weight: '' }],
});

const WorkoutPage = () => {
    const { user } = useAuth();

    const [workouts,   setWorkouts]   = useState([]);
    const [exercises,  setExercises]  = useState([]);
    const [loading,    setLoading]    = useState(true);
    const [showLogger, setShowLogger] = useState(false);
    const [filter,     setFilter]     = useState('All');

    const [title,    setTitle]    = useState('');
    const [duration, setDuration] = useState('');
    const [notes,    setNotes]    = useState('');
    const [logItems, setLogItems] = useState([
        makeEmptyItem(''),
    ]);
    const [saving, setSaving] = useState(false);

    const fetchData = useCallback(async () => {
        try {
            const [workoutsRes, exercisesRes] = await Promise.all([
                workoutAPI.getUserWorkouts(user._id),
                exerciseAPI.getAll(),
            ]);
            setWorkouts(workoutsRes.data);
            setExercises(exercisesRes.data);
            setLogItems((prev) => {
                if (prev.length === 1 && !prev[0].exerciseId) {
                    const firstId = exercisesRes.data[0]?._id || CUSTOM_EXERCISE_VALUE;
                    return [makeEmptyItem(firstId)];
                }
                return prev;
            });
        } catch {
            toast.error('Failed to load data');
        } finally {
            setLoading(false);
        }
    }, [user._id]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const addSet = (itemIdx) => {
        const updated = [...logItems];
        updated[itemIdx].sets.push({ reps: '', weight: '' });
        setLogItems(updated);
    };

    const removeSet = (itemIdx, setIdx) => {
        const updated = [...logItems];
        updated[itemIdx].sets.splice(setIdx, 1);
        setLogItems(updated);
    };

    const updateSet = (itemIdx, setIdx, field, value) => {
        const updated = [...logItems];
        updated[itemIdx].sets[setIdx][field] = value;
        setLogItems(updated);
    };

    const addExercise = () => {
        const defaultId = filteredExercises[0]?._id || CUSTOM_EXERCISE_VALUE;
        const defaultMg = filter !== 'All' ? filter : 'Full Body';
        setLogItems([...logItems, makeEmptyItem(defaultId, defaultMg)]);
    };

    const removeExercise = (idx) => {
        setLogItems(logItems.filter((_, i) => i !== idx));
    };

    const updateExercise = (idx, value) => {
        const updated = [...logItems];
        updated[idx].exerciseId = value;
        if (value === CUSTOM_EXERCISE_VALUE && !updated[idx].customMuscleGroup) {
            updated[idx].customMuscleGroup = filter !== 'All' ? filter : 'Full Body';
        }
        setLogItems(updated);
    };

    const updateCustomField = (idx, field, value) => {
        const updated = [...logItems];
        updated[idx][field] = value;
        setLogItems(updated);
    };

    const handleSubmit = async () => {
        if (!title.trim()) return toast.error('Workout title is required');
        if (logItems.some((item) => !item.exerciseId)) {
            return toast.error('Please select or enter an exercise for each row');
        }
        if (logItems.some((item) => item.exerciseId === CUSTOM_EXERCISE_VALUE && !item.customName?.trim())) {
            return toast.error('Please enter a name for each custom exercise');
        }

        setSaving(true);
        try {
            const createdList = [];
            const nameCache = new Map(
                exercises.map((ex) => [ex.name.trim().toLowerCase(), ex._id])
            );

            const resolvedExercises = [];
            for (const item of logItems) {
                let finalExerciseId = item.exerciseId;

                if (item.exerciseId === CUSTOM_EXERCISE_VALUE) {
                    const cleanName = item.customName.trim();
                    const key = cleanName.toLowerCase();

                    if (nameCache.has(key)) {
                        finalExerciseId = nameCache.get(key);
                    } else {
                        const createdRes = await exerciseAPI.create({
                            name:        cleanName,
                            muscleGroup: item.customMuscleGroup || 'Full Body',
                        });
                        finalExerciseId = createdRes.data._id;
                        nameCache.set(key, finalExerciseId);
                        createdList.push(createdRes.data);
                    }
                }

                resolvedExercises.push({
                    exercise: finalExerciseId,
                    sets:     item.sets.map((s) => ({
                        reps:   parseInt(s.reps)     || 0,
                        weight: parseFloat(s.weight) || 0,
                    })),
                });
            }

            const payload = {
                title,
                durationMinutes: parseInt(duration) || 0,
                notes,
                exercises: resolvedExercises,
            };

            const res = await workoutAPI.create(payload);
            const updatedExercises = createdList.length > 0
                ? [...exercises, ...createdList]
                : exercises;
            if (createdList.length > 0) {
                setExercises(updatedExercises);
            }
            setWorkouts([res.data, ...workouts]);
            setShowLogger(false);
            resetForm(updatedExercises);
            toast.success('Workout logged! 💪');
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to save workout');
        } finally {
            setSaving(false);
        }
    };

    const resetForm = (exerciseList = exercises) => {
        setTitle(''); setDuration(''); setNotes('');
        const defaultId = exerciseList[0]?._id || CUSTOM_EXERCISE_VALUE;
        setLogItems([makeEmptyItem(defaultId)]);
    };

    const handleDelete = async (id) => {
        try {
            await workoutAPI.delete(id);
            setWorkouts(workouts.filter((w) => w._id !== id));
            toast.success('Workout deleted');
        } catch {
            toast.error('Failed to delete workout');
        }
    };

    const filteredExercises = filter === 'All'
        ? exercises
        : exercises.filter((e) => e.muscleGroup === filter);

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
                        TRAINING ARCHIVE
                    </p>
                    <h1 className="font-display font-black text-3xl sm:text-5xl uppercase tracking-wide text-ink mt-1">
                        WORKOUTS
                    </h1>
                </div>
                <button
                    onClick={() => setShowLogger(!showLogger)}
                    className={`px-6 py-3 rounded-full text-[10px] font-semibold uppercase tracking-[0.18em] transition ${
                        showLogger
                            ? 'bg-card border border-border text-ink hover:border-ink'
                            : 'bg-cta text-cta-ink hover:opacity-85'
                    }`}
                >
                    {showLogger ? 'Cancel' : '+ Log Workout'}
                </button>
            </div>

            {/* Workout Logger Form */}
            {showLogger && (
                <div className="bg-card border border-border rounded-sm p-6 sm:p-8 space-y-6">
                    <div className="flex items-center justify-between border-b border-border pb-4">
                        <h2 className="font-display font-bold text-lg uppercase tracking-wider text-ink">
                            New Workout Session
                        </h2>
                        <span className="text-[10px] uppercase tracking-[0.18em] text-muted">
                            SESSION BUILDER
                        </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-[10px] uppercase tracking-[0.18em] text-muted mb-1.5">
                                Session Title *
                            </label>
                            <input
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                placeholder="e.g. Push Day"
                                className="w-full bg-canvas border border-border rounded-lg px-4 py-2.5 text-sm text-ink focus:border-ink transition"
                            />
                        </div>
                        <div>
                            <label className="block text-[10px] uppercase tracking-[0.18em] text-muted mb-1.5">
                                Duration (minutes)
                            </label>
                            <input
                                type="number"
                                value={duration}
                                onChange={(e) => setDuration(e.target.value)}
                                placeholder="e.g. 60"
                                className="w-full bg-canvas border border-border rounded-lg px-4 py-2.5 text-sm text-ink focus:border-ink transition"
                            />
                        </div>
                    </div>

                    {/* Muscle Group Filter */}
                    <div>
                        <label className="block text-[10px] uppercase tracking-[0.18em] text-muted mb-2">
                            Filter by muscle group
                        </label>
                        <div className="flex flex-wrap gap-1.5">
                            {MUSCLE_GROUPS.map((mg) => (
                                <button
                                    key={mg}
                                    type="button"
                                    onClick={() => setFilter(mg)}
                                    className={`px-3.5 py-1.5 rounded-full text-[10px] uppercase tracking-[0.16em] border transition ${
                                        filter === mg
                                            ? 'bg-cta border-cta text-cta-ink'
                                            : 'bg-canvas border-border text-muted hover:border-ink hover:text-ink'
                                    }`}
                                >
                                    {mg}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Exercise Rows */}
                    <div className="space-y-4">
                        {logItems.map((item, itemIdx) => (
                            <div
                                key={itemIdx}
                                className="bg-stone-soft border border-border rounded-sm p-4 sm:p-5 space-y-4"
                            >
                                <div className="flex items-center gap-3">
                                    <select
                                        value={item.exerciseId}
                                        onChange={(e) => updateExercise(itemIdx, e.target.value)}
                                        className="flex-1 bg-card border border-border rounded-lg px-3.5 py-2.5 text-sm text-ink focus:border-ink"
                                    >
                                        <option value={CUSTOM_EXERCISE_VALUE}>
                                            + Enter custom exercise...
                                        </option>
                                        {(() => {
                                            const options = [...filteredExercises];
                                            if (
                                                item.exerciseId &&
                                                item.exerciseId !== CUSTOM_EXERCISE_VALUE &&
                                                !options.some((ex) => ex._id === item.exerciseId)
                                            ) {
                                                const current = exercises.find((ex) => ex._id === item.exerciseId);
                                                if (current) options.unshift(current);
                                            }
                                            return options.map((ex) => (
                                                <option key={ex._id} value={ex._id}>
                                                    {ex.name} ({ex.muscleGroup})
                                                </option>
                                            ));
                                        })()}
                                    </select>
                                    {logItems.length > 1 && (
                                        <button
                                            type="button"
                                            onClick={() => removeExercise(itemIdx)}
                                            className="w-9 h-9 rounded-full border border-border bg-card text-muted hover:text-red-500 hover:border-red-400 flex items-center justify-center transition"
                                        >
                                            ×
                                        </button>
                                    )}
                                </div>

                                {item.exerciseId === CUSTOM_EXERCISE_VALUE && (
                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                        <input
                                            type="text"
                                            value={item.customName || ''}
                                            onChange={(e) => updateCustomField(itemIdx, 'customName', e.target.value)}
                                            placeholder="Enter custom exercise name"
                                            className="sm:col-span-2 bg-card border border-border rounded-lg px-3.5 py-2 text-sm text-ink focus:border-ink"
                                        />
                                        <select
                                            value={item.customMuscleGroup || 'Full Body'}
                                            onChange={(e) => updateCustomField(itemIdx, 'customMuscleGroup', e.target.value)}
                                            className="bg-card border border-border rounded-lg px-3 py-2 text-sm text-ink focus:border-ink"
                                        >
                                            {EXERCISE_MUSCLE_GROUPS.map((mg) => (
                                                <option key={mg} value={mg}>
                                                    {mg}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                )}

                                {/* Sets */}
                                <div className="space-y-2">
                                    <div className="grid grid-cols-4 gap-2 text-muted text-[10px] uppercase tracking-[0.16em] px-1">
                                        <span>Set</span>
                                        <span>Reps</span>
                                        <span>Weight (kg)</span>
                                        <span></span>
                                    </div>
                                    {item.sets.map((set, setIdx) => (
                                        <div key={setIdx} className="grid grid-cols-4 gap-2 items-center">
                                            <span className="text-ink font-display font-bold text-xs pl-2">
                                                0{setIdx + 1}
                                            </span>
                                            <input
                                                type="number"
                                                value={set.reps}
                                                onChange={(e) =>
                                                    updateSet(itemIdx, setIdx, 'reps', e.target.value)
                                                }
                                                placeholder="10"
                                                className="bg-card border border-border rounded-lg px-3 py-1.5 text-ink text-sm focus:border-ink"
                                            />
                                            <input
                                                type="number"
                                                value={set.weight}
                                                onChange={(e) =>
                                                    updateSet(itemIdx, setIdx, 'weight', e.target.value)
                                                }
                                                placeholder="0"
                                                className="bg-card border border-border rounded-lg px-3 py-1.5 text-ink text-sm focus:border-ink"
                                            />
                                            {item.sets.length > 1 && (
                                                <button
                                                    type="button"
                                                    onClick={() => removeSet(itemIdx, setIdx)}
                                                    className="text-muted text-sm hover:text-red-500 justify-self-end px-2"
                                                >
                                                    ×
                                                </button>
                                            )}
                                        </div>
                                    ))}
                                </div>
                                <button
                                    type="button"
                                    onClick={() => addSet(itemIdx)}
                                    className="text-[10px] uppercase tracking-[0.18em] font-semibold text-ink hover:underline"
                                >
                                    + Add Set
                                </button>
                            </div>
                        ))}
                    </div>

                    <button
                        type="button"
                        onClick={addExercise}
                        className="w-full border border-dashed border-border text-muted text-xs uppercase tracking-[0.18em] py-3.5 rounded-sm hover:border-ink hover:text-ink transition"
                    >
                        + Add Exercise
                    </button>

                    <div>
                        <label className="block text-[10px] uppercase tracking-[0.18em] text-muted mb-1.5">
                            Notes
                        </label>
                        <textarea
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                            placeholder="How did it feel?"
                            rows={2}
                            className="w-full bg-canvas border border-border rounded-lg px-4 py-2.5 text-sm text-ink focus:border-ink resize-none"
                        />
                    </div>

                    <button
                        onClick={handleSubmit}
                        disabled={saving}
                        className="w-full bg-cta text-cta-ink text-xs font-semibold uppercase tracking-[0.18em] py-3.5 rounded-full hover:opacity-85 transition disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                        {saving ? <Spinner size="sm" light /> : 'Save Workout →'}
                    </button>
                </div>
            )}

            {/* Workout History */}
            <div className="space-y-4">
                <div className="flex items-center justify-between">
                    <h2 className="font-display font-bold text-lg uppercase tracking-wider text-ink">
                        History ({workouts.length})
                    </h2>
                    <span className="text-[10px] uppercase tracking-[0.18em] text-muted">
                        CHRONOLOGICAL
                    </span>
                </div>

                {workouts.length === 0 ? (
                    <div className="bg-stone border border-border rounded-sm p-12 text-center">
                        <p className="font-display font-bold text-lg uppercase tracking-wider text-ink mb-2">
                            No Workouts Logged
                        </p>
                        <p className="text-muted text-xs uppercase tracking-[0.16em] mb-6">
                            Start tracking your strength and conditioning sessions
                        </p>
                        <button
                            onClick={() => setShowLogger(true)}
                            className="bg-cta text-cta-ink text-[10px] font-semibold uppercase tracking-[0.18em] px-8 py-3 rounded-full hover:opacity-85 transition"
                        >
                            Log Your First Workout
                        </button>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {workouts.map((workout) => (
                            <div
                                key={workout._id}
                                className="bg-card border border-border rounded-sm p-6 flex flex-col justify-between hover:border-ink transition"
                            >
                                <div>
                                    <div className="flex items-start justify-between gap-3">
                                        <div>
                                            <span className="inline-block px-2.5 py-0.5 rounded-full bg-stone-soft border border-border text-[9px] uppercase tracking-[0.16em] text-muted mb-2">
                                                {new Date(workout.date).toLocaleDateString()}
                                            </span>
                                            <h3 className="font-display font-bold text-lg uppercase tracking-wide text-ink">
                                                {workout.title}
                                            </h3>
                                            <p className="text-muted text-xs mt-1 uppercase tracking-[0.12em]">
                                                {workout.durationMinutes} min · {workout.exercises.length} exercises
                                            </p>
                                        </div>
                                        <button
                                            onClick={() => handleDelete(workout._id)}
                                            aria-label="Delete workout"
                                            className="w-8 h-8 rounded-full border border-border text-muted hover:text-red-500 hover:border-red-400 flex items-center justify-center text-xs transition"
                                        >
                                            ✕
                                        </button>
                                    </div>

                                    <div className="mt-4 space-y-2">
                                        {workout.exercises.map((ex, i) => (
                                            <div
                                                key={i}
                                                className="flex items-center justify-between bg-canvas border border-border/70 rounded-sm px-3.5 py-2"
                                            >
                                                <span className="text-ink text-xs font-medium">
                                                    {ex.exercise?.name || 'Exercise'}
                                                </span>
                                                <span className="text-muted text-[11px] uppercase tracking-[0.1em]">
                                                    {ex.sets.length} sets ·{' '}
                                                    {ex.sets.reduce((a, s) => a + (s.reps || 0), 0)} reps
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                {workout.notes && (
                                    <p className="text-muted text-xs mt-4 pt-3 border-t border-border italic">
                                        "{workout.notes}"
                                    </p>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

export default WorkoutPage;
