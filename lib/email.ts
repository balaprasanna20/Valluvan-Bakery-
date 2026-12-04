import { addOutbox, type StoreState } from './store-data';

export async function sendTransactionalEmail(state: StoreState, to: string, subject: string, body: string, kind: string): Promise<boolean> {
  if (!to) return false;
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM_EMAIL;
  if (apiKey && from) {
    try {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ from, to: [to], subject, text: body }),
        cache: 'no-store',
      });
      if (response.ok) return true;
    } catch { /* retain the message in the local outbox for retry */ }
  }
  addOutbox(state, to, subject, body, kind);
  return false;
}
