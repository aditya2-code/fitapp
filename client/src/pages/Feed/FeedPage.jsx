import { useState, useEffect } from 'react';
import { useNavigate }           from 'react-router-dom';
import { useAuth }               from '../../context/AuthContext';
import { postAPI, userAPI }      from '../../api';
import Spinner from '../../components/common/Spinner';
import toast   from 'react-hot-toast';

const PostCard = ({ post, currentUser, onLike, onComment, onDelete }) => {
    const [showComments,  setShowComments]  = useState(false);
    const [commentText,   setCommentText]   = useState('');
    const [submitting,    setSubmitting]    = useState(false);
    const navigate                          = useNavigate();
    const isLiked = post.likes?.some((l) => l._id === currentUser._id);

    const handleComment = async () => {
        if (!commentText.trim()) return;
        setSubmitting(true);
        try {
            await onComment(post._id, commentText);
            setCommentText('');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="bg-card border border-border rounded-sm p-6 space-y-4 hover:border-ink/40 transition">

            {/* Post Header */}
            <div className="flex items-center justify-between">
                <div
                    className="flex items-center gap-3 cursor-pointer"
                    onClick={() => navigate(`/profile/${post.user?._id}`)}
                >
                    {post.user?.profilePicture ? (
                        <img
                            src={post.user.profilePicture}
                            alt="avatar"
                            className="w-10 h-10 rounded-full object-cover border border-border"
                        />
                    ) : (
                        <div className="w-10 h-10 rounded-full bg-cta flex items-center justify-center text-cta-ink font-bold text-sm">
                            {post.user?.name?.charAt(0).toUpperCase()}
                        </div>
                    )}
                    <div>
                        <p className="text-ink font-semibold text-sm">{post.user?.name}</p>
                        <p className="text-muted text-[11px] uppercase tracking-[0.12em]">
                            {new Date(post.createdAt).toLocaleDateString()}
                        </p>
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    <span className="text-[10px] uppercase tracking-[0.16em] bg-stone-soft border border-border text-ink px-3 py-1 rounded-full">
                        {post.postType}
                    </span>
                    {post.user?._id === currentUser._id && (
                        <button
                            onClick={() => onDelete(post._id)}
                            aria-label="Delete post"
                            className="w-7 h-7 rounded-full border border-border text-muted hover:text-red-500 hover:border-red-400 flex items-center justify-center text-xs transition"
                        >
                            ✕
                        </button>
                    )}
                </div>
            </div>

            {/* Workout Details */}
            {post.workout && (
                <div className="bg-stone-soft border border-border rounded-sm p-4">
                    <p className="font-display text-ink font-bold text-sm uppercase tracking-wide">
                        {post.workout.title}
                    </p>
                    <p className="text-muted text-xs mt-1 uppercase tracking-[0.12em]">
                        {post.workout.durationMinutes} min · {post.workout.exercises?.length} exercises
                    </p>
                </div>
            )}

            {/* Caption */}
            {post.caption && (
                <p className="text-ink/90 text-sm leading-relaxed">{post.caption}</p>
            )}

            {/* Like + Comment Bar */}
            <div className="flex items-center gap-4 pt-3 border-t border-border">
                <button
                    onClick={() => onLike(post._id)}
                    className={`px-3.5 py-1.5 rounded-full border text-xs flex items-center gap-1.5 transition ${
                        isLiked
                            ? 'bg-cta border-cta text-cta-ink'
                            : 'bg-canvas border-border text-muted hover:border-ink hover:text-ink'
                    }`}
                >
                    <span>{isLiked ? '♥' : '♡'}</span>
                    <span>{post.likes?.length || 0}</span>
                </button>
                <button
                    onClick={() => setShowComments(!showComments)}
                    className="px-3.5 py-1.5 rounded-full border border-border bg-canvas text-xs text-muted hover:border-ink hover:text-ink flex items-center gap-1.5 transition"
                >
                    <span>💬</span>
                    <span>{post.comments?.length || 0}</span>
                </button>
            </div>

            {/* Comments Section */}
            {showComments && (
                <div className="space-y-3 pt-2">
                    {post.comments?.map((comment) => (
                        <div key={comment._id} className="flex items-start gap-3">
                            <div className="w-7 h-7 rounded-full bg-cta flex items-center justify-center text-cta-ink text-xs font-bold flex-shrink-0">
                                {comment.user?.name?.charAt(0).toUpperCase()}
                            </div>
                            <div className="bg-canvas border border-border rounded-sm px-3.5 py-2 flex-1">
                                <p className="text-ink text-xs font-semibold">
                                    {comment.user?.name}
                                </p>
                                <p className="text-muted text-sm mt-0.5">{comment.text}</p>
                            </div>
                        </div>
                    ))}

                    {/* Add Comment */}
                    <div className="flex gap-2">
                        <input
                            value={commentText}
                            onChange={(e) => setCommentText(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleComment()}
                            placeholder="Write a comment..."
                            className="flex-1 bg-canvas border border-border rounded-full px-4 py-2 text-ink text-sm focus:border-ink"
                        />
                        <button
                            onClick={handleComment}
                            disabled={submitting}
                            className="bg-cta text-cta-ink px-5 py-2 rounded-full text-[10px] font-semibold uppercase tracking-[0.16em] hover:opacity-85 transition disabled:opacity-50"
                        >
                            {submitting ? '...' : 'Post'}
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};

const FeedPage = () => {
    const { user }                          = useAuth();
    const navigate                          = useNavigate();
    const [posts,       setPosts]           = useState([]);
    const [loading,     setLoading]         = useState(true);
    const [loadingMore, setLoadingMore]     = useState(false);
    const [page,        setPage]            = useState(1);
    const [hasMore,     setHasMore]         = useState(true);
    const [caption,     setCaption]         = useState('');
    const [posting,     setPosting]         = useState(false);
    const [searchQ,     setSearchQ]         = useState('');
    const [searchRes,   setSearchRes]       = useState([]);

    useEffect(() => {
        fetchFeed(1, true);
    }, []);

    const fetchFeed = async (pageNum = 1, reset = false) => {
        try {
            reset ? setLoading(true) : setLoadingMore(true);
            const res = await postAPI.getFeed(pageNum, 10);
            setPosts((prev) => reset ? res.data.posts : [...prev, ...res.data.posts]);
            setHasMore(pageNum < res.data.totalPages);
            setPage(pageNum);
        } catch {
            toast.error('Failed to load feed');
        } finally {
            setLoading(false);
            setLoadingMore(false);
        }
    };

    const handlePost = async () => {
        if (!caption.trim()) return toast.error('Write something first');
        setPosting(true);
        try {
            const res = await postAPI.create({ caption, postType: 'status' });
            setPosts([res.data, ...posts]);
            setCaption('');
            toast.success('Posted!');
        } catch {
            toast.error('Failed to post');
        } finally {
            setPosting(false);
        }
    };

    const handleLike = async (postId) => {
        try {
            await postAPI.toggleLike(postId);
            setPosts((prev) =>
                prev.map((p) => {
                    if (p._id !== postId) return p;
                    const liked = p.likes.some((l) => l._id === user._id);
                    return {
                        ...p,
                        likes: liked
                            ? p.likes.filter((l) => l._id !== user._id)
                            : [...p.likes, { _id: user._id }],
                    };
                })
            );
        } catch {
            toast.error('Action failed');
        }
    };

    const handleComment = async (postId, text) => {
        try {
            const res = await postAPI.addComment(postId, { text });
            setPosts((prev) =>
                prev.map((p) => (p._id === postId ? res.data : p))
            );
        } catch {
            toast.error('Failed to comment');
        }
    };

    const handleDelete = async (postId) => {
        try {
            await postAPI.delete(postId);
            setPosts((prev) => prev.filter((p) => p._id !== postId));
            toast.success('Post deleted');
        } catch {
            toast.error('Failed to delete');
        }
    };

    const handleSearch = async () => {
        if (!searchQ.trim()) return;
        try {
            const res = await userAPI.search(searchQ);
            setSearchRes(res.data);
        } catch {
            toast.error('Search failed');
        }
    };

    if (loading) return (
        <div className="flex justify-center items-center h-64">
            <Spinner size="lg" />
        </div>
    );

    return (
        <div className="max-w-3xl mx-auto space-y-6">

            {/* Editorial Header */}
            <div className="border-b border-border pb-6">
                <p className="text-[10px] uppercase tracking-[0.22em] text-muted">
                    ATHLETE COMMUNITY
                </p>
                <h1 className="font-display font-black text-3xl sm:text-5xl uppercase tracking-wide text-ink mt-1">
                    ACTIVITY FEED
                </h1>
            </div>

            {/* Search Users */}
            <div className="bg-card border border-border rounded-sm p-4">
                <div className="flex gap-2">
                    <input
                        value={searchQ}
                        onChange={(e) => setSearchQ(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                        placeholder="Search athletes..."
                        className="flex-1 bg-canvas border border-border rounded-full px-5 py-2.5 text-ink text-sm focus:border-ink"
                    />
                    <button
                        onClick={handleSearch}
                        className="bg-cta text-cta-ink px-6 py-2.5 rounded-full text-[10px] font-semibold uppercase tracking-[0.16em] hover:opacity-85 transition"
                    >
                        Search
                    </button>
                </div>
                {searchRes.length > 0 && (
                    <div className="mt-3 space-y-1.5 pt-3 border-t border-border">
                        {searchRes.map((u) => (
                            <div
                                key={u._id}
                                onClick={() => {
                                    setSearchRes([]);
                                    setSearchQ('');
                                    navigate(`/profile/${u._id}`);
                                }}
                                className="flex items-center gap-3 p-2.5 rounded-sm hover:bg-stone-soft cursor-pointer transition"
                            >
                                <div className="w-8 h-8 rounded-full bg-cta flex items-center justify-center text-cta-ink text-xs font-bold">
                                    {u.name.charAt(0).toUpperCase()}
                                </div>
                                <p className="text-ink text-sm font-medium">{u.name}</p>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Create Post */}
            <div className="bg-stone border border-border rounded-sm p-6">
                <div className="flex gap-3">
                    <div className="w-10 h-10 rounded-full bg-cta flex items-center justify-center text-cta-ink font-bold text-sm flex-shrink-0">
                        {user?.name?.charAt(0).toUpperCase()}
                    </div>
                    <div className="flex-1 space-y-3">
                        <textarea
                            value={caption}
                            onChange={(e) => setCaption(e.target.value)}
                            placeholder="Share your fitness update..."
                            rows={3}
                            className="w-full bg-card border border-border rounded-sm px-4 py-3 text-ink text-sm focus:border-ink resize-none"
                        />
                        <div className="flex justify-end">
                            <button
                                onClick={handlePost}
                                disabled={posting}
                                className="bg-cta text-cta-ink px-6 py-2.5 rounded-full text-[10px] font-semibold uppercase tracking-[0.18em] hover:opacity-85 transition disabled:opacity-50 flex items-center gap-2"
                            >
                                {posting ? <Spinner size="sm" light /> : 'Post Update →'}
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* Posts */}
            {posts.length === 0 ? (
                <div className="bg-card border border-border rounded-sm p-12 text-center">
                    <p className="font-display font-bold text-lg uppercase tracking-wider text-ink">
                        No posts yet
                    </p>
                    <p className="text-muted text-xs uppercase tracking-[0.16em] mt-2">
                        Follow other athletes to see their activity here
                    </p>
                </div>
            ) : (
                <div className="space-y-4">
                    {posts.map((post) => (
                        <PostCard
                            key={post._id}
                            post={post}
                            currentUser={user}
                            onLike={handleLike}
                            onComment={handleComment}
                            onDelete={handleDelete}
                        />
                    ))}

                    {hasMore && (
                        <button
                            onClick={() => fetchFeed(page + 1)}
                            disabled={loadingMore}
                            className="w-full py-3.5 border border-border bg-card rounded-full text-[10px] font-semibold uppercase tracking-[0.18em] text-muted hover:border-ink hover:text-ink transition disabled:opacity-50 flex items-center justify-center gap-2"
                        >
                            {loadingMore ? <Spinner size="sm" /> : 'Load More'}
                        </button>
                    )}
                </div>
            )}
        </div>
    );
};

export default FeedPage;
