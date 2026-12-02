/**
 * RupeeRoot — Indian UPI / Bank CSV Statement Importer & Categorizer
 *
 * Handles real-world quirks in Indian bank CSV exports (HDFC, SBI, ICICI,
 * Axis, Kotak, etc.):
 *   1. UTF-8 BOM (\uFEFF) and mixed CRLF/LF line endings.
 *   2. Bank metadata preamble/footer rows before/after the CSV header row.
 *   3. RFC-4180 quoted fields containing commas (e.g. "UPI/123/ZOMATO, BLR")
 *      and Indian comma-grouped currency strings (e.g. "1,25,000.50", "₹450").
 *   4. Diverse Indian date formats (DD/MM/YYYY, DD-MM-YYYY, DD-MMM-YYYY, etc.).
 *   5. Deterministic regex/keyword categorization for Indian merchants.
 *   6. Deterministic SHA-256 import_hash generation to prevent duplicate imports
 *      when uploading overlapping bank statements.
 */

const MONTH_MAP = {
  jan: '01', feb: '02', mar: '03', apr: '04',
  may: '05', jun: '06', jul: '07', aug: '08',
  sep: '09', sept: '09', oct: '10', nov: '11', dec: '12',
};

/**
 * Deterministic Indian merchant & narration categorization rules.
 * Ordered by specificity so UPI/merchant keywords match before generic ones.
 */
const EXPENSE_RULES = [
  {
    category: 'Food',
    pattern: /\b(zomato|swiggy|blinkit|zepto|instamart|bigbasket|grofers|dmart|dominos|pizza\s*hut|mcdonalds|kfc|starbucks|cafe|chai|bakery|restaurant|haldiram|bikanervala|eatclub|faasos)\b/i,
  },
  {
    category: 'Transport',
    pattern: /\b(irctc|uber|ola|rapido|yatri|namma\s*yatri|metro|dmrc|bmrcl|fastag|nhai|petrol|diesel|hpcl|bpcl|iocl|indian\s*oil|shell|makemytrip|goibibo|indigo|air\s*india|vistara|redbus)\b/i,
  },
  {
    category: 'Utilities',
    pattern: /\b(electricity|bescom|tata\s*power|adani\s*elec|msedcl|torrent\s*power|jio|airtel|vodafone|\bvi\b|bsnl|broadband|act\s*fibernet|hathway|indane|bharatgas|hp\s*gas|mahanagar|water\s*bill|recharge|dth|tataplay|bbps)\b/i,
  },
  {
    category: 'Shopping',
    pattern: /\b(amazon|flipkart|myntra|ajio|nykaa|meesho|reliance\s*retail|croma|vijay\s*sales|decathlon|ikea|westside|zudio|lifestyle|shoppers\s*stop)\b/i,
  },
  {
    category: 'Health',
    pattern: /\b(apollo|pharmeasy|1mg|netmeds|practo|hospital|clinic|pharmacy|medical|chemist|diagnostic|lal\s*path|thyrocare|medplus)\b/i,
  },
  {
    category: 'Entertainment',
    pattern: /\b(bookmyshow|pvr|inox|netflix|spotify|hotstar|jiohotstar|prime\s*video|youtube|sony\s*liv|zee5|steam|playstation)\b/i,
  },
  {
    category: 'Housing',
    pattern: /\b(rent|nobroker|mygate|adda|society\s*maint|maintenance|landlord)\b/i,
  },
  {
    category: 'Investments',
    pattern: /\b(zerodha|groww|upstox|kuvera|coin|mutual\s*fund|\bsip\b|\bnps\b|\bppf\b|angel\s*one|icicidirect)\b/i,
  },
  {
    category: 'Education',
    pattern: /\b(school|college|tuition|udemy|coursera|byjus|upgrad|unacademy|books|stationery)\b/i,
  },
];

const INCOME_RULES = [
  {
    category: 'Salary',
    pattern: /\b(salary|sal\s*cr|payroll|stipend)\b/i,
  },
  {
    category: 'Investment',
    pattern: /\b(dividend|interest\s*cr|int\.?\s*pd|redemption|maturity)\b/i,
  },
  {
    category: 'Refund',
    pattern: /\b(refund|reversal|cashback|chargeback)\b/i,
  },
  {
    category: 'Freelance',
    pattern: /\b(freelance|consult|invoice|upwork|fiverr)\b/i,
  },
];

/**
 * Parses a single CSV line using an RFC-4180 state machine so commas inside
 * double-quoted narrations or Indian formatted numbers ("1,25,000.00") are
 * preserved intact.
 */
