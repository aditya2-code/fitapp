import { useState, useEffect } from 'react';
import { useNavigate }         from 'react-router-dom';
import { useAuth }             from '../../context/AuthContext';
import { workoutAPI, nutritionAPI } from '../../api';
import Spinner from '../../components/common/Spinner';
import toast   from 'react-hot-toast';

// ── Heatmap Component ──────────────────────────────────────────
const WorkoutHeatmap = ({ dates }) => {
    const today   = new Date();
    const cells   = [];
    const dateSet = new Set(dates);

    for (let i = 83; i >= 0; i--) {
        const d = new Date(today);
        d.setDate(today.getDate() - i);
        const key = d.toISOString().split('T')[0];
        cells.push({ key, worked: dateSet.has(key) });
    }

    return (
        <div className="flex flex-wrap gap-1.5">
            {cells.map((cell) => (
                <div
                    key={cell.key}
                    title={cell.key}
                    className={`w-4 h-4 rounded-[2px] border transition ${
                        cell.worked
                            ? 'bg-cta border-cta'
                            : 'bg-stone-soft border-border/60 hover:border-ink/40'
                    }`}
                />
            ))}
        </div>
    );
};

// ── Stat Card ──────────────────────────────────────────────────
const StatCard = ({ label, value, tag, highlight }) => (
    <div className="bg-card border border-border rounded-sm p-5 flex flex-col justify-between min-h-[132px] hover:border-ink transition">
        <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] uppercase tracking-[0.18em] text-muted">
                {label}
            </span>
            <span className="px-2.5 py-0.5 rounded-full border border-border text-[9px] uppercase tracking-[0.16em] text-muted">
                {tag}
            </span>
        </div>
        <p className={`font-display font-bold text-3xl sm:text-4xl mt-4 ${highlight || 'text-ink'}`}>
            {value}
        </p>
    </div>
);

