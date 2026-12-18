// Add this import at the top of App.js
import Layout from './components/common/Layout';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import ProtectedRoute from './components/common/ProtectedRoute';

// Auth & Public pages
import LandingPage  from './pages/LandingPage';
import LoginPage    from './pages/Auth/LoginPage';
import RegisterPage from './pages/Auth/RegisterPage';

// Protected pages
import DashboardPage     from './pages/Dashboard/DashboardPage';
import ProfilePage       from './pages/Profile/ProfilePage';
import WorkoutPage       from './pages/Workout/WorkoutPage';
import NutritionPage     from './pages/Nutrition/NutritionPage';
import FeedPage          from './pages/Feed/FeedPage';
import ChallengesPage    from './pages/Challenges/ChallengesPage';
import NotificationsPage from './pages/Notifications/NotificationsPage';

function App() {
    return (
        <ThemeProvider>
            <AuthProvider>
                <Router>
                    {/* Global toast notifications */}
                    <Toaster
                        position="top-right"
                        toastOptions={{
                            style: {
                                background: 'var(--btn-bg)',
                                color:      'var(--btn-text)',
                                border:     '1px solid var(--border-hairline)',
                                fontSize:   '13px',
                                borderRadius: '9999px',
                                padding:    '10px 18px',
                            },
                        }}
                    />

                <Routes>
                    {/* ── Public Routes ──────────────────── */}
                    <Route path="/login"    element={<LoginPage />} />
                    <Route path="/register" element={<RegisterPage />} />

                    {/* ── Protected Routes ───────────────── */}
                    <Route path="/dashboard" element={
                        <ProtectedRoute>
                           <Layout><DashboardPage /></Layout>
                       </ProtectedRoute>
                    }/>
                    <Route path="/profile/:id" element={
                        <ProtectedRoute>
                           <Layout><ProfilePage /></Layout>
                       </ProtectedRoute>
                    }/>
                    <Route path="/workouts" element={
                        <ProtectedRoute>
                            <Layout><WorkoutPage /></Layout>
                        </ProtectedRoute>
                    }/>
                    <Route path="/nutrition" element={
                        <ProtectedRoute>
                            <Layout><NutritionPage /></Layout>
                        </ProtectedRoute>
                    }/>
                    <Route path="/feed" element={
                        <ProtectedRoute>
                            <Layout><FeedPage /></Layout>
                        </ProtectedRoute>
                    }/>
                    <Route path="/challenges" element={
                        <ProtectedRoute>
                            <Layout><ChallengesPage /></Layout>
                        </ProtectedRoute>
                    }/>
                    <Route path="/notifications" element={
                        <ProtectedRoute>
                            <Layout><NotificationsPage /></Layout>
                        </ProtectedRoute>
                    }/>

                    {/* ── Public Landing & Default redirect ── */}
                    <Route path="/"  element={<LandingPage />} />
                    <Route path="*"  element={<Navigate to="/dashboard" replace />} />
                    </Routes>
                </Router>
            </AuthProvider>
        </ThemeProvider>
    );
}

export default App;