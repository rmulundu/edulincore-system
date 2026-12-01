import * as XLSX from 'xlsx';

export interface ExcelSheetSpec {
  name: string;
  rows: Array<Array<string | number>>;
  colWidths?: number[];
}

export function downloadWorkbook(filename: string, sheets: ExcelSheetSpec[]) {
  const wb = XLSX.utils.book_new();
  for (const sheet of sheets) {
    const ws = XLSX.utils.aoa_to_sheet(sheet.rows);
    if (sheet.colWidths) {
      ws['!cols'] = sheet.colWidths.map((wch) => ({ wch }));
    }
    XLSX.utils.book_append_sheet(wb, ws, sheet.name.slice(0, 31));
  }
  XLSX.writeFile(wb, filename);
}

export interface ParsedExcelRow {
  rowNumber: number; // 1-indexed Excel row number
  values: Record<string, string>;
}

export type StrictExcelParseResult =
  | {
      ok: true;
      headers: string[];
      rows: ParsedExcelRow[];
    }
  | {
      ok: false;
      errors: string[];
    };

function normalizeHeader(value: unknown): string {
  return String(value ?? '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

function cellToString(value: unknown): string {
  if (value === null || value === undefined) return '';
  return String(value).trim();
}

export async function parseExcelFileStrict(
  file: File,
  requiredHeaders: string[],
  optionalHeaders: string[] = []
): Promise<StrictExcelParseResult> {
  const errors: string[] = [];

  let buffer: ArrayBuffer;
  try {
    buffer = await file.arrayBuffer();
  } catch {
    return {
      ok: false,
      errors: ['Unable to read the selected file. Please choose a valid .xlsx, .xls, or .csv file.'],
    };
  }

  let workbook: XLSX.WorkBook;
  try {
    workbook = XLSX.read(buffer, { type: 'array', cellDates: false });
  } catch {
    return {
      ok: false,
      errors: ['The file could not be opened as an Excel spreadsheet. Please download the official template and try again.'],
    };
  }

  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    return {
      ok: false,
      errors: ['The uploaded Excel workbook has no worksheets.'],
    };
  }

  const ws = workbook.Sheets[firstSheetName];
  const rawMatrix = XLSX.utils.sheet_to_json<unknown[]>(ws, {
    header: 1,
    defval: '',
    blankrows: true,
    raw: false,
    dateNF: 'yyyy-mm-dd',
  });

  if (!rawMatrix || rawMatrix.length === 0) {
    return {
      ok: false,
      errors: ['The spreadsheet is empty. Download the guided template and fill in all rows first.'],
    };
  }

  const headerRowRaw = Array.isArray(rawMatrix[0]) ? rawMatrix[0] : [];

  // Trim trailing empty header columns
  let lastHeaderCol = -1;
  for (let c = 0; c < headerRowRaw.length; c++) {
    if (cellToString(headerRowRaw[c]) !== '') {
      lastHeaderCol = c;
    }
  }

  if (lastHeaderCol < 0) {
    return {
      ok: false,
      errors: ['Row 1 (column headers) is completely blank. Use the guided Excel template.'],
    };
  }

  const headers: string[] = [];
  const headerIndexMap = new Map<string, number>();

  for (let c = 0; c <= lastHeaderCol; c++) {
    const rawHeader = cellToString(headerRowRaw[c]);
    if (!rawHeader) {
      errors.push(
        `Column ${c + 1} has a blank header in Row 1. Blank header columns are not allowed.`
      );
      headers.push('');
      continue;
    }
    const norm = normalizeHeader(rawHeader);
    if (headerIndexMap.has(norm)) {
      errors.push(`Duplicate column header "${rawHeader}" found in Row 1.`);
      headers.push(norm);
      continue;
    }
    headers.push(norm);
    headerIndexMap.set(norm, c);
  }

  const allowedSet = new Set([
    ...requiredHeaders.map((h) => normalizeHeader(h)),
    ...optionalHeaders.map((h) => normalizeHeader(h)),
  ]);

  for (const reqHeader of requiredHeaders) {
    const norm = normalizeHeader(reqHeader);
    if (!headerIndexMap.has(norm)) {
      errors.push(`Missing required column "${reqHeader}" in Row 1.`);
    }
  }

  for (const h of headers) {
    if (h && !allowedSet.has(h)) {
      errors.push(
        `Unexpected column "${h}" found in Row 1. Please align your columns exactly with the guided template.`
      );
    }
  }

  // Find the last row index that contains any non-empty cell so trailing empty Excel formatting rows are ignored
  let lastPopulatedRowIdx = 0;
  for (let r = 1; r < rawMatrix.length; r++) {
    const row = Array.isArray(rawMatrix[r]) ? rawMatrix[r] : [];
    const hasAnyValue = row.some((cell) => cellToString(cell) !== '');
    if (hasAnyValue) {
      lastPopulatedRowIdx = r;
    }
  }

  if (lastPopulatedRowIdx < 1) {
    errors.push('No data rows found below the header row. Fill in at least one row before importing.');
    return { ok: false, errors };
  }

  const parsedRows: ParsedExcelRow[] = [];

  for (let r = 1; r <= lastPopulatedRowIdx; r++) {
    const excelRowNum = r + 1;
    const row = Array.isArray(rawMatrix[r]) ? rawMatrix[r] : [];
    const hasAnyValue = row.some((cell) => cellToString(cell) !== '');

    if (!hasAnyValue) {
      errors.push(
        `Row ${excelRowNum} is completely blank. No blank rows are allowed inside the file — delete empty rows and re-upload.`
      );
      continue;
    }

    // Reject stray values in columns beyond the last header column
    for (let c = lastHeaderCol + 1; c < row.length; c++) {
      if (cellToString(row[c]) !== '') {
        errors.push(
          `Row ${excelRowNum}, Column ${c + 1} contains data under a blank/missing header.`
        );
      }
    }

    const values: Record<string, string> = {};
    for (let c = 0; c <= lastHeaderCol; c++) {
      const normKey = headers[c];
      if (!normKey) continue;
      values[normKey] = cellToString(row[c]);
    }

    parsedRows.push({
      rowNumber: excelRowNum,
      values,
    });
  }

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    headers,
    rows: parsedRows,
  };
}
