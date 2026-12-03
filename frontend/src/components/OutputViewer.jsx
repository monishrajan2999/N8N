import { useMemo, useState } from 'react';
import JsonTree from './JsonTree.jsx';
import { formatBytes } from '../format.js';
import { useToast } from './Toasts.jsx';

function base64ToBytes(b64) {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

function download(name, blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const EXT = { 'application/json': 'json', 'text/html': 'html', 'text/csv': 'csv', 'text/plain': 'txt', 'application/xml': 'xml', 'text/xml': 'xml' };

/** Shows whatever the workflow returned: JSON, text/HTML, a file, or nothing. */
export default function OutputViewer({ output, baseName = 'workflow-output' }) {
  const toast = useToast();
  const [view, setView] = useState('pretty');
  const isHtml = output?.kind === 'text' && output.contentType === 'text/html';

  const rawText = useMemo(() => {
    if (!output) return '';
    if (output.kind === 'json') return JSON.stringify(output.data, null, 2);
    if (output.kind === 'text') return output.data;
    return '';
  }, [output]);

  if (!output) return null;

  if (output.kind === 'message') {
    const { title, message, link, paused } = output.data || {};
    return (
      <div className={`message-card${paused ? ' paused' : ''}`}>
        <div className="message-icon" aria-hidden="true">{paused ? '…' : '✓'}</div>
        <div>
          {title && <h3>{title}</h3>}
          {message && <p className="pre-line">{message}</p>}
          {link && /^https?:\/\//.test(link) && (
            <a href={link} target="_blank" rel="noopener noreferrer">
              Open link
            </a>
          )}
        </div>
      </div>
    );
  }

  if (output.kind === 'empty') {
    return <p className="muted output-empty">The workflow finished and returned no content.</p>;
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(rawText);
      toast.success('Copied to clipboard');
    } catch {
      toast.error('Copy failed', 'The browser blocked clipboard access.');
    }
  };

  const save = () => {
    if (output.kind === 'binary') {
      download(output.fileName || `${baseName}.${output.contentType?.split('/')[1] || 'bin'}`, new Blob([base64ToBytes(output.data)], { type: output.contentType }));
    } else {
      download(`${baseName}.${EXT[output.contentType] || (output.kind === 'json' ? 'json' : 'txt')}`, new Blob([rawText], { type: output.contentType || 'text/plain' }));
    }
  };

  return (
    <div className="output">
      <div className="output-toolbar">
        <span className="chip">{output.contentType || output.kind}</span>
        {output.size != null && <span className="muted small">{formatBytes(output.size)}</span>}
        <div className="spacer" />
        {(output.kind === 'json' || isHtml) && (
          <div className="segmented" role="tablist" aria-label="Output view">
            <button role="tab" aria-selected={view === 'pretty'} className={view === 'pretty' ? 'on' : ''} onClick={() => setView('pretty')}>
              {isHtml ? 'Preview' : 'Tree'}
            </button>
            <button role="tab" aria-selected={view === 'raw'} className={view === 'raw' ? 'on' : ''} onClick={() => setView('raw')}>
              {isHtml ? 'Source' : 'Raw'}
            </button>
          </div>
        )}
        {output.kind !== 'binary' && (
          <button className="btn btn-ghost btn-sm" onClick={copy}>
            Copy
          </button>
        )}
        <button className="btn btn-ghost btn-sm" onClick={save}>
          Download
        </button>
      </div>

      <div className="output-body">
        {output.kind === 'json' && (view === 'pretty' ? <JsonTree data={output.data} /> : <pre className="code">{rawText}</pre>)}

        {output.kind === 'text' &&
          (isHtml && view === 'pretty' ? (
            // Sandboxed with no permissions: scripts, forms and navigation from workflow HTML are blocked.
            <iframe className="html-preview" title="Workflow HTML output" sandbox="" srcDoc={output.data} />
          ) : (
            <pre className="code wrap">{output.data}</pre>
          ))}

        {output.kind === 'binary' &&
          (output.contentType?.startsWith('image/') && output.contentType !== 'image/svg+xml' ? (
            <img className="output-image" alt={output.fileName || 'Workflow image output'} src={`data:${output.contentType};base64,${output.data}`} />
          ) : (
            <div className="file-card">
              <strong>{output.fileName || 'File'}</strong>
              <span className="muted">
                {output.contentType} · {formatBytes(output.size)}
              </span>
              <button className="btn btn-primary btn-sm" onClick={save}>
                Download file
              </button>
            </div>
          ))}
      </div>
    </div>
  );
}
