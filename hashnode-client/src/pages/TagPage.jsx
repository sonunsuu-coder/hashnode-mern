import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api, { getErrorMessage } from '../api/axios.js';
import PostList from '../components/post/PostList.jsx';
import LoadingSpinner from '../components/common/LoadingSpinner.jsx';
import ErrorMessage from '../components/common/ErrorMessage.jsx';
import EmptyState from '../components/common/EmptyState.jsx';

export default function TagPage() {
  const { slug } = useParams();
  const [tag, setTag] = useState(null);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let ignore = false;

    (async () => {
      setLoading(true);
      setError('');
      try {
        const { data } = await api.get(`/tags/${slug}/posts`);
        if (!ignore) {
          setTag(data.tag);
          setPosts(data.posts);
        }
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

  return (
    <div className="container page">
      <header className="page-header">
        <p className="eyebrow">Tag</p>
        <h1 className="page-title">#{tag ? tag.name : slug}</h1>
        <p className="page-subtitle">
          {posts.length} published {posts.length === 1 ? 'post' : 'posts'} filed under this topic.
        </p>
        <Link to="/" className="btn btn-ghost btn-sm">
          ← All posts
        </Link>
      </header>

      {loading ? (
        <LoadingSpinner label="Loading tag…" />
      ) : error ? (
        <ErrorMessage message={error} />
      ) : posts.length > 0 ? (
        <PostList posts={posts} />
      ) : (
        <EmptyState
          title="Nothing here yet"
          description="No published posts use this tag so far."
          action={
            <Link to="/" className="btn btn-primary">
              Back to the feed
            </Link>
          }
        />
      )}
    </div>
  );
}
