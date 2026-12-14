import { useState } from 'react';
import { X, Copy, Check, Mail, ExternalLink, ShieldCheck } from '../icons';
import { CIVIC_EMAIL, LICENSE_LOOKUP_URL } from '../data/contractors';

interface QuoteRequestProps {
  text: string;
  contractorName?: string;
  contractorLink?: string;
  onClose: () => void;
  title?: string;
  subject?: string;
  shareOnly?: boolean;
}

// A quote request the owner sends themselves. Nothing is sent automatically.
export function QuoteRequest({ text, contractorName, contractorLink, onClose, title = 'Request a quote', subject = 'Quote request via Civic Energy', shareOnly = false }: QuoteRequestProps) {
  const [copied, setCopied] = useState(false);
  const [draft, setDraft] = useState(text);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(draft);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const mailto = `mailto:${shareOnly ? '' : CIVIC_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(draft)}`;

  return (
    <div className="fixed inset-0 z-[100] bg-black/40 flex items-end sm:items-center justify-center p-4" onClick={onClose}>
      <div
        className="bg-white rounded-3xl w-full max-w-lg p-6 shadow-xl max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="quote-title"
      >
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <h3 id="quote-title" className="text-xl font-semibold text-primary">{title}</h3>
            {contractorName && <p className="text-sm text-primary/60 mt-1">{contractorName}</p>}
          </div>
          <button onClick={onClose} aria-label="Close" className="p-2 rounded-full hover:bg-black/5">
            <X className="w-5 h-5" />
          </button>
        </div>

        <label htmlFor="quote-text" className="block text-sm font-medium text-primary/70 mb-2">{shareOnly ? 'Your message (edit as needed)' : 'Your request (edit as needed)'}</label>
        <textarea
          id="quote-text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          rows={9}
          className="w-full rounded-2xl border border-black/10 p-3 text-base text-primary bg-bg focus:outline-none focus:ring-2 focus:ring-accent"
        />

        <div className="grid sm:grid-cols-2 gap-3 mt-4">
          <button onClick={copy} className="flex items-center justify-center gap-2 bg-primary text-white rounded-2xl py-3 font-medium min-h-[44px]">
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            {copied ? 'Copied' : shareOnly ? 'Copy message' : 'Copy request'}
          </button>
          <a href={mailto} className="flex items-center justify-center gap-2 bg-accent text-white rounded-2xl py-3 font-medium min-h-[44px]">
            <Mail className="w-4 h-4" /> {shareOnly ? 'Open in email' : 'Email Civic Energy'}
          </a>
        </div>
        {shareOnly ? (
          <p className="text-xs text-primary/50 mt-3">Copy it, or open it in your email and add the owner or manager as the recipient. Nothing is sent until you send it.</p>
        ) : (
        <p className="text-xs text-primary/50 mt-3">
          Nothing is sent until you send it. Civic Energy's address: <span className="font-medium text-primary/70">{CIVIC_EMAIL}</span>. We reply by email.
        </p>
        )}

        {!shareOnly && <div className="mt-5 pt-5 border-t border-black/5 space-y-2 text-sm">
          {contractorLink && (
            <a href={contractorLink} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-primary hover:underline">
              <ExternalLink className="w-4 h-4" /> Visit {contractorName || 'contractor'} website
            </a>
          )}
          <a href={LICENSE_LOOKUP_URL} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-primary hover:underline">
            <ShieldCheck className="w-4 h-4" /> Check their license (Chicago lookup; use your state or city lookup elsewhere)
          </a>
        </div>}
      </div>
    </div>
  );
}
