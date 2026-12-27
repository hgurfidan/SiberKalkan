import { ShieldCheck } from 'lucide-react';
import type { Scenario } from '../types';

export interface ScenarioStatRecord {
  attempts: number;
  mistakes: number;
}

export interface ExtendedBoothStats {
  totalParticipants: number;
  totalScoreSum: number;
  averageScore: number;
  badges: {
    'Siber Dedektif': number;
    'Dikkatli Kullanıcı': number;
    'Siber Çaylak': number;
  };
  scenarioStats: Record<number, ScenarioStatRecord>;
}

interface LiveDashboardProps {
  stats: ExtendedBoothStats;
  scenarios: Scenario[];
}

const SHORT_CAT: Record<string, string> = {
  email: 'E-posta',
  website: 'Sahte Site',
  password: 'Parola',
};

export function LiveDashboard({ stats, scenarios }: LiveDashboardProps) {
  const detective = stats.badges['Siber Dedektif'] || 0;
  const careful = stats.badges['Dikkatli Kullanıcı'] || 0;
  const rookie = stats.badges['Siber Çaylak'] || 0;
  const badgeTotal = detective + careful + rookie;

  const badgeRows = [
    {
      label: 'Siber Dedektif (80–100)',
      count: detective,
      pct: badgeTotal > 0 ? Math.round((detective / badgeTotal) * 100) : 0,
      textClass: 'text-emerald-400',
      barClass: 'bg-emerald-500',
    },
    {
      label: 'Dikkatli Kullanıcı (50–79)',
      count: careful,
      pct: badgeTotal > 0 ? Math.round((careful / badgeTotal) * 100) : 0,
      textClass: 'text-sky-400',
      barClass: 'bg-sky-400',
    },
    {
      label: 'Siber Çaylak (0–49)',
      count: rookie,
      pct: badgeTotal > 0 ? Math.round((rookie / badgeTotal) * 100) : 0,
      textClass: 'text-amber-400',
      barClass: 'bg-amber-400',
    },
  ];

  const topTraps = scenarios
    .map((sc) => {
      const rec = stats.scenarioStats[sc.id];
      const attempts = rec?.attempts || 0;
      const mistakes = rec?.mistakes || 0;
      if (attempts <= 0) return null;
      return {
        id: sc.id,
        title: sc.title,
        categoryLabel: SHORT_CAT[sc.category] || sc.category,
        attempts,
        mistakes,
        rate: Math.round((mistakes / attempts) * 100),
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null)
    .sort((a, b) => b.rate - a.rate || b.mistakes - a.mistakes || b.attempts - a.attempts)
    .slice(0, 3);

  return (
    <section className="rounded-2xl bg-[#060B16] text-slate-50 border border-slate-800 p-6 sm:p-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <ShieldCheck className="w-7 h-7 text-sky-400 shrink-0" aria-hidden="true" />
          <h1 className="text-lg sm:text-2xl font-extrabold tracking-wide">
            SİBER KALKAN — CANLI FUAR İSTATİSTİKLERİ
          </h1>
        </div>
        <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/40 font-mono text-xs sm:text-sm font-bold text-emerald-400">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" aria-hidden="true" />
          <span>CANLI</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Sol Üst: Büyük Sayısal Kartlar */}
        <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 flex flex-col justify-between gap-3">
            <span className="text-sm font-semibold text-slate-300">Toplam Katılımcı</span>
            <strong className="font-mono tabular-nums text-5xl font-extrabold text-white">
              {stats.totalParticipants}
            </strong>
            <span className="text-xs text-slate-400">Simülasyonu tamamlayan ziyaretçi</span>
          </div>

          <div className="bg-gradient-to-br from-slate-900 to-sky-950/70 border border-sky-900/70 rounded-xl p-6 flex flex-col justify-between gap-3">
            <span className="text-sm font-semibold text-slate-300">
              Ortalama Farkındalık Puanı
            </span>
            <strong className="font-mono tabular-nums text-5xl font-extrabold text-sky-400">
              %{Math.round(stats.averageScore)}
            </strong>
            <span className="text-xs text-slate-400">100 puan üzerinden stant ortalaması</span>
          </div>
        </div>

        {/* Sağ Üst: Rozet Dağılımı */}
        <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-4">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="text-lg font-bold text-white">Rozet Dağılımı</h2>
            <span className="text-xs text-slate-400">
              {badgeTotal > 0 ? `Toplam ${badgeTotal} unvan verildi` : 'İlk ziyaretçi bekleniyor...'}
            </span>
          </div>

          <div className="space-y-4">
            {badgeRows.map((row) => (
              <div key={row.label} className="space-y-1.5">
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span className={`font-bold ${row.textClass}`}>{row.label}</span>
                  <strong className="font-mono tabular-nums text-slate-300">
                    {row.count} kişi (%{row.pct})
                  </strong>
                </div>
                <div className="w-full h-3.5 bg-slate-800 border border-slate-700 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${row.barClass}`}
                    style={{ width: `${row.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Alt Geniş Blok: En Çok Düşülen 3 Tuzak */}
        <div className="lg:col-span-12 bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-4">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="text-lg font-bold text-white">En Çok Düşülen İlk 3 Tuzak</h2>
            <span className="text-xs text-slate-400">Hata oranına göre canlı sıralama</span>
          </div>

          {topTraps.length === 0 ? (
            <div className="py-10 px-6 text-center text-slate-400 border border-dashed border-slate-700 rounded-xl text-base">
              İlk ziyaretçi bekleniyor... Simülasyonda sorular yanıtlandıkça en çok yanılınan 3 tuzak burada canlı olarak sıralanacaktır.
            </div>
          ) : (
            <div className="space-y-3.5">
              {topTraps.map((trap, idx) => (
                <div
                  key={trap.id}
                  className="bg-slate-800/75 border border-slate-700 rounded-xl p-4 space-y-2.5"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-3">
                    <div className="flex items-baseline gap-2.5 min-w-0">
                      <span className="font-mono font-extrabold text-red-400">#{idx + 1}</span>
                      <span className="font-bold text-white truncate">{trap.title}</span>
                      <span className="text-xs font-semibold text-slate-400 shrink-0">
                        · {trap.categoryLabel}
                      </span>
                    </div>
                    <div className="flex items-baseline gap-3 font-mono tabular-nums shrink-0">
                      <span className="text-xs text-slate-400">{trap.attempts} deneme</span>
                      <strong className="text-base font-extrabold text-red-400">
                        %{trap.rate} Yanılma Oranı
                      </strong>
                    </div>
                  </div>
                  <div className="w-full h-3 bg-red-500/15 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-red-600 to-red-500 transition-all duration-300"
                      style={{ width: `${trap.rate}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
