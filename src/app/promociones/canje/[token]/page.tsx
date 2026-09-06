import Link from "next/link";
import { SealCheck as BadgeCheck, XCircle } from "@phosphor-icons/react/dist/ssr";
import { getRedemptionByToken } from "@/lib/data/promotions";
import { describeDiscount, isPromotionActive } from "@/lib/schemas";
import { buildMetadata } from "@/lib/seo/metadata";
import { formatDateTime } from "@/lib/time";

export const metadata = buildMetadata({ title: "Verificación de promoción", description: "Comprobación de validez de un canje.", path: "/promociones/canje", noIndex: true });

/** Página que abre el negocio al escanear el QR: confirma validez sin exponer datos personales. */
export default async function RedemptionVerifyPage({ params }: PageProps<"/promociones/canje/[token]">) {
  const { token } = await params;
  const data = await getRedemptionByToken(token);
  const valid = data ? isPromotionActive(data.promotion) || data.promotion.status === "ACTIVE" : false;
  return (
    <div className="container-app max-w-md py-10 text-center">
      {data && valid ? (
        <>
          <BadgeCheck className="mx-auto size-14 text-pine" aria-hidden />
          <h1 className="mt-3 text-2xl font-semibold">Promoción válida</h1>
          <p className="mt-1 text-lg font-medium">{describeDiscount(data.promotion)}</p>
          <p className="text-muted-foreground">{data.promotion.business_name}</p>
          <code className="mt-4 inline-block rounded-xl bg-muted px-4 py-2 text-xl font-bold tracking-widest">{data.redemption.code}</code>
          <p className="mt-3 text-xs text-muted-foreground">Generada el {formatDateTime(data.redemption.created_at)}. {data.redemption.redeemed_at ? `Marcada como usada el ${formatDateTime(data.redemption.redeemed_at)}.` : "Aún no marcada como usada."}</p>
          {data.promotion.conditions ? <p className="mt-2 text-sm">{data.promotion.conditions}</p> : null}
        </>
      ) : (
        <>
          <XCircle className="mx-auto size-14 text-destructive" aria-hidden />
          <h1 className="mt-3 text-2xl font-semibold">Canje no válido</h1>
          <p className="mt-1 text-muted-foreground">El código no existe, ha caducado o la promoción ya no está activa.</p>
        </>
      )}
      <Link href="/promociones" className="mt-6 inline-block text-sm font-semibold text-sea underline">Ver promociones</Link>
    </div>
  );
}
