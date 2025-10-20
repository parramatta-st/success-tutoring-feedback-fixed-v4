
export async function getPublicEnv() {
  const env = {
    NEXT_PUBLIC_CONTACTS_CSV_URL: process.env.NEXT_PUBLIC_CONTACTS_CSV_URL,
    NEXT_PUBLIC_CURRICULUM_CSV_URL: process.env.NEXT_PUBLIC_CURRICULUM_CSV_URL,
    NEXT_PUBLIC_SHEET_REFRESH_MS: process.env.NEXT_PUBLIC_SHEET_REFRESH_MS,
    NEXT_PUBLIC_TUTORS_CSV_URL: process.env.NEXT_PUBLIC_TUTORS_CSV_URL,
    NEXT_PUBLIC_CONTACT_PHONE: process.env.NEXT_PUBLIC_CONTACT_PHONE,
  };
  const haveContacts = !!env.NEXT_PUBLIC_CONTACTS_CSV_URL;
  const haveCurr = !!env.NEXT_PUBLIC_CURRICULUM_CSV_URL;
  if (typeof window !== 'undefined' && (!haveContacts || !haveCurr)) {
    try {
      const res = await fetch('/api/public-env');
      if (res.ok) {
        const data = await res.json();
        return { ...env, ...data };
      }
    } catch (e) {
      console.warn('Failed to fetch /api/public-env', e);
    }
  }
  return env;
}
