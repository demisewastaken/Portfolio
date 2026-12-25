import { useId, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  Info,
  LayoutGrid,
  School,
  TrendingUp,
} from 'lucide-react';
import {
  academicsData,
  type CambridgeRecord,
  type SeeRecord,
  type UniversitySemester,
} from '../data/portfolio';
import type { WindowState } from '../types/window';
import { WindowFrame } from './WindowFrame';

interface AcademicsWindowProps {
  windowState: WindowState;
  isActive: boolean;
  offset: { x: number; y: number };
  onFocus: () => void;
  onClose: () => void;
  onCommitClose: () => void;
  onMinimize: () => void;
  onCommitMinimize: () => void;
  onToggleMaximize: () => void;
  onMoveOffset: (next: { x: number; y: number }) => void;
}

type AcademicsTabId =
  | 'overview'
  | 'sem-3'
  | 'sem-2'
  | 'sem-1'
  | 'class-12'
  | 'class-11'
  | 'class-10';

const TAB_ITEMS: Array<{
  id: AcademicsTabId;
  label: string;
  mobileLabel: string;
  badge?: string;
}> = [
  { id: 'overview', label: 'Overview', mobileLabel: 'Overview' },
  { id: 'sem-3', label: 'B.Tech · Sem 3', mobileLabel: 'Sem 3', badge: '9.93' },
  { id: 'sem-2', label: 'B.Tech · Sem 2', mobileLabel: 'Sem 2', badge: '9.83' },
  { id: 'sem-1', label: 'B.Tech · Sem 1', mobileLabel: 'Sem 1', badge: '9.71' },
  { id: 'class-12', label: 'Class 12 · A Level', mobileLabel: 'Class 12', badge: '2A* 2A' },
  { id: 'class-11', label: 'Class 11 · AS Level', mobileLabel: 'Class 11', badge: '4 a' },
  { id: 'class-10', label: 'Class 10 · SEE', mobileLabel: 'Class 10', badge: '3.70' },
];

function getGradePillClass(grade: string): string {
  const g = grade.trim();
  if (g === 'O' || g === 'A*(a*)' || g === 'A+' || g === 'a(a)') {
    return 'border-emerald-600/25 bg-emerald-500/12 text-emerald-800 dark:border-emerald-400/25 dark:bg-emerald-400/14 dark:text-emerald-200';
  }
  if (g === 'A' || g === 'A(a)' || g === 'b(b)') {
    return 'border-sky-600/25 bg-sky-500/12 text-sky-800 dark:border-sky-400/25 dark:bg-sky-400/14 dark:text-sky-200';
  }
  if (g === 'B+' || g === 'P') {
    return 'border-amber-600/25 bg-amber-500/12 text-amber-800 dark:border-amber-400/25 dark:bg-amber-400/14 dark:text-amber-200';
  }
  return 'border-slate-500/22 bg-slate-500/10 text-slate-700 dark:border-white/16 dark:bg-white/[0.06] dark:text-slate-300';
}

function GradePill({ grade }: { grade: string }) {
  return (
    <span
      className={`inline-flex min-w-[44px] items-center justify-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tabular-nums ${getGradePillClass(
        grade,
      )}`}
    >
      {grade}
    </span>
  );
}

/**
 * Pure inline SVG SGPA progression chart (zero external chart dependencies).
 * Chronological order: Sem 1 (9.71) -> Sem 2 (9.83) -> Sem 3 (9.93).
 */
