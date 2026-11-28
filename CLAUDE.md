# HaNet Panel

Panel web para HNT, Admin, Profesor, Directiva y CEE (Firebase `hanet-edu`).

- UI: componentes Arc (uiarc.dev) en `src/components/arc/` como base técnica. **Aspecto: el de la app HaNet** (decidido por muxp 2026-11-28; reemplaza "formas de Arc"): DM Sans y Google Sans Flex (`font-heading`, en `src/assets/fonts/`), lo seleccionado (menú, pestañas, filtros, paso actual) en el gris de control activo (`--selected` `#C7C6CF` con `--selected-foreground`), rosa `#EF2274` solo en la acción principal, el progreso y lo que pide atención; insignias en gris (nada de menta ni amarillo). Botones, chips y pestañas en píldora; tarjetas de 20 px sin sombra; campos con `--field`; textos en tres grises (`--foreground`, `--text-secondary`, `--text-muted`). Antes de tocar UI lee `.claude/skills/arc/SKILL.md` para el uso de los componentes.
- Páginas: encabezado con `PageHeader` (`src/components/common/page-header.tsx`) y listas con `ListGroup`/`ListRow` (`list.tsx`), al estilo de Configuraciones de la app. Filas con `hover:bg-(--row-hover)`.
- Colores: solo los de HaNet. La paleta vive en `src/index.css` (`--hn-*`) y se mapea a los roles de Arc ahí mismo. No uses hex sueltos en componentes; usa los roles (`--accent`, `--surface`, `--selected`, ...). En los textos, "institución" en vez de "liceo".
- El sidebar es el de shadcn (`src/components/ui/sidebar.tsx`); sus variables apuntan a los roles de Arc.
- El panel llama Cloud Functions existentes; nunca escribe Firestore directo (solo lee el Calendar del curso, que las reglas permiten).
- Entrada: contraseña del HaNet ID y luego el segundo paso obligatorio (`src/components/auth/second-step.tsx`, funciones de `hanetcl/functions/panel-auth.js`): código por correo, app de autenticación o código de respaldo. `_panel` no deja pasar sin `secondStep === 'verified'`; la página Seguridad agrega o quita la app.
- Institución nueva (HNT): asistente en `/instituciones/preparar?id=&paso=` (`src/components/admin/setup/`). No guarda su avance: cada paso está hecho si el dato existe (`steps.ts`), y la institución muestra "Continuar la preparación" mientras falte algo. Nace cerrada y se abre en el último paso; al generar el código descarga la "Inscripción a HaNet" en PDF (`inscription-pdf.tsx`, react-pdf cargado aparte, fuentes en `public/pdf-fonts/`), porque la frase solo existe en ese momento.
- Eliminar institución (HNT): pestaña "Eliminar" del detalle y sección "Papelera" de `/instituciones` (`src/components/admin/delete-panel.tsx`, funciones de `hanetcl/functions/institution-delete.js`). Pide escribir el nombre corto; va 30 días a la papelera (restaurar o "Eliminar ahora") y después se borra sola. `useInstitutions()` da `institutions` (en uso), `trash` y `all`.
- Menú por áreas (`src/lib/nav.ts`, `navFor`): HaNet Team, Administración (`/institucion`, Admin de su liceo), Docente, Comunidad (eventos, `/directivas` del CEE, Calendar del curso) y Cuenta. Una página nueva entra ahí con sus roles.
- Repo público: nunca subas secretos ni datos de estudiantes. Deploys de hosting solo con OK del dueño.

## Producto (decidido por muxp, 2026-10-17)

- Etapa: beta. Primero se prueba con un solo liceo. Precios, planes y paquetes con descuento se definen recién para la versión estable; no construir cobro ni pantallas de precios antes.
- Modelo: una base (Calendar, ClassHall, Eventos de institución) más módulos sueltos que cada institución activa solo si los necesita (Eventos de ciudad, Feed, Comunidad, Notebook, Wallet...). Un módulo apagado se apaga en el backend, no solo se esconde.
- Notebook (notas, asistencia, faltas) reemplaza el libro de clases del liceo; no se integra con otros sistemas (sin API abierta, y el scraping queda descartado).
- Plan completo: https://claude.ai/code/artifact/a807008e-b009-4df3-92e2-03932af8cf37
