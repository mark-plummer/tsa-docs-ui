import { useCallback, useEffect, useRef, useState } from 'react';
import type { KeyboardEvent, MouseEvent as ReactMouseEvent } from 'react';
import { streamAgentResponse, sendFeedback } from './api';
import {
  ASSISTANT_NAME,
  ERROR_MESSAGES,
  LOADING_PHASES,
  LOADING_PHASE_DELAYS,
  PANEL_DEFAULT_WIDTH,
  PANEL_MAX_WIDTH,
  PANEL_MIN_WIDTH,
  TOOL_LABELS,
} from './constants';
import { formatDuration, formatTimestamp, stripDisclaimer, stripMarkdown } from './helpers';
import { currentRelease, starterQuestions } from './release';
import { loadState, saveState } from './storage';
import type { Message } from './types';
import { Icon } from './components/Icon';
import { Markdown } from './components/Markdown';
import { SparkleMark } from './components/SparkleMark';
import { Toast } from './components/Toast';

const QuoteGlyph = () => (
  <svg
    width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
  >
    <polyline points="9 17 4 12 9 7" /><path d="M20 18v-2a4 4 0 0 0-4-4H4" />
  </svg>
);

const MsgCopyButton = ({ text }: { text: string }) => {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>();
  useEffect(() => () => clearTimeout(timer.current), []);
  return (
    <button
      className={`fa-msg-copy-btn${copied ? ' fa-msg-copy-btn--copied' : ''}`}
      aria-label="Copy response"
      onClick={() => {
        navigator.clipboard?.writeText(stripMarkdown(stripDisclaimer(text))).catch(() => {});
        clearTimeout(timer.current);
        setCopied(true);
        timer.current = setTimeout(() => setCopied(false), 1500);
      }}
    >
      <Icon name={copied ? 'checkmark' : 'copy'} />
    </button>
  );
};

const stripQuote = (msg: Message) =>
  msg.quotedText ? msg.content.replace(`"${msg.quotedText}"\n\n`, '') : msg.content;