function parseCsvLine(line) {
  const fields = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];

    if (inQuotes) {
      if (ch === '"') {
        // Escaped double quote ("") inside a quoted field
        if (i + 1 < line.length && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        current += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      fields.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }

  fields.push(current.trim());
  return fields;
}

/**
 * Normalizes Indian bank currency/amount strings into a finite non-negative number.
 * Edge cases: "₹1,25,000.50", "Rs. 450", "(1,200.00)", "-", "", "0.00 Dr"
 */
export function parseIndianAmount(raw) {
  if (raw === null || raw === undefined) return 0;
  const cleaned = String(raw)
    .replace(/[\u20B9,]/g, '') // Strip ₹ and thousand/lakh commas
    .replace(/\b(INR|Rs\.?|Cr|Dr)\b/gi, '')
    .replace(/[()]/g, '')
    .trim();

  if (!cleaned || cleaned === '-' || cleaned === '--') return 0;
  const value = Number.parseFloat(cleaned);
  return Number.isFinite(value) ? Math.abs(value) : 0;
}

/**
 * Normalizes common Indian bank date formats to ISO YYYY-MM-DD.
 * Supports:
 *   - YYYY-MM-DD
 *   - DD/MM/YYYY, DD-MM-YYYY, DD.MM.YYYY
 *   - DD/MM/YY, DD-MM-YY (assumes 20xx)
 *   - DD-MMM-YYYY, DD MMM YYYY (e.g. 15-Nov-2026)
 */
export function normalizeIndianDate(raw) {
  if (!raw) return null;
  const value = String(raw).trim().split(/\s+/)[0]; // Drop trailing time if present

  // ISO YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return value;
  }

  // DD/MM/YYYY or DD-MM-YYYY or DD.MM.YYYY (2 or 4 digit year)
  const numericMatch = value.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})$/);
  if (numericMatch) {
    const day = numericMatch[1].padStart(2, '0');
    const month = numericMatch[2].padStart(2, '0');
    const year = numericMatch[3].length === 2 ? `20${numericMatch[3]}` : numericMatch[3];
    if (Number(month) >= 1 && Number(month) <= 12 && Number(day) >= 1 && Number(day) <= 31) {
      return `${year}-${month}-${day}`;
    }
  }

  // DD-MMM-YYYY or DD-MMM-YY
  const alphaMatch = String(raw).trim().match(/^(\d{1,2})[\s/-]([A-Za-z]{3,4})[\s/-](\d{2,4})/);
  if (alphaMatch) {
    const day = alphaMatch[1].padStart(2, '0');
    const month = MONTH_MAP[alphaMatch[2].toLowerCase()];
    const year = alphaMatch[3].length === 2 ? `20${alphaMatch[3]}` : alphaMatch[3];
    if (month) {
      return `${year}-${month}-${day}`;
    }
  }

  return null;
}

/**
 * Categorizes a transaction deterministically using Indian merchant & UPI patterns.
 */
export function categorizeTransaction(narration, type = 'expense') {
  const text = String(narration || '');
  const rules = type === 'income' ? INCOME_RULES : EXPENSE_RULES;

  for (const rule of rules) {
    if (rule.pattern.test(text)) {
      return rule.category;
    }
  }

  return 'Other';
}

/**
 * Infers payment method ('UPI' | 'Bank' | 'Cash') from bank narration.
 */
export function detectPaymentMethod(narration) {
  const text = String(narration || '');
  if (/\b(upi|gpay|phonepe|paytm|bhim|vpa)\b/i.test(text) || /@/i.test(text)) {
    return 'UPI';
  }
  if (/\b(atm|cash\s*wdl|self\s*cash)\b/i.test(text)) {
    return 'Cash';
  }
  return 'Bank';
}

/**
 * Computes a deterministic SHA-256 hex digest for deduplication.
 * Uses Web Crypto API when available (Browser / Edge / Node 19+) with a
 * synchronous FNV-1a fallback if subtle crypto is unavailable in a test env.
 */
