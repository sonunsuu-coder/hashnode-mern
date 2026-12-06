import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api, { getErrorMessage } from '../api/axios.js';
import MarkdownEditor from '../components/editor/MarkdownEditor.jsx';
import LoadingSpinner from '../components/common/LoadingSpinner.jsx';
import ErrorMessage from '../components/common/ErrorMessage.jsx';
import EmptyState from '../components/common/EmptyState.jsx';

const EMPTY_FORM = { title: '', coverImage: '', tags: '', content: '' };

export default function PostEditor() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [form, setForm] = useState(EMPTY_FORM);
  const [loading, setLoading] = useState(isEdit);
  const [loadError, setLoadError] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(null); // 'draft' | 'published'

  useEffect(() => {
    if (!isEdit) return undefined;

    let ignore = false;

    (async () => {
      try {
        const { data } = await api.get(`/posts/id/${id}`);
        if (ignore) return;
        const post = data.post;
        setForm({
          title: post.title,
          coverImage: post.coverImage || '',
          tags: (post.tags || []).map((tag) => tag.name).join(', '),
          content: post.content,
        });
      } catch (fetchError) {
        if (!ignore) setLoadError(getErrorMessage(fetchError));
      } finally {
        if (!ignore) setLoading(false);
      }
    })();

    return () => {
      ignore = true;
    };
  }, [id, isEdit]);

  const updateField = (field) => (event) => {
    setForm((current) => ({ ...current, [field]: event.target.value }));
  };

  const save = async (status) => {
    setError('');

    if (!form.title.trim()) {
      setError('A title is required before saving.');
      return;
    }
    if (!form.content.trim()) {
      setError('The post body cannot be empty.');
      return;
    }

    const payload = {
      title: form.title.trim(),
      content: form.content,
      coverImage: form.coverImage.trim(),
      status,
      tags: form.tags
        .split(',')
        .map((tag) => tag.trim().toLowerCase())
        .filter(Boolean),
    };

    setSaving(status);
    try {
      const { data } = isEdit
        ? await api.put(`/posts/${id}`, payload)
        : await api.post('/posts', payload);

      navigate(status === 'published' ? `/post/${data.post.slug}` : '/dashboard');
    } catch (saveError) {
      setError(getErrorMessage(saveError));
      setSaving(null);
    }
  };

  if (loading) return <LoadingSpinner label="Loading post…" />;

  if (loadError) {
    return (
      <div className="container page">
        <EmptyState
          title="Cannot open this post"
          description={loadError}
          action={
            <Link to="/dashboard" className="btn btn-primary">
              Back to the dashboard
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="container page">
      <header className="page-header editor-header">
        <div>
          <p className="eyebrow">{isEdit ? 'Edit post' : 'New post'}</p>
          <h1 className="page-title">{isEdit ? 'Edit your post' : 'Write something worth reading'}</h1>
          <p className="page-subtitle">
            Markdown is supported, including fenced code blocks with syntax highlighting.
          </p>
        </div>
        <Link to="/dashboard" className="btn btn-ghost btn-sm">
          ← Dashboard
        </Link>
      </header>

      <ErrorMessage message={error} />

      <div className="editor-form">
        <label className="field">
          <span className="field-label">Title</span>
          <input
            className="input input-title"
            type="text"
            value={form.title}
            onChange={updateField('title')}
            placeholder="Building a REST API with Express"
            maxLength={150}
          />
        </label>

        <div className="field-row">
          <label className="field">
            <span className="field-label">Cover image URL</span>
            <input
              className="input"
              type="url"
              value={form.coverImage}
              onChange={updateField('coverImage')}
              placeholder="https://images.example.com/cover.png"
            />
          </label>

          <label className="field">
            <span className="field-label">Tags</span>
            <input
              className="input"
              type="text"
              value={form.tags}
              onChange={updateField('tags')}
              placeholder="javascript, express, mongodb"
            />
            <span className="field-hint">Comma separated. New tags are created automatically.</span>
          </label>
        </div>

        <MarkdownEditor value={form.content} onChange={(content) => setForm((current) => ({ ...current, content }))} />

        <div className="editor-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => save('draft')}
            disabled={Boolean(saving)}
          >
            {saving === 'draft' ? 'Saving…' : 'Save draft'}
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => save('published')}
            disabled={Boolean(saving)}
          >
            {saving === 'published' ? 'Publishing…' : 'Publish'}
          </button>
        </div>
      </div>
    </div>
  );
}
