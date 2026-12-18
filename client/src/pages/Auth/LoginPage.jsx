import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import ThemeToggle from '../../components/common/ThemeToggle';
import toast from 'react-hot-toast';
import Spinner from '../../components/common/Spinner';

const LoginPage = () => {
    const [formData, setFormData] = useState({ email: '', password: '' });
    const [loading,  setLoading]  = useState(false);
    const { login, guestLogin }   = useAuth();
    const [guestName,    setGuestName]    = useState('');
    const [guestLoading, setGuestLoading] = useState(false);
    const navigate                = useNavigate();

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            await login(formData);
            toast.success('Welcome back!');
            navigate('/dashboard');
        } catch (error) {
            toast.error(error.response?.data?.message || 'Login failed');
        } finally {
            setLoading(false);
        }
    };

    const handleGuest = async (e) => {
        e.preventDefault();
        const name = guestName.trim();
        if (name.length < 2) return toast.error('Enter a name with at least 2 characters');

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

            {/* Minimal Top Bar */}
            <header className="bg-card border-b border-border">
                <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 grid grid-cols-[1fr_auto_1fr] items-center gap-2">
                    <Link
                        to="/"
                        className="justify-self-start text-[10px] uppercase tracking-[0.2em] text-muted hover:text-ink transition"
                    >
                        ← Studio
                    </Link>
                    <Link
                        to="/"
                        className="justify-self-center font-display font-extrabold text-lg tracking-[0.16em] uppercase text-ink"
                    >
                        FITAPP
                    </Link>
                    <div className="flex items-center gap-2 justify-self-end">
                        <ThemeToggle showLabel={false} />
                        <Link
                            to="/register"
                            className="px-4 py-1.5 rounded-full border border-border bg-card text-[10px] font-medium uppercase tracking-[0.16em] hover:border-ink transition"
                        >
                            Register
                        </Link>
                    </div>
                </div>
            </header>

            {/* Editorial Auth Grid */}
            <div className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-10 flex items-center">
                <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">

                    {/* Left Editorial Stone Panel */}
                    <div className="lg:col-span-5 bg-stone border border-border p-8 sm:p-10 rounded-sm flex flex-col justify-between">
                        <div>
                            <p className="text-[10px] uppercase tracking-[0.22em] text-muted">
                                MEMBER ACCESS
                            </p>
                            <h1 className="font-display font-black text-3xl sm:text-4xl uppercase tracking-wide text-ink mt-3 leading-tight">
                                WELCOME BACK
                            </h1>
                            <p className="text-xs text-muted uppercase tracking-[0.14em] mt-3 leading-relaxed">
                                Track workouts, daily macros, and live challenge leaderboards in one clean workspace.
                            </p>
                        </div>

                        <div className="space-y-4 mt-10 pt-6 border-t border-border/80">
                            <div className="flex items-start gap-4">
                                <span className="font-display font-bold text-lg text-ink">01</span>
                                <div>
                                    <p className="text-xs font-semibold uppercase tracking-[0.16em]">WORKOUT LOGGER</p>
                                    <p className="text-[11px] text-muted mt-0.5">Sets, reps, volume & 84-day heatmap</p>
                                </div>
                            </div>
                            <div className="flex items-start gap-4">
                                <span className="font-display font-bold text-lg text-ink">02</span>
                                <div>
                                    <p className="text-xs font-semibold uppercase tracking-[0.16em]">NUTRITION & MACROS</p>
                                    <p className="text-[11px] text-muted mt-0.5">Instant food lookup & daily meal breakdown</p>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Right Sign-In Card */}
                    <div className="lg:col-span-7 bg-card border border-border rounded-sm p-8 sm:p-10">
                        <div className="flex items-center justify-between mb-6">
                            <h2 className="font-display font-bold text-xl uppercase tracking-[0.08em] text-ink">
                                Sign In
                            </h2>
                            <span className="text-[10px] uppercase tracking-[0.2em] text-muted">
                                ACCOUNT
                            </span>
                        </div>

                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div>
                                <label className="block text-[10px] uppercase tracking-[0.18em] text-muted mb-1.5">
                                    Email
                                </label>
                                <input
                                    type="email"
                                    name="email"
                                    value={formData.email}
                                    onChange={handleChange}
                                    placeholder="you@example.com"
                                    required
                                    className="w-full bg-canvas border border-border rounded-lg px-4 py-3 text-sm text-ink placeholder-muted/60 focus:border-ink transition"
                                />
                            </div>

                            <div>
                                <label className="block text-[10px] uppercase tracking-[0.18em] text-muted mb-1.5">
                                    Password
                                </label>
                                <input
                                    type="password"
                                    name="password"
                                    value={formData.password}
                                    onChange={handleChange}
                                    placeholder="••••••••"
                                    required
                                    className="w-full bg-canvas border border-border rounded-lg px-4 py-3 text-sm text-ink placeholder-muted/60 focus:border-ink transition"
                                />
                            </div>

                            <button
                                type="submit"
                                disabled={loading}
                                className="w-full bg-cta text-cta-ink text-xs font-semibold uppercase tracking-[0.18em] py-3.5 rounded-full hover:opacity-85 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                            >
                                {loading ? <Spinner size="sm" light /> : 'Sign In →'}
                            </button>
                        </form>

                        {/* Divider */}
                        <div className="flex items-center gap-3 my-6">
                            <div className="flex-1 h-px bg-border" />
                            <span className="text-[10px] uppercase tracking-[0.2em] text-muted">or quick guest</span>
                            <div className="flex-1 h-px bg-border" />
                        </div>

                        {/* Guest login */}
                        <form onSubmit={handleGuest} className="space-y-3">
                            <input
                                type="text"
                                value={guestName}
                                onChange={(e) => setGuestName(e.target.value)}
                                maxLength={30}
                                placeholder="Your name for guest session"
                                className="w-full bg-canvas border border-border rounded-lg px-4 py-3 text-sm text-ink placeholder-muted/60 focus:border-ink transition"
                            />
                            <button
                                type="submit"
                                disabled={guestLoading}
                                className="w-full border border-ink text-ink text-xs font-semibold uppercase tracking-[0.18em] py-3 rounded-full hover:bg-cta hover:text-cta-ink hover:border-cta transition disabled:opacity-50 flex items-center justify-center gap-2"
                            >
                                {guestLoading ? <Spinner size="sm" /> : 'Continue as Guest'}
                            </button>
                            <p className="text-muted text-[11px] text-center">
                                Guest accounts are deleted after 7 days.
                            </p>
                        </form>

                        <p className="text-muted text-xs text-center mt-6 uppercase tracking-[0.12em]">
                            Don't have an account?{' '}
                            <Link to="/register" className="text-ink font-semibold underline underline-offset-4">
                                Sign Up
                            </Link>
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default LoginPage;
