export type LearningTab =
  | 'overview'
  | 'paths'
  | 'courses'
  | 'tools'
  | 'library'
  | 'challenges'
  | 'my_learning'
  | 'help';

export const LEARNING_TAB_ITEMS: Array<{ id: LearningTab; label: string }> = [
  { id: 'overview', label: 'Overview' },
  { id: 'paths', label: 'Learning Paths' },
  { id: 'courses', label: 'Courses & Tutorials' },
  { id: 'tools', label: 'AI Tools Directory' },
  { id: 'library', label: 'Resource Library' },
  { id: 'challenges', label: 'Practice & Challenges' },
  { id: 'my_learning', label: 'My Learning' },
  { id: 'help', label: 'Help Center' },
];

export const LEARNING_CATEGORIES = [
  'Video Editing',
  'Clipping Academy',
  'AI & Prompt Engineering',
  'UGC Academy',
  'Affiliate Marketing',
  'Social Media Growth',
  'Audio & Voiceover',
  'Motion Graphics',
  'Monetization',
  'Creator Productivity',
  'Analytics',
  'Clipflow Academy',
] as const;
export type LearningCategory = (typeof LEARNING_CATEGORIES)[number];

export type DifficultyLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export interface LearningLesson {
  id: string;
  title: string;
  planningMinutes: number;
  summary: string;
  content: string;
  practicalExample: string;
}

export interface LearningModule {
  id: string;
  title: string;
  lessons: LearningLesson[];
}

export interface LearningPath {
  id: string;
  title: string;
  category: LearningCategory;
  difficulty: DifficultyLevel;
  description: string;
  objective: string;
  prerequisites: string[];
  expectedSkills: string[];
  planningEstimateLabel: string;
  relatedRoute: string;
  relatedModuleLabel: string;
  modules: LearningModule[];
  exercise: {
    title: string;
    instructions: string;
    deliverable: string;
    checklist: string[];
  };
  sourceLabel: 'Clipflow Learning Guide';
}

