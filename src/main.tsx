import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import {
  applyAccentColor,
  applyThemeMode,
  getStoredAccentHex,
  getStoredThemeMode,
} from './utils/accentTheme';

const initialTheme = applyThemeMode(getStoredThemeMode());
applyAccentColor(getStoredAccentHex(initialTheme), initialTheme);

createRoot(document.getElementById('root')!).render(<App />);
