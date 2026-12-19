import {createRoot} from 'react-dom/client';
import App from './App.tsx';
/* Tokens oficiais SAP Theming Base Content (Horizon / Horizon Dark / Fiori 3) */
import './themes/sap_horizon.tokens.css';
import './themes/sap_horizon_dark.tokens.css';
import './themes/sap_fiori_3.tokens.css';
import './themes/sap-bridge.css';
import './index.css';

createRoot(document.getElementById('root')!).render(<App />);
