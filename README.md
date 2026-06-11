# 🤖 creador_ejercicios_N4

> Claude Code skill para automatizar la carga de ejercicios de programación al Banco de Ejercicios de la plataforma [AI-Native Tutor Socrático](https://tutor.active-ia.com/) usando Playwright.

---

## ¿Qué hace esta skill?

Automatiza el proceso completo de cargar ejercicios N4 a la plataforma **tutor.active-ia.com**:

1. Lee archivos `.txt` con el formato estándar de ejercicios N4
2. Parsea todos los campos pedagógicos (enunciado, test cases, rúbrica, banco socrático, misconceptions, anti-patrones, etc.)
3. Llena el formulario "Crear manual" del Banco de Ejercicios con Playwright
4. Verifica que cada ejercicio fue guardado correctamente antes de continuar con el siguiente
5. Genera un reporte final con el estado de cada carga

## ¿Cuándo se activa?

Claude Code carga esta skill automáticamente cuando detecta cualquiera de estos contextos:

- "Cargar ejercicios a tutor.active-ia.com"
- "Banco de ejercicios N4"
- "Crear ejercicios Playwright"

---

## Estructura del proyecto

```
creador_ejercicios_N4/
├── SKILL.md                    ← Instrucciones para Claude Code
└── assets/
    ├── form_field_map.md       ← Mapa de índices del formulario
    ├── ejercicio_template.txt  ← Template de archivo TXT
    └── parse_ejercicio.js      ← Lógica de parseo + helper de Playwright
```

---

## Formato del archivo TXT

Cada ejercicio se describe en un archivo `.txt` con la siguiente estructura:

```
Ejercicio 2 — Acceso al Sistema
Título: Acceso al Sistema

Enunciado:
markdown# Acceso al Sistema

Descripción del ejercicio en markdown...

json[
  { "input": "...", "expected_output": "...", "description": "caso normal" }
]
json{
  "criterios": [{ "nombre": "...", "descripcion": "...", "peso": 50 }]
}
json{
  "sintacticos": ["try/except"], "conceptuales": ["Jerarquía de excepciones"]
}
json{ "prohibido_dar_solucion": true, "estilo": "socrático" }
json{ "n1": [...], "n2": [...], "n3": [...], "n4": [...] }
json[{ "descripcion": "...", "probabilidad_estimada": 0.7, "pregunta_diagnostica": "..." }]
json[{ "nivel": 1, "pista": "..." }]
json{ "tests_min_pasados": 3, "heuristica": "..." }
json[{ "patron": "...", "descripcion": "...", "mensaje_orientacion": "..." }]
```

> El prefijo `json` antes de cada bloque es parte del formato — Claude lo stripea automáticamente al parsear.

---

## Mapa de campos del formulario

| Índice | Campo | Descripción |
|--------|-------|-------------|
| 0 | Título | `"Ejercicio N — Título"` |
| 1 | Enunciado | Markdown completo del enunciado |
| 2 | Código inicial | Scaffold opcional (dejar vacío) |
| select[0] | Unidad temática | `manejo_errores`, `funciones`, etc. |
| select[1] | Dificultad | `Basica` · `Intermedia` · `Avanzada` |
| 3 | test_cases | Array JSON de casos de prueba |
| 4 | rubrica | Objeto JSON con criterios de evaluación |
| 5 | prerequisitos | Conocimientos sintácticos y conceptuales |
| 6 | tutor_rules | Reglas del tutor socrático |
| 7 | banco_preguntas | Preguntas N1-N4 para el diálogo socrático |
| 8 | misconceptions | Errores conceptuales esperados |
| 9 | respuesta_pista | Pistas por nivel de ayuda |
| 10 | heuristica_cierre | Criterio de cierre del diálogo |
| 11 | anti_patrones | Patrones de código a detectar y redirigir |

---

## Patrones críticos de Playwright

### React form fill

```javascript
// React REQUIERE click() antes de fill() para disparar eventos correctamente
async function f(idx, val) {
  await fields.nth(idx).click({ clickCount: 3 });
  await fields.nth(idx).fill(val);
}
```

### Selectores que funcionan

```javascript
// ✅ Correcto
dialog.locator('button', { hasText: 'Guardar' }).click()

// ❌ No funciona en Playwright MCP
dialog.locator('button:has-text("Guardar")').click()
```

### Valores reales del DOM (no el texto visible)

```javascript
// Unidad temática
select.selectOption('manejo_errores')  // ← underscore, NO hyphen

// Dificultad
select.selectOption('Basica')          // ← primera letra mayúscula
select.selectOption('Intermedia')
select.selectOption('Avanzada')
```

---

## Requisitos

- [Claude Code](https://claude.ai/code) con Playwright MCP habilitado
- Cuenta en [tutor.active-ia.com](https://tutor.active-ia.com/) con rol `teacher`
- Login con Google (Clerk) — paso manual, no automatizable

---

## Instalación

1. Cloná este repo en tu carpeta de skills de Claude Code:

```bash
cd ~/.claude/skills
git clone https://github.com/Nesheen/creador_ejercicios_N4.git
```

2. Registrá la skill en tu `~/.claude/CLAUDE.md`:

```markdown
## Skills (Auto-load based on context)

| Context | Read this file |
| ------- | -------------- |
| Cargar ejercicios a tutor.active-ia.com, banco de ejercicios N4, crear ejercicios Playwright | `~/.claude/skills/creador_ejercicios_N4/SKILL.md` |
```

3. Listo. La próxima vez que le pidas a Claude cargar ejercicios, va a cargar la skill automáticamente.

---

## Uso

Simplemente decile a Claude lo que querés hacer:

```
"Cargá los ejercicios de la carpeta 'C:\Documents\funciones' 
 a la unidad temática funciones, dificultades: ej1=Básica, ej2=Intermedia"
```

Claude va a:
- Leer y validar todos los TXT antes de abrir el navegador
- Alertarte si algún archivo tiene datos faltantes o JSON inválido
- Pedirte que hagas el login con Google y avisés cuando estés adentro
- Cargar cada ejercicio, verificar el guardado y continuar
- Reportarte el resultado de cada uno al final

---

## Plataforma

Esta skill fue diseñada para la plataforma **AI-Native Tutor Socrático** — un tutor educativo para Python que usa IA para guiar a los estudiantes sin darles la solución directamente.

El banco de ejercicios N4 maneja el ciclo pedagógico completo:
- Enunciado estructurado
- Test cases automatizados
- Banco socrático por niveles (N1-N4)
- Detección de misconceptions
- Sistema de pistas graduadas
- Rúbrica de evaluación

---

<p align="center">
  Hecho con 🧠 + Playwright + Claude Code
</p>