export const LEARNING_PATHS: LearningPath[] = [
  {
    id: 'path-beginner',
    title: 'Complete Creator Beginner',
    category: 'Clipflow Academy',
    difficulty: 'Beginner',
    description: 'Build a repeatable end-to-end creator workflow from idea selection to export and review.',
    objective: 'Understand how short-form hooks, basic editing, audio clarity, and consistent publishing fit together.',
    prerequisites: ['Basic familiarity with smartphone or desktop video files'],
    expectedSkills: ['Hook structuring', 'Basic timeline cutting', 'Publishing checklist'],
    planningEstimateLabel: 'Planning Estimate: ~45 mins',
    relatedRoute: '/projects',
    relatedModuleLabel: 'Projects',
    sourceLabel: 'Clipflow Learning Guide',
    modules: [
      {
        id: 'mod-beg-1',
        title: 'Module 1: Short-Form Structure & Productivity',
        lessons: [
          {
            id: 'les-beg-1',
            title: '1.1 Anatomy of a 30-Second Creator Video',
            planningMinutes: 15,
            summary: 'Break every short video into Hook (0-3s), Core Value (3-22s), and Clear Next Step (22-30s).',
            content: 'Viewers decide quickly whether a video matches their expectations. Start directly with the problem or visual payoff rather than a long greeting. Keep each visual beat focused on one idea and remove pauses between sentences.',
            practicalExample: 'Instead of "Hey guys, welcome back to my channel, today we are talking about lighting," start with: "This single desk lamp setup fixes harsh shadows in 30 seconds."',
          },
          {
            id: 'les-beg-2',
            title: '1.2 Batching Assets & Project Organization',
            planningMinutes: 15,
            summary: 'Use workspaces and asset folders so raw clips, audio, and exports never get mixed up.',
            content: 'Consistent naming and workspace separation reduce editing friction. Group raw B-roll, voiceover stems, and final exports by project so you can reuse assets across campaigns and platforms without re-searching.',
            practicalExample: 'Create one workspace per brand or niche, then store reusable intros and captions in Asset Library.',
          },
        ],
      },
      {
        id: 'mod-beg-2',
        title: 'Module 2: Clean Audio & Safe Exports',
        lessons: [
          {
            id: 'les-beg-3',
            title: '2.1 Dialogue Clarity & Export Settings',
            planningMinutes: 15,
            summary: 'Prioritize clear speech over loud background music and verify 9:16 vertical aspect ratios.',
            content: 'Viewers tolerate modest camera quality far better than muffled audio. Keep background music subtle under spoken dialogue, and verify that captions sit inside vertical safe zones away from platform UI overlays.',
            practicalExample: 'Export 1080x1920 vertical MP4 with captions centered above the bottom 20% caption zone.',
          },
        ],
      },
    ],
    exercise: {
      title: 'Plan & Outline Your First 30-Second Video',
      instructions: 'Write a 3-part outline (Hook, Value, Next Step) for one creator topic and organize its target project folder.',
      deliverable: 'A 3-line script outline + target project created in Clipflow.',
      checklist: ['Hook states clear payoff in <= 12 words', 'No generic intro greeting', 'Vertical 9:16 safe zone considered'],
    },
  },
  {
    id: 'path-short-editor',
    title: 'Short-Form Video Editor',
    category: 'Video Editing',
    difficulty: 'Beginner',
    description: 'Master pacing, J-cuts, kinetic captions, motion graphics, and color balance for vertical feeds.',
    objective: 'Edit tighter short-form timelines with intentional visual rhythm and legible typography.',
    prerequisites: ['Complete Creator Beginner or basic timeline familiarity'],
    expectedSkills: ['Jump-cut pacing', 'Subtitle timing', 'Keyframe motion', 'Color balance'],
    planningEstimateLabel: 'Planning Estimate: ~60 mins',
    relatedRoute: '/toolkit',
    relatedModuleLabel: 'Motion & Toolkit',
    sourceLabel: 'Clipflow Learning Guide',
    modules: [
      {
        id: 'mod-ed-1',
        title: 'Module 1: Pacing, Cuts & Motion Graphics',
        lessons: [
          {
            id: 'les-ed-1',
            title: '1.1 Removing Dead Air & Visual Pattern Changes',
            planningMinutes: 20,
            summary: 'Trim breath gaps and add subtle scale/crop shifts every 2-4 seconds to maintain visual momentum.',
            content: 'Dead air slows perceived pacing. Trim silences between phrases using waveform peaks, and alternate between A-roll, 110% punch-in crops, and B-roll overlays to signal progression.',
            practicalExample: 'Cut directly on consonant transients and apply a 108% scale keyframe on key emphasis words.',
          },
          {
            id: 'les-ed-2',
            title: '1.2 Motion Keyframes & Kinetic Captions',
            planningMinutes: 20,
            summary: 'Use readable 2-4 word caption chunks with high-contrast backgrounds.',
            content: 'Most mobile viewers watch with low volume or muted audio at first. Keep captions short, high-contrast, and positioned cleanly in the middle-lower safe area.',
            practicalExample: 'Highlight 1 keyword per phrase in accent color while keeping remaining words crisp white.',
          },
        ],
      },
      {
        id: 'mod-ed-2',
        title: 'Module 2: Color & Audio Mixing',
        lessons: [
          {
            id: 'les-ed-3',
            title: '2.1 Exposure, Contrast & Voiceover Balance',
            planningMinutes: 20,
            summary: 'Balance skin tones and keep voiceover clearly separated from music beds.',
            content: 'Check exposure on mobile brightness levels. Avoid crushing shadows, and duck background music whenever speech is active.',
            practicalExample: 'Lower music track during spoken segments and restore slightly during purely visual B-roll transitions.',
          },
        ],
      },
    ],
    exercise: {
      title: 'Tighten a 45-Second Raw Clip to 25 Seconds',
      instructions: 'Identify filler phrases, mark cut points, and plan 2 B-roll cutaways and 1 kinetic text callout.',
      deliverable: 'Edited timeline plan or rendered motion preset.',
      checklist: ['No silent gaps > 0.4s', 'Captions readable on 375px mobile width', 'Audio speech clearly audible'],
    },
  },
  {
    id: 'path-clipping',
    title: 'Viral Clipping Creator',
    category: 'Clipping Academy',
    difficulty: 'Intermediate',
    description: 'Extract high-clarity short clips from long-form podcasts, streams, and interviews responsibly.',
    objective: 'Identify self-contained moments, reframe 16:9 to 9:16, and verify campaign & copyright permissions.',
    prerequisites: ['Short-Form Video Editor'],
    expectedSkills: ['Moment selection', '9:16 reframing', 'Permission & campaign compliance'],
    planningEstimateLabel: 'Planning Estimate: ~45 mins',
    relatedRoute: '/clipping',
    relatedModuleLabel: 'Clipping Studio',
    sourceLabel: 'Clipflow Learning Guide',
    modules: [
      {
        id: 'mod-clip-1',
        title: 'Module 1: Moment Selection & Reframing',
        lessons: [
          {
            id: 'les-clip-1',
            title: '1.1 Finding Self-Contained Story Arcs',
            planningMinutes: 15,
            summary: 'Select segments that have a clear setup and payoff without needing 10 minutes of prior context.',
            content: 'A great clip stands on its own. Look for strong questions, contrarian observations, or concrete step-by-step explanations with a clean ending sentence.',
            practicalExample: 'Start the clip right at the host question rather than mid-ramble.',
          },
          {
            id: 'les-clip-2',
            title: '1.2 Copyright, Rights & Campaign Rules',
            planningMinutes: 15,
            summary: 'Only clip content you own or have explicit campaign/creator authorization to repurpose.',
            content: 'Before clipping external videos, confirm licensing terms, attribution requirements, and campaign payout rules. Never bypass platform restrictions or repurpose unauthorized copyrighted broadcasts.',
            practicalExample: 'Verify campaign brief allowed-source rules before submitting a cut.',
          },
          {
            id: 'les-clip-3',
            title: '1.3 Vertical Reframing & Speaker Tracking',
            planningMinutes: 15,
            summary: 'Keep the active speaker centered in 9:16 or use split-screen framing for two-person debates.',
            content: 'Avoid awkward off-center crops when converting 16:9 podcasts to vertical. Switch cleanly between speaker crops on each turn.',
            practicalExample: 'Use Clipping Studio to test start/end timestamps before final export.',
          },
        ],
      },
    ],
    exercise: {
      title: 'Extract 3 Authorized Clip Moments',
      instructions: 'Inspect one authorized long-form video URL, log 3 start/end timestamp ranges, and write a hook title for each.',
      deliverable: '3 timestamped clip candidates with hook titles.',
      checklist: ['Source authorization verified', 'Each clip <= 60s', 'Clear opening sentence'],
    },
  },
  {
    id: 'path-ai-creator',
    title: 'AI Content Creator',
    category: 'AI & Prompt Engineering',
    difficulty: 'Beginner',
    description: 'Use structured prompts for ideation, scripts, storyboards, and multimodal analysis responsibly.',
    objective: 'Write clear, constrained prompts and review AI outputs critically before publishing.',
    prerequisites: ['None'],
    expectedSkills: ['Structured prompting', 'AI budget awareness', 'Editorial review'],
    planningEstimateLabel: 'Planning Estimate: ~40 mins',
    relatedRoute: '/ai-assistant',
    relatedModuleLabel: 'AI Assistant',
    sourceLabel: 'Clipflow Learning Guide',
    modules: [
      {
        id: 'mod-ai-1',
        title: 'Module 1: Prompt Engineering & Responsible AI',
        lessons: [
          {
            id: 'les-ai-1',
            title: '1.1 Role, Context, Constraints & Output Format',
            planningMinutes: 20,
            summary: 'Specify audience, length, tone, and exact output structure to avoid generic AI drafts.',
            content: 'Vague prompts produce vague scripts. Include target platform, viewer level, word-count limit, and ask for 3 distinct angles rather than 1 generic paragraph.',
            practicalExample: '"Write 5 10-word hooks for beginner video editors explaining audio cleanup, without hype or clickbait."',
          },
          {
            id: 'les-ai-2',
            title: '1.2 Fact-Checking, Disclosures & Cost Control',
            planningMinutes: 20,
            summary: 'Always verify AI-generated claims and monitor your configured monthly AI budget.',
            content: 'AI models can invent statistics or outdated features. Fact-check every claim, disclose synthetic media where required, and keep monthly AI limits configured in Finance & Budgets.',
            practicalExample: 'Review AI script claims against official documentation before recording voiceover.',
          },
        ],
      },
    ],
    exercise: {
      title: 'Draft a Reusable 4-Part Prompt Template',
      instructions: 'Create a reusable prompt specifying Role, Audience, Constraints, and Output Format for your niche.',
      deliverable: '1 saved prompt note ready for AI Assistant.',
      checklist: ['Includes target length/format', 'Avoids sensitive data', 'Edited for human voice'],
    },
  },
  {
    id: 'path-ai-ugc',
    title: 'AI UGC Creator',
    category: 'UGC Academy',
    difficulty: 'Intermediate',
    description: 'Plan authentic product demos, UGC scripts, storyboards, and disclosure-compliant brand videos.',
    objective: 'Structure believable UGC concepts that highlight real product benefits and meet brand briefs.',
    prerequisites: ['AI Content Creator'],
    expectedSkills: ['UGC scripting', 'Product storyboarding', 'FTC/advertising disclosures'],
    planningEstimateLabel: 'Planning Estimate: ~45 mins',
    relatedRoute: '/ugc',
    relatedModuleLabel: 'UGC Studio',
    sourceLabel: 'Clipflow Learning Guide',
    modules: [
      {
        id: 'mod-ugc-1',
        title: 'Module 1: UGC Storytelling & Compliance',
        lessons: [
          {
            id: 'les-ugc-1',
            title: '1.1 Problem-Agitate-Demonstrate Script Framework',
            planningMinutes: 15,
            summary: 'Show the everyday problem visually before introducing the product.',
            content: 'Strong UGC feels like a genuine peer recommendation, not a television commercial. Lead with a relatable friction point, demonstrate the product feature clearly, and state an honest takeaway.',
            practicalExample: 'Film a 3-second messy desk shot before showing how a compact cable organizer solves it.',
          },
          {
            id: 'les-ugc-2',
            title: '1.2 Storyboarding & Advertising Disclosures',
            planningMinutes: 15,
            summary: 'Plan shot-by-shot visuals and include clear paid-partnership or affiliate disclosures.',
            content: 'Always follow brand brief requirements and local advertising disclosure rules (#ad, Paid Partnership). Never fabricate product results or customer testimonials.',
            practicalExample: 'Map 5 storyboard frames in Storyboards before generating scenes in UGC Studio.',
          },
        ],
      },
    ],
    exercise: {
      title: 'Build a 5-Shot UGC Product Storyboard',
      instructions: 'Outline 5 shots (Hook, Problem, Demo, Proof/Detail, CTA) for a physical or digital product.',
      deliverable: '5-shot storyboard plan.',
      checklist: ['Includes clear product demo', 'Includes disclosure plan', 'No fabricated claims'],
    },
  },
  {
    id: 'path-affiliate',
    title: 'Affiliate Content Creator',
    category: 'Affiliate Marketing',
    difficulty: 'Beginner',
    description: 'Select relevant products, structure helpful tutorials, disclose affiliate links, and track conversions.',
    objective: 'Build trust-first affiliate content without spammy link-dropping.',
    prerequisites: ['None'],
    expectedSkills: ['Product-audience fit', 'Disclosure compliance', 'Conversion analysis'],
    planningEstimateLabel: 'Planning Estimate: ~35 mins',
    relatedRoute: '/affiliates',
    relatedModuleLabel: 'Affiliates',
    sourceLabel: 'Clipflow Learning Guide',
    modules: [
      {
        id: 'mod-aff-1',
        title: 'Module 1: Trust-First Affiliate Strategy',
        lessons: [
          {
            id: 'les-aff-1',
            title: '1.1 Matching Products to Real Viewer Problems',
            planningMinutes: 20,
            summary: 'Recommend tools or products that genuinely fit the tutorial you are teaching.',
            content: 'High-converting affiliate videos teach a workflow first and present the product as a practical step inside that workflow. Disclose affiliate relationships clearly in captions and spoken callouts.',
            practicalExample: 'A microphone comparison video naturally links to the tested mic models in the description.',
          },
          {
            id: 'les-aff-2',
            title: '1.2 Understanding Clicks, Conversions & Commissions',
            planningMinutes: 15,
            summary: 'Track link clicks vs confirmed conversions rather than assuming views equal commissions.',
            content: 'Views alone do not guarantee affiliate payouts. Monitor click-through rate and conversion rate over time using verified network dashboards.',
            practicalExample: 'Compare tutorial-style videos against pure unboxing videos in Analytics.',
          },
        ],
      },
    ],
    exercise: {
      title: 'Create a 1-Product Tutorial & Disclosure Plan',
      instructions: 'Pick 1 product, write 2 educational video ideas that use it, and draft a clear affiliate disclosure line.',
      deliverable: 'Affiliate content plan + disclosure text.',
      checklist: ['Solves a real user problem', 'Clear affiliate disclosure included', 'Realistic expectations'],
    },
  },
  {
    id: 'path-ig-growth',
    title: 'Instagram Growth Creator',
    category: 'Social Media Growth',
    difficulty: 'Intermediate',
    description: 'Design shareable Reels, carousels, and consistent publishing cadences for Instagram.',
    objective: 'Improve saves, shares, and completion rates through clearer visual hooks and cadence.',
    prerequisites: ['Short-Form Video Editor'],
    expectedSkills: ['Reels safe zones', 'Save/share triggers', 'Publishing consistency'],
    planningEstimateLabel: 'Planning Estimate: ~30 mins',
    relatedRoute: '/calendar',
    relatedModuleLabel: 'Calendar & Publish',
    sourceLabel: 'Clipflow Learning Guide',
    modules: [
      {
        id: 'mod-ig-1',
        title: 'Module 1: Reels Formatting & Consistency',
        lessons: [
          {
            id: 'les-ig-1',
            title: '1.1 Designing for Saves & DM Shares',
            planningMinutes: 15,
            summary: 'Structure checklists, comparisons, and concise tutorials people want to revisit.',
            content: 'Educational and relatable Reels earn saves and shares when they pack clear reference value into 15-35 seconds without clutter.',
            practicalExample: 'End a lighting tutorial with a 2-second summary card viewers can screenshot or save.',
          },
          {
            id: 'les-ig-2',
            title: '1.2 Planning a Sustainable Weekly Cadence',
            planningMinutes: 15,
            summary: 'Build a realistic 3-5 post/week calendar you can sustain without burnout.',
            content: 'Consistency beats short bursts of over-posting. Use Calendar & Publish to map realistic filming and publishing days.',
            practicalExample: 'Batch-plan Monday, Wednesday, and Friday Reels in Calendar & Publish.',
          },
        ],
      },
    ],
    exercise: {
      title: 'Map a 7-Day Instagram Reels Schedule',
      instructions: 'Draft 3 Reel concepts (1 tutorial, 1 comparison, 1 behind-the-scenes) and assign target publish dates.',
      deliverable: '3-post weekly Reels plan.',
      checklist: ['Safe zones checked', 'Realistic production schedule', 'Clear call to save/share'],
    },
  },
  {
    id: 'path-yt-shorts',
    title: 'YouTube Shorts Creator',
    category: 'Social Media Growth',
    difficulty: 'Intermediate',
    description: 'Optimize vertical Shorts loops, retention curves, and audio clarity for YouTube audiences.',
    objective: 'Increase viewed-vs-swiped-away stability through stronger first-second framing.',
    prerequisites: ['Short-Form Video Editor'],
    expectedSkills: ['Looping endings', 'Retention review', 'YouTube Shorts framing'],
    planningEstimateLabel: 'Planning Estimate: ~30 mins',
    relatedRoute: '/analytics',
    relatedModuleLabel: 'Analytics',
    sourceLabel: 'Clipflow Learning Guide',
    modules: [
      {
        id: 'mod-yt-1',
        title: 'Module 1: First-Second Framing & Retention',
        lessons: [
          {
            id: 'les-yt-1',
            title: '1.1 Winning the First-Second Visual Check',
            planningMinutes: 15,
            summary: 'Pair an immediate visual action with concise on-screen text in frame 1.',
            content: 'Shorts viewers swipe rapidly. Ensure your first frame already communicates the subject visually before a single full sentence finishes.',
            practicalExample: 'Show the finished before/after split in the very first 0.5 seconds.',
          },
          {
            id: 'les-yt-2',
            title: '1.2 Reviewing Retention & Engagement Metrics',
            planningMinutes: 15,
            summary: 'Use Analytics to compare drop-off points across your Shorts.',
            content: 'Track which hook styles hold viewers past 3 seconds and iterate based on observed retention data rather than guesswork.',
            practicalExample: 'Log 5 Shorts observations in Analytics to compare engagement rate.',
          },
        ],
      },
    ],
    exercise: {
      title: 'Audit 3 Shorts Openings',
      instructions: 'Review 3 of your recent Shorts or drafts and rewrite the first 2 seconds for stronger visual clarity.',
      deliverable: '3 revised opening hook notes.',
      checklist: ['Visual subject clear in frame 1', 'No wasted preamble', 'Reviewed against analytics'],
    },
  },
  {
    id: 'path-monetization',
    title: 'Creator Monetization',
    category: 'Monetization',
    difficulty: 'Intermediate',
    description: 'Combine campaigns, UGC, affiliates, and sound budgeting to build sustainable creator margins.',
    objective: 'Understand revenue vs expenses, net profit, and how to evaluate campaign ROI.',
    prerequisites: ['None'],
    expectedSkills: ['Creator budgeting', 'Net profit tracking', 'Campaign evaluation'],
    planningEstimateLabel: 'Planning Estimate: ~40 mins',
    relatedRoute: '/earnings',
    relatedModuleLabel: 'Finance & Budgets',
    sourceLabel: 'Clipflow Learning Guide',
    modules: [
      {
        id: 'mod-mon-1',
        title: 'Module 1: Diversification & Profitability',
        lessons: [
          {
            id: 'les-mon-1',
            title: '1.1 Pipeline Estimates vs Realized Cash',
            planningMinutes: 20,
            summary: 'Separate advertised campaign payouts and pending reviews from actual received income.',
            content: 'Treating pending submissions or estimated payouts as cash creates cash-flow surprises. Track expected payments, actual receipts, and production expenses separately.',
            practicalExample: 'Use Finance & Budgets to log gross income, fees, and software expenses before judging profit.',
          },
          {
            id: 'les-mon-2',
            title: '1.2 Calculating Net Profit, Margin & AI ROI',
            planningMinutes: 20,
            summary: 'Measure whether AI tools, subscriptions, and editing time produce positive creator margins.',
            content: 'Net Profit = Net Income - Expenses. Track recurring subscriptions and AI API budgets monthly so tool costs stay proportional to revenue.',
            practicalExample: 'Run a monthly scenario in the Financial Planning Calculator.',
          },
        ],
      },
    ],
    exercise: {
      title: 'Build a Monthly Creator Budget',
      instructions: 'List your fixed software subscriptions, estimated AI budget, and target monthly income in Finance & Budgets.',
      deliverable: '1 monthly budget + break-even income calculation.',
      checklist: ['Separates estimates from actuals', 'Includes subscriptions & AI spend', 'Calculates net profit'],
    },
  },
  {
    id: 'path-clipflow-mastery',
    title: 'Clipflow Platform Mastery',
    category: 'Clipflow Academy',
    difficulty: 'Beginner',
    description: 'Navigate every Clipflow module cleanly—and understand what is API-backed vs session-only.',
    objective: 'Connect Projects, Assets, AI Assistant, Clipping, Calendar, Analytics, Finance, and Jobs into one workflow.',
    prerequisites: ['None'],
    expectedSkills: ['End-to-end Clipflow workflow', 'Job troubleshooting', 'Data export habits'],
    planningEstimateLabel: 'Planning Estimate: ~45 mins',
    relatedRoute: '/jobs',
    relatedModuleLabel: 'Background Jobs',
    sourceLabel: 'Clipflow Learning Guide',
    modules: [
      {
        id: 'mod-cf-1',
        title: 'Module 1: Core Studio Workflow',
        lessons: [
          {
            id: 'les-cf-1',
            title: '1.1 From Trend Discovery to Final Export',
            planningMinutes: 20,
            summary: 'Move ideas from Trends & References -> Projects -> AI/Clipping/UGC -> Assets & Templates.',
            content: 'Use Workspaces to separate clients or channels, Projects to organize deliverables, and Asset Library to store media cleanly.',
            practicalExample: 'Create a project, inspect a reference URL, and draft hooks in AI Assistant.',
          },
          {
            id: 'les-cf-2',
            title: '1.2 Monitoring Jobs, Analytics & Session-Only Exports',
            planningMinutes: 25,
            summary: 'Monitor processing in Background Jobs and export session-only plans regularly.',
            content: 'Several modules (Affiliates, Calendar plans, Manual Analytics, Finance entries, and Learning Hub progress) currently store user entries in session memory only. Always export JSON/CSV backups before refreshing.',
            practicalExample: 'Open Background Jobs (/jobs) to inspect failed job diagnostics without exposing credentials.',
          },
        ],
      },
    ],
    exercise: {
      title: 'Run a Full Clipflow Workflow Check',
      instructions: 'Visit Projects, AI Assistant, Calendar, Analytics, and Background Jobs and verify how each connects.',
      deliverable: 'Completed workflow checklist.',
      checklist: ['Understands session-only vs DB-persisted modules', 'Knows how to export backups', 'Knows where to troubleshoot failed jobs'],
    },
  },
];

