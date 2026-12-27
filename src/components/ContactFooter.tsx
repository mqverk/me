import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { buildContactLinks, PORTFOLIO_CONFIG } from '../config/portfolio';

interface ContactFooterProps {
  onCopied: (message: string) => void;
}

export function ContactFooter({ onCopied }: ContactFooterProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const links = buildContactLinks();

  const handleCopy = async (id: string, value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      const el = document.createElement('textarea');
      el.value = value;
      el.style.position = 'fixed';
      el.style.opacity = '0';
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
    }
    setCopiedId(id);
    onCopied(`Copied ${label}`);
    window.setTimeout(() => {
      setCopiedId((prev) => (prev === id ? null : prev));
    }, 1800);
  };

  return (
    <footer id="contact" className="pt-10 pb-8 border-t border-white/[0.07] scroll-mt-24">
      <p className="font-mono text-[11px] tracking-[0.16em] uppercase text-[#9b9a93] mb-1.5">
        Contact
      </p>
      <h2 className="font-serif text-[34px] leading-none tracking-[-0.015em] text-[#f3f1ea]">
        Say hello.
      </h2>
      <p className="mt-3 text-[14px] leading-[1.6] text-[#9b9a93] max-w-[42ch]">
        Available for focused software builds, systems tooling, and crisp web interfaces.
      </p>

      <div className="mt-6 flex flex-wrap gap-2.5">
        {links.map((item) => {
          const isCopied = copiedId === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => void handleCopy(item.id, item.copyValue, item.label)}
              className="inline-flex items-center gap-2 rounded-full bg-[#161715] border border-white/[0.1] px-4 py-2 text-[12.5px] font-mono text-[#f3f1ea] hover:bg-[#1d1e1b] hover:border-white/[0.2] active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ebe8dd]/70"
            >
              <span>{item.label}</span>
              {isCopied ? (
                <Check className="h-3.5 w-3.5 text-[#34a866]" strokeWidth={2.2} />
              ) : (
                <Copy className="h-3.5 w-3.5 text-[#9b9a93]" strokeWidth={1.75} />
              )}
            </button>
          );
        })}
      </div>

      <p className="mt-10 font-mono text-[11px] text-[#9b9a93]/80">
        © 2026 {PORTFOLIO_CONFIG.OWNER_NAME}
      </p>
    </footer>
  );
}
