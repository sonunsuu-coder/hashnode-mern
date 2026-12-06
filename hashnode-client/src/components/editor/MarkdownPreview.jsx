import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark } from 'react-syntax-highlighter/dist/esm/styles/prism';

/**
 * Renders Markdown (GFM) and highlights fenced code blocks with Prism.
 * Used for published posts and for the live preview in the editor.
 */
export default function MarkdownPreview({ content }) {
  return (
    <div className="markdown-body">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a({ node, children, ...props }) {
            return (
              <a target="_blank" rel="noreferrer" {...props}>
                {children}
              </a>
            );
          },
          code({ node, className, children, ...props }) {
            const match = /language-(\w+)/.exec(className || '');
            const text = String(children).replace(/\n$/, '');
            const isBlock = Boolean(match) || text.includes('\n');

            if (!isBlock) {
              return (
                <code className="inline-code" {...props}>
                  {children}
                </code>
              );
            }

            return (
              <SyntaxHighlighter
                language={match ? match[1] : 'text'}
                style={oneDark}
                PreTag="div"
                customStyle={{
                  margin: '1.4rem 0',
                  borderRadius: '10px',
                  padding: '1.1rem 1.25rem',
                  fontSize: '0.9rem',
                }}
              >
                {text}
              </SyntaxHighlighter>
            );
          },
        }}
      >
        {content || ''}
      </ReactMarkdown>
    </div>
  );
}
