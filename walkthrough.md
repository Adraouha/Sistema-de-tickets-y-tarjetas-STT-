# STT – Sistema de Tickets y Tarjetas

## Archivos creados

| Archivo | Descripción |
|---------|-------------|
| [index.html](file:///c:/Users/adrao/Documents/GitHub/IronHack/Sistema%20de%20tickets%20y%20tarjetas%20(STT)/index.html) | Estructura HTML con ambos módulos |
| [style.css](file:///c:/Users/adrao/Documents/GitHub/IronHack/Sistema%20de%20tickets%20y%20tarjetas%20(STT)/style.css) | Estilos con tema oscuro, glassmorphism y animaciones |
| [script.js](file:///c:/Users/adrao/Documents/GitHub/IronHack/Sistema%20de%20tickets%20y%20tarjetas%20(STT)/script.js) | Lógica JS para navegación, ticket y tarjeta mascota |
| `assets/cinema_ticket_bg.png` | Imagen de fondo vintage para el ticket |
| `assets/pet_card_bg.png` | Imagen decorativa para tarjeta mascota |

---

## Módulo 1 — 🎟️ Ticket de Cine

- **Formulario**: inputs para nombre, fecha (date picker), fila y asiento
- **Ticket visual**: maquetado con CSS puro, fondo con imagen vintage + gradientes
  - Parte principal con nombre del cine "CINEMA ROYAL", campos y código de barras
  - Talón lateral con borde perforado (efecto con `radial-gradient`)
- **Flujo**: al hacer clic en *Generar Ticket*, los valores del formulario se inyectan en los `<span>` del ticket con animación de entrada

---

## Módulo 2 — 🐾 Tarjeta de Mascota

- **Formulario**: nombre mascota, tipo (select), edad, color, dueño, comida favorita, habilidad especial
- **Texto con huecos**: se muestra una plantilla con `______` que se rellenan **en tiempo real** mientras el usuario escribe (eventos `input`/`change`)
- **Tarjeta generada**: al pulsar *Generar Tarjeta*:
  1. Se guardan todas las respuestas en **variables JS**
  2. Se genera el **texto final** con template literals reemplazando los huecos
  3. Se rellena la tarjeta ID (avatar con emoji, datos, y texto narrativo)
  4. Se muestra la tarjeta con scroll suave

---

## Diseño y UX

- **Tema oscuro** premium con acentos dorados (ticket) y violeta (mascota)
- **Tipografía**: Outfit (cuerpo) + Playfair Display (títulos)
- **Animaciones**: `fadeUp` al cambiar módulo, `valueFlash` al generar ticket, `blankPop` al rellenar huecos
- **Responsive**: adaptado para tablet (768px) y móvil (480px)
- **Navegación**: botones en el header con efecto pill/active

