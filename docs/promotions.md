# Promociones exclusivas

- Solo creadas por negocios o administración y aprobadas por la plataforma (`status` DRAFT/PENDING/ACTIVE/PAUSED/EXPIRED/REJECTED). **Nunca scraping.**
- Modelo `Promotion`: `discount_type` (PERCENTAGE, FIXED_AMOUNT, FREE_ITEM, TWO_FOR_ONE, SPECIAL_PRICE, OTHER), `web_exclusive` (badge «EXCLUSIVO WEB»), `redemption_methods` (CODE, QR, SHOW_SCREEN, LINK), límites de canje, `featured`/`sponsored`, geolocalización.
- Canje: `POST /api/promotions/[id]/claim` crea `promotion_redemptions` con código y **token no predecible** (un canje por sesión anónima `ca_sid`); el QR apunta a `/promociones/canje/[token]` para que el negocio verifique la validez. Sin datos personales.
- Contextual: promociones a menos de X metros en fichas de lugares, playas y eventos (`getPromotionsNear`).
- Home: bloque «Promociones exclusivas» (máx. 8) con «Ver todas las promociones».
- Admin: `/admin/promociones` (alta/edición, aprobar/pausar/rechazar). Estadísticas en `business_analytics` (`promotion_view`, `promotion_claim`).
