import { initials } from '../../utils/format.js';

export default function Avatar({ user, size = 40 }) {
  const style = { width: size, height: size, fontSize: Math.round(size * 0.4) };

  if (user?.avatarUrl) {
    return (
      <img
        className="avatar"
        style={style}
        src={user.avatarUrl}
        alt={user.name ? `${user.name}'s avatar` : 'User avatar'}
        loading="lazy"
      />
    );
  }

  return (
    <span className="avatar avatar-fallback" style={style} aria-hidden="true">
      {initials(user?.name)}
    </span>
  );
}
