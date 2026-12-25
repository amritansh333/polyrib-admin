export function downloadCsv(filename: string, rows: unknown[]) {
  const records = rows.map((row) =>
    row && typeof row === 'object' ? (row as Record<string, unknown>) : {}
  );
  const headers = Array.from(new Set(records.flatMap((row) => Object.keys(row))));
  const body = records.map((row) =>
    headers
      .map((header) => {
        const value = row[header] ?? '';
        return `"${String(value).replace(/"/g, '""')}"`;
      })
      .join(',')
  );
  const blob = new Blob([[headers.join(','), ...body].join('\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}