export interface PracticeChallenge {
  id: string;
  title: string;
  category: LearningCategory;
  difficulty: DifficultyLevel;
  objective: string;
  instructions: string;
  deliverable: string;
  checklist: string[];
  relatedRoute: string;
  relatedLabel: string;
}

export const PRACTICE_CHALLENGES: PracticeChallenge[] = [
  {
    id: 'chl-hooks',
    title: 'Write 5 Short-Form Video Hooks',
    category: 'AI & Prompt Engineering',
    difficulty: 'Beginner',
    objective: 'Practice crafting concise 0-3 second openings without generic greetings.',
    instructions: 'Pick one topic, write 5 different hook styles (Contrarian, How-To, Mistake, Result-First, Question), and keep each under 14 words.',
    deliverable: '5 distinct hook lines in your Learning Notes or AI Assistant.',
    checklist: ['Each hook < 14 words', 'Clear viewer benefit', 'Zero clickbait promises'],
    relatedRoute: '/ai-assistant',
    relatedLabel: 'AI Assistant',
  },
  {
    id: 'chl-clipping',
    title: 'Identify 3 Clipping Moments from Authorized Content',
    category: 'Clipping Academy',
    difficulty: 'Intermediate',
    objective: 'Spot self-contained 20-50 second arcs inside long-form media.',
    instructions: 'Open Clipping Studio with an authorized video source, mark 3 timestamp pairs, and verify each clip has a clean opening and closing sentence.',
    deliverable: '3 timestamped clip outlines.',
    checklist: ['Content authorization verified', 'Self-contained context', 'Under 60 seconds'],
    relatedRoute: '/clipping',
    relatedLabel: 'Clipping Studio',
  },
  {
    id: 'chl-script',
    title: 'Create a 30-Second Video Script',
    category: 'Video Editing',
    difficulty: 'Beginner',
    objective: 'Structure spoken pacing around 70-85 words for a tight 30-second delivery.',
    instructions: 'Write a 75-word script split into Hook (15w), Body (45w), and CTA (15w), then read it aloud with a timer.',
    deliverable: 'Timed 30-second script.',
    checklist: ['Reads comfortably in 28-32s', 'Includes 2 visual cutaway cues'],
    relatedRoute: '/storyboards',
    relatedLabel: 'Storyboards',
  },
  {
    id: 'chl-ugc',
    title: 'Prepare a 5-Shot UGC Product Storyboard',
    category: 'UGC Academy',
    difficulty: 'Intermediate',
    objective: 'Plan visual shots and FTC disclosures before filming or generating scenes.',
    instructions: 'Map 5 frames: Hook, Problem, Product Demo, Detail Proof, and Honest CTA with disclosure.',
    deliverable: '5-frame storyboard plan.',
    checklist: ['Clear product demonstration', 'Disclosure noted', 'No fabricated claims'],
    relatedRoute: '/ugc',
    relatedLabel: 'UGC Studio',
  },
  {
    id: 'chl-affiliate',
    title: 'Create an Affiliate Product Content Plan',
    category: 'Affiliate Marketing',
    difficulty: 'Beginner',
    objective: 'Pair a genuine tutorial workflow with transparent affiliate placement.',
    instructions: 'Choose 1 product, outline 2 tutorial videos showing how it solves a real problem, and draft a disclosure note.',
    deliverable: 'Affiliate content plan.',
    checklist: ['Workflow-first value', 'Clear disclosure'],
    relatedRoute: '/affiliates',
    relatedLabel: 'Affiliates',
  },
  {
    id: 'chl-calendar',
    title: 'Prepare a 7-Day Publishing Calendar',
    category: 'Social Media Growth',
    difficulty: 'Beginner',
    objective: 'Build a realistic publishing cadence across platforms.',
    instructions: 'Schedule 3-5 planned posts across a 7-day window in Calendar & Publish, including filming and review buffer days.',
    deliverable: '7-day publishing plan.',
    checklist: ['Realistic production buffer', 'Platform formats specified'],
    relatedRoute: '/calendar',
    relatedLabel: 'Calendar & Publish',
  },
  {
    id: 'chl-analytics',
    title: 'Analyze a Genuine Video Performance Report',
    category: 'Analytics',
    difficulty: 'Intermediate',
    objective: 'Interpret engagement rate and net profitability accurately.',
    instructions: 'Log or review real video metrics in Analytics and identify one actionable improvement for your next hook.',
    deliverable: '1 data-backed observation note.',
    checklist: ['No fabricated numbers', 'Separates cumulative vs period metrics'],
    relatedRoute: '/analytics',
    relatedLabel: 'Analytics',
  },
  {
    id: 'chl-budget',
    title: 'Calculate a Creator Production Budget',
    category: 'Monetization',
    difficulty: 'Intermediate',
    objective: 'Separate expected revenue from recorded expenses and software subscriptions.',
    instructions: 'Enter your monthly subscriptions and production costs in Finance & Budgets and compute your break-even revenue.',
    deliverable: 'Monthly budget plan.',
    checklist: ['Includes AI & software costs', 'Does not treat missing expenses as $0'],
    relatedRoute: '/earnings',
    relatedLabel: 'Finance & Budgets',
  },
];