export const Assistant = () => {
  const [initial] = useState(loadState);
  const [isOpen, setIsOpen] = useState(initial.isOpen);
  const [isClosing, setIsClosing] = useState(false);
  const [messages, setMessages] = useState<Message[]>(initial.messages);
  const [quotedText, setQuotedText] = useState<string | null>(null);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [streamingText, setStreamingText] = useState('');
  const [toolSteps, setToolSteps] = useState<string[]>([]);
  const [loadingPhase, setLoadingPhase] = useState(0);
  const [feedbackGiven, setFeedbackGiven] = useState<Record<number, 'up' | 'down'>>({});
  const [showToast, setShowToast] = useState(false);
  const [toastExiting, setToastExiting] = useState(false);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editDraft, setEditDraft] = useState('');
  const [editQuote, setEditQuote] = useState<string | undefined>(undefined);
  const [panelWidth, setPanelWidth] = useState(PANEL_DEFAULT_WIDTH);
  const [showScrollDown, setShowScrollDown] = useState(false);
  const [release, setRelease] = useState<string | undefined>(() => currentRelease());

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const editRef = useRef<HTMLTextAreaElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const userScrolledRef = useRef(false);
  const phaseTimers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const toastTimer = useRef<ReturnType<typeof setTimeout>>();
  const toastExitTimer = useRef<ReturnType<typeof setTimeout>>();
  const copyTimers = useRef(new Map<HTMLElement, ReturnType<typeof setTimeout>>());
  const editOriginal = useRef('');

  // The conversation survives page navigation (full page loads) via sessionStorage.
  useEffect(() => saveState({ isOpen, messages }), [isOpen, messages]);

  const open = useCallback(() => {
    setIsClosing(false);
    setIsOpen(true);
    setRelease(currentRelease());
  }, []);

  const close = () => {
    setIsClosing(true);
    setTimeout(() => {
      setIsOpen(false);
      setIsClosing(false);
    }, 250);
  };

  // Latest open/closing state for the toggle listener below, which is registered once.
  const panelStateRef = useRef({ isOpen, isClosing });
  panelStateRef.current = { isOpen, isClosing };

  // Header "SpotLine AI" button / #ask-ai-input (triggers.ts) and select-to-ask (selection.ts).
  useEffect(() => {
    const onOpen = () => open();
    // Header button: close when the panel is open, open when it is not. Ignore clicks during the close animation.
    const onToggle = () => {
      const { isOpen: openNow, isClosing: closingNow } = panelStateRef.current;
      if (closingNow) return;
      if (openNow) close();
      else open();
    };
    const onAsk = (e: Event) => {
      const text = (e as CustomEvent<{ quotedText?: string }>).detail?.quotedText;
      if (text) setQuotedText(text);
      open();
    };
    window.addEventListener('spottercode-open', onOpen);
    window.addEventListener('spottercode-toggle', onToggle);
    window.addEventListener('spotter-code-ask', onAsk);
    return () => {
      window.removeEventListener('spottercode-open', onOpen);
      window.removeEventListener('spottercode-toggle', onToggle);
      window.removeEventListener('spotter-code-ask', onAsk);
    };
  }, [open]);

  // Auto-scroll while streaming unless the reader scrolled up.
  useEffect(() => {
    if (!userScrolledRef.current) messagesEndRef.current?.scrollIntoView?.({ behavior: 'smooth' });
  }, [messages, streamingText]);

  useEffect(() => {
    if (!isOpen) return;
    inputRef.current?.focus();
    if (messages.length > 0) {
      userScrolledRef.current = false;
      const t = setTimeout(() => {
        const el = messagesRef.current;
        if (el) el.scrollTop = el.scrollHeight;
      }, 280);
      return () => clearTimeout(t);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  useEffect(() => {
    if (quotedText) setTimeout(() => inputRef.current?.focus(), 100);
  }, [quotedText]);

  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }, [input]);

  useEffect(() => {
    const el = editRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }, [editDraft, editingIndex]);

  useEffect(() => {
    if (editingIndex !== null) {
      const el = editRef.current;
      el?.focus();
      el?.setSelectionRange(el.value.length, el.value.length);
    }
  }, [editingIndex]);

  useEffect(
    () => () => {
      abortRef.current?.abort();
      phaseTimers.current.forEach(clearTimeout);
      clearTimeout(toastTimer.current);
      clearTimeout(toastExitTimer.current);
    },
    [],
  );

  const onMessagesScroll = () => {
    const el = messagesRef.current;
    if (!el) return;
    const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight <= 80;
    setShowScrollDown(!atBottom);
    userScrolledRef.current = !atBottom;
  };

  const scrollToBottom = () => {
    userScrolledRef.current = false;
    messagesEndRef.current?.scrollIntoView?.({ behavior: 'smooth' });
    setShowScrollDown(false);
  };

  const onResizeMouseDown = (e: ReactMouseEvent) => {
    e.preventDefault();
    const startX = e.clientX;
    const startWidth = panelWidth;
    const onMove = (ev: MouseEvent) =>
      setPanelWidth(Math.min(PANEL_MAX_WIDTH, Math.max(PANEL_MIN_WIDTH, startWidth + startX - ev.clientX)));
    const onUp = () => {
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    document.body.style.cursor = 'ew-resize';
    document.body.style.userSelect = 'none';
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const hideToast = () => {
    setToastExiting(true);
    toastExitTimer.current = setTimeout(() => {
      setShowToast(false);
      setToastExiting(false);
    }, 250);
  };

  const giveFeedback = (idx: number, type: 'up' | 'down', message: Message) => {
    const unfill = feedbackGiven[idx] === type;
    setFeedbackGiven((prev) => {
      const next = { ...prev };
      if (unfill) delete next[idx];
      else next[idx] = type;
      return next;
    });
    if (unfill) return;
    clearTimeout(toastTimer.current);
    clearTimeout(toastExitTimer.current);
    setToastExiting(false);
    setShowToast(true);
    toastTimer.current = setTimeout(hideToast, 2500);
    // Best-effort: a failed submission must never disrupt the chat.
    if (message.traceId) sendFeedback(message.traceId, message.observationId, type).catch(() => {});
  };

  const sendMessage = async (text?: string, historyOverride?: Message[]) => {
    const messageText = (text ?? input).trim();
    if (!messageText || isLoading) return;

    let history: Message[];
    if (historyOverride) {
      history = historyOverride;
    } else {
      const fullText = quotedText ? `"${quotedText}"\n\n${messageText}` : messageText;
      history = [
        ...messages,
        { role: 'user', content: fullText, quotedText: quotedText ?? undefined, sentAt: Date.now() },
      ];
      setQuotedText(null);
    }

    setMessages(history);
    if (!text) setInput('');
    setIsLoading(true);
    setStreamingText('');
    setToolSteps([]);
    setLoadingPhase(0);
    userScrolledRef.current = false;
    phaseTimers.current.forEach(clearTimeout);
    phaseTimers.current = LOADING_PHASE_DELAYS.map((delay, idx) => setTimeout(() => setLoadingPhase(idx), delay));

    // Read at send time: the reader can switch versions between questions.
    const sendRelease = currentRelease();
    setRelease(sendRelease);

    const controller = new AbortController();
    abortRef.current = controller;
    const startTime = Date.now();
    let accumulated = '';
    let steps: string[] = [];
    let finalContent: string = ERROR_MESSAGES.DEFAULT;
    let aborted = false;
    let traceId: string | undefined;
    let observationId: string | undefined;

    try {
      for await (const event of streamAgentResponse(history, sendRelease, controller.signal)) {
        if (event.type === 'trace') {
          traceId = event.traceId;
          observationId = event.observationId ?? event.generationId;
        } else if (event.type === 'text') {
          accumulated += event.content;
          setStreamingText(accumulated);
        } else if (event.type === 'tool-start') {
          steps = [...steps, event.toolName];
          setToolSteps(steps);
        } else if (event.type === 'done') {
          break;
        } else if (event.type === 'error') {
          throw new Error(event.content);
        }
      }
      finalContent = accumulated || ERROR_MESSAGES.NO_RESPONSE;
    } catch (err: unknown) {
      if (err instanceof Error && err.name === 'AbortError') {
        aborted = true;
        finalContent = accumulated;
      } else if (accumulated) {
        // Stream broke part-way: keep what we have rather than replacing it with an error.
        finalContent = accumulated;
      }
    } finally {
      // Stop keeps the partial answer.
      if (!aborted || accumulated) {
        setMessages([
          ...history,
          {
            role: 'assistant',
            content: finalContent,
            toolSteps: steps.length > 0 ? steps : undefined,
            durationMs: Date.now() - startTime,
            traceId,
            observationId,
          },
        ]);
      }
      phaseTimers.current.forEach(clearTimeout);
      setStreamingText('');
      setLoadingPhase(0);
      setToolSteps([]);
      setIsLoading(false);
      abortRef.current = null;
    }
  };

  const handleReset = () => {
    abortRef.current?.abort();
    phaseTimers.current.forEach(clearTimeout);
    setMessages([]);
    setQuotedText(null);
    setInput('');
    setIsLoading(false);
    setStreamingText('');
    setToolSteps([]);
    setFeedbackGiven({});
    setEditingIndex(null);
    setEditDraft('');
  };

  const startEdit = (idx: number, msg: Message) => {
    const draft = stripQuote(msg);
    editOriginal.current = draft;
    setEditingIndex(idx);
    setEditQuote(msg.quotedText);
    setEditDraft(draft);
  };

  const cancelEdit = () => {
    setEditingIndex(null);
    setEditDraft('');
    setEditQuote(undefined);
  };

  const submitEdit = async (idx: number) => {
    const draft = editDraft.trim();
    if (!draft) return;
    const fullText = editQuote ? `"${editQuote}"\n\n${draft}` : draft;
    const updated: Message = { ...messages[idx], content: fullText, quotedText: editQuote, sentAt: Date.now() };
    const trimmed = [...messages.slice(0, idx), updated];
    cancelEdit();
    setFeedbackGiven({});
    await sendMessage(fullText, trimmed);
  };

  const onInputKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      sendMessage();
    }
  };

  // Copy button inside rendered code blocks (the markup comes from helpers.renderMarkdown).
  const onMessagesClick = (e: ReactMouseEvent<HTMLDivElement>) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('.fa-code-copy');
    if (!btn) return;
    navigator.clipboard?.writeText(decodeURIComponent(btn.dataset.code ?? '')).catch(() => {});
    clearTimeout(copyTimers.current.get(btn));
    btn.textContent = 'Copied!';
    btn.classList.add('fa-code-copy--copied');
    btn.classList.remove('fa-code-copy--fading');
    const t = setTimeout(() => {
      btn.classList.add('fa-code-copy--fading');
      copyTimers.current.set(
        btn,
        setTimeout(() => {
          btn.textContent = 'Copy';
          btn.classList.remove('fa-code-copy--copied', 'fa-code-copy--fading');
          copyTimers.current.delete(btn);
        }, 300),
      );
    }, 1500);
    copyTimers.current.set(btn, t);
  };

  const isLanding = messages.length === 0 && !isLoading;
  const lastUserIdx = messages.reduce((acc, m, i) => (m.role === 'user' ? i : acc), -1);
  const starters = starterQuestions(release);
  const latestTool = toolSteps.length ? TOOL_LABELS[toolSteps[toolSteps.length - 1]] : undefined;

  return (
    <>
      {(isOpen || isClosing) && (
        <div
          className={`floating-assistant__panel${isClosing ? ' closing' : ''}${isLanding ? '' : ' floating-assistant__panel--conversation'}`}
          style={{ width: panelWidth }}
          role="dialog"
          aria-label={`${ASSISTANT_NAME} assistant`}
        >
          <div className="floating-assistant__resize-handle" onMouseDown={onResizeMouseDown} />
          <div className="floating-assistant__header">
            <div className="floating-assistant__title-group">
              <span className="floating-assistant__title">{ASSISTANT_NAME}</span>
              <span className="floating-assistant__beta-badge">Beta</span>
            </div>
            <button className="floating-assistant__close-btn" onClick={close} aria-label="Close assistant">
              <Icon name="cross" size={16} />
            </button>
          </div>

          <div
            className="floating-assistant__messages"
            ref={messagesRef}
            onScroll={onMessagesScroll}
            onClick={onMessagesClick}
          >
            {isLanding ? (
              <div className="floating-assistant__landing">
                <div className="floating-assistant__landing-intro">
                  <div className="floating-assistant__landing-title">
                    Hey, I&apos;m <span>{ASSISTANT_NAME}</span>.<br />
                    How can I help?
                  </div>
                  <div className="floating-assistant__suggestions">
                    {starters.map((q, i) => (
                      <button
                        key={q}
                        className="floating-assistant__suggestion"
                        style={{ animationDelay: `${i * 60}ms` }}
                        onClick={() => sendMessage(q)}
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <>
                {messages.map((msg, i) => (
                  <div key={i} className={`floating-assistant__message floating-assistant__message--${msg.role}`}>
                    {msg.role === 'user' ? (
                      <div className="floating-assistant__user-message-wrap">
                        <div className={`floating-assistant__user-bubble${editingIndex === i ? ' floating-assistant__user-bubble--editing' : ''}`}>
                          {editingIndex === i
                            ? editQuote && (
                              <div className="floating-assistant__quote-chip floating-assistant__quote-chip--message">
                                <QuoteGlyph />
                                <span className="floating-assistant__quote-text">{editQuote}</span>
                                <button className="floating-assistant__quote-dismiss" onClick={() => setEditQuote(undefined)} aria-label="Remove quote">
                                  <Icon name="cross" size={10} />
                                </button>
                              </div>
                            )
                            : msg.quotedText && (
                              <div className="floating-assistant__quote-chip floating-assistant__quote-chip--message">
                                <QuoteGlyph />
                                <span className="floating-assistant__quote-text">{msg.quotedText}</span>
                              </div>
                            )}
                          {editingIndex === i ? (
                            <textarea
                              ref={editRef}
                              className="floating-assistant__edit-input"
                              value={editDraft}
                              rows={1}
                              aria-label="Edit message"
                              onChange={(e) => setEditDraft(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                                  e.preventDefault();
                                  submitEdit(i);
                                }
                                if (e.key === 'Escape') cancelEdit();
                              }}
                            />
                          ) : (
                            stripQuote(msg)
                          )}
                        </div>
                        <div className="floating-assistant__user-meta">
                          {msg.sentAt && editingIndex !== i && (
                            <span className="floating-assistant__timestamp">{formatTimestamp(msg.sentAt)}</span>
                          )}
                          {editingIndex === i ? (
                            <>
                              <button className="floating-assistant__edit-action-btn" onClick={cancelEdit} aria-label="Cancel edit">
                                <Icon name="cross" size={14} />
                              </button>
                              <button
                                className="floating-assistant__edit-action-btn floating-assistant__edit-action-btn--send"
                                onClick={() => submitEdit(i)}
                                aria-label="Send edit"
                                disabled={editDraft === editOriginal.current && editQuote === msg.quotedText}
                              >
                                <Icon name="arrow-up" size={14} />
                              </button>
                            </>
                          ) : (
                            i === lastUserIdx && !isLoading && (
                              <button
                                className="floating-assistant__edit-action-btn floating-assistant__edit-action-btn--edit"
                                onClick={() => startEdit(i, msg)}
                                aria-label="Edit message"
                              >
                                <Icon name="pencil" size={14} />
                              </button>
                            )
                          )}
                        </div>
                      </div>
                    ) : (
                      <div className="floating-assistant__assistant-block">
                        <div className="floating-assistant__avatar-icon"><SparkleMark /></div>
                        {msg.durationMs !== undefined && (
                          <div className="floating-assistant__gen-summary-header">
                            <span>Work done in {formatDuration(msg.durationMs)}</span>
                          </div>
                        )}
                        <Markdown text={msg.content} />
                        <div className="floating-assistant__feedback">
                          <button
                            className={`fa-feedback-btn${feedbackGiven[i] === 'up' ? ' fa-feedback-btn--active' : ''}`}
                            aria-label="Thumbs up"
                            aria-pressed={feedbackGiven[i] === 'up'}
                            onClick={() => giveFeedback(i, 'up', msg)}
                          >
                            <Icon name={feedbackGiven[i] === 'up' ? 'thumb-up-undo' : 'thumb-up'} />
                          </button>
                          <button
                            className={`fa-feedback-btn${feedbackGiven[i] === 'down' ? ' fa-feedback-btn--active' : ''}`}
                            aria-label="Thumbs down"
                            aria-pressed={feedbackGiven[i] === 'down'}
                            onClick={() => giveFeedback(i, 'down', msg)}
                          >
                            <Icon name={feedbackGiven[i] === 'down' ? 'thumb-down-undo' : 'thumb-down'} />
                          </button>
                          <MsgCopyButton text={msg.content} />
                        </div>
                      </div>
                    )}
                  </div>
                ))}

                {isLoading && (
                  <div className="floating-assistant__message floating-assistant__message--assistant">
                    <div className="floating-assistant__assistant-block">
                      <div className="floating-assistant__avatar-icon"><SparkleMark /></div>
                      {streamingText ? (
                        <Markdown text={streamingText} />
                      ) : (
                        <div className="floating-assistant__loading-status">
                          <span className="fa-spinner" aria-hidden="true" />
                          <span key={latestTool ?? loadingPhase} className="floating-assistant__loading-phase">
                            {latestTool ? `${latestTool}...` : LOADING_PHASES[loadingPhase]}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </>
            )}
            <div ref={messagesEndRef} />
          </div>

          {!isLanding && (
            <div className={`floating-assistant__messages-fade${showScrollDown ? ' floating-assistant__messages-fade--visible' : ''}`}>
              {showScrollDown && (
                <button className="floating-assistant__scroll-down" aria-label="Scroll to bottom" onClick={scrollToBottom}>
                  <Icon name="chevron-down" />
                </button>
              )}
            </div>
          )}

          <div className="floating-assistant__input-row">
            <div className="floating-assistant__input-wrapper">
              {quotedText && (
                <div className="floating-assistant__quote-chip">
                  <QuoteGlyph />
                  <span className="floating-assistant__quote-text">{quotedText}</span>
                  <button className="floating-assistant__quote-dismiss" aria-label="Remove quote" onClick={() => setQuotedText(null)}>
                    <Icon name="cross" size={10} />
                  </button>
                </div>
              )}
              <textarea
                ref={inputRef}
                className="floating-assistant__input"
                placeholder="Ask me anything about ThoughtSpot..."
                aria-label="Ask a question"
                value={input}
                rows={1}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={onInputKeyDown}
                onFocus={() => editingIndex !== null && cancelEdit()}
              />
              <div className="floating-assistant__input-buttons">
                <button
                  className="floating-assistant__reset-input"
                  onClick={handleReset}
                  aria-label="Reset conversation"
                  disabled={messages.length === 0 && !input.trim() && !quotedText}
                >
                  <Icon name="reset" />
                </button>
                {isLoading ? (
                  <button className="floating-assistant__stop" onClick={() => abortRef.current?.abort()} aria-label="Stop generation">
                    <Icon name="stop-square" />
                  </button>
                ) : (
                  <button className="floating-assistant__send" onClick={() => sendMessage()} disabled={!input.trim()} aria-label="Send">
                    <Icon name="arrow-up" />
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="floating-assistant__footer">
            You are interacting with an AI system. Responses should be reviewed.
          </div>
        </div>
      )}

      {showToast && <Toast message="Thank you for submitting feedback." exiting={toastExiting} onClose={hideToast} />}
    </>
  );
};
