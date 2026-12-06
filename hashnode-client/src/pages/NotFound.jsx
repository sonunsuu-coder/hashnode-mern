import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="container page">
      <div className="not-found">
        <p className="not-found-code">404</p>
        <h1>This page does not exist</h1>
        <p>The link may be broken, or the post was deleted.</p>
        <Link to="/" className="btn btn-primary">
          Back to the feed
        </Link>
      </div>
    </div>
  );
}
