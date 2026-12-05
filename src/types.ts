export type ManagedApp = {
  id: string; name: string; slug: string; iosBundleId: string | null; androidPackage: string | null;
  appStoreUrl: string | null; playStoreUrl: string | null; asoBeastAppId: string | null;
  color: string; status: 'development' | 'review' | 'live'; createdAt: string; updatedAt: string;
};
export type DashboardData = {
  apps: ManagedApp[];
  asobeast: { configured: boolean; connected: boolean; remoteAppCount: number };
};

export type MapsStatus = {
  configured: boolean;
  connected: boolean;
  error?: string;
};

export type MapsJobStatus = 'queued' | 'running' | 'completed' | 'failed' | 'cancelled';

export type MapsJob = {
  id: string;
  status: MapsJobStatus;
  engine_job_id: string | null;
  result_count: number;
  error_message: string | null;
  params: {
    keywords?: string[];
    language?: string;
    depth?: number;
    fast_mode?: boolean;
    email?: boolean;
    extra_reviews?: boolean;
  };
  created_at: string;
  started_at: string | null;
  finished_at: string | null;
};

export type MapsPlace = {
  id: number;
  place_id: string | null;
  cid: string | null;
  title: string | null;
  category: string | null;
  address: string | null;
  phone: string | null;
  emails: string | null;
  website: string | null;
  latitude: number | null;
  longitude: number | null;
  review_count: number | null;
  review_rating: number | null;
  raw: Record<string, unknown>;
};

export type MapsResults = {
  total: number;
  limit: number;
  offset: number;
  items: MapsPlace[];
};

export type ScreenView = {
  screen: string;
  screenTitle: string;
  views: number;
  uniqueVisitors: number;
  percentage: number;
};

export type FunnelStep = {
  stepId: string;
  title: string;
  count: number;
  conversionRate: number;
  dropoffRate: number;
  dropoffCount: number;
};

export type PaywallAnalysis = {
  steps: FunnelStep[];
  dismissedCount: number;
  cancelledCount: number;
  failedCount: number;
  dismissReasons: Record<string, number>;
  selectedPackages: Record<string, number>;
  overallConversion: number;
};

export type LiveEvent = {
  id: string;
  event: string;
  eventDisplay: string;
  timestamp: string;
  screenName: string | null;
  city: string | null;
  country: string | null;
  os: string | null;
  deviceType: string | null;
};

export type PostHogConfig = {
  configured: boolean;
  connected: boolean;
  projectId: string;
  host: string;
  hasApiKey: boolean;
};

export type TrinkowDailyPoint = {
  date: string;
  events: number;
  activeUsers: number;
};

export type AnalyticsOverview = {
  config: PostHogConfig;
  totalEvents: number;
  activeUsers: number;
  dau?: number;
  wau?: number;
  mau?: number;
  stickinessPct?: number;
  topScreen: string;
  screens: ScreenView[];
  paywall: PaywallAnalysis;
  recentEvents: LiveEvent[];
  topEvents?: KocumBenimEventStat[];
  dailyTrend?: TrinkowDailyPoint[];
  osBreakdown?: KocumBenimPlatformStat[];
  cityBreakdown?: KocumBenimPlatformStat[];
  appVersions?: KocumBenimPlatformStat[];
  behaviorSummary: string;
  timeRange: string;
};

export type TrinkowUserPremium = {
  active: boolean;
  lifetime: boolean;
  expires_at: string | null;
  product: string | null;
  store: string | null;
  environment: string | null;
};

export type TrinkowUser = {
  id: string;
  email: string;
  provider: 'eposta' | 'google' | 'apple' | 'demo';
  created_at: string | null;
  is_today: boolean;
  suspended: boolean;
  premium: TrinkowUserPremium;
};

export type TrinkowUsersResponse = {
  items: TrinkowUser[];
  total_users: number;
  today_users: number;
  premium_users: number;
  suspended_users: number;
  page: number;
  limit: number;
  total_pages: number;
};

export type KocumBenimConfig = {
  posthogConfigured: boolean;
  posthogConnected: boolean;
  posthogProjectId: string;
  posthogHost: string;
  hasPosthogApiKey: boolean;
  posthogError?: string | null;
  posthogHint?: string | null;
  mongodbConfigured: boolean;
  mongodbConnected: boolean;
  mongodbDb: string;
  mongodbError?: string | null;
  mongodbHint?: string | null;
  revenuecatConfigured: boolean;
  revenuecatConnected: boolean;
  revenuecatError?: string | null;
  revenuecatHint?: string | null;
};

export type KocumBenimDailyPoint = {
  date: string;
  newUsers: number;
  activeUsers: number;
  focusMinutes: number;
  focusSessions: number;
  tasksCompleted: number;
  questionsAsked: number;
  posthogEvents: number;
};

