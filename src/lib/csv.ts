/**
 * Utility functions for exporting and importing CSV data.
 */

/** Converts headers and a 2D array of rows into properly escaped CSV text. */
export function toCsv(
  headers: string[],
  rows: (string | number | boolean | null | undefined)[][]
): string {
  const escapeCell = (val: unknown): string => {
    const s = String(val ?? '');
    return /[,"\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };

  const head = headers.map(escapeCell).join(',');
  const body = rows.map((r) => r.map(escapeCell).join(',')).join('\n');
  return head + (body ? '\n' + body : '');
}

/** Parses standard CSV text into an array of row objects keyed by header names. */
export function csvToObjects(rawCsv: string): Record<string, string>[] {
  const text = rawCsv.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const lines: string[][] = [];
  let currentRow: string[] = [''];
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const nextChar = text[i + 1];

    if (inQuotes) {
      if (char === '"' && nextChar === '"') {
        currentRow[currentRow.length - 1] += '"';
        i++; // Skip escaped quote
      } else if (char === '"') {
        inQuotes = false;
      } else {
        currentRow[currentRow.length - 1] += char;
      }
    } else {
      if (char === '"') {
        inQuotes = true;
      } else if (char === ',') {
        currentRow.push('');
      } else if (char === '\n') {
        lines.push(currentRow);
        currentRow = [''];
      } else {
        currentRow[currentRow.length - 1] += char;
      }
    }
  }

  if (currentRow.length > 1 || currentRow[0] !== '') {
    lines.push(currentRow);
  }

  if (lines.length < 2) return [];

  const headers = lines[0].map((h) => h.trim());
  return lines.slice(1).map((cols) => {
    const rowObj: Record<string, string> = {};
    headers.forEach((h, idx) => {
      rowObj[h] = cols[idx] !== undefined ? cols[idx].trim() : '';
    });
    return rowObj;
  });
}

/** Triggers a client-side browser download for generated text/CSV files. */
export function downloadText(
  filename: string,
  content: string,
  mimeType = 'text/csv;charset=utf-8;'
): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
