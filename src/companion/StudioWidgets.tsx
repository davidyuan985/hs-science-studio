import { useState } from 'react'
import { AssistantMarkdown } from './AssistantMarkdown'
import { Text } from '../ui'
import type { FlashcardItem, MindNode, StudioQuizItem, StudioResult } from './types'

function FlashcardDeck({ cards }: { cards: FlashcardItem[] }) {
  const [index, setIndex] = useState(0)
  const [flipped, setFlipped] = useState(false)
  if (!cards.length) return <p>暂未生成闪卡。</p>
  const card = cards[Math.min(index, cards.length - 1)]
  return (
    <div className="studio-card">
      <div className="studio-flashcard" role="button" tabIndex={0} onClick={() => setFlipped(v => !v)}>
        <small>{flipped ? '背面 · 原理与答案' : '正面 · 点击翻面'}</small>
        <AssistantMarkdown content={flipped ? card.back : card.front} />
        {card.citation && <small>依据：{card.citation}</small>}
      </div>
      <div className="studio-nav">
        <button
          type="button"
          disabled={index === 0}
          onClick={() => {
            setIndex(i => Math.max(0, i - 1))
            setFlipped(false)
          }}
        >
          上一张
        </button>
        <small>
          {index + 1} / {cards.length}
        </small>
        <button
          type="button"
          disabled={index >= cards.length - 1}
          onClick={() => {
            setIndex(i => Math.min(cards.length - 1, i + 1))
            setFlipped(false)
          }}
        >
          下一张
        </button>
      </div>
    </div>
  )
}

function StudioQuiz({ questions }: { questions: StudioQuizItem[] }) {
  const [picked, setPicked] = useState<Record<number, number>>({})
  if (!questions.length) return <p>暂未生成小测。</p>
  return (
    <div style={{ display: 'grid', gap: 10 }}>
      {questions.map((q, qi) => {
        const ans = picked[qi]
        return (
          <div key={qi} className="studio-card">
            <small>第 {qi + 1} 题</small>
            <AssistantMarkdown content={q.question} />
            <div style={{ display: 'grid', gap: 6, marginTop: 8 }}>
              {q.options.map((opt, oi) => (
                <button
                  key={oi}
                  type="button"
                  className="studio-btn"
                  aria-pressed={ans === oi}
                  onClick={() => setPicked(prev => ({ ...prev, [qi]: oi }))}
                >
                  <Text text={opt} />
                </button>
              ))}
            </div>
            {ans !== undefined && (
              <div style={{ marginTop: 8, fontSize: '0.82rem' }}>
                <strong>{ans === q.answerIndex ? '回答正确' : '再检查一下'}：</strong>
                <AssistantMarkdown content={q.explanation} />
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}

function MindBranch({ node, onAskNode }: { node: MindNode; onAskNode?: (prompt: string) => void }) {
  return (
    <li className="studio-mind-node">
      <button type="button" onClick={() => onAskNode?.(`请结合知识卡讲解「${node.label}」的核心联系与易错点`)}>
        <strong><Text text={node.label} /></strong>
        {node.detail ? <>：<Text text={node.detail} /></> : null}
      </button>
      {node.children && node.children.length > 0 && (
        <ul className="studio-mind-list">
          {node.children.map((child, idx) => (
            <MindBranch key={idx} node={child} onAskNode={onAskNode} />
          ))}
        </ul>
      )}
    </li>
  )
}

export function StudioWidgets({
  result,
  onAskNode,
}: {
  result: StudioResult
  onAskNode?: (prompt: string) => void
}) {
  if (result.kind === 'flashcards') return <FlashcardDeck cards={result.data.cards || []} />
  if (result.kind === 'quiz') return <StudioQuiz questions={result.data.questions || []} />
  return (
    <div className="studio-card">
      <small>点击任意节点，直接向 AI 学伴发起追问</small>
      <ul className="studio-mind-list" style={{ paddingLeft: 8, borderLeft: 'none' }}>
        <MindBranch node={result.data.root} onAskNode={onAskNode} />
      </ul>
    </div>
  )
}
