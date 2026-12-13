import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import './iso/iso.css';
import './iso/civic.css';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';

function Root() {
  return (
    <StrictMode>
      <ErrorBoundary>
        <App />
      </ErrorBoundary>
    </StrictMode>
  );
}

createRoot(document.getElementById('root')!).render(<Root />);

// Hide images from outside hosts that cannot load here, instead of showing broken-image text.
document.addEventListener('error', (e) => {
  const t = e.target as HTMLElement;
  if (t && t.tagName === 'IMG') t.style.visibility = 'hidden';
}, true);
