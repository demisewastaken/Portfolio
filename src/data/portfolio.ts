import type { WindowId } from '../types/window';

export type FolderIconBadge = 'image' | 'code' | 'camera' | 'terminal' | 'mail';

export type DockIconKey =
  | 'desktop'
  | 'about'
  | 'gallery'
  | 'projects'
  | 'hobbies'
  | 'academics'
  | 'contact'
  | 'terminal'
  | 'settings';

export interface DesktopFolderConfig {
  id: WindowId;
  label: string;
  iconBadge: FolderIconBadge;
  position: 'left' | 'right';
}

export type ThemeMode = 'light' | 'dark';

export interface DockAppConfig {
  id: string;
  label: string;
  icon: DockIconKey;
  /** Relative path under `public/` (resolved with `resolveAssetUrl()`). */
  iconPath: string;
  linkedWindowId: WindowId | null;
  /** Adds a subtle bright edge halo in Dark Mode for dark filled PNG artwork. */
  darkContrastHalo?: boolean;
  /** Inverts monochrome dark-ink PNG icons in Dark Mode for crisp contrast. */
  darkInvert?: boolean;
}

export interface ExternalDockItem {
  kind: 'external';
  id: string;
  label: string;
  /** Relative path under `public/` (resolved with `resolveAssetUrl()`). */
  iconPath: string;
  href: string;
  darkContrastHalo?: boolean;
  darkInvert?: boolean;
  /** Clips opaque full-bleed square icon tiles into a crisp macOS squircle. */
  roundedTile?: boolean;
}

export interface SocialLink {
  label: string;
  href: string;
  handle: string;
  /** Relative path under `public/` (resolved with `resolveAssetUrl()`). */
  iconPath: string;
  /** Inverts pure black monochrome logos cleanly in Dark Mode. */
  darkInvert?: boolean;
  /** Adds a subtle hairline ring in Dark Mode so dark rounded tiles stand out. */
  darkRing?: boolean;
  /** Adds a dark rounded backing in Light Mode so white stroke marks stay visible. */
  lightBacking?: boolean;
}

export interface SkillGroup {
  category: string;
  items: string[];
}

export type HobbyIconKey =
  | 'compass'
  | 'cpu'
  | 'film'
  | 'mountain'
  | 'puzzle'
  | 'crown';

export interface HobbyProfileLink {
  label: string;
  handle: string;
  href: string;
  /** Relative path under `public/` (resolved with `resolveAssetUrl()`). */
  iconPath: string;
}

export interface HobbyTeaser {
  label: string;
  prompt: string;
  hint: string;
  answer: string;
}

export interface HobbyItem {
  id: string;
  title: string;
  tagline: string;
  summary: string;
  /** Fallback Lucide icon key rendered strictly if `iconPath` fails to load. */
  icon: HobbyIconKey;
  /** Relative path under `public/` (resolved with `resolveAssetUrl()`). */
  iconPath: string;
  /** Inverts pure black monochrome PNG logos cleanly in Dark Mode. */
  darkInvert?: boolean;
  /** Optional external profile card rendered inside the hobby detail view. */
  profileLink?: HobbyProfileLink;
  /** Optional lightweight toggleable teaser inside calm journal entries. */
  teaser?: HobbyTeaser;
}

export type ProjectCategory =
  | 'Systems & Full-Stack'
  | 'AI & Fintech'
  | 'Web & UI';

export type ProjectStatus = 'Live' | 'Hackathon' | 'Experiment';

export interface ProjectRepoLink {
  label: string;
  url: string;
}

export interface ProjectSection {
  title: string;
  paragraphs: string[];
}

export interface ProjectItem {
  id: string;
  title: string;
  tagline: string;
  /** Optional confirmed release year; omitted gracefully in UI when absent. */
  year?: number;
  category: ProjectCategory;
  status: ProjectStatus;
  featured: boolean;
  role?: string;
  timeline?: string;
  deliverables?: string[];
  techStack: string[];
  summary: string;
  /** Structured editorial sections extracted from project write-up notes. */
  sections?: ProjectSection[];
  highlights: string[];
  /** Relative path under `public/` (resolved with `resolveAssetUrl()`). */
  coverImage?: string | null;
  /** Dark palette pair used for procedural fallback preview artwork. */
  accentGradient: [string, string];
  /** Optional gallery strip images inside the case study view. */
  previewImages?: string[];
  liveUrl?: string;
  /** Optional deployed backend API URL when documented. */
  apiUrl?: string;
  /** Supports single or multiple repositories (e.g. Frontend + Backend). */
  repoLinks?: ProjectRepoLink[];
  /** Optional single repo fallback for compatibility. */
  repoUrl?: string;
}

export interface UniversityCourse {
  code: string;
  name: string;
  credits?: string;
  type: string;
  grade: string;
  gradePoints?: string;
}

export interface UniversitySemester {
  id: 'sem-3' | 'sem-2' | 'sem-1';
  label: string;
  shortLabel: string;
  term: string;
  examPeriod?: string;
  sgpa: string;
  creditsSummary?: string;
  totalGradePoints?: string;
  hasCreditColumns: boolean;
  courses: UniversityCourse[];
}

export interface CambridgeSubject {
  syllabus: string;
  subject: string;
  level: string;
  grade: string;
  pum: number;
}

export interface CambridgeRecord {
  id: 'class-12' | 'class-11';
  stage: string;
  tabLabel: string;
  board: string;
  institution: string;
  examSeries: string;
  qualification: string;
  summaryBadge: string;
  scaleNote: string;
  subjects: CambridgeSubject[];
}

export interface SeeSubject {
  sn: string;
  subject: string;
  th: string;
  pr: string;
  finalGrade: string;
  gp: string;
}

export interface SeeRecord {
  id: 'class-10';
  stage: string;
  tabLabel: string;
  board: string;
  institution: string;
  examYear: string;
  issued: string;
  gpa: string;
  maxGpa: string;
  scaleNote: string;
  subjects: SeeSubject[];
}

export type GalleryCategory = 'Certificates' | 'Photography' | 'Events';

export type GalleryAspect = 'landscape' | 'portrait' | 'square';

export interface GalleryItem {
  id: string;
  title: string;
  category: GalleryCategory;
  /** Optional formatted display date (e.g. `'Feb 14, 2026'`). */
  date?: string;
  /** Optional location label (e.g. `'Bengaluru, India'`). */
  location?: string;
  /** Optional year or subtitle; leave blank until customized. */
  year?: number;
  medium: string;
  caption: string;
  aspect: GalleryAspect;
  /** Path under `public/` (resolved via `resolveAssetUrl()`). */
  image: string;
  /** Use `object-contain` inside a matte frame so certificate seals/text never crop. */
  fit?: 'cover' | 'contain';
}

