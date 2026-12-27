import { ArrowUpRight, Code2, Cpu, Layers, Terminal } from 'lucide-react';
import type { PortfolioProject } from '../types/portfolio';

interface QuickJumpGridProps {
  projects: PortfolioProject[];
  onInspectProject: (project: PortfolioProject) => void;
}

export function QuickJumpGrid({ projects, onInspectProject }: QuickJumpGridProps) {
  const picks = projects.slice(0, 4);
  const icons = [Terminal, Layers, Cpu, Code2];

  return (
    <section aria-label="Quick jump" className="py-6">
      <p className="font-mono text-[11px] tracking-[0.16em] uppercase text-[#9b9a93] mb-3">
        Hop in
      </p>
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
        {picks.map((project, idx) => {
          const Icon = icons[idx % icons.length];
          const meta = `${project.language}${project.stars > 0 ? ` · ${project.stars}★` : ''}`;
          return (
            <button
              key={project.id}
              type="button"
              onClick={() => onInspectProject(project)}
              className="group rounded-[18px] bg-[#161715] border border-white/[0.08] p-3 sm:p-4 flex items-center justify-between gap-2 sm:gap-3 text-left hover:bg-[#1a1b19] hover:border-white/[0.15] active:scale-[0.99] transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ebe8dd]/70"
            >
              <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
                <div className="h-9 w-9 sm:h-10 sm:w-10 shrink-0 rounded-[11px] sm:rounded-[12px] bg-[#20211e] border border-white/[0.08] flex items-center justify-center text-[#ebe8dd]">
                  <Icon className="h-[16px] w-[16px] sm:h-[18px] sm:w-[18px]" strokeWidth={1.65} />
                </div>
                <div className="min-w-0">
                  <p className="text-[13.5px] sm:text-[14px] font-medium text-[#f3f1ea] truncate">
                    {project.displayName}
                  </p>
                  <p className="font-mono text-[10.5px] sm:text-[11px] text-[#9b9a93] truncate tabular-nums mt-0.5">
                    {meta}
                  </p>
                </div>
              </div>
              <ArrowUpRight
                className="hidden sm:block h-4 w-4 shrink-0 text-[#9b9a93] group-hover:text-[#f3f1ea] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform"
                strokeWidth={1.75}
              />
            </button>
          );
        })}
      </div>
    </section>
  );
}
