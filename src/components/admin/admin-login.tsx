"use client";
import { MagicLinkLogin } from "@/components/account/magic-link-login";

export function AdminLogin({ next, logout }: { next: string; logout: boolean }) {
  return <MagicLinkLogin next={next} logout={logout} hint="Solo los emails incluidos en ADMIN_EMAIL o en la tabla admin_users pueden administrar." />;
}
