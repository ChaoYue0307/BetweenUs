import './styles.css';
import { api } from '@appdeploy/client';
import './questions.js';
import './cases.js';
import './notes.js';
import './logic.js';
import './publicity.js';
import './app.js';

Object.assign(window, {
  askCloud: async (fields: Record<string, string>) => {
    const { data } = await api.post('/api/reflect', fields, { timeout: 26000 });
    return (data as { answer: string }).answer;
  },
});
