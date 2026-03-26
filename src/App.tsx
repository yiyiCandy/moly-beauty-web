import { useEffect, useState } from 'react';
import { usePromptStore } from './stores/prompt-store';
import StyleSelector from './components/StyleSelector';
import ConfigPanel from './components/ConfigPanel';
import PromptOutput from './components/PromptOutput';
import HistoryPanel from './components/HistoryPanel';
import { Clock } from 'lucide-react';
import './index.css';

function App() {
  const { loadStyles, loadedStyles } = usePromptStore();
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    const loadStyleData = async () => {
      try {
        const styleIds = ['01', '02', '03', '04', '05', '06', '07', '08'];
        const styles = await Promise.all(
          styleIds.map(async (id) => {
            const response = await fetch(`/data/styles/${id}.json`);
            return response.json();
          })
        );
        loadStyles(styles);
      } catch (error) {
        console.error('Failed to load styles:', error);
      }
    };

    if (!loadedStyles) {
      loadStyleData();
    }
  }, [loadStyles, loadedStyles]);

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-primary)' }}>
      {/* App Layout: Left config + Right output */}
      <div
        className="app-layout"
        style={{
          display: 'flex',
          minHeight: '100vh',
        }}
      >
        {/* ── Left Panel ── */}
        <div
          className="left-panel"
          style={{
            width: '440px',
            flexShrink: 0,
            borderRight: '1px solid var(--border-subtle)',
            display: 'flex',
            flexDirection: 'column',
            maxHeight: '100vh',
            overflowY: 'auto',
          }}
        >
          {/* Brand Header */}
          <div style={{ padding: '28px 28px 0' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '10px',
                  background: 'var(--accent-gradient)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '18px',
                  fontWeight: 700,
                  color: '#0c0c0d',
                }}
              >
                M
              </div>
              <div>
                <h1 style={{
                  fontSize: '18px',
                  fontWeight: 700,
                  margin: 0,
                  color: 'var(--text-primary)',
                  letterSpacing: '-0.02em',
                }}>
                  moly-beauty
                </h1>
                <p style={{
                  fontSize: '12px',
                  margin: 0,
                  color: 'var(--text-tertiary)',
                }}>
                  写真 Prompt 生成器
                </p>
              </div>
            </div>
          </div>

          {/* Config Sections */}
          <div style={{ padding: '24px 28px', flex: 1, display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <StyleSelector />
            <ConfigPanel />
          </div>
        </div>

        {/* ── Right Panel ── */}
        <div
          className="right-panel"
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            maxHeight: '100vh',
            overflowY: 'auto',
            position: 'relative',
          }}
        >
          {/* Top Bar */}
          <div style={{
            padding: '20px 32px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-end',
            borderBottom: '1px solid var(--border-subtle)',
            flexShrink: 0,
          }}>
            <button
              className="btn-ghost"
              onClick={() => setDrawerOpen(true)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                fontSize: '13px',
                padding: '8px 16px',
              }}
            >
              <Clock size={15} />
              历史记录
            </button>
          </div>

          {/* Output Content */}
          <div style={{ flex: 1, padding: '32px' }}>
            <PromptOutput />
          </div>
        </div>
      </div>

      {/* History Drawer */}
      {drawerOpen && (
        <>
          <div className="drawer-overlay" onClick={() => setDrawerOpen(false)} />
          <div className="drawer-panel">
            <HistoryPanel onClose={() => setDrawerOpen(false)} />
          </div>
        </>
      )}
    </div>
  );
}

export default App;
