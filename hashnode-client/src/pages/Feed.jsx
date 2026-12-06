import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { getErrorMessage } from '../api/axios.js';
import useAuth from '../hooks/useAuth.js';
import PostList from '../components/post/PostList.jsx';
import LoadingSpinner from '../components/common/LoadingSpinner.jsx';
import ErrorMessage from '../components/common/ErrorMessage.jsx';
import EmptyState from '../components/common/EmptyState.jsx';

export default function Feed() {
  const { status } = useAuth();
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let ignore = false;

    (async () => {
      setLoading(true);
      setError('');
      try {
        const { data } = await api.get('/posts', {
          params: { limit: 50, ...(search ? { search } : {}) },
        });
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
  }, [search, reloadKey]);

  const handleSearch = (event) => {
    event.preventDefault();
    setSearch(query.trim());
  };

  const clearSearch = () => {
    setQuery('');
    setSearch('');
  };

  const reload = useCallback(() => setReloadKey((key) => key + 1), []);

  return (
    <div className="container page">
      <section className="hero">
        <p className="hero-eyebrow">Developer blog</p>
        <h1>Write. Share. Level up.</h1>
        <p className="hero-text">
          Deep dives on JavaScript, Express, MongoDB, and the craft of building software - written by
          developers, for developers.
        </p>
        <div className="hero-actions">
          {status === 'authenticated' ? (
            <Link to="/editor/new" className="btn btn-primary">
              Write a post
            </Link>
          ) : (
            <Link to="/register" className="btn btn-primary">
              Start writing
            </Link>
          )}
          <a href="#latest" className="btn btn-ghost">
            Browse the feed
          </a>
        </div>
      </section>

      <div className="feed-header" id="latest">
        <h2 className="section-title">Latest posts</h2>

        <form className="search-bar" onSubmit={handleSearch} role="search">
          <input
            className="input"
            type="search"
            placeholder="Search posts by title…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            aria-label="Search posts by title"
          />
          <button type="submit" className="btn btn-secondary">
            Search
          </button>
        </form>
      </div>

      {search && (
        <p className="search-note">
          Results for <strong>&ldquo;{search}&rdquo;</strong>
          <button type="button" className="link-button" onClick={clearSearch}>
            clear
          </button>
        </p>
      )}

      {loading ? (
        <LoadingSpinner label="Loading the feed…" />
      ) : error ? (
        <ErrorMessage message={error} onRetry={reload} />
      ) : posts.length > 0 ? (
        <PostList posts={posts} />
      ) : (
        <EmptyState
          title={search ? 'No posts match that search' : 'No posts yet'}
          description={
            search
              ? 'Try a different keyword, or browse everything below.'
              : 'Once someone publishes a post it will show up here.'
          }
          action={
            search ? (
              <button type="button" className="btn btn-secondary" onClick={clearSearch}>
                Clear search
              </button>
            ) : (
              <Link to="/register" className="btn btn-primary">
                Write the first post
              </Link>
            )
          }
        />
      )}
    </div>
  );
}
