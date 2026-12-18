import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import EditorialFooter from '../components/common/EditorialFooter';
import ThemeToggle from '../components/common/ThemeToggle';
import Spinner from '../components/common/Spinner';
import toast from 'react-hot-toast';

const PROGRAM_TABS = ['ALL', 'STRENGTH', 'NUTRITION', 'CARDIO', 'CHALLENGES'];

const PROGRAM_CARDS = [
    {
        id: 'p1',
        tag: 'WORKOUTS',
        category: 'STRENGTH',
        metric: '84D STREAK',
        title: 'HYPERTROPHY LOG',
        subtitle: 'Sets, reps, progressive overload & muscle-group filtering.',
        bg: 'bg-[#1a1a1a] text-white border-neutral-800',
    },
    {
        id: 'p2',
        tag: 'NUTRITION',
        category: 'NUTRITION',
        metric: '2,400 KCAL',
        title: 'MACRO PRECISION',
        subtitle: 'Search foods and balance daily protein, carbs, and fats.',
        bg: 'bg-stone text-ink border-border',
    },
    {
        id: 'p3',
        tag: 'COMMUNITY',
        category: 'CHALLENGES',
        metric: 'LIVE RANK',
        title: 'GLOBAL CHALLENGES',
        subtitle: 'Compete on workout volume, minutes, and challenge points.',
        bg: 'bg-[#141414] text-white border-neutral-800',
    },
    {
        id: 'p4',
        tag: 'CONSISTENCY',
        category: 'CARDIO',
        metric: 'REALTIME',
        title: 'ACTIVITY HEATMAP',
        subtitle: 'Visualize 12 weeks of uninterrupted training momentum.',
        bg: 'bg-stone-soft text-ink border-border',
    },
];

