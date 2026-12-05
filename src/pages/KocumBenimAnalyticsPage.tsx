import { useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowDownRight,
  ArrowLeft,
  ArrowRight,
  Bell,
  BookOpen,
  Check,
  CheckCircle2,
  Clock,
  Code2,
  Compass,
  Copy,
  CreditCard,
  Crown,
  Database,
  Flame,
  Globe,
  GraduationCap,
  HelpCircle,
  KeyRound,
  Layers,
  RefreshCw,
  Search,
  Smartphone,
  Sparkles,
  Target,
  TrendingUp,
  UserCheck,
  Users,
  XCircle,
} from 'lucide-react';
import { api } from '../api';
import { AnalyticsJsonExportModal } from '../components/AnalyticsJsonExportModal';
import type {
  KocumBenimAnalyticsOverview,
  KocumBenimConfig,
  KocumBenimUsersResponse,
} from '../types';

type UserFilter =
  | 'all'
  | 'today'
  | 'active_7d'
  | 'premium'
  | 'onboarding_done'
  | 'onboarding_pending'
  | 'with_coach'
  | 'teachers';

export function KocumBenimAnalyticsPage() {
  const [activeTab, setActiveTab] = useState<'overview' | 'posthog' | 'users'>('overview');
  const [timeRange, setTimeRange] = useState<'24h' | '7d' | '30d'>('7d');

  // Overview + PostHog state
  const [data, setData] = useState<KocumBenimAnalyticsOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Users directory state
  const [usersData, setUsersData] = useState<KocumBenimUsersResponse | null>(null);
  const [usersLoading, setUsersLoading] = useState(false);
  const [userFilter, setUserFilter] = useState<UserFilter>('all');
  const [userSearch, setUserSearch] = useState('');
  const [userPage, setUserPage] = useState(1);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Config modal state
  const [configModalOpen, setConfigModalOpen] = useState(false);
  const [phKeyInput, setPhKeyInput] = useState('');
  const [phProjectInput, setPhProjectInput] = useState('');
  const [phHostInput, setPhHostInput] = useState('https://eu.i.posthog.com');
  const [mongoUriInput, setMongoUriInput] = useState('');
  const [mongoDbInput, setMongoDbInput] = useState('kocum_benim');
  const [rcKeyInput, setRcKeyInput] = useState('');
  const [saveLoading, setSaveLoading] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [liveConfig, setLiveConfig] = useState<KocumBenimConfig | null>(null);
  const [testingConnections, setTestingConnections] = useState(false);
  const [diagnosticsExpanded, setDiagnosticsExpanded] = useState(false);
  const [exportModalOpen, setExportModalOpen] = useState(false);

  const fetchOverview = (range = timeRange) => {
    setLoading(true);
    setError(null);
    api<KocumBenimAnalyticsOverview>(`/v1/analytics/kocum-benim?time_range=${range}`)
      .then((res) => {
        setData(res);
        setLiveConfig(res.config);
        setPhProjectInput(res.config.posthogProjectId || '');
        setPhHostInput(res.config.posthogHost || 'https://eu.i.posthog.com');
        setMongoDbInput(res.config.mongodbDb || 'kocum_benim');
        setLoading(false);
      })
      .catch((err) => {
        setError(err?.message || 'Koçum Benim analitik verileri alınamadı.');
        setLoading(false);
      });
  };

  const handleTestConnections = async () => {
    setTestingConnections(true);
    try {
      const tested = await api<KocumBenimConfig>('/v1/analytics/kocum-benim/test', {
        method: 'POST',
      });
      setLiveConfig(tested);
      setDiagnosticsExpanded(true);
    } catch {
      // ignore
    } finally {
      setTestingConnections(false);
    }
  };

  const fetchUsers = (page = userPage, filter = userFilter, search = userSearch) => {
    setUsersLoading(true);
    const params = new URLSearchParams({
      page: String(page),
      limit: '20',
    });
    if (filter !== 'all') params.set('filter', filter);
    if (search.trim()) params.set('q', search.trim());

    api<KocumBenimUsersResponse>(`/v1/analytics/kocum-benim/users?${params.toString()}`)
      .then((res) => {
        setUsersData(res);
        setUsersLoading(false);
      })
      .catch(() => {
        setUsersLoading(false);
      });
  };

  useEffect(() => {
    fetchOverview(timeRange);
  }, [timeRange]);

  useEffect(() => {
    if (activeTab === 'users') {
      fetchUsers(userPage, userFilter, userSearch);
    }
  }, [activeTab, userPage, userFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setUserPage(1);
    fetchUsers(1, userFilter, userSearch);
  };

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveLoading(true);
    setSaveMessage(null);
    setSaveError(null);

    const payload: Record<string, string> = {};
    if (phKeyInput.trim()) payload.posthogPersonalApiKey = phKeyInput.trim();
    if (phProjectInput.trim()) payload.posthogProjectId = phProjectInput.trim();
    if (phHostInput.trim()) payload.posthogHost = phHostInput.trim();
    if (mongoUriInput.trim()) payload.mongodbUri = mongoUriInput.trim();
    if (mongoDbInput.trim()) payload.mongodbDb = mongoDbInput.trim();
    if (rcKeyInput.trim()) payload.revenuecatSecretKey = rcKeyInput.trim();

    try {
      const tested = await api<KocumBenimConfig>('/v1/analytics/kocum-benim/config?verify=true', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setLiveConfig(tested);
      setPhKeyInput('');
      setMongoUriInput('');
      setRcKeyInput('');

      const hasFailure = Boolean(tested.mongodbError || tested.posthogError || tested.revenuecatError);
      if (hasFailure) {
        setSaveError('Ayarlar kaydedildi ancak bir veya daha fazla serviste bağlantı hatası var. Aşağıdaki detayları inceleyin.');
        fetchOverview(timeRange);
      } else {
        setSaveMessage('Bağlantı ayarları kaydedildi ve tüm yapılandırılmış servisler doğrulandı. Veriler yenileniyor…');
        setTimeout(() => {
          setConfigModalOpen(false);
          setSaveMessage(null);
          fetchOverview(timeRange);
          if (activeTab === 'users') fetchUsers(1, userFilter, userSearch);
        }, 1000);
      }
    } catch (err: any) {
      setSaveError(err?.message || 'Ayarlar kaydedilemedi. Lütfen alanları kontrol edin.');
    } finally {
      setSaveLoading(false);
    }
  };

  const eng = data?.engagement;
  const prem = data?.premium;
  const cfg = liveConfig ?? data?.config;

  const diagnosticItems = [
    {
      id: 'mongodb',
      label: 'MongoDB',
      connected: Boolean(cfg?.mongodbConnected),
      configured: Boolean(cfg?.mongodbConfigured),
      error: cfg?.mongodbError || null,
      hint: cfg?.mongodbHint || null,
      icon: Database,
    },
    {
      id: 'posthog',
      label: 'PostHog',
      connected: Boolean(cfg?.posthogConnected),
      configured: Boolean(cfg?.posthogConfigured),
      error: cfg?.posthogError || null,
      hint: cfg?.posthogHint || null,
      icon: Activity,
    },
    {
      id: 'revenuecat',
      label: 'RevenueCat',
      connected: Boolean(cfg?.revenuecatConnected),
      configured: Boolean(cfg?.revenuecatConfigured),
      error: cfg?.revenuecatError || null,
      hint: cfg?.revenuecatHint || null,
      icon: Crown,
    },
  ];
  const hasAnyError = diagnosticItems.some((item) => Boolean(item.error));
  const hasDisconnected = diagnosticItems.some((item) => !item.connected);

  const maxDailyActive = Math.max(
    1,
    ...(data?.dailyTrend.map((d) => Math.max(d.activeUsers, d.newUsers)) ?? [1])
  );

  const authTotal =
    (eng?.authProviders.email ?? 0) +
    (eng?.authProviders.google ?? 0) +
    (eng?.authProviders.apple ?? 0);

  return (
    <div className="page">
      {/* HERO ROW */}
      <section className="hero-row">
        <div>
          <span className="eyebrow">
            <span style={{ background: '#fb6f92' }} />
            KOÇUM BENİM CANLI ANALİTİK & BÜYÜME MERKEZİ
          </span>
          <h1>Koçum Benim Analitik</h1>
          <p>
            Aktif öğrenci kohortları (DAU/WAU/MAU), Pomodoro & ödev etkileşimi, PostHog ekran akışı ve
            Koçum Pro / Koç Premium edinimleri tek merkezde.
          </p>
        </div>

        {/* TAB SWITCHER */}
        <div style={{ display: 'flex', gap: 6, alignItems: 'center', background: '#eef2ee', padding: 4, borderRadius: 14, flexWrap: 'wrap' }}>
          {(
            [
              { id: 'overview', label: 'Genel & Premium', icon: TrendingUp },
              { id: 'posthog', label: 'PostHog & Ekranlar', icon: Activity },
              { id: 'users', label: 'Öğrenci & Koç Dizini', icon: Users },
            ] as const
          ).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 7,
                border: 0,
                borderRadius: 10,
                padding: '9px 15px',
                fontSize: 13,
                fontWeight: 750,
                cursor: 'pointer',
                background: activeTab === id ? 'white' : 'transparent',
                color: activeTab === id ? 'var(--ink)' : '#617167',
                boxShadow: activeTab === id ? '0 2px 8px rgba(0,0,0,0.06)' : 'none',
                transition: '0.15s ease',
              }}
            >
              <Icon size={15} />
              <span>{label}</span>
              {id === 'users' && eng && (
                <span
                  style={{
                    background: activeTab === id ? 'var(--ink)' : '#dce3dd',
                    color: activeTab === id ? 'white' : '#526359',
                    borderRadius: 99,
                    padding: '2px 7px',
                    fontSize: 11,
                    fontWeight: 800,
                  }}
                >
                  {eng.totalStudents + eng.totalTeachers}
                </span>
              )}
            </button>
          ))}
        </div>
      </section>

      {/* STATUS & CONTROLS BAR */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 12,
          flexWrap: 'wrap',
          marginBottom: 22,
        }}
      >
        {/* LIVE SOURCE BADGES */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          {[
            {
              label: 'MongoDB',
              connected: Boolean(cfg?.mongodbConnected),
              configured: Boolean(cfg?.mongodbConfigured),
              icon: Database,
            },
            {
              label: 'PostHog',
              connected: Boolean(cfg?.posthogConnected),
              configured: Boolean(cfg?.posthogConfigured),
              icon: Activity,
            },
            {
              label: 'RevenueCat',
              connected: Boolean(cfg?.revenuecatConnected),
              configured: Boolean(cfg?.revenuecatConfigured),
              icon: Crown,
            },
          ].map((src) => {
            const Icon = src.icon;
            const bg = src.connected ? '#eaf6ec' : src.configured ? '#fef3c7' : '#f3f5f3';
            const fg = src.connected ? '#15803d' : src.configured ? '#b45309' : '#64748b';
            const dot = src.connected ? '#22c55e' : src.configured ? '#f59e0b' : '#94a3b8';
            return (
              <button
                key={src.label}
                type="button"
                onClick={() => setConfigModalOpen(true)}
                title={`${src.label} bağlantı ayarını düzenle`}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '6px 11px',
                  borderRadius: 99,
                  border: `1px solid ${src.connected ? '#bbf7d0' : src.configured ? '#fde68a' : '#e2e8e3'}`,
                  background: bg,
                  color: fg,
                  fontSize: 11,
                  fontWeight: 750,
                  cursor: 'pointer',
                }}
              >
                <span style={{ width: 7, height: 7, borderRadius: '50%', background: dot }} />
                <Icon size={12} />
                <span>
                  {src.label}: {src.connected ? 'Canlı' : src.configured ? 'Bağlanıyor / Hata' : 'Bağlı Değil'}
                </span>
              </button>
            );
          })}
        </div>

        {/* TIME RANGE + ACTIONS */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{ display: 'flex', background: 'white', borderRadius: 12, padding: 3, border: '1px solid var(--line)' }}>
            {(['24h', '7d', '30d'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setTimeRange(r)}
                style={{
                  border: 0,
                  borderRadius: 9,
                  padding: '7px 13px',
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: 'pointer',
                  background: timeRange === r ? 'var(--ink)' : 'transparent',
                  color: timeRange === r ? 'white' : '#6b7a72',
                  transition: '0.15s',
                }}
              >
                {r === '24h' ? '24 Saat' : r === '7d' ? '7 Gün' : '30 Gün'}
              </button>
            ))}
          </div>

          <button
            type="button"
            className="secondary compact"
            onClick={() => {
              fetchOverview(timeRange);
              if (activeTab === 'users') fetchUsers(userPage, userFilter, userSearch);
            }}
            disabled={loading}
            title="Yenile"
          >
            <RefreshCw size={15} className={loading ? 'spin' : ''} />
          </button>

          <button
            type="button"
            className="primary compact"
            onClick={() => setExportModalOpen(true)}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
            title="Seçili zaman aralığını filtreleyip AI için detaylı JSON olarak kopyala"
          >
            <Code2 size={14} />
            <span>AI İçin JSON</span>
          </button>

          <button
            type="button"
            className="secondary compact"
            onClick={handleTestConnections}
            disabled={testingConnections}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
            title="MongoDB, PostHog ve RevenueCat bağlantılarını canlı test et"
          >
            <Activity size={14} className={testingConnections ? 'spin' : ''} />
            <span>{testingConnections ? 'Test ediliyor…' : 'Bağlantı Testi'}</span>
          </button>

          <button
            type="button"
            className="secondary compact"
            onClick={() => {
              setSaveMessage(null);
              setSaveError(null);
              setConfigModalOpen(true);
            }}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
          >
            <KeyRound size={14} />
            <span>Bağlantı Ayarları</span>
          </button>
        </div>
      </div>

      {/* LIVE CONNECTION DIAGNOSTICS PANEL */}
      {cfg && (hasAnyError || diagnosticsExpanded || hasDisconnected) && (
        <section
          style={{
            background: hasAnyError ? '#fef2f2' : '#fffbeb',
            border: `1px solid ${hasAnyError ? '#fecaca' : '#fde68a'}`,
            borderRadius: 16,
            padding: '16px 20px',
            marginBottom: 22,
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 12,
              flexWrap: 'wrap',
              marginBottom: 12,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              {hasAnyError ? (
                <XCircle size={18} color="#dc2626" />
              ) : (
                <AlertTriangle size={18} color="#d97706" />
              )}
              <strong style={{ fontSize: 13.5, color: hasAnyError ? '#991b1b' : '#92400e' }}>
                {hasAnyError
                  ? 'Bağlantı Hatası Tespit Edildi — Neden Bağlanmadığı Aşağıda Listelenmiştir'
                  : 'Entegrasyon Durumu & Bağlantı Rehberi'}
              </strong>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                className="secondary compact"
                onClick={handleTestConnections}
                disabled={testingConnections}
                style={{ fontSize: 12 }}
              >
                {testingConnections ? 'Test ediliyor…' : 'Tekrar Test Et'}
              </button>
              <button
                type="button"
                className="primary compact"
                onClick={() => {
                  setSaveMessage(null);
                  setSaveError(null);
                  setConfigModalOpen(true);
                }}
                style={{ fontSize: 12 }}
              >
                Ayarları Düzenle
              </button>
            </div>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
              gap: 12,
            }}
          >
            {diagnosticItems.map((item) => {
              const Icon = item.icon;
              const isErr = Boolean(item.error);
              const borderColor = item.connected
                ? '#bbf7d0'
                : isErr
                ? '#fca5a5'
                : '#e2e8e3';
              const badgeBg = item.connected
                ? '#dcfce7'
                : isErr
                ? '#fee2e2'
                : '#f1f5f9';
              const badgeFg = item.connected
                ? '#15803d'
                : isErr
                ? '#b91c1c'
                : '#475569';
              return (
                <div
                  key={item.id}
                  style={{
                    background: 'white',
                    border: `1px solid ${borderColor}`,
                    borderRadius: 12,
                    padding: '12px 14px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 6,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 750, fontSize: 13 }}>
                      <Icon size={14} />
                      <span>{item.label}</span>
                    </div>
                    <span
                      style={{
                        fontSize: 10.5,
                        fontWeight: 800,
                        padding: '2px 8px',
                        borderRadius: 99,
                        background: badgeBg,
                        color: badgeFg,
                      }}
                    >
                      {item.connected ? 'Canlı' : isErr ? 'Bağlantı Hatası' : 'Yapılandırılmadı'}
                    </span>
                  </div>
                  {item.error && (
                    <div
                      style={{
                        fontSize: 11.5,
                        color: '#b91c1c',
                        background: '#fef2f2',
                        borderRadius: 8,
                        padding: '7px 9px',
                        fontFamily: 'monospace',
                        lineHeight: 1.45,
                        wordBreak: 'break-word',
                      }}
                    >
                      {item.error}
                    </div>
                  )}
                  {item.hint && (
                    <div style={{ fontSize: 11.5, color: '#475569', lineHeight: 1.45 }}>
                      {item.hint}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {loading && !data ? (
        <div className="page-loading">
          <RefreshCw className="spin" size={24} />
          <p style={{ marginTop: 12 }}>Koçum Benim canlı verileri ve PostHog metrikleri yükleniyor…</p>
        </div>
      ) : error && !data ? (
        <div className="form-error">{error}</div>
      ) : data && eng && prem ? (
        <>
          {/* ========================================================= */}
          {/* TAB 1: GENEL BAKIŞ, AKTİVİTE & PREMİUM                    */}
          {/* ========================================================= */}
          {activeTab === 'overview' && (
            <>
              {/* INTELLIGENCE SUMMARY BANNER */}
              <section
                style={{
                  background: 'linear-gradient(135deg, #13241b 0%, #0d1a13 100%)',
                  color: 'white',
                  borderRadius: 18,
                  padding: '20px 24px',
                  marginBottom: 26,
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 16,
                  border: '1px solid #233d2e',
                  boxShadow: '0 8px 30px rgba(0,0,0,0.06)',
                }}
              >
                <div
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 13,
                    background: 'rgba(185, 243, 106, 0.15)',
                    color: 'var(--lime)',
                    display: 'grid',
                    placeItems: 'center',
                    flexShrink: 0,
                  }}
                >
                  <Sparkles size={22} />
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 11, letterSpacing: '0.12em', fontWeight: 800, color: 'var(--lime)', marginBottom: 4 }}>
                    OTOMATİK BÜYÜME & DAVRANIŞ ÖZETİ
                  </div>
                  <p style={{ margin: 0, fontSize: 13, lineHeight: 1.65, color: '#d8e5dc' }}>
                    {data.behaviorSummary}
                  </p>
                </div>
              </section>

              {/* PRIMARY 4 KPI CARDS */}
              <section className="metrics" style={{ marginBottom: 18 }}>
                <div>
                  <span className="metric-icon green"><Activity /></span>
                  <p>
                    Aktif Öğrenci (DAU / WAU / MAU)
                    {!cfg?.mongodbConnected && cfg?.posthogConnected ? ' · PostHog' : ''}
                  </p>
                  <strong>{eng.dau.toLocaleString('tr-TR')}</strong>
                  <small>
                    7g: <strong>{eng.wau}</strong> · 30g: <strong>{eng.mau}</strong> · Yapışkanlık: <strong>%{eng.stickinessPct}</strong>
                  </small>
                </div>
                <div>
                  <span className="metric-icon blue"><Users /></span>
                  <p>Kayıtlı Kullanıcılar</p>
                  <strong>{eng.totalStudents.toLocaleString('tr-TR')}</strong>
                  <small>
                    +{eng.newToday} bugün · +{eng.newLast7d} (7g) · {eng.totalTeachers} koç
                  </small>
                </div>
                <div>
                  <span className="metric-icon amber"><Crown /></span>
                  <p>Premium & Koçum Pro</p>
                  <strong>{(prem.proStudentsActive + prem.activePremiumTeachers).toLocaleString('tr-TR')}</strong>
                  <small>
                    {prem.proStudentsActive} Pro Öğrenci · {prem.activePremiumTeachers} Premium Koç
                    {prem.estimatedMrrTry > 0 ? ` · ${prem.estimatedMrrTry.toLocaleString('tr-TR')} ₺ MRR` : ''}
                  </small>
                </div>
                <div>
                  <span className="metric-icon violet"><Clock /></span>
                  <p>Toplam Odaklanma</p>
                  <strong>{eng.focusMinutesTotal.toLocaleString('tr-TR')} dk</strong>
                  <small>
                    {eng.focusSessionsTotal} Pomodoro · Ort. {eng.focusAvgMinutes} dk · Dönem: {eng.focusMinutesPeriod} dk
                  </small>
                </div>
              </section>

              {/* SECONDARY 4 DEEP ENGAGEMENT CARDS */}
              <section
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                  gap: 14,
                  marginBottom: 34,
                }}
              >
                <div style={{ background: 'white', border: '1px solid #e1e6e1', borderRadius: 16, padding: '16px 18px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                    <span style={{ fontSize: 11, fontWeight: 800, color: '#5c6b62', letterSpacing: '0.05em' }}>ONBOARDING ORANI</span>
                    <UserCheck size={16} color="#15803d" />
                  </div>
                  <div style={{ fontSize: 24, fontWeight: 800, color: '#132219' }}>%{eng.onboardingRate}</div>
                  <div style={{ fontSize: 12, color: '#68776d', marginTop: 4 }}>
                    {eng.onboardingCompleted} tamamlandı · {eng.onboardingPending} bekliyor
                  </div>
                </div>

                <div style={{ background: 'white', border: '1px solid #e1e6e1', borderRadius: 16, padding: '16px 18px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                    <span style={{ fontSize: 11, fontWeight: 800, color: '#5c6b62', letterSpacing: '0.05em' }}>GÖREV TAMAMLAMA</span>
                    <Target size={16} color="#2563eb" />
                  </div>
                  <div style={{ fontSize: 24, fontWeight: 800, color: '#132219' }}>%{eng.tasksCompletionRate}</div>
                  <div style={{ fontSize: 12, color: '#68776d', marginTop: 4 }}>
                    {eng.tasksCompleted} / {eng.tasksTotal} görev · Dönem: {eng.tasksPeriodCompleted}
                  </div>
                </div>

                <div style={{ background: 'white', border: '1px solid #e1e6e1', borderRadius: 16, padding: '16px 18px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                    <span style={{ fontSize: 11, fontWeight: 800, color: '#5c6b62', letterSpacing: '0.05em' }}>SORU ÇÖZÜM ORANI</span>
                    <HelpCircle size={16} color="#7c3aed" />
                  </div>
                  <div style={{ fontSize: 24, fontWeight: 800, color: '#132219' }}>%{eng.questionsResolutionRate}</div>
                  <div style={{ fontSize: 12, color: '#68776d', marginTop: 4 }}>
                    {eng.questionsAnswered} / {eng.questionsTotal} yanıtlandı · Dönem: {eng.questionsPeriod}
                  </div>
                </div>

                <div style={{ background: 'white', border: '1px solid #e1e6e1', borderRadius: 16, padding: '16px 18px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                    <span style={{ fontSize: 11, fontWeight: 800, color: '#5c6b62', letterSpacing: '0.05em' }}>PUSH & SERİ (STREAK)</span>
                    <Flame size={16} color="#ea580c" />
                  </div>
                  <div style={{ fontSize: 24, fontWeight: 800, color: '#132219' }}>%{eng.pushCoverageRate}</div>
                  <div style={{ fontSize: 12, color: '#68776d', marginTop: 4 }}>
                    {eng.pushTokenUsers} cihaz · {eng.activeStreakUsers} aktif seri (Maks {eng.maxStreak}g)
                  </div>
                </div>
              </section>

              {/* PREMIUM ACQUISITIONS & REVENUE CENTER */}
              <div style={{ marginBottom: 34 }}>
                <div className="section-head">
                  <div>
                    <span className="eyebrow"><Crown size={13} /> PREMİUM EDİNİMLERİ & GELİR ANALİZİ</span>
                    <h2>Koçum Pro (Öğrenci) & Koç Paneli Abonelikleri</h2>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 18 }}>
                  {/* STUDENT PRO CARD */}
                  <div
                    style={{
                      background: 'white',
                      border: '1px solid #e1e6e1',
                      borderRadius: 18,
                      padding: 22,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                      <div>
                        <div style={{ fontSize: 11, fontWeight: 800, color: '#b45309', letterSpacing: '0.08em' }}>
                          MOBİL ÖĞRENCİ ABONELİĞİ (KOÇUM PRO)
                        </div>
                        <h3 style={{ margin: '4px 0 0', fontSize: 17 }}>
                          {prem.proStudentsActive} Aktif Pro Öğrenci{' '}
                          <span style={{ fontSize: 12, color: '#6b7a72', fontWeight: 600 }}>
                            (%{prem.studentProConversionRate} penetrasyon)
                          </span>
                        </h3>
                      </div>
                      <span
                        style={{
                          fontSize: 10,
                          fontWeight: 800,
                          padding: '4px 8px',
                          borderRadius: 8,
                          background: prem.revenuecatSource === 'revenuecat' ? '#dcfce7' : '#fef3c7',
                          color: prem.revenuecatSource === 'revenuecat' ? '#166534' : '#92400e',
                        }}
                      >
                        Kaynak: {prem.revenuecatSource === 'revenuecat' ? 'RevenueCat Canlı' : prem.revenuecatSource === 'posthog' ? 'PostHog' : 'Anahtar Bekliyor'}
                      </span>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, marginBottom: 14 }}>
                      <div style={{ background: '#f8faf8', border: '1px solid #e6ece7', borderRadius: 12, padding: 12 }}>
                        <div style={{ fontSize: 10, fontWeight: 800, color: '#64748b' }}>TAHMİNİ MRR</div>
                        <div style={{ fontSize: 18, fontWeight: 800, color: '#132219', marginTop: 4 }}>
                          {prem.estimatedMrrTry.toLocaleString('tr-TR')} ₺
                        </div>
                        <small style={{ fontSize: 10, color: '#6b7a72' }}>ARR: {prem.estimatedArrTry.toLocaleString('tr-TR')} ₺</small>
                      </div>
                      <div style={{ background: '#f8faf8', border: '1px solid #e6ece7', borderRadius: 12, padding: 12 }}>
                        <div style={{ fontSize: 10, fontWeight: 800, color: '#64748b' }}>PAKET DAĞILIMI</div>
                        <div style={{ fontSize: 13, fontWeight: 750, color: '#132219', marginTop: 5 }}>
                          Aylık: {prem.proMonthlyCount} · Yıllık: {prem.proYearlyCount}
                        </div>
                        <small style={{ fontSize: 10, color: '#6b7a72' }}>
                          Trial: {prem.proTrialCount} · Ömür boyu: {prem.proLifetimeCount}
                        </small>
                      </div>
                      <div style={{ background: '#f8faf8', border: '1px solid #e6ece7', borderRadius: 12, padding: 12 }}>
                        <div style={{ fontSize: 10, fontWeight: 800, color: '#64748b' }}>MAĞAZA DAĞILIMI</div>
                        <div style={{ fontSize: 13, fontWeight: 750, color: '#132219', marginTop: 5 }}>
                          App Store: {prem.proAppStoreCount}
                        </div>
                        <small style={{ fontSize: 10, color: '#6b7a72' }}>
                          Google Play: {prem.proPlayStoreCount} {prem.proSandboxCount > 0 ? `· Test: ${prem.proSandboxCount}` : ''}
                        </small>
                      </div>
                    </div>

                    {prem.revenuecatSource !== 'revenuecat' && (
                      <div
                        style={{
                          fontSize: 12,
                          color: '#7c5310',
                          background: '#fffbeb',
                          border: '1px solid #fde68a',
                          borderRadius: 10,
                          padding: '10px 12px',
                        }}
                      >
                        Aylık/Yıllık paket ve gerçek MRR/Mağaza dağılımını görmek için <strong>Bağlantı Ayarları</strong>ndan RevenueCat Secret Key (<code>sk_...</code>) ekleyin.
                      </div>
                    )}
                  </div>

                  {/* COACH PREMIUM + PAYWALL SUMMARY CARD */}
                  <div
                    style={{
                      background: 'white',
                      border: '1px solid #e1e6e1',
                      borderRadius: 18,
                      padding: 22,
                    }}
                  >
                    <div style={{ fontSize: 11, fontWeight: 800, color: '#4f46e5', letterSpacing: '0.08em' }}>
                      KOÇ PANELİ ABONELİKLERİ & PAYWALL
                    </div>
                    <h3 style={{ margin: '4px 0 14px', fontSize: 17 }}>
                      {prem.activePremiumTeachers} / {prem.totalTeachers} Premium Koç
                    </h3>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8, marginBottom: 16 }}>
                      <div style={{ background: '#eef2ff', borderRadius: 10, padding: 10, textAlign: 'center' }}>
                        <div style={{ fontSize: 10, fontWeight: 800, color: '#4338ca' }}>AKTİF</div>
                        <div style={{ fontSize: 18, fontWeight: 800, color: '#312e81' }}>{prem.activePremiumTeachers}</div>
                      </div>
                      <div style={{ background: '#ecfdf5', borderRadius: 10, padding: 10, textAlign: 'center' }}>
                        <div style={{ fontSize: 10, fontWeight: 800, color: '#047857' }}>SÜRESİZ</div>
                        <div style={{ fontSize: 18, fontWeight: 800, color: '#065f46' }}>{prem.lifetimePremiumTeachers}</div>
                      </div>
                      <div style={{ background: '#fef2f2', borderRadius: 10, padding: 10, textAlign: 'center' }}>
                        <div style={{ fontSize: 10, fontWeight: 800, color: '#b91c1c' }}>DOLMUŞ</div>
                        <div style={{ fontSize: 18, fontWeight: 800, color: '#7f1d1d' }}>{prem.expiredPremiumTeachers}</div>
                      </div>
                      <div style={{ background: '#f4f6f4', borderRadius: 10, padding: 10, textAlign: 'center' }}>
                        <div style={{ fontSize: 10, fontWeight: 800, color: '#526359' }}>ÜCRETSİZ</div>
                        <div style={{ fontSize: 18, fontWeight: 800, color: '#1f2d25' }}>{prem.freeTeachers}</div>
                      </div>
                    </div>

                    <div style={{ borderTop: '1px dashed #dce3dd', paddingTop: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12, flexWrap: 'wrap', gap: 8 }}>
                      <span>
                        Paywall Açılma: <strong>{prem.paywallOpened}</strong>
                      </span>
                      <span>
                        Satın Alma / Geri Yükleme: <strong>{prem.paywallPurchased + prem.paywallRestored}</strong>
                      </span>
                      <span>
                        Kapatma: <strong>{prem.paywallDismissed}</strong>
                      </span>
                      <span style={{ color: '#15803d', fontWeight: 800 }}>
                        Dönüşüm: %{prem.paywallConversionRate}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* 5-STEP ACTIVATION FUNNEL */}
              <div style={{ marginBottom: 34 }}>
                <div className="section-head">
                  <div>
                    <span className="eyebrow"><TrendingUp size={13} /> ÖĞRENCİ AKTİVASYON HUNİSİ</span>
                    <h2>Kayıttan Çalışma Alışkanlığına ve Pro'ya Geçiş</h2>
                  </div>
                </div>

                <div
                  style={{
                    background: 'white',
                    border: '1px solid #e1e6e1',
                    borderRadius: 18,
                    padding: 22,
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))',
                    gap: 14,
                  }}
                >
                  {data.activationFunnel.map((step, idx) => (
                    <div
                      key={step.stepId}
                      style={{
                        background: '#f8faf8',
                        border: '1px solid #e2e8e3',
                        borderRadius: 14,
                        padding: 15,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                        <span
                          style={{
                            width: 22,
                            height: 22,
                            borderRadius: '50%',
                            background: 'var(--ink)',
                            color: 'white',
                            fontSize: 11,
                            fontWeight: 800,
                            display: 'grid',
                            placeItems: 'center',
                          }}
                        >
                          {idx + 1}
                        </span>
                        <span style={{ fontSize: 11, fontWeight: 800, color: '#15803d' }}>
                          %{step.conversionRate}
                        </span>
                      </div>
                      <h4 style={{ margin: '0 0 6px', fontSize: 12.5, fontWeight: 750, color: '#1a2720' }}>
                        {step.title}
                      </h4>
                      <div style={{ fontSize: 24, fontWeight: 800, color: '#132219' }}>
                        {step.count.toLocaleString('tr-TR')}
                      </div>
                      {idx > 0 && (
                        <div
                          style={{
                            marginTop: 8,
                            paddingTop: 8,
                            borderTop: '1px dashed #dce3dd',
                            fontSize: 11,
                            color: '#c2410c',
                            display: 'flex',
                            alignItems: 'center',
                            gap: 4,
                          }}
                        >
                          <ArrowDownRight size={13} />
                          <span>%{step.dropoffRate} düşüş ({step.dropoffCount})</span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* DAILY TREND TABLE */}
              {data.dailyTrend.length > 0 && (
                <div className="table-card" style={{ marginBottom: 34 }}>
                  <div style={{ padding: '20px 24px', borderBottom: '1px solid #edf0ed' }}>
                    <span className="eyebrow"><Activity size={13} /> GÜNLÜK AKTİVİTE & ÇALIŞMA TRENDİ</span>
                    <h2 style={{ margin: '5px 0 0' }}>Gün Bazlı Aktiflik, Yeni Kayıt, Odak & PostHog Olayları</h2>
                  </div>
                  <div style={{ overflowX: 'auto' }}>
                    <table>
                      <thead>
                        <tr>
                          <th>TARİH</th>
                          <th>AKTİF KULLANICI</th>
                          <th>YENİ KAYIT</th>
                          <th>ODAK (DK / OTURUM)</th>
                          <th>TAMAMLANAN GÖREV</th>
                          <th>SORU</th>
                          <th>POSTHOG OLAYI</th>
                        </tr>
                      </thead>
                      <tbody>
                        {[...data.dailyTrend].reverse().map((row) => {
                          const barPct = Math.round((row.activeUsers / maxDailyActive) * 100);
                          return (
                            <tr key={row.date}>
                              <td style={{ fontWeight: 700, whiteSpace: 'nowrap' }}>
                                {new Date(`${row.date}T00:00:00`).toLocaleDateString('tr-TR', {
                                  day: 'numeric',
                                  month: 'short',
                                  weekday: 'short',
                                })}
                              </td>
                              <td style={{ minWidth: 160 }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                  <strong style={{ minWidth: 26 }}>{row.activeUsers}</strong>
                                  <div style={{ flex: 1, height: 7, background: '#edf2ee', borderRadius: 99, overflow: 'hidden' }}>
                                    <div style={{ width: `${barPct}%`, height: '100%', background: '#16a34a', borderRadius: 99 }} />
                                  </div>
                                </div>
                              </td>
                              <td>
                                {row.newUsers > 0 ? (
                                  <span style={{ background: '#dcfce7', color: '#166534', padding: '2px 8px', borderRadius: 99, fontSize: 11, fontWeight: 800 }}>
                                    +{row.newUsers}
                                  </span>
                                ) : (
                                  <span style={{ color: '#94a3b8' }}>0</span>
                                )}
                              </td>
                              <td>
                                <strong>{row.focusMinutes} dk</strong>{' '}
                                <span style={{ fontSize: 11, color: '#6b7a72' }}>({row.focusSessions} oturum)</span>
                              </td>
                              <td>{row.tasksCompleted}</td>
                              <td>{row.questionsAsked}</td>
                              <td>{row.posthogEvents.toLocaleString('tr-TR')}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* GRADE DISTRIBUTION + AUTH / COACHING / NOTIFS */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 18 }}>
                <div className="table-card">
                  <div style={{ padding: '18px 22px', borderBottom: '1px solid #edf0ed' }}>
                    <span className="eyebrow"><GraduationCap size={13} /> SINIF DAĞILIMI</span>
                    <h3 style={{ margin: '4px 0 0' }}>Sınıf Bazlı Öğrenci, XP & Seri Performansı</h3>
                  </div>
                  <div style={{ overflowX: 'auto' }}>
                    <table>
                      <thead>
                        <tr>
                          <th>SINIF</th>
                          <th>ÖĞRENCİ</th>
                          <th>ORT. XP</th>
                          <th>ORT. SERİ</th>
                          <th>KURULUM</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.gradeDistribution.length === 0 ? (
                          <tr>
                            <td colSpan={5} style={{ textAlign: 'center', color: '#7a8a80', padding: 24 }}>
                              Veri henüz yok.
                            </td>
                          </tr>
                        ) : (
                          data.gradeDistribution.map((g) => (
                            <tr key={g.grade}>
                              <td><strong>{g.grade}</strong></td>
                              <td>
                                <strong>{g.studentCount}</strong>{' '}
                                <span style={{ fontSize: 11, color: '#6b7a72' }}>(%{g.percentage})</span>
                              </td>
                              <td>{g.avgXp.toLocaleString('tr-TR')}</td>
                              <td>{g.avgStreak}g</td>
                              <td>%{g.onboardingRate}</td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div style={{ background: 'white', border: '1px solid #e1e6e1', borderRadius: 18, padding: 22, display: 'flex', flexDirection: 'column', gap: 18 }}>
                  <div>
                    <span className="eyebrow"><BookOpen size={13} /> KANAL & GİRİŞ YÖNTEMLERİ</span>
                    <h3 style={{ margin: '4px 0 12px' }}>Giriş Sağlayıcıları ve Koçluk Yapısı</h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      {[
                        { label: 'E-posta & Parola', count: eng.authProviders.email ?? 0, color: '#16a34a' },
                        { label: 'Google ile Giriş', count: eng.authProviders.google ?? 0, color: '#2563eb' },
                        { label: 'Apple ile Giriş', count: eng.authProviders.apple ?? 0, color: '#18181b' },
                      ].map((p) => {
                        const pct = authTotal ? Math.round((p.count / authTotal) * 100) : 0;
                        return (
                          <div key={p.label}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
                              <span style={{ fontWeight: 700, color: '#1f2d25' }}>{p.label}</span>
                              <span style={{ color: '#5c6b62', fontWeight: 700 }}>
                                {p.count} (%{pct})
                              </span>
                            </div>
                            <div style={{ height: 7, background: '#edf2ee', borderRadius: 99, overflow: 'hidden' }}>
                              <div style={{ width: `${pct}%`, height: '100%', background: p.color, borderRadius: 99 }} />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div style={{ borderTop: '1px solid #edf0ed', paddingTop: 14, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    <div style={{ background: '#f8faf8', borderRadius: 12, padding: 12 }}>
                      <div style={{ fontSize: 10, fontWeight: 800, color: '#64748b' }}>KOÇA BAĞLI / BAĞIMSIZ</div>
                      <div style={{ fontSize: 16, fontWeight: 800, color: '#132219', marginTop: 4 }}>
                        {eng.studentsWithCoach} / {eng.independentStudents}
                      </div>
                      <small style={{ fontSize: 11, color: '#6b7a72' }}>Koçluk eşleşmesi</small>
                    </div>
                    <div style={{ background: '#f8faf8', borderRadius: 12, padding: 12 }}>
                      <div style={{ fontSize: 10, fontWeight: 800, color: '#64748b' }}>BİLDİRİM OKUNMA</div>
                      <div style={{ fontSize: 16, fontWeight: 800, color: '#132219', marginTop: 4 }}>
                        %{eng.notificationsReadRate}
                      </div>
                      <small style={{ fontSize: 11, color: '#6b7a72' }}>
                        {eng.notificationsRead}/{eng.notificationsTotal} · {eng.lessonsUpcoming} yaklaşan ders
                      </small>
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}

          {/* ========================================================= */}
          {/* TAB 2: POSTHOG DAVRANIŞ, EKRANLAR & CANLI OLAY AKIŞI      */}
          {/* ========================================================= */}
          {activeTab === 'posthog' && (
            <>
              {!cfg?.posthogConnected && (
                <div
                  style={{
                    background: '#fffbeb',
                    border: '1px solid #fde68a',
                    color: '#92400e',
                    borderRadius: 14,
                    padding: '16px 20px',
                    marginBottom: 22,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 14,
                    flexWrap: 'wrap',
                  }}
                >
                  <div style={{ fontSize: 13, lineHeight: 1.5 }}>
                    <strong>PostHog henüz bağlanmadı:</strong> Koçum Benim PostHog projenin <code>Personal API Key (phx_...)</code> ve{' '}
                    <code>Project ID</code> bilgisini girerek canlı ekran akışı, paywall dönüşüm hunisi ve gerçek zamanlı olay akışını hemen başlatabilirsin.
                  </div>
                  <button type="button" className="primary compact" onClick={() => setConfigModalOpen(true)}>
                    PostHog Bağla
                  </button>
                </div>
              )}

              {/* POSTHOG KPI CARDS */}
              <section className="metrics" style={{ marginBottom: 28 }}>
                <div>
                  <span className="metric-icon blue"><Activity /></span>
                  <p>PostHog Toplam Olay</p>
                  <strong>{data.posthogTotalEvents.toLocaleString('tr-TR')}</strong>
                  <small>Seçili dönemde kaydedilen tüm olaylar</small>
                </div>
                <div>
                  <span className="metric-icon green"><Users /></span>
                  <p>Tekil Aktif Cihaz / Kullanıcı</p>
                  <strong>{data.posthogActiveUsers.toLocaleString('tr-TR')}</strong>
                  <small>PostHog distinct_id bazlı</small>
                </div>
                <div>
                  <span className="metric-icon violet"><Compass /></span>
                  <p>En Çok Gezilen Ekran</p>
                  <strong style={{ fontSize: 19, lineHeight: 'normal', marginTop: 12 }}>{data.posthogTopScreen}</strong>
                  <small>En yüksek ekran trafiği</small>
                </div>
                <div>
                  <span className="metric-icon amber"><Crown /></span>
                  <p>Paywall Dönüşüm Oranı</p>
                  <strong>%{prem.paywallConversionRate}</strong>
                  <small>{prem.paywallPurchased + prem.paywallRestored} başarılı Pro edinimi</small>
                </div>
              </section>

              {/* PAYWALL CONVERSION FUNNEL */}
              <div style={{ marginBottom: 32 }}>
                <div className="section-head">
                  <div>
                    <span className="eyebrow"><CreditCard size={13} /> PAYWALL & KOÇUM PRO HUNİSİ</span>
                    <h2>Satın Alma Dönüşümü & Vazgeçme Analizi</h2>
                  </div>
                </div>
                <div style={{ background: 'white', border: '1px solid #e1e6e1', borderRadius: 18, padding: 22 }}>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 14, marginBottom: 18 }}>
                    {prem.steps.map((step, idx) => (
                      <div key={step.stepId} style={{ background: '#f8faf8', border: '1px solid #e2e8e3', borderRadius: 14, padding: 16 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                          <span style={{ width: 22, height: 22, borderRadius: '50%', background: 'var(--ink)', color: 'white', fontSize: 11, fontWeight: 800, display: 'grid', placeItems: 'center' }}>
                            {idx + 1}
                          </span>
                          <span style={{ fontSize: 11, fontWeight: 750, color: '#64748b' }}>%{step.conversionRate}</span>
                        </div>
                        <h4 style={{ margin: '0 0 6px', fontSize: 13 }}>{step.title}</h4>
                        <div style={{ fontSize: 24, fontWeight: 800 }}>{step.count.toLocaleString('tr-TR')}</div>
                      </div>
                    ))}
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
                    <div style={{ background: '#fef3c7', borderRadius: 12, padding: 13, color: '#92400e' }}>
                      <div style={{ fontSize: 11, fontWeight: 800 }}>KAPATILAN PAYWALL</div>
                      <div style={{ fontSize: 20, fontWeight: 800, marginTop: 4 }}>{prem.paywallDismissed}</div>
                    </div>
                    <div style={{ background: '#ecfdf5', borderRadius: 12, padding: 13, color: '#065f46' }}>
                      <div style={{ fontSize: 11, fontWeight: 800 }}>SATIN ALMA GERİ YÜKLEME</div>
                      <div style={{ fontSize: 20, fontWeight: 800, marginTop: 4 }}>{prem.purchasesRestored}</div>
                    </div>
                    <div style={{ background: '#fee2e2', borderRadius: 12, padding: 13, color: '#991b1b' }}>
                      <div style={{ fontSize: 11, fontWeight: 800 }}>PAYWALL HATASI</div>
                      <div style={{ fontSize: 20, fontWeight: 800, marginTop: 4 }}>{prem.paywallErrors}</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* SCREENS & CUSTOM EVENTS */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: 18, marginBottom: 32 }}>
                <div className="table-card">
                  <div style={{ padding: '18px 22px', borderBottom: '1px solid #edf0ed' }}>
                    <span className="eyebrow"><Layers size={13} /> EKRAN DAVRANIŞLARI</span>
                    <h3 style={{ margin: '4px 0 0' }}>Sayfa Sayfa Kullanıcı Akışı</h3>
                  </div>
                  <div style={{ overflowX: 'auto' }}>
                    <table>
                      <thead>
                        <tr>
                          <th>EKRAN</th>
                          <th>GÖSTERİM</th>
                          <th>TEKİL</th>
                          <th>PAY</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.screens.length === 0 ? (
                          <tr>
                            <td colSpan={4} style={{ textAlign: 'center', color: '#7a8a80', padding: 24 }}>
                              Seçili dönemde PostHog ekran görüntüsü kaydı henüz yok.
                            </td>
                          </tr>
                        ) : (
                          data.screens.map((s) => (
                            <tr key={s.screen}>
                              <td>
                                <strong>{s.screenTitle}</strong>
                                <div style={{ fontSize: 11, color: '#88958c', fontFamily: 'monospace' }}>{s.screen}</div>
                              </td>
                              <td><strong>{s.views.toLocaleString('tr-TR')}</strong></td>
                              <td>{s.uniqueVisitors.toLocaleString('tr-TR')}</td>
                              <td style={{ minWidth: 110 }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                  <div style={{ flex: 1, height: 6, background: '#e9ede9', borderRadius: 99, overflow: 'hidden' }}>
                                    <div style={{ width: `${s.percentage}%`, height: '100%', background: 'var(--ink)' }} />
                                  </div>
                                  <span style={{ fontSize: 11, fontWeight: 700 }}>%{s.percentage}</span>
                                </div>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="table-card">
                  <div style={{ padding: '18px 22px', borderBottom: '1px solid #edf0ed' }}>
                    <span className="eyebrow"><Sparkles size={13} /> ÖZELLİK KULLANIMI</span>
                    <h3 style={{ margin: '4px 0 0' }}>En Sık Tetiklenen Ürün Eylemleri</h3>
                  </div>
                  <div style={{ overflowX: 'auto' }}>
                    <table>
                      <thead>
                        <tr>
                          <th>EYLEM</th>
                          <th>TOPLAM</th>
                          <th>TEKİL ÖĞRENCİ</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.topEvents.length === 0 ? (
                          <tr>
                            <td colSpan={3} style={{ textAlign: 'center', color: '#7a8a80', padding: 24 }}>
                              Seçili dönemde özel olay henüz kaydedilmedi.
                            </td>
                          </tr>
                        ) : (
                          data.topEvents.map((ev) => (
                            <tr key={ev.event}>
                              <td>
                                <strong>{ev.label}</strong>
                                <div style={{ fontSize: 11, color: '#88958c', fontFamily: 'monospace' }}>{ev.event}</div>
                              </td>
                              <td><strong>{ev.count.toLocaleString('tr-TR')}</strong></td>
                              <td>{ev.uniqueUsers.toLocaleString('tr-TR')}</td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              {/* PLATFORM / APP VERSION / CITY BREAKDOWN */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 16, marginBottom: 32 }}>
                {[
                  { title: 'İşletim Sistemi (iOS / Android)', items: data.osBreakdown, icon: Smartphone },
                  { title: 'Uygulama Sürümü', items: data.appVersions, icon: Layers },
                  { title: 'Şehir Dağılımı', items: data.cityBreakdown, icon: Globe },
                ].map(({ title, items, icon: Icon }) => (
                  <div key={title} style={{ background: 'white', border: '1px solid #e1e6e1', borderRadius: 16, padding: 18 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
                      <Icon size={15} color="#475569" />
                      <strong style={{ fontSize: 13 }}>{title}</strong>
                    </div>
                    {items.length === 0 ? (
                      <div style={{ fontSize: 12, color: '#88958c' }}>Veri bekleniyor…</div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
                        {items.map((item) => (
                          <div key={item.name}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 3 }}>
                              <span>{item.name}</span>
                              <strong>
                                {item.count} (%{item.percentage})
                              </strong>
                            </div>
                            <div style={{ height: 6, background: '#edf2ee', borderRadius: 99, overflow: 'hidden' }}>
                              <div style={{ width: `${item.percentage}%`, height: '100%', background: 'var(--ink)' }} />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* LIVE EVENTS STREAM */}
              <div className="table-card">
                <div style={{ padding: '20px 24px', borderBottom: '1px solid #edf0ed' }}>
                  <span className="eyebrow"><Clock size={13} /> CANLI ETKİNLİK AKIŞI</span>
                  <h2 style={{ margin: '5px 0 0' }}>Gerçek Zamanlı Kullanıcı Eylemleri</h2>
                </div>
                <div style={{ overflowX: 'auto' }}>
                  <table>
                    <thead>
                      <tr>
                        <th>OLAY</th>
                        <th>EKRAN</th>
                        <th>CİHAZ / OS</th>
                        <th>KONUM</th>
                        <th>ZAMAN</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.recentEvents.length === 0 ? (
                        <tr>
                          <td colSpan={5} style={{ textAlign: 'center', color: '#7a8a80', padding: 28 }}>
                            Canlı olay henüz gelmedi.
                          </td>
                        </tr>
                      ) : (
                        data.recentEvents.map((evt) => (
                          <tr key={evt.id}>
                            <td>
                              <strong style={{ color: '#16231d' }}>{evt.eventDisplay}</strong>
                              <div style={{ fontSize: 11, color: '#88958c', fontFamily: 'monospace' }}>{evt.event}</div>
                            </td>
                            <td>{evt.screenName || '—'}</td>
                            <td>{[evt.os, evt.deviceType].filter(Boolean).join(' · ') || 'Mobil Cihaz'}</td>
                            <td>{evt.city && evt.country ? `${evt.city}, ${evt.country}` : evt.country || '—'}</td>
                            <td>{new Date(evt.timestamp).toLocaleString('tr-TR', { hour: '2-digit', minute: '2-digit', second: '2-digit', day: 'numeric', month: 'short' })}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}

          {/* ========================================================= */}
          {/* TAB 3: ÖĞRENCİ & KOÇ DİZİNİ                               */}
          {/* ========================================================= */}
          {activeTab === 'users' && (
            <>
              {/* SUMMARY METRICS */}
              <section className="metrics" style={{ marginBottom: 22 }}>
                <div>
                  <span className="metric-icon blue"><Users /></span>
                  <p>Toplam Hesap</p>
                  <strong>{((usersData?.totalStudents ?? eng.totalStudents) + (usersData?.totalTeachers ?? eng.totalTeachers)).toLocaleString('tr-TR')}</strong>
                  <small>{usersData?.totalStudents ?? eng.totalStudents} öğrenci · {usersData?.totalTeachers ?? eng.totalTeachers} koç/admin</small>
                </div>
                <div>
                  <span className="metric-icon green"><Activity /></span>
                  <p>Son 7 Günde Aktif</p>
                  <strong>{(usersData?.active7dUsers ?? eng.wau).toLocaleString('tr-TR')}</strong>
                  <small>Bugün yeni kayıt: +{usersData?.todayUsers ?? eng.newToday}</small>
                </div>
                <div>
                  <span className="metric-icon amber"><Crown /></span>
                  <p>Premium / Pro Hesaplar</p>
                  <strong>{(usersData?.premiumUsers ?? (prem.proStudentsActive + prem.activePremiumTeachers)).toLocaleString('tr-TR')}</strong>
                  <small>{usersData?.revenuecatConnected ? 'RevenueCat + Panel canlı' : 'Koç Paneli + PostHog'}</small>
                </div>
                <div>
                  <span className="metric-icon violet"><UserCheck /></span>
                  <p>Kurulumu Tamamlanan</p>
                  <strong>{(usersData?.onboardingDoneUsers ?? eng.onboardingCompleted).toLocaleString('tr-TR')}</strong>
                  <small>%{eng.onboardingRate} onboarding başarısı</small>
                </div>
              </section>

              {/* SEARCH & FILTER BAR */}
              <div
                style={{
                  background: 'white',
                  border: '1px solid #e1e6e1',
                  borderRadius: 16,
                  padding: '16px 18px',
                  marginBottom: 18,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 12,
                }}
              >
                <form onSubmit={handleSearchSubmit} style={{ display: 'flex', gap: 10 }}>
                  <div style={{ flex: 1, position: 'relative' }}>
                    <Search size={15} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#7a8a80' }} />
                    <input
                      type="text"
                      value={userSearch}
                      onChange={(e) => setUserSearch(e.target.value)}
                      placeholder="Ad, e-posta, ID, sınıf veya koç adı ile ara…"
                      style={{
                        width: '100%',
                        padding: '10px 12px 10px 36px',
                        borderRadius: 10,
                        border: '1px solid #d7e0d9',
                        fontSize: 13,
                      }}
                    />
                  </div>
                  <button type="submit" className="primary compact">
                    Ara
                  </button>
                </form>

                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {(
                    [
                      ['all', 'Tümü'],
                      ['active_7d', 'Son 7g Aktif'],
                      ['today', 'Bugün Kayıt'],
                      ['premium', 'Premium / Pro'],
                      ['onboarding_done', 'Kurulum Tamam'],
                      ['onboarding_pending', 'Kurulum Bekleyen'],
                      ['with_coach', 'Koça Bağlı'],
                      ['teachers', 'Koçlar & Admin'],
                    ] as const
                  ).map(([val, lbl]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => {
                        setUserFilter(val);
                        setUserPage(1);
                      }}
                      style={{
                        border: userFilter === val ? '1px solid var(--ink)' : '1px solid #dce3dd',
                        background: userFilter === val ? 'var(--ink)' : '#f8faf8',
                        color: userFilter === val ? 'white' : '#4a5a50',
                        borderRadius: 99,
                        padding: '5px 12px',
                        fontSize: 11.5,
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>

              {/* USERS TABLE */}
              <div className="table-card">
                <div style={{ overflowX: 'auto' }}>
                  <table>
                    <thead>
                      <tr>
                        <th>KULLANICI & ROL</th>
                        <th>GİRİŞ & DURUM</th>
                        <th>ÇALIŞMA & AKTİVİTE</th>
                        <th>PREMİUM</th>
                        <th>KOÇ & KAYIT</th>
                      </tr>
                    </thead>
                    <tbody>
                      {usersLoading && !usersData ? (
                        <tr>
                          <td colSpan={5} style={{ textAlign: 'center', padding: 36, color: '#6b7a72' }}>
                            Kullanıcılar yükleniyor…
                          </td>
                        </tr>
                      ) : !usersData || usersData.items.length === 0 ? (
                        <tr>
                          <td colSpan={5} style={{ textAlign: 'center', padding: 36, color: '#6b7a72' }}>
                            {usersData?.mongodbConnected === false
                              ? 'MongoDB bağlantısı yapılandırılmadı. Bağlantı Ayarlarından MongoDB URI ekleyin.'
                              : 'Seçili filtreye uygun kullanıcı bulunamadı.'}
                          </td>
                        </tr>
                      ) : (
                        usersData.items.map((u) => (
                          <tr key={u.id}>
                            <td>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                                <strong style={{ color: '#132219' }}>{u.name}</strong>
                                <span
                                  style={{
                                    fontSize: 10,
                                    fontWeight: 800,
                                    padding: '2px 7px',
                                    borderRadius: 6,
                                    background: u.role === 'admin' ? '#ede9fe' : u.role === 'teacher' ? '#dbeafe' : '#f1f5f9',
                                    color: u.role === 'admin' ? '#6d28d9' : u.role === 'teacher' ? '#1d4ed8' : '#334155',
                                  }}
                                >
                                  {u.role === 'admin' ? 'Admin' : u.role === 'teacher' ? 'Koç' : u.grade || 'Öğrenci'}
                                </span>
                              </div>
                              <div style={{ fontSize: 12, color: '#5c6b62', marginTop: 2 }}>{u.email}</div>
                              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11, color: '#88978c', fontFamily: 'monospace', marginTop: 2 }}>
                                <span>ID: {u.id}</span>
                                <button
                                  type="button"
                                  onClick={() => handleCopy(String(u.id), String(u.id))}
                                  style={{ border: 0, background: 'transparent', cursor: 'pointer', padding: 2, color: '#64748b' }}
                                  title="ID Kopyala"
                                >
                                  {copiedId === String(u.id) ? <Check size={11} color="#16a34a" /> : <Copy size={11} />}
                                </button>
                              </div>
                            </td>

                            <td>
                              <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', marginBottom: 4 }}>
                                <span
                                  style={{
                                    fontSize: 10.5,
                                    fontWeight: 750,
                                    padding: '3px 8px',
                                    borderRadius: 7,
                                    background: u.provider === 'apple' ? '#18181b' : u.provider === 'google' ? '#eff6ff' : '#f0fdf4',
                                    color: u.provider === 'apple' ? '#fff' : u.provider === 'google' ? '#1d4ed8' : '#15803d',
                                  }}
                                >
                                  {u.provider === 'apple' ? 'Apple' : u.provider === 'google' ? 'Google' : 'E-posta'}
                                </span>
                                {u.role === 'student' && (
                                  <span
                                    style={{
                                      fontSize: 10.5,
                                      fontWeight: 750,
                                      padding: '3px 8px',
                                      borderRadius: 7,
                                      background: u.onboardingCompleted ? '#ecfdf5' : '#fff7ed',
                                      color: u.onboardingCompleted ? '#047857' : '#c2410c',
                                    }}
                                  >
                                    {u.onboardingCompleted ? 'Kurulum ✓' : 'Kurulum Bekliyor'}
                                  </span>
                                )}
                              </div>
                              {u.hasPushToken && (
                                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11, color: '#15803d' }}>
                                  <Bell size={11} />
                                  <span>Push aktif</span>
                                </div>
                              )}
                            </td>

                            <td>
                              <div style={{ fontSize: 12.5, fontWeight: 700, color: '#132219' }}>
                                {u.streak}g seri · {u.xp.toLocaleString('tr-TR')} XP
                              </div>
                              <div style={{ fontSize: 11.5, color: '#5c6b62', marginTop: 2 }}>
                                {u.focusMinutes} dk ({u.focusSessions} Pomodoro) · Görev {u.tasksCompleted}/{u.tasksTotal} · {u.questionsCount} soru
                              </div>
                              <div style={{ fontSize: 11, color: u.isActiveToday ? '#15803d' : '#88978c', marginTop: 2, fontWeight: u.isActiveToday ? 700 : 500 }}>
                                Son aktif: {u.lastActiveDate || 'Henüz yok'}
                                {u.isActiveToday ? ' (Bugün)' : ''}
                              </div>
                            </td>

                            <td>
                              {u.premium.active ? (
                                <div>
                                  <span
                                    style={{
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: 4,
                                      background: '#fef3c7',
                                      color: '#b45309',
                                      border: '1px solid #fde68a',
                                      padding: '4px 9px',
                                      borderRadius: 8,
                                      fontSize: 11,
                                      fontWeight: 800,
                                    }}
                                  >
                                    <Crown size={12} />
                                    <span>{u.premium.plan || 'Premium Aktif'}</span>
                                  </span>
                                  <div style={{ fontSize: 11, color: '#68776d', marginTop: 4 }}>
                                    {u.premium.lifetime
                                      ? 'Süresiz'
                                      : u.premium.expiresAt
                                      ? `Bitiş: ${new Date(u.premium.expiresAt).toLocaleDateString('tr-TR')}`
                                      : ''}
                                    {u.premium.store && u.premium.store !== 'panel' ? ` (${u.premium.store === 'app_store' ? 'App Store' : 'Google Play'})` : ''}
                                  </div>
                                </div>
                              ) : (
                                <span
                                  style={{
                                    background: '#f4f5f4',
                                    color: '#6c7a71',
                                    padding: '4px 9px',
                                    borderRadius: 8,
                                    fontSize: 11,
                                    fontWeight: 650,
                                  }}
                                >
                                  Ücretsiz
                                </span>
                              )}
                            </td>

                            <td>
                              <div style={{ fontSize: 12.5, fontWeight: 650, color: '#243229' }}>
                                {u.createdAt
                                  ? new Date(u.createdAt).toLocaleDateString('tr-TR', {
                                      day: 'numeric',
                                      month: 'short',
                                      year: 'numeric',
                                    })
                                  : '—'}
                                {u.isToday && (
                                  <span style={{ marginLeft: 6, background: '#dcfce7', color: '#166534', fontSize: 10, fontWeight: 800, padding: '1px 6px', borderRadius: 6 }}>
                                    Bugün
                                  </span>
                                )}
                              </div>
                              {u.teacherName && (
                                <div style={{ fontSize: 11, color: '#4f46e5', marginTop: 3 }}>
                                  Koç: {u.teacherName}
                                </div>
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                {usersData && usersData.totalPages > 1 && (
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '14px 20px',
                      borderTop: '1px solid #edf0ed',
                      fontSize: 12,
                    }}
                  >
                    <span>
                      Toplam <strong>{usersData.totalUsers}</strong> kayıt
                    </span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <button
                        type="button"
                        className="secondary compact"
                        disabled={userPage <= 1 || usersLoading}
                        onClick={() => setUserPage((p) => Math.max(1, p - 1))}
                        style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
                      >
                        <ArrowLeft size={13} /> Önceki
                      </button>
                      <strong>
                        Sayfa {userPage} / {usersData.totalPages}
                      </strong>
                      <button
                        type="button"
                        className="secondary compact"
                        disabled={userPage >= usersData.totalPages || usersLoading}
                        onClick={() => setUserPage((p) => Math.min(usersData.totalPages, p + 1))}
                        style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
                      >
                        Sonraki <ArrowRight size={13} />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </>
      ) : null}

      {/* ========================================================= */}
      {/* INTEGRATION CONFIG MODAL (PERSISTENT IN SQLITE)           */}
      {/* ========================================================= */}
      {configModalOpen && (
        <div className="modal-backdrop">
          <div className="modal" style={{ maxWidth: 560 }}>
            <h2>Koçum Benim Entegrasyon Ayarları</h2>
            <p style={{ fontSize: 13, color: '#5c6b62' }}>
              Yalnızca değiştirmek istediğiniz alanları doldurun; boş bırakılan mevcut gizli anahtarlar korunur ve
              ayarlar sunucu veritabanında kalıcı olarak saklanır.
            </p>

            <form onSubmit={handleSaveConfig} style={{ marginTop: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 140px', gap: 10 }}>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 700 }}>
                  PostHog Personal API Key (phx_...)
                  <input
                    type="password"
                    placeholder={cfg?.hasPosthogApiKey ? '•••••••• (kayıtlı — değiştirmek için girin)' : 'phx_...'}
                    value={phKeyInput}
                    onChange={(e) => setPhKeyInput(e.target.value)}
                    style={{ width: '100%', padding: 10, borderRadius: 10, border: '1px solid var(--line)', marginTop: 5, fontFamily: 'monospace' }}
                  />
                </label>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 700 }}>
                  Project ID
                  <input
                    type="text"
                    placeholder="Örn: 123456"
                    value={phProjectInput}
                    onChange={(e) => setPhProjectInput(e.target.value)}
                    style={{ width: '100%', padding: 10, borderRadius: 10, border: '1px solid var(--line)', marginTop: 5, fontFamily: 'monospace' }}
                  />
                </label>
              </div>

              <label style={{ display: 'block', fontSize: 12, fontWeight: 700 }}>
                PostHog Host
                <input
                  type="text"
                  value={phHostInput}
                  onChange={(e) => setPhHostInput(e.target.value)}
                  style={{ width: '100%', padding: 10, borderRadius: 10, border: '1px solid var(--line)', marginTop: 5, fontFamily: 'monospace' }}
                />
              </label>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 150px', gap: 10 }}>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 700 }}>
                  MongoDB Atlas URI (Read-Only önerilir)
                  <input
                    type="password"
                    placeholder={cfg?.mongodbConfigured ? '•••••••• (kayıtlı — değiştirmek için girin)' : 'mongodb+srv://...'}
                    value={mongoUriInput}
                    onChange={(e) => setMongoUriInput(e.target.value)}
                    style={{ width: '100%', padding: 10, borderRadius: 10, border: '1px solid var(--line)', marginTop: 5, fontFamily: 'monospace' }}
                  />
                </label>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 700 }}>
                  Veritabanı
                  <input
                    type="text"
                    value={mongoDbInput}
                    onChange={(e) => setMongoDbInput(e.target.value)}
                    style={{ width: '100%', padding: 10, borderRadius: 10, border: '1px solid var(--line)', marginTop: 5, fontFamily: 'monospace' }}
                  />
                </label>
              </div>

              <label style={{ display: 'block', fontSize: 12, fontWeight: 700 }}>
                RevenueCat Secret API Key (Canlı Koçum Pro & MRR için opsiyonel)
                <input
                  type="password"
                  placeholder={cfg?.revenuecatConfigured ? '•••••••• (kayıtlı — değiştirmek için girin)' : 'sk_...'}
                  value={rcKeyInput}
                  onChange={(e) => setRcKeyInput(e.target.value)}
                  style={{ width: '100%', padding: 10, borderRadius: 10, border: '1px solid var(--line)', marginTop: 5, fontFamily: 'monospace' }}
                />
              </label>

              {saveMessage && (
                <div style={{ padding: 10, borderRadius: 8, background: '#eaf6ec', color: '#15803d', fontSize: 12, fontWeight: 650, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <CheckCircle2 size={15} />
                  <span>{saveMessage}</span>
                </div>
              )}

              {saveError && (
                <div style={{ padding: 10, borderRadius: 8, background: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c', fontSize: 12, fontWeight: 650, display: 'flex', alignItems: 'flex-start', gap: 8 }}>
                  <XCircle size={15} style={{ flexShrink: 0, marginTop: 1 }} />
                  <span>{saveError}</span>
                </div>
              )}

              {cfg && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, background: '#f8faf8', border: '1px solid #e2e8e3', borderRadius: 10, padding: '10px 12px', fontSize: 11.5 }}>
                  <div style={{ fontWeight: 800, color: '#334155', fontSize: 11 }}>CANLI BAĞLANTI SONUÇLARI</div>
                  {diagnosticItems.map((item) => (
                    <div key={item.id} style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <strong>{item.label}</strong>
                        <span style={{ fontWeight: 750, color: item.connected ? '#15803d' : item.error ? '#b91c1c' : '#64748b' }}>
                          {item.connected ? '✓ Canlı' : item.error ? '✗ Hata' : '— Girilmedi'}
                        </span>
                      </div>
                      {item.error && (
                        <div style={{ color: '#b91c1c', fontFamily: 'monospace', fontSize: 11, wordBreak: 'break-word' }}>
                          {item.error}
                        </div>
                      )}
                      {item.hint && (
                        <div style={{ color: '#64748b', fontSize: 11 }}>{item.hint}</div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              <div style={{ display: 'flex', gap: 10, marginTop: 8 }}>
                <button type="submit" className="primary" style={{ flex: 1 }} disabled={saveLoading}>
                  {saveLoading ? 'Kaydediliyor…' : 'Kaydet ve Bağlan'}
                </button>
                <button type="button" className="secondary" onClick={() => setConfigModalOpen(false)}>
                  Kapat
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      <AnalyticsJsonExportModal
        app="kocum-benim"
        appLabel="Koçum Benim"
        open={exportModalOpen}
        onClose={() => setExportModalOpen(false)}
        defaultTimeRange={timeRange}
      />
    </div>
  );
}
