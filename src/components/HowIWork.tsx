import { WORKFLOW_STEPS } from '../config/portfolio';

export function HowIWork() {
  return (
    <section aria-label="How I work" className="py-10">
      <div className="mb-5">
        <p className="font-mono text-[11px] tracking-[0.16em] uppercase text-[#9b9a93] mb-1.5">
          Approach
        </p>
        <h2 className="font-serif text-[32px] leading-none tracking-[-0.015em] text-[#f3f1ea]">
          Keep it clean.
        </h2>
      </div>

      <div className="border-t border-white/[0.07]">
        {WORKFLOW_STEPS.map((step) => (
          <div
            key={step.index}
            className="py-5 border-b border-white/[0.07] grid grid-cols-[2.25rem_1fr] gap-3 items-baseline"
          >
            <span className="font-mono text-[12px] text-[#9b9a93] tabular-nums">
              {step.index}
            </span>
            <div>
              <h3 className="text-[15px] font-medium text-[#f3f1ea] tracking-[-0.01em]">
                {step.title}
              </h3>
              <p className="mt-1.5 text-[13.5px] leading-[1.6] text-[#9b9a93]">
                {step.detail}
              </p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