const LandingPage = () => {
    const { user, loading, guestLogin } = useAuth();
    const [activeTab, setActiveTab] = useState('ALL');
    const [guestName, setGuestName] = useState('');
    const [guestLoading, setGuestLoading] = useState(false);
    const navigate = useNavigate();

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-canvas">
                <Spinner size="lg" />
            </div>
        );
    }

    if (user) {
        return <Navigate to="/dashboard" replace />;
    }

    const visibleCards =
        activeTab === 'ALL'
            ? PROGRAM_CARDS
            : PROGRAM_CARDS.filter((c) => c.category === activeTab);

    const handleQuickGuest = async (e) => {
        e.preventDefault();
        const name = guestName.trim();
        if (name.length < 2) {
            return toast.error('Enter a name with at least 2 characters');
        }
        setGuestLoading(true);
        try {
            await guestLogin(name);
            toast.success(`Welcome, ${name}!`);
            navigate('/dashboard');
        } catch (error) {
            toast.error(error.response?.data?.message || 'Could not start guest session');
        } finally {
            setGuestLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-canvas text-ink flex flex-col">

            {/* ── Top Utility Header ────────────────────────────── */}
            <header className="sticky top-0 z-40 bg-card/95 backdrop-blur-md border-b border-border">
                <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 grid grid-cols-[1fr_auto_1fr] items-center gap-2">
                    <div className="justify-self-start">
                        <span className="hidden sm:inline text-[10px] uppercase tracking-[0.22em] text-muted">
                            EDITION 2026
                        </span>
                    </div>
                    <Link
                        to="/"
                        className="justify-self-center font-display font-extrabold text-lg sm:text-xl tracking-[0.16em] uppercase text-ink"
                    >
                        FITAPP
                    </Link>
                    <div className="flex items-center gap-1.5 sm:gap-2 justify-self-end">
                        <ThemeToggle />
                        <Link
                            to="/login"
                            className="px-4 py-1.5 rounded-full border border-border bg-card text-[10px] font-medium uppercase tracking-[0.16em] hover:border-ink transition"
                        >
                            Sign In
                        </Link>
                        <Link
                            to="/register"
                            className="px-4 py-1.5 rounded-full bg-cta text-cta-ink text-[10px] font-medium uppercase tracking-[0.16em] hover:opacity-85 transition"
                        >
                            Join
                        </Link>
                    </div>
                </div>

                {/* Sub-header pill strip (hidden on mobile) */}
                <div className="hidden md:block border-t border-border bg-canvas">
                    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex items-center justify-between gap-4 overflow-x-auto">
                        <div className="flex items-center gap-2">
                            <span className="px-3 py-1 rounded-full bg-card border border-border text-[10px] uppercase tracking-[0.16em] text-ink">
                                WORKOUTS
                            </span>
                            <span className="px-3 py-1 rounded-full bg-card border border-border text-[10px] uppercase tracking-[0.16em] text-ink">
                                NUTRITION
                            </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                            {['STRENGTH', 'MACROS', 'FEED', 'CHALLENGES'].map((pill) => (
                                <Link
                                    key={pill}
                                    to="/login"
                                    className="px-3 py-1 rounded-full bg-card border border-border text-[10px] uppercase tracking-[0.16em] text-muted hover:text-ink hover:border-ink transition whitespace-nowrap"
                                >
                                    {pill}
                                </Link>
                            ))}
                        </div>
                    </div>
                </div>
            </header>

            {/* ── Hero Editorial Composition ─────────────────────── */}
            <section className="max-w-6xl mx-auto w-full px-4 sm:px-6 lg:px-8 pt-10 pb-8 text-center">
                <p className="text-[10px] sm:text-xs uppercase tracking-[0.26em] text-muted mb-2">
                    THE BEST VERSION OF YOU STARTS HERE
                </p>
                <h1 className="font-display font-black uppercase tracking-[0.04em] text-5xl sm:text-7xl md:text-[6.5rem] leading-[0.95] text-ink">
                    FITAPP
                </h1>

                {/* Layered Stone Backdrop & Floating Action Card */}
                <div className="relative mt-6 sm:mt-8">
                    <div className="bg-stone border border-border rounded-sm px-6 sm:px-12 py-12 sm:py-16 relative overflow-hidden">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center text-left relative z-10">
                            <div className="bg-[#111111] border border-neutral-800 text-white p-7 rounded-sm space-y-3">
                                <span className="text-[10px] uppercase tracking-[0.22em] text-neutral-400">
                                    01 · TRAINING
                                </span>
                                <h2 className="font-display text-xl font-bold uppercase tracking-wider">
                                    STRENGTH LOG
                                </h2>
                                <p className="text-xs text-neutral-300 leading-relaxed">
                                    Record sets, reps, and weights with an 84-day consistency heatmap.
                                </p>
                            </div>

                            <div className="bg-card border border-border p-7 rounded-sm space-y-3 shadow-sm">
                                <span className="text-[10px] uppercase tracking-[0.22em] text-muted">
                                    02 · FUEL
                                </span>
                                <h2 className="font-display text-xl font-bold uppercase tracking-wider text-ink">
                                    MACRO TRACKER
                                </h2>
                                <p className="text-xs text-muted leading-relaxed">
                                    Search real food nutrition data and track calories, protein, carbs, and fat.
                                </p>
                            </div>

                            <div className="bg-[#111111] border border-neutral-800 text-white p-7 rounded-sm space-y-3">
                                <span className="text-[10px] uppercase tracking-[0.22em] text-neutral-400">
                                    03 · ARENA
                                </span>
                                <h2 className="font-display text-xl font-bold uppercase tracking-wider">
                                    CHALLENGES
                                </h2>
                                <p className="text-xs text-neutral-300 leading-relaxed">
                                    Compete on live leaderboards and share milestones with your community.
                                </p>
                            </div>
                        </div>

                        {/* Floating CTA Card */}
                        <div className="mt-8 flex justify-center md:justify-start">
                            <Link
                                to="/login"
                                className="group bg-card border border-border px-6 py-4 rounded-sm shadow-sm inline-flex items-center gap-6 hover:border-ink transition"
                            >
                                <div className="text-left">
                                    <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-ink">
                                        START TRAINING
                                    </p>
                                    <p className="text-[10px] uppercase tracking-[0.18em] text-muted mt-0.5">
                                        DISCOVER NOW
                                    </p>
                                </div>
                                <span className="text-lg text-ink group-hover:translate-x-1 transition-transform">
                                    →
                                </span>
                            </Link>
                        </div>
                    </div>
                </div>

                {/* Channel Links Bar */}
                <div className="flex flex-wrap items-center justify-center gap-6 sm:gap-10 mt-8 text-[10px] font-semibold uppercase tracking-[0.22em] text-ink">
                    <Link to="/login" className="hover:text-muted transition">WORKOUTS</Link>
                    <Link to="/login" className="hover:text-muted transition">NUTRITION</Link>
                    <Link to="/login" className="hover:text-muted transition">COMMUNITY</Link>
                    <Link to="/login" className="hover:text-muted transition">LEADERBOARDS</Link>
                </div>
            </section>

            {/* ── Marquee Ticker Strip ──────────────────────────── */}
            <div className="border-y border-border bg-card py-2.5 overflow-hidden">
                <div className="animate-marquee text-[10px] uppercase tracking-[0.24em] text-muted whitespace-nowrap">
                    <span className="mx-6">THE BEST FITNESS STUDIO · TRACK WORKOUTS · LOG NUTRITION · JOIN CHALLENGES ·</span>
                    <span className="mx-6">THE BEST FITNESS STUDIO · TRACK WORKOUTS · LOG NUTRITION · JOIN CHALLENGES ·</span>
                    <span className="mx-6">THE BEST FITNESS STUDIO · TRACK WORKOUTS · LOG NUTRITION · JOIN CHALLENGES ·</span>
                    <span className="mx-6">THE BEST FITNESS STUDIO · TRACK WORKOUTS · LOG NUTRITION · JOIN CHALLENGES ·</span>
                </div>
            </div>

            {/* ── 3-Column Dark Feature Pillars ─────────────────── */}
            <section className="max-w-6xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-12">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {[
                        {
                            eyebrow: 'PRECISION LOGGING',
                            title: 'DESIGNED FOR PROGRESSIVE OVERLOAD',
                            cta: 'EXPLORE WORKOUTS',
                        },
                        {
                            eyebrow: 'DAILY FUEL',
                            title: 'CALORIES & MACROS MADE EFFORTLESS',
                            cta: 'EXPLORE NUTRITION',
                        },
                        {
                            eyebrow: 'SOCIAL FEED',
                            title: 'SHARE EVERY SESSION & MILESTONE',
                            cta: 'EXPLORE FEED',
                        },
                    ].map((pillar, i) => (
                        <div
                            key={i}
                            className="bg-[#111111] border border-neutral-800 text-white p-8 min-h-[260px] flex flex-col justify-between rounded-sm group"
                        >
                            <div>
                                <span className="text-[10px] uppercase tracking-[0.22em] text-neutral-400">
                                    0{i + 1} · {pillar.eyebrow}
                                </span>
                                <h3 className="font-display text-lg font-bold uppercase tracking-wide mt-4 leading-snug">
                                    {pillar.title}
                                </h3>
                            </div>
                            <Link
                                to="/login"
                                className="self-start mt-6 px-5 py-2 rounded-full border border-neutral-600 text-[10px] uppercase tracking-[0.2em] text-white group-hover:bg-white group-hover:text-black group-hover:border-white transition"
                            >
                                {pillar.cta}
                            </Link>
                        </div>
                    ))}
                </div>
            </section>

            {/* ── "OUR SYSTEM" Filterable Grid ──────────────────── */}
            <section className="max-w-6xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-10 text-center">
                <h2 className="font-display font-bold uppercase tracking-[0.06em] text-3xl sm:text-5xl text-ink">
                    OUR SYSTEM
                </h2>
                <p className="max-w-lg mx-auto text-[11px] uppercase tracking-[0.16em] text-muted mt-3 leading-relaxed">
                    EVERY TOOL YOU NEED TO TRAIN SMARTER, FUEL CLEANER, AND STAY ACCOUNTABLE WITH YOUR CREW.
                </p>

                {/* Filter Pills */}
                <div className="flex flex-wrap justify-center gap-2 mt-6">
                    {PROGRAM_TABS.map((tab) => (
                        <button
                            key={tab}
                            onClick={() => setActiveTab(tab)}
                            className={`px-4 py-1.5 rounded-full text-[10px] uppercase tracking-[0.18em] border transition ${
                                activeTab === tab
                                    ? 'bg-cta border-cta text-cta-ink'
                                    : 'bg-card border-border text-muted hover:border-ink hover:text-ink'
                            }`}
                        >
                            {tab}
                        </button>
                    ))}
                </div>

                {/* 4-Column Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-8 text-left">
                    {visibleCards.map((card) => (
                        <Link
                            key={card.id}
                            to="/login"
                            className={`${card.bg} p-6 rounded-sm border flex flex-col justify-between min-h-[240px] hover:-translate-y-0.5 transition-transform`}
                        >
                            <div className="flex items-center justify-between">
                                <span className="text-[10px] uppercase tracking-[0.2em] opacity-70">
                                    {card.tag}
                                </span>
                                <span className="px-2.5 py-0.5 rounded-full border border-current/25 text-[10px] font-semibold uppercase tracking-[0.14em]">
                                    {card.metric}
                                </span>
                            </div>
                            <div>
                                <h3 className="font-display font-bold text-base uppercase tracking-wider">
                                    {card.title}
                                </h3>
                                <p className="text-xs opacity-75 mt-2 leading-relaxed">
                                    {card.subtitle}
                                </p>
                            </div>
                        </Link>
                    ))}
                </div>
            </section>

            {/* ── 01 / 02 Split Feature Callouts ────────────────── */}
            <section className="max-w-5xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-12">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 border-y border-border py-10">
                    <div className="flex items-start gap-6">
                        <span className="font-display font-black text-4xl sm:text-5xl text-ink leading-none">
                            01
                        </span>
                        <div>
                            <h3 className="font-display font-bold text-base uppercase tracking-[0.12em]">
                                STRENGTH & HYPERTROPHY
                            </h3>
                            <p className="text-xs uppercase tracking-[0.12em] text-muted mt-2 leading-relaxed">
                                Build structured workout logs with custom exercises, set-by-set tracking, and instant consistency feedback.
                            </p>
                        </div>
                    </div>

                    <div className="flex items-start gap-6 md:border-l md:border-border md:pl-8">
                        <span className="font-display font-black text-4xl sm:text-5xl text-ink leading-none">
                            02
                        </span>
                        <div>
                            <h3 className="font-display font-bold text-base uppercase tracking-[0.12em]">
                                ATHLETIC NUTRITION
                            </h3>
                            <p className="text-xs uppercase tracking-[0.12em] text-muted mt-2 leading-relaxed">
                                Log breakfast, lunch, dinner, and snacks with live macro progress bars tailored to daily targets.
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* ── Quick Guest Access Callout ────────────────────── */}
            <section className="max-w-5xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">
                <div className="bg-stone border border-border rounded-sm px-6 sm:px-12 py-12 text-center relative">
                    <h2 className="font-display font-extrabold uppercase tracking-[0.06em] text-2xl sm:text-4xl text-ink">
                        START YOUR SESSION
                    </h2>
                    <p className="text-[11px] uppercase tracking-[0.18em] text-muted mt-2">
                        TRY FITAPP INSTANTLY WITH A 7-DAY GUEST PASS OR CREATE AN ACCOUNT
                    </p>

                    <form
                        onSubmit={handleQuickGuest}
                        className="mt-6 max-w-md mx-auto flex flex-col sm:flex-row gap-2"
                    >
                        <input
                            type="text"
                            value={guestName}
                            onChange={(e) => setGuestName(e.target.value)}
                            maxLength={30}
                            placeholder="ENTER YOUR NAME..."
                            className="flex-1 bg-card border border-border rounded-full px-5 py-3 text-xs uppercase tracking-[0.14em] text-ink placeholder-muted focus:border-ink"
                        />
                        <button
                            type="submit"
                            disabled={guestLoading}
                            className="bg-cta text-cta-ink px-6 py-3 rounded-full text-[10px] font-semibold uppercase tracking-[0.18em] hover:opacity-85 transition disabled:opacity-50 flex items-center justify-center gap-2"
                        >
                            {guestLoading ? <Spinner size="sm" light /> : 'TRY GUEST →'}
                        </button>
                    </form>
                </div>
            </section>

            <EditorialFooter />
        </div>
    );
};

export default LandingPage;
