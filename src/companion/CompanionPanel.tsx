import {useEffect,useState} from 'react'
import {MessageCircle,RotateCcw,Send,Sparkles,X} from 'lucide-react'
import {storage} from '../storage'
import {TIER_LABELS} from '../adaptive/profile'
import {CONIC_ERROR_TAGS} from '../adaptive/errorTags'
import {askCompanion,fetchCompanionStatus,generateStudioArtifact} from './api'
import {AssistantMarkdown} from './AssistantMarkdown'
import {StudioWidgets} from './StudioWidgets'
import type {CompanionContext,CompanionSource,CompanionStatus,CompanionTurn,StudioResult} from './types'
import './companion.css'

const CHAT_STORE_KEY = 'companion-chat-v1'
const MAX_LESSONS = 6
const MAX_TURNS_PER_LESSON = 12

type ChatStore = Record<string, CompanionTurn[]>

function readChatStore(): ChatStore {
  try {
    const raw = storage.getItem(CHAT_STORE_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw)
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as ChatStore) : {}
  } catch {
    return {}
  }
}

function saveLessonTurns(key: string, turns: CompanionTurn[]) {
  try {
    const store = readChatStore()
    if (turns.length === 0) {
      delete store[key]
    } else {
      const compact = turns.slice(-MAX_TURNS_PER_LESSON).map(t => ({
        role: t.role,
        content: t.content.slice(0, 3000),
        ...(t.sources?.length ? { sources: t.sources.slice(0, 6) } : {}),
      }))
      delete store[key]
      store[key] = compact
      const keys = Object.keys(store)
      while (keys.length > MAX_LESSONS) {
        const oldest = keys.shift()
        if (oldest) delete store[oldest]
      }
    }
    storage.setItem(CHAT_STORE_KEY, JSON.stringify(store))
  } catch {
    // Ignore quota errors in restricted browsers.
  }
}

const QUICK_PROMPTS = [
  '用直觉帮我理解这一节最核心的关系',
  '结合当前图形参数，告诉我容易在哪一步出错',
  '这道题怎么先想第一步，不要直接给答案',
]