// ── Main Dashboard ─────────────────────────────────────────────
const DashboardPage = () => {
    const { user }                     = useAuth();
    const navigate                     = useNavigate();
    const [recentWorkouts, setRecent]  = useState([]);
    const [heatmapDates,   setHeatmap] = useState([]);
    const [todayNutrition, setToday]   = useState(null);
    const [loading,        setLoading] = useState(true);

    useEffect(() => {
        const fetchDashboardData = async () => {
            try {
                const today = new Date().toISOString().split('T')[0];

                const [workoutsRes, heatmapRes, nutritionRes] = await Promise.all([
                    workoutAPI.getUserWorkouts(user._id),
                    workoutAPI.getHeatmap(user._id),
                    nutritionAPI.getDailyLog(user._id, today),
                ]);

                setRecent(workoutsRes.data.slice(0, 3));
                setHeatmap(heatmapRes.data);
                setToday(nutritionRes.data.totals);
            } catch (error) {
                toast.error('Failed to load dashboard data');
            } finally {
                setLoading(false);
            }
        };
        fetchDashboardData();
    }, [user._id]);

    if (loading) return (
        <div className="flex justify-center items-center h-64">
            <Spinner size="lg" />
        </div>
    );

    const greeting = new Date().getHours() < 12 ? 'GOOD MORNING' : 'GOOD EVENING';
    const firstName = (user?.name?.split(' ')[0] || 'ATHLETE').toUpperCase();

    return (
        <div className="space-y-10">

            {/* ── Hero Editorial Banner ─────────────────────────── */}
            <section className="text-center space-y-5">
                <p className="text-[10px] sm:text-xs uppercase tracking-[0.24em] text-muted">
                    {new Date().toLocaleDateString('en-US', {
                        weekday: 'long', year: 'numeric',
                        month: 'long',  day: 'numeric',
                    })}
                </p>

                <h1 className="font-display font-black uppercase tracking-[0.04em] text-3xl sm:text-5xl md:text-6xl leading-tight text-ink">
                    {greeting}, {firstName}
                </h1>

                {/* Warm Stone Layered Backdrop */}
                <div className="bg-stone border border-border rounded-sm p-6 sm:p-8 text-left">
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                        <div className="lg:col-span-7 space-y-3">
                            <span className="inline-block px-3 py-1 rounded-full bg-card border border-border text-[10px] uppercase tracking-[0.18em] text-ink">
                                PERFORMANCE OVERVIEW
                            </span>
                            <h2 className="font-display font-bold text-2xl sm:text-3xl uppercase tracking-wide text-ink">
                                STAY CONSISTENT. BUILD MOMENTUM.
                            </h2>
                            <p className="text-xs uppercase tracking-[0.14em] text-muted leading-relaxed max-w-xl">
                                Your workouts, daily nutrition targets, and community challenges unified in one focused studio.
                            </p>
                        </div>

                        <div className="lg:col-span-5 flex flex-col sm:flex-row lg:flex-col gap-3 justify-end">
                            <button
                                onClick={() => navigate('/workouts')}
                                className="bg-card border border-border px-6 py-4 rounded-sm flex items-center justify-between hover:border-ink transition group"
                            >
                                <div className="text-left">
                                    <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-ink">
                                        NEW SESSION
                                    </p>
                                    <p className="text-[10px] uppercase tracking-[0.16em] text-muted mt-0.5">
                                        LOG WORKOUT NOW
                                    </p>
                                </div>
                                <span className="text-lg text-ink group-hover:translate-x-1 transition-transform">→</span>
                            </button>

                            <button
                                onClick={() => navigate('/nutrition')}
                                className="bg-cta text-cta-ink px-6 py-4 rounded-sm flex items-center justify-between hover:opacity-90 transition group"
                            >
                                <div className="text-left">
                                    <p className="text-[10px] font-bold uppercase tracking-[0.2em]">
                                        DAILY FUEL
                                    </p>
                                    <p className="text-[10px] uppercase tracking-[0.16em] opacity-70 mt-0.5">
                                        TRACK MEALS & MACROS
                                    </p>
                                </div>
                                <span className="text-lg group-hover:translate-x-1 transition-transform">→</span>
                            </button>
                        </div>
                    </div>
                </div>
            </section>

            {/* ── Marquee Strip ────────────────────────────────── */}
            <div className="border-y border-border bg-card py-2.5 overflow-hidden">
                <div className="animate-marquee text-[10px] uppercase tracking-[0.24em] text-muted whitespace-nowrap">
                    <span className="mx-6">TRACK WORKOUTS · LOG NUTRITION · JOIN CHALLENGES · BUILD CONSISTENCY ·</span>
                    <span className="mx-6">TRACK WORKOUTS · LOG NUTRITION · JOIN CHALLENGES · BUILD CONSISTENCY ·</span>
                    <span className="mx-6">TRACK WORKOUTS · LOG NUTRITION · JOIN CHALLENGES · BUILD CONSISTENCY ·</span>
                </div>
            </div>

            {/* ── Stat Cards ───────────────────────────────────── */}
            <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard
                    label="Calories Today"
                    value={todayNutrition?.calories || 0}
                    tag="KCAL"
                />
                <StatCard
                    label="Protein Today"
                    value={`${todayNutrition?.protein || 0}g`}
                    tag="MACRO"
                />
                <StatCard
                    label="Workouts Logged"
                    value={heatmapDates.length}
                    tag="84 DAYS"
                />
                <StatCard
                    label="Following"
                    value={user?.following?.length || 0}
                    tag="CREW"
                    highlight="text-secondary"
                />
            </section>

            {/* ── Consistency Heatmap ──────────────────────────── */}
            <section className="bg-card border border-border rounded-sm p-6 sm:p-8">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
                    <div>
                        <p className="text-[10px] uppercase tracking-[0.2em] text-muted">
                            ACTIVITY MATRIX
                        </p>
                        <h2 className="font-display font-bold text-lg uppercase tracking-wider text-ink mt-1">
                            Workout Consistency
                        </h2>
                    </div>
                    <span className="px-3 py-1 rounded-full bg-stone-soft border border-border text-[10px] uppercase tracking-[0.18em] text-muted">
                        Last 84 days
                    </span>
                </div>

                <WorkoutHeatmap dates={heatmapDates} />

                <div className="flex items-center gap-2 mt-4">
                    <span className="text-muted text-[10px] uppercase tracking-[0.16em]">Less</span>
                    <div className="w-3.5 h-3.5 rounded-[2px] bg-stone-soft border border-border/60" />
                    <div className="w-3.5 h-3.5 rounded-[2px] bg-neutral-400 dark:bg-neutral-600" />
                    <div className="w-3.5 h-3.5 rounded-[2px] bg-cta" />
                    <span className="text-muted text-[10px] uppercase tracking-[0.16em]">More</span>
                </div>
            </section>

            {/* ── 01 / 02 Split: Recent Workouts & Quick Actions ─ */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">

                {/* 01 Recent Workouts */}
                <div className="lg:col-span-7 bg-card border border-border rounded-sm p-6 sm:p-8">
                    <div className="flex items-center justify-between mb-6 pb-4 border-b border-border">
                        <div className="flex items-center gap-4">
                            <span className="font-display font-black text-3xl text-ink">01</span>
                            <div>
                                <p className="text-[10px] uppercase tracking-[0.18em] text-muted">TRAINING LOG</p>
                                <h2 className="font-display font-bold text-base uppercase tracking-wider text-ink">
                                    Recent Workouts
                                </h2>
                            </div>
                        </div>
                        <button
                            onClick={() => navigate('/workouts')}
                            className="px-4 py-1.5 rounded-full border border-border text-[10px] uppercase tracking-[0.16em] text-ink hover:border-ink transition"
                        >
                            View all →
                        </button>
                    </div>

                    {recentWorkouts.length === 0 ? (
                        <div className="bg-stone-soft rounded-sm text-center py-10 px-6">
                            <p className="text-muted text-xs uppercase tracking-[0.16em] mb-4">
                                No workouts logged yet
                            </p>
                            <button
                                onClick={() => navigate('/workouts')}
                                className="bg-cta text-cta-ink text-[10px] font-semibold uppercase tracking-[0.18em] px-6 py-3 rounded-full hover:opacity-85 transition"
                            >
                                Log First Workout
                            </button>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {recentWorkouts.map((workout) => (
                                <div
                                    key={workout._id}
                                    className="flex items-center justify-between p-4 bg-canvas rounded-sm border border-border hover:border-ink transition cursor-pointer"
                                    onClick={() => navigate('/workouts')}
                                >
                                    <div>
                                        <p className="text-ink font-semibold text-sm uppercase tracking-wide">
                                            {workout.title}
                                        </p>
                                        <p className="text-muted text-xs mt-1">
                                            {workout.exercises.length} exercises · {workout.durationMinutes} min
                                        </p>
                                    </div>
                                    <span className="px-3 py-1 rounded-full bg-card border border-border text-[10px] uppercase tracking-[0.14em] text-muted">
                                        {new Date(workout.date).toLocaleDateString()}
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* 02 Quick Actions */}
                <div className="lg:col-span-5 bg-card border border-border rounded-sm p-6 sm:p-8 flex flex-col justify-between">
                    <div className="flex items-center gap-4 mb-6 pb-4 border-b border-border">
                        <span className="font-display font-black text-3xl text-ink">02</span>
                        <div>
                            <p className="text-[10px] uppercase tracking-[0.18em] text-muted">NAVIGATION</p>
                            <h2 className="font-display font-bold text-base uppercase tracking-wider text-ink">
                                Quick Actions
                            </h2>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 flex-1">
                        {[
                            { label: 'Log Workout', sub: 'Strength',   path: '/workouts',   dark: true  },
                            { label: 'Track Food',  sub: 'Macros',     path: '/nutrition',  dark: false },
                            { label: 'View Feed',   sub: 'Community',  path: '/feed',       dark: false },
                            { label: 'Challenges',  sub: 'Rankings',   path: '/challenges', dark: true  },
                        ].map((action) => (
                            <button
                                key={action.path}
                                onClick={() => navigate(action.path)}
                                className={`p-5 rounded-sm border text-left flex flex-col justify-between min-h-[110px] transition ${
                                    action.dark
                                        ? 'bg-cta border-cta text-cta-ink hover:opacity-90'
                                        : 'bg-stone border-border text-ink hover:border-ink'
                                }`}
                            >
                                <span className={`text-[9px] uppercase tracking-[0.2em] ${
                                    action.dark ? 'opacity-70' : 'text-muted'
                                }`}>
                                    {action.sub}
                                </span>
                                <div className="flex items-center justify-between gap-2 mt-3">
                                    <span className="font-display font-bold text-xs uppercase tracking-wider">
                                        {action.label}
                                    </span>
                                    <span>→</span>
                                </div>
                            </button>
                        ))}
                    </div>
                </div>
            </section>
        </div>
    );
};

export default DashboardPage;