export interface AIToolEntry {
  id: string;
  name: string;
  category:
    | 'AI Assistants'
    | 'Image Generation'
    | 'Video Generation'
    | 'Video Editing'
    | 'Audio & Voice'
    | 'Graphic Design'
    | 'Research'
    | 'Social Media & Analytics';
  officialUrl: string;
  purpose: string;
  whenToUse: string;
  contentTypes: string[];
  learningDifficulty: string;
  relatedRoute: string;
  pricingNote: string;
}

export const AI_TOOLS_DIRECTORY: AIToolEntry[] = [
  {
    id: 'tool-chatgpt',
    name: 'ChatGPT (OpenAI)',
    category: 'AI Assistants',
    officialUrl: 'https://chatgpt.com',
    purpose: 'General-purpose conversational AI for brainstorming, script drafting, and prompt iteration.',
    whenToUse: 'Use for structured outline generation, hook variations, and summarizing research notes.',
    contentTypes: ['Scripts', 'Hooks', 'Captions'],
    learningDifficulty: 'Beginner (Editorial Guidance)',
    relatedRoute: '/ai-assistant',
    pricingNote: 'Pricing & free tier limits subject to change — verify on official site.',
  },
  {
    id: 'tool-gemini',
    name: 'Google Gemini',
    category: 'AI Assistants',
    officialUrl: 'https://gemini.google.com',
    purpose: 'Multimodal AI assistant for text, research synthesis, and creative ideation.',
    whenToUse: 'Use for synthesizing topic outlines, analyzing concepts, and drafting structured creator briefs.',
    contentTypes: ['Scripts', 'Research', 'Prompts'],
    learningDifficulty: 'Beginner (Editorial Guidance)',
    relatedRoute: '/ai-assistant',
    pricingNote: 'Pricing & limits subject to change — verify on official site.',
  },
  {
    id: 'tool-claude',
    name: 'Claude (Anthropic)',
    category: 'AI Assistants',
    officialUrl: 'https://claude.ai',
    purpose: 'Long-context writing and reasoning assistant suited for nuanced script editing.',
    whenToUse: 'Use for refining long-form scripts into concise 30-second spoken drafts.',
    contentTypes: ['Long-to-Short Scripts', 'Editorial Review'],
    learningDifficulty: 'Beginner (Editorial Guidance)',
    relatedRoute: '/ai-assistant',
    pricingNote: 'Pricing & limits subject to change — verify on official site.',
  },
  {
    id: 'tool-capcut',
    name: 'CapCut',
    category: 'Video Editing',
    officialUrl: 'https://www.capcut.com',
    purpose: 'Accessible desktop, web, and mobile short-form video editor with auto-captions.',
    whenToUse: 'Use for fast 9:16 timeline assembly, captions, and basic keyframes.',
    contentTypes: ['Reels', 'Shorts', 'TikToks'],
    learningDifficulty: 'Beginner (Editorial Guidance)',
    relatedRoute: '/toolkit',
    pricingNote: 'Free/Pro tiers subject to change — verify on official site.',
  },
  {
    id: 'tool-davinci',
    name: 'DaVinci Resolve',
    category: 'Video Editing',
    officialUrl: 'https://www.blackmagicdesign.com/products/davinciresolve',
    purpose: 'Professional NLE, color grading, audio Fairlight, and Fusion VFX suite.',
    whenToUse: 'Use when you need precise color grading, multi-track audio mixing, and custom motion.',
    contentTypes: ['Pro Vertical', 'YouTube Long-Form', 'Color Grading'],
    learningDifficulty: 'Intermediate (Editorial Guidance)',
    relatedRoute: '/toolkit',
    pricingNote: 'Free/Studio licensing subject to change — verify on official site.',
  },
  {
    id: 'tool-elevenlabs',
    name: 'ElevenLabs',
    category: 'Audio & Voice',
    officialUrl: 'https://elevenlabs.io',
    purpose: 'AI voice synthesis and speech-to-speech audio tools.',
    whenToUse: 'Use for faceless narration drafts or multilingual dubbing tests (always follow disclosure rules).',
    contentTypes: ['Voiceovers', 'Faceless Videos'],
    learningDifficulty: 'Beginner (Editorial Guidance)',
    relatedRoute: '/audio',
    pricingNote: 'Credit pricing subject to change — verify on official site.',
  },
  {
    id: 'tool-canva',
    name: 'Canva',
    category: 'Graphic Design',
    officialUrl: 'https://www.canva.com',
    purpose: 'Template-driven graphic design for thumbnails, carousels, and social graphics.',
    whenToUse: 'Use for quick YouTube thumbnails, Instagram carousels, and channel branding.',
    contentTypes: ['Thumbnails', 'Carousels', 'Graphics'],
    learningDifficulty: 'Beginner (Editorial Guidance)',
    relatedRoute: '/templates',
    pricingNote: 'Free/Pro pricing subject to change — verify on official site.',
  },
  {
    id: 'tool-runway',
    name: 'Runway',
    category: 'Video Generation',
    officialUrl: 'https://runwayml.com',
    purpose: 'Generative AI video and visual effects creation platform.',
    whenToUse: 'Use for experimental B-roll shots and stylized visual transitions.',
    contentTypes: ['AI B-Roll', 'Visual Concepts'],
    learningDifficulty: 'Intermediate (Editorial Guidance)',
    relatedRoute: '/ugc',
    pricingNote: 'Credit pricing subject to change — verify on official site.',
  },
];

