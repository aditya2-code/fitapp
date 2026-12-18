import { useState, useEffect, useCallback } from 'react';
import { useAuth }                           from '../../context/AuthContext';
import { challengeAPI, workoutAPI }          from '../../api';
import Spinner                               from '../../components/common/Spinner';
import toast                                 from 'react-hot-toast';

const METRICS = [
    { value: 'total_workouts',   label: 'Total Workouts',   tag: 'VOLUME' },
    { value: 'total_minutes',    label: 'Total Minutes',    tag: 'TIME'   },
    { value: 'challenge_points', label: 'Challenge Points', tag: 'POINTS' },
];

const ChallengesPage = () => {
    const { user } = useAuth();

    const [challenges,   setChallenges]   = useState([]);
    const [leaderboard,  setLeaderboard]  = useState(null);
    const [workouts,     setWorkouts]     = useState([]);
    const [loading,      setLoading]      = useState(true);
    const [showCreate,   setShowCreate]   = useState(false);
    const [activeTab,    setActiveTab]    = useState('all');
    const [selectedChal, setSelectedChal] = useState(null);
    const [submitting,   setSubmitting]   = useState(false);
    const [selectedWkt,  setSelectedWkt]  = useState('');

    const [form, setForm] = useState({
        title: '', description: '',
        metric: 'total_workouts',
        startDate: '', endDate: '',
    });

    const fetchData = useCallback(async () => {
        try {
            const [chalRes, wktRes] = await Promise.all([
                challengeAPI.getAll(),
                workoutAPI.getUserWorkouts(user._id),
            ]);
            setChallenges(chalRes.data);
            setWorkouts(wktRes.data);
        } catch {
            toast.error('Failed to load challenges');
        } finally {
            setLoading(false);
        }
    }, [user._id]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const handleCreate = async () => {
        if (!form.title || !form.startDate || !form.endDate)
            return toast.error('Title, start and end date are required');
        setSubmitting(true);
        try {
            const res = await challengeAPI.create(form);
            setChallenges([res.data, ...challenges]);
            setShowCreate(false);
            setForm({
                title: '', description: '',
                metric: 'total_workouts',
                startDate: '', endDate: '',
            });
            toast.success('Challenge created!');
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to create');
        } finally {
            setSubmitting(false);
        }
    };

    const handleJoin = async (id) => {
        try {
            await challengeAPI.join(id);
            fetchData();
            toast.success('Joined challenge!');
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to join');
        }
    };

    const handleLeave = async (id) => {
        try {
            await challengeAPI.leave(id);
            fetchData();
            toast.success('Left challenge');
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to leave');
        }
    };

    const handleDelete = async (id) => {
        try {
            await challengeAPI.delete(id);
            setChallenges(challenges.filter((c) => c._id !== id));
            if (selectedChal?._id === id) {
                setSelectedChal(null);
                setLeaderboard(null);
            }
            toast.success('Challenge deleted');
        } catch {
            toast.error('Failed to delete');
        }
    };

    const handleViewLeaderboard = async (challenge) => {
        try {
            setSelectedChal(challenge);
            const res = await challengeAPI.getLeaderboard(challenge._id);
            setLeaderboard(res.data);
        } catch {
            toast.error('Failed to load leaderboard');
        }
    };

    const handleSubmitWorkout = async () => {
        if (!selectedWkt) return toast.error('Select a workout first');
        setSubmitting(true);
        try {
            await challengeAPI.submit(selectedChal._id, { workoutId: selectedWkt });
            const res = await challengeAPI.getLeaderboard(selectedChal._id);
            setLeaderboard(res.data);
            setSelectedWkt('');
            toast.success('Workout submitted! Score updated');
        } catch (err) {
            toast.error(err.response?.data?.message || 'Submission failed');
        } finally {
            setSubmitting(false);
        }
    };

    const isParticipant = (challenge) =>
        challenge.participants?.some((p) => p.user?._id === user._id);

    const isCreator = (challenge) =>
        challenge.createdBy?._id === user._id;

    const filtered = challenges.filter((c) => {
        if (activeTab === 'mine')   return isParticipant(c);
        if (activeTab === 'active') return c.isActive;
        return true;
    });

    if (loading) return (
        <div className="flex justify-center items-center h-64">
            <Spinner size="lg" />
        </div>
    );

    return (
        <div className="max-w-6xl mx-auto space-y-8">

            {/* Editorial Header */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-border pb-6">
                <div>
                    <p className="text-[10px] uppercase tracking-[0.22em] text-muted">
                        COMPETE & RANK
                    </p>
                    <h1 className="font-display font-black text-3xl sm:text-5xl uppercase tracking-wide text-ink mt-1">
                        CHALLENGES
                    </h1>
                </div>
                <button
                    onClick={() => setShowCreate(!showCreate)}
                    className={`px-6 py-3 rounded-full text-[10px] font-semibold uppercase tracking-[0.18em] transition ${
                        showCreate
                            ? 'bg-card border border-border text-ink hover:border-ink'
                            : 'bg-cta text-cta-ink hover:opacity-85'
                    }`}
                >
                    {showCreate ? 'Cancel' : '+ Create Challenge'}
                </button>
            </div>

            {/* Create Form */}
            {showCreate && (
                <div className="bg-card border border-border rounded-sm p-6 sm:p-8 space-y-5">
                    <div className="flex items-center justify-between border-b border-border pb-4">
                        <h2 className="font-display font-bold text-lg uppercase tracking-wider text-ink">
                            New Challenge
                        </h2>
                        <span className="text-[10px] uppercase tracking-[0.18em] text-muted">
                            ARENA SETUP
                        </span>
                    </div>

                    <div>
                        <label className="block text-[10px] uppercase tracking-[0.18em] text-muted mb-1.5">
                            Title *
                        </label>
                        <input
                            value={form.title}
                            onChange={(e) => setForm({ ...form, title: e.target.value })}
                            placeholder="e.g. 30 Day Pull-Up Challenge"
                            className="w-full bg-canvas border border-border rounded-lg px-4 py-2.5 text-sm text-ink focus:border-ink"
                        />
                    </div>

                    <div>
                        <label className="block text-[10px] uppercase tracking-[0.18em] text-muted mb-1.5">
                            Description
                        </label>
                        <textarea
                            value={form.description}
                            onChange={(e) => setForm({ ...form, description: e.target.value })}
                            placeholder="Describe the challenge..."
                            rows={2}
                            className="w-full bg-canvas border border-border rounded-lg px-4 py-2.5 text-sm text-ink focus:border-ink resize-none"
                        />
                    </div>

                    {/* Metric Selector */}
                    <div>
                        <label className="block text-[10px] uppercase tracking-[0.18em] text-muted mb-2">
                            Scoring Metric
                        </label>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            {METRICS.map((m) => (
                                <button
                                    key={m.value}
                                    type="button"
                                    onClick={() => setForm({ ...form, metric: m.value })}
                                    className={`p-4 rounded-sm border text-left transition ${
                                        form.metric === m.value
                                            ? 'border-cta bg-cta text-cta-ink'
                                            : 'border-border bg-canvas text-ink hover:border-ink'
                                    }`}
                                >
                                    <span className={`text-[9px] uppercase tracking-[0.2em] ${
                                        form.metric === m.value ? 'opacity-70' : 'text-muted'
                                    }`}>
                                        {m.tag}
                                    </span>
                                    <p className="font-display font-bold text-xs uppercase tracking-wider mt-1">
                                        {m.label}
                                    </p>
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-[10px] uppercase tracking-[0.18em] text-muted mb-1.5">
                                Start Date *
                            </label>
                            <input
                                type="date"
                                value={form.startDate}
                                onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                                className="w-full bg-canvas border border-border rounded-lg px-4 py-2.5 text-sm text-ink focus:border-ink"
                            />
                        </div>
                        <div>
                            <label className="block text-[10px] uppercase tracking-[0.18em] text-muted mb-1.5">
                                End Date *
                            </label>
                            <input
                                type="date"
                                value={form.endDate}
                                onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                                className="w-full bg-canvas border border-border rounded-lg px-4 py-2.5 text-sm text-ink focus:border-ink"
                            />
                        </div>
                    </div>

                    <button
                        onClick={handleCreate}
                        disabled={submitting}
                        className="w-full bg-cta text-cta-ink text-xs font-semibold uppercase tracking-[0.18em] py-3.5 rounded-full hover:opacity-85 transition disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                        {submitting ? <Spinner size="sm" light /> : 'Create Challenge →'}
                    </button>
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

                {/* Left — Challenge List */}
                <div className="lg:col-span-6 space-y-4">

                    {/* Tabs */}
                    <div className="flex gap-2">
                        {['all', 'active', 'mine'].map((tab) => (
                            <button
                                key={tab}
                                onClick={() => setActiveTab(tab)}
                                className={`px-4 py-1.5 rounded-full text-[10px] font-medium uppercase tracking-[0.18em] border transition ${
                                    activeTab === tab
                                        ? 'bg-cta border-cta text-cta-ink'
                                        : 'bg-card border-border text-muted hover:border-ink hover:text-ink'
                                }`}
                            >
                                {tab}
                            </button>
                        ))}
                    </div>

                    {filtered.length === 0 ? (
                        <div className="bg-stone border border-border rounded-sm p-10 text-center">
                            <p className="text-muted text-xs uppercase tracking-[0.16em]">
                                No challenges found
                            </p>
                        </div>
                    ) : (
                        filtered.map((challenge) => (
                            <div
                                key={challenge._id}
                                className={`bg-card border rounded-sm p-5 cursor-pointer transition ${
                                    selectedChal?._id === challenge._id
                                        ? 'border-ink ring-1 ring-ink'
                                        : 'border-border hover:border-ink'
                                }`}
                                onClick={() => handleViewLeaderboard(challenge)}
                            >
                                <div className="flex items-start justify-between gap-2">
                                    <div className="flex-1">
                                        <div className="flex items-center gap-2 flex-wrap">
                                            <h3 className="font-display font-bold text-base uppercase tracking-wide text-ink">
                                                {challenge.title}
                                            </h3>
                                            <span className={`text-[9px] uppercase tracking-[0.16em] px-2.5 py-0.5 rounded-full border ${
                                                challenge.isActive
                                                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400'
                                                    : 'bg-stone-soft border-border text-muted'
                                            }`}>
                                                {challenge.isActive ? 'Active' : 'Ended'}
                                            </span>
                                        </div>
                                        {challenge.description && (
                                            <p className="text-muted text-xs mt-1.5 leading-relaxed">
                                                {challenge.description}
                                            </p>
                                        )}
                                        <div className="flex gap-4 mt-3 text-[11px] uppercase tracking-[0.1em] text-muted flex-wrap">
                                            <span>
                                                {new Date(challenge.startDate).toLocaleDateString()} –{' '}
                                                {new Date(challenge.endDate).toLocaleDateString()}
                                            </span>
                                            <span>
                                                {challenge.participants?.length || 0} participants
                                            </span>
                                        </div>
                                        <div className="mt-2.5">
                                            <span className="text-[10px] uppercase tracking-[0.14em] bg-stone-soft border border-border px-2.5 py-1 rounded-full text-ink">
                                                {METRICS.find(m => m.value === challenge.metric)?.label}
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                {/* Action Buttons */}
                                <div
                                    className="flex gap-2 mt-4 pt-3 border-t border-border"
                                    onClick={(e) => e.stopPropagation()}
                                >
                                    {isParticipant(challenge) ? (
                                        <>
                                            {!isCreator(challenge) && (
                                                <button
                                                    onClick={() => handleLeave(challenge._id)}
                                                    className="text-[10px] uppercase tracking-[0.16em] border border-border text-muted px-3.5 py-1.5 rounded-full hover:border-red-400 hover:text-red-500 transition"
                                                >
                                                    Leave
                                                </button>
                                            )}
                                            {isCreator(challenge) && (
                                                <button
                                                    onClick={() => handleDelete(challenge._id)}
                                                    className="text-[10px] uppercase tracking-[0.16em] border border-border text-muted px-3.5 py-1.5 rounded-full hover:border-red-400 hover:text-red-500 transition"
                                                >
                                                    Delete
                                                </button>
                                            )}
                                            <span className="text-[10px] uppercase tracking-[0.16em] bg-cta text-cta-ink px-3.5 py-1.5 rounded-full">
                                                ✓ Joined
                                            </span>
                                        </>
                                    ) : (
                                        challenge.isActive && (
                                            <button
                                                onClick={() => handleJoin(challenge._id)}
                                                className="text-[10px] uppercase tracking-[0.16em] bg-cta text-cta-ink px-5 py-1.5 rounded-full hover:opacity-85 transition"
                                            >
                                                Join Challenge
                                            </button>
                                        )
                                    )}
                                </div>
                            </div>
                        ))
                    )}
                </div>

                {/* Right — Leaderboard */}
                <div className="lg:col-span-6">
                    {!selectedChal ? (
                        <div className="bg-stone border border-border rounded-sm p-12 text-center sticky top-36">
                            <p className="font-display font-bold text-lg uppercase tracking-wider text-ink mb-2">
                                Leaderboard
                            </p>
                            <p className="text-muted text-xs uppercase tracking-[0.16em]">
                                Select a challenge to view rankings
                            </p>
                        </div>
                    ) : (
                        <div className="bg-card border border-ink rounded-sm p-6 space-y-5 sticky top-36">
                            <div className="border-b border-border pb-4">
                                <p className="text-[10px] uppercase tracking-[0.2em] text-muted">
                                    LIVE STANDINGS
                                </p>
                                <h2 className="font-display font-bold text-lg uppercase tracking-wider text-ink mt-1">
                                    {leaderboard?.challengeTitle}
                                </h2>
                                <p className="text-muted text-xs mt-1 uppercase tracking-[0.12em]">
                                    {leaderboard?.totalParticipants} participants ·{' '}
                                    {METRICS.find(m => m.value === leaderboard?.metric)?.label}
                                </p>
                            </div>

                            {/* Submit Workout */}
                            {isParticipant(selectedChal) && selectedChal.isActive && (
                                <div className="bg-stone-soft border border-border rounded-sm p-4 space-y-3">
                                    <p className="text-ink text-[10px] uppercase tracking-[0.18em] font-semibold">
                                        Submit a workout
                                    </p>
                                    <select
                                        value={selectedWkt}
                                        onChange={(e) => setSelectedWkt(e.target.value)}
                                        className="w-full bg-card border border-border rounded-lg px-3.5 py-2 text-ink text-sm focus:border-ink"
                                    >
                                        <option value="">Select workout...</option>
                                        {workouts.map((w) => (
                                            <option key={w._id} value={w._id}>
                                                {w.title} — {new Date(w.date).toLocaleDateString()}
                                            </option>
                                        ))}
                                    </select>
                                    <button
                                        onClick={handleSubmitWorkout}
                                        disabled={submitting}
                                        className="w-full bg-cta text-cta-ink py-2.5 rounded-full text-[10px] font-semibold uppercase tracking-[0.18em] hover:opacity-85 transition disabled:opacity-50 flex items-center justify-center gap-2"
                                    >
                                        {submitting ? <Spinner size="sm" light /> : 'Submit & Update Score →'}
                                    </button>
                                </div>
                            )}

                            {/* Rankings */}
                            <div className="space-y-2">
                                {leaderboard?.leaderboard?.map((entry) => (
                                    <div
                                        key={entry.user?._id}
                                        className={`flex items-center gap-3 p-3 rounded-sm border transition ${
                                            entry.isCurrentUser
                                                ? 'bg-stone border-ink'
                                                : 'bg-canvas border-border'
                                        }`}
                                    >
                                        {/* Rank Badge */}
                                        <div className={`w-8 h-8 rounded-full flex items-center justify-center font-display text-xs font-bold flex-shrink-0 ${
                                            entry.rank === 1 ? 'bg-cta text-cta-ink' :
                                            entry.rank === 2 ? 'bg-neutral-600 text-white' :
                                            entry.rank === 3 ? 'bg-neutral-500 text-white' :
                                            'bg-card border border-border text-muted'
                                        }`}>
                                            {entry.rank}
                                        </div>

                                        {/* Avatar */}
                                        <div className="w-8 h-8 rounded-full bg-cta flex items-center justify-center text-cta-ink text-xs font-bold flex-shrink-0">
                                            {entry.user?.name?.charAt(0).toUpperCase()}
                                        </div>

                                        {/* Name */}
                                        <div className="flex-1 min-w-0">
                                            <p className="text-sm font-medium truncate text-ink">
                                                {entry.user?.name}
                                                {entry.isCurrentUser && (
                                                    <span className="text-[10px] uppercase tracking-[0.12em] text-muted ml-1.5">
                                                        (you)
                                                    </span>
                                                )}
                                            </p>
                                        </div>

                                        {/* Score */}
                                        <p className="font-display text-ink font-bold text-sm">
                                            {entry.score} <span className="text-[10px] font-sans text-muted uppercase">pts</span>
                                        </p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default ChallengesPage;
