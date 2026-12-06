import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api, { getErrorMessage } from '../api/axios.js';
import useAuth from '../hooks/useAuth.js';
import MarkdownPreview from '../components/editor/MarkdownPreview.jsx';
import Avatar from '../components/common/Avatar.jsx';
import TagPill from '../components/post/TagPill.jsx';
import LoadingSpinner from '../components/common/LoadingSpinner.jsx';
import EmptyState from '../components/common/EmptyState.jsx';
import { formatDate, readingTime } from '../utils/format.js';

export default function PostDetail() {
  const { slug } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let ignore = false;

    (async () => {
      setLoading(true);
      setError('');
      try {
        const { data } = await api.get(`/posts/${slug}`);
        if (!ignore) setPost(data.post);
      } catch (fetchError) {
        if (!ignore) setError(getErrorMessage(fetchError));
      } finally {
        if (!ignore) setLoading(false);
      }
    })();

    return () => {
      ignore = true;
    };
  }, [slug]);

  const handleDelete = async () => {
    if (!post) return;
    if (!window.confirm(`Delete "${post.title}"? This cannot be undone.`)) return;

    setDeleting(true);
    try {
      await api.delete(`/posts/${post._id}`);
      navigate('/dashboard');
    } catch (deleteError) {
      setError(getErrorMessage(deleteError));
      setDeleting(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading post…" />;

  if (error || !post) {
    return (
      <div className="container page">
        <EmptyState
          title="Post not found"
          description={error || 'This post may have been deleted or is still a draft.'}
          action={
            <Link to="/" className="btn btn-primary">
              Back to the feed
            </Link>
          }
        />
      </div>
    );
  }

  const isOwner = Boolean(user && post.author?._id === user._id);

  return (
    <div className="container page">
      <article className="post-detail">
        {post.status === 'draft' && (
          <div className="draft-banner">
            <strong>Draft</strong> - only you can see this post. Publish it from the dashboard when it is ready.
          </div>
        )}

        <header className="post-detail-header">
          {post.tags?.length > 0 && (
            <div className="tag-row">
              {post.tags.map((tag) => (
                <TagPill key={tag._id} tag={tag} />
              ))}
            </div>
          )}

          <h1 className="post-detail-title">{post.title}</h1>

          <div className="post-detail-meta">
            <Link to={`/profile/${post.author?._id}`} className="author-chip">
              <Avatar user={post.author} size={40} />
              <span className="author-chip-text">
                <span className="author-name">{post.author?.name || 'Unknown author'}</span>
                <span className="author-sub">
                  <time dateTime={post.createdAt}>{formatDate(post.createdAt)}</time>
                  <span aria-hidden="true"> · </span>
                  {readingTime(post.content)} min read
                </span>
              </span>
            </Link>

            {isOwner && (
              <div className="post-actions">
                <Link to={`/editor/${post._id}`} className="btn btn-secondary btn-sm">
                  Edit
                </Link>
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  onClick={handleDelete}
                  disabled={deleting}
                >
                  {deleting ? 'Deleting…' : 'Delete'}
                </button>
              </div>
            )}
          </div>
        </header>

        {post.coverImage && (
          <img className="post-cover" src={post.coverImage} alt="" loading="lazy" />
        )}

        <MarkdownPreview content={post.content} />

        <footer className="post-detail-footer">
          <Link to="/" className="btn btn-ghost btn-sm">
            ← Back to the feed
          </Link>
        </footer>
      </article>
    </div>
  );
}