export interface LearningResource {
  id: string;
  title: string;
  url: string;
  normalizedUrl: string;
  category: LearningCategory;
  resourceType:
    | 'YouTube Video'
    | 'Playlist'
    | 'Article'
    | 'Documentation'
    | 'Course'
    | 'Website'
    | 'PDF Link'
    | 'Tool'
    | 'Personal Note';
  difficulty: DifficultyLevel;
  language: string;
  tags: string[];
  notes?: string;
  objective?: string;
  planningMinutes?: number;
  metadataSource: 'API-Inspected Metadata' | 'User-Entered Metadata' | 'Clipflow Built-In';
  completed?: boolean;
  bookmarked?: boolean;
  collection?: string;
  createdAt: string;
}

export interface LearningNote {
  id: string;
  title: string;
  scope: 'Lesson' | 'Resource' | 'Tool' | 'Challenge' | 'General';
  relatedId?: string;
  content: string;
  updatedAt: string;
}

export interface LearningGoal {
  id: string;
  title: string;
  targetDate: string;
  notes?: string;
  completed: boolean;
}

export interface StudyPlanTask {
  id: string;
  dayIndex: number;
  date: string;
  lessonId: string;
  lessonTitle: string;
  planningMinutes: number;
  completed: boolean;
}

export interface HelpModuleGuide {
  id: string;
  name: string;
  route: string;
  status: 'Frontend Complete (Integration Pending)' | 'Existing Studio Module';
  purpose: string;
  availableFeatures: string;
  limitations: string;
}

