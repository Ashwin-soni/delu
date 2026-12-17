"use client";

import { useMemo, useState } from "react";
import {
  ArrowUpRight,
  BriefcaseBusiness,
  ExternalLink,
  GraduationCap,
  MonitorPlay,
  QrCode,
  ShoppingBag,
  Sparkles,
} from "lucide-react";

type ProjectCategory = "All Projects" | "Websites" | "E-commerce" | "Products";

type Project = {
  name: string;
  url: string;
  displayUrl: string;
  category: Exclude<ProjectCategory, "All Projects">;
  type: string;
  description: string;
  highlights: string[];
  icon: typeof ShoppingBag;
  accent: string;
  previewLabel: string;
};

const projects: Project[] = [
  {
    name: "Larkin Engineering",
    url: "https://www.larkin-eng.com/",
    displayUrl: "larkin-eng.com",
    category: "E-commerce",
    type: "Product catalogue & quote-led commerce",
    description:
      "A product-led website for an Irish street-furniture manufacturer, showcasing its catalogue across benches, bins, bollards, shelters, bicycle stands and more. The website also supports product enquiries through an add-to-quote journey.",
    highlights: ["Product catalogue", "Product categories", "Add to quote", "Project showcase"],
    icon: ShoppingBag,
    accent: "from-amber-300/25 via-orange-500/10 to-transparent",
    previewLabel: "Explore the product catalogue",
  },
  {
    name: "AGC Jabalpur",
    url: "https://agcjabalpur.com/",
    displayUrl: "agcjabalpur.com",
    category: "Websites",
    type: "Education & coaching website",
    description:
      "An online presence for a coaching and education institute. A focused institute website helps prospective students discover the organisation, understand its offerings and get in touch.",
    highlights: ["Institute presence", "Course discovery", "Student enquiries"],
    icon: GraduationCap,
    accent: "from-sky-300/25 via-indigo-500/10 to-transparent",
    previewLabel: "Visit the institute website",
  },
  {
    name: "QR Food Ordering",
    url: "https://qrfood-sigma.vercel.app/",
    displayUrl: "qrfood-sigma.vercel.app",
    category: "Products",
    type: "Restaurant technology product",
    description:
      "A QR-based food ordering experience for restaurants. Guests can use a table QR code to access the digital ordering flow, helping restaurants make menu access and ordering more convenient.",
    highlights: ["QR-based menu access", "Digital food ordering", "Restaurant-focused"],
    icon: QrCode,
    accent: "from-emerald-300/25 via-teal-500/10 to-transparent",
    previewLabel: "Try the ordering experience",
  },
];

const filters: ProjectCategory[] = ["All Projects", "Websites", "E-commerce", "Products"];

