# Alquileres

- Modelo `RentalListing` (`src/lib/schemas/rentals.ts`) con `owner_type`, `status` (DRAFT→PENDING→PUBLISHED/REJECTED/EXPIRED/RENTED/ARCHIVED), `location_precision` (EXACT/APPROXIMATE/DISTRICT_ONLY; por defecto APPROXIMATE, desplazamiento determinista ~250 m en `publicLocation()`), `category` preparada para locales, oficinas, garajes, trasteros, vehículos y embarcaciones.
- Publicación: wizard de 8 pasos en `/publicar-alquiler` → `POST /api/rentals/submit` (honeypot, rate limit, Zod) → estado **PENDING** (nunca publicación automática) → moderación en `/admin/alquileres`. Imágenes: `POST /api/rentals/images` (sharp: WebP, thumbnail, orientación EXIF aplicada y **metadatos/GPS eliminados**, máximo configurable `LIMITS.rentalImagesMax`).
- Zonas dinámicas (`rental_zones`, `official=false` hasta verificar la nomenclatura municipal).
- Filtros y filtros rápidos (`RentalFiltersSchema`), ordenación, paginación, «A menos de 3 km».
- Leads (`rental_leads`): formulario con honeypot y rate limit; se entregan solo al anunciante; estados NEW/CONTACTED/QUALIFIED/CLOSED/SPAM; UTM. Envío de email al anunciante: punto de integración en `createLead()` (proveedor pendiente).
- Antifraude (`computeFraudFlags`): duplicados título+precio, teléfono repetido, precios anómalos vs. mediana, imágenes repetidas (hash) + reportes de usuarios (`rental_reports`) + suspensión manual.
- Verificación: `verified` + `verification_label`; significado documentado en `/terminos#verificacion` (no acredita titularidad).
- SEO: `/alquileres/[slug]` con `RealEstateListing` + `Accommodation`; landings `/alquileres/pisos|habitaciones|grao|centro|pisos-2-habitaciones|menos-de-800` y `/pisos-en-alquiler-en-castellon` etc., **noindex** automático si hay < 3 anuncios reales (evita thin content). Anuncios demo → noindex.
- Preparado: `rental_alerts` (avisos por zona/precio/habitaciones/tipo), `rental_favorites` (sincronización con cuenta), planes FREE/PRO/AGENCY/PREMIUM.
