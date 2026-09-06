import { Suspense } from "react";
import { AuthConfirm } from "@/components/account/auth-confirm";

export const metadata = { title: "Confirmando acceso", robots: { index: false } };

export default function AuthConfirmPage() {
  return (
    <div className="container-app py-16 text-center">
      <Suspense><AuthConfirm /></Suspense>
    </div>
  );
}