export type KocumBenimGradeStat = {
  grade: string;
  studentCount: number;
  percentage: number;
  avgXp: number;
  avgStreak: number;
  onboardingRate: number;
};

export type KocumBenimEventStat = {
  event: string;
  label: string;
  count: number;
  uniqueUsers: number;
};

export type KocumBenimPlatformStat = {
  name: string;
  count: number;
  percentage: number;
};

export type KocumBenimPremiumSummary = {
  proStudentsActive: number;
  proMonthlyCount: number;
  proYearlyCount: number;
  proLifetimeCount: number;
  proTrialCount: number;
  proAppStoreCount: number;
  proPlayStoreCount: number;
  proSandboxCount: number;
  estimatedMrrTry: number;
  estimatedArrTry: number;
  studentProConversionRate: number;
  revenuecatSource: 'revenuecat' | 'posthog' | 'unconfigured' | string;
  totalTeachers: number;
  activePremiumTeachers: number;
  lifetimePremiumTeachers: number;
  expiredPremiumTeachers: number;
  freeTeachers: number;
  paywallOpened: number;
  paywallPurchased: number;
  paywallRestored: number;
  paywallDismissed: number;
  paywallErrors: number;
  purchasesRestored: number;
  paywallConversionRate: number;
  steps: FunnelStep[];
};

export type KocumBenimEngagement = {
  dau: number;
  wau: number;
  mau: number;
  stickinessPct: number;
  newToday: number;
  newLast7d: number;
  newLast30d: number;
  totalStudents: number;
  totalTeachers: number;
  totalAdmins: number;
  onboardingCompleted: number;
  onboardingPending: number;
  onboardingRate: number;
  studentsWithCoach: number;
  independentStudents: number;
  pushTokenUsers: number;
  pushCoverageRate: number;
  activeStreakUsers: number;
  avgStreak: number;
  maxStreak: number;
  totalXp: number;
  focusSessionsTotal: number;
  focusSessionsPeriod: number;
  focusMinutesTotal: number;
  focusMinutesPeriod: number;
  focusAvgMinutes: number;
  focusCompletionRate: number;
  tasksTotal: number;
  tasksCompleted: number;
  tasksCompletionRate: number;
  tasksPeriodCompleted: number;
  questionsTotal: number;
  questionsAnswered: number;
  questionsResolutionRate: number;
  questionsPeriod: number;
  lessonsTotal: number;
  lessonsUpcoming: number;
  notificationsTotal: number;
  notificationsRead: number;
  notificationsReadRate: number;
  authProviders: Record<string, number>;
};

export type KocumBenimAnalyticsOverview = {
  config: KocumBenimConfig;
  timeRange: string;
  behaviorSummary: string;
  engagement: KocumBenimEngagement;
  premium: KocumBenimPremiumSummary;
  activationFunnel: FunnelStep[];
  dailyTrend: KocumBenimDailyPoint[];
  gradeDistribution: KocumBenimGradeStat[];
  posthogTotalEvents: number;
  posthogActiveUsers: number;
  posthogTopScreen: string;
  screens: ScreenView[];
  topEvents: KocumBenimEventStat[];
  osBreakdown: KocumBenimPlatformStat[];
  cityBreakdown: KocumBenimPlatformStat[];
  appVersions: KocumBenimPlatformStat[];
  recentEvents: LiveEvent[];
};

export type KocumBenimUserPremium = {
  active: boolean;
  source: string;
  plan: string | null;
  store: string | null;
  expiresAt: string | null;
  lifetime: boolean;
  environment: string | null;
};

export type KocumBenimUser = {
  id: number;
  name: string;
  email: string;
  role: 'student' | 'teacher' | 'admin' | string;
  grade: string | null;
  provider: 'email' | 'google' | 'apple' | string;
  createdAt: string | null;
  isToday: boolean;
  lastActiveDate: string | null;
  isActiveToday: boolean;
  isActive7d: boolean;
  onboardingCompleted: boolean;
  hasPushToken: boolean;
  teacherName: string | null;
  streak: number;
  xp: number;
  focusMinutes: number;
  focusSessions: number;
  tasksCompleted: number;
  tasksTotal: number;
  questionsCount: number;
  premium: KocumBenimUserPremium;
};

export type KocumBenimUsersResponse = {
  items: KocumBenimUser[];
  totalUsers: number;
  totalStudents: number;
  totalTeachers: number;
  todayUsers: number;
  active7dUsers: number;
  premiumUsers: number;
  onboardingDoneUsers: number;
  page: number;
  limit: number;
  totalPages: number;
  mongodbConnected: boolean;
  revenuecatConnected: boolean;
};