export default function WorkShowcase() {
  const [activeFilter, setActiveFilter] = useState<ProjectCategory>("All Projects");
  const visibleProjects = useMemo(
    () =>
      activeFilter === "All Projects"
        ? projects
        : projects.filter((project) => project.category === activeFilter),
    [activeFilter],
  );

  return (
    <section id="work" className="relative overflow-hidden bg-[#0c0a09] py-24 sm:py-32">
      <div className="pointer-events-none absolute inset-0 bg-grid-pattern opacity-30" />
      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-3xl text-center">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#facc15]/30 bg-[#1c1815] px-3.5 py-1 text-xs font-mono text-[#facc15]">
            <BriefcaseBusiness className="h-3.5 w-3.5" />
            <span>SELECTED WORK &amp; DIGITAL PRODUCTS</span>
          </div>
          <h2 className="text-3xl font-black tracking-tight text-[#faf7f2] sm:text-5xl">
            Work that speaks
            <span className="bg-gradient-to-r from-[#facc15] to-[#eab308] bg-clip-text text-transparent"> for itself.</span>
          </h2>
          <p className="mt-4 text-base leading-relaxed text-[#a8a29e] sm:text-lg">
            From business websites and online catalogues to purpose-built products,
            explore a few digital experiences from DeluLogic.
          </p>
        </div>

        <div className="mt-10 flex flex-wrap justify-center gap-2" aria-label="Filter projects">
          {filters.map((filter) => (
            <button
              key={filter}
              type="button"
              onClick={() => setActiveFilter(filter)}
              aria-pressed={activeFilter === filter}
              className={`rounded-full border px-4 py-2 text-sm font-semibold transition-all ${
                activeFilter === filter
                  ? "border-[#facc15] bg-[#facc15] text-[#0c0a09]"
                  : "border-[#3a3028] bg-[#14110f] text-[#c7bfb5] hover:border-[#facc15]/60 hover:text-[#facc15]"
              }`}
            >
              {filter}
            </button>
          ))}
        </div>

        <div className="mt-12 grid grid-cols-1 gap-7 lg:grid-cols-2">
          {visibleProjects.map((project) => {
            const Icon = project.icon;
            return (
              <article
                key={project.name}
                className="group flex min-w-0 flex-col overflow-hidden rounded-3xl border border-[#302820] bg-[#14110f] transition-all duration-300 hover:-translate-y-1 hover:border-[#facc15]/45 hover:shadow-[0_20px_60px_rgba(0,0,0,0.28)]"
              >
                <div className={`relative h-[250px] overflow-hidden bg-gradient-to-br ${project.accent} sm:h-[290px]`}>
                  <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(255,255,255,0.08),transparent_65%)]" />
                  <div className="absolute left-5 top-5 z-20 flex items-center gap-2 rounded-full border border-white/10 bg-black/65 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-md">
                    <Icon className="h-3.5 w-3.5 text-[#facc15]" />
                    {project.category}
                  </div>
                  <div className="absolute inset-x-5 bottom-0 top-14 overflow-hidden rounded-t-2xl border border-white/15 bg-[#0e0c0a] shadow-2xl transition-transform duration-500 group-hover:scale-[1.015]">
                    <div className="flex h-8 items-center gap-1.5 border-b border-white/10 bg-[#211c17] px-3">
                      <span className="h-2 w-2 rounded-full bg-[#ef6a5b]" />
                      <span className="h-2 w-2 rounded-full bg-[#e8bd4c]" />
                      <span className="h-2 w-2 rounded-full bg-[#65bd75]" />
                      <span className="ml-2 min-w-0 truncate rounded bg-black/30 px-3 py-1 text-[9px] text-stone-400">{project.displayUrl}</span>
                    </div>
                    <iframe
                      src={project.url}
                      title={`${project.name} website preview`}
                      loading="lazy"
                      referrerPolicy="strict-origin-when-cross-origin"
                      className="h-[calc(100%-2rem)] w-full bg-white"
                    />
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-[#0e0c0a]/50 to-transparent" />
                  </div>
                  <div className="absolute bottom-4 right-8 z-10 rounded-full border border-white/15 bg-black/70 p-2 text-white shadow-lg backdrop-blur-md">
                    <MonitorPlay className="h-4 w-4" />
                  </div>
                </div>

                <div className="flex flex-1 flex-col p-6 sm:p-8">
                  <div className="text-xs font-mono uppercase tracking-[0.16em] text-[#d6a91b]">{project.type}</div>
                  <h3 className="mt-2 text-2xl font-bold text-[#faf7f2] transition-colors group-hover:text-[#facc15]">{project.name}</h3>
                  <p className="mt-3 flex-1 text-sm leading-7 text-[#a8a29e]">{project.description}</p>

                  <div className="mt-5 flex flex-wrap gap-2">
                    {project.highlights.map((highlight) => (
                      <span key={highlight} className="rounded-lg border border-[#342b23] bg-[#1c1815] px-2.5 py-1.5 text-[11px] font-medium text-[#c9c0b6]">
                        {highlight}
                      </span>
                    ))}
                  </div>

                  <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-[#302820] pt-5">
                    <span className="max-w-[55%] text-xs text-[#81786f]">{project.previewLabel}</span>
                    <a
                      href={project.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 rounded-full bg-[#facc15] px-4 py-2.5 text-xs font-bold text-[#17110a] transition-colors hover:bg-[#ffe16a]"
                    >
                      Visit live site <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        <div className="mt-14 flex flex-col items-center justify-between gap-5 rounded-3xl border border-[#3a3028] bg-[#17130f] p-7 text-center sm:flex-row sm:p-9 sm:text-left">
          <div className="flex flex-col items-center gap-3 sm:flex-row">
            <div className="rounded-2xl border border-[#facc15]/20 bg-[#facc15]/10 p-3 text-[#facc15]"><Sparkles className="h-6 w-6" /></div>
            <div>
              <h3 className="text-xl font-bold text-[#faf7f2]">Have a project in mind?</h3>
              <p className="mt-1 text-sm text-[#a8a29e]">Let&apos;s turn your next idea into something people can use.</p>
            </div>
          </div>
          <a href="#contact" className="inline-flex shrink-0 items-center gap-2 font-bold text-[#facc15] transition-colors hover:text-[#ffe16a]">
            Start a conversation <ArrowUpRight className="h-4 w-4" />
          </a>
        </div>
      </div>
    </section>
  );
}
