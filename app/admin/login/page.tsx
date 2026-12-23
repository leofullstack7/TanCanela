import { Suspense } from "react";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { AdminLoginForm } from "@/components/admin/AdminLoginForm";

export default async function AdminLoginPage() {
  const session = await auth();
  if (session?.user?.role === "ADMIN") redirect("/admin");

  return (
    <Suspense fallback={<p style={{ color: "#f6efe4", padding: 24 }}>Cargando…</p>}>
      <AdminLoginForm />
    </Suspense>
  );
}