/**
 * One-line crop/zoom framing constants for `public/images/profile.jpeg` (`800×800`).
 * Face sits around x ≈ 44%, y ≈ 52%–64% so scaling keeps full edge coverage inside
 * `overflow-hidden` frames with zero white gaps.
 */
export const profilePhotoFocus = {
  /** Tall `aspect-[3/4]` portrait card in `AboutWindow`. */
  portrait: 'object-cover object-[44%_62%] origin-[44%_62%] scale-[1.58]',
  /** Compact circular avatars in `ContactWindow` & `SettingsWindow`. */
  avatar: 'object-cover object-[44%_56%] origin-[44%_56%] scale-[1.8]',
} as const;
/**
 * Categorized technical skills rendered as labeled chip rows in `AboutWindow`.
 * Edit or extend any group directly below.
 */
export const skillGroups: SkillGroup[] = [
  {
    category: 'Languages',
    items: ['TypeScript', 'Java', 'JavaScript', 'SQL'],
  },
  {
    category: 'Frontend & Mobile',
    items: ['React Native', 'Expo', 'Next.js', 'MapLibre', 'WebAssembly'],
  },
  {
    category: 'Backend & Data',
    items: ['Fastify', 'Spring Boot', 'PostgreSQL (PostGIS)', 'Redis', 'Docker'],
  },
  {
    category: 'AI & Core',
    items: ['DSA & CP', 'LLM APIs'],
  },
  // Add more skills here
];

/**
 * Single source of truth for all editable portfolio information.
 * Local asset paths (profileImage, resumePath) are relative to `public/`
 * and resolved at runtime using `import.meta.env.BASE_URL`.
 *
 * Optional static Contact form endpoint (for future upgrades):
 * Since this site deploys statically to GitHub Pages, `ContactWindow` uses
 * a validated `mailto:` link + Copy Message flow with zero backend calls.
 * If you want server-side form submission later, hook up Formspree or
 * Web3Forms inside `src/components/ContactWindow.tsx`.
 */
export const portfolio = {
  name: 'Dikshit Ghimire',
  shortMonogram: 'DG',
  roleBadge: 'CSE UNDERGRAD · Problem-Solver & CP',
  greeting: "Hi, I'm Dikshit Ghimire",
  bio: '2nd-year B.Tech CSE student (4th semester) at Amrita Vishwa Vidyapeetham, Bengaluru, focused on DSA, competitive programming, and shipping full-stack systems. I’ve built cross-platform apps with PostGIS verification (GharKhoj), authoritative WebSocket + WASM engines (DiChess), and voice-first AI fintech tools (Paytm Soundbox-to-Credit).',
  institution: 'Amrita Vishwa Vidyapeetham',
  location: 'Bengaluru, India',
  // Editable status pill shown in Control Center & Contact window
  availability: 'Open to internships & collabs',
  /**
   * Profile portrait stored inside `public/images/profile.jpeg`.
   * Resolved via `resolveAssetUrl()` with automatic `DG` monogram fallback on error.
   */
  profileImage: 'images/profile.jpeg' as string | null,
  profileImageAlt: 'Portrait of Dikshit Ghimire',
  /**
   * Desktop wallpapers (Light & Dark modes) resolved via `resolveAssetUrl()`.
   * Files live inside `public/images/wallpaper-light.jpg` and `public/images/wallpaper-dark.jpg`.
   * Set either field to `null` to fall back to the built-in abstract Liquid Glass gradients.
   */
  wallpapers: {
    light: 'images/wallpaper-light.jpg' as string | null,
    dark: 'images/wallpaper-dark.jpg' as string | null,
  },
  /**
   * Resume PDF stored inside `public/resume/Resume.pdf` (exact capital `R` for GitHub Pages).
   * Resolved via `resolveAssetUrl()` across About Me, Menu Bar, Spotlight, and Terminal.
   */
  resumePath: 'resume/Resume.pdf' as string | null,
  resumeDownloadName: 'Dikshit_Ghimire_Resume.pdf',
  email: 'dikshitghimire100@gmail.com',
  socials: [
    {
      label: 'GitHub',
      href: 'https://github.com/demisewastaken',
      handle: '@demisewastaken',
      iconPath: 'images/logos/github.png',
      darkInvert: true,
    },
    {
      label: 'LinkedIn',
      href: 'https://www.linkedin.com/in/dikshit-ghimire/',
      handle: 'in/dikshit-ghimire',
      iconPath: 'images/logos/linkedin.png',
    },
    {
      label: 'Instagram',
      href: 'https://www.instagram.com/demisewastaken/',
      handle: '@demisewastaken',
      iconPath: 'images/logos/instagram.png',
    },
    {
      label: 'Twitter / X',
      href: 'https://x.com/demisewasstaken?s=11',
      handle: '@demisewasstaken',
      iconPath: 'images/logos/twitter.png',
      darkRing: true,
    },
    {
      label: 'LeetCode',
      href: 'https://leetcode.com/u/demisewastaken/',
      handle: 'u/demisewastaken',
      iconPath: 'images/logos/leetcode.png',
      lightBacking: true,
    },
    {
      label: 'Codeforces',
      href: 'https://codeforces.com/profile/demisewastaken',
      handle: 'demisewastaken',
      iconPath: 'images/logos/codeforces.png',
    },
  ] satisfies SocialLink[],
};

export const desktopFolders: DesktopFolderConfig[] = [
  { id: 'gallery', label: 'Gallery', iconBadge: 'image', position: 'left' },
  { id: 'projects', label: 'Projects', iconBadge: 'code', position: 'left' },
  { id: 'hobbies', label: 'Hobbies', iconBadge: 'camera', position: 'left' },
  { id: 'terminal', label: 'Terminal', iconBadge: 'terminal', position: 'left' },
  { id: 'contact', label: 'Contact', iconBadge: 'mail', position: 'right' },
];

/**
 * Dock app icons wired to exact PNG filenames in `public/images/icons/`.
 * Order (with desktop dividers after index 0 and before index 6):
 *   desktop | about, gallery, projects, hobbies, academics | contact, terminal, settings
 */
