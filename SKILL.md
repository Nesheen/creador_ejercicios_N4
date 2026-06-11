---
name: creador_ejercicios_N4
description: >
  Automatiza la carga de ejercicios de programación al Banco de Ejercicios de
  la plataforma AI-Native Tutor Socrático (https://tutor.active-ia.com/) usando
  Playwright. Lee archivos TXT con formato estructurado, parsea todos los campos
  pedagógicos (enunciado, test_cases, rúbrica, banco socrático, misconceptions,
  anti-patrones, etc.) y los carga uno a uno en el formulario "Crear manual".
  Trigger: Cuando el usuario quiere cargar, subir o agregar ejercicios al banco
  de ejercicios de la plataforma N4 / tutor.active-ia.com.
license: Apache-2.0
metadata:
  author: gentleman-programming
  version: "1.0"
---

## When to Use

- El usuario quiere cargar ejercicios al banco de ejercicios de tutor.active-ia.com
- Hay archivos TXT con el formato estándar de ejercicios N4 listos para subir
- Se necesita automatizar la carga de múltiples ejercicios en secuencia
- Se quiere poblar una unidad temática nueva (Manejo de errores, Funciones, etc.)

## Parameters (preguntar si no fueron provistos)

| Parámetro | Descripción | Ejemplo |
|-----------|-------------|---------|
| `carpeta` | Ruta a la carpeta que contiene los archivos TXT | `C:\Users\LENOVO\Documents\manejo de errores` |
| `archivos` | Lista de archivos a cargar (en orden) | `ejercicio 2.txt`, `ejercicio 3.txt` |
| `unidad_tematica` | Valor del select de unidad | `manejo_errores` (ver tabla abajo) |
| `dificultades` | Mapa ejercicio → dificultad | `{2: "Basica", 3: "Intermedia"}` |
| `prefijo_titulo` | Prefijo del número en el título | `"Ejercicio N —"` |

### Valores válidos del select Unidad Temática

| Texto visible | Valor en DOM |
|--------------|-------------|
| Secuenciales | `secuenciales` |
| Condicionales | `condicionales` |
| Repetitivas | `repetitivas` |
| Mixtos | `mixtos` |
| Funciones | `funciones` |
| Manejo de errores | `manejo_errores` |
| Manejo de archivos | `manejo_archivos` |
| Estructura de datos | `estructura_datos` |
| Recursividad | `recursividad` |

### Valores válidos del select Dificultad

`Basica` · `Intermedia` · `Avanzada`

---

## Critical Patterns

### 1. Formato del archivo TXT

Cada archivo TXT tiene la siguiente estructura. Los bloques JSON van precedidos
por el prefijo literal `json` (sin espacio) que debe **eliminarse** al parsear:

```
Ejercicio N — Título
Título: Título del ejercicio

Enunciado:
markdown# Título del ejercicio    ← strip "markdown" del inicio
...contenido markdown...

json[                              ← test_cases: array
  { ... }
]
json{                              ← rubrica: objeto con "criterios"
  "criterios": [...]
}
json{                              ← prerequisitos: objeto con "sintacticos"/"conceptuales"
  "sintacticos": [...],
  "conceptuales": [...]
}
json{                              ← tutor_rules: objeto con "prohibido_dar_solucion"
  "prohibido_dar_solucion": true,
  ...
}
json{                              ← banco_preguntas: objeto con "n1","n2","n3","n4"
  "n1": [...],
  "n2": [...],
  ...
}
json[                              ← misconceptions: array con "descripcion","probabilidad_estimada"
  { "descripcion": ..., "probabilidad_estimada": ..., "pregunta_diagnostica": ... }
]
json[                              ← respuesta_pista: array con "nivel","pista"
  { "nivel": 1, "pista": "..." }
]
json{                              ← heuristica_cierre: objeto con "tests_min_pasados","heuristica"
  "tests_min_pasados": N,
  "heuristica": "..."
}
json[                              ← anti_patrones: array con "patron","descripcion","mensaje_orientacion"
  { "patron": ..., "descripcion": ..., "mensaje_orientacion": ... }
]
```

**Orden de los bloques JSON es SIEMPRE fijo** (igual al orden del formulario).

**Si falta el campo `Enunciado:`** → alertar al usuario antes de continuar y
pedirle que lo proporcione. NO cargar el ejercicio sin enunciado.

### 2. Mapa de índices del formulario

El modal "Crear ejercicio" usa `input, textarea` indexados así:

| Índice | Campo | Tipo | Default |
|--------|-------|------|---------|
| 0 | Título | INPUT | — |
| 1 | Enunciado (markdown) | TEXTAREA | — |
| 2 | Código inicial (opcional) | TEXTAREA | vacío |
| — | Unidad temática | SELECT [0] | secuenciales |
| — | Dificultad | SELECT [1] | Sin especificar |
| 3 | test_cases (array) | TEXTAREA | `[]` |
| 4 | rubrica ({criterios:[...]}) | TEXTAREA | `null` |
| 5 | prerequisitos | TEXTAREA | `{sintacticos:[],conceptuales:[]}` |
| 6 | tutor_rules | TEXTAREA | `null` |
| 7 | banco_preguntas (N1-N4) | TEXTAREA | `null` |
| 8 | misconceptions (array) | TEXTAREA | `[]` |
| 9 | respuesta_pista (array) | TEXTAREA | `[]` |
| 10 | heuristica_cierre | TEXTAREA | `null` |
| 11 | anti_patrones (array) | TEXTAREA | `[]` |

### 3. Patrón Playwright para llenar campos React

React requiere click + fill para disparar los eventos correctamente:

```javascript
async function fillReact(fields, idx, value) {
  await fields.nth(idx).click({ clickCount: 3 });
  await fields.nth(idx).fill(value);
}
```

Usar SIEMPRE dentro de `browser_run_code_unsafe` con este helper. Nunca usar
`type` directo sin click previo — React no detecta el cambio.

### 4. Flujo obligatorio por ejercicio

```
1. Leer archivo TXT completo
2. Parsear: título, enunciado, y los 9 bloques JSON (en orden)
3. Validar que todos los campos JSON sean JSON válido — si no, DETENER y alertar
4. Alertar si falta el enunciado — pedir al usuario que lo provea
5. Anunciar: "Cargando Ejercicio N — [Título]..."
6. Navegar / verificar que está en Banco de Ejercicios
7. Click en "Crear manual"
8. Batch 1: Llenar título, enunciado, selects (unidad + dificultad), test_cases, rubrica, prerequisitos
9. Batch 2: Llenar tutor_rules, banco_preguntas, misconceptions, respuesta_pista, heuristica_cierre, anti_patrones
10. Click en "Guardar"
11. Esperar 2s y verificar que el ejercicio aparece en la tabla
12. Confirmar éxito antes de pasar al siguiente
```

**NUNCA cargar el siguiente ejercicio sin confirmar que el anterior fue guardado.**

### 5. Título con número de ejercicio

El título en el formulario SIEMPRE debe incluir el número:
```
"Ejercicio N — Título"
```
Ejemplo: `"Ejercicio 2 — Acceso al Sistema"`

Esto sigue el formato ya establecido en la plataforma (ver ejercicios existentes).

### 6. Login

El login es vía Google (Clerk). NO se puede automatizar — requiere interacción
humana (verificación 2FA / selección de cuenta).

```
1. Navegar a https://tutor.active-ia.com/
2. Esperar confirmación del usuario: "Ya inicié sesión"
3. Tomar snapshot para verificar que la URL cambió a /teacher/...
4. Solo entonces continuar
```

### 7. Verificación de guardado

Después de cada "Guardar", verificar en la tabla:

```javascript
const rows = await page.locator('table tbody tr').all();
for (const row of rows) {
  const text = await row.locator('td').first().textContent();
  if (text && text.includes('Título del ejercicio')) return 'GUARDADO';
}
```

Si no aparece en 3s → tomar screenshot y reportar al usuario.

---

## Step-by-Step Execution

### Paso 1 — Recolectar parámetros

Preguntar al usuario:
- Carpeta con los TXT (si no fue provista en el mensaje)
- Lista de archivos a cargar (o cargar todos los `.txt` de la carpeta, en orden numérico)
- Unidad temática (ver tabla de valores)
- Dificultad para cada ejercicio (o una dificultad común para todos)

### Paso 2 — Leer y parsear todos los archivos ANTES de abrir el navegador

Leer todos los TXT con `Read`. Para cada archivo:
1. Extraer `Título:` de la línea 2
2. Extraer el bloque `Enunciado:` hasta el primer `json[` o `json{`
3. Extraer los 9 bloques JSON en orden, stripeando el prefijo `json`
4. Validar que cada bloque es JSON válido con `JSON.parse()` o equivalente
5. Si algún campo es inválido o está ausente → detener y reportar

### Paso 3 — Login

```
1. browser_navigate → https://tutor.active-ia.com/
2. Informar al usuario: "Completá el login con Google y avisame cuando estés adentro."
3. PAUSAR y esperar confirmación del usuario
4. browser_snapshot → verificar URL /teacher/...
```

### Paso 4 — Por cada ejercicio (en orden)

```
1. Anunciar: "Cargando Ejercicio N — [Título]..."
2. Si no está en /teacher/ejercicios → click "Banco de ejercicios" en sidebar
3. Click "Crear manual"
4. Ejecutar Batch 1 (básicos + JSON iniciales) con run_code_unsafe
5. Ejecutar Batch 2 (pedagogía PID-UTN) con run_code_unsafe
6. Click "Guardar"
7. Verificar guardado en tabla
8. Reportar: "✅ Ejercicio N guardado" o "❌ Error — ver screenshot"
```

### Paso 5 — Reporte final

```
=== CARGA COMPLETADA ===
✅ Guardados exitosamente: N
❌ Con errores: M

GUARDADOS:
  - Ejercicio 2 — Acceso al Sistema (Básica)
  - Ejercicio 3 — Registro de Temperatura (Intermedia)
  ...

ERRORES (revisar manualmente):
  - Ejercicio N — Título — motivo del error
```

---

## Commands

```bash
# Verificar Playwright MCP disponible
# Herramientas necesarias (cargar con ToolSearch si no están disponibles):
# - mcp__plugin_playwright_playwright__browser_navigate
# - mcp__plugin_playwright_playwright__browser_snapshot
# - mcp__plugin_playwright_playwright__browser_click
# - mcp__plugin_playwright_playwright__browser_run_code_unsafe
# - mcp__plugin_playwright_playwright__browser_take_screenshot
# - mcp__plugin_playwright_playwright__browser_wait_for
```

---

## Resources

- **Mapa del formulario**: See [assets/form_field_map.md](assets/form_field_map.md)
- **Template de archivo TXT**: See [assets/ejercicio_template.txt](assets/ejercicio_template.txt)
- **Script de parseo JS**: See [assets/parse_ejercicio.js](assets/parse_ejercicio.js)
