import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import ThemeToggle from '../../components/common/ThemeToggle';
import toast from 'react-hot-toast';
import Spinner from '../../components/common/Spinner';

const FITNESS_GOALS = [
    'Strength', 'Endurance', 'Weight Loss',
    'Muscle Gain', 'Flexibility', 'Cardio', 'Muscle-Ups'
];

const RegisterPage = () => {
    const [formData, setFormData] = useState({
        name: '', email: '', password: '', confirmPassword: '',
    });
    const [selectedGoals, setSelectedGoals] = useState([]);
    const [loading,        setLoading]       = useState(false);
    const { register }                       = useAuth();
    const navigate                           = useNavigate();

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

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (formData.password !== formData.confirmPassword) {
            return toast.error('Passwords do not match');
        }
        if (formData.password.length < 6) {
            return toast.error('Password must be at least 6 characters');
        }

        setLoading(true);
        try {
            await register({
                name:         formData.name,
                email:        formData.email,
                password:     formData.password,
                fitnessGoals: selectedGoals,
            });
            toast.success('Account created! Welcome!');
            navigate('/dashboard');
        } catch (error) {
            toast.error(error.response?.data?.message || 'Registration failed');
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
                                NEW ATHLETE
                            </p>
                            <h1 className="font-display font-black text-3xl sm:text-4xl uppercase tracking-wide mt-3 leading-tight">
                                BUILD YOUR ROUTINE
                            </h1>
                            <p className="text-xs text-neutral-400 uppercase tracking-[0.14em] mt-3 leading-relaxed">
                                Create your profile, pick your focus areas, and start logging sessions in seconds.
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
                                Create Account
                            </h2>
                            <span className="text-[10px] uppercase tracking-[0.2em] text-muted">
                                ONBOARDING
                            </span>
                        </div>

                        <form onSubmit={handleSubmit} className="space-y-4">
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
                                {loading ? <Spinner size="sm" light /> : 'Create Account →'}
                            </button>
                        </form>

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
