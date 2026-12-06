import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api, { getErrorMessage } from '../api/axios.js';
import useAuth from '../hooks/useAuth.js';
import Avatar from '../components/common/Avatar.jsx';
import ErrorMessage from '../components/common/ErrorMessage.jsx';

export default function ProfileSettings() {
  const { user, updateUser } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: user?.name || '',
    bio: user?.bio || '',
    avatarUrl: user?.avatarUrl || '',
  });
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);

  const updateField = (field) => (event) => {
    setForm((current) => ({ ...current, [field]: event.target.value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setNotice('');

    if (!form.name.trim()) {
      setError('A display name is required.');
      return;
    }

    setSaving(true);
    try {
      const { data } = await api.put('/users/me', {
        name: form.name.trim(),
        bio: form.bio.trim(),
        avatarUrl: form.avatarUrl.trim(),
      });
      updateUser(data.user);
      setNotice('Profile saved.');
      setTimeout(() => navigate(`/profile/${data.user._id}`), 600);
    } catch (saveError) {
      setError(getErrorMessage(saveError));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="container page">
      <header className="page-header">
        <p className="eyebrow">Settings</p>
        <h1 className="page-title">Your profile</h1>
        <p className="page-subtitle">This is what readers see on your author page.</p>
      </header>

      <div className="settings-layout">
        <form className="settings-form" onSubmit={handleSubmit}>
          <ErrorMessage message={error} />
          {notice && <div className="alert alert-success">{notice}</div>}

          <label className="field">
            <span className="field-label">Display name</span>
            <input
              className="input"
              type="text"
              value={form.name}
              onChange={updateField('name')}
              maxLength={60}
              required
            />
          </label>

          <label className="field">
            <span className="field-label">Bio</span>
            <textarea
              className="input textarea"
              value={form.bio}
              onChange={updateField('bio')}
              rows={4}
              maxLength={200}
              placeholder="A short line about what you write."
            />
            <span className="field-hint">{form.bio.length}/200 characters</span>
          </label>

          <label className="field">
            <span className="field-label">Avatar URL</span>
            <input
              className="input"
              type="url"
              value={form.avatarUrl}
              onChange={updateField('avatarUrl')}
              placeholder="https://example.com/avatar.png"
            />
          </label>

          <div className="editor-actions">
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving…' : 'Save changes'}
            </button>
            <Link to={`/profile/${user?._id}`} className="btn btn-ghost">
              Cancel
            </Link>
          </div>
        </form>

        <aside className="settings-preview">
          <p className="eyebrow">Preview</p>
          <div className="preview-card">
            <Avatar user={{ name: form.name, avatarUrl: form.avatarUrl }} size={72} />
            <h3>{form.name || 'Your name'}</h3>
            <p>{form.bio || 'Your bio will appear here.'}</p>
          </div>
        </aside>
      </div>
    </div>
  );
}
