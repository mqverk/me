import { useState } from 'react';
import {
  Aperture,
  ArrowUpRight,
  Code2,
  Grid2x2,
  Layers,
  Star,
  Terminal,
} from 'lucide-react';
import type { PortfolioProject, ProjectCategory, TechFilter } from '../types/portfolio';
import { matchesTechFilter } from '../utils/github';

interface ProjectDirectoryProps {
  projects: PortfolioProject[];
  isLoading: boolean;
  isOfflineFallback: boolean;
  onInspectProject: (project: PortfolioProject) => void;
}

const CATEGORIES: ProjectCategory[] = ['All', 'Systems', 'Tools', 'GitHub'];
const TECH_FILTERS: TechFilter[] = ['All', 'React', 'TypeScript', 'Rust', 'Python'];

function ProjectIcon({ iconKey }: { iconKey: PortfolioProject['iconKey'] }) {
  const props = { className: 'h-4 w-4 text-[#ebe8dd]', strokeWidth: 1.7 };
  switch (iconKey) {
    case 'terminal':
      return <Terminal {...props} />;
    case 'layers':
      return <Layers {...props} />;
    case 'aperture':
      return <Aperture {...props} />;
    case 'grid':
      return <Grid2x2 {...props} />;
    default:
      return <Code2 {...props} />;
  }
}

