import { prisma } from "@/lib/prisma";
import { requireAdminApi } from "@/lib/server/require-admin-api";
import { noStoreJson } from "@/lib/server/no-store-json";

export const dynamic = "force-dynamic";

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const denied = await requireAdminApi();
  if (denied) return denied;
  try {
    const body = (await req.json()) as {
      name?: string;
      phone?: string;
      city?: string;
      tags?: string[];
      notes?: string;
      consent?: boolean;
    };
    const customer = await prisma.customer.update({
      where: { id: params.id },
      data: {
        name: body.name,
        phone: body.phone,
        city: body.city,
        tags: body.tags,
        notes: body.notes,
        consent: body.consent,
      },
    });
    return noStoreJson({ customer });
  } catch (e) {
    console.error("[PATCH /api/admin/customers/:id]", e);
    return noStoreJson({ error: "No se pudo actualizar el cliente" }, { status: 500 });
  }
}