export const dockApps: DockAppConfig[] = [
  {
    id: 'desktop',
    label: 'Desktop',
    icon: 'desktop',
    iconPath: 'images/icons/desktop.png',
    linkedWindowId: null,
  },
  {
    id: 'about',
    label: 'About Me',
    icon: 'about',
    iconPath: 'images/icons/aboutme.png',
    linkedWindowId: 'about',
  },
  {
    id: 'gallery',
    label: 'Gallery',
    icon: 'gallery',
    iconPath: 'images/icons/gallery.png',
    linkedWindowId: 'gallery',
  },
  {
    id: 'projects',
    label: 'Projects',
    icon: 'projects',
    iconPath: 'images/icons/project.png',
    linkedWindowId: 'projects',
  },
  {
    id: 'hobbies',
    label: 'Hobbies',
    icon: 'hobbies',
    iconPath: 'images/icons/notes.png',
    linkedWindowId: 'hobbies',
  },
  {
    id: 'academics',
    label: 'Academics',
    icon: 'academics',
    iconPath: 'images/icons/academics.png',
    linkedWindowId: 'academics',
    darkInvert: true,
  },
  {
    id: 'contact',
    label: 'Contact',
    icon: 'contact',
    iconPath: 'images/icons/mail.png',
    linkedWindowId: 'contact',
  },
  {
    id: 'terminal',
    label: 'Terminal',
    icon: 'terminal',
    iconPath: 'images/icons/terminal.png',
    linkedWindowId: 'terminal',
    darkContrastHalo: true,
  },
  {
    id: 'settings',
    label: 'Settings',
    icon: 'settings',
    iconPath: 'images/icons/settings.png',
    linkedWindowId: 'settings',
  },
];

export const windowTitles: Record<WindowId, string> = {
  about: `About Me — ${portfolio.name}`,
  projects: 'Projects',
  gallery: 'Gallery',
  hobbies: 'Hobbies',
  academics: 'Academics',
  terminal: 'Terminal',
  contact: 'Contact',
  settings: 'Settings',
};

/**
 * Verified academic records (Class 10 SEE -> Class 11 AS -> Class 12 A Level -> B.Tech CSE).
 * Strictly contains public academic summaries only — no private IDs or document uploads.
 */
