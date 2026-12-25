import { useState } from 'react'

type PredictBarProps = {
  question: string
  options: string[]
  correctIndex: number
  explanation: string
}

/**
 * StudyMate「预测 → 验证」微交互条：
 * 先选预测结论，再拖动下方实验参数亲自验证，最后可展开原理解析。
 */
export function PredictBar({ question, options, correctIndex, explanation }: PredictBarProps) {
  const [picked, setPicked] = useState<number | null>(null)
  const [showExp, setShowExp] = useState(false)

  return (
    <div className="slab-predict">
      <p className="slab-predict-q">
        <strong>先预测再验证：</strong>
        {question}
      </p>
      <div className="slab-predict-opts" role="group" aria-label="预测选项">
        {options.map((opt, idx) => (
          <button
            key={opt}
            type="button"
            className="slab-chip"
            aria-pressed={picked === idx}
            onClick={() => setPicked(idx)}
          >
            {opt}
          </button>
        ))}
        {picked !== null && (
          <button type="button" className="slab-chip" onClick={() => setShowExp(v => !v)}>
            {showExp ? '收起原理' : '看原理解析'}
          </button>
        )}
      </div>
      {picked !== null && (
        <p className={'slab-predict-feedback' + (picked === correctIndex ? ' ok' : '')}>
          {picked === correctIndex
            ? '预测正确！拖动下方参数亲眼核对这个规律吧。'
            : '先别急着看答案——拖动下方参数观察变化，看看实际规律和直觉差在哪。'}
          {showExp && (
            <>
              <br />
              <span>{explanation}</span>
            </>
          )}
        </p>
      )}
    </div>
  )
}
