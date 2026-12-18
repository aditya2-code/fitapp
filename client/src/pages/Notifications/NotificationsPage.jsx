import { useState, useEffect } from 'react';
import { useNavigate }         from 'react-router-dom';
import { notificationAPI }     from '../../api';
import Spinner                 from '../../components/common/Spinner';
import toast                   from 'react-hot-toast';

const getTypeLabel = (type) => {
    const labels = {
        new_follower:     'FOLLOW',
        post_like:        'LIKE',
        post_comment:     'COMMENT',
        workout_reminder: 'WORKOUT',
        meal_reminder:    'MEAL',
        challenge_update: 'CHALLENGE',
    };
    return labels[type] || 'ALERT';
};

// ── Single notification card ───────────────────────────────────
const NotificationCard = ({ notification, onRead, onDelete }) => {
    const navigate = useNavigate();

    const handleClick = () => {
        if (!notification.isRead) onRead(notification._id);

        if (
            notification.type === 'post_like' ||
            notification.type === 'post_comment'
        ) {
            navigate('/feed');
        } else if (notification.type === 'new_follower') {
            navigate(`/profile/${notification.sender?._id}`);
        } else if (notification.type === 'challenge_update') {
            navigate('/challenges');
        }
    };

    return (
        <div
            className={`flex items-start gap-4 p-5 rounded-sm border transition cursor-pointer ${
                notification.isRead
                    ? 'bg-card border-border opacity-70 hover:opacity-100'
                    : 'bg-stone border-ink'
            }`}
            onClick={handleClick}
        >
            {/* Type Badge */}
            <div className="px-2.5 py-1 rounded-full bg-card border border-border text-[9px] font-semibold uppercase tracking-[0.16em] text-ink flex-shrink-0">
                {getTypeLabel(notification.type)}
            </div>

            {/* Sender Avatar + Message */}
            <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                    {notification.sender?.profilePicture ? (
                        <img
                            src={notification.sender.profilePicture}
                            alt="avatar"
                            className="w-6 h-6 rounded-full object-cover border border-border"
                        />
                    ) : (
                        <div className="w-6 h-6 rounded-full bg-cta flex items-center justify-center text-cta-ink text-xs font-bold flex-shrink-0">
                            {notification.sender?.name?.charAt(0).toUpperCase()}
                        </div>
                    )}
                    <p className="text-ink text-sm font-semibold truncate">
                        {notification.sender?.name}
                    </p>
                </div>

                <p className="text-ink/85 text-sm mt-1.5">
                    {notification.message}
                </p>

                <p className="text-muted text-[10px] uppercase tracking-[0.14em] mt-1.5">
                    {new Date(notification.createdAt).toLocaleString()}
                </p>
            </div>

            {/* Right side — unread dot + delete */}
            <div className="flex flex-col items-end gap-2 flex-shrink-0">
                {!notification.isRead && (
                    <div className="w-2.5 h-2.5 rounded-full bg-cta" />
                )}
                <button
                    onClick={(e) => {
                        e.stopPropagation();
                        onDelete(notification._id);
                    }}
                    className="text-muted hover:text-red-500 transition text-sm leading-none"
                >
                    ✕
                </button>
            </div>
        </div>
    );
};

