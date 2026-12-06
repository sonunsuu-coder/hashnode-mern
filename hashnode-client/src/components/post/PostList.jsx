import PostCard from './PostCard.jsx';

export default function PostList({ posts }) {
  return (
    <div className="post-grid">
      {posts.map((post) => (
        <PostCard key={post._id} post={post} />
      ))}
    </div>
  );
}
