# Tete Station 40

Juego 3D para el móvil, regalo de los 40 de Tete. Seis capítulos cortos, trofeos y fiesta final. Sin compilación: todo está en `public/`.

- Probar en local: `npx serve public`
- Publicar en Cloudflare: `npx wrangler deploy`
- Frases y bromas: al principio de cada `public/js/<capítulo>.js`
- Colores, pelo y gafas de cada persona: `FAM` en `public/js/gente.js`
- Mensaje final: `Te queremos, Tete` en `public/js/nieve.js`

## Mapa de Blanes (capítulo GTA)

Blanes real en `public/assets/blanes/`, generado con `node tools/blanes.mjs <carpeta-de-datos>`:

- Calles y nombres: © colaboradores de OpenStreetMap (ODbL). Los datos derivados se ofrecen con la misma licencia.
- Edificios y número de plantas: Dirección General del Catastro.
- Relieve: MDT05, CNIG / Instituto Geográfico Nacional (CC BY 4.0).
- Foto aérea: Institut Cartogràfic i Geològic de Catalunya, ortofoto 2025 (CC BY 4.0).

Las fachadas, tiendas y coches son inventados. No se usa nada de Google.

Modelos: Ferrari 458 de vicent091036 (CC BY) y soldado Vanguard de Mixamo, ambos desde los ejemplos de three.js. El resto está modelado por código. No contiene fotos.

GitHub Pages sirve la rama `gh-pages` (el contenido de `public/`). Para actualizar: commit en `main`, `git push` y `git subtree push --prefix public origin gh-pages`.
