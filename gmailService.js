/**
 * Andy gmailService.js
 * Google sign-in (Identity Services) + read-only Gmail API calls.
 * Exported to window.GMAIL.
 */
(function () {
  'use strict';

  const SCOPE = 'https://www.googleapis.com/auth/gmail.readonly';

  let tokenClient  = null;
  let accessToken  = null;
  let tokenExpiry  = 0; // epoch ms

  function isReady() {
    return !!(window.google && window.google.accounts && window.google.accounts.oauth2);
  }

  function getClientId() {
    return (window.storage.get('settings:google_client_id') || '').trim();
  }

  function isConnected() {
    return !!accessToken && Date.now() < tokenExpiry;
  }

  function connect() {
    return new Promise((resolve, reject) => {
      const clientId = getClientId();
      if (!clientId) { reject(new Error('Add a Google OAuth Client ID in Settings → Tools first.')); return; }
      if (!isReady()) { reject(new Error('Google sign-in script has not loaded yet — check your connection and try again.')); return; }

      if (!tokenClient || tokenClient._clientId !== clientId) {
        tokenClient = window.google.accounts.oauth2.initTokenClient({
          client_id: clientId,
          scope: SCOPE,
          callback: () => {}, // replaced per-request below
        });
        tokenClient._clientId = clientId;
      }

      tokenClient.callback = resp => {
        if (resp.error) { reject(new Error(resp.error_description || resp.error)); return; }
        accessToken = resp.access_token;
        tokenExpiry = Date.now() + (Number(resp.expires_in || 3600) - 60) * 1000;
        resolve(accessToken);
      };
      tokenClient.requestAccessToken({ prompt: isConnected() ? '' : 'consent' });
    });
  }

  function disconnect() {
    if (accessToken && window.google?.accounts?.oauth2) {
      window.google.accounts.oauth2.revoke(accessToken, () => {});
    }
    accessToken = null;
    tokenExpiry = 0;
  }

  async function ensureToken() {
    if (isConnected()) return accessToken;
    return connect();
  }

  async function apiFetch(path) {
    const token = await ensureToken();
    const res = await fetch(`https://gmail.googleapis.com/gmail/v1/users/me/${path}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) {
      if (res.status === 401) { accessToken = null; tokenExpiry = 0; }
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error?.message || `Gmail API error: HTTP ${res.status}`);
    }
    return res.json();
  }

  function headerVal(headers, name) {
    const h = (headers || []).find(h => h.name.toLowerCase() === name.toLowerCase());
    return h ? h.value : '';
  }

  async function listMessages(maxResults = 20, query = '') {
    const qs = new URLSearchParams({ maxResults: String(maxResults) });
    if (query) qs.set('q', query);
    const list = await apiFetch(`messages?${qs.toString()}`);
    const ids = (list.messages || []).map(m => m.id);
    const details = await Promise.all(ids.map(id =>
      apiFetch(`messages/${id}?format=metadata&metadataHeaders=Subject&metadataHeaders=From&metadataHeaders=Date`)
    ));
    return details.map(d => ({
      id:       d.id,
      threadId: d.threadId,
      snippet:  d.snippet,
      unread:   (d.labelIds || []).includes('UNREAD'),
      subject:  headerVal(d.payload.headers, 'Subject') || '(no subject)',
      from:     headerVal(d.payload.headers, 'From'),
      date:     headerVal(d.payload.headers, 'Date'),
    }));
  }

  function decodeBody(data) {
    if (!data) return '';
    try {
      const b64    = data.replace(/-/g, '+').replace(/_/g, '/');
      const binary = atob(b64);
      const bytes  = Uint8Array.from(binary, c => c.charCodeAt(0));
      return new TextDecoder('utf-8').decode(bytes);
    } catch { return ''; }
  }

  function findBody(payload, mime) {
    if (!payload) return '';
    if (payload.mimeType === mime && payload.body?.data) return decodeBody(payload.body.data);
    for (const part of payload.parts || []) {
      const found = findBody(part, mime);
      if (found) return found;
    }
    return '';
  }

  async function getMessage(id) {
    const d    = await apiFetch(`messages/${id}?format=full`);
    const text = findBody(d.payload, 'text/plain') ||
                 findBody(d.payload, 'text/html').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    return {
      id:      d.id,
      subject: headerVal(d.payload.headers, 'Subject') || '(no subject)',
      from:    headerVal(d.payload.headers, 'From'),
      date:    headerVal(d.payload.headers, 'Date'),
      body:    text || d.snippet || '',
    };
  }

  window.GMAIL = { isReady, isConnected, connect, disconnect, listMessages, getMessage, getClientId };
})();
