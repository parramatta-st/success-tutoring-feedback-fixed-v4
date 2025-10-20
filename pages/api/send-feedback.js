
import nodemailer from 'nodemailer';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { to, parentName, studentFirstName, subjectName, strandName, lesson, body, year, topic, tutorName, contactPhone } = req.body || {};
  if (!to || !studentFirstName || !subjectName || !strandName || !lesson || !body) {
    return res.status(400).json({ error: 'Missing fields' });
  }

  const user = process.env.MAIL_USER;
  const pass = process.env.MAIL_PASS;
  if (!user || !pass) return res.status(500).json({ error: 'MAIL_USER/MAIL_PASS not configured' });

  const replyTo = process.env.REPLY_TO || user;
  const num = String(lesson).replace(/[^0-9]/g, '') || String(lesson);
  const subject = `${studentFirstName} – ${subjectName} • ${strandName} • Lesson ${num}`;

  const lines = body.split(/\r?\n/);
  const ensureLine = (label, value) => { if (!value) return; const present = lines.some(l => l.toLowerCase().includes(label.toLowerCase())); if (!present) lines.splice(lines.length, 0, `${label}: ${value}`); };
  if (year) ensureLine('Year focus', year);
  if (tutorName) ensureLine('Tutor', tutorName);
  const hasKindRegards = lines.some(l => l.toLowerCase().includes('kind regards'));
  if (!hasKindRegards) { lines.push('', 'Kind regards,', 'Success Tutoring Parramatta'); }
  else { const idx = lines.findIndex(l => l.toLowerCase().includes('kind regards')); if (idx >= 0 && (idx+1>=lines.length || !/success tutoring parramatta/i.test(lines[idx+1]))) lines.splice(idx+1, 0, 'Success Tutoring Parramatta'); }
  if (contactPhone) { const phoneLine = `If you have any queries, feel free to contact us on ${contactPhone}.`; if (!lines.some(l => l.includes(contactPhone))) lines.push(phoneLine); }
  const finalBody = lines.join('\n');

  try {
    const transporter = nodemailer.createTransport({ service: 'gmail', auth: { user, pass } });
    const result = await transporter.sendMail({ from: user, to, replyTo, subject, text: finalBody });
    res.status(200).json({ ok: true, id: result.messageId });
  } catch (e) {
    console.error('Mailer error', e);
    res.status(500).json({ error: 'Failed to send email' });
  }
}