function SgpaProgressionChart({
  onSelectSemester,
}: {
  onSelectSemester: (id: 'sem-1' | 'sem-2' | 'sem-3') => void;
}) {
  const uid = useId().replace(/:/g, '');
  const points = [
    { id: 'sem-1' as const, label: 'Sem 1', term: '2025 Odd', sgpa: 9.71, x: 76 },
    { id: 'sem-2' as const, label: 'Sem 2', term: '2025 Even', sgpa: 9.83, x: 260 },
    { id: 'sem-3' as const, label: 'Sem 3', term: '2026 Odd', sgpa: 9.93, x: 444 },
  ];

  const minVal = 9.55;
  const maxVal = 10.0;
  const plotTop = 32;
  const plotBottom = 132;
  const toY = (val: number) =>
    plotBottom - ((val - minVal) / (maxVal - minVal)) * (plotBottom - plotTop);

  const coords = points.map((p) => ({ ...p, y: toY(p.sgpa) }));
  const linePath = coords.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y.toFixed(1)}`).join(' ');
  const areaPath = `${linePath} L ${coords[coords.length - 1].x} ${plotBottom} L ${coords[0].x} ${plotBottom} Z`;
  const gridTicks = [9.6, 9.7, 9.8, 9.9, 10.0];

  return (
    <div className="rounded-2xl border border-slate-900/10 bg-white/55 p-4 sm:p-5 dark:border-white/10 dark:bg-white/[0.035]">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <TrendingUp className="h-4 w-4 text-[var(--accent)]" />
          <h3 className="text-xs font-semibold tracking-[0.12em] text-slate-700 uppercase dark:text-slate-200">
            B.Tech SGPA Progression
          </h3>
        </div>
        <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
          Click a point to open semester table
        </span>
      </div>

      <svg
        viewBox="0 0 520 172"
        className="h-auto w-full overflow-visible"
        role="img"
        aria-label="SGPA progression chart: Sem 1 9.71, Sem 2 9.83, Sem 3 9.93"
      >
        <defs>
          <linearGradient id={`${uid}-area`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.28" />
            <stop offset="100%" stopColor="var(--accent)" stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {gridTicks.map((tick) => {
          const y = toY(tick);
          return (
            <g key={tick}>
              <line
                x1="44"
                x2="492"
                y1={y}
                y2={y}
                stroke="currentColor"
                className="text-slate-900/10 dark:text-white/10"
                strokeDasharray={tick === 10.0 ? undefined : '3 4'}
                strokeWidth="1"
              />
              <text
                x="36"
                y={y + 3.5}
                textAnchor="end"
                className="fill-slate-500 text-[10px] tabular-nums dark:fill-slate-400"
              >
                {tick.toFixed(1)}
              </text>
            </g>
          );
        })}

        <path d={areaPath} fill={`url(#${uid}-area)`} />
        <path
          d={linePath}
          fill="none"
          stroke="var(--accent)"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {coords.map((pt) => (
          <g
            key={pt.id}
            role="button"
            tabIndex={0}
            aria-label={`View ${pt.label} transcript (SGPA ${pt.sgpa.toFixed(2)})`}
            onClick={() => onSelectSemester(pt.id)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onSelectSemester(pt.id);
              }
            }}
            className="cursor-pointer outline-none"
          >
            <circle cx={pt.x} cy={pt.y} r="14" fill="transparent" />
            <circle
              cx={pt.x}
              cy={pt.y}
              r="5.5"
              fill="var(--accent)"
              className="stroke-white dark:stroke-[#0e1524]"
              strokeWidth="2"
            />
            <text
              x={pt.x}
              y={pt.y - 12}
              textAnchor="middle"
              className="fill-slate-900 text-[12px] font-semibold tabular-nums dark:fill-white"
            >
              {pt.sgpa.toFixed(2)}
            </text>
            <text
              x={pt.x}
              y={plotBottom + 18}
              textAnchor="middle"
              className="fill-slate-800 text-[11px] font-semibold dark:fill-slate-200"
            >
              {pt.label}
            </text>
            <text
              x={pt.x}
              y={plotBottom + 32}
              textAnchor="middle"
              className="fill-slate-500 text-[9.5px] dark:fill-slate-400"
            >
              {pt.term}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}

function LegendCard({ title, note }: { title: string; note: string }) {
  return (
    <div className="flex items-start gap-2.5 rounded-xl border border-slate-900/10 bg-white/45 px-3.5 py-3 text-xs leading-relaxed text-slate-600 dark:border-white/10 dark:bg-white/[0.03] dark:text-slate-400">
      <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-500 dark:text-slate-400" />
      <p>
        <span className="font-semibold text-slate-800 dark:text-slate-200">{title}: </span>
        {note}
      </p>
    </div>
  );
}

function UniversityTranscript({ semester }: { semester: UniversitySemester }) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-slate-900/10 bg-white/60 p-4 sm:p-5 dark:border-white/10 dark:bg-white/[0.04]">
        <div className="space-y-1">
          <p className="text-[10.5px] font-semibold tracking-[0.14em] text-slate-500 uppercase dark:text-slate-400">
            {academicsData.btech.degree}
          </p>
          <h3 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-white">
            {semester.label}
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-300/85">
            {academicsData.btech.campus}
          </p>
          <p className="text-[11.5px] text-slate-500 dark:text-slate-400">
            {semester.term}
            {semester.examPeriod ? ` · Examinations: ${semester.examPeriod}` : ''}
          </p>
        </div>

        <div className="rounded-xl border border-slate-900/10 bg-white/80 px-4 py-2.5 text-right dark:border-white/12 dark:bg-white/[0.06]">
          <p className="text-[10px] font-semibold tracking-[0.14em] text-slate-500 uppercase dark:text-slate-400">
            SGPA
          </p>
          <p className="text-2xl font-bold tracking-tight text-slate-900 tabular-nums dark:text-white">
            {semester.sgpa}
          </p>
          {semester.creditsSummary && (
            <p className="text-[10.5px] text-slate-500 tabular-nums dark:text-slate-400">
              {semester.creditsSummary} credits
            </p>
          )}
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-900/10 bg-white/55 dark:border-white/10 dark:bg-white/[0.035]">
        <div className="os-scroll overflow-x-auto">
          <table className="w-full min-w-[540px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-900/10 bg-slate-900/[0.04] text-[10.5px] font-semibold tracking-[0.1em] text-slate-600 uppercase dark:border-white/10 dark:bg-white/[0.05] dark:text-slate-300">
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Course Name</th>
                {semester.hasCreditColumns ? (
                  <th className="px-3 py-3 text-right">Credits</th>
                ) : (
                  <th className="px-3 py-3 text-center">Type</th>
                )}
                <th className="px-3 py-3 text-center">Grade</th>
                {semester.hasCreditColumns && (
                  <th className="px-4 py-3 text-right">Grade Points</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-900/8 dark:divide-white/[0.07]">
              {semester.courses.map((course, idx) => (
                <tr
                  key={course.code}
                  className={`transition-colors hover:bg-sky-500/[0.05] dark:hover:bg-white/[0.045] ${
                    idx % 2 === 1 ? 'bg-slate-900/[0.015] dark:bg-white/[0.012]' : ''
                  }`}
                >
                  <td className="px-4 py-2.5 font-mono text-[11.5px] font-medium whitespace-nowrap text-slate-600 dark:text-slate-300">
                    {course.code}
                  </td>
                  <td className="px-4 py-2.5 font-medium text-slate-900 dark:text-slate-100">
                    {course.name}
                  </td>
                  {semester.hasCreditColumns ? (
                    <td className="px-3 py-2.5 text-right whitespace-nowrap text-slate-700 tabular-nums dark:text-slate-300">
                      {course.credits}
                    </td>
                  ) : (
                    <td className="px-3 py-2.5 text-center whitespace-nowrap text-slate-600 dark:text-slate-400">
                      {course.type}
                    </td>
                  )}
                  <td className="px-3 py-2.5 text-center whitespace-nowrap">
                    <GradePill grade={course.grade} />
                  </td>
                  {semester.hasCreditColumns && (
                    <td className="px-4 py-2.5 text-right font-medium whitespace-nowrap text-slate-800 tabular-nums dark:text-slate-200">
                      {course.gradePoints}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t border-slate-900/12 bg-slate-900/[0.035] text-xs font-semibold text-slate-900 dark:border-white/12 dark:bg-white/[0.045] dark:text-white">
                {semester.hasCreditColumns ? (
                  <>
                    <td colSpan={2} className="px-4 py-3">
                      Semester Summary · SGPA {semester.sgpa}
                    </td>
                    <td className="px-3 py-3 text-right tabular-nums">
                      {semester.creditsSummary}
                    </td>
                    <td className="px-3 py-3 text-center">—</td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      {semester.totalGradePoints}
                    </td>
                  </>
                ) : (
                  <td colSpan={4} className="px-4 py-3 tabular-nums">
                    Semester Summary · {semester.courses.length} Courses · SGPA {semester.sgpa}
                  </td>
                )}
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      <LegendCard title="Amrita Grading Scale" note={academicsData.btech.gradingScale} />
    </div>
  );
}

function CambridgeTranscript({ record }: { record: CambridgeRecord }) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-slate-900/10 bg-white/60 p-4 sm:p-5 dark:border-white/10 dark:bg-white/[0.04]">
        <div className="space-y-1">
          <p className="text-[10.5px] font-semibold tracking-[0.14em] text-slate-500 uppercase dark:text-slate-400">
            {record.qualification}
          </p>
          <h3 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-white">
            {record.tabLabel}
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-300/85">
            {record.institution}
          </p>
          <p className="text-[11.5px] text-slate-500 dark:text-slate-400">
            {record.board} · Series: {record.examSeries}
          </p>
        </div>

        <div className="rounded-xl border border-slate-900/10 bg-white/80 px-4 py-2.5 text-right dark:border-white/12 dark:bg-white/[0.06]">
          <p className="text-[10px] font-semibold tracking-[0.14em] text-slate-500 uppercase dark:text-slate-400">
            Result Summary
          </p>
          <p className="mt-0.5 text-sm font-bold text-slate-900 dark:text-white">
            {record.summaryBadge}
          </p>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-900/10 bg-white/55 dark:border-white/10 dark:bg-white/[0.035]">
        <div className="os-scroll overflow-x-auto">
          <table className="w-full min-w-[540px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-900/10 bg-slate-900/[0.04] text-[10.5px] font-semibold tracking-[0.1em] text-slate-600 uppercase dark:border-white/10 dark:bg-white/[0.05] dark:text-slate-300">
                <th className="px-4 py-3">Syllabus</th>
                <th className="px-4 py-3">Subject</th>
                <th className="px-3 py-3">Level</th>
                <th className="px-3 py-3 text-center">Grade</th>
                <th className="px-4 py-3 text-right">PUM</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-900/8 dark:divide-white/[0.07]">
              {record.subjects.map((sub, idx) => (
                <tr
                  key={sub.syllabus}
                  className={`transition-colors hover:bg-sky-500/[0.05] dark:hover:bg-white/[0.045] ${
                    idx % 2 === 1 ? 'bg-slate-900/[0.015] dark:bg-white/[0.012]' : ''
                  }`}
                >
                  <td className="px-4 py-2.5 font-mono text-[11.5px] font-medium whitespace-nowrap text-slate-600 dark:text-slate-300">
                    {sub.syllabus}
                  </td>
                  <td className="px-4 py-2.5 font-medium text-slate-900 dark:text-slate-100">
                    {sub.subject}
                  </td>
                  <td className="px-3 py-2.5 whitespace-nowrap text-slate-600 dark:text-slate-400">
                    {sub.level}
                  </td>
                  <td className="px-3 py-2.5 text-center whitespace-nowrap">
                    <GradePill grade={sub.grade} />
                  </td>
                  <td className="px-4 py-2.5 whitespace-nowrap">
                    <div className="flex items-center justify-end gap-2">
                      <div className="hidden h-1.5 w-16 overflow-hidden rounded-full bg-slate-900/10 sm:block dark:bg-white/10">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${Math.min(100, Math.max(0, sub.pum))}%`,
                            backgroundColor: 'var(--accent)',
                          }}
                        />
                      </div>
                      <span className="w-9 text-right font-semibold text-slate-800 tabular-nums dark:text-slate-200">
                        {sub.pum}%
                      </span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <LegendCard title="Cambridge Grading Note" note={record.scaleNote} />
    </div>
  );
}

function SeeTranscript({ record }: { record: SeeRecord }) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-slate-900/10 bg-white/60 p-4 sm:p-5 dark:border-white/10 dark:bg-white/[0.04]">
        <div className="space-y-1">
          <p className="text-[10.5px] font-semibold tracking-[0.14em] text-slate-500 uppercase dark:text-slate-400">
            Secondary Education Examination (SEE)
          </p>
          <h3 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-white">
            {record.tabLabel}
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-300/85">
            {record.institution}
          </p>
          <p className="text-[11.5px] text-slate-500 dark:text-slate-400">
            {record.board} · {record.examYear} · Issued {record.issued}
          </p>
        </div>

        <div className="rounded-xl border border-slate-900/10 bg-white/80 px-4 py-2.5 text-right dark:border-white/12 dark:bg-white/[0.06]">
          <p className="text-[10px] font-semibold tracking-[0.14em] text-slate-500 uppercase dark:text-slate-400">
            Overall GPA
          </p>
          <p className="text-2xl font-bold tracking-tight text-slate-900 tabular-nums dark:text-white">
            {record.gpa}
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {' '}
              / {record.maxGpa}
            </span>
          </p>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-900/10 bg-white/55 dark:border-white/10 dark:bg-white/[0.035]">
        <div className="os-scroll overflow-x-auto">
          <table className="w-full min-w-[560px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-900/10 bg-slate-900/[0.04] text-[10.5px] font-semibold tracking-[0.1em] text-slate-600 uppercase dark:border-white/10 dark:bg-white/[0.05] dark:text-slate-300">
                <th className="px-4 py-3">SN</th>
                <th className="px-4 py-3">Subject</th>
                <th className="px-3 py-3 text-center">TH</th>
                <th className="px-3 py-3 text-center">PR</th>
                <th className="px-3 py-3 text-center">Final</th>
                <th className="px-4 py-3 text-right">Grade Point</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-900/8 dark:divide-white/[0.07]">
              {record.subjects.map((sub, idx) => (
                <tr
                  key={sub.sn}
                  className={`transition-colors hover:bg-sky-500/[0.05] dark:hover:bg-white/[0.045] ${
                    idx % 2 === 1 ? 'bg-slate-900/[0.015] dark:bg-white/[0.012]' : ''
                  }`}
                >
                  <td className="px-4 py-2.5 font-mono text-[11.5px] text-slate-500 tabular-nums dark:text-slate-400">
                    {sub.sn}
                  </td>
                  <td className="px-4 py-2.5 font-medium text-slate-900 dark:text-slate-100">
                    {sub.subject}
                  </td>
                  <td className="px-3 py-2.5 text-center font-medium whitespace-nowrap text-slate-700 dark:text-slate-300">
                    {sub.th}
                  </td>
                  <td className="px-3 py-2.5 text-center font-medium whitespace-nowrap text-slate-600 dark:text-slate-400">
                    {sub.pr}
                  </td>
                  <td className="px-3 py-2.5 text-center whitespace-nowrap">
                    <GradePill grade={sub.finalGrade} />
                  </td>
                  <td className="px-4 py-2.5 text-right font-semibold whitespace-nowrap text-slate-800 tabular-nums dark:text-slate-200">
                    {sub.gp}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t border-slate-900/12 bg-slate-900/[0.035] text-xs font-semibold text-slate-900 dark:border-white/12 dark:bg-white/[0.045] dark:text-white">
                <td colSpan={5} className="px-4 py-3">
                  Examination Summary · {record.subjects.length} Subjects
                </td>
                <td className="px-4 py-3 text-right tabular-nums">
                  GPA {record.gpa} / {record.maxGpa}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      <LegendCard title="NEB Grading Scale" note={record.scaleNote} />
    </div>
  );
}

export function AcademicsWindow({
  windowState,
  isActive,
  offset,
  onFocus,
  onClose,
  onCommitClose,
  onMinimize,
  onCommitMinimize,
  onToggleMaximize,
  onMoveOffset,
}: AcademicsWindowProps) {
  const [activeTab, setActiveTab] = useState<AcademicsTabId>('overview');

  const tabIndex = useMemo(
    () => TAB_ITEMS.findIndex((item) => item.id === activeTab),
    [activeTab],
  );
  const prevTab = tabIndex > 1 ? TAB_ITEMS[tabIndex - 1] : null;
  const nextTab = tabIndex >= 1 && tabIndex < TAB_ITEMS.length - 1 ? TAB_ITEMS[tabIndex + 1] : null;

  const activeSemester = academicsData.btech.semesters.find((s) => s.id === activeTab);

  const timelineCards: Array<{
    target: AcademicsTabId;
    icon: typeof GraduationCap;
    stage: string;
    title: string;
    org: string;
    period: string;
    scoreBadge: string;
  }> = [
    {
      target: 'sem-3',
      icon: GraduationCap,
      stage: 'Undergraduate · 2025 Batch',
      title: academicsData.btech.degree,
      org: academicsData.btech.campus,
      period: academicsData.btech.programStatus,
      scoreBadge: `CGPA ${academicsData.btech.currentCgpa} / 10`,
    },
    {
      target: 'class-12',
      icon: Award,
      stage: 'Class 12 · Cambridge A Level',
      title: academicsData.class12.qualification,
      org: academicsData.class12.institution,
      period: `Cambridge International · ${academicsData.class12.examSeries}`,
      scoreBadge: '2 A* · 2 A · b (AS)',
    },
    {
      target: 'class-11',
      icon: BookOpen,
      stage: 'Class 11 · Cambridge AS Level',
      title: academicsData.class11.qualification,
      org: academicsData.class11.institution,
      period: `CAIE · ${academicsData.class11.examSeries}`,
      scoreBadge: "4 'a' (STEM)",
    },
    {
      target: 'class-10',
      icon: School,
      stage: 'Class 10 · SEE',
      title: 'Secondary Education Examination',
      org: academicsData.class10.institution,
      period: `NEB, Nepal · ${academicsData.class10.examYear}`,
      scoreBadge: `GPA ${academicsData.class10.gpa} / 4.00`,
    },
  ];

  return (
    <WindowFrame
      windowState={windowState}
      isActive={isActive}
      offset={offset}
      onFocus={onFocus}
      onClose={onClose}
      onCommitClose={onCommitClose}
      onMinimize={onMinimize}
      onCommitMinimize={onCommitMinimize}
      onToggleMaximize={onToggleMaximize}
      onMoveOffset={onMoveOffset}
      maxWidthClass="max-w-[940px]"
      heightClass="md:h-[min(640px,100%)]"
      bodyClassName="relative z-10 flex min-h-0 flex-1 flex-col overflow-hidden"
    >
      <div className="flex min-h-0 flex-1 flex-col md:flex-row">
        {/* Desktop Sidebar */}
        <aside className="hidden w-[228px] shrink-0 flex-col border-r border-slate-900/10 bg-slate-900/[0.025] p-3 md:flex dark:border-white/10 dark:bg-white/[0.02]">
          <p className="mb-2 px-2.5 pt-1 text-[10px] font-semibold tracking-[0.16em] text-slate-500 uppercase dark:text-slate-400">
            Academic Transcript
          </p>
          <nav className="flex flex-col gap-0.5" aria-label="Academic records">
            {TAB_ITEMS.map((tab) => {
              const selected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center justify-between gap-2 rounded-xl border px-2.5 py-2 text-left text-[12px] font-medium transition-colors ${
                    selected
                      ? 'accent-pill-active'
                      : 'border-transparent text-slate-700 hover:bg-slate-900/6 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-white/8 dark:hover:text-white'
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    {tab.id === 'overview' && (
                      <LayoutGrid className="h-3.5 w-3.5 shrink-0" />
                    )}
                    <span className="truncate">{tab.label}</span>
                  </span>
                  {tab.badge && (
                    <span className="shrink-0 text-[10.5px] font-semibold opacity-80 tabular-nums">
                      {tab.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="mt-auto rounded-xl border border-slate-900/8 bg-white/45 px-3 py-2.5 dark:border-white/10 dark:bg-white/[0.03]">
            <p className="text-[10px] font-semibold tracking-[0.14em] text-slate-500 uppercase dark:text-slate-400">
              Current Standing
            </p>
            <p className="mt-1 text-lg font-bold text-slate-900 tabular-nums dark:text-white">
              {academicsData.btech.currentCgpa}{' '}
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                / 10
              </span>
            </p>
            <p className="text-[10.5px] text-slate-500 dark:text-slate-400">
              B.Tech CSE · Amrita
            </p>
          </div>
        </aside>

        {/* Mobile Horizontal Tabs */}
        <div className="no-scrollbar flex shrink-0 items-center gap-1.5 overflow-x-auto border-b border-slate-900/10 px-3 py-2.5 md:hidden dark:border-white/10">
          {TAB_ITEMS.map((tab) => {
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                  selected
                    ? 'accent-pill-active'
                    : 'border-slate-900/10 bg-white/55 text-slate-700 dark:border-white/12 dark:bg-white/[0.06] dark:text-slate-300'
                }`}
              >
                <span>{tab.mobileLabel}</span>
                {tab.badge && (
                  <span className="text-[10px] opacity-75 tabular-nums">{tab.badge}</span>
                )}
              </button>
            );
          })}
        </div>

        {/* Main Content Pane */}
        <div className="os-scroll min-h-0 flex-1 overflow-y-auto p-4 sm:p-6">
          {activeTab === 'overview' ? (
            <div className="animate-overlay-in mx-auto flex max-w-[780px] flex-col gap-5">
              <div>
                <p className="text-[10.5px] font-semibold tracking-[0.16em] text-slate-500 uppercase dark:text-slate-400">
                  Education Record
                </p>
                <h2 className="mt-0.5 text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
                  Academics
                </h2>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-300/85">
                  Verified academic summaries from Class 10 (SEE) through B.Tech CSE Semester 3.
                </p>
              </div>

              {/* 4 KPI Summary Cards */}
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <div className="rounded-2xl border border-slate-900/10 bg-white/60 p-3.5 dark:border-white/10 dark:bg-white/[0.04]">
                  <p className="text-[10px] font-semibold tracking-[0.13em] text-slate-500 uppercase dark:text-slate-400">
                    Current CGPA
                  </p>
                  <p className="mt-1.5 text-xl font-bold text-slate-900 tabular-nums dark:text-white">
                    9.83{' '}
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      / 10
                    </span>
                  </p>
                  <p className="mt-0.5 text-[10.5px] text-slate-500 dark:text-slate-400">
                    B.Tech CSE · Amrita
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-900/10 bg-white/60 p-3.5 dark:border-white/10 dark:bg-white/[0.04]">
                  <p className="text-[10px] font-semibold tracking-[0.13em] text-slate-500 uppercase dark:text-slate-400">
                    Latest SGPA
                  </p>
                  <p className="mt-1.5 text-xl font-bold text-slate-900 tabular-nums dark:text-white">
                    9.93
                  </p>
                  <p className="mt-0.5 text-[10.5px] text-emerald-700 tabular-nums dark:text-emerald-300">
                    Semester 3 · +0.10 trend
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-900/10 bg-white/60 p-3.5 dark:border-white/10 dark:bg-white/[0.04]">
                  <p className="text-[10px] font-semibold tracking-[0.13em] text-slate-500 uppercase dark:text-slate-400">
                    Class 12 (A Level)
                  </p>
                  <p className="mt-1.5 text-xl font-bold text-slate-900 dark:text-white">
                    2 A* · 2 A
                  </p>
                  <p className="mt-0.5 text-[10.5px] text-slate-500 dark:text-slate-400">
                    Cambridge · Jun 2024
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-900/10 bg-white/60 p-3.5 dark:border-white/10 dark:bg-white/[0.04]">
                  <p className="text-[10px] font-semibold tracking-[0.13em] text-slate-500 uppercase dark:text-slate-400">
                    Class 10 (SEE)
                  </p>
                  <p className="mt-1.5 text-xl font-bold text-slate-900 tabular-nums dark:text-white">
                    3.70{' '}
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      / 4.0
                    </span>
                  </p>
                  <p className="mt-0.5 text-[10.5px] text-slate-500 dark:text-slate-400">
                    NEB · 2022 AD
                  </p>
                </div>
              </div>

              {/* Pure inline SVG SGPA progression chart */}
              <SgpaProgressionChart
                onSelectSemester={(semId) => setActiveTab(semId)}
              />

              {/* Education Timeline Cards */}
              <div className="space-y-3">
                <h3 className="text-[11px] font-semibold tracking-[0.15em] text-slate-500 uppercase dark:text-slate-400">
                  Education Timeline
                </h3>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {timelineCards.map(({ target, icon: Icon, stage, title, org, period, scoreBadge }) => (
                    <div
                      key={target}
                      className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-900/10 bg-white/55 p-4 dark:border-white/10 dark:bg-white/[0.035]"
                    >
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-900/10 bg-white/80 text-slate-700 dark:border-white/12 dark:bg-white/[0.07] dark:text-slate-200">
                            <Icon className="h-4 w-4" />
                          </span>
                          <span className="accent-pill-active rounded-full border px-2.5 py-0.5 text-[10.5px] font-semibold tabular-nums">
                            {scoreBadge}
                          </span>
                        </div>
                        <div>
                          <p className="text-[10px] font-semibold tracking-[0.13em] text-slate-500 uppercase dark:text-slate-400">
                            {stage}
                          </p>
                          <h4 className="mt-0.5 text-[13.5px] font-semibold text-slate-900 dark:text-white">
                            {title}
                          </h4>
                          <p className="mt-0.5 text-[11.5px] text-slate-600 dark:text-slate-300/85">
                            {org}
                          </p>
                          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                            {period}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => setActiveTab(target)}
                        className="liquid-glass-pill inline-flex w-fit items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-white dark:text-slate-100 dark:hover:bg-white/14"
                      >
                        <span>View Transcript</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div key={activeTab} className="animate-overlay-in mx-auto flex max-w-[780px] flex-col gap-4">
              {/* Breadcrumb & Prev/Next switcher */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('overview')}
                  className="liquid-glass-pill inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-white dark:text-slate-100 dark:hover:bg-white/14"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Overview</span>
                </button>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={!prevTab}
                    onClick={() => prevTab && setActiveTab(prevTab.id)}
                    className="liquid-glass-pill inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-white disabled:opacity-35 dark:text-slate-200 dark:hover:bg-white/14"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">{prevTab ? prevTab.mobileLabel : 'Prev'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={!nextTab}
                    onClick={() => nextTab && setActiveTab(nextTab.id)}
                    className="liquid-glass-pill inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-white disabled:opacity-35 dark:text-slate-200 dark:hover:bg-white/14"
                  >
                    <span className="hidden sm:inline">{nextTab ? nextTab.mobileLabel : 'Next'}</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {activeSemester && <UniversityTranscript semester={activeSemester} />}
              {activeTab === 'class-12' && <CambridgeTranscript record={academicsData.class12} />}
              {activeTab === 'class-11' && <CambridgeTranscript record={academicsData.class11} />}
              {activeTab === 'class-10' && <SeeTranscript record={academicsData.class10} />}
            </div>
          )}
        </div>
      </div>
    </WindowFrame>
  );
}
