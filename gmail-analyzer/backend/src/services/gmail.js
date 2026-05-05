import { google } from 'googleapis';

function createAuthClient(tokens) {
  const oauth2Client = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_REDIRECT_URI
  );
  oauth2Client.setCredentials(tokens);
  return oauth2Client;
}

function decodeBase64(encoded) {
  return Buffer.from(encoded, 'base64url').toString('utf-8');
}

function extractPlainText(payload) {
  if (!payload) return '';

  // Prefer text/plain, fall back to text/html stripped of tags
  if (payload.mimeType === 'text/plain' && payload.body?.data) {
    return decodeBase64(payload.body.data);
  }

  if (payload.mimeType === 'text/html' && payload.body?.data) {
    return decodeBase64(payload.body.data)
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  if (payload.parts) {
    // Prefer text/plain part first
    const plainPart = payload.parts.find(p => p.mimeType === 'text/plain');
    if (plainPart) return extractPlainText(plainPart);

    const htmlPart = payload.parts.find(p => p.mimeType === 'text/html');
    if (htmlPart) return extractPlainText(htmlPart);

    // Recurse into multipart
    for (const part of payload.parts) {
      const text = extractPlainText(part);
      if (text) return text;
    }
  }

  return '';
}

function getHeader(headers, name) {
  return headers?.find(h => h.name.toLowerCase() === name.toLowerCase())?.value ?? '';
}

export async function listEmails(tokens, maxResults = 20) {
  const auth = createAuthClient(tokens);
  const gmail = google.gmail({ version: 'v1', auth });

  const listRes = await gmail.users.messages.list({
    userId: 'me',
    maxResults,
    labelIds: ['INBOX'],
  });

  const messages = listRes.data.messages || [];

  const emails = await Promise.all(
    messages.map(async ({ id }) => {
      const msg = await gmail.users.messages.get({
        userId: 'me',
        id,
        format: 'full',
      });

      const { payload, snippet, internalDate } = msg.data;
      const headers = payload?.headers || [];

      return {
        id,
        subject: getHeader(headers, 'subject') || '(No subject)',
        from: getHeader(headers, 'from'),
        date: new Date(Number(internalDate)).toISOString(),
        snippet: snippet || '',
        body: extractPlainText(payload).slice(0, 8000), // cap to avoid huge payloads
      };
    })
  );

  return emails;
}
