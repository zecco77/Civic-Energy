/*
  Reads a utility bill (PDF, photo or CSV export) and returns the figures on it.
  The file is turned into text (PDF text layer, CSV) or images (photos, scanned PDF pages),
  then Claude is asked for strict JSON. Every number is checked before it is used:
  nothing is guessed, and anything missing comes back as null so the owner can fill it in.
*/
import * as pdfjs from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

export type ReadBill = {
  provider: string;            // ComEd, Peoples Gas, Nicor Gas, ...
  billingPeriod: string;       // YYYY-MM of the period's end
  totalCost: number;           // dollars, amount for this period
  usage: number;               // kWh for electricity, therms for gas
  unit: 'kWh' | 'therms';
  account?: string | null;     // last 4 digits only
  peakKw?: number | null;
};

export type ReadResult = { ok: true; bills: ReadBill[]; note?: string } | { ok: false; reason: 'unavailable' | 'unreadable' | 'not_a_bill' | 'declined' | 'busy'; message: string };

const w = window as any;
let sampler: any;
async function getSampler() {
  if (sampler !== undefined) return sampler;
  if (typeof w.claude?.use !== 'function') return (sampler = null);
  try { sampler = await w.claude.use('sample'); } catch { sampler = null; }
  return sampler;
}
export async function canReadBills() { return !!(await getSampler()); }

/* ---------- file to text / images ---------- */
async function shrink(blob: Blob, max = 1800): Promise<Blob> {
  const img = await createImageBitmap(blob);
  const s = Math.min(1, max / Math.max(img.width, img.height));
  if (s === 1 && blob.size < 3_500_000 && /jpe?g|png|webp/.test(blob.type)) return blob;
  const c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
  c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
  return await new Promise((res) => c.toBlob((b) => res(b!), 'image/jpeg', 0.88));
}

async function fromPdf(file: File): Promise<{ text: string; images: Blob[] }> {
  const doc = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
  const pages = Math.min(doc.numPages, 4);
  let text = '';
  for (let i = 1; i <= pages; i++) {
    const page = await doc.getPage(i);
    const tc = await page.getTextContent();
    // keep line breaks where the PDF moves down a line
    let lastY: number | null = null; let line = '';
    for (const it of tc.items as any[]) {
      const y = Math.round(it.transform?.[5] ?? 0);
      if (lastY !== null && Math.abs(y - lastY) > 2) { text += line.trim() + '\n'; line = ''; }
      line += it.str + (it.hasEOL ? ' ' : ' '); lastY = y;
    }
    text += line.trim() + '\n\n';
  }
  // A scanned PDF has no text layer: render the first pages as pictures instead.
  const images: Blob[] = [];
  if (text.replace(/\s/g, '').length < 80) {
    for (let i = 1; i <= Math.min(doc.numPages, 2); i++) {
      const page = await doc.getPage(i);
      const vp = page.getViewport({ scale: 2 });
      const c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height;
      await page.render({ canvasContext: c.getContext('2d')!, viewport: vp }).promise;
      images.push(await shrink(await new Promise<Blob>((res) => c.toBlob((b) => res(b!), 'image/png'))));
    }
  }
  return { text: text.slice(0, 24000), images };
}

/* ---------- the question ---------- */
const PROMPT = `You read US utility bills for buildings in any US city (for example ComEd, Con Edison, Eversource, Xcel, Pepco, Seattle City Light, Peoples Gas, National Grid; sometimes other suppliers).
Return ONLY JSON, no prose, in this exact shape:
{"isBill": boolean, "bills": [{"provider": string, "periodEnd": "YYYY-MM-DD", "periodStart": "YYYY-MM-DD" | null, "totalCost": number, "usage": number, "unit": "kWh" | "therms", "peakKw": number | null, "accountLast4": string | null}], "note": string | null}

Rules:
- One entry per billing period per service. A combined bill with electricity and gas gives two entries. A CSV or usage history table with many months gives one entry per month.
- totalCost is the amount charged for THIS period's service (current charges), in dollars, without past-due balances, late fees carried over, or payments. If only "amount due" exists and nothing is past due, use it.
- usage: electricity in kWh, gas in therms. Convert CCF to therms only if the bill gives the therm factor; otherwise use the therms the bill prints.
- peakKw only if the bill shows a demand (kW) value.
- accountLast4: only the last 4 digits of the account number, never the full number.
- Never guess. If a value is not on the document, use null and say what is missing in note. If the document is not a utility bill, return {"isBill": false, "bills": [], "note": "<what it is>"}.`;