export const HELP_CENTER_GUIDES: HelpModuleGuide[] = [
  { id: 'h-dash', name: 'Getting Started & Dashboard', route: '/', status: 'Existing Studio Module', purpose: 'Overview of active projects, pipeline estimates, and open campaigns.', availableFeatures: 'Displays `/api/dashboard` summary and quick navigation.', limitations: 'Pipeline values are estimates, not cash.' },
  { id: 'h-ws', name: 'Account and Workspace', route: '/workspaces', status: 'Existing Studio Module', purpose: 'Organize projects and brand niches into separate workspaces.', availableFeatures: 'Create/select workspaces via `/api/workspaces`.', limitations: 'Cross-module workspace filtering is partial on older modules.' },
  { id: 'h-proj', name: 'Projects', route: '/projects', status: 'Existing Studio Module', purpose: 'Manage individual creator video projects, drafts, and tasks.', availableFeatures: 'Project CRUD, drafts, plans, and tasks via `/api/projects`.', limitations: 'Estimated payouts are planning numbers.' },
  { id: 'h-assets', name: 'Asset Library', route: '/assets', status: 'Frontend Complete (Integration Pending)', purpose: 'Store and inspect media assets and URLs.', availableFeatures: 'Asset filtering, upload UI, URL inspection (`/api/assets/inspect-url`).', limitations: 'External cloud storage sync pending.' },
  { id: 'h-refs', name: 'Reference Library', route: '/references', status: 'Frontend Complete (Integration Pending)', purpose: 'Save inspiration links, YouTube references, and collections.', availableFeatures: 'Collections, `POST /api/references/inspect-url` metadata check.', limitations: 'Automated social scraping unavailable.' },
  { id: 'h-ai', name: 'AI Assistant', route: '/ai-assistant', status: 'Frontend Complete (Integration Pending)', purpose: 'Generate hooks, scripts, and clip moment analysis.', availableFeatures: 'Prompt workspace, `/api/ai/history`, `/api/ai/budget`.', limitations: 'Provider execution requires valid backend keys & budget.' },
  { id: 'h-clip', name: 'Clipping Studio', route: '/clipping', status: 'Existing Studio Module', purpose: 'Extract short vertical clips from long-form video sources.', availableFeatures: 'Clipping sessions via `/api/clipping`.', limitations: 'Requires authorized source URLs.' },
  { id: 'h-ugc', name: 'UGC Studio', route: '/ugc', status: 'Existing Studio Module', purpose: 'Create UGC product concepts, characters, and scene assemblies.', availableFeatures: 'UGC project workflows via `/api/ugc`.', limitations: 'AI image/video generation depends on provider availability.' },
  { id: 'h-sb', name: 'Storyboards', route: '/storyboards', status: 'Existing Studio Module', purpose: 'Plan scene-by-scene visual storyboards.', availableFeatures: 'Storyboard scenes, ordering, and duplication.', limitations: 'Video render depends on worker availability.' },
  { id: 'h-aud', name: 'Audio & Voiceover', route: '/audio', status: 'Frontend Complete (Integration Pending)', purpose: 'Audio extraction, mixing, transcription, and voiceovers.', availableFeatures: 'Audio workspace & tool controls.', limitations: 'Full backend audio processing QA pending.' },
  { id: 'h-mot', name: 'Motion & Toolkit', route: '/toolkit', status: 'Frontend Complete (Integration Pending)', purpose: 'Motion templates and video toolkit utilities.', availableFeatures: 'Motion presets and render controls.', limitations: 'Backend render worker verification pending.' },
  { id: 'h-tpl', name: 'Templates & Exports', route: '/templates', status: 'Frontend Complete (Integration Pending)', purpose: 'Reusable templates and export packaging.', availableFeatures: 'Template browser and export actions.', limitations: 'ZIP/export backend verification pending.' },
  { id: 'h-trn', name: 'Trend Discovery', route: '/trends', status: 'Frontend Complete (Integration Pending)', purpose: 'Discover creator content trends and niches.', availableFeatures: 'Trend filtering, saved trends (session-only).', limitations: 'Live social trend feeds pending.' },
  { id: 'h-cmp', name: 'Campaigns', route: '/campaigns', status: 'Frontend Complete (Integration Pending)', purpose: 'Browse creator campaigns, bounties, and submissions.', availableFeatures: 'Campaign discovery, `/api/campaigns`, `/api/submissions`.', limitations: 'External payout settlement & Whop sync pending.' },
  { id: 'h-aff', name: 'Affiliates', route: '/affiliates', status: 'Frontend Complete (Integration Pending)', purpose: 'Organize affiliate products, links, and campaigns.', availableFeatures: 'Session-only affiliate product/link organizer.', limitations: 'No backend affiliate DB or conversion postbacks yet.' },
  { id: 'h-cal', name: 'Calendar & Publish', route: '/calendar', status: 'Frontend Complete (Integration Pending)', purpose: 'Plan content calendars, drafts, and campaign deadlines.', availableFeatures: '6-tab planner, `/api/calendar` deadlines.', limitations: 'Server-side auto-publishing workers pending.' },
  { id: 'h-soc', name: 'Social Accounts', route: '/channels', status: 'Frontend Complete (Integration Pending)', purpose: 'Manage stored social account records and YouTube stats.', availableFeatures: 'Account cards, `POST /api/channels/sync` for YouTube.', limitations: 'Full OAuth publishing integration pending.' },
  { id: 'h-ana', name: 'Analytics', route: '/analytics', status: 'Frontend Complete (Integration Pending)', purpose: 'Analyze content performance, campaigns, and creator ROI.', availableFeatures: '10 tabs, 8 KPI cards, manual entry, CSV/JSON import/export.', limitations: 'Historical snapshots & OAuth analytics pending.' },
  { id: 'h-fin', name: 'Finance & Budgets', route: '/earnings', status: 'Frontend Complete (Integration Pending)', purpose: 'Track income, expenses, budgets, AI costs, and subscriptions.', availableFeatures: '10 tabs, 8 KPI cards, minor-unit math, planning calculator.', limitations: 'Manual finance entries are session-only; no bank/payout gateway.' },
  { id: 'h-jobs', name: 'Background Jobs', route: '/jobs', status: 'Frontend Complete (Integration Pending)', purpose: 'Monitor queued/active/failed jobs and inspect job details.', availableFeatures: '/jobs & /jobs/[id], adaptive polling, retry/cancel confirmations.', limitations: 'Max 100 recent jobs; persistent stdout logs pending.' },
  { id: 'h-set', name: 'Settings', route: '/settings', status: 'Existing Studio Module', purpose: 'Manage profile, timezone, password, and payout preference string.', availableFeatures: 'Profile & password update via `/api/settings`.', limitations: 'Payout destination is a preference string, not a payment gateway.' },
];

