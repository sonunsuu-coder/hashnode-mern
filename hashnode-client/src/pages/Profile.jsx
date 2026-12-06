import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api, { getErrorMessage } from '../api/axios.js';
import useAuth from '../hooks/useAuth.js';
import Avatar from '../components/common/Avatar.jsx';
import PostList from '../components/post/PostList.jsx';
import LoadingSpinner from '../components/common/LoadingSpinner.jsx';
import ErrorMessage from '../components/common/ErrorMessage.jsx';
import EmptyState from '../components/common/EmptyState.jsx';
import { formatDate } from '../utils/format.js';

export default function Profile() {
  const { id } = useParams();
  const { user } = useAuth();

  const [profile, setProfile] = useState(null);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let ignore = false;

    (async () => {
      setLoading(true);
      setError('');
      try {
        const { data } = await api.get(`/users/${id}`);
        if (!ignore) {
          setProfile(data.user);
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
  }, [id]);

  if (loading) return <LoadingSpinner label="Loading profile…" />;

  if (error || !profile) {
    return (
      <div className="container page">
        <EmptyState
          title="Profile not found"
          description={error || 'This account does not exist.'}
          action={
            <Link to="/" className="btn btn-primary">
              Back to the feed
            </Link>
          }
        />
      </div>
    );
  }

  const isMe = Boolean(user && user._id === profile._id);

  return (
    <div className="container page">
      <header className="profile-header">
        <Avatar user={profile} size={88} />
        <div className="profile-info">
          <h1 className="page-title">{profile.name}</h1>
          <p className="profile-bio">{profile.bio || 'This author has not written a bio yet.'}</p>
          <p className="profile-meta">
            Joined {formatDate(profile.joinedAt)} · {posts.length} published{' '}
            {posts.length === 1 ? 'post' : 'posts'}
          </p>
        </div>
        {isMe && (
          <Link to="/settings" className="btn btn-secondary">
            Edit profile
          </Link>
        )}
      </header>

      <section>
        <h2 className="section-title">Published posts</h2>
        {posts.length > 0 ? (
          <PostList posts={posts} />
        ) : (
          <EmptyState
            title="No published posts yet"
            description={isMe ? 'Publish your first post to see it here.' : 'This author has not published anything yet.'}
            action={
              isMe ? (
                <Link to="/editor/new" className="btn btn-primary">
                  Write a post
                </Link>
              ) : null
            }
          />
        )}
      </section>
    </div>
  );
}
