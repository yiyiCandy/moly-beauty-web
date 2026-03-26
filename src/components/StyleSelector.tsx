import { usePromptStore } from '../stores/prompt-store';

export default function StyleSelector() {
  const { styles, selectedStyleId, setStyle } = usePromptStore();

  return (
    <div>
      <div className="section-header">
        <span className="section-step">01</span>
        <div>
          <div className="section-title">选择风格</div>
          <div className="section-subtitle">选择一种写真风格开始</div>
        </div>
      </div>

      {styles.length === 0 ? (
        <div
          style={{
            padding: '24px',
            textAlign: 'center',
            color: 'var(--text-tertiary)',
            fontSize: '13px',
          }}
        >
          <div
            style={{
              width: '32px',
              height: '32px',
              borderRadius: '50%',
              border: '2px solid var(--border-subtle)',
              borderTopColor: 'var(--text-accent)',
              animation: 'spin 1s linear infinite',
              margin: '0 auto 12px',
            }}
          />
          加载风格中...
          <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
          {styles.map((style, i) => {
            const isSelected = selectedStyleId === style.id;
            return (
              <button
                key={style.id}
                onClick={() => setStyle(style.id)}
                className="glass-card"
                style={{
                  padding: '14px',
                  cursor: 'pointer',
                  textAlign: 'left',
                  border: isSelected
                    ? '1px solid var(--border-accent)'
                    : '1px solid var(--border-subtle)',
                  background: isSelected
                    ? 'rgba(232, 168, 124, 0.08)'
                    : 'var(--bg-card)',
                  boxShadow: isSelected ? 'var(--shadow-glow)' : 'none',
                  transform: isSelected ? 'scale(1.02)' : 'scale(1)',
                  transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
                  animation: `fadeIn 0.3s cubic-bezier(0.4, 0, 0.2, 1) ${i * 0.04}s both`,
                }}
              >
                <div
                  style={{
                    fontSize: '13px',
                    fontWeight: 600,
                    color: isSelected ? 'var(--text-accent)' : 'var(--text-primary)',
                    marginBottom: '4px',
                    lineHeight: 1.4,
                  }}
                >
                  {style.name}
                </div>
                <div
                  style={{
                    fontSize: '11px',
                    color: 'var(--text-tertiary)',
                    lineHeight: 1.4,
                    display: '-webkit-box',
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden',
                  }}
                >
                  {style.description}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