export const TROUBLESHOOTING_GUIDES = [
  { id: 'ts-1', title: 'Login & Session Issues (HTTP 401)', cause: 'Session cookie missing or expired.', action: 'Sign in at /login and retry the failed data source.', route: '/login' },
  { id: 'ts-2', title: 'HTTP 500 API Errors in Dev', cause: 'Route-specific database/auth error (do not assume all share one cause).', action: 'Use per-source Retry buttons; session-only tools remain usable.', route: '/jobs' },
  { id: 'ts-3', title: 'AI Budget Limit Reached', cause: 'monthlyLimitUsd in /api/ai/budget is 0 or exhausted.', action: 'Review or update your AI budget limit in Finance & Budgets.', route: '/earnings' },
  { id: 'ts-4', title: 'Failed Background Job', cause: 'Missing input asset, invalid media, or worker error.', action: 'Open /jobs/[id] to inspect sanitized error details and retry.', route: '/jobs' },
  { id: 'ts-5', title: 'Session-Only Data Loss on Refresh', cause: 'Modules without DB persistence store edits in browser memory.', action: 'Export JSON/CSV backups before refreshing or closing the tab.', route: '/learning' },
  { id: 'ts-6', title: 'Social Account Sync Limitations', cause: 'OAuth publishing and Instagram/TikTok sync are pending.', action: 'Use POST /api/channels/sync for YouTube stats or manage manually.', route: '/channels' },
];

