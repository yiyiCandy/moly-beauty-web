import { useState } from 'react';
import { usePromptStore } from '../stores/prompt-store';
import { X, Heart } from 'lucide-react';

interface HistoryPanelProps {
  onClose: () => void;
}

export default function HistoryPanel({ onClose }: HistoryPanelProps) {
  const { history, favorites, loadFromHistory, toggleFavorite } = usePromptStore();
  const [activeTab, setActiveTab] = useState<'history' | 'favorites'>('history');

  const items = activeTab === 'history' ? history : favorites;

  const formatTimestamp = (timestamp: number) => {
    const date = new Date(timestamp);
    return date.toLocaleString('zh-CN', {
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <>
      {/* Header */}
      <div style={{
        padding: '20px 24px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderBottom: '1px solid var(--border-subtle)',
        flexShrink: 0,
      }}>
        <h2 style={{
          fontSize: '16px',
          fontWeight: 600,
          margin: 0,
          color: 'var(--text-primary)',
        }}>
          历史 & 收藏
        </h2>
        <button
          onClick={onClose}
          style={{
            background: 'var(--bg-card)',
            border: '1px solid var(--border-subtle)',
            borderRadius: '8px',
            width: '32px',
            height: '32px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            color: 'var(--text-secondary)',
            transition: 'all 0.2s ease',
          }}
        >
          <X size={16} />
        </button>
      </div>

      {/* Pill Tabs */}
      <div style={{
        padding: '16px 24px',
        display: 'flex',
        gap: '4px',
        borderBottom: '1px solid var(--border-subtle)',
        flexShrink: 0,
      }}>
        {(['history', 'favorites'] as const).map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            style={{
              flex: 1,
              padding: '8px 16px',
              borderRadius: '999px',
              border: 'none',
              fontSize: '13px',
              fontWeight: 500,
              cursor: 'pointer',
              transition: 'all 0.25s ease',
              background: activeTab === tab ? 'rgba(232, 168, 124, 0.12)' : 'transparent',
              color: activeTab === tab ? 'var(--text-accent)' : 'var(--text-tertiary)',
            }}
          >
            {tab === 'history' ? '历史记录' : `收藏 (${favorites.length})`}
          </button>
        ))}
      </div>

      {/* Items */}
      <div style={{
        flex: 1,
        overflowY: 'auto',
        padding: '16px 24px',
      }}>
        {items.length === 0 ? (
          <div style={{
            textAlign: 'center',
            padding: '48px 0',
            color: 'var(--text-tertiary)',
            fontSize: '13px',
          }}>
            {activeTab === 'history' ? '暂无历史记录' : '暂无收藏'}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {items.map((item, i) => {
              const isFav = favorites.some(f => f.id === item.id);
              return (
                <div
                  key={item.id}
                  onClick={() => {
                    loadFromHistory(item);
                    onClose();
                  }}
                  className="glass-card"
                  style={{
                    padding: '14px 16px',
                    cursor: 'pointer',
                    animation: `fadeIn 0.3s ease ${i * 0.04}s both`,
                  }}
                >
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: '8px',
                  }}>
                    <span style={{
                      fontSize: '11px',
                      color: 'var(--text-tertiary)',
                    }}>
                      {formatTimestamp(item.timestamp)}
                    </span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleFavorite(item);
                      }}
                      style={{
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        padding: '2px',
                        color: isFav ? '#ef4444' : 'var(--text-tertiary)',
                        transition: 'color 0.2s ease',
                      }}
                    >
                      <Heart size={14} fill={isFav ? '#ef4444' : 'none'} />
                    </button>
                  </div>
                  <div style={{
                    fontSize: '13px',
                    fontWeight: 600,
                    color: 'var(--text-primary)',
                    marginBottom: '4px',
                  }}>
                    N={item.config.N} · {item.config.ratio}
                  </div>
                  <div style={{
                    fontSize: '11px',
                    color: 'var(--text-tertiary)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                  }}>
                    <span>{item.charCount} 字符</span>
                    {item.compressed && (
                      <span style={{
                        fontSize: '10px',
                        padding: '1px 6px',
                        borderRadius: '999px',
                        background: 'rgba(250, 204, 21, 0.1)',
                        color: 'rgba(250, 204, 21, 0.8)',
                      }}>
                        压缩
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}
