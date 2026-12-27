import { useState, type FormEvent } from 'react';
import {
  ArrowRight,
  Globe,
  KeyRound,
  Mail,
  ShieldCheck,
  User,
} from 'lucide-react';
import heroShieldVisual from '../assets/images/hero_cyber_shield_1798375598801.jpg';
import type { ExtendedBoothStats } from './LiveDashboard';

interface WelcomeScreenProps {
  boothStats: ExtendedBoothStats;
  nameInput: string;
  nameError: string;
  onNameInputChange: (value: string) => void;
  onStart: (event: FormEvent) => void;
}

const STAGE_ITEMS = [
  {
    index: '01.',
    title: 'Oltalama E-posta Analizi',
    description:
      'Gönderici alan adını, aciliyet baskısını ve bağlantıların gerçek hedef URL’sini inceleyerek tuzakları yakala.',
    icon: Mail,
    iconStyle: 'bg-sky-50 text-sky-700 border-sky-200',
  },
  {
    index: '02.',
    title: 'Klon Web Sitesi Kontrolü',
    description:
      'Adres çubuğundaki karakter taklitlerini, alt alan adı hilelerini ve HTTPS kilit yanılgısını fark et.',
    icon: Globe,
    iconStyle: 'bg-amber-50 text-amber-700 border-amber-200',
  },
  {
    index: '03.',
    title: 'Parola Laboratuvarı ve Rozet',
    description:
      '12 senaryonun sonunda kendi deneme parolanın kırılma süresini anlık ölç ve kişisel farkındalık rozetini al.',
    icon: KeyRound,
    iconStyle: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
] as const;

const PREVIEW_CLUES = [
  {
    label: 'E-posta',
    sample: 'destek@hizlikargo-teslimat.xyz',
    verdict: 'Şüpheli alan adı',
    tone: 'text-rose-300',
  },
  {
    label: 'Klon Site',
    sample: 'https://guvenb4nk.com/giris',
    verdict: 'Harf taklidi',
    tone: 'text-amber-300',
  },
  {
    label: 'Parola',
    sample: 'Mavi#Kaktus-74!Bulut',
    verdict: 'Güçlü entropi',
    tone: 'text-emerald-300',
  },
] as const;

export function WelcomeScreen({
  boothStats,
  nameInput,
  nameError,
  onNameInputChange,
  onStart,
}: WelcomeScreenProps) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <section
      aria-labelledby="welcome-hero-heading"
      className="space-y-6"
    >
      {/* Main Architectural Split Hero */}
      <div className="relative overflow-hidden rounded-2xl bg-[#091326] text-slate-100 border border-slate-800 shadow-lg">
        {/* Subtle Technical Blueprint Grid Background */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-25"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(56, 189, 248, 0.14) 1px, transparent 1px), linear-gradient(to bottom, rgba(56, 189, 248, 0.14) 1px, transparent 1px)',
            backgroundSize: '36px 36px',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 rounded-full bg-sky-500/15 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 right-1/3 w-80 h-80 rounded-full bg-emerald-500/10 blur-3xl"
        />

        <div className="relative grid grid-cols-1 lg:grid-cols-12 items-stretch">
          {/* Left Zone: Purpose + Name/Nickname Launch Form */}
          <div className="lg:col-span-7 p-7 sm:p-10 lg:p-12 flex flex-col justify-between gap-8">
            <div className="space-y-4">
              <p className="text-sm font-semibold text-sky-400 tracking-wide">
                Bilim Fuarı Etkileşimli Siber Güvenlik Atölyesi
              </p>

              <h1
                id="welcome-hero-heading"
                className="text-3xl sm:text-4xl lg:text-[42px] font-bold text-white tracking-tight leading-[1.14] [text-wrap:balance] max-w-xl"
              >
                Dijital Tuzakları Gerçek Hayattan Önce Burada Yakala
              </h1>

              <p className="text-base text-slate-300 leading-relaxed max-w-xl">
                <strong className="text-white font-semibold">Siber Kalkan</strong>, günlük hayatta
                karşılaşabileceğin oltalama (phishing) e-postalarını, klonlanmış sahte web
                sitelerini ve zayıf parolaları ayırt etme becerini geliştiren etkileşimli bir eğitim
                simülasyonudur. Hiçbir gerçek hesabını riske atmadan 12 kısa senaryoda reflekslerini
                test et.
              </p>
            </div>

            {/* Participant Name / Nickname Form */}
            <form
              onSubmit={onStart}
              noValidate
              className="rounded-xl bg-slate-900/75 border border-slate-700/80 p-5 sm:p-6 space-y-3.5 backdrop-blur-xs"
            >
              <label
                htmlFor="preview-participant-name"
                className="block text-sm font-semibold text-slate-100"
              >
                Adın veya Takma Adın (Nickname)
              </label>

              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <User
                    className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="preview-participant-name"
                    type="text"
                    value={nameInput}
                    maxLength={28}
                    autoComplete="off"
                    spellCheck={false}
                    placeholder="Örn: Deniz veya SiberTilki"
                    onChange={(e) => onNameInputChange(e.target.value)}
                    className={`w-full pl-10 pr-4 py-3.5 text-base font-medium rounded-xl border-2 transition-colors focus:outline-none ${
                      nameError
                        ? 'bg-red-50 border-red-400 text-slate-900 placeholder:text-slate-500'
                        : 'bg-white border-white/80 text-slate-900 placeholder:text-slate-400 focus:border-sky-400'
                    }`}
                  />
                </div>

                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 text-base font-bold text-slate-950 bg-sky-400 rounded-xl hover:bg-sky-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300"
                >
                  <span>Simülasyona Başla</span>
                  <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                </button>
              </div>

              <p className="text-xs text-slate-400">
                Gerçek adını paylaşmak zorunda değilsin; fuar standında dilediğin bir takma adla
                katılabilirsin.
              </p>

              {nameError && (
                <p role="alert" className="text-sm font-semibold text-rose-300">
                  {nameError}
                </p>
              )}
            </form>

            {/* Unboxed Live Booth Metrics Strip */}
            <div className="pt-5 border-t border-slate-800/90 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs sm:text-sm text-slate-300 tabular-nums">
              <span className="font-semibold text-white">Canlı Stant Verisi</span>
              <span className="text-slate-600" aria-hidden="true">·</span>
              <span>
                <strong className="font-mono text-sky-300">{boothStats.totalParticipants}</strong>{' '}
                katılımcı
              </span>
              <span className="text-slate-600" aria-hidden="true">·</span>
              <span>
                Ortalama:{' '}
                <strong className="font-mono text-emerald-300">{boothStats.averageScore}</strong> /
                100
              </span>
              <span className="text-slate-600" aria-hidden="true">·</span>
              <span>12 Senaryo</span>
              <span className="text-slate-600" aria-hidden="true">·</span>
              <span>~4 Dakika</span>
            </div>
          </div>

          {/* Right Zone: High-Impact Thematic Illustration + Sample Inspection Feed */}
          <div className="lg:col-span-5 relative min-h-[340px] lg:min-h-full bg-[#060d1c] border-t lg:border-t-0 lg:border-l border-slate-800/80 flex flex-col justify-end overflow-hidden">
            {!imgFailed ? (
              <img
                src={heroShieldVisual}
                alt="Siber Kalkan güvenlik kalkanı, e-posta, tarayıcı kilidi ve şifreleme anahtarı teknik illüstrasyonu"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="absolute inset-0 w-full h-full object-cover object-center"
              />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-[#0c1b36] via-[#091326] to-[#060d1c]">
                <ShieldCheck className="w-28 h-28 text-sky-400/70" aria-hidden="true" />
              </div>
            )}

            {/* Measured Contrast Scrim for Overlaid Educational Preview */}
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#060d1c] via-[#060d1c]/70 to-[#060d1c]/15"
            />

            <div className="relative z-10 p-6 sm:p-7 space-y-3">
              <div className="text-xs font-semibold text-sky-300 tracking-wide">
                Simülasyonda Karşılaşacağın Örnek İpuçları
              </div>

              <div className="space-y-2">
                {PREVIEW_CLUES.map((item) => (
                  <div
                    key={item.label}
                    className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg bg-slate-950/80 border border-slate-700/70 backdrop-blur-xs"
                  >
                    <div className="min-w-0">
                      <div className="text-[11px] font-medium text-slate-400">{item.label}</div>
                      <div className="font-mono text-xs text-slate-100 truncate">{item.sample}</div>
                    </div>
                    <span className={`text-xs font-semibold whitespace-nowrap shrink-0 ${item.tone}`}>
                      {item.verdict}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Full-Width 3-Column Learning Stages Row */}
      <div
        aria-label="Atölye aşamaları"
        className="grid grid-cols-1 md:grid-cols-3 gap-5"
      >
        {STAGE_ITEMS.map((stage) => {
          const Icon = stage.icon;
          return (
            <div
              key={stage.index}
              className="bg-white border border-slate-200 rounded-xl p-6 space-y-3"
            >
              <div className="flex items-center justify-between gap-3">
                <span className="font-mono text-sm font-semibold text-slate-400 tabular-nums">
                  {stage.index}
                </span>
                <div
                  className={`w-9 h-9 rounded-lg border flex items-center justify-center ${stage.iconStyle}`}
                >
                  <Icon className="w-4 h-4" aria-hidden="true" />
                </div>
              </div>
              <h2 className="text-base font-bold text-slate-900">{stage.title}</h2>
              <p className="text-sm text-slate-600 leading-relaxed">{stage.description}</p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