export async function computeTransactionHash({
  date,
  type,
  amount,
  narration,
  balance,
  occurrenceIndex = 0,
}) {
  const normalizedNarration = String(narration || '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();

  const payload = [
    date,
    type,
    Number(amount).toFixed(2),
    normalizedNarration,
    balance !== null && balance !== undefined ? Number(balance).toFixed(2) : '',
    occurrenceIndex,
  ].join('|');

  if (typeof globalThis.crypto?.subtle?.digest === 'function') {
    const encoded = new TextEncoder().encode(payload);
    const buffer = await globalThis.crypto.subtle.digest('SHA-256', encoded);
    return Array.from(new Uint8Array(buffer))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }

  // Deterministic fallback hash for environments without crypto.subtle
  let hash = 2166136261;
  for (let i = 0; i < payload.length; i++) {
    hash ^= payload.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `fnv1a_${(hash >>> 0).toString(16).padStart(8, '0')}`;
}

/**
 * Locates the header row index and maps bank-specific column names to canonical keys.
 * Edge case: Indian banks often put 3-10 lines of account metadata above the table.
 */
function findHeaderAndColumns(lines) {
  const matchers = {
    date: /^(txn\s*date|transaction\s*date|value\s*date|date)$/i,
    narration: /^(narration|description|particulars|remarks|transaction\s*remarks|details)$/i,
    debit: /^(debit|debit\s*amount|withdrawal|withdrawal\s*amt\.?|dr)$/i,
    credit: /^(credit|credit\s*amount|deposit|deposit\s*amt\.?|cr)$/i,
    balance: /^(balance|closing\s*balance|available\s*balance)$/i,
  };

  for (let i = 0; i < Math.min(lines.length, 25); i++) {
    const cols = parseCsvLine(lines[i]);
    const mapping = {};

    cols.forEach((col, idx) => {
      const clean = col.replace(/\s+/g, ' ').trim();
      for (const [key, regex] of Object.entries(matchers)) {
        if (mapping[key] === undefined && regex.test(clean)) {
          mapping[key] = idx;
        }
      }
    });

    if (mapping.date !== undefined && mapping.narration !== undefined &&
        (mapping.debit !== undefined || mapping.credit !== undefined)) {
      return { headerIndex: i, columns: mapping };
    }
  }

  return null;
}

/**
 * Parses an Indian bank / UPI CSV statement string into normalized transaction
 * objects ready for Supabase insertion, with duplicate prevention via import_hash.
 *
 * @param {string} csvText - Raw CSV file contents.
 * @param {Set<string>|string[]} [existingHashes] - Optional set of already-imported hashes.
 * @returns {Promise<{
 *   transactions: Array<object>,
 *   duplicatesSkipped: number,
 *   invalidRowsSkipped: number,
 * }>}
 */
export async function parseBankStatementCsv(csvText, existingHashes = []) {
  if (!csvText || typeof csvText !== 'string') {
    throw new Error('CSV content must be a non-empty string.');
  }

  // Strip UTF-8 BOM and normalize line endings
  const cleanText = csvText.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const lines = cleanText.split('\n').filter((line) => line.trim().length > 0);

  const headerInfo = findHeaderAndColumns(lines);
  if (!headerInfo) {
    throw new Error(
      'Could not detect bank statement columns (Date, Narration/Description, Debit/Credit).'
    );
  }

  const { headerIndex, columns } = headerInfo;
  const knownHashes = existingHashes instanceof Set ? new Set(existingHashes) : new Set(existingHashes);
  const intraFileCounts = new Map();

  const transactions = [];
  let duplicatesSkipped = 0;
  let invalidRowsSkipped = 0;

  for (let i = headerIndex + 1; i < lines.length; i++) {
    const row = parseCsvLine(lines[i]);
    if (row.length < 3) {
      invalidRowsSkipped++;
      continue;
    }

    const rawDate = row[columns.date];
    const isoDate = normalizeIndianDate(rawDate);
    if (!isoDate) {
      // Skips footer/summary rows like "Opening Balance", "Total", or blank separator lines
      invalidRowsSkipped++;
      continue;
    }

    const narration = (row[columns.narration] || '').trim();
    const debit = columns.debit !== undefined ? parseIndianAmount(row[columns.debit]) : 0;
    const credit = columns.credit !== undefined ? parseIndianAmount(row[columns.credit]) : 0;
    const balance = columns.balance !== undefined ? parseIndianAmount(row[columns.balance]) : null;

    if (debit <= 0 && credit <= 0) {
      invalidRowsSkipped++;
      continue;
    }

    const type = debit > 0 ? 'expense' : 'income';
    const amount = debit > 0 ? debit : credit;

    // Handle legitimate identical transactions on the same day (e.g. two ₹20 metro rides)
    // by tracking intra-file occurrence count before hashing.
    const baseKey = `${isoDate}|${type}|${amount.toFixed(2)}|${narration.toLowerCase()}|${balance ?? ''}`;
    const occurrenceIndex = intraFileCounts.get(baseKey) || 0;
    intraFileCounts.set(baseKey, occurrenceIndex + 1);

    const importHash = await computeTransactionHash({
      date: isoDate,
      type,
      amount,
      narration,
      balance,
      occurrenceIndex,
    });

    if (knownHashes.has(importHash)) {
      duplicatesSkipped++;
      continue;
    }

    knownHashes.add(importHash);

    transactions.push({
      transaction_date: isoDate,
      type,
      amount,
      category: categorizeTransaction(narration, type),
      payment_method: detectPaymentMethod(narration),
      description: narration.slice(0, 120),
      narration_raw: narration,
      balance_after: balance,
      import_hash: importHash,
    });
  }

  return {
    transactions,
    duplicatesSkipped,
    invalidRowsSkipped,
  };
}