export const academicsData = {
  btech: {
    institution: 'Amrita Vishwa Vidyapeetham',
    campus: 'Amrita School of Computing, Bengaluru, Karnataka',
    degree: 'B.Tech — Computer Science and Engineering',
    batch: '2025 Batch',
    programStatus: '2nd Year · 4th Semester (In Progress)',
    currentCgpa: '9.83',
    maxCgpa: '10.0',
    gradingScale:
      'O: 10 (Outstanding) · A+: 9.5 (Excellent) · A: 9 (Very Good) · B+: 8 (Good) · B: 7 (Above Average) · C: 6 (Average) · P: 5 (Pass) · F: 0 (Fail)',
    semesters: [
      {
        id: 'sem-3',
        label: 'B.Tech · Sem 3',
        shortLabel: 'Sem 3',
        term: '2026–2027 Odd Semester',
        sgpa: '9.93',
        hasCreditColumns: false,
        courses: [
          { code: '22ADM201', name: 'Strategic Lessons from Mahabharatha', type: 'Regular', grade: 'A+' },
          { code: '23CSE201', name: 'Procedural Programming using C', type: 'Regular', grade: 'O' },
          { code: '23CSE202', name: 'Database Management Systems', type: 'Regular', grade: 'O' },
          { code: '23CSE203', name: 'Data Structures and Algorithms', type: 'Regular', grade: 'O' },
          { code: '23CSE205', name: 'Digital Electronics', type: 'Regular', grade: 'O' },
          { code: '23CSE285', name: 'Digital Electronics Laboratory', type: 'Regular', grade: 'A' },
          { code: '23LSE201', name: 'Life Skills for Engineers I', type: 'Regular', grade: 'P' },
          { code: '23MAT206', name: 'Optimization Techniques', type: 'Regular', grade: 'O' },
        ],
      },
      {
        id: 'sem-2',
        label: 'B.Tech · Sem 2',
        shortLabel: 'Sem 2',
        term: '2025–2026 Even Semester',
        sgpa: '9.83',
        hasCreditColumns: false,
        courses: [
          { code: '22ADM111', name: 'Glimpses of Glorious India', type: 'Regular', grade: 'A+' },
          { code: '23CSE111', name: 'Object Oriented Programming', type: 'Regular', grade: 'O' },
          { code: '23CSE113', name: 'User Interface Design', type: 'Regular', grade: 'O' },
          { code: '23MAT116', name: 'Discrete Mathematics', type: 'Regular', grade: 'O' },
          { code: '23MAT117', name: 'Linear Algebra', type: 'Regular', grade: 'O' },
          { code: '23PHY115', name: 'Modern Physics', type: 'Regular', grade: 'O' },
          { code: '23ENG101', name: 'Technical Communication', type: 'Regular', grade: 'A' },
        ],
      },
      {
        id: 'sem-1',
        label: 'B.Tech · Sem 1',
        shortLabel: 'Sem 1',
        term: '2025–2026 Odd Semester',
        examPeriod: 'December 2025',
        sgpa: '9.71',
        creditsSummary: '19.0 / 19.0',
        totalGradePoints: '184.5',
        hasCreditColumns: true,
        courses: [
          { code: '22ADM101', name: 'Foundations of Indian Heritage', credits: '2.0', type: 'Regular', grade: 'A', gradePoints: '18.0' },
          { code: '22AVP103', name: 'Mastery Over Mind', credits: '2.0', type: 'Regular', grade: 'A+', gradePoints: '19.0' },
          { code: '23CSE101', name: 'Computational Problem Solving', credits: '4.0', type: 'Regular', grade: 'O', gradePoints: '40.0' },
          { code: '23EEE104', name: 'Introduction to Electrical and Electronics Engineering', credits: '3.0', type: 'Regular', grade: 'O', gradePoints: '30.0' },
          { code: '23EEE184', name: 'Basic Electrical and Electronics Engineering Practice', credits: '1.0', type: 'Regular', grade: 'A+', gradePoints: '9.5' },
          { code: '23MAT107', name: 'Calculus', credits: '4.0', type: 'Regular', grade: 'O', gradePoints: '40.0' },
          { code: '23CSE102', name: 'Computer Hardware Essentials', credits: '2.0', type: 'Regular', grade: 'A+', gradePoints: '19.0' },
          { code: '23MEE115', name: 'Manufacturing Practice', credits: '1.0', type: 'Regular', grade: 'A', gradePoints: '9.0' },
        ],
      },
    ] satisfies UniversitySemester[],
  },
  class12: {
    id: 'class-12',
    stage: 'Class 12',
    tabLabel: 'Class 12 · A Level',
    board: 'Cambridge International Education (Cambridge University Press & Assessment)',
    institution: 'Budhanilkantha School, Kathmandu',
    examSeries: 'June 2024',
    qualification: 'GCE Advanced Level (A Level) & Advanced Subsidiary Level (AS Level)',
    summaryBadge: '2 A* · 2 A (A Level) · b (AS)',
    scaleNote:
      'Percentage Uniform Mark (PUM) shows position within the grade band on a common scale, not the raw total mark achieved.',
    subjects: [
      { syllabus: '9709', subject: 'Mathematics', level: 'Advanced Level', grade: 'A*(a*)', pum: 91 },
      { syllabus: '9701', subject: 'Chemistry', level: 'Advanced Level', grade: 'A*(a*)', pum: 91 },
      { syllabus: '9702', subject: 'Physics', level: 'Advanced Level', grade: 'A(a)', pum: 89 },
      { syllabus: '9618', subject: 'Computer Science', level: 'Advanced Level', grade: 'A(a)', pum: 85 },
      { syllabus: '8021', subject: 'English General Paper', level: 'Advanced Subsidiary', grade: 'b(b)', pum: 75 },
    ],
  } satisfies CambridgeRecord,
  class11: {
    id: 'class-11',
    stage: 'Class 11',
    tabLabel: 'Class 11 · AS Level',
    board: 'Cambridge Assessment International Education (CAIE)',
    institution: 'Budhanilkantha School, Kathmandu',
    examSeries: 'November 2023',
    qualification: 'GCE Advanced Subsidiary Level (AS Level)',
    summaryBadge: "4 'a' Grades (STEM) · 5 Syllabuses",
    scaleNote:
      'AS Level grades run a(a) (highest) to e(e). PUM is a common scale showing position within the grade band.',
    subjects: [
      { syllabus: '9709', subject: 'Mathematics', level: 'Advanced Subsidiary', grade: 'a(a)', pum: 91 },
      { syllabus: '9702', subject: 'Physics', level: 'Advanced Subsidiary', grade: 'a(a)', pum: 91 },
      { syllabus: '9701', subject: 'Chemistry', level: 'Advanced Subsidiary', grade: 'a(a)', pum: 87 },
      { syllabus: '9618', subject: 'Computer Science', level: 'Advanced Subsidiary', grade: 'a(a)', pum: 85 },
      { syllabus: '9093', subject: 'English Language', level: 'Advanced Subsidiary', grade: 'e(e)', pum: 40 },
    ],
  } satisfies CambridgeRecord,
  class10: {
    id: 'class-10',
    stage: 'Class 10',
    tabLabel: 'Class 10 · SEE',
    board: 'National Examinations Board (NEB), Nepal',
    institution: 'Gyankunja Ma Vi, Rabibhawan, Kathmandu',
    examYear: '2078 BS (2022 AD)',
    issued: 'August 2022',
    gpa: '3.70',
    maxGpa: '4.00',
    scaleNote:
      'NEB 4.0 GPA scale: A+ = 4.0 (90–100%, Outstanding), A = 3.6 (80–<90%, Excellent), B+ = 3.2 (70–<80%, Very Good).',
    subjects: [
      { sn: '01', subject: 'Compulsory English', th: 'A+', pr: 'A', finalGrade: 'A', gp: '3.6' },
      { sn: '02', subject: 'Compulsory Nepali', th: 'A+', pr: 'B+', finalGrade: 'A', gp: '3.6' },
      { sn: '03', subject: 'Compulsory Mathematics', th: 'A', pr: '—', finalGrade: 'A', gp: '3.6' },
      { sn: '04', subject: 'Compulsory Science', th: 'A+', pr: 'B+', finalGrade: 'A', gp: '3.6' },
      { sn: '05', subject: 'Compulsory Social Studies', th: 'A', pr: 'A+', finalGrade: 'A', gp: '3.6' },
      { sn: '06', subject: 'Compulsory Health, Pop & Env Edu', th: 'A', pr: 'A+', finalGrade: 'A', gp: '3.6' },
      { sn: '07', subject: 'Opt. I — Additional Mathematics', th: 'A+', pr: '—', finalGrade: 'A+', gp: '4.0' },
      { sn: '08', subject: 'Opt. II — Computer Science', th: 'A+', pr: 'A+', finalGrade: 'A+', gp: '4.0' },
    ],
  } satisfies SeeRecord,
};

/**
 * Personal hobbies & journal entries rendered in `HobbiesWindow`.
 * Logos load from `public/images/logos/` via `resolveAssetUrl()`.
 */
export const hobbies: HobbyItem[] = [
  {
    id: 'travelling',
    title: 'Travelling',
    tagline: 'New places, pacing, and quiet observation.',
    summary:
      'Stepping outside the usual routine to explore unfamiliar cities, transit systems, and landscapes keeps perspective sharp and breaks screen tunnel vision.',
    icon: 'compass',
    iconPath: 'images/logos/mountain.png',
  },
  {
    id: 'problem-solving',
    title: 'Problem Solving',
    tagline: 'Algorithms, competitive programming, and clean logic.',
    summary:
      'Breaking ambiguous constraints into crisp invariants, data structures, and reliable code—whether inside timed CP contests or debugging tricky systems.',
    icon: 'cpu',
    iconPath: 'images/logos/problemsolving.png',
  },
  {
    id: 'watching-movies',
    title: 'Watching Movies',
    tagline: 'Storytelling, cinematography, and late-night picks.',
    summary:
      'Unwinding with well-paced films—paying attention to how editing, score, and lighting carry a scene without saying more than necessary.',
    icon: 'film',
    iconPath: 'images/logos/movies.png',
  },
  {
    id: 'hiking',
    title: 'Hiking',
    tagline: 'Early trails, climbs, and clear headroom.',
    summary:
      'Trading notifications for elevation gain, fresh air, and steady rhythm. A good trail resets focus better than almost anything else.',
    icon: 'mountain',
    iconPath: 'images/logos/hiking.png',
  },
  {
    id: 'puzzles',
    title: 'Puzzles',
    tagline: 'Patterns, lateral thinking, and small aha moments.',
    summary:
      'Enjoying logic riddles, constraint puzzles, and tactile brain teasers where reframing the question matters more than brute forcing answers.',
    icon: 'puzzle',
    iconPath: 'images/logos/puzzle.png',
    darkInvert: true,
    teaser: {
      label: 'Logic Teaser',
      prompt:
        'You have an 8L full jug and empty 5L and 3L jugs. How do you measure exactly 4L in the fewest intuitive pours?',
      hint: 'Use the 5L and 3L difference to isolate 2L first, then build to 4L.',
      answer:
        '8→5 (3,5,0), 5→3 (3,2,3), 3→8 (6,2,0), 5→3 (6,0,2), 8→5 (1,5,2), 5→3 (1,4,3).',
    },
  },
  {
    id: 'chess',
    title: 'Chess',
    tagline: 'Tactics, endgames, and calm calculation.',
    summary:
      'Appreciating the balance between concrete tactical calculation and patient positional play—one of the cleanest mirrors for how we make trade-offs.',
    icon: 'crown',
    iconPath: 'images/logos/chess.png',
    darkInvert: true,
    profileLink: {
      label: 'Chess.com',
      handle: '@demise64',
      href: 'https://www.chess.com/member/demise64',
      iconPath: 'images/logos/chess_com.svg',
    },
    teaser: {
      label: 'Quick Calculation',
      prompt:
        'A standard chessboard has 64 squares. If you remove two diagonally opposite corners, can the remaining 62 squares be tiled by 2×1 dominoes?',
      hint: 'Check the color of the two removed corner squares.',
      answer:
        'No — diagonally opposite corners share the same color, leaving 32 of one color and 30 of the other, while each domino covers one light and one dark square.',
    },
  },
];