// ── Main Notifications Page ────────────────────────────────────
const NotificationsPage = () => {
    const [notifications, setNotifications] = useState([]);
    const [loading,       setLoading]       = useState(true);
    const [unreadCount,   setUnreadCount]   = useState(0);
    const [filter,        setFilter]        = useState('all');

    useEffect(() => {
        fetchNotifications();
    }, []);

    const fetchNotifications = async () => {
        try {
            const [notifsRes, countRes] = await Promise.all([
                notificationAPI.getAll(),
                notificationAPI.getUnreadCount(),
            ]);
            setNotifications(notifsRes.data);
            setUnreadCount(countRes.data.unreadCount);
        } catch {
            toast.error('Failed to load notifications');
        } finally {
            setLoading(false);
        }
    };

    const handleRead = async (id) => {
        try {
            await notificationAPI.markAsRead(id);
            setNotifications((prev) =>
                prev.map((n) =>
                    n._id === id ? { ...n, isRead: true } : n
                )
            );
            setUnreadCount((prev) => Math.max(prev - 1, 0));
        } catch {
            toast.error('Failed to mark as read');
        }
    };

    const handleReadAll = async () => {
        try {
            await notificationAPI.markAllRead();
            setNotifications((prev) =>
                prev.map((n) => ({ ...n, isRead: true }))
            );
            setUnreadCount(0);
            toast.success('All notifications marked as read');
        } catch {
            toast.error('Failed to mark all as read');
        }
    };

    const handleDelete = async (id) => {
        try {
            await notificationAPI.delete(id);
            const deleted = notifications.find((n) => n._id === id);
            setNotifications((prev) => prev.filter((n) => n._id !== id));
            if (!deleted?.isRead) {
                setUnreadCount((prev) => Math.max(prev - 1, 0));
            }
            toast.success('Notification deleted');
        } catch {
            toast.error('Failed to delete');
        }
    };

    const handleClearAll = async () => {
        try {
            await Promise.all(
                notifications.map((n) => notificationAPI.delete(n._id))
            );
            setNotifications([]);
            setUnreadCount(0);
            toast.success('All notifications cleared');
        } catch {
            toast.error('Failed to clear notifications');
        }
    };

    const filtered = notifications.filter((n) => {
        if (filter === 'unread') return !n.isRead;
        if (filter === 'read')   return  n.isRead;
        return true;
    });

    const typeCounts = notifications.reduce((acc, n) => {
        acc[n.type] = (acc[n.type] || 0) + 1;
        return acc;
    }, {});

    if (loading) return (
        <div className="flex justify-center items-center h-64">
            <Spinner size="lg" />
        </div>
    );

    return (
        <div className="max-w-3xl mx-auto space-y-6">

            {/* Editorial Header */}
            <div className="flex items-end justify-between flex-wrap gap-3 border-b border-border pb-6">
                <div>
                    <p className="text-[10px] uppercase tracking-[0.22em] text-muted">
                        ACTIVITY ALERTS
                    </p>
                    <div className="flex items-center gap-3 mt-1">
                        <h1 className="font-display font-black text-3xl sm:text-5xl uppercase tracking-wide text-ink">
                            NOTIFICATIONS
                        </h1>
                        {unreadCount > 0 && (
                            <span className="bg-cta text-cta-ink text-xs font-bold px-3 py-1 rounded-full">
                                {unreadCount}
                            </span>
                        )}
                    </div>
                </div>

                {/* Action buttons */}
                <div className="flex gap-2">
                    {unreadCount > 0 && (
                        <button
                            onClick={handleReadAll}
                            className="px-4 py-1.5 rounded-full border border-border text-[10px] uppercase tracking-[0.16em] text-ink hover:border-ink transition"
                        >
                            Mark all read
                        </button>
                    )}
                    {notifications.length > 0 && (
                        <button
                            onClick={handleClearAll}
                            className="px-4 py-1.5 rounded-full border border-border text-[10px] uppercase tracking-[0.16em] text-muted hover:text-red-500 hover:border-red-400 transition"
                        >
                            Clear all
                        </button>
                    )}
                </div>
            </div>

            {/* Summary Cards */}
            {notifications.length > 0 && (
                <div className="grid grid-cols-3 gap-3">
                    {[
                        { type: 'new_follower', label: 'Followers' },
                        { type: 'post_like',    label: 'Likes'     },
                        { type: 'post_comment', label: 'Comments'  },
                    ].map((item) => (
                        <div
                            key={item.type}
                            className="bg-card border border-border rounded-sm p-4 text-center"
                        >
                            <p className="font-display text-ink font-bold text-2xl">
                                {typeCounts[item.type] || 0}
                            </p>
                            <p className="text-muted text-[10px] uppercase tracking-[0.16em] mt-1">
                                {item.label}
                            </p>
                        </div>
                    ))}
                </div>
            )}

            {/* Filter Tabs */}
            <div className="flex gap-2">
                {['all', 'unread', 'read'].map((tab) => (
                    <button
                        key={tab}
                        onClick={() => setFilter(tab)}
                        className={`px-4 py-1.5 rounded-full text-[10px] font-medium uppercase tracking-[0.18em] border transition ${
                            filter === tab
                                ? 'bg-cta border-cta text-cta-ink'
                                : 'bg-card border-border text-muted hover:border-ink hover:text-ink'
                        }`}
                    >
                        {tab}
                        {tab === 'unread' && unreadCount > 0 && (
                            <span className="ml-1.5 opacity-75">
                                ({unreadCount})
                            </span>
                        )}
                    </button>
                ))}
            </div>

            {/* Notifications List */}
            {filtered.length === 0 ? (
                <div className="bg-stone border border-border rounded-sm p-14 text-center">
                    <p className="font-display font-bold text-lg uppercase tracking-wider text-ink">
                        {filter === 'unread'
                            ? "You're all caught up"
                            : 'No notifications yet'}
                    </p>
                    <p className="text-muted text-xs uppercase tracking-[0.16em] mt-2">
                        {filter === 'unread'
                            ? 'No unread notifications'
                            : 'Interact with others to receive notifications'}
                    </p>
                </div>
            ) : (
                <div className="space-y-3">
                    {filtered.map((notification) => (
                        <NotificationCard
                            key={notification._id}
                            notification={notification}
                            onRead={handleRead}
                            onDelete={handleDelete}
                        />
                    ))}
                </div>
            )}
        </div>
    );
};

export default NotificationsPage;