export function CompanionPanel({
  context,
  onJumpLesson,
}: {
  context: CompanionContext
  onJumpLesson?: (lessonId: string) => void
}) {
  const chatKey = context.lessonId || 'catalog'
  const [open, setOpen] = useState(false)
  const [tab, setTab] = useState<'chat' | 'studio'>('chat')
  const [status, setStatus] = useState<CompanionStatus>({ online: false, configured: false })
  const [turns, setTurns] = useState<CompanionTurn[]>(() => readChatStore()[chatKey] || [])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [noteText, setNoteText] = useState('')
  const [studioResult, setStudioResult] = useState<StudioResult | null>(null)
  const [studioLoading, setStudioLoading] = useState(false)

  useEffect(() => {
    setTurns(readChatStore()[chatKey] || [])
  }, [chatKey])

  useEffect(() => {
    if (!open) return
    void fetchCompanionStatus().then(setStatus)
  }, [open])

  const externalNotes = noteText.trim()
    ? [{ title: '我的讲义/笔记片段', content: noteText.trim() }]
    : []

  const send = async (text: string) => {
    const q = text.trim()
    if (!q || loading) return
    setInput('')
    setError('')
    const nextTurns: CompanionTurn[] = [...turns, { role: 'user', content: q }]
    setTurns(nextTurns)
    saveLessonTurns(chatKey, nextTurns)
    setLoading(true)
    try {
      const res = await askCompanion({
        question: q,
        history: nextTurns,
        context,
        externalNotes,
      })
      setTurns(prev => {
        const updated: CompanionTurn[] = [...prev, { role: 'assistant', content: res.answer, sources: res.sources }]
        saveLessonTurns(chatKey, updated)
        return updated
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : '请求失败，请检查后端服务。')
    } finally {
      setLoading(false)
    }
  }

  const runStudio = async (kind: 'flashcards' | 'quiz' | 'mindmap') => {
    setStudioLoading(true)
    setError('')
    try {
      const res = await generateStudioArtifact({ kind, context, externalNotes })
      setStudioResult(res)
    } catch (err) {
      setError(err instanceof Error ? err.message : '生成失败')
    } finally {
      setStudioLoading(false)
    }
  }

  const handleLocate = (src: CompanionSource) => {
    if (src.lessonId && onJumpLesson) {
      onJumpLesson(src.lessonId)
      setOpen(false)
    }
  }

  return (
    <>
      <button
        type="button"
        className="companion-fab"
        aria-label="打开 AI 学伴"
        onClick={() => setOpen(true)}
      >
        <MessageCircle size={18} />
        AI 学伴
      </button>

      {open && (
        <div className="companion-overlay" role="dialog" aria-modal="true" aria-label="AI 伴读学伴">
          <div className="companion-drawer">
            <div className="companion-head">
              <div className="companion-head-title">
                <strong>AI 伴读学伴</strong>
                <small>
                  {status.online && status.configured
                    ? `已连接 · 知识卡 ${status.knowledgeCards ?? 0} 张`
                    : '离线模式 · 仍可继续本地自学与实验'}
                </small>
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  type="button"
                  className="companion-icon-btn"
                  title="清空对话"
                  onClick={() => {
                    setTurns([])
                    saveLessonTurns(chatKey, [])
                    setError('')
                  }}
                >
                  <RotateCcw size={16} />
                </button>
                <button
                  type="button"
                  className="companion-icon-btn"
                  aria-label="关闭 AI 学伴"
                  onClick={() => setOpen(false)}
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            <div className="companion-context-bar">
              <span className="companion-pill">档位：{TIER_LABELS[context.tier].short}</span>
              {context.lessonTitle && <span className="companion-pill">当前：{context.lessonTitle}</span>}
              {context.lastWrongTag && (
                <span className="companion-pill">卡点：{CONIC_ERROR_TAGS[context.lastWrongTag].shortLabel}</span>
              )}
              {context.labSnapshot && <span className="companion-pill">已同步互动图参数</span>}
            </div>

            <div className="companion-tabs">
              <button type="button" aria-pressed={tab === 'chat'} onClick={() => setTab('chat')}>
                伴读答疑
              </button>
              <button type="button" aria-pressed={tab === 'studio'} onClick={() => setTab('studio')}>
                闪卡 / 小测 / 导图
              </button>
            </div>

            <div className="companion-body">
              {(!status.online || !status.configured) && (
                <div className="companion-status-note">
                  {status.online
                    ? '已连接本地伴读服务，但尚未配置 DEEPSEEK_API_KEY。配置 .env 并重启 ai-server 后即可开启实时 AI 答疑。'
                    : '未检测到 AI 伴读后端（/api/ai/status）。本项目在纯离线状态下仍保留完整互动实验、分层提示与换数练习。'}
                </div>
              )}

              <details className="companion-notes-box">
                <summary>可选：挂载我的讲义/笔记片段</summary>
                <textarea
                  value={noteText}
                  onChange={e => setNoteText(e.target.value)}
                  placeholder="粘贴你自己的课堂笔记、例题或错题步骤，AI 会区分「平台知识卡」与「个人资料」引用。"
                />
              </details>

              {error && <div className="companion-status-note">{error}</div>}

              {tab === 'chat' ? (
                <>
                  {turns.length === 0 && (
                    <div className="companion-quick-prompts">
                      {QUICK_PROMPTS.map(prompt => (
                        <button key={prompt} type="button" onClick={() => void send(prompt)}>
                          {prompt}
                        </button>
                      ))}
                    </div>
                  )}
                  {turns.map((turn, idx) => (
                    <div key={idx} className={`companion-turn ${turn.role}`}>
                      {turn.role === 'user' ? (
                        turn.content
                      ) : (
                        <>
                          <AssistantMarkdown
                            content={turn.content}
                            sources={turn.sources}
                            onLocate={handleLocate}
                            onFollowup={q => void send(q)}
                          />
                          {turn.sources && turn.sources.length > 0 && (
                            <div className="companion-sources">
                              {turn.sources.map(src => (
                                <button
                                  key={src.id}
                                  type="button"
                                  className="companion-cite-btn"
                                  onClick={() => handleLocate(src)}
                                >
                                  {src.kind === 'note' ? '个人' : '卡片'}·{src.id.replace(/^math-conic-/, '')}
                                </button>
                              ))}
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  ))}
                  {loading && <div className="companion-turn assistant">正在结合知识卡与当前图示思考…</div>}
                </>
              ) : (
                <>
                  <div className="companion-quick-prompts">
                    <button type="button" disabled={studioLoading} onClick={() => void runStudio('flashcards')}>
                      <Sparkles size={13} /> 生成记忆闪卡
                    </button>
                    <button type="button" disabled={studioLoading} onClick={() => void runStudio('quiz')}>
                      <Sparkles size={13} /> 生成随堂小测
                    </button>
                    <button type="button" disabled={studioLoading} onClick={() => void runStudio('mindmap')}>
                      <Sparkles size={13} /> 生成思维导图
                    </button>
                  </div>
                  {studioLoading && <div className="companion-turn assistant">正在根据知识卡生成学习工具…</div>}
                  {studioResult && (
                    <StudioWidgets
                      result={studioResult}
                      onAskNode={prompt => {
                        setTab('chat')
                        void send(prompt)
                      }}
                    />
                  )}
                </>
              )}
            </div>

            {tab === 'chat' && (
              <form
                className="companion-input-row"
                onSubmit={e => {
                  e.preventDefault()
                  void send(input)
                }}
              >
                <input
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  placeholder="问一个概念、一步推导，或让 AI 解释图中变化…"
                />
                <button type="submit" disabled={loading || !input.trim()}>
                  <Send size={15} />
                  发送
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  )
}
