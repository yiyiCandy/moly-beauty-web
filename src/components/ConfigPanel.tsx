import { usePromptStore } from '../stores/prompt-store';

export default function ConfigPanel() {
  const {
    styles,
    selectedStyleId,
    selectedLookId,
    selectedSceneId,
    selectedPropIds,
    N,
    ratio,
    setLook,
    setScene,
    toggleProp,
    setN,
    setRatio,
    generate
  } = usePromptStore();

  const selectedStyle = styles.find(s => s.id === selectedStyleId);

  if (!selectedStyle) {
    return (
      <div style={{
        padding: '32px 0',
        textAlign: 'center',
        color: 'var(--text-tertiary)',
        fontSize: '13px',
      }}>
        ← 先选择一种风格
      </div>
    );
  }

  const canGenerate = selectedLookId !== null && selectedSceneId !== null;
  const ratioOptions = [
    { value: '3:4', label: '3:4', desc: '竖版' },
    { value: '4:3', label: '4:3', desc: '横版' },
    { value: '1:1', label: '1:1', desc: '方形' },
    { value: '16:9', label: '16:9', desc: '宽屏' },
  ];

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Step 2: Configuration */}
      <div className="section-header">
        <span className="section-step">02</span>
        <div>
          <div className="section-title">配置参数</div>
          <div className="section-subtitle">选择穿搭、场景和道具</div>
        </div>
      </div>

      {/* Look */}
      <div>
        <label style={{
          display: 'block',
          fontSize: '13px',
          fontWeight: 500,
          color: 'var(--text-secondary)',
          marginBottom: '8px',
        }}>
          穿搭 Look
        </label>
        <select
          value={selectedLookId || ''}
          onChange={(e) => setLook(Number(e.target.value))}
          className="input-dark"
          style={{ appearance: 'none' }}
        >
          <option value="">选择穿搭...</option>
          {selectedStyle.looks.map((lk) => (
            <option key={lk.id} value={lk.id}>{lk.name}</option>
          ))}
        </select>
      </div>

      {/* Scene */}
      <div>
        <label style={{
          display: 'block',
          fontSize: '13px',
          fontWeight: 500,
          color: 'var(--text-secondary)',
          marginBottom: '8px',
        }}>
          场景 Scene
        </label>
        <select
          value={selectedSceneId || ''}
          onChange={(e) => setScene(Number(e.target.value))}
          className="input-dark"
          style={{ appearance: 'none' }}
        >
          <option value="">选择场景...</option>
          {selectedStyle.scenes.map((sc) => (
            <option key={sc.id} value={sc.id}>
              {sc.visualMode === 'snapshot' ? `📸 ${sc.name}` : sc.name}
            </option>
          ))}
        </select>
      </div>

      {/* Props as Toggle Chips */}
      <div>
        <label style={{
          display: 'block',
          fontSize: '13px',
          fontWeight: 500,
          color: 'var(--text-secondary)',
          marginBottom: '10px',
        }}>
          道具 Props
          <span style={{ color: 'var(--text-tertiary)', fontWeight: 400, marginLeft: '6px' }}>
            可选
          </span>
        </label>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          {selectedStyle.props.map((prop) => {
            const isActive = selectedPropIds.includes(prop.id);
            return (
              <button
                key={prop.id}
                onClick={() => toggleProp(prop.id)}
                className={`toggle-chip ${isActive ? 'active' : ''}`}
              >
                {isActive && <span style={{ marginRight: '4px' }}>✓</span>}
                {prop.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Parameters Row */}
      <div style={{ display: 'flex', gap: '12px' }}>
        {/* N */}
        <div style={{ flex: 1 }}>
          <label style={{
            display: 'block',
            fontSize: '13px',
            fontWeight: 500,
            color: 'var(--text-secondary)',
            marginBottom: '8px',
          }}>
            镜头数 N
          </label>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <button
              className="btn-ghost"
              onClick={() => setN(Math.max(3, N - 1))}
              style={{ padding: '6px 12px', fontSize: '16px', lineHeight: 1 }}
            >
              −
            </button>
            <span style={{
              fontSize: '18px',
              fontWeight: 600,
              color: 'var(--text-primary)',
              minWidth: '28px',
              textAlign: 'center',
            }}>
              {N}
            </span>
            <button
              className="btn-ghost"
              onClick={() => setN(Math.min(10, N + 1))}
              style={{ padding: '6px 12px', fontSize: '16px', lineHeight: 1 }}
            >
              +
            </button>
          </div>
        </div>

        {/* Ratio as button group */}
        <div style={{ flex: 2 }}>
          <label style={{
            display: 'block',
            fontSize: '13px',
            fontWeight: 500,
            color: 'var(--text-secondary)',
            marginBottom: '8px',
          }}>
            画幅比例
          </label>
          <div style={{ display: 'flex', gap: '4px' }}>
            {ratioOptions.map(opt => (
              <button
                key={opt.value}
                onClick={() => setRatio(opt.value)}
                style={{
                  flex: 1,
                  padding: '7px 4px',
                  borderRadius: 'var(--radius-sm)',
                  border: ratio === opt.value
                    ? '1px solid var(--border-accent)'
                    : '1px solid var(--border-subtle)',
                  background: ratio === opt.value
                    ? 'rgba(232, 168, 124, 0.1)'
                    : 'var(--bg-input)',
                  color: ratio === opt.value
                    ? 'var(--text-accent)'
                    : 'var(--text-secondary)',
                  fontSize: '12px',
                  fontWeight: 500,
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                }}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Generate Button */}
      <div className="section-header" style={{ marginBottom: '8px' }}>
        <span className="section-step">03</span>
        <div className="section-title">生成</div>
      </div>
      <button
        onClick={generate}
        disabled={!canGenerate}
        className="btn-accent"
        style={{
          width: '100%',
          fontSize: '15px',
          padding: '14px',
          letterSpacing: '0.03em',
        }}
      >
        {canGenerate ? '✦  生成 Prompt' : '请先选择穿搭和场景'}
      </button>
    </div>
  );
}
