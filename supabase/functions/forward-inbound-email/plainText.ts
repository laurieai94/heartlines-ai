/** No HTML output: even HTML-only incoming messages remain complete, inert text. */
export function forwardedText(fields: {
  mailbox: string; from: string; subject: string; text?: string | null; html?: string | null; reply_to?: string | null;
}) {
  const body = fields.text?.trim() ? fields.text : fields.html || '[No email body content available]';
  return {
    subject: `[Forwarded from ${fields.mailbox}] ${fields.subject}`,
    text: `Forwarded message\nFrom: ${fields.from}\nTo: ${fields.mailbox}\nSubject: ${fields.subject}\n\n${body}`,
    reply_to: fields.reply_to || fields.from,
  };
}
