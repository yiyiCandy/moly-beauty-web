import { useState, useCallback } from 'react';
import { usePromptStore } from '../stores/prompt-store';
import { Copy, Heart, ChevronDown, ChevronUp } from 'lucide-react';

function Toast({ message, onDone }: { message: string; onDone: () => void }) {
  const [closing, setClosing] = useState(false);

  useState(() => {
    const timer = setTimeout(() => {
      setClosing(true);
      setTimeout(onDone, 300);
    }, 2000);
    return () => clearTimeout(timer);
  });

  return (
    <div className={`toast ${closing ? 'closing' : ''}`}>
      {message}
    </div>
  );
}

export default function PromptOutput() {
  const { currentPrompt, toggleFavorite, favorites } = usePromptStore();
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [outlineOpen, setOutlineOpen] = useState(true);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
  }, []);

  if (!currentPrompt) {
    return (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          height: '100%',
          minHeight: '400px',
          gap: '16px',
        }}
      >
        <div
          style={{
            width: '64px',
            height: '64px',
            borderRadius: '20px',
            background: 'var(--bg-card)',
            border: '1px solid var(--border-subtle)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '28px',
          }}
        >
          ✦
        </div>
        <p style={{
          color: 'var(--text-tertiary)',
          fontSize: '14px',
          textAlign: 'center',
          lineHeight: 1.6,
        }}>
          在左侧配置参数后<br />
          点击「生成 Prompt」
        </p>
      </div>
    );
  }

  const isFavorited = favorites.some(f => f.id === (currentPrompt as any).id);

  const copyToClipboard = () => {
    navigator.clipboard.writeText(currentPrompt.promptPack);
    showToast('✓ 已复制到剪贴板');
  };

  const charPct = Math.min((currentPrompt.charCount / 1500) * 100, 100);
  const charColor =
    currentPrompt.charCount <= 1200 ? '#4ade80'
    : currentPrompt.charCount <= 1500 ? '#facc15'
    : '#ef4444';

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* ── Outline Card ── */}
      <div className="glass-card" style={{ padding: '24px' }}>
        <button
          onClick={() => setOutlineOpen(!outlineOpen)}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            width: '100%',
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            color: 'var(--text-primary)',
            padding: 0,
          }}
        >
          <h2 style={{
            fontSize: '16px',
            fontWeight: 600,
            margin: 0,
            letterSpacing: '-0.01em',
          }}>
            拍摄大纲
          </h2>
          {outlineOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
        </button>

        {outlineOpen && (
          <div
            className="animate-fade-in"
            style={{
              marginTop: '16px',
              display: 'flex',
              flexDirection: 'column',
              gap: '14px',
            }}
          >
            {[
              { label: '妆造', value: currentPrompt.outline.look },
              { label: '场景', value: currentPrompt.outline.scene },
              { label: '演绎', value: currentPrompt.outline.performanceCore },
            ].map(item => (
              <div key={item.label}>
                <span style={{
                  fontSize: '11px',
                  fontWeight: 600,
                  textTransform: 'uppercase',
                  letterSpacing: '0.06em',
                  color: 'var(--text-accent)',
                  display: 'block',
                  marginBottom: '4px',
                }}>
                  {item.label}
                </span>
                <p style={{
                  margin: 0,
                  fontSize: '13px',
                  color: 'var(--text-secondary)',
                  lineHeight: 1.5,
                }}>
                  {item.value}
                </p>
              </div>
            ))}

            {/* Shots */}
            <div>
              <span style={{
                fontSize: '11px',
                fontWeight: 600,
                letterSpacing: '0.06em',
                color: 'var(--text-accent)',
                display: 'block',
                marginBottom: '8px',
              }}>
                镜头清单
              </span>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {currentPrompt.outline.shots.map((shot, i) => (
                  <div
                    key={i}
                    style={{
                      display: 'flex',
                      gap: '10px',
                      alignItems: 'flex-start',
                      fontSize: '13px',
                      color: 'var(--text-secondary)',
                      lineHeight: 1.5,
                    }}
                  >
                    <span
                      style={{
                        flexShrink: 0,
                        width: '22px',
                        height: '22px',
                        borderRadius: '6px',
                        background: 'rgba(232, 168, 124, 0.12)',
                        color: 'var(--text-accent)',
                        fontSize: '11px',
                        fontWeight: 600,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {i + 1}
                    </span>
                    <span>{shot.replace(/^\d+\.\s*/, '')}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ── Prompt Pack Card ── */}
      <div className="glass-card" style={{ padding: '24px' }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '16px',
        }}>
          <h2 style={{
            fontSize: '16px',
            fontWeight: 600,
            margin: 0,
            letterSpacing: '-0.01em',
          }}>
            Prompt Pack
          </h2>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{
              fontSize: '12px',
              fontWeight: 500,
              color: charColor,
            }}>
              {currentPrompt.charCount} / 1500
            </span>
            {currentPrompt.compressed && (
              <span style={{
                fontSize: '10px',
                padding: '2px 8px',
                borderRadius: '999px',
                background: 'rgba(250, 204, 21, 0.12)',
                color: '#facc15',
                fontWeight: 500,
              }}>
                已压缩
              </span>
            )}
          </div>
        </div>

        {/* Char progress bar */}
        <div className="char-progress">
          <div
            className="char-progress-bar"
            style={{
              width: `${charPct}%`,
              background: charColor,
            }}
          />
        </div>

        {/* Code output */}
        <div className="code-output" style={{ marginTop: '16px', minHeight: '240px', maxHeight: '400px', overflowY: 'auto' }}>
          {currentPrompt.promptPack}
        </div>

        {/* Action buttons */}
        <div style={{ display: 'flex', gap: '10px', marginTop: '16px' }}>
          <button
            onClick={copyToClipboard}
            className="btn-accent"
            style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
          >
            <Copy size={15} />
            复制 Prompt
          </button>
          <button
            onClick={() => {
              toggleFavorite(currentPrompt as any);
              showToast(isFavorited ? '已取消收藏' : '✓ 已收藏');
            }}
            className="btn-ghost"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              color: isFavorited ? '#ef4444' : 'var(--text-secondary)',
              borderColor: isFavorited ? 'rgba(239, 68, 68, 0.3)' : undefined,
            }}
          >
            <Heart size={15} fill={isFavorited ? '#ef4444' : 'none'} />
            {isFavorited ? '已收藏' : '收藏'}
          </button>
        </div>

        {/* Compression steps */}
        {currentPrompt.compressionSteps && currentPrompt.compressionSteps.length > 0 && (
          <div style={{
            marginTop: '16px',
            padding: '14px',
            borderRadius: 'var(--radius-sm)',
            background: 'rgba(250, 204, 21, 0.06)',
            border: '1px solid rgba(250, 204, 21, 0.12)',
          }}>
            <p style={{
              fontSize: '12px',
              fontWeight: 600,
              color: '#facc15',
              marginBottom: '8px',
              margin: '0 0 8px',
            }}>
              压缩步骤
            </p>
            <ul style={{ margin: 0, padding: 0, listStyle: 'none' }}>
              {currentPrompt.compressionSteps.map((step, i) => (
                <li key={i} style={{
                  fontSize: '11px',
                  color: 'rgba(250, 204, 21, 0.7)',
                  lineHeight: 1.6,
                }}>
                  • {step}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Toast */}
      {toastMsg && <Toast message={toastMsg} onDone={() => setToastMsg(null)} />}
    </div>
  );
}
