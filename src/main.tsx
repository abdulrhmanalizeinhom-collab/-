import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { AppErrorBoundary } from './components/AppErrorBoundary.tsx';
import './index.css';

// Prevent noisy uncaught network/offline promise rejections from interrupting the user experience
if (typeof window !== 'undefined') {
  window.addEventListener('unhandledrejection', (event) => {
    const msg = String((event.reason as { message?: string } | undefined)?.message ?? event.reason ?? '');
    if (
      msg.includes('network-request-failed') ||
      msg.includes('client is offline') ||
      msg.includes('Failed to fetch') ||
      msg.includes('AbortError')
    ) {
      event.preventDefault();
    }
  });
}

const rootEl = document.getElementById('root');
if (rootEl) {
  createRoot(rootEl).render(
    <AppErrorBoundary>
      <App />
    </AppErrorBoundary>
  );
}
