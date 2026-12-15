import { assertEquals } from 'https://deno.land/std@0.190.0/testing/asserts.ts';
import { forwardedText } from './plainText.ts';
const fields = { mailbox: 'support@example.test', from: 'sender@example.test', subject: 'synthetic note' };
Deno.test('forwards the full plain-text message without HTML output or trimming', () => {
  const message = '  first line\nsecond line\nhttps://example.test/long-link  ';
  const result = forwardedText({ ...fields, text: message, html: '<p>different formatting</p>' });
  assertEquals(result.text, `Forwarded message\nFrom: ${fields.from}\nTo: ${fields.mailbox}\nSubject: ${fields.subject}\n\n${message}`);
  assertEquals('html' in result, false);
});
Deno.test('HTML-only email is preserved as inert text, never dropped or rendered', () => {
  const html = '<p>hello</p><script>alert(1)</script><img src="https://example.test/tracker">';
  const result = forwardedText({ ...fields, text: null, html });
  assertEquals(result.text.endsWith(html), true);
  assertEquals('html' in result, false);
});
Deno.test('untrusted sender and subject remain literal text, not formatted markup', () => {
  const result = forwardedText({ ...fields, from: '<img src=x onerror=alert(1)>', subject: '<a href="https://example.test">fake notice</a>', text: 'body' });
  assertEquals(result.text.includes('From: <img src=x onerror=alert(1)>'), true);
  assertEquals(result.text.includes('Subject: <a href="https://example.test">fake notice</a>'), true);
  assertEquals('html' in result, false);
});
Deno.test('preserves the reply address and uses the sender when no reply address exists', () => {
  assertEquals(forwardedText({ ...fields, reply_to: 'reply@example.test' }).reply_to, 'reply@example.test');
  assertEquals(forwardedText(fields).reply_to, fields.from);
});
Deno.test('automated and system messages are not filtered', () => {
  const result = forwardedText({ ...fields, from: 'noreply@example.test', text: 'automatic notification' });
  assertEquals(result.text.endsWith('automatic notification'), true);
  assertEquals(result.reply_to, 'noreply@example.test');
});