const num = (v: any) => { const n = typeof v === 'string' ? parseFloat(v.replace(/[$,\s]/g, '')) : v; return typeof n === 'number' && isFinite(n) ? n : NaN; };
const ym = (d: any) => { const m = /^(\d{4})-(\d{2})/.exec(String(d || '')); return m ? `${m[1]}-${m[2]}` : ''; };

function clean(raw: any): { bills: ReadBill[]; note?: string; isBill: boolean } {
  const isBill = raw?.isBill !== false;
  const bills: ReadBill[] = [];
  for (const b of Array.isArray(raw?.bills) ? raw.bills : []) {
    const totalCost = num(b.totalCost), usage = num(b.usage);
    const unit = String(b.unit || '').toLowerCase().startsWith('therm') ? 'therms' : 'kWh';
    const period = ym(b.periodEnd) || ym(b.periodStart);
    // sanity: positive, plausible for one month of one building
    if (!(totalCost > 0 && totalCost < 5_000_000) || !(usage > 0 && usage < 100_000_000) || !period) continue;
    const perUnit = totalCost / usage;
    if (unit === 'kWh' && (perUnit < 0.02 || perUnit > 1.5)) continue;
    if (unit === 'therms' && (perUnit < 0.2 || perUnit > 6)) continue;
    bills.push({
      provider: String(b.provider || (unit === 'therms' ? 'Gas utility' : 'Electric utility')).slice(0, 40),
      billingPeriod: period, totalCost: Math.round(totalCost * 100) / 100, usage: Math.round(usage), unit,
      peakKw: num(b.peakKw) > 0 ? num(b.peakKw) : null,
      account: /^\d{4}$/.test(String(b.accountLast4 || '')) ? String(b.accountLast4) : null,
    });
  }
  return { bills, note: raw?.note || undefined, isBill };
}

export async function readBill(file: File): Promise<ReadResult> {
  const sample = await getSampler();
  if (!sample) return { ok: false, reason: 'unavailable', message: 'Automatic reading is not available in this view. Enter the totals from your bill below.' };

  let text = '', images: Blob[] = [];
  try {
    if (file.type === 'application/pdf' || /\.pdf$/i.test(file.name)) ({ text, images } = await fromPdf(file));
    else if (file.type.startsWith('image/') || /\.(heic|jpe?g|png|webp)$/i.test(file.name)) images = [await shrink(file)];
    else text = (await file.text()).slice(0, 24000);
  } catch {
    return { ok: false, reason: 'unreadable', message: "We couldn't open this file. Try a PDF, a clear photo, or a CSV export from your utility account." };
  }
  if (images.length) {
    const lim = await sample.limits?.().catch(() => null);
    if (lim && !lim.images) return { ok: false, reason: 'unavailable', message: 'Reading photos is not available in this view. Upload the PDF from your utility account, or enter the totals below.' };
  }

  const input = `${PROMPT}\n\nFile name: ${file.name}\n${text ? `Document text:\n"""\n${text}\n"""` : 'The document is attached as an image.'}`;
  try {
    const raw = await sample.json(input, { images: images.length ? images : undefined, modelTier: 'default' });
    const { bills, note, isBill } = clean(raw);
    if (!isBill) return { ok: false, reason: 'not_a_bill', message: `This doesn't look like a utility bill${note ? ` (${note})` : ''}. Upload a ComEd or gas bill, or enter the totals below.` };
    if (!bills.length) return { ok: false, reason: 'unreadable', message: `We couldn't find the charges and usage on this bill${note ? `: ${note}` : ''}. Enter the totals below.` };
    return { ok: true, bills, note };
  } catch (e: any) {
    if (e?.code === 'not_granted') return { ok: false, reason: 'declined', message: 'Reading was not allowed. Enter the totals from your bill below.' };
    if (e?.code === 'rate_limited') return { ok: false, reason: 'busy', message: 'Too many bills at once. Wait a minute and try again, or enter the totals below.' };
    return { ok: false, reason: 'unreadable', message: "We couldn't read this bill automatically. Enter the totals below." };
  }
}