export function validateAndNormalizeResourceUrl(raw: string): {
  valid: boolean;
  normalized?: string;
  error?: string;
} {
  const trimmed = raw.trim();
  if (!trimmed) return { valid: false, error: 'URL is required.' };
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return { valid: false, error: 'Only http:// and https:// URLs are allowed.' };
    }
    if (parsed.username || parsed.password) {
      return { valid: false, error: 'URLs with embedded credentials are not allowed.' };
    }
    parsed.hash = '';
    const pathname = parsed.pathname.length > 1 ? parsed.pathname.replace(/\/+$/, '') : parsed.pathname;
    const normalized = `${parsed.protocol}//${parsed.hostname.toLowerCase()}${parsed.port ? `:${parsed.port}` : ''}${pathname}${parsed.search}`;
    return { valid: true, normalized };
  } catch {
    return { valid: false, error: 'Invalid URL format.' };
  }
}

export const VERIFIED_ROUTES = {
  dashboard: '/',
  workspaces: '/workspaces',
  projects: '/projects',
  assets: '/assets',
  references: '/references',
  aiAssistant: '/ai-assistant',
  clipping: '/clipping',
  ugc: '/ugc',
  storyboards: '/storyboards',
  audio: '/audio',
  toolkit: '/toolkit',
  templates: '/templates',
  trends: '/trends',
  campaigns: '/campaigns',
  affiliates: '/affiliates',
  calendar: '/calendar',
  channels: '/channels',
  analytics: '/analytics',
  earnings: '/earnings',
  jobs: '/jobs',
  learning: '/learning',
  settings: '/settings',
} as const;
