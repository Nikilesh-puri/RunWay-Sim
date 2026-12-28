/**
 * Converts literal <br>, <br/>, or HTML tags returned by AI models into safe newlines
 * and strips all tags before rendering purely via React JSX (never raw HTML).
 */
export function normalizeReplyText(raw: string): string {
  if (!raw) return '';
  return raw
    .replace(/<\s*br\s*\/?\s*>/gi, '\n')
    .replace(/<\/\s*(p|div|li|h[1-6])\s*>/gi, '\n')
    .replace(/<\s*li[^>]*>/gi, '• ')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/\r\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export interface InlineToken {
  type: 'text' | 'bold';
  value: string;
}

export function tokenizeInlineBold(line: string): InlineToken[] {
  const tokens: InlineToken[] = [];
  const regex = /\*\*(.+?)\*\*/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(line)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ type: 'text', value: line.slice(lastIndex, match.index) });
    }
    tokens.push({ type: 'bold', value: match[1] });
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < line.length) {
    tokens.push({ type: 'text', value: line.slice(lastIndex) });
  }

  return tokens;
}

function formatIndianInt(n: number): string {
  return Math.round(n).toLocaleString('en-IN');
}

function formatIndianCompact(n: number): string {
  if (n >= 10000000) {
    const cr = n / 10000000;
    return `${Number.isInteger(cr) ? cr : Number(cr.toFixed(2))}Cr`;
  }
  if (n >= 100000) {
    const l = n / 100000;
    return `${Number.isInteger(l) ? l : Number(l.toFixed(2))}L`;
  }
  if (n >= 1000) {
    const k = n / 1000;
    return `${Number.isInteger(k) ? k : Number(k.toFixed(1))}k`;
  }
  return formatIndianInt(n);
}

/**
 * Replaces accidental 10x / 100x / 0.1x / 0.01x rupee hallucinations inside AI prose
 * (for example, Gemini writing "₹4,000,000" when the verified item principal is ₹4,00,000).
 */
export function fixHallucinatedRupeeAmounts(
  text: string,
  verifiedAmounts: Array<number | undefined | null>
): string {
  if (!text) return text;
  const targets = verifiedAmounts.filter((v): v is number => typeof v === 'number' && v >= 1000);
  if (targets.length === 0) return text;

  return text.replace(
    /₹\s*(\d+(?:,\d{2,3})*(?:\.\d+)?)(?:\s*(crores?|cr|lakhs?|lacs?|l|k)\b)?/gi,
    (fullMatch, numRaw: string, unitRaw?: string) => {
      const num = parseFloat(numRaw.replace(/,/g, ''));
      if (!Number.isFinite(num) || num <= 0) return fullMatch;
      const u = (unitRaw || '').toLowerCase();
      let value = num;
      if (u === 'cr' || u === 'crore' || u === 'crores') value = num * 10000000;
      else if (u === 'l' || u === 'lakh' || u === 'lac' || u === 'lacs' || u === 'lakhs') value = num * 100000;
      else if (u === 'k') value = num * 1000;
      value = Math.round(value);

      for (const target of targets) {
        if (value === target) return fullMatch;
        const ratio = value / target;
        if (
          Math.abs(ratio - 10) < 0.01 ||
          Math.abs(ratio - 0.1) < 0.001 ||
          Math.abs(ratio - 100) < 0.01 ||
          Math.abs(ratio - 0.01) < 0.0001
        ) {
          return u ? `₹${formatIndianCompact(target)}` : `₹${formatIndianInt(target)}`;
        }
      }
      return fullMatch;
    }
  );
}

