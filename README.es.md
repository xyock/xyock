# XYOCK — Aprende, crea y crece con IA

<div align="center">

**Un espacio de trabajo de IA para programar y aprender**

<a href="https://xyock.github.io/xyock/">
  <img src="https://raw.githubusercontent.com/xyock/xyock/main/assets/xyock-badge.svg" alt="Insignia oficial de xyock" width="260">
</a>

[![Demo en vivo](https://img.shields.io/badge/Live%20Demo-Open-7AE5B3?style=for-the-badge&logo=github)](https://xyock.github.io/xyock/)
[![GitHub](https://img.shields.io/badge/GitHub-xyock%2Fxyock-181717?style=for-the-badge&logo=github)](https://github.com/xyock/xyock)

[Abrir XYOCK](https://xyock.github.io/xyock/) · [Ayuda](https://xyock.github.io/xyock/help.html)

</div>

---

## Descripción general

XYOCK es un servicio de chat con IA basado en el navegador, diseñado para ayudar con la programación, el aprendizaje de conceptos técnicos y la exploración de ideas. Ofrece una interfaz oscura y sencilla, además de contexto conversacional.

## Funciones principales

- **Chat con IA** — Haz preguntas, explora ideas y recibe ayuda para programar.
- **Asistencia con código** — Solicita código y explicaciones en varios lenguajes de programación.
- **Contexto de conversación** — Continúa una conversación teniendo en cuenta los mensajes anteriores.
- **Recordar preferencias** — Guarda tus preferencias en el navegador y utilízalas en solicitudes posteriores.
- **Chat secreto** — Ofrece una sesión independiente de las conversaciones habituales.
- **Historial de conversaciones** — Guarda y vuelve a abrir conversaciones según la configuración de autenticación y del backend.
- **Herramientas de GitHub** — Facilita flujos de trabajo relacionados con repositorios.
- **Selección de modelos** — Elige entre los modelos de IA configurados en el servicio.

## Tecnologías

- HTML, CSS y JavaScript
- [Supabase](https://supabase.com/) — servicios de backend y Edge Functions
- [Kilo AI](https://kilo.ai/) — pasarela de modelos
- [GitHub Pages](https://pages.github.com/) — alojamiento del frontend

## Desarrollo local

Clona el repositorio:

```bash
git clone https://github.com/xyock/xyock.git
cd xyock
```

Puedes abrir `xyock.html` en el navegador o ejecutar el frontend con un servidor web estático local.

### Editor y ejecutor de código local para macOS

El repositorio incluye un ejecutor de código basado en Piston. Instala Docker Desktop y Python 3 y, desde la carpeta del repositorio, ejecuta:

```bash
chmod +x start-xyock.command
./start-xyock.command
```

Cuando se inicie, podrás usar el editor local en `http://127.0.0.1:8000/`. No ejecutes código que no sea de confianza.

## Despliegue del backend

Las funciones del backend están en `supabase/functions/` y las migraciones de la base de datos en `supabase/migrations/`. Para desplegar en otro proyecto, configura Supabase y la autenticación según tu propio entorno.

**No incluyas claves API privadas ni la clave service-role de Supabase en el código del frontend.** Utiliza secretos del lado del servidor y políticas adecuadas de Row Level Security.

## Privacidad y seguridad

- Las preferencias guardadas se almacenan en el `localStorage` del navegador actual y no se sincronizan automáticamente con otros dispositivos.
- El Chat secreto no utiliza cifrado de extremo a extremo. No introduzcas contraseñas, datos financieros ni otra información sensible.
- El historial depende de la autenticación y de las políticas de base de datos configuradas.
- Revisa y prueba el código generado por IA antes de utilizarlo.

## Estado del proyecto

XYOCK sigue en desarrollo. Algunas integraciones y funciones de cuenta pueden ser experimentales; su disponibilidad depende de la configuración y del progreso del proyecto.

## Contribuciones

Se agradecen los informes de errores, las sugerencias y los Pull Requests. Al informar de un problema, incluye el comportamiento esperado, lo que ocurrió realmente, los pasos para reproducirlo y la información del navegador y del sistema operativo.

## Licencia

Este repositorio todavía no tiene una licencia especificada. Hasta que se añada una, se aplican las reglas de derechos de autor predeterminadas y la reutilización no queda autorizada automáticamente.

---

<div align="center">

<details>
  <summary>🌐 Languages / 言語を選択</summary>

  <p>
    <a href="./README.md">🇺🇸 English</a> ·
    <a href="./README.ko.md">🇰🇷 한국어</a> ·
    <a href="./README.ja.md">🇯🇵 日本語</a> ·
    <a href="./README.zh-CN.md">🇨🇳 简体中文</a>
  </p>
  <p>
    <a href="./README.es.md">🇪🇸 Español</a> ·
    <a href="./README.fr.md">🇫🇷 Français</a> ·
    <a href="./README.de.md">🇩🇪 Deutsch</a> ·
    <a href="./README.pt-BR.md">🇧🇷 Português (Brasil)</a>
  </p>
</details>

</div>
