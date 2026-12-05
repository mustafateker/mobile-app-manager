import { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  Check,
  Code2,
  Copy,
  Download,
  Filter,
  RefreshCw,
  Sparkles,
  X,
} from 'lucide-react';
import { api } from '../api';

type TimeRangeOption = '24h' | '7d' | '14d' | '30d' | '90d' | 'custom';
type EventFilterOption = 'all' | 'paywall' | 'errors' | 'core';

type Props = {
  app: 'kocum-benim' | 'trinkow';
  appLabel: string;
  open: boolean;
  onClose: () => void;
  defaultTimeRange?: '24h' | '7d' | '30d';
};

export function AnalyticsJsonExportModal({
  app,
  appLabel,
  open,
  onClose,
  defaultTimeRange = '7d',
}: Props) {
  const [timeRange, setTimeRange] = useState<TimeRangeOption>(defaultTimeRange);
  const [startDate, setStartDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 7);
    return d.toISOString().slice(0, 10);
  });
  const [endDate, setEndDate] = useState(() => new Date().toISOString().slice(0, 10));

  const [eventFilter, setEventFilter] = useState<EventFilterOption>('all');
  const [eventLimit, setEventLimit] = useState<number>(300);

  const [includeSummary, setIncludeSummary] = useState(true);
  const [includePaywallOrPremium, setIncludePaywallOrPremium] = useState(true);
  const [includeScreensAndEvents, setIncludeScreensAndEvents] = useState(true);
  const [includeEventStream, setIncludeEventStream] = useState(true);
  const [includeUsersSummary, setIncludeUsersSummary] = useState(true);

  const [withAiPrompt, setWithAiPrompt] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [exportPayload, setExportPayload] = useState<Record<string, unknown> | null>(null);
  const [copied, setCopied] = useState(false);

  const fetchExport = async () => {
    setLoading(true);
    setError(null);
    setCopied(false);

    const params = new URLSearchParams({
      time_range: timeRange,
      include_summary: String(includeSummary),
      include_screens_and_events: String(includeScreensAndEvents),
      include_event_stream: String(includeEventStream),
      include_users_summary: String(includeUsersSummary),
      event_filter: eventFilter,
      event_limit: String(eventLimit),
    });

    if (app === 'kocum-benim') {
      params.set('include_premium', String(includePaywallOrPremium));
    } else {
      params.set('include_paywall', String(includePaywallOrPremium));
    }

    if (timeRange === 'custom') {
      if (startDate) params.set('start_date', startDate);
      if (endDate) params.set('end_date', endDate);
    }

    try {
      const endpoint =
        app === 'kocum-benim'
          ? `/v1/analytics/kocum-benim/export?${params.toString()}`
          : `/v1/analytics/trinkow/export?${params.toString()}`;
      const res = await api<Record<string, unknown>>(endpoint);
      setExportPayload(res);
    } catch (err: any) {
      setError(err?.message || 'JSON dışa aktarımı hazırlanırken hata oluştu.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) {
      fetchExport();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const rawJson = useMemo(
    () => (exportPayload ? JSON.stringify(exportPayload, null, 2) : ''),
    [exportPayload]
  );

  const finalCopyText = useMemo(() => {
    if (!rawJson) return '';
    if (!withAiPrompt) return rawJson;
    const promptHeader =
      app === 'kocum-benim'
        ? `Aşağıdaki JSON verisi "${appLabel}" mobil uygulamasının seçili dönemdeki canlı analitik, kullanıcı etkileşimi, paywall/hata ve olay akışı verisidir. Lütfen:\n1. En kritik büyüme/aktivasyon darboğazlarını tespit et.\n2. Paywall dönüşümünü ve varsa paywall_error (OS/versiyon bazlı) sorunlarını analiz et.\n3. Öğrenci tutundurma (DAU/WAU/MAU, odaklanma, ödev, soru) ve ürün iyileştirme için 5 somut aksiyon öner.\n\n\`\`\`json\n`
        : `Aşağıdaki JSON verisi "${appLabel}" kişisel finans mobil uygulamasının seçili dönemdeki canlı analitik, DAU/WAU/MAU, paywall dönüşüm hunisi, özellik kullanımı ve olay akışı verisidir. Lütfen:\n1. Paywall drop-off noktalarını ve satın alma dönüşümünü artıracak aksiyonları analiz et.\n2. En çok kullanılan/az kullanılan ekran ve özellikleri değerlendir.\n3. Kullanıcı tutundurma (DAU/WAU/MAU) ve gelir artışı için 5 somut ürün/büyüme önerisi ver.\n\n\`\`\`json\n`;
    return `${promptHeader}${rawJson}\n\`\`\``;
  }, [rawJson, withAiPrompt, app, appLabel]);

  const sizeKb = useMemo(
    () => (finalCopyText ? (new Blob([finalCopyText]).size / 1024).toFixed(1) : '0.0'),
    [finalCopyText]
  );

  const eventStreamCount =
    exportPayload && typeof exportPayload.eventStreamCount === 'number'
      ? exportPayload.eventStreamCount
      : 0;

  const handleCopy = async () => {
    if (!finalCopyText) return;
    try {
      await navigator.clipboard.writeText(finalCopyText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setError('Panoya kopyalanamadı. Tarayıcı iznini kontrol edin.');
    }
  };

  const handleDownload = () => {
    if (!rawJson) return;
    const blob = new Blob([rawJson], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${app}-analytics-${timeRange}-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!open) return null;

  return (
    <div className="modal-backdrop">
      <div className="modal" style={{ maxWidth: 780, width: 'min(780px, 96vw)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
          <div>
            <span className="eyebrow" style={{ marginBottom: 4 }}>
              <Sparkles size={12} /> AI ANALİZİ İÇİN DETAYLI JSON DIŞA AKTARIM
            </span>
            <h2 style={{ margin: 0 }}>{appLabel} — Filtrele & JSON Kopyala</h2>
            <p style={{ margin: '4px 0 0', fontSize: 12.5, color: '#5c6b62' }}>
              Tarih aralığını ve dahil edilecek veri katmanlarını seç, ardından tek tıkla kopyalayıp AI&apos;a yapıştır.
            </p>
          </div>
          <button
            type="button"
            className="secondary compact"
            onClick={onClose}
            style={{ padding: 8 }}
            title="Kapat"
          >
            <X size={16} />
          </button>
        </div>

        {/* FILTER CONTROLS */}
        <div
          style={{
            marginTop: 16,
            background: 'white',
            border: '1px solid #e1e6e1',
            borderRadius: 14,
            padding: 16,
            display: 'flex',
            flexDirection: 'column',
            gap: 14,
          }}
        >
          {/* 1. ZAMANSAL FİLTRE */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11.5, fontWeight: 800, color: '#334155', marginBottom: 8 }}>
              <Calendar size={13} />
              <span>ZAMAN ARALIĞI FİLTRESİ</span>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {(
                [
                  { id: '24h', label: 'Son 24 Saat' },
                  { id: '7d', label: 'Son 1 Hafta' },
                  { id: '14d', label: 'Son 2 Hafta' },
                  { id: '30d', label: 'Son 1 Ay' },
                  { id: '90d', label: 'Son 3 Ay' },
                  { id: 'custom', label: 'Özel Tarih' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setTimeRange(opt.id)}
                  style={{
                    border: `1px solid ${timeRange === opt.id ? 'var(--ink)' : '#d7dfd9'}`,
                    background: timeRange === opt.id ? 'var(--ink)' : '#f8faf8',
                    color: timeRange === opt.id ? 'white' : '#3d4d44',
                    borderRadius: 9,
                    padding: '6px 12px',
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {timeRange === 'custom' && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 10 }}>
                <label style={{ fontSize: 11.5, fontWeight: 700, color: '#475569' }}>
                  Başlangıç Tarihi
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    style={{ width: '100%', padding: '7px 10px', borderRadius: 8, border: '1px solid #d5ddd7', marginTop: 4 }}
                  />
                </label>
                <label style={{ fontSize: 11.5, fontWeight: 700, color: '#475569' }}>
                  Bitiş Tarihi
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    style={{ width: '100%', padding: '7px 10px', borderRadius: 8, border: '1px solid #d5ddd7', marginTop: 4 }}
                  />
                </label>
              </div>
            )}
          </div>

          {/* 2. OLAY AKIŞI FİLTRESİ + LİMİT */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 12, alignItems: 'end', flexWrap: 'wrap' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11.5, fontWeight: 800, color: '#334155', marginBottom: 8 }}>
                <Filter size={13} />
                <span>OLAY AKIŞI FİLTRESİ</span>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {(
                  [
                    { id: 'all', label: 'Tüm Olaylar' },
                    { id: 'paywall', label: 'Paywall & Satın Alma' },
                    { id: 'errors', label: 'Sadece Hatalar' },
                    { id: 'core', label: 'Ürün Eylemleri' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setEventFilter(opt.id)}
                    style={{
                      border: `1px solid ${eventFilter === opt.id ? '#15803d' : '#d7dfd9'}`,
                      background: eventFilter === opt.id ? '#eaf6ec' : '#f8faf8',
                      color: eventFilter === opt.id ? '#15803d' : '#3d4d44',
                      borderRadius: 9,
                      padding: '5px 11px',
                      fontSize: 11.5,
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <label style={{ fontSize: 11.5, fontWeight: 700, color: '#475569' }}>
              Maks. Olay
              <select
                value={eventLimit}
                onChange={(e) => setEventLimit(Number(e.target.value))}
                style={{
                  display: 'block',
                  marginTop: 5,
                  padding: '6px 10px',
                  borderRadius: 8,
                  border: '1px solid #d5ddd7',
                  fontSize: 12,
                  fontWeight: 700,
                  background: 'white',
                }}
              >
                <option value={100}>100 olay</option>
                <option value={300}>300 olay</option>
                <option value={500}>500 olay</option>
                <option value={1000}>1000 olay</option>
              </select>
            </label>
          </div>

          {/* 3. BÖLÜM SEÇİMLERİ */}
          <div>
            <div style={{ fontSize: 11.5, fontWeight: 800, color: '#334155', marginBottom: 8 }}>
              DAHİL EDİLECEK BÖLÜMLER
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, fontSize: 12, fontWeight: 600, color: '#27352d' }}>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                <input type="checkbox" checked={includeSummary} onChange={(e) => setIncludeSummary(e.target.checked)} />
                <span>Özet & KPI (DAU/WAU/MAU)</span>
              </label>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={includePaywallOrPremium}
                  onChange={(e) => setIncludePaywallOrPremium(e.target.checked)}
                />
                <span>{app === 'kocum-benim' ? 'Premium, Paywall & Hata Kırılımı' : 'Paywall & Dönüşüm Hunisi'}</span>
              </label>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={includeScreensAndEvents}
                  onChange={(e) => setIncludeScreensAndEvents(e.target.checked)}
                />
                <span>Ekranlar, Günlük Trend & OS/Şehir</span>
              </label>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={includeEventStream}
                  onChange={(e) => setIncludeEventStream(e.target.checked)}
                />
                <span>Detaylı Olay Akışı</span>
              </label>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={includeUsersSummary}
                  onChange={(e) => setIncludeUsersSummary(e.target.checked)}
                />
                <span>Kullanıcı Özeti (Anonim/Güvenli)</span>
              </label>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap', borderTop: '1px solid #edf0ed', paddingTop: 12 }}>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: 12, fontWeight: 700, color: '#15803d', cursor: 'pointer' }}>
              <input type="checkbox" checked={withAiPrompt} onChange={(e) => setWithAiPrompt(e.target.checked)} />
              <span>AI Analiz Promptu ile birlikte kopyala (önerilen)</span>
            </label>

            <button
              type="button"
              className="primary compact"
              onClick={fetchExport}
              disabled={loading}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
            >
              <RefreshCw size={14} className={loading ? 'spin' : ''} />
              <span>{loading ? 'Hazırlanıyor…' : 'Filtreyi Uygula & JSON Oluştur'}</span>
            </button>
          </div>
        </div>

        {/* ERROR */}
        {error && (
          <div className="form-error" style={{ marginTop: 12 }}>
            {error}
          </div>
        )}

        {/* PREVIEW & COPY ACTIONS */}
        <div style={{ marginTop: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6, fontSize: 11.5, color: '#5c6b62' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 750 }}>
              <Code2 size={14} />
              <span>
                Önizleme · {eventStreamCount} olay · {sizeKb} KB · {finalCopyText.length.toLocaleString('tr-TR')} karakter
              </span>
            </span>
            <span>{withAiPrompt ? 'AI Prompt + JSON' : 'Saf JSON'}</span>
          </div>

          <textarea
            readOnly
            value={loading ? 'Seçili filtreye göre canlı veriler derleniyor…' : finalCopyText}
            rows={11}
            style={{
              width: '100%',
              fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
              fontSize: 11.5,
              lineHeight: 1.5,
              padding: 12,
              borderRadius: 12,
              border: '1px solid #d5ddd7',
              background: '#0f1b15',
              color: '#d8f3dc',
              resize: 'vertical',
            }}
          />

          <div style={{ display: 'flex', gap: 10, marginTop: 12, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="primary"
              onClick={handleCopy}
              disabled={loading || !finalCopyText}
              style={{ flex: 1, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 7 }}
            >
              {copied ? <Check size={16} /> : <Copy size={16} />}
              <span>{copied ? 'Panoya Kopyalandı! AI’a Yapıştırabilirsin' : 'JSON’ı Panoya Kopyala'}</span>
            </button>

            <button
              type="button"
              className="secondary"
              onClick={handleDownload}
              disabled={loading || !rawJson}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
            >
              <Download size={15} />
              <span>.json İndir</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
