
import React, { memo, useMemo } from 'react';
import { Handle, Position, NodeProps } from 'reactflow';
import { Copy, Sparkles } from 'lucide-react';

type OutputData = {
  label?: string;
};

function renderInline(text: string, keyPrefix: string): React.ReactNode[] {
  const parts = text.split(
    /(<br\s*\/?\s*>|`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*|__[^_]+__|_[^_]+_)/gi
  );

  return parts.map((part, index) => {
    const key = `${keyPrefix}-${index}`;

    if (/^<br\s*\/?\s*>$/i.test(part))
      return <br key={key} />;

    if (part.startsWith('**') && part.endsWith('**'))
      return <strong key={key}>{part.slice(2, -2)}</strong>;

    if (part.startsWith('__') && part.endsWith('__'))
      return <strong key={key}>{part.slice(2, -2)}</strong>;

    if (part.startsWith('*') && part.endsWith('*'))
      return <em key={key}>{part.slice(1, -1)}</em>;

    if (part.startsWith('_') && part.endsWith('_'))
      return <em key={key}>{part.slice(1, -1)}</em>;

    if (part.startsWith('`') && part.endsWith('`'))
      return (
        <code key={key} className="output-inline-code">
          {part.slice(1, -1)}
        </code>
      );

    return part;
  });
}

function MarkdownOutput({ content }: { content: string }) {
  const blocks = useMemo(() => {
    return content
      .replace(/<\/?(?:p|div|span)>/gi, '')
      .replace(/\r\n/g, '\n')
      .trim()
      .split('\n');
  }, [content]);

  const elements: React.ReactNode[] = [];
  let paragraph: string[] = [];
  let listItems: string[] = [];
  let listType: 'ul' | 'ol' | null = null;
  let tableRows: string[][] = [];
  let codeLines: string[] | null = null;

  const flushParagraph = () => {
    if (paragraph.length) {
      const text = paragraph.join(' ').trim();

      if (text) {
        elements.push(
          <p key={`p-${elements.length}`}>
            {renderInline(text, `p-${elements.length}`)}
          </p>
        );
      }

      paragraph = [];
    }
  };

  const flushList = () => {
    if (!listItems.length || !listType) return;

    const items = listItems.map((item, index) => (
      <li key={index}>
        {renderInline(item, `li-${elements.length}-${index}`)}
      </li>
    ));

    elements.push(
      listType === 'ol'
        ? <ol key={`ol-${elements.length}`}>{items}</ol>
        : <ul key={`ul-${elements.length}`}>{items}</ul>
    );

    listItems = [];
    listType = null;
  };

  const flushTable = () => {
    if (!tableRows.length) return;

    const rows = tableRows.filter(
      row => !row.every(cell => /^:?-{3,}:?$/.test(cell.trim()))
    );

    if (rows.length) {
      elements.push(
        <div className="output-table-wrap" key={`table-${elements.length}`}>
          <table className="output-table">
            <thead>
              <tr>
                {rows[0].map((cell, i) => (
                  <th key={i}>{renderInline(cell.trim(), `th-${i}`)}</th>
                ))}
              </tr>
            </thead>

            <tbody>
              {rows.slice(1).map((row, ri) => (
                <tr key={ri}>
                  {row.map((cell, ci) => (
                    <td key={ci}>
                      {renderInline(cell.trim(), `td-${ri}-${ci}`)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }

    tableRows = [];
  };

  // FIX: Use a regular for...of loop instead of forEach.
  // TypeScript can now correctly track codeLines assignments.

  for (const [index, rawLine] of blocks.entries()) {
    const line = rawLine.trim();

    if (line.startsWith('```')) {
      flushParagraph();
      flushList();
      flushTable();

      if (codeLines !== null) {
        elements.push(
          <pre key={`code-${elements.length}`}>
            <code>{codeLines.join('\n')}</code>
          </pre>
        );
        codeLines = null;
      } else {
        codeLines = [];
      }

      continue;
    }

    if (codeLines !== null) {
      codeLines.push(rawLine);
      continue;
    }

    if (line.startsWith('|') && line.endsWith('|')) {
      flushParagraph();
      flushList();
      tableRows.push(line.slice(1, -1).split('|'));
      continue;
    }

    if (tableRows.length) flushTable();

    if (!line) {
      flushParagraph();
      flushList();
      continue;
    }

    const heading = line.match(/^(#{1,3})\s+(.+)$/);

    if (heading) {
      flushParagraph();
      flushList();

      const text = renderInline(heading[2], `heading-${index}`);

      if (heading[1].length === 1)
        elements.push(<h2 key={`h-${index}`}>{text}</h2>);
      else if (heading[1].length === 2)
        elements.push(<h3 key={`h-${index}`}>{text}</h3>);
      else
        elements.push(<h4 key={`h-${index}`}>{text}</h4>);

      continue;
    }

    if (/^[-*_]{3,}$/.test(line)) {
      flushParagraph();
      flushList();
      elements.push(<hr key={`hr-${index}`} />);
      continue;
    }

    const unordered = line.match(/^[-*+]\s+(.+)$/);
    const ordered = line.match(/^\d+[.)]\s+(.+)$/);

    if (unordered || ordered) {
      flushParagraph();

      const nextType = unordered ? 'ul' : 'ol';

      if (listType && listType !== nextType) flushList();

      listType = nextType;
      listItems.push((unordered || ordered)![1]);
      continue;
    }

    flushList();
    paragraph.push(rawLine);
  }

  flushParagraph();
  flushList();
  flushTable();

  if (codeLines !== null) {
    elements.push(
      <pre key={`code-${elements.length}`}>
        <code>{codeLines.join('\n')}</code>
      </pre>
    );
  }

  return (
    <div className="output-markdown">
      {elements.length
        ? elements
        : <p className="output-empty">Your workflow result will appear here.</p>}
    </div>
  );
}

function OutputNode({ data }: NodeProps<OutputData>) {
  const content = data.label || '';

  const copy = async () => {
    if (content && typeof navigator !== 'undefined') {
      await navigator.clipboard.writeText(content);
    }
  };

  return (
    <div className="output-node">
      <Handle type="target" position={Position.Top} />

      <div className="output-node-header">
        <div className="output-node-title">
          <Sparkles size={15} />
          Final output
        </div>

        <button
          type="button"
          className="output-copy nodrag"
          onClick={copy}
          disabled={!content}
          title="Copy output"
        >
          <Copy size={13} /> Copy
        </button>
      </div>

      <div className="output-node-content nodrag">
        {content
          ? <MarkdownOutput content={content} />
          : <p className="output-empty">
              Connect your agents and run the workflow.
              The final result will appear here.
            </p>}
      </div>
    </div>
  );
}

export default memo(OutputNode);