export function ProjectDirectory({
  projects,
  isLoading,
  isOfflineFallback,
  onInspectProject,
}: ProjectDirectoryProps) {
  const [filter, setFilter] = useState<ProjectCategory>('All');
  const [techFilter, setTechFilter] = useState<TechFilter>('All');
  const [showAll, setShowAll] = useState(false);

  const categoryMatches = projects.filter((project) => {
    if (filter === 'All') return true;
    if (filter === 'GitHub') return project.isLiveGitHub;
    return project.category === filter;
  });

  const filtered = categoryMatches.filter((project) => matchesTechFilter(project, techFilter));

  const techCounts = TECH_FILTERS.reduce<Record<TechFilter, number>>(
    (acc, tech) => {
      acc[tech] = categoryMatches.filter((p) => matchesTechFilter(p, tech)).length;
      return acc;
    },
    { All: categoryMatches.length, React: 0, TypeScript: 0, Rust: 0, Python: 0 },
  );

  const DEFAULT_VISIBLE = 8;
  const canToggleExpand =
    techFilter === 'All' &&
    (filter === 'All' || filter === 'GitHub') &&
    filtered.length > DEFAULT_VISIBLE;
  const visibleProjects = canToggleExpand && !showAll ? filtered.slice(0, DEFAULT_VISIBLE) : filtered;

  const emptyLabel =
    techFilter !== 'All' && filter !== 'All'
      ? `${techFilter} · ${filter}`
      : techFilter !== 'All'
        ? techFilter
        : filter;

  return (
    <section id="work" className="py-10 scroll-mt-24">
      <div className="mb-5">
        <p className="font-mono text-[11px] tracking-[0.16em] uppercase text-[#9b9a93] mb-1.5">
          Directory
        </p>
        <div className="flex items-end justify-between gap-4">
          <h2 className="font-serif text-[32px] leading-none tracking-[-0.015em] text-[#f3f1ea]">
            Selected builds.
          </h2>
          {isOfflineFallback && (
            <span className="font-mono text-[11px] text-[#9b9a93]">Offline cache</span>
          )}
        </div>
      </div>

      {/* Category filter pills */}
      <div
        role="tablist"
        aria-label="Filter projects by category"
        className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1"
      >
        {CATEGORIES.map((category) => {
          const active = filter === category;
          return (
            <button
              key={category}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setFilter(category);
                setShowAll(false);
              }}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-[12px] font-medium transition-all cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ebe8dd]/70 ${
                active
                  ? 'bg-[#ebe8dd] text-[#111110]'
                  : 'bg-[#161715] text-[#9b9a93] border border-white/[0.08] hover:text-[#f3f1ea] hover:border-white/[0.16]'
              }`}
            >
              {category}
            </button>
          );
        })}
      </div>

      {/* Technology filter pills */}
      <div
        role="group"
        aria-label="Filter projects by technology"
        className="flex flex-wrap items-center gap-1.5 pt-2.5 pb-1 mb-4"
      >
        <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#9b9a93]/80 pr-1 shrink-0">
          Tech
        </span>
        {TECH_FILTERS.map((tech) => {
          const active = techFilter === tech;
          const count = techCounts[tech];
          return (
            <button
              key={tech}
              type="button"
              aria-pressed={active}
              onClick={() => {
                setTechFilter((prev) => (prev === tech && tech !== 'All' ? 'All' : tech));
                setShowAll(false);
              }}
              className={`shrink-0 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11.5px] font-medium transition-all cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ebe8dd]/70 ${
                active
                  ? 'bg-[#262825] text-[#f3f1ea] border border-[#ebe8dd]/45'
                  : 'bg-[#161715] text-[#9b9a93] border border-white/[0.07] hover:text-[#f3f1ea] hover:border-white/[0.16]'
              }`}
            >
              <span>{tech}</span>
              {tech !== 'All' && (
                <span
                  className={`font-mono text-[10px] tabular-nums ${
                    active ? 'text-[#ebe8dd]/85' : 'text-[#9b9a93]/70'
                  }`}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Skeleton loaders */}
      {isLoading && projects.length === 0 ? (
        <div className="space-y-3" aria-busy="true" aria-label="Loading GitHub repositories">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="rounded-[20px] bg-[#161715] border border-white/[0.08] p-4 animate-pulse space-y-3"
            >
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-[12px] bg-white/[0.06]" />
                <div className="space-y-2 flex-1">
                  <div className="h-3.5 w-28 rounded bg-white/[0.08]" />
                  <div className="h-2.5 w-40 rounded bg-white/[0.05]" />
                </div>
              </div>
              <div className="h-3 w-full rounded bg-white/[0.05]" />
              <div className="h-3 w-3/4 rounded bg-white/[0.04]" />
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-[20px] bg-[#161715] border border-white/[0.08] p-8 text-center space-y-2">
          <p className="text-[14px] text-[#f3f1ea]">No builds match “{emptyLabel}” right now.</p>
          <button
            type="button"
            onClick={() => {
              setFilter('All');
              setTechFilter('All');
            }}
            className="font-mono text-[12px] text-[#9b9a93] underline underline-offset-4 hover:text-[#f3f1ea] cursor-pointer"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {visibleProjects.map((project) => (
            <article
              key={project.id}
              className="rounded-[20px] bg-[#161715] border border-white/[0.08] p-4 sm:p-5 hover:bg-[#181917] hover:border-white/[0.14] transition-colors"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <div className="h-10 w-10 shrink-0 rounded-[12px] bg-[#20211e] border border-white/[0.08] flex items-center justify-center mt-0.5">
                    <ProjectIcon iconKey={project.iconKey} />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-[15px] font-semibold text-[#f3f1ea] tracking-[-0.01em] truncate">
                      {project.displayName}
                    </h3>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-[11px] text-[#9b9a93] mt-0.5">
                      <span>{project.language}</span>
                      <span aria-hidden="true">·</span>
                      <span>{project.statusLabel}</span>
                      {project.stars > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 tabular-nums text-[#ebe8dd]/85">
                            <Star className="h-3 w-3" strokeWidth={1.75} />
                            {project.stars}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <span className="font-mono text-[10px] text-[#9b9a93] whitespace-nowrap shrink-0 pt-1">
                  {project.relativeUpdated.replace('Updated ', '')}
                </span>
              </div>

              <p className="mt-3 text-[13.5px] leading-[1.6] text-[#9b9a93]">
                {project.description}
              </p>

              <div className="mt-4 pt-3 border-t border-white/[0.07] flex items-center justify-between gap-3">
                <span className="font-mono text-[11px] text-[#9b9a93] truncate">
                  {project.isLiveGitHub ? `github/${project.repoName}` : project.category}
                </span>
                <button
                  type="button"
                  onClick={() => onInspectProject(project)}
                  className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#f3f1ea] hover:text-[#ebe8dd] cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ebe8dd]/70 rounded"
                >
                  <span>Inspect build</span>
                  <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.9} />
                </button>
              </div>
            </article>
          ))}

          {canToggleExpand && (
            <button
              type="button"
              onClick={() => setShowAll((prev) => !prev)}
              className="w-full rounded-full bg-[#161715] border border-white/[0.1] py-2.5 text-[12.5px] font-mono text-[#ebe8dd] hover:bg-[#1c1d1a] hover:border-white/[0.18] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ebe8dd]/70"
            >
              {showAll ? 'Show fewer builds' : `Show all ${filtered.length} builds`}
            </button>
          )}
        </div>
      )}
    </section>
  );
}
