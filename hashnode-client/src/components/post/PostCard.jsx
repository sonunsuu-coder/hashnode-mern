import { useState } from 'react';
import { Link } from 'react-router-dom';
import Avatar from '../common/Avatar.jsx';
import TagPill from './TagPill.jsx';
import { formatDate } from '../../utils/format.js';

export default function PostCard({ post }) {
  const [coverFailed, setCoverFailed] = useState(false);
  const showCover = Boolean(post.coverImage) && !coverFailed;

  return (
    <article className="post-card">
      <Link to={`/post/${post.slug}`} className="post-card-cover" tabIndex={-1} aria-hidden="true">
        {showCover ? (
          <img src={post.coverImage} alt="" loading="lazy" onError={() => setCoverFailed(true)} />
        ) : (
          <span className="cover-placeholder">{post.title.slice(0, 1).toUpperCase()}</span>
        )}
      </Link>

      <div className="post-card-body">
        {post.tags?.length > 0 && (
          <div className="tag-row">
            {post.tags.map((tag) => (
              <TagPill key={tag._id} tag={tag} />
            ))}
          </div>
        )}

        <h2 className="post-card-title">
          <Link to={`/post/${post.slug}`}>{post.title}</Link>
        </h2>

        <p className="post-card-excerpt">{post.excerpt || 'No excerpt yet.'}</p>

        <div className="post-card-meta">
          <Link to={`/profile/${post.author?._id}`} className="author-chip">
            <Avatar user={post.author} size={26} />
            <span>{post.author?.name || 'Unknown author'}</span>
          </Link>
          <span aria-hidden="true">·</span>
          <time dateTime={post.createdAt}>{formatDate(post.createdAt)}</time>
        </div>
      </div>
    </article>
  );
}
