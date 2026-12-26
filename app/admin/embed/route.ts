import { auth } from "@/auth";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { NextRequest, NextResponse } from "next/server";

/** HTML del panel legacy (solo sesión ADMIN). */
export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") {
    return NextResponse.redirect(new URL("/admin/login", req.nextUrl.origin));
  }

  let html = readFileSync(join(process.cwd(), "admin", "index.html"), "utf8");
  html = html.replace(/\.\.\/assets\//g, "/assets/");
  html = html.replace(
    '<script src="/assets/js/store.js"></script>',
    '<script>window.__TC_DATA_MODE="api";window.__TC_SKIP_LEGACY_LOGIN=true;window.__TC_ADMIN_SYNC=true;</script>\n  <script src="/assets/js/store.js"></script>',
  );
  html = html.replace(
    '<script src="/assets/js/admin.js"></script>',
    '<script src="/assets/js/phone-intl.js"></script>\n  <script src="/assets/js/admin.js"></script>',
  );
  html = html.replace('href="../index.html"', 'href="/"');

  return new NextResponse(html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "private, no-store",
    },
  });
}