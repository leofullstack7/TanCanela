type Recipient = { email: string; name?: string; subject: string; body: string };

async function sendResend(from: string, to: Recipient) {
  const key = process.env.RESEND_API_KEY;
  if (!key) return false;
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from,
      to: [to.email],
      subject: to.subject,
      text: to.body,
    }),
  });
  return res.ok;
}

async function sendBrevo(fromEmail: string, fromName: string, to: Recipient) {
  const key = process.env.BREVO_API_KEY;
  if (!key) return false;
  const res = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: { "api-key": key, "Content-Type": "application/json" },
    body: JSON.stringify({
      sender: { email: fromEmail, name: fromName },
      to: [{ email: to.email, name: to.name }],
      subject: to.subject,
      textContent: to.body,
    }),
  });
  return res.ok;
}

export async function sendCampaign(recipients: Recipient[]) {
  const fromEmail = process.env.EMAIL_FROM || "hola@tancanela.co";
  const fromName = process.env.EMAIL_FROM_NAME || "Tan Canela";
  const from = `${fromName} <${fromEmail}>`;
  const provider = process.env.RESEND_API_KEY ? "resend" : process.env.BREVO_API_KEY ? "brevo" : null;

  if (!provider) {
    return { ok: false, queued: true, sent: 0, provider: null as string | null };
  }

  let sent = 0;
  for (const r of recipients) {
    const ok = provider === "resend" ? await sendResend(from, r) : await sendBrevo(fromEmail, fromName, r);
    if (ok) sent += 1;
  }
  return { ok: sent === recipients.length, queued: false, sent, provider };
}
