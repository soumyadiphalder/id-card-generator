import { createDefaultCardData } from '../config/cardSchema.js';

export const SAMPLE_CSV_CONTENT = [
  'profileType,fullName,role,department,idNumber,rollNumber,course,semester,section,academicYear,dob,guardianPhone,email,phone,bloodGroup,issueDate,expiryDate,orgName',
  'student,Ananya Verma,B.Tech CSE,School of Engineering,STU-2026-1001,CS-1001,B.Tech CSE,Sem IV,Sec A,2026-2030,2005-08-14,+91 98100 54321,ananya@campus.edu,+91 98765 43210,O+,2026-07-01,2030-06-30,HORIZON INSTITUTE OF TECH',
  'student,Rohan Mehta,BBA Finance,School of Management,STU-2026-1002,MG-1002,BBA,Sem II,Sec B,2026-2029,2006-03-22,+91 98222 33445,rohan@campus.edu,+91 98111 22334,A+,2026-07-01,2029-06-30,HORIZON INSTITUTE OF TECH',
].join('\n');

function splitCsvLine(line) {
  const cells = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      cells.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
}

const KNOWN_KEYS = new Set([
  'profileType', 'fullName', 'role', 'department', 'idNumber', 'rollNumber',
  'course', 'semester', 'section', 'academicYear', 'dob', 'guardianPhone',
  'email', 'phone', 'bloodGroup', 'issueDate', 'expiryDate', 'address',
  'orgName', 'orgTagline', 'backNotes', 'backEmergencyContact',
  'photo', 'logo', 'signature',
]);

export function parseCsvToCards(csvText, baseCard = {}) {
  const lines = csvText
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length < 2) {
    throw new Error('CSV must include a header row and at least one data row.');
  }

  const headers = splitCsvLine(lines[0]);
  const cards = [];

  for (let r = 1; r < lines.length; r += 1) {
    const values = splitCsvLine(lines[r]);
    const overrides = { customFields: [] };

    headers.forEach((header, idx) => {
      const value = values[idx] ?? '';
      if (!header) return;
      if (KNOWN_KEYS.has(header)) {
        overrides[header] = value;
      } else {
        overrides.customFields.push({
          key: header.toLowerCase().replace(/[^a-z0-9_]/g, '_'),
          label: header,
          value,
        });
      }
    });

    cards.push(createDefaultCardData({
      ...baseCard,
      ...overrides,
      id: `batch_${Date.now()}_${r}`,
      selected: true,
    }));
  }

  return cards;
}

export function downloadSampleCsv() {
  const blob = new Blob([SAMPLE_CSV_CONTENT], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'id-cards-batch-template.csv';
  a.click();
  URL.revokeObjectURL(url);
}
