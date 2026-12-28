import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'An unexpected rendering error occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[MediChat UI ErrorBoundary]', error, info.componentStack);
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div
        style={{
          minHeight: '100dvh',
          display: 'grid',
          placeItems: 'center',
          padding: '24px',
          background: '#07050c',
          color: '#f2f2f5',
          fontFamily: 'ui-sans-serif, system-ui, -apple-system, sans-serif',
        }}
      >
        <div
          style={{
            maxWidth: '460px',
            width: '100%',
            borderRadius: '20px',
            border: '1px solid rgba(242,242,245,0.14)',
            background: 'rgba(42,35,56,0.52)',
            padding: '28px',
            textAlign: 'center',
          }}
        >
          <h1 style={{ fontSize: '20px', fontWeight: 650, margin: '0 0 10px' }}>
            MediChat ran into an issue
          </h1>
          <p
            style={{
              fontSize: '14px',
              lineHeight: 1.55,
              color: 'rgba(242,242,245,0.68)',
              margin: '0 0 20px',
            }}
          >
            {this.state.message}
          </p>
          <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => window.location.reload()}
              style={{
                padding: '10px 18px',
                borderRadius: '9999px',
                border: 'none',
                background: '#f2f2f5',
                color: '#07050c',
                fontSize: '13px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Reload app
            </button>
            <button
              type="button"
              onClick={() => {
                try {
                  localStorage.removeItem('medichat_conversations_v1');
                } catch {
                  // Ignore storage errors
                }
                window.location.reload();
              }}
              style={{
                padding: '10px 18px',
                borderRadius: '9999px',
                border: '1px solid rgba(242,242,245,0.2)',
                background: 'transparent',
                color: '#f2f2f5',
                fontSize: '13px',
                fontWeight: 500,
                cursor: 'pointer',
              }}
            >
              Reset local chats
            </button>
          </div>
        </div>
      </div>
    );
  }
}