/**
 * Five real portfolio projects in exact showcase order (1 → 5).
 * Details grounded strictly in `GharKhoj — Verified Room.docx` and `portfolio.bio`.
 * Place matching cover screenshots inside `public/images/`:
 *   dichess.png, gharkhoj.png, paytmsoundbox.png, birthday.png, cashifyclone.png
 * Missing images fall back gracefully to `ProjectArtwork` with zero broken icons.
 */
export const projects: ProjectItem[] = [
  {
    id: 'dichess',
    title: 'DiChess — Real-Time WebAssembly Chess Engine',
    tagline:
      'Cheat-proof authoritative WebSocket multiplayer chess paired with offline Stockfish 19 WebAssembly play.',
    category: 'Systems & Full-Stack',
    status: 'Live',
    featured: true,
    techStack: [
      'Java 21',
      'Spring Boot 4',
      'WebSocket (STOMP/SockJS)',
      'WebAssembly',
      'Stockfish 19',
      'Web Workers',
      'chess.js',
      'JavaScript',
      'HTML5 / CSS3',
      'Docker',
      'Vercel',
      'Render',
    ],
    summary:
      'DiChess is a full-stack chess platform built around two core goals: cheat-proof real-time multiplayer driven by a custom authoritative server engine in object-oriented Java, and zero-latency offline play powered by Stockfish 19 running directly in the browser via WebAssembly.',
    sections: [
      {
        title: 'Core Ideas & Engineering Design',
        paragraphs: [
          'Instead of delegating multiplayer rules to the client or third-party wrappers, the backend implements chess from first principles in object-oriented Java (Board, Spot, Game, and polymorphic Piece subclasses) and validates every move server-side against turn ownership, geometry, pin/check legality, and special-move rules before broadcasting over WebSockets.',
          'UUID token-based seat assignment, STOMP session tracking, thread-safe state locking (stateLock with generation counters), and server-side timers prevent abandoned games, race conditions, and refresh dropouts. Online Multiplayer and offline Bot Mode keep strictly isolated state pipelines, move logs, and score trackers.',
        ],
      },
      {
        title: 'Architecture & Deployment',
        paragraphs: [
          'Frontend: Vanilla HTML5, CSS3, and JavaScript (plus chess.js, SockJS, STOMP.js, and Stockfish 19 lite NNUE WASM in a dedicated Web Worker), deployed on Vercel with custom vercel.json headers for application/wasm MIME typing and immutable asset caching.',
          'Backend: Java 21 and Spring Boot 4.0.5 (spring-boot-starter-webmvc, spring-boot-starter-websocket), packaged via a multi-stage Docker build (Maven + Eclipse Temurin 21 JRE) and deployed on Render.',
        ],
      },
    ],
    highlights: [
      'Complete rule enforcement: check and checkmate detection, kingside & queenside castling checks, en passant, pawn promotion, stalemate, insufficient material, 50-move rule, and threefold repetition.',
      'REST command endpoints with STOMP over WebSocket (SockJS) broadcasting live board snapshots, clocks, chat, token-based seat reconnection, and spectator mode.',
      'Synchronized 10-minute clocks, 60-second disconnect grace period with automatic abandonment recovery, phased 15-second first-move auto-abort, and a 15-second color-swapping rematch handshake.',
      'Offline Stockfish 19 WASM mode with three tiers — Easy (Skill 1, ~1000 ELO), Medium (Skill 8, ~1700 ELO), and Hard (Skill 20, ~3000+ ELO) — Undo/Resign/Exit/Resume controls, and W/L/D stats persisted in localStorage.',
      'Click-to-move, desktop and mobile touch drag-and-drop, right-click SVG tactical analysis arrows, algebraic move history scrubbing (|<, <, >, >|), material tracker, collapsible chat with emoji picker, built-in rulebook, three board themes, audio cues, and cold-start wake-up screen.',
    ],
    coverImage: 'images/dichess.png',
    accentGradient: ['#1f3a5f', '#0a101d'],
    liveUrl: 'https://dichess.vercel.app',
    apiUrl: 'https://dichess.onrender.com',
    repoLinks: [
      { label: 'Frontend', url: 'https://github.com/demisewastaken/chess-frontend' },
      { label: 'Backend', url: 'https://github.com/demisewastaken/chess-backend' },
    ],
  },
  {
    id: 'gharkhoj',
    title: 'GharKhoj — Verified Room Discovery Platform',
    tagline:
      'Cross-platform Web PWA and Android .apk rental marketplace for Nepal with live camera capture, pHash deduplication, and PostGIS verification.',
    category: 'Systems & Full-Stack',
    status: 'Live',
    featured: true,
    techStack: [
      'TypeScript',
      'React Native',
      'Expo SDK 58',
      'Expo Router',
      'NativeWind',
      'MapLibre',
      'Fastify',
      'PostgreSQL (PostGIS)',
      'Redis',
      'Zod',
      'Vercel',
      'Render',
    ],
    summary:
      'A full-stack, cross-platform rental discovery app built for students and renters in Nepal. Shipped as both an installable Web PWA and a standalone Android .apk, GharKhoj eliminates fake listings and broker spam through mandatory live camera capture, 64-bit perceptual hash deduplication, locked PostGIS GPS verification, Nepal-specific utility filters, and privacy-first WhatsApp/call inquiries.',
    sections: [
      {
        title: 'The Problem & Idea',
        paragraphs: [
          'Students and young renters looking for rooms, flats, or hostels around Nepali campuses — such as Pulchowk, KU, TU, and Islington — regularly run into recycled stock photos, misleading locations, outdated "already rented" posts, exposed phone numbers, and listings missing practical living details.',
          'GharKhoj treats listing authenticity and local usability as backend guarantees rather than optional fields: owners verify every post with live in-app camera capture and locked GPS coordinates, renters filter by real spatial distance and local essentials, and contact details stay protected until a verified user requests them.',
        ],
      },
      {
        title: 'Tech Stack & Architecture',
        paragraphs: [
          'Monorepo frontend (apps/client): TypeScript, Expo SDK 58, React Native, Expo Router, NativeWind, expo-camera, expo-location, expo-secure-store, and MapLibre (maplibre-gl on Web and @maplibre/maplibre-react-native on Android) sharing a single codebase with .web modules for browser APIs.',
          'Backend API (apps/api): Node.js, Fastify, TypeScript, Zod schema validation, JWT auth, sliding-window rate limiting, and automated integration tests backed by PostgreSQL 16 + PostGIS (Neon) with idempotent startup migrations, binary media_blobs + JSONB photo_urls, and Redis. Frontend deploys on Vercel (PWA), API on Render, and standalone Android .apk builds via Expo EAS Build and GitHub Releases.',
        ],
      },
    ],
    highlights: [
      'Anti-fraud live capture requiring 1–5 photos via <CameraView> (explicit cover selection), 64-bit DCT perceptual hashing (pHash) deduplication, and tamper-locked GPS coordinates with a Live GPS Verified badge and rent benchmark indicator.',
      'PostGIS "Near Me" spatial search using geography columns (ST_Distance / ST_DWithin across 1 km / 3 km / 5 km radii) with keyless 256px inline OpenStreetMap raster tiles via MapLibre and Haversine fallback.',
      'Nepal rental essentials capture and filtering: Water Supply (24/7, Scheduled Tap, Tanker / Jar), Inverter / Solar Backup, Bike / Two-Wheeler Parking, and Gate Curfew.',
      'Guest-to-account shortlist sync persisting favorites via localStorage (Web) and expo-secure-store (Android), merging automatically into PostgreSQL saved_listings on sign-in with optimistic UI and rollback.',
      'Privacy-first masked owner phones (98********), +977 6-box OTP auth (5-minute expiry, 410 OTP_EXPIRED, sandbox fallback), and rate-limited contact reveals (30 req/hr/user) for Call, WhatsApp, and Share.',
      'Tamper-proof owner lifecycle management (Available / Rented Out preserving shared links), cross-platform PanResponder + Animated pinch-zoom lightbox (1×–4×), and zero-flicker <ServerWakeupOverlay /> with a 900ms grace window for cold starts.',
    ],
    coverImage: 'images/gharkhoj.png',
    accentGradient: ['#164e63', '#0a1420'],
    liveUrl: 'https://gharkhoj-client.vercel.app',
    apiUrl: 'https://gharkhoj-tvvc.onrender.com',
    repoLinks: [{ label: 'GitHub', url: 'https://github.com/demisewastaken/GharKhoj' }],
  },
  {
    id: 'paytm-soundbox-to-credit',
    title: 'Paytm Soundbox-to-Credit — Voice-First AI Fintech',
    tagline:
      'Voice-first Indic AI underwriting and working-capital copilot built for the Paytm Build for India AI Hackathon (Bengaluru).',
    category: 'AI & Fintech',
    status: 'Hackathon',
    featured: true,
    techStack: [
      'Next.js 15',
      'React 19',
      'TypeScript',
      'Tailwind CSS v4',
      'Recharts',
      'Google Gemini',
      'Groq Whisper',
      'Llama 3.3 70B',
      'xAI Grok',
      'Web Audio VAD',
      'Vercel',
    ],
    summary:
      'Built for the Paytm Build for India AI Hackathon (Bengaluru), Paytm Soundbox-to-Credit turns a merchant’s Soundbox into a proactive, multilingual AI Vyapar Sahayak inside Paytm for Business. By analyzing 90-day Soundbox UPI telemetry instead of static bureau scores (CIBIL: -1), it computes a 0–900 Cash-Flow Trust Score, detects cash crunches, negotiates terms by voice across 5 Indian languages, and generates localized RBI-compliant Key Fact Statements (KFS).',
    sections: [
      {
        title: 'The Problem',
        paragraphs: [
          'Over 63 million Indian MSMEs process daily customer payments via UPI, yet traditional banks routinely reject thin-file merchants (CIBIL: -1, no audited ITR, zero formal collateral). Generic credit portals push shopkeepers through complex English forms and opaque loan terms right before pre-festival restocking or equipment upgrades.',
        ],
      },
      {
        title: 'Solution, AI Router & API Architecture',
        paragraphs: [
          'Next.js 15 App Router endpoints drive the entire flow: GET /api/health, POST /api/underwrite (live 0–900 Cash-Flow Trust Score and crunch triggers), POST /api/voice-agent (stateful Indic negotiation returning strict JSON offer terms), POST /api/transcribe (Groq Whisper whisper-large-v3-turbo with Web Speech API fallback), and POST /api/kfs (deterministic RBI Key Fact Statement fee/APR/GST math).',
          'Multi-provider LLM router (src/lib/ai-provider.ts) supports Google Gemini (gemini-2.5-flash, gemini-3.5-flash-lite, gemini-2.5-flash-lite), Groq (llama-3.3-70b-versatile + whisper-large-v3-turbo), and xAI Grok (grok-3-mini). Custom NoiseAdaptiveVad (src/lib/vad.ts) isolates the 300–3400 Hz speech band via FFT energy and auto-sends after a 2-second speaker pause.',
        ],
      },
    ],
    highlights: [
      '90-day Recharts cash-flow graph with 7-day moving averages and AI-highlighted Cash Crunch Windows across three Bengaluru merchant demo personas (Sri Lakshmi Kirana & Provisions, Namma Filter Coffee & Bakery, Devi Hardware & Electricals).',
      'Alternative AI underwriting (PRE-APPROVED / RISK-CAPPED) contrasting traditional bank rejection vs. Soundbox AI, with an Account Aggregator (AA) bank-statement boost flow (lifting Devi Hardware from ₹15,000 cap up to ₹35,000).',
      'Voice-first copilot supporting Hinglish, Hindi, Kannada, Tamil, and English with live English translations, server-side EDI deduction guardrails (5%–14%), animated Soundbox LED audio output (speechSynthesis), and localized demo utterance chips.',
      'Localized RBI Digital Lending Key Fact Statement (KFS) calculating sanctioned amount, processing fee + 18% GST, net disbursed amount, APR, daily deduction estimate, 3-day cooling-off period, RE/LSP disclosure, and DPDP Act 2023 voice consent artifact.',
      'Judge / Compliance X-Ray Mode inspecting raw AI JSON payloads, the DPDP Act 2023 Consent Ledger, and OCEN-ready LSP-to-NBFC payloads.',
    ],
    coverImage: 'images/paytmsoundbox.png',
    accentGradient: ['#1e3a8a', '#0c1222'],
    liveUrl: 'https://paytmsoundbox.vercel.app',
    repoLinks: [
      { label: 'GitHub', url: 'https://github.com/piyushgh7/paytm-hackathon-project' },
    ],
  },
  {
    id: 'sweet-19-birthday',
    title: 'Sweet 19 — Interactive Birthday Microsite',
    tagline:
      'An interactive 19th birthday web experience featuring a balloon mini-game, live age counter, hover-reveal galleries, music controls, and confetti.',
    category: 'Web & UI',
    status: 'Live',
    featured: false,
    techStack: ['HTML5', 'CSS3', 'JavaScript', 'Canvas-Confetti', 'Vercel'],
    summary:
      'Sweet 19 is a personalized, single-page birthday website designed to turn a simple wish into a playful, interactive experience. Built from scratch using vanilla HTML, CSS, and JavaScript, it blends lightweight animations, small interactive moments, and custom photo layouts.',
    highlights: [
      'Animated typewriter birthday greeting, continuous floating hearts background, toggleable music player, and a live age counter tracking 19 years down to the second.',
      'Balloon Pop mini-game with 19 scattered balloons — each triggering confetti — unlocking a hidden birthday card popup.',
      'Responsive grid of 19 hover-reveal cards sharing a personal reason and message.',
      'Custom three-row Memory Gallery mixing horizontal and vertical photo layouts with hover-reveal captions.',
      'Interactive virtual cake-cutting finale firing a celebration burst via Canvas-Confetti.',
    ],
    coverImage: 'images/birthday.png',
    accentGradient: ['#4a2545', '#10101e'],
    liveUrl: 'https://special-birthday-webpage.vercel.app/',
    repoLinks: [
      { label: 'GitHub', url: 'https://github.com/demisewastaken/special-birthday-webpage' },
    ],
  },
  {
    id: 'cashify-ui-clone',
    title: 'Cashify E-Commerce Clone — Storefront Interface Study',
    tagline:
      'Multi-page front-end clone of Cashify built strictly with HTML5 and CSS3 — zero JavaScript.',
    category: 'Web & UI',
    status: 'Live',
    featured: false,
    techStack: ['HTML5', 'CSS3', 'Flexbox', 'CSS Grid', 'Native Form Validation', 'Vercel'],
    summary:
      'A multi-page front-end clone of the Cashify e-commerce platform built strictly using HTML5 and CSS3 with zero JavaScript. Created to practice real-world UI layout, navigation patterns, responsive grids, and native browser form validation.',
    highlights: [
      'Two-tier sticky navigation bar with pure-CSS hover dropdown menus for browsing device brands and categories, paired with a search bar and location selector.',
      'Multi-page linked architecture covering the homepage, brand-specific product grids (e.g., Apple), selling devices, buying refurbished electronics, and login.',
      'Responsive card-based product grids built with CSS Grid and subtle hover effects.',
      'Zero-JS form validation relying on native HTML5 constraints (required and regex patterns for 15-digit IMEI numbers, 10-digit phone numbers, and 6-digit PIN codes).',
      'Multi-column Flexbox footer with quick links, social icons, support chat callout, and compliance details.',
    ],
    coverImage: 'images/cashifyclone.png',
    accentGradient: ['#1f3f3a', '#0a131a'],
    liveUrl: 'https://cashify-clone.vercel.app/',
    repoLinks: [
      { label: 'GitHub', url: 'https://github.com/demisewastaken/cashify-clone' },
    ],
  },
];

