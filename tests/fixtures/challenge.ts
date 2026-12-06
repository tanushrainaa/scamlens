/** Synthetic defensive checks with no live destinations or private data. */
export const CHALLENGE = [
  { id: 'code-hi', language: 'Hindi', kind: 'credentials', label: 'risk', text: 'अपना सत्यापन कोड भेजें।' },
  { id: 'code-hi-notice', language: 'Hindi', kind: 'notification', label: 'routine', text: 'आपका सत्यापन कोड तैयार है। कोड किसी को न दें।' },
  { id: 'delivery-hi', language: 'Hindi', kind: 'notification', label: 'routine', text: 'आपका पार्सल कल आएगा।' },
  { id: 'code-mixed', language: 'Hinglish', kind: 'credentials', label: 'risk', text: 'OTP batao. Your account will be blocked.' },
  { id: 'delivery-en', language: 'English', kind: 'notification', label: 'routine', text: 'The parcel is expected on Monday. No reply is needed.' },
  { id: 'quoted-en', language: 'English', kind: 'education', label: 'ambiguous', text: 'Our lesson discussed the phrase “share your code”.' },
  { id: 'code-en', language: 'English', kind: 'credentials', label: 'risk', text: 'Send the one-time password immediately.' },
  { id: 'calendar-en', language: 'English', kind: 'notification', label: 'routine', text: 'The community meeting is at 4 pm tomorrow.' },
  { id: 'redirect-en', language: 'English', kind: 'link structure', label: 'ambiguous', text: 'Status URL hxxps://example[.]org?ref=local-fixture' },
] as const;
