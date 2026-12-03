# CIENTOVENTIUNO · Tienda en línea de streetwear

Tienda virtual de **hoodies, busos y camisetas streetwear** en Colombia, en producción en **[cientoventiuno.com.de](https://cientoventiuno.com.de)**.

Proyecto personal desarrollado por **Oscar & Claude**: Oscar Esteban Jiménez Sánchez lo diseñó y lo construyó con **Claude** (IA de Anthropic) como asistente de programación. Se aplicó *prompt engineering* y cada funcionalidad se probó y validó antes de publicarla.

---

## Funcionalidades

**Para clientes**
- Catálogo por colecciones, con variantes de color, tallas, galería de imágenes y control de stock.
- Carrito de compras y checkout con pago en línea a través de **Wompi**.
- Registro e inicio de sesión con correo o con **Google**, y correo de bienvenida.
- Página para consultar el estado de un pedido.
- **"Diseña la tuya"**: personalizador de prendas con vista previa en **3D** (hoodie, buzo y camiseta).
- Páginas informativas (Quiénes somos, envíos y otras) y SEO: páginas de producto y sitemap.

**Para el administrador**
- Panel de administración protegido.
- Creación y edición de productos, con carga de imágenes.
- Gestión de pedidos y de su estado de despacho.

## Tecnologías

| Capa | Tecnología |
|---|---|
| Frontend | React 18, Vite, Tailwind CSS, Zustand (estado global), Three.js (3D), Lucide (íconos) |
| Backend | Cloudflare Workers (API serverless en JavaScript) |
| Base de datos | Cloudflare D1 (SQL) |
| Almacenamiento de imágenes | Cloudflare Workers KV |
| Pagos | Wompi |
| Autenticación | Sesiones con cookies, Google OAuth |
| Correo | Resend |
| Despliegue | Cloudflare (dominio propio), Git/GitHub |

## Seguridad

- Las contraseñas y los tokens de sesión se guardan como hash, nunca en texto plano.
- Límite de intentos de inicio de sesión por dirección IP.
- Validación de todos los datos que llegan a la API: tipos, longitudes, formatos y tamaño de imágenes.
- Protección contra peticiones de otros orígenes en las rutas del administrador.
- Los secretos se configuran en el panel de Cloudflare y nunca se suben al repositorio.

## Estructura del proyecto

```
├── src/                 Frontend en React
│   ├── components/      Pantallas y componentes (catálogo, carrito, checkout, diseño 3D, admin…)
│   ├── store/           Estado global con Zustand (carrito, sesión, cliente, UI)
│   ├── lib/             Cliente de la API, SEO, stock y variantes
│   └── data/            Datos estáticos (productos base, envíos, textos)
├── worker/              Backend en Cloudflare Workers
│   ├── index.js         Enrutador de la API y del sitio
│   ├── customers.js     Cuentas de clientes e inicio de sesión
│   ├── orders.js        Pedidos y pagos
│   ├── disenos.js       Prendas personalizadas
│   └── seo.js           Páginas de producto y sitemap
├── db/
│   ├── schema.sql       Esquema de la base de datos
│   └── seed.sql         Datos iniciales
├── public/              Imágenes del catálogo y modelos 3D (.glb)
└── wrangler.jsonc       Configuración de Cloudflare
```

## Ejecutar en local

Requisitos: Node.js 18 o superior y una cuenta de Cloudflare (para el backend).

```bash
git clone https://github.com/oscarjs2702DV/CIENTOVENTIUNO_STORE.git
cd CIENTOVENTIUNO_STORE
npm install

# Solo el frontend
npm run dev

# Frontend + backend (Worker con base de datos local)
npm run build
npx wrangler d1 execute cientoventiuno-db --local --file=db/schema.sql
npx wrangler d1 execute cientoventiuno-db --local --file=db/seed.sql
npx wrangler dev
```

Los secretos van en un archivo `.dev.vars` (ya está en `.gitignore`). Sus nombres son: `ADMIN_KEY`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `WOMPI_INTEGRITY_SECRET`, `WOMPI_EVENTS_SECRET`, `RESEND_API_KEY` y `MAIL_FROM`.

## Autor

**Oscar Esteban Jiménez Sánchez**, estudiante de Ingeniería de Sistemas y Técnico en Programación de Software (SENA).
Desarrollado junto a **Claude** como asistente de IA.