/**
 * Real photography, events, and certificates wired to exact case-sensitive files under `public/`.
 * Note:
 * - Photography uses exact paths (`college3.jpg`, `contest.jpg`, `dichess.jpg`, `leetcode.jpg`
 *   are web-safe JPEG copies; originals untouched).
 * - Events uses web-safe `.jpg` files inside `public/images/events/`.
 * - `dastan.png` uses `.png` matching disk (not `.jpg`).
 */
/**
 * External Dock shortcuts derived directly from `projects` (never hardcoded twice).
 * Kept outside `WindowId` so Mission Control / Terminal `open` only target in-OS windows.
 */
const dichessProject = projects.find((project) => project.id === 'dichess');
const gharkhojProject = projects.find((project) => project.id === 'gharkhoj');
export const dockShortcuts: ExternalDockItem[] = [
  ...(dichessProject?.liveUrl
    ? [
        {
          kind: 'external' as const,
          id: 'dichess',
          label: 'DiChess',
          iconPath: 'images/icons/chess.png',
          href: dichessProject.liveUrl,
        },
      ]
    : []),
  ...(gharkhojProject?.liveUrl
    ? [
        {
          kind: 'external' as const,
          id: 'gharkhoj',
          label: 'GharKhoj',
          iconPath: 'images/icons/gharkhoj.png',
          href: gharkhojProject.liveUrl,
          roundedTile: true,
        },
      ]
    : []),
];

