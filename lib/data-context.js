
import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { parseCSV, mapContacts, mapCurriculum, mapTutors } from './csv';
import { getPublicEnv } from './env';

const DataContext = createContext(null);

export function DataProvider({ children }) {
  const [contacts, setContacts] = useState([]);
  const [curriculum, setCurriculum] = useState([]);
  const [tutors, setTutors] = useState([]);
  const [tutorName, setTutorName] = useState('');
  const [contactPhone, setContactPhone] = useState('0401 051 838');

  const [contactsUrl, setContactsUrl] = useState('');
  const [curriculumUrl, setCurriculumUrl] = useState('');
  const [tutorsUrl, setTutorsUrl] = useState('');

  const [refreshMs, setRefreshMs] = useState(0);
  const [info, setInfo] = useState('');
  const [loading, setLoading] = useState({ contacts: true, curriculum: true, tutors: false });
  const [sentLog, setSentLog] = useState([]);

  const lastContactsJson = useRef('');
  const lastCurriculumJson = useRef('');
  const lastTutorsJson = useRef('');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const env = await getPublicEnv();
      let cUrl = env.NEXT_PUBLIC_CONTACTS_CSV_URL || '';
      let kUrl = env.NEXT_PUBLIC_CURRICULUM_CSV_URL || '';
      let tUrl = env.NEXT_PUBLIC_TUTORS_CSV_URL || '';
      let phone = env.NEXT_PUBLIC_CONTACT_PHONE || '0401 051 838';

      if (typeof window !== 'undefined') {
        const remembered = localStorage.getItem('contacts_csv_url');
        if (remembered) cUrl = remembered;
        const storedTutor = localStorage.getItem('tutor_name');
        if (storedTutor) setTutorName(storedTutor);
        const persistedLog = localStorage.getItem('sent_log');
        if (persistedLog) { try { setSentLog(JSON.parse(persistedLog)); } catch {} }
      }

      setContactsUrl(cUrl);
      setCurriculumUrl(kUrl);
      setTutorsUrl(tUrl);
      setContactPhone(phone);
      setRefreshMs(parseInt(env.NEXT_PUBLIC_SHEET_REFRESH_MS || '0', 10) || 0);

      await Promise.all([
        loadContacts(cUrl, cancelled),
        loadCurriculum(kUrl, cancelled),
        tUrl ? loadTutors(tUrl, cancelled) : Promise.resolve(),
      ]);

      if (!cancelled) {
        const readAt = new Date().toLocaleString();
        setInfo(`Using Google Sheets (read at ${readAt})`);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (!refreshMs || refreshMs <= 0) return;
    let cancelled = false;
    const tick = async () => {
      if (contactsUrl) await loadContacts(contactsUrl, cancelled, true);
      if (curriculumUrl) await loadCurriculum(curriculumUrl, cancelled, true);
      if (tutorsUrl) await loadTutors(tutorsUrl, cancelled, true);
    };
    const id = setInterval(tick, refreshMs);
    return () => { cancelled = true; clearInterval(id); };
  }, [refreshMs, contactsUrl, curriculumUrl, tutorsUrl]);

  const withCacheBuster = (url) => {
    if (!url) return url;
    const suffix = (url.includes('?') ? '&' : '?') + 'cb=' + Date.now();
    return url + suffix;
  };

  async function loadContacts(url, cancelled=false, isRefresh=false) {
    if (!url) return;
    if (!isRefresh) setLoading((s) => ({ ...s, contacts: true }));
    try {
      const res = await fetch(withCacheBuster(url));
      const text = await res.text();
      if (cancelled) return;
      const rows = parseCSV(text);
      const mapped = mapContacts(rows);
      const json = JSON.stringify(mapped);
      if (json !== lastContactsJson.current) {
        lastContactsJson.current = json;
        setContacts(mapped);
      }
    } catch (e) {
      console.error('Failed to load contacts CSV', e);
    } finally {
      if (!cancelled) setLoading((s) => ({ ...s, contacts: false }));
    }
  }

  async function loadCurriculum(url, cancelled=false, isRefresh=false) {
    if (!url) return;
    if (!isRefresh) setLoading((s) => ({ ...s, curriculum: true }));
    try {
      const res = await fetch(withCacheBuster(url));
      const text = await res.text();
      if (cancelled) return;
      const rows = parseCSV(text);
      const mapped = mapCurriculum(rows);
      const json = JSON.stringify(mapped);
      if (json !== lastCurriculumJson.current) {
        lastCurriculumJson.current = json;
        setCurriculum(mapped);
      }
    } catch (e) {
      console.error('Failed to load curriculum CSV', e);
    } finally {
      if (!cancelled) setLoading((s) => ({ ...s, curriculum: false }));
    }
  }

  async function loadTutors(url, cancelled=false, isRefresh=false) {
    if (!url) return;
    if (!isRefresh) setLoading((s) => ({ ...s, tutors: true }));
    try {
      const res = await fetch(withCacheBuster(url));
      const text = await res.text();
      if (cancelled) return;
      const rows = parseCSV(text);
      const mapped = mapTutors(rows);
      const json = JSON.stringify(mapped);
      if (json !== lastTutorsJson.current) {
        lastTutorsJson.current = json;
        setTutors(mapped);
      }
    } catch (e) {
      console.error('Failed to load tutors CSV', e);
    } finally {
      if (!cancelled) setLoading((s) => ({ ...s, tutors: false }));
    }
  }

  async function mergeContactsFrom(url) {
    const res = await fetch(withCacheBuster(url));
    const text = await res.text();
    const rows = parseCSV(text);
    const incoming = mapContacts(rows);
    const byId = new Map(contacts.map(c => [c.id || `${c.firstName}|${c.parentEmail}`.toLowerCase(), c]));
    for (const c of incoming) {
      const key = (c.id || `${c.firstName}|${c.parentEmail}`).toLowerCase();
      byId.set(key, { ...byId.get(key), ...c });
    }
    const merged = Array.from(byId.values());
    setContacts(merged);
  }

  async function replaceContactsFrom(url) {
    const res = await fetch(withCacheBuster(url));
    const text = await res.text();
    const rows = parseCSV(text);
    const incoming = mapContacts(rows);
    setContacts(incoming);
  }

  useEffect(() => {
    if (typeof window !== 'undefined') {
      try { localStorage.setItem('sent_log', JSON.stringify(sentLog)); } catch {}
    }
  }, [sentLog]);

  const value = useMemo(() => ({
    contacts, setContacts,
    curriculum, setCurriculum,
    tutors, setTutors,
    tutorName, setTutorName,
    contactPhone, setContactPhone,
    sentLog, setSentLog,
    contactsUrl, setContactsUrl,
    curriculumUrl, setCurriculumUrl,
    tutorsUrl, setTutorsUrl,
    refreshMs, setRefreshMs,
    info, setInfo,
    loading,
    loadContacts, loadCurriculum, loadTutors,
    mergeContactsFrom, replaceContactsFrom,
  }), [contacts, curriculum, tutors, tutorName, contactPhone, sentLog, contactsUrl, curriculumUrl, tutorsUrl, refreshMs, info, loading]);

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData() { const ctx = useContext(DataContext); if (!ctx) throw new Error('useData must be used within a DataProvider'); return ctx; }
export function substitute(template, { name, topic }) { return (template || '').replaceAll('{name}', name || '').replaceAll('{topic}', topic || ''); }
