# Form Field Map — Banco de Ejercicios (tutor.active-ia.com)

Modal: "Crear ejercicio manual"
Locator base: `page.locator('[role="dialog"]')`
Fields locator: `dialog.locator('input, textarea')`

## Field Index Table

| Índice | Campo | Tipo HTML | Descripción |
|--------|-------|-----------|-------------|
| 0 | Título | `<input>` | Título del ejercicio. Formato: `"Ejercicio N — Título"` |
| 1 | Enunciado | `<textarea>` | Enunciado completo en markdown. Strip prefijo `markdown` del TXT. |
| 2 | Código inicial | `<textarea>` | Scaffold opcional. Dejar vacío si no aplica. (placeholder: "# Scaffold opcional") |
| 3 | test_cases | `<textarea>` | Array JSON `[{input:..., expected_output:...}]` |
| 4 | rubrica | `<textarea>` | Objeto JSON `{"criterios": [...]}` |
| 5 | prerequisitos | `<textarea>` | Objeto JSON `{"sintacticos": [...], "conceptuales": [...]}` |
| 6 | tutor_rules | `<textarea>` | Objeto JSON con reglas del tutor socrático |
| 7 | banco_preguntas | `<textarea>` | Objeto JSON `{"n1": [...], "n2": [...], "n3": [...], "n4": [...]}` |
| 8 | misconceptions | `<textarea>` | Array JSON `[{"descripcion": ..., "probabilidad_estimada": ..., "pregunta_diagnostica": ...}]` |
| 9 | respuesta_pista | `<textarea>` | Array JSON `[{"nivel": 1, "pista": "..."}]` |
| 10 | heuristica_cierre | `<textarea>` | Objeto JSON `{"tests_min_pasados": N, "heuristica": "..."}` |
| 11 | anti_patrones | `<textarea>` | Array JSON `[{"patron": ..., "descripcion": ..., "mensaje_orientacion": ...}]` |

## Select Fields

```javascript
// Unidad temática → select[0]
dialog.locator('select').nth(0).selectOption('manejo_errores')
// Valores: secuenciales | condicionales | repetitivas | mixtos | funciones
//          manejo_errores | manejo_archivos | estructura_datos | recursividad

// Dificultad → select[1]
dialog.locator('select').nth(1).selectOption('Basica')
// Valores: Basica | Intermedia | Avanzada
```

## React Fill Pattern

```javascript
const dialog = page.locator('[role="dialog"]');
const fields = dialog.locator('input, textarea');

async function f(idx, val) {
  await fields.nth(idx).click({ clickCount: 3 });
  await fields.nth(idx).fill(val);
}
```

## Save Button

```javascript
await dialog.locator('button', { hasText: 'Guardar' }).click();
```

Note: CSS `:has-text()` pseudo-class NO funciona con Playwright. Usar la API `{ hasText: '...' }`.

## Verify Save

```javascript
await page.waitForTimeout(2000);
const rows = await page.locator('table tbody tr').all();
for (const row of rows) {
  const text = await row.locator('td').first().textContent();
  if (text && text.includes('keyword_del_titulo')) return 'GUARDADO: ' + text.trim();
}
return 'NO ENCONTRADO';
```

## Batch Split (recommended)

Para evitar timeouts, dividir el fill en dos llamadas a `run_code_unsafe`:

**Batch 1**: idx 0 (título), idx 1 (enunciado), idx 2 (vacío), select[0], select[1], idx 3 (test_cases), idx 4 (rubrica), idx 5 (prerequisitos)

**Batch 2**: idx 6 (tutor_rules), idx 7 (banco_preguntas), idx 8 (misconceptions), idx 9 (respuesta_pista), idx 10 (heuristica_cierre), idx 11 (anti_patrones)
