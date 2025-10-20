
import { useEffect, useState } from 'react';
import { getPublicEnv } from '../lib/env';
import { parseCSV } from '../lib/csv';

export default function Login() {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [tutors, setTutors] = useState([]);
  const [tutorName, setTutorName] = useState('');
  const [tutorMode, setTutorMode] = useState('select');

  useEffect(() => {
    (async () => {
      const env = await getPublicEnv();
      const tUrl = env.NEXT_PUBLIC_TUTORS_CSV_URL;
      if (tUrl) {
        try {
          const res = await fetch(tUrl + (tUrl.includes('?') ? '&' : '?') + 'cb=' + Date.now());
          const text = await res.text();
          const rows = parseCSV(text);
          const names = rows.map(r => (r.name || r.Name || r.tutor || r.Tutor || [r.firstName, r.lastName].filter(Boolean).join(' '))).filter(Boolean);
          names.sort((a,b)=>a.localeCompare(b));
          setTutors(names);
        } catch {}
      }
      const saved = localStorage.getItem('tutor_name');
      if (saved) setTutorName(saved);
    })();
  }, []);

  async function onSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password, tutorName }) });
      if (res.ok) {
        try { localStorage.setItem('tutor_name', tutorName || ''); } catch {}
        window.location.href = '/';
      } else {
        const data = await res.json().catch(() => ({}));
        setError(data.error || 'Login failed');
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="container" style={{ maxWidth: 520 }}>
      <div className="header" style={{ justifyContent: 'center' }}>
        <div className="brand">
          <img src="/logo.svg" alt="Logo" onError={(e)=>{e.currentTarget.src='/logo.png'}}/>
          <h1>Lesson Feedback</h1>
        </div>
      </div>
      <div className="card">
        <h3>Login</h3>
        <p className="small">Pick your tutor name and enter the password.</p>
        <form onSubmit={onSubmit}>
          <label>Tutor</label>
          {tutors.length > 0 && tutorMode==='select' ? (
            <div style={{display:'flex', gap:8}}>
              <select value={tutorName} onChange={e=>setTutorName(e.target.value)} required style={{flex:1}}>
                <option value="">Select your name…</option>
                {tutors.map(n => <option key={n} value={n}>{n}</option>)}
              </select>
              <button type="button" onClick={()=>setTutorMode('manual')}>Type</button>
            </div>
          ) : (
            <div style={{display:'flex', gap:8}}>
              <input value={tutorName} onChange={e=>setTutorName(e.target.value)} placeholder="Your full name" required />
              {tutors.length>0 && <button type="button" onClick={()=>setTutorMode('select')}>Pick</button>}
            </div>
          )}
          <div style={{height:8}}/>
          <label>Password</label>
          <input type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="••••••••" required />
          <div style={{ height: 8 }} />
          <button className="primary" disabled={loading}>{loading ? 'Checking…' : 'Login'}</button>
        </form>
        {error && <div className="error" style={{ marginTop: 10 }}>{error}</div>}
      </div>
    </div>
  );
}