export const galleryItems: GalleryItem[] = [
  // Photography (exact order 1 -> 9)
  {
    id: 'photo-college1',
    title: 'Campus Canopy',
    category: 'Photography',
    date: 'Feb 14, 2026',
    medium: 'Photography',
    caption:
      'Morning sunlight filtering through the dense green canopy above the arched campus entrance gate.',
    aspect: 'landscape',
    image: 'images/photography/college1.JPG',
    fit: 'cover',
  },
  {
    id: 'photo-hostel',
    title: 'Hostel Golden Hour',
    category: 'Photography',
    date: 'Mar 22, 2026',
    medium: 'Photography',
    caption:
      'Late-afternoon sun catching the edge of the hostel block with a soft, grainy glow over the courtyard.',
    aspect: 'landscape',
    image: 'images/photography/hostel.JPG',
    fit: 'cover',
  },
  {
    id: 'photo-college2',
    title: 'Bougainvillea & Arches',
    category: 'Photography',
    date: 'Apr 11, 2026',
    medium: 'Photography',
    caption:
      'White bougainvillea framing the arched academic block against a bright, drifting cloudscape.',
    aspect: 'landscape',
    image: 'images/photography/college2.JPG',
    fit: 'cover',
  },
  {
    id: 'photo-leetcode',
    title: 'Late-Night DSA Grind',
    category: 'Photography',
    date: 'May 18, 2026',
    medium: 'Photography',
    caption:
      'Dual-screen setup at 10:59 PM — tracing graph problems on handwritten notes beside Java solutions in VS Code.',
    aspect: 'landscape',
    image: 'images/photography/leetcode.jpg',
    fit: 'cover',
  },
  {
    id: 'photo-dichess',
    title: 'Shipping DiChess',
    category: 'Photography',
    date: 'Jun 29, 2026',
    medium: 'Photography',
    caption:
      'Reviewing the DiChess landing screen side-by-side across both displays during an evening build session.',
    aspect: 'landscape',
    image: 'images/photography/dichess.jpg',
    fit: 'cover',
  },
  {
    id: 'photo-pigeon',
    title: 'Dusk Silhouette',
    category: 'Photography',
    date: 'Jul 26, 2026',
    medium: 'Photography',
    caption:
      'A pigeon perched above the football ground at sunset, framed in amber and storm-gray clouds.',
    aspect: 'landscape',
    image: 'images/photography/pigeon.JPG',
    fit: 'cover',
  },
  {
    id: 'photo-college3',
    title: 'Palm & Main Gate',
    category: 'Photography',
    date: 'Aug 15, 2026',
    medium: 'Photography',
    caption:
      'Towering royal palm framing the terracotta main arch under an overcast Bengaluru sky.',
    aspect: 'landscape',
    image: 'images/photography/college3.jpg',
    fit: 'cover',
  },
  {
    id: 'photo-contest',
    title: 'Auditorium Countdown',
    category: 'Photography',
    date: 'Oct 10, 2026',
    medium: 'Photography',
    caption:
      '11:27 AM flip-clock glowing in the auditorium during a live campus contest session.',
    aspect: 'landscape',
    image: 'images/photography/contest.jpg',
    fit: 'cover',
  },
  {
    id: 'photo-latenightstudy',
    title: 'After-Hours Desk',
    category: 'Photography',
    date: 'Nov 19, 2026',
    medium: 'Photography',
    caption:
      'Warm lamp shadows across the poster wall and glowing screens during a quiet late-night study block.',
    aspect: 'landscape',
    image: 'images/photography/latenightstudy.JPG',
    fit: 'cover',
  },

  // Events (exact order 1 -> 3)
  {
    id: 'event-wemakedevs',
    title: 'WeMakeDevs × AWS #BharatBuilds',
    category: 'Events',
    date: 'Sep 19, 2026',
    location: 'Bengaluru, India',
    medium: 'Event',
    caption:
      'Met Kunal Kushwaha at #BharatBuilds while building TrueCred, an AWS-backed platform that verifies academic certificates against institution registries.',
    aspect: 'landscape',
    image: 'images/events/wemakedevs.jpg',
    fit: 'cover',
  },
  {
    id: 'event-paytmhackathon',
    title: 'Paytm Build for India AI Hackathon — Finale',
    category: 'Events',
    date: 'Dec 20, 2026',
    location: 'Bengaluru, India',
    medium: 'Event',
    caption:
      'Shipped Paytm Soundbox-to-Credit with Team UserManual — a real-time Indic Voice AI underwriting and working-capital copilot for MSMEs.',
    aspect: 'landscape',
    image: 'images/events/paytmhackathon.jpg',
    fit: 'cover',
  },
  {
    id: 'event-icpc2025',
    title: 'ICPC Amritapuri Regional 2025',
    category: 'Events',
    date: 'Jan 1–2, 2026',
    medium: 'Event',
    caption:
      'Volunteered on the organizing team for the ICPC Amritapuri Regional 2025 contest.',
    aspect: 'landscape',
    image: 'images/events/icpc2025.jpg',
    fit: 'cover',
  },

  // Certificates (preserved order)
  {
    id: 'cert-icpc',
    title: 'ICPC Certificate',
    category: 'Certificates',
    medium: 'Certificate',
    caption: '',
    aspect: 'landscape',
    image: 'certificates/icpc.jpg',
    fit: 'contain',
  },
  {
    id: 'cert-ml',
    title: 'Machine Learning Certificate',
    category: 'Certificates',
    medium: 'Certificate',
    caption: '',
    aspect: 'landscape',
    image: 'certificates/ml.jpg',
    fit: 'contain',
  },
  {
    id: 'cert-leetcode100days',
    title: 'LeetCode 100 Days',
    category: 'Certificates',
    medium: 'Certificate',
    caption: '',
    aspect: 'landscape',
    image: 'certificates/leetcode100days.png',
    fit: 'contain',
  },
  {
    id: 'cert-python',
    title: 'Python Certificate',
    category: 'Certificates',
    medium: 'Certificate',
    caption: '',
    aspect: 'landscape',
    image: 'certificates/python.jpg',
    fit: 'contain',
  },
  {
    id: 'cert-unstop',
    title: 'Unstop Certificate',
    category: 'Certificates',
    medium: 'Certificate',
    caption: '',
    aspect: 'landscape',
    image: 'certificates/unstop.jpg',
    fit: 'contain',
  },
  {
    id: 'cert-dastan',
    title: 'Dastan Certificate',
    category: 'Certificates',
    medium: 'Certificate',
    caption: '',
    aspect: 'landscape',
    image: 'certificates/dastan.png',
    fit: 'contain',
  },
];

/**
 * Helper to resolve a path relative to `public/` safely across local dev
 * and GitHub Pages repository subpaths.
 */
export function resolveAssetUrl(relativePath: string): string {
  const base = import.meta.env.BASE_URL || './';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  const normalizedPath = relativePath.replace(/^\/+/, '');
  return `${normalizedBase}${normalizedPath}`;
}
