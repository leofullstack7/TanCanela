export type EmailProvider = "resend" | "brevo";

export type EmailMessage = {
  to: string;
  toName?: string;
  subject: string;
  text: string;
  html?: string;
  replyTo?: string;
  /** Resend descarta los reenvíos con la misma clave durante 24 horas. */
  idempotencyKey?: string;
};

export type EmailResult =
  | { ok: true; provider: EmailProvider; id?: string }
  | { ok: false; provider: EmailProvider | null; error: string };

type Recipient = { email: string; name?: string; subject: string; body: string };

const TIMEOUT_MS = 10_000;
const RETRY_DELAY_MS = 1_200;

export function emailProvider(): EmailProvider | null {
  if (process.env.RESEND_API_KEY?.trim()) return "resend";
  if (process.env.BREVO_API_KEY?.trim()) return "brevo";
  return null;
}

/** Acepta EMAIL_FROM como `correo@dominio` o como `Nombre <correo@dominio>`. */
export function emailSender(): { email: string; name: string } {
  const raw = process.env.EMAIL_FROM?.trim() || "hola@tancanela.com";
  const name = process.env.EMAIL_FROM_NAME?.trim() || "Tan Canela";
  const match = raw.match(/^(.*?)<([^>]+)>$/);
  if (!match) return { email: raw, name };
  return { email: match[2].trim(), name: match[1].trim().replace(/^["']|["']$/g, "") || name };
}

function buildRequest(provider: EmailProvider, msg: EmailMessage): { url: string; init: RequestInit } {
  const from = emailSender();
  if (provider === "resend") {
    const base = process.env.RESEND_BASE_URL?.trim() || "https://api.resend.com";
    return {
      url: `${base}/emails`,
      init: {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY!.trim()}`,
          "Content-Type": "application/json",
          ...(msg.idempotencyKey ? { "Idempotency-Key": msg.idempotencyKey } : {}),
        },
        body: JSON.stringify({
          from: `${from.name} <${from.email}>`,
          to: [msg.to],
          subject: msg.subject,
          text: msg.text,
          ...(msg.html ? { html: msg.html } : {}),
          ...(msg.replyTo ? { reply_to: msg.replyTo } : {}),
        }),
      },
    };
  }
  return {
    url: "https://api.brevo.com/v3/smtp/email",
    init: {
      method: "POST",
      headers: { "api-key": process.env.BREVO_API_KEY!.trim(), "Content-Type": "application/json" },
      body: JSON.stringify({
        sender: from,
        to: [{ email: msg.to, ...(msg.toName ? { name: msg.toName } : {}) }],
        subject: msg.subject,
        textContent: msg.text,
        ...(msg.html ? { htmlContent: msg.html } : {}),
        ...(msg.replyTo ? { replyTo: { email: msg.replyTo } } : {}),
      }),
    },
  };
}

/** Envía un correo. Nunca lanza: el error del proveedor vuelve en el resultado. */
export async function sendEmail(msg: EmailMessage): Promise<EmailResult> {
  const provider = emailProvider();
  if (!provider) return { ok: false, provider, error: "Falta RESEND_API_KEY" };

  const { url, init } = buildRequest(provider, msg);
  // Solo se reintenta con clave de idempotencia; sin ella podría llegar dos veces.
  const attempts = provider === "resend" && msg.idempotencyKey ? 2 : 1;
  let error = "";
  for (let attempt = 1; attempt <= attempts; attempt++) {
    if (attempt > 1) await new Promise((r) => setTimeout(r, RETRY_DELAY_MS));
    try {
      const res = await fetch(url, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) });
      const data = (await res.json().catch(() => ({}))) as { id?: string; messageId?: string; message?: string };
      if (res.ok) return { ok: true, provider, id: data.id ?? data.messageId };
      error = data.message || `HTTP ${res.status}`;
      if (res.status !== 429 && res.status < 500) break;
    } catch (e) {
      error = e instanceof Error ? e.message : "Error de red";
    }
  }
  return { ok: false, provider, error };
}

export async function sendCampaign(recipients: Recipient[]) {
  const provider = emailProvider();
  if (!provider) {
    return { ok: false, queued: true, sent: 0, provider: null as string | null };
  }

  let sent = 0;
  for (const r of recipients) {
    const result = await sendEmail({ to: r.email, toName: r.name, subject: r.subject, text: r.body });
    if (result.ok) sent += 1;
    else console.error("[email] campaña", result.error);
  }
  return { ok: sent === recipients.length, queued: false, sent, provider };
}
