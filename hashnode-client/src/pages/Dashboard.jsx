import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { getErrorMessage } from '../api/axios.js';
import useAuth from '../hooks/useAuth.js';
import LoadingSpinner from '../components/common/LoadingSpinner.jsx';
import ErrorMessage from '../components/common/ErrorMessage.jsx';
import EmptyState from '../components/common/EmptyState.jsx';
import { formatDate } from '../utils/format.js';

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'published', label: 'Published' },
  { id: 'draft', label: 'Drafts' },
];

export default function Dashboard() {
  const { user } = useAuth();
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all');
  const [busyId, setBusyId] = useState(null);

  useEffect(() => {
    let ignore = false;

    (async () => {
      try {
        const { data } = await api.get('/posts/mine');
        if (!ignore) setPosts(data.posts);
      } catch (fetchError) {
        if (!ignore) setError(getErrorMessage(fetchError));
      } finally {
        if (!ignore) setLoading(false);
      }
    })();

    return () => {
      ignore = true;
    };
  }, []);

  const counts = useMemo(
    () => ({
      all: posts.length,
      published: posts.filter((post) => post.status === 'published').length,
      draft: posts.filter((post) => post.status === 'draft').length,
    }),
    [posts]
  );

  const visiblePosts = posts.filter((post) => filter === 'all' || post.status === filter);

  const handleDelete = async (post) => {
    if (!window.confirm(`Delete "${post.title}"? This cannot be undone.`)) return;

    setBusyId(post._id);
    try {
      await api.delete(`/posts/${post._id}`);
      setPosts((current) => current.filter((item) => item._id !== post._id));
    } catch (deleteError) {
      setError(getErrorMessage(deleteError));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="container page">
      <header className="page-header dashboard-header">
        <div>
          <p className="eyebrow">Dashboard</p>
          <h1 className="page-title">Your posts</h1>
          <p className="page-subtitle">
            Signed in as {user?.name}. Draft privately, publish when ready.
          </p>
        </div>
        <Link to="/editor/new" className="btn btn-primary">
          New post
        </Link>
      </header>

      <div className="tabs" role="tablist" aria-label="Filter posts">
        {FILTERS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={filter === item.id}
            className={`tab ${filter === item.id ? 'is-active' : ''}`}
            onClick={() => setFilter(item.id)}
          >
            {item.label}
            <span className="tab-count">{counts[item.id]}</span>
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingSpinner label="Loading your posts…" />
      ) : error ? (
        <ErrorMessage message={error} />
      ) : visiblePosts.length === 0 ? (
        <EmptyState
          title={posts.length === 0 ? 'You have not written anything yet' : 'Nothing in this filter'}
          description={
            posts.length === 0
              ? 'Your drafts and published posts will be listed here.'
              : 'Switch filters to see your other posts.'
          }
          action={
            posts.length === 0 ? (
              <Link to="/editor/new" className="btn btn-primary">
                Write your first post
              </Link>
            ) : null
          }
        />
      ) : (
        <div className="post-table">
          {visiblePosts.map((post) => (
            <div key={post._id} className="post-row">
              <div className="post-row-main">
                <div className="post-row-title">
                  {post.status === 'published' ? (
                    <Link to={`/post/${post.slug}`}>{post.title}</Link>
                  ) : (
                    <Link to={`/editor/${post._id}`}>{post.title}</Link>
                  )}
                  <span className={`badge badge-${post.status}`}>{post.status}</span>
                </div>
                <div className="post-row-meta">
                  Updated {formatDate(post.updatedAt)}
                  {post.tags?.length > 0 && (
                    <span> · {post.tags.map((tag) => `#${tag.name}`).join(' ')}</span>
                  )}
                </div>
              </div>

              <div className="post-row-actions">
                <Link to={`/editor/${post._id}`} className="btn btn-secondary btn-sm">
                  Edit
                </Link>
                {post.status === 'draft' && (
                  <Link to={`/editor/${post._id}`} className="btn btn-ghost btn-sm">
                    Publish
                  </Link>
                )}
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  onClick={() => handleDelete(post)}
                  disabled={busyId === post._id}
                >
                  {busyId === post._id ? 'Deleting…' : 'Delete'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
