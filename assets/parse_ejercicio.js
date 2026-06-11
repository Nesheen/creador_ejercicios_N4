/**
 * Parser de archivos TXT de ejercicios N4.
 * Úsalo como referencia para implementar el parseo en Playwright.
 *
 * Formato esperado del TXT:
 *   - Línea 1: "Ejercicio N — Título"
 *   - Línea 2: "Título: ..."
 *   - Bloque "Enunciado:" hasta el primer bloque json
 *   - 9 bloques JSON en orden fijo, cada uno precedido por "json" (sin espacio)
 */

const JSON_BLOCK_ORDER = [
  'test_cases',
  'rubrica',
  'prerequisitos',
  'tutor_rules',
  'banco_preguntas',
  'misconceptions',
  'respuesta_pista',
  'heuristica_cierre',
  'anti_patrones',
];

/**
 * @param {string} content - Contenido completo del archivo TXT
 * @returns {{ titulo, enunciado, campos: Object, errors: string[] }}
 */
function parseEjercicio(content) {
  const errors = [];
  const lines = content.split('\n');

  // 1. Extraer título (línea 2 con "Título:")
  const tituloLine = lines.find(l => l.startsWith('Título:'));
  const titulo = tituloLine ? tituloLine.replace('Título:', '').trim() : null;
  if (!titulo) errors.push('No se encontró "Título:" en el archivo');

  // 2. Extraer enunciado (entre "Enunciado:\n" y el primer bloque "json")
  const enunciadoMatch = content.match(/Enunciado:\n([\s\S]*?)(?=\njson[\[{])/);
  let enunciado = null;
  if (enunciadoMatch) {
    enunciado = enunciadoMatch[1].trim();
    // Strip prefijo "markdown" si está al inicio
    if (enunciado.startsWith('markdown')) {
      enunciado = enunciado.slice('markdown'.length);
    }
  } else {
    errors.push('No se encontró el bloque "Enunciado:" o está malformado. Proveer manualmente.');
  }

  // 3. Extraer los 9 bloques JSON en orden
  // Cada bloque empieza con "json[" o "json{" y termina con "]" o "}" al inicio de línea
  const jsonBlockRegex = /\njson([\[{][\s\S]*?[\]}])(?=\njson[\[{]|\s*$)/g;
  const rawBlocks = [];
  let match;
  while ((match = jsonBlockRegex.exec(content)) !== null) {
    rawBlocks.push(match[1].trim());
  }

  if (rawBlocks.length !== 9) {
    errors.push(`Se esperaban 9 bloques JSON, se encontraron ${rawBlocks.length}`);
  }

  const campos = {};
  rawBlocks.forEach((raw, i) => {
    const fieldName = JSON_BLOCK_ORDER[i] || `campo_${i}`;
    try {
      JSON.parse(raw); // Validar que es JSON válido
      campos[fieldName] = raw;
    } catch (e) {
      errors.push(`JSON inválido en bloque ${i + 1} (${fieldName}): ${e.message}`);
      campos[fieldName] = raw; // Guardar igual para inspección
    }
  });

  return { titulo, enunciado, campos, errors };
}

// ─── Playwright fill script (pegar en run_code_unsafe) ───────────────────────

async function fillEjercicio(page, { titulo, enunciado, campos, unidad, dificultad, numero }) {
  const dialog = page.locator('[role="dialog"]');
  const fields = dialog.locator('input, textarea');

  async function f(idx, val) {
    await fields.nth(idx).click({ clickCount: 3 });
    await fields.nth(idx).fill(val || '');
  }

  const tituloConNumero = `Ejercicio ${numero} — ${titulo}`;

  // Batch 1: campos básicos + primeros JSON
  await f(0, tituloConNumero);
  await f(1, enunciado);
  await f(2, ''); // código inicial vacío
  await dialog.locator('select').nth(0).selectOption(unidad);
  await dialog.locator('select').nth(1).selectOption(dificultad);
  await f(3, campos.test_cases);
  await f(4, campos.rubrica);
  await f(5, campos.prerequisitos);

  // Batch 2: pedagogía socrática
  await f(6, campos.tutor_rules);
  await f(7, campos.banco_preguntas);
  await f(8, campos.misconceptions);
  await f(9, campos.respuesta_pista);
  await f(10, campos.heuristica_cierre);
  await f(11, campos.anti_patrones);

  // Guardar
  await dialog.locator('button', { hasText: 'Guardar' }).click();
  await page.waitForTimeout(2000);

  // Verificar
  const rows = await page.locator('table tbody tr').all();
  for (const row of rows) {
    const text = await row.locator('td').first().textContent();
    if (text && text.includes(titulo.split(' ')[0])) return `GUARDADO: ${text.trim()}`;
  }
  return 'NO_VERIFICADO';
}
