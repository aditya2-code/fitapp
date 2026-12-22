import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate }                    from 'react-router-dom';
import { useAuth }                                   from '../../context/AuthContext';
import { userAPI, postAPI }                          from '../../api';
import Spinner                                       from '../../components/common/Spinner';
import toast                                         from 'react-hot-toast';

const FITNESS_GOALS = [
    'Strength','Endurance','Weight Loss',
    'Muscle Gain','Flexibility','Cardio','Muscle-Ups',
];

const ProfilePage = () => {
    const { id }                                      = useParams();
    const navigate                                    = useNavigate();
    const { user: currentUser, updateUser, logout }   = useAuth();
    const isOwnProfile                                = currentUser._id === id;
    const fileRef                                     = useRef();

    const [profile,       setProfile]       = useState(null);
    const [posts,         setPosts]         = useState([]);
    const [loading,       setLoading]       = useState(true);
    const [editing,       setEditing]       = useState(false);
    const [uploading,     setUploading]     = useState(false);
    const [following,     setFollowing]     = useState(false);
    const [confirmDelete, setConfirmDelete] = useState(false);
    const [deleting,      setDeleting]      = useState(false);
    const [formData,  setFormData]  = useState({
        name: '', fitnessGoals: [],
        metrics: { weight: '', height: '' },
    });

    const fetchProfile = useCallback(async () => {
        try {
            setLoading(true);
            const [profileRes, postsRes] = await Promise.all([
                userAPI.getProfile(id),
                postAPI.getUserPosts(id),
            ]);
            setProfile(profileRes.data);
            setPosts(postsRes.data);
            setFollowing(
                profileRes.data.followers.some(
                    (f) => f._id === currentUser._id
                )
            );
            setFormData({
                name:         profileRes.data.name,
                fitnessGoals: profileRes.data.fitnessGoals || [],
                metrics: {
                    weight: profileRes.data.metrics?.weight || '',
                    height: profileRes.data.metrics?.height || '',
                },
            });
        } catch {
            toast.error('Failed to load profile');
        } finally {
            setLoading(false);
        }
    }, [id, currentUser._id]);

    useEffect(() => {
        fetchProfile();
    }, [fetchProfile]);

    const handleSave = async () => {
        try {
            const res = await userAPI.updateProfile(id, formData);
            setProfile(res.data);
            if (isOwnProfile) updateUser(res.data);
            setEditing(false);
            toast.success('Profile updated!');
        } catch {
            toast.error('Failed to update profile');
        }
    };

    const handleImageUpload = async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const data = new FormData();
        data.append('profilePicture', file);
        setUploading(true);
        try {
            const res = await userAPI.uploadPicture(id, data);
            setProfile((p) => ({ ...p, profilePicture: res.data.profilePicture }));
            updateUser({ profilePicture: res.data.profilePicture });
            toast.success('Picture updated!');
        } catch {
            toast.error('Upload failed');
        } finally {
            setUploading(false);
        }
    };

    const handleFollow = async () => {
        try {
            if (following) {
                await userAPI.unfollow(id);
                setProfile((p) => ({
                    ...p,
                    followers: p.followers.filter((f) => f._id !== currentUser._id),
                }));
                setFollowing(false);
                toast.success('Unfollowed');
            } else {
                await userAPI.follow(id);
                setProfile((p) => ({
                    ...p,
                    followers: [...p.followers, { _id: currentUser._id }],
                }));
                setFollowing(true);
                toast.success('Following!');
            }
        } catch (err) {
            toast.error(err.response?.data?.message || 'Action failed');
        }
    };

    const toggleGoal = (goal) => {
        setFormData((prev) => ({
            ...prev,
            fitnessGoals: prev.fitnessGoals.includes(goal)
                ? prev.fitnessGoals.filter((g) => g !== goal)
                : [...prev.fitnessGoals, goal],
        }));
    };

    const handleDeleteAccount = async () => {
        setDeleting(true);
        try {
            await userAPI.deleteAccount(id);
            logout();
            toast.success('Account deleted');
            navigate('/login');
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to delete account');
        } finally {
            setDeleting(false);
        }
    };

    if (loading) return (
        <div className="flex justify-center items-center h-64">
            <Spinner size="lg" />
        </div>
    );

    return (
        <div className="max-w-4xl mx-auto space-y-8">

            {/* Profile Header */}
            <div className="bg-stone border border-border rounded-sm p-6 sm:p-8">
                <div className="flex flex-col sm:flex-row items-center gap-6">

                    {/* Avatar */}
                    <div className="relative">
                        {profile?.profilePicture ? (
                            <img
                                src={profile.profilePicture}
                                alt="avatar"
                                className="w-24 h-24 rounded-full object-cover border-2 border-ink"
                            />
                        ) : (
                            <div className="w-24 h-24 rounded-full bg-cta flex items-center justify-center text-cta-ink font-display text-3xl font-bold">
                                {profile?.name?.charAt(0).toUpperCase()}
                            </div>
                        )}
                        {isOwnProfile && (
                            <>
                                <button
                                    onClick={() => fileRef.current.click()}
                                    disabled={uploading}
                                    className="absolute bottom-0 right-0 bg-card border border-ink text-ink rounded-full w-8 h-8 flex items-center justify-center text-xs hover:bg-cta hover:text-cta-ink transition"
                                >
                                    {uploading ? '...' : '✎'}
                                </button>
                                <input
                                    ref={fileRef}
                                    type="file"
                                    accept="image/*"
                                    onChange={handleImageUpload}
                                    className="hidden"
                                />
                            </>
                        )}
                    </div>

                    {/* Info */}
                    <div className="flex-1 text-center sm:text-left">
                        <p className="text-[10px] uppercase tracking-[0.2em] text-muted">
                            ATHLETE DOSSIER
                        </p>
                        <h1 className="font-display text-2xl sm:text-3xl font-black uppercase tracking-wide text-ink mt-1">
                            {profile?.name}
                        </h1>
                        <p className="text-muted text-xs mt-0.5">{profile?.email}</p>

                        {/* Stats */}
                        <div className="flex gap-8 mt-4 justify-center sm:justify-start">
                            <div>
                                <p className="font-display text-ink font-bold text-lg">{posts.length}</p>
                                <p className="text-muted text-[10px] uppercase tracking-[0.16em]">Posts</p>
                            </div>
                            <div>
                                <p className="font-display text-ink font-bold text-lg">
                                    {profile?.followers?.length || 0}
                                </p>
                                <p className="text-muted text-[10px] uppercase tracking-[0.16em]">Followers</p>
                            </div>
                            <div>
                                <p className="font-display text-ink font-bold text-lg">
                                    {profile?.following?.length || 0}
                                </p>
                                <p className="text-muted text-[10px] uppercase tracking-[0.16em]">Following</p>
                            </div>
                        </div>
                    </div>

                    {/* Action Button */}
                    <div>
                        {isOwnProfile ? (
                            <button
                                onClick={() => setEditing(!editing)}
                                className="bg-cta text-cta-ink px-6 py-2.5 rounded-full text-[10px] font-semibold uppercase tracking-[0.18em] hover:opacity-85 transition"
                            >
                                {editing ? 'Cancel' : 'Edit Profile'}
                            </button>
                        ) : (
                            <button
                                onClick={handleFollow}
                                className={`px-6 py-2.5 rounded-full text-[10px] font-semibold uppercase tracking-[0.18em] transition ${
                                    following
                                        ? 'bg-card border border-border text-ink hover:border-red-400 hover:text-red-500'
                                        : 'bg-cta text-cta-ink hover:opacity-85'
                                }`}
                            >
                                {following ? 'Unfollow' : 'Follow'}
                            </button>
                        )}
                    </div>
                </div>

                {/* Edit Form */}
                {editing && (
                    <div className="mt-6 border-t border-border/80 pt-6 space-y-4 bg-card p-6 rounded-sm">
                        <div>
                            <label className="block text-[10px] uppercase tracking-[0.18em] text-muted mb-1.5">
                                Name
                            </label>
                            <input
                                value={formData.name}
                                onChange={(e) =>
                                    setFormData({ ...formData, name: e.target.value })
                                }
                                className="w-full bg-canvas border border-border rounded-lg px-4 py-2.5 text-sm text-ink focus:border-ink"
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-[10px] uppercase tracking-[0.18em] text-muted mb-1.5">
                                    Weight (kg)
                                </label>
                                <input
                                    type="number"
                                    value={formData.metrics.weight}
                                    onChange={(e) =>
                                        setFormData({
                                            ...formData,
                                            metrics: {
                                                ...formData.metrics,
                                                weight: e.target.value,
                                            },
                                        })
                                    }
                                    className="w-full bg-canvas border border-border rounded-lg px-4 py-2.5 text-sm text-ink focus:border-ink"
                                />
                            </div>
                            <div>
                                <label className="block text-[10px] uppercase tracking-[0.18em] text-muted mb-1.5">
                                    Height (cm)
                                </label>
                                <input
                                    type="number"
                                    value={formData.metrics.height}
                                    onChange={(e) =>
                                        setFormData({
                                            ...formData,
                                            metrics: {
                                                ...formData.metrics,
                                                height: e.target.value,
                                            },
                                        })
                                    }
                                    className="w-full bg-canvas border border-border rounded-lg px-4 py-2.5 text-sm text-ink focus:border-ink"
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-[10px] uppercase tracking-[0.18em] text-muted mb-2">
                                Fitness Goals
                            </label>
                            <div className="flex flex-wrap gap-2">
                                {FITNESS_GOALS.map((goal) => (
                                    <button
                                        key={goal}
                                        type="button"
                                        onClick={() => toggleGoal(goal)}
                                        className={`px-3.5 py-1.5 rounded-full text-[10px] uppercase tracking-[0.14em] border transition ${
                                            formData.fitnessGoals.includes(goal)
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
                            onClick={handleSave}
                            className="bg-cta text-cta-ink px-8 py-2.5 rounded-full text-[10px] font-semibold uppercase tracking-[0.18em] hover:opacity-85 transition"
                        >
                            Save Changes →
                        </button>
                    </div>
                )}
            </div>

            {/* Fitness Goals Display */}
            {profile?.fitnessGoals?.length > 0 && !editing && (
                <div className="bg-card border border-border rounded-sm p-6">
                    <h2 className="font-display font-bold text-sm uppercase tracking-wider text-ink mb-3">
                        Fitness Goals
                    </h2>
                    <div className="flex flex-wrap gap-2">
                        {profile.fitnessGoals.map((goal) => (
                            <span
                                key={goal}
                                className="bg-stone-soft text-ink border border-border px-3.5 py-1 rounded-full text-[10px] uppercase tracking-[0.14em]"
                            >
                                {goal}
                            </span>
                        ))}
                    </div>
                </div>
            )}

            {/* Metrics */}
            {(profile?.metrics?.weight > 0 || profile?.metrics?.height > 0) && (
                <div className="bg-card border border-border rounded-sm p-6">
                    <h2 className="font-display font-bold text-sm uppercase tracking-wider text-ink mb-4">
                        Physical Metrics
                    </h2>
                    <div className="grid grid-cols-2 gap-4">
                        <div className="bg-cta text-cta-ink rounded-sm p-5 text-center">
                            <p className="font-display text-3xl font-bold">
                                {profile.metrics.weight}
                            </p>
                            <p className="opacity-70 text-[10px] uppercase tracking-[0.18em] mt-1">
                                kg
                            </p>
                        </div>
                        <div className="bg-stone text-ink rounded-sm p-5 text-center border border-border">
                            <p className="font-display text-3xl font-bold">
                                {profile.metrics.height}
                            </p>
                            <p className="text-muted text-[10px] uppercase tracking-[0.18em] mt-1">
                                cm
                            </p>
                        </div>
                    </div>
                </div>
            )}

            {/* Posts */}
            <div className="bg-card border border-border rounded-sm p-6">
                <div className="flex items-center justify-between mb-4 pb-3 border-b border-border">
                    <h2 className="font-display font-bold text-sm uppercase tracking-wider text-ink">
                        Activity ({posts.length} posts)
                    </h2>
                    <span className="text-[10px] uppercase tracking-[0.18em] text-muted">
                        TIMELINE
                    </span>
                </div>
                {posts.length === 0 ? (
                    <p className="text-muted text-xs uppercase tracking-[0.16em] text-center py-8">
                        No posts yet
                    </p>
                ) : (
                    <div className="space-y-3">
                        {posts.map((post) => (
                            <div
                                key={post._id}
                                className="bg-canvas border border-border rounded-sm p-4"
                            >
                                <div className="flex items-center justify-between">
                                    <span className="text-muted text-[10px] uppercase tracking-[0.14em]">
                                        {new Date(post.createdAt).toLocaleDateString()}
                                    </span>
                                    <span className="text-[9px] uppercase tracking-[0.16em] bg-card border border-border text-ink px-2.5 py-0.5 rounded-full">
                                        {post.postType}
                                    </span>
                                </div>
                                {post.workout && (
                                    <p className="font-display text-ink font-bold text-sm uppercase tracking-wide mt-2">
                                        {post.workout.title}
                                    </p>
                                )}
                                {post.caption && (
                                    <p className="text-ink/85 text-sm mt-1">
                                        {post.caption}
                                    </p>
                                )}
                                <div className="flex gap-4 mt-2.5 text-muted text-xs">
                                    <span>♡ {post.likes?.length || 0}</span>
                                    <span>💬 {post.comments?.length || 0}</span>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
            {/* Danger Zone (own profile only) */}
            {isOwnProfile && (
                <div className="bg-card border border-red-500/30 rounded-sm p-6 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div>
                            <h2 className="font-display font-bold text-sm uppercase tracking-wider text-red-500">
                                Delete Account
                            </h2>
                            <p className="text-muted text-xs mt-1">
                                Permanently delete your account, workouts, nutrition logs, and posts. This cannot be undone.
                            </p>
                        </div>
                        {!confirmDelete && (
                            <button
                                type="button"
                                onClick={() => setConfirmDelete(true)}
                                className="px-6 py-2.5 rounded-full border border-red-500/50 text-red-500 text-[10px] font-semibold uppercase tracking-[0.18em] hover:bg-red-500 hover:text-white transition whitespace-nowrap"
                            >
                                Delete Account
                            </button>
                        )}
                    </div>

                    {confirmDelete && (
                        <div className="bg-red-500/10 border border-red-500/30 rounded-sm p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <p className="text-xs text-ink font-medium">
                                Are you sure? All your data will be permanently removed.
                            </p>
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    disabled={deleting}
                                    onClick={() => setConfirmDelete(false)}
                                    className="px-4 py-2 rounded-full border border-border bg-card text-ink text-[10px] font-semibold uppercase tracking-[0.16em] hover:border-ink transition disabled:opacity-50"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="button"
                                    disabled={deleting}
                                    onClick={handleDeleteAccount}
                                    className="px-5 py-2 rounded-full bg-red-600 text-white text-[10px] font-semibold uppercase tracking-[0.16em] hover:bg-red-700 transition disabled:opacity-50 flex items-center gap-2"
                                >
                                    {deleting ? <Spinner size="sm" light /> : 'Yes, Delete'}
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default ProfilePage;
