import katex from 'katex'
import type { ReactNode } from 'react'
import type { CompanionSource } from './types'

export function splitFollowups(markdown: string): { body: string; followups: string[] } {
  const match = /\n###\s*还可以继续往下问\s*\n([\s\S]*)$/.exec(markdown)
  if (!match) return { body: markdown.trim(), followups: [] }
  const body = markdown.slice(0, match.index).trim()
  const followups = match[1]
    .split(/\r?\n/)
    .map(line => line.replace(/^[-*•\d.)\s]+/, '').trim())
    .filter(line => line.length >= 4 && line.length <= 90)
    .slice(0, 3)
  return { body, followups }
}

function renderMath(tex: string, displayMode: boolean): string {
  try {
    return katex.renderToString(tex.trim(), { displayMode, throwOnError: false })
  } catch {
    return tex
  }
}

function renderInline(
  text: string,
  sourceMap: Map<string, CompanionSource>,
  onLocate?: (source: CompanionSource) => void,
  keyPrefix = 'in',
): ReactNode[] {
  const tokens: ReactNode[] = []
  const re = /(\$\$([\s\S]+?)\$\$|\\\[([\s\S]+?)\\\]|\\\(([\s\S]+?)\\\)|\$([^$\n]+?)\$|\*\*([^*]+?)\*\*|`([^`\n]+?)`|\[([a-zA-Z0-9_-]{3,40})\])/g
  let last = 0
  let idx = 0
  let m: RegExpExecArray | null
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) tokens.push(text.slice(last, m.index))
    const raw = m[0]
    if (m[2] !== undefined || m[3] !== undefined) {
      tokens.push(
        <span
          key={`${keyPrefix}-dm-${idx++}`}
          dangerouslySetInnerHTML={{ __html: renderMath(m[2] ?? m[3], true) }}
        />,
      )
    } else if (m[4] !== undefined || m[5] !== undefined) {
      tokens.push(
        <span
          key={`${keyPrefix}-m-${idx++}`}
          dangerouslySetInnerHTML={{ __html: renderMath(m[4] ?? m[5], false) }}
        />,
      )
    } else if (m[6] !== undefined) {
      tokens.push(<strong key={`${keyPrefix}-b-${idx++}`}>{m[6]}</strong>)
    } else if (m[7] !== undefined) {
      tokens.push(<code key={`${keyPrefix}-cd-${idx++}`}>{m[7]}</code>)
    } else if (m[8] && sourceMap.has(m[8])) {
      const src = sourceMap.get(m[8])!
      tokens.push(
        <button
          key={`${keyPrefix}-c-${idx++}`}
          type="button"
          className="companion-cite-btn"
          title={`${src.title || src.id}（${src.locator}）`}
          onClick={() => onLocate?.(src)}
        >
          [{src.id.replace(/^math-conic-/, '')}]
        </button>,
      )
    } else {
      tokens.push(raw)
    }
    last = re.lastIndex
  }
  if (last < text.length) tokens.push(text.slice(last))
  return tokens
}

export function AssistantMarkdown({
  content,
  sources = [],
  onLocate,
  onFollowup,
}: {
  content: string
  sources?: CompanionSource[]
  onLocate?: (source: CompanionSource) => void
  onFollowup?: (question: string) => void
}) {
  const sourceMap = new Map(sources.map(s => [s.id, s]))
  const { body, followups } = splitFollowups(content)

  const blocks = body.split(/\n{2,}/).filter(Boolean)

  return (
    <div className="companion-md">
      {blocks.map((block, i) => {
        const trimmed = block.trim()
        if (trimmed.startsWith('$$') && trimmed.endsWith('$$')) {
          return (
            <div
              key={i}
              dangerouslySetInnerHTML={{ __html: renderMath(trimmed.slice(2, -2), true) }}
            />
          )
        }
        if (/^#{2,4}\s+/.test(trimmed)) {
          return (
            <h4 key={i}>
              {renderInline(trimmed.replace(/^#{2,4}\s+/, ''), sourceMap, onLocate, `h-${i}`)}
            </h4>
          )
        }
        const lines = trimmed.split(/\r?\n/)
        if (lines.every(line => /^[-*•]\s+/.test(line.trim()))) {
          return (
            <ul key={i}>
              {lines.map((line, j) => (
                <li key={j}>
                  {renderInline(line.trim().replace(/^[-*•]\s+/, ''), sourceMap, onLocate, `li-${i}-${j}`)}
                </li>
              ))}
            </ul>
          )
        }
        if (lines.every(line => /^\d+[.)、]\s+/.test(line.trim()))) {
          return (
            <ol key={i}>
              {lines.map((line, j) => (
                <li key={j}>
                  {renderInline(line.trim().replace(/^\d+[.)、]\s+/, ''), sourceMap, onLocate, `oli-${i}-${j}`)}
                </li>
              ))}
            </ol>
          )
        }
        return (
          <p key={i}>
            {lines.map((line, j) => (
              <span key={j}>
                {renderInline(line, sourceMap, onLocate, `p-${i}-${j}`)}
                {j < lines.length - 1 && <br />}
              </span>
            ))}
          </p>
        )
      })}
      {followups.length > 0 && onFollowup && (
        <div className="companion-followups">
          <small>还可以继续往下问</small>
          {followups.map((q, idx) => (
            <button key={idx} type="button" onClick={() => onFollowup(q)}>
              {q} →
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
