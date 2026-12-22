import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { authAPI } from '../../api';
import ThemeToggle from '../../components/common/ThemeToggle';
import toast from 'react-hot-toast';
import Spinner from '../../components/common/Spinner';

const RESEND_COOLDOWN_SEC = 30;

const LoginPage = () => {
    const [mode, setMode]               = useState('login'); // 'login' | 'forgot' | 'reset'
    const [formData, setFormData]       = useState({ email: '', password: '' });
    const [loading, setLoading]         = useState(false);
    const [loginError, setLoginError]   = useState('');
    const [guestName, setGuestName]     = useState('');
    const [guestLoading, setGuestLoading] = useState(false);

    // Forgot password state
    const [resetEmail, setResetEmail]   = useState('');
    const [resetOtp, setResetOtp]       = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [cooldown, setCooldown]       = useState(0);
    const [devFallback, setDevFallback] = useState(false);

    const { login, guestLogin } = useAuth();
    const navigate = useNavigate();

    useEffect(() => {
        if (cooldown <= 0) return;
        const timer = setInterval(() => {
            setCooldown((prev) => (prev > 0 ? prev - 1 : 0));
        }, 1000);
        return () => clearInterval(timer);
    }, [cooldown]);

    const handleChange = (e) => {
        if (loginError) setLoginError('');
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoginError('');
        setLoading(true);
        try {
            await login(formData);
            toast.success('Welcome back!');
            navigate('/dashboard');
        } catch (error) {
            const msg = error.response?.status === 401
                ? 'Wrong email or password'
                : (error.response?.data?.message || 'Login failed');
            setLoginError(msg);
            toast.error(msg);
        } finally {
            setLoading(false);
        }
    };

    const handleOpenForgot = () => {
        setResetEmail(formData.email || '');
        setResetOtp('');
        setNewPassword('');
        setConfirmPassword('');
        setDevFallback(false);
        setMode('forgot');
    };

    const handleSendResetOtp = async (e) => {
        e.preventDefault();
        const cleanEmail = resetEmail.trim();
        if (!cleanEmail) return toast.error('Enter your registered email');

        setLoading(true);
        try {
            const { data } = await authAPI.forgotPassword(cleanEmail);
            setDevFallback(Boolean(data?.devFallback));
            setCooldown(RESEND_COOLDOWN_SEC);
            setMode('reset');
            toast.success(data?.message || 'Reset OTP sent to your email');
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed to send reset OTP');
        } finally {
            setLoading(false);
        }
    };

    const handleResendResetOtp = async () => {
        if (cooldown > 0 || loading) return;
        setLoading(true);
        try {
            const { data } = await authAPI.forgotPassword(resetEmail.trim());
            setDevFallback(Boolean(data?.devFallback));
            setCooldown(RESEND_COOLDOWN_SEC);
            setResetOtp('');
            toast.success(data?.message || 'New reset OTP sent');
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed to resend OTP');
        } finally {
            setLoading(false);
        }
    };

    const handleResetPassword = async (e) => {
        e.preventDefault();
        if (!/^\d{6}$/.test(resetOtp.trim())) {
            return toast.error('Enter the 6-digit OTP sent to your email');
        }
        if (newPassword.length < 6) {
            return toast.error('Password must be at least 6 characters');
        }
        if (newPassword !== confirmPassword) {
            return toast.error('Passwords do not match');
        }

        setLoading(true);
        try {
            const { data } = await authAPI.resetPassword({
                email:       resetEmail.trim(),
                otp:         resetOtp.trim(),
                newPassword,
            });
            toast.success(data?.message || 'Password reset! Please sign in.');
            setFormData({ email: resetEmail.trim(), password: '' });
            setMode('login');
        } catch (error) {
            toast.error(error.response?.data?.message || 'Could not reset password');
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
                                {mode === 'login' ? 'MEMBER ACCESS' : 'ACCOUNT RECOVERY'}
                            </p>
                            <h1 className="font-display font-black text-3xl sm:text-4xl uppercase tracking-wide text-ink mt-3 leading-tight">
                                {mode === 'login' ? 'WELCOME BACK' : 'RESET ACCESS'}
                            </h1>
                            <p className="text-xs text-muted uppercase tracking-[0.14em] mt-3 leading-relaxed">
                                {mode === 'login'
                                    ? 'Track workouts, daily macros, and live challenge leaderboards in one clean workspace.'
                                    : 'Enter your registered email to receive a 6-digit OTP and set a new password.'}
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

                    {/* Right Sign-In / Reset Card */}
                    <div className="lg:col-span-7 bg-card border border-border rounded-sm p-8 sm:p-10">
                        <div className="flex items-center justify-between mb-6">
                            <h2 className="font-display font-bold text-xl uppercase tracking-[0.08em] text-ink">
                                {mode === 'login' ? 'Sign In' : mode === 'forgot' ? 'Forgot Password' : 'Set New Password'}
                            </h2>
                            <span className="text-[10px] uppercase tracking-[0.2em] text-muted">
                                {mode === 'login' ? 'ACCOUNT' : mode === 'forgot' ? 'STEP 1 / 2' : 'STEP 2 / 2'}
                            </span>
                        </div>

                        {mode === 'login' && (
                            <>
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
                                        <div className="flex items-center justify-between mb-1.5">
                                            <label className="block text-[10px] uppercase tracking-[0.18em] text-muted">
                                                Password
                                            </label>
                                            <button
                                                type="button"
                                                onClick={handleOpenForgot}
                                                className="text-[10px] uppercase tracking-[0.14em] text-ink hover:underline underline-offset-4"
                                            >
                                                Forgot password?
                                            </button>
                                        </div>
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

                                    {loginError && (
                                        <div
                                            role="alert"
                                            className="bg-red-500/10 border border-red-500/40 text-red-500 text-xs rounded-lg px-4 py-2.5"
                                        >
                                            {loginError}
                                        </div>
                                    )}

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
                            </>
                        )}

                        {mode === 'forgot' && (
                            <form onSubmit={handleSendResetOtp} className="space-y-4">
                                <p className="text-xs text-muted leading-relaxed">
                                    Enter the email address associated with your account. We'll send you a 6-digit OTP to reset your password.
                                </p>

                                <div>
                                    <label className="block text-[10px] uppercase tracking-[0.18em] text-muted mb-1.5">
                                        Registered Email
                                    </label>
                                    <input
                                        type="email"
                                        value={resetEmail}
                                        onChange={(e) => setResetEmail(e.target.value)}
                                        placeholder="you@example.com"
                                        required
                                        className="w-full bg-canvas border border-border rounded-lg px-4 py-3 text-sm text-ink placeholder-muted/60 focus:border-ink transition"
                                    />
                                </div>

                                <button
                                    type="submit"
                                    disabled={loading}
                                    className="w-full bg-cta text-cta-ink text-xs font-semibold uppercase tracking-[0.18em] py-3.5 rounded-full hover:opacity-85 transition disabled:opacity-50 flex items-center justify-center gap-2"
                                >
                                    {loading ? <Spinner size="sm" light /> : 'Send Reset OTP →'}
                                </button>

                                <button
                                    type="button"
                                    onClick={() => setMode('login')}
                                    className="w-full text-[11px] uppercase tracking-[0.14em] text-muted hover:text-ink transition pt-2"
                                >
                                    ← Back to Sign In
                                </button>
                            </form>
                        )}

                        {mode === 'reset' && (
                            <form onSubmit={handleResetPassword} className="space-y-4">
                                <div className="bg-stone-soft border border-border rounded-sm p-4 text-xs text-muted leading-relaxed">
                                    If an account exists for{' '}
                                    <span className="text-ink font-semibold">{resetEmail}</span>, a 6-digit reset OTP has been sent.
                                    {devFallback && (
                                        <p className="mt-2 text-amber-700 dark:text-amber-400">
                                            Dev mode: email credentials are not set — check the server terminal for the OTP.
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <label className="block text-[10px] uppercase tracking-[0.18em] text-muted mb-1.5">
                                        6-Digit OTP
                                    </label>
                                    <input
                                        type="text"
                                        inputMode="numeric"
                                        autoComplete="one-time-code"
                                        maxLength={6}
                                        value={resetOtp}
                                        onChange={(e) => setResetOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                                        placeholder="123456"
                                        required
                                        className="w-full bg-canvas border border-border rounded-lg px-4 py-3 text-center font-display text-xl font-bold tracking-[0.4em] text-ink placeholder-muted/40 focus:border-ink transition"
                                    />
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-[10px] uppercase tracking-[0.18em] text-muted mb-1.5">
                                            New Password
                                        </label>
                                        <input
                                            type="password"
                                            value={newPassword}
                                            onChange={(e) => setNewPassword(e.target.value)}
                                            placeholder="Min 6 characters"
                                            required
                                            className="w-full bg-canvas border border-border rounded-lg px-4 py-3 text-sm text-ink placeholder-muted/60 focus:border-ink transition"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-[10px] uppercase tracking-[0.18em] text-muted mb-1.5">
                                            Confirm Password
                                        </label>
                                        <input
                                            type="password"
                                            value={confirmPassword}
                                            onChange={(e) => setConfirmPassword(e.target.value)}
                                            placeholder="••••••••"
                                            required
                                            className="w-full bg-canvas border border-border rounded-lg px-4 py-3 text-sm text-ink placeholder-muted/60 focus:border-ink transition"
                                        />
                                    </div>
                                </div>

                                <button
                                    type="submit"
                                    disabled={loading}
                                    className="w-full bg-cta text-cta-ink text-xs font-semibold uppercase tracking-[0.18em] py-3.5 rounded-full hover:opacity-85 transition disabled:opacity-50 flex items-center justify-center gap-2"
                                >
                                    {loading ? <Spinner size="sm" light /> : 'Reset Password →'}
                                </button>

                                <div className="flex items-center justify-between text-[11px] uppercase tracking-[0.14em] pt-1">
                                    <button
                                        type="button"
                                        onClick={() => setMode('login')}
                                        className="text-muted hover:text-ink transition"
                                    >
                                        ← Back to Sign In
                                    </button>
                                    <button
                                        type="button"
                                        onClick={handleResendResetOtp}
                                        disabled={cooldown > 0 || loading}
                                        className="text-ink font-semibold underline underline-offset-4 disabled:opacity-40 disabled:no-underline"
                                    >
                                        {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend OTP'}
                                    </button>
                                </div>
                            </form>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default LoginPage;
