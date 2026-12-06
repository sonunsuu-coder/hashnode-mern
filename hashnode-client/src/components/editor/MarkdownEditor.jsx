import { useRef } from 'react';
import MarkdownPreview from './MarkdownPreview.jsx';
import { wordCount, readingTime } from '../../utils/format.js';

/**
 * Split-pane Markdown editor: a plain textarea plus a live preview. The toolbar
 * inserts the common Markdown snippets around the current selection.
 */
export default function MarkdownEditor({ value, onChange, rows = 18 }) {
  const textareaRef = useRef(null);

  const wrapSelection = (before, after = '', placeholder = 'text') => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const { selectionStart: start, selectionEnd: end } = textarea;
    const selected = value.slice(start, end) || placeholder;
    const next = `${value.slice(0, start)}${before}${selected}${after}${value.slice(end)}`;

    onChange(next);

    requestAnimationFrame(() => {
      textarea.focus();
      textarea.setSelectionRange(start + before.length, start + before.length + selected.length);
    });
  };

  const tools = [
    { label: 'B', title: 'Bold', action: () => wrapSelection('**', '**', 'bold text') },
    { label: 'I', title: 'Italic', action: () => wrapSelection('_', '_', 'italic text') },
    { label: 'H2', title: 'Heading', action: () => wrapSelection('\n## ', '\n', 'Heading') },
    { label: '</>', title: 'Code block', action: () => wrapSelection('\n```js\n', '\n```\n', 'console.log("hi")') },
    { label: '`', title: 'Inline code', action: () => wrapSelection('`', '`', 'code') },
    { label: 'Link', title: 'Link', action: () => wrapSelection('[', '](https://example.com)', 'link text') },
    { label: '• List', title: 'Bulleted list', action: () => wrapSelection('\n- ', '\n', 'list item') },
    { label: 'Quote', title: 'Blockquote', action: () => wrapSelection('\n> ', '\n', 'quote') },
  ];

  return (
    <div className="markdown-editor">
      <div className="editor-toolbar" role="toolbar" aria-label="Markdown formatting">
        {tools.map((tool) => (
          <button
            key={tool.title}
            type="button"
            className="toolbar-btn"
            title={tool.title}
            onClick={tool.action}
          >
            {tool.label}
          </button>
        ))}
        <span className="toolbar-meta">
          {wordCount(value)} words · ~{readingTime(value)} min read
        </span>
      </div>

      <div className="editor-panes">
        <label className="editor-pane">
          <span className="editor-pane-label">Markdown</span>
          <textarea
            ref={textareaRef}
            className="editor-textarea"
            value={value}
            rows={rows}
            onChange={(event) => onChange(event.target.value)}
            placeholder={'# Your title\n\nWrite in **Markdown**. Fenced code blocks get syntax highlighting:\n\n```js\nconsole.log("hello");\n```'}
            spellCheck="true"
          />
        </label>

        <div className="editor-pane">
          <span className="editor-pane-label">Preview</span>
          <div className="editor-preview">
            {value.trim() ? (
              <MarkdownPreview content={value} />
            ) : (
              <p className="preview-empty">Your formatted post will appear here.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
