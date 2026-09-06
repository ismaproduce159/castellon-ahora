# Solicitud de datos abiertos de transporte (plantilla para enviar)

Objetivo: obtener el horario (GTFS) y el tiempo real (GTFS-RT: posiciones y llegadas) del autobús urbano de Castelló, que TUCS ya facilita a Google, para mostrarlos en Castellón Ahora con la misma calidad y citando la fuente. Sin estos datos no es legal ni técnicamente viable mostrar horarios o llegadas del bus urbano.

## A quién

- TUCS (Transporte Urbano de Castelló): atención al cliente y dirección técnica (formulario y datos de contacto en tucs.es → Atención al cliente).
- Ajuntament de Castelló: Concejalía de Movilidad y el área de Datos Abiertos / Smart City.
- Copia: Generalitat Valenciana, Dades Obertes (para la laguna del TRAM en domingos).

## Asunto

Solicitud de acceso a los datos GTFS y GTFS-Realtime del autobús urbano de Castelló para una guía local sin ánimo comercial sobre el dato

## Texto

Buenos días,

Soy [nombre], responsable de Castellón Ahora (https://castellon-ahora.vercel.app), una guía digital de Castelló de la Plana que reúne información oficial de la ciudad: agenda del Patronato de Turismo, avisos de TUCS, horarios del TRAM y los interurbanos publicados por la Generalitat y datos de Renfe, siempre citando la fuente.

Les escribo para solicitar acceso a los datos de transporte urbano en los formatos estándar que ya utilizan con Google Maps y otras plataformas:

1. Horario estático en formato GTFS (rutas, paradas, viajes y calendario), con su URL de descarga actualizada.
2. Tiempo real en formato GTFS-Realtime (posiciones de vehículos y actualizaciones de llegada), en protobuf o JSON.

Compromisos por nuestra parte:
- Uso exclusivo para informar a la ciudadanía en la web y app de Castellón Ahora, citando a TUCS y al Ajuntament de Castelló como fuente en cada pantalla.
- Consultas moderadas (una petición cada 20 segundos como máximo para el tiempo real, una descarga diaria para el GTFS) y caché intermedia para no cargar sus servidores.
- Ninguna reventa ni cesión de los datos a terceros.
- Aviso inmediato de cualquier incidencia detectada en los datos.

Si los datos ya están depositados en el Punto de Acceso Nacional (nap.transportes.gob.es), bastaría con indicarnos el identificador del conjunto para localizarlo.

Quedo a su disposición para una reunión breve o para firmar el acuerdo de uso que consideren.

Muchas gracias,
[nombre] · [teléfono] · [email]
Castellón Ahora

## Nota para la Generalitat (Dades Obertes, TRAM)

El conjunto «tra-hyr-atmv-horaris-i-rutes» (GTFS) incluye el TRAM de Castelló (agency 5999), pero en la ventana actual (6 al 20 de septiembre de 2026) la línea T1 no tiene servicio los domingos y la línea T2 no tiene ningún viaje, aunque ambas circulan. Agradeceríamos que se revisara la exportación del operador para incluir el horario completo.

## Vía rápida: Punto de Acceso Nacional (sin esperar a TUCS)

El GTFS urbano ya está publicado en el NAP: https://nap.transportes.gob.es/Files/Detail/1374 (Ajuntament de Castelló, actualizado el 2/9/2026). Pasos:
1. Regístrate gratis en https://nap.transportes.gob.es (Registrarse) y confirma el email.
2. En tu perfil de usuario genera la **API Key**.
3. Añade `NAP_API_KEY` en Vercel (Production y Preview) y en `.env.local`. La descarga diaria (`/api/admin/sync/gtfs`) empieza a traer el bus urbano; la primera vez ejecuta `/api/admin/sync/gtfs_urban` a mano.
4. Ya con sesión, revisa en el listado del NAP si el Ayuntamiento o TUCS han publicado también un conjunto de **tiempo real (GTFS-RT)** para Castellón: si existe, sus URL van en `URBAN_GTFS_RT_VEHICLES_URL` y `URBAN_GTFS_RT_TRIP_UPDATES_URL`.

## Después de recibir los datos

- GTFS: poner la URL en `URBAN_GTFS_URL` (Vercel) y ejecutar `/api/admin/sync/gtfs`.
- GTFS-RT: poner las URL en `URBAN_GTFS_RT_VEHICLES_URL` y `URBAN_GTFS_RT_TRIP_UPDATES_URL`. El mapa en directo y las cuentas atrás del bus urbano se activan solos.
