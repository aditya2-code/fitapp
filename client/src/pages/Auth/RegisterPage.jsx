import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { authAPI } from '../../api';
import ThemeToggle from '../../components/common/ThemeToggle';
import toast from 'react-hot-toast';
import Spinner from '../../components/common/Spinner';

const FITNESS_GOALS = [
    'Strength', 'Endurance', 'Weight Loss',
    'Muscle Gain', 'Flexibility', 'Cardio', 'Muscle-Ups',
];

const RESEND_COOLDOWN_SEC = 30;

const RegisterPage = () => {
    const [formData, setFormData] = useState({
        name: '', email: '', password: '', confirmPassword: '',
    });
    const [selectedGoals, setSelectedGoals] = useState([]);
    const [step,          setStep]          = useState('details'); // 'details' | 'otp'
    const [otp,           setOtp]           = useState('');
    const [cooldown,      setCooldown]      = useState(0);
    const [devFallback,   setDevFallback]   = useState(false);
    const [loading,       setLoading]       = useState(false);
    const { verifyRegisterOtp }             = useAuth();
    const navigate                          = useNavigate();

    useEffect(() => {
        if (cooldown <= 0) return;
        const timer = setInterval(() => {
            setCooldown((prev) => (prev > 0 ? prev - 1 : 0));
        }, 1000);
        return () => clearInterval(timer);
    }, [cooldown]);

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const toggleGoal = (goal) => {
        setSelectedGoals((prev) =>
            prev.includes(goal)
                ? prev.filter((g) => g !== goal)
                : [...prev, goal]
        );
    };

    const sendOtp = async () => {
        const res = await authAPI.sendRegisterOtp({
            name:         formData.name.trim(),
            email:        formData.email.trim(),
            password:     formData.password,
            fitnessGoals: selectedGoals,
        });
        setDevFallback(Boolean(res.data?.devFallback));
        setCooldown(RESEND_COOLDOWN_SEC);
        return res.data;
    };

    const handleSendOtp = async (e) => {
        e.preventDefault();

        if (formData.password !== formData.confirmPassword) {
            return toast.error('Passwords do not match');
        }
        if (formData.password.length < 6) {
            return toast.error('Password must be at least 6 characters');
        }

        setLoading(true);
        try {
            const data = await sendOtp();
            setStep('otp');
            setOtp('');
            toast.success(data?.message || 'OTP sent to your email!');
        } catch (error) {
            toast.error(error.response?.data?.message || 'Could not send OTP');
        } finally {
            setLoading(false);
        }
    };

    const handleResendOtp = async () => {
        if (cooldown > 0 || loading) return;
        setLoading(true);
        try {
            const data = await sendOtp();
            setOtp('');
            toast.success(data?.message || 'New OTP sent!');
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed to resend OTP');
        } finally {
            setLoading(false);
        }
    };

    const handleVerifyOtp = async (e) => {
        e.preventDefault();
        const cleanOtp = otp.trim();
        if (!/^\d{6}$/.test(cleanOtp)) {
            return toast.error('Enter the 6-digit OTP sent to your email');
        }

        setLoading(true);
        try {
            await verifyRegisterOtp({
                email: formData.email.trim(),
                otp:   cleanOtp,
            });
            toast.success('Email verified! Welcome!');
            navigate('/dashboard');
        } catch (error) {
            toast.error(error.response?.data?.message || 'Invalid OTP');
        } finally {
            setLoading(false);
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
                            to="/login"
                            className="px-4 py-1.5 rounded-full border border-border bg-card text-[10px] font-medium uppercase tracking-[0.16em] hover:border-ink transition"
                        >
                            Sign In
                        </Link>
                    </div>
                </div>
            </header>

            <div className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-10 flex items-center">
                <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">

                    {/* Left Editorial Dark Card */}
                    <div className="lg:col-span-5 bg-[#111111] border border-neutral-800 text-white p-8 sm:p-10 rounded-sm flex flex-col justify-between">
                        <div>
                            <p className="text-[10px] uppercase tracking-[0.22em] text-neutral-400">
                                {step === 'otp' ? 'EMAIL VERIFICATION' : 'NEW ATHLETE'}
                            </p>
                            <h1 className="font-display font-black text-3xl sm:text-4xl uppercase tracking-wide mt-3 leading-tight">
                                {step === 'otp' ? 'CHECK YOUR INBOX' : 'BUILD YOUR ROUTINE'}
                            </h1>
                            <p className="text-xs text-neutral-400 uppercase tracking-[0.14em] mt-3 leading-relaxed">
                                {step === 'otp'
                                    ? 'Enter the 6-digit verification code we emailed to confirm your account.'
                                    : 'Create your profile, verify your email with an OTP, and start logging sessions in seconds.'}
                            </p>
                        </div>

                        <div className="bg-stone border border-border text-ink p-5 rounded-sm mt-10">
                            <p className="font-display font-bold text-xs uppercase tracking-[0.18em]">
                                TRACK · CONNECT · ACHIEVE
                            </p>
                            <p className="text-[11px] text-muted mt-1">
                                Join challenges and compare progress with friends.
                            </p>
                        </div>
                    </div>

                    {/* Right Registration Card */}
                    <div className="lg:col-span-7 bg-card border border-border rounded-sm p-8 sm:p-10">
                        <div className="flex items-center justify-between mb-6">
                            <h2 className="font-display font-bold text-xl uppercase tracking-[0.08em] text-ink">
                                {step === 'otp' ? 'Verify Email OTP' : 'Create Account'}
                            </h2>
                            <span className="text-[10px] uppercase tracking-[0.2em] text-muted">
                                {step === 'otp' ? 'STEP 2 / 2' : 'STEP 1 / 2'}
                            </span>
                        </div>

                        {step === 'details' ? (
                            <form onSubmit={handleSendOtp} className="space-y-4">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-[10px] uppercase tracking-[0.18em] text-muted mb-1.5">
                                            Full Name
                                        </label>
                                        <input
                                            type="text"
                                            name="name"
                                            value={formData.name}
                                            onChange={handleChange}
                                            placeholder="Raj Kumar"
                                            required
                                            className="w-full bg-canvas border border-border rounded-lg px-4 py-3 text-sm text-ink placeholder-muted/60 focus:border-ink transition"
                                        />
                                    </div>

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
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-[10px] uppercase tracking-[0.18em] text-muted mb-1.5">
                                            Password
                                        </label>
                                        <input
                                            type="password"
                                            name="password"
                                            value={formData.password}
                                            onChange={handleChange}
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
                                            name="confirmPassword"
                                            value={formData.confirmPassword}
                                            onChange={handleChange}
                                            placeholder="••••••••"
                                            required
                                            className="w-full bg-canvas border border-border rounded-lg px-4 py-3 text-sm text-ink placeholder-muted/60 focus:border-ink transition"
                                        />
                                    </div>
                                </div>

                                {/* Fitness Goals */}
                                <div>
                                    <label className="block text-[10px] uppercase tracking-[0.18em] text-muted mb-2">
                                        Fitness Goals (optional)
                                    </label>
                                    <div className="flex flex-wrap gap-2">
                                        {FITNESS_GOALS.map((goal) => (
                                            <button
                                                key={goal}
                                                type="button"
                                                onClick={() => toggleGoal(goal)}
                                                className={`px-3.5 py-1.5 rounded-full text-[11px] font-medium uppercase tracking-[0.12em] border transition ${
                                                    selectedGoals.includes(goal)
                                                        ? 'bg-cta border-cta text-cta-ink'
                                                        : 'bg-canvas border-border text-muted hover:border-ink hover:text-ink'
                                                }`}
                                            >
                                                {goal}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <button
                                    type="submit"
                                    disabled={loading}
                                    className="w-full bg-cta text-cta-ink text-xs font-semibold uppercase tracking-[0.18em] py-3.5 rounded-full hover:opacity-85 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 mt-2"
                                >
                                    {loading ? <Spinner size="sm" light /> : 'Send Verification OTP →'}
                                </button>
                            </form>
                        ) : (
                            <form onSubmit={handleVerifyOtp} className="space-y-5">
                                <div className="bg-stone-soft border border-border rounded-sm p-4 text-xs text-muted leading-relaxed">
                                    We sent a 6-digit verification code to{' '}
                                    <span className="text-ink font-semibold">{formData.email}</span>.
                                    It expires in 10 minutes.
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
                                        value={otp}
                                        onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                                        placeholder="123456"
                                        required
                                        className="w-full bg-canvas border border-border rounded-lg px-4 py-3.5 text-center font-display text-2xl font-bold tracking-[0.4em] text-ink placeholder-muted/40 focus:border-ink transition"
                                    />
                                </div>

                                <button
                                    type="submit"
                                    disabled={loading}
                                    className="w-full bg-cta text-cta-ink text-xs font-semibold uppercase tracking-[0.18em] py-3.5 rounded-full hover:opacity-85 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                                >
                                    {loading ? <Spinner size="sm" light /> : 'Verify & Create Account →'}
                                </button>

                                <div className="flex items-center justify-between text-[11px] uppercase tracking-[0.14em] pt-1">
                                    <button
                                        type="button"
                                        onClick={() => { setStep('details'); setOtp(''); }}
                                        className="text-muted hover:text-ink transition"
                                    >
                                        ← Edit Details
                                    </button>
                                    <button
                                        type="button"
                                        onClick={handleResendOtp}
                                        disabled={cooldown > 0 || loading}
                                        className="text-ink font-semibold underline underline-offset-4 disabled:opacity-40 disabled:no-underline"
                                    >
                                        {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend OTP'}
                                    </button>
                                </div>
                            </form>
                        )}

                        <p className="text-muted text-xs text-center mt-6 uppercase tracking-[0.12em]">
                            Already have an account?{' '}
                            <Link to="/login" className="text-ink font-semibold underline underline-offset-4">
                                Sign In
                            </Link>
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default RegisterPage;
