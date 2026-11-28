# SRM Nutri 🥗

Creada por **Sebastián Rojas Matus**.

App para iPhone para controlar tus comidas y calorías de forma estricta.

## Qué hace
- **Hoy**: anillo de calorías restantes, macros (proteína mínima, carbos y grasa máximos), comidas por momento del día con su presupuesto, agua, ejercicio del día y racha de días en meta.
- **Modo de control** (en Perfil):
  - 🔒 **Estricto**: bloquea cualquier alimento que te haga pasar de tus calorías, carbos o grasa y te dice la porción máxima que sí puedes comer.
  - ⚠️ **Normal**: te advierte y pide confirmar.
  - 🌿 **Flexible**: solo registra.
- **Historial**: gráfico de 7 o 30 días, promedio y cada día guardado (tócalo para verlo o editarlo).
- **Recetas**: 48 recetas (chilenas, huevos, desayunos y más), recomendadas según tu despensa, y tus propias recetas.
- **Ejercicio**: 8 rutinas para casa sin máquinas, con entrenador guiado por voz y temporizador.
- Más de 200 alimentos: preparaciones, comidas chilenas, cecinas, dulces, snacks y bebidas, además de tus propios alimentos.
- Modo claro / oscuro / automático.
- Los datos se guardan en tu iPhone, con copia de seguridad exportable.

## Instalarla en tu iPhone (GitHub Pages)

1. En GitHub crea un repositorio público, por ejemplo `srm-nutri`.
2. Sube **el contenido** de la carpeta `SRM-Nutri-para-subir` (que `index.html` quede en la raíz del repositorio).
3. En el repositorio: **Settings → Pages → Branch: `main` / `(root)` → Save**.
4. Espera 1–2 minutos. Tu app queda en `https://TU-USUARIO.github.io/srm-nutri/`.
5. Abre ese enlace en **Safari** del iPhone → **Compartir** (□↑) → **Agregar a pantalla de inicio** → **Agregar**.
6. Ábrela siempre desde el ícono SRM: funciona a pantalla completa y sin internet.

Para actualizar la app, sube de nuevo los archivos que cambiaron al repositorio. Tus datos no se pierden.

### Probar en tu red Wi‑Fi (opcional)
```
node serve.js
```
Abre en Safari del iPhone la dirección "Red local" que aparece (ej. `http://192.168.1.20:5173`).
Ojo: así no funciona sin internet, y si cambia la IP del PC el iPhone la toma como otra app (con datos vacíos). Úsala solo para probar.

## Logos
- `icons/srm_icono_claro.svg` / `srm_icono_dorado.svg` — emblema en la barra superior (modo claro / oscuro)
- `icons/srm_logo_claro.svg` / `srm_logo_dorado.svg` — logo completo en la bienvenida
- `icons/icon-180.png`, `icon-192.png`, `icon-512.png` — ícono del iPhone (dragón dorado sobre morado)

## Archivos
- `index.html` – estructura
- `css/styles.css` – diseño y temas
- `js/app.js` – lógica
- `js/data.js`, `js/data-chile.js` – alimentos y recetas
- `js/data-ejercicio.js` – ejercicios y rutinas
- `sw.js`, `manifest.webmanifest` – para instalarla y usarla sin internet

> Los valores nutricionales son aproximados. El límite mínimo de calorías se ajusta a 1200 (mujer) / 1500 (hombre) por seguridad.

© Sebastián Rojas Matus. Todos los derechos reservados.
