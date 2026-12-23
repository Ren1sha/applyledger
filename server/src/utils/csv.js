/**
 * Neutralizes spreadsheet formula injection (CWE-1236) and formats a single CSV cell.
 */
export function escapeCsvCell(value) {
  if (value === null || value === undefined) return '';
  let str = String(value);
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\n\r]/.test(str)) {
    str = `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildApplicationsCsv(applications) {
  const headers = [
    'Company',
    'Role',
    'Status',
    'Priority',
    'Work Mode',
    'Location',
    'Salary Min',
    'Salary Max',
    'Currency',
    'Source',
    'Applied Date',
    'Follow-up Date',
    'Interview Count',
    'Tags',
    'Job URL',
    'Updated At',
  ];

  const rows = applications.map((app) => [
    app.company,
    app.role,
    app.status,
    app.priority,
    app.workMode,
    app.location,
    app.salaryMin ?? '',
    app.salaryMax ?? '',
    app.currency,
    app.source,
    app.appliedDate ? new Date(app.appliedDate).toISOString().slice(0, 10) : '',
    app.followUpDate ? new Date(app.followUpDate).toISOString().slice(0, 10) : '',
    Array.isArray(app.interviews) ? app.interviews.length : 0,
    Array.isArray(app.tags) ? app.tags.join('; ') : '',
    app.jobUrl,
    app.updatedAt ? new Date(app.updatedAt).toISOString() : '',
  ]);

  return [headers, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\r\n');
}
