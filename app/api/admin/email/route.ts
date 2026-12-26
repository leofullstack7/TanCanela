import { prisma } from "@/lib/prisma";
import { sendCampaign } from "@/lib/email/send";
import { requireAdminApi } from "@/lib/server/require-admin-api";
import { noStoreJson } from "@/lib/server/no-store-json";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const denied = await requireAdminApi();
  if (denied) return denied;
  try {
    const body = (await req.json()) as {
      campaign?: { id?: string; subject?: string; body?: string; segment?: string };
      recipients?: { email: string; name?: string; subject: string; body: string }[];
    };
    const recipients = (body.recipients ?? []).filter((r) => r.email);
    const result = await sendCampaign(recipients);

    if (body.campaign?.id) {
      await prisma.emailCampaign.upsert({
        where: { id: body.campaign.id },
        create: {
          id: body.campaign.id,
          subject: body.campaign.subject || "",
          body: body.campaign.body || "",
          segment: body.campaign.segment ?? null,
          sentAt: new Date(),
          recipientCount: recipients.length,
          meta: { status: result.queued ? "queued" : result.ok ? "sent" : "partial", provider: result.provider },
        },
        update: {
          recipientCount: recipients.length,
          meta: { status: result.queued ? "queued" : result.ok ? "sent" : "partial", provider: result.provider },
        },
      });
    }

    if (result.queued) {
      return noStoreJson({
        ok: true,
        queued: true,
        msg: "Campaña registrada. El envío real se activa con RESEND_API_KEY o BREVO_API_KEY.",
      });
    }
    return noStoreJson({ ok: result.ok, sent: result.sent, provider: result.provider });
  } catch (e) {
    console.error("[POST /api/admin/email]", e);
    return noStoreJson({ error: "No se pudo enviar la campaña" }, { status: 500 });
  }
}
