import { useState, useEffect } from 'react';
import {
  Mail,
  ExternalLink,
  Lock,
  Unlock,
  Globe,
  KeyRound,
  Eye,
  EyeOff,
  AlertTriangle,
  Check,
  X,
} from 'lucide-react';
import type { Scenario } from '../types';

interface ScenarioStageProps {
  scenario: Scenario;
}

export function ScenarioStage({ scenario }: ScenarioStageProps) {
  const [inspectingLink, setInspectingLink] = useState(false);
  const [showPassword, setShowPassword] = useState(true);

  useEffect(() => {
    setInspectingLink(false);
    setShowPassword(true);
  }, [scenario.id]);

  if (scenario.category === 'email') {
    const { sender, subject, body, link_text, actual_url } = scenario.content;

    return (
      <section
        aria-label="E-posta inceleme alanı"
        className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col"
      >
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 text-sm font-medium text-slate-700">
            <Mail className="w-4 h-4 text-sky-600 shrink-0" aria-hidden="true" />
            <span>Gelen Kutusu İnceleyici</span>
          </div>
          <span className="text-xs text-slate-500 font-mono">
            Bağlantıya tıklamadan önce hedef adresi kontrol et
          </span>
        </div>

        <div className="p-6 space-y-5 flex-1">
          <dl className="space-y-3 pb-5 border-b border-slate-200 text-sm">
            <div className="grid grid-cols-1 sm:grid-cols-[96px_1fr] gap-1 sm:gap-4 items-baseline">
              <dt className="text-slate-500 font-medium">Kimden</dt>
              <dd className="font-mono text-slate-900 break-all bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200">
                {sender}
              </dd>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-[96px_1fr] gap-1 sm:gap-4 items-baseline">
              <dt className="text-slate-500 font-medium">Konu</dt>
              <dd className="text-base font-semibold text-slate-900">
                {subject}
              </dd>
            </div>
          </dl>

          <div className="text-[15px] leading-relaxed text-slate-700 whitespace-pre-line">
            {body}
          </div>

          <div className="pt-2 space-y-3">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onMouseEnter={() => setInspectingLink(true)}
                onFocus={() => setInspectingLink(true)}
                onClick={() => setInspectingLink((prev) => !prev)}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-sky-700 bg-sky-50 border border-sky-200 rounded-lg hover:bg-sky-100 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 cursor-pointer"
              >
                <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{link_text}</span>
              </button>
              <button
                type="button"
                onClick={() => setInspectingLink((prev) => !prev)}
                className="text-xs font-medium text-slate-600 hover:text-slate-900 underline underline-offset-4 cursor-pointer py-2 px-1"
              >
                {inspectingLink ? 'Hedef URL önizlemesini gizle' : 'Gerçek hedef URL adresini incele'}
              </button>
            </div>

            <div
              className={`rounded-lg border px-4 py-3 transition-opacity duration-150 ${
                inspectingLink
                  ? 'bg-slate-900 border-slate-800 text-slate-100 opacity-100'
                  : 'bg-slate-50 border-slate-200 text-slate-500'
              }`}
            >
              <div className="text-xs font-medium mb-1">
                {inspectingLink
                  ? 'Gerçek Hedef Adres (URL Önizleme)'
                  : 'Bağlantının üzerine gelerek veya düğmeye tıklayarak gerçek hedef URL adresini gör'}
              </div>
              {inspectingLink && (
                <div className="font-mono text-sm break-all text-sky-300">
                  {actual_url}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (scenario.category === 'website') {
    const { url, has_https, page_title, description } = scenario.content;

    return (
      <section
        aria-label="Web sitesi inceleme alanı"
        className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col"
      >
        <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 space-y-3">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-sm font-medium text-slate-700 min-w-0">
              <Globe className="w-4 h-4 text-sky-600 shrink-0" aria-hidden="true" />
              <span className="truncate">{page_title}</span>
            </div>
            <span className="text-xs text-slate-500 whitespace-nowrap shrink-0">
              Tarayıcı Adres Çubuğu
            </span>
          </div>

          <div className="flex items-center gap-3 bg-white border border-slate-300 rounded-lg px-3.5 py-2.5">
            {has_https ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 shrink-0">
                <Lock className="w-4 h-4" aria-hidden="true" />
                <span>HTTPS</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700 shrink-0">
                <Unlock className="w-4 h-4" aria-hidden="true" />
                <span>Güvenli Değil</span>
              </span>
            )}
            <span className="text-slate-300 select-none" aria-hidden="true">|</span>
            <code className="font-mono text-sm text-slate-900 break-all">
              {url}
            </code>
          </div>
        </div>

        <div className="p-6 space-y-6 flex-1">
          <div className="space-y-2">
            <div className="text-xs font-medium text-slate-500">
              Sayfa Başlığı
            </div>
            <h2 className="text-xl font-bold text-slate-900 tracking-tight">
              {page_title}
            </h2>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-medium text-slate-500">
              Arayüz ve Davranış Gözlemi
            </div>
            <p className="text-[15px] leading-relaxed text-slate-700">
              {description}
            </p>
          </div>

          <div className="pt-4 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div className="p-4 bg-slate-50 rounded-lg border border-slate-200">
              <div className="text-xs text-slate-500 mb-1">Bağlantı Protokolü</div>
              <div className="font-semibold text-slate-900 flex items-center gap-2">
                {has_https ? (
                  <>
                    <Lock className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
                    <span>HTTPS (Şifreli İletim)</span>
                  </>
                ) : (
                  <>
                    <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" aria-hidden="true" />
                    <span>HTTP (Şifresiz İletim)</span>
                  </>
                )}
              </div>
            </div>
            <div className="p-4 bg-slate-50 rounded-lg border border-slate-200">
              <div className="text-xs text-slate-500 mb-1">Kritik Hatırlatma</div>
              <div className="text-slate-700 text-xs leading-relaxed">
                HTTPS yalnızca verinin şifreli taşındığını gösterir; alan adının resmi olduğunu tek başına kanıtlamaz.
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  // Password scenario
  const { sample_password, context } = scenario.content;
  const hasUpper = /[A-ZÇĞİÖŞÜ]/.test(sample_password);
  const hasLower = /[a-zçğıöşü]/.test(sample_password);
  const hasDigit = /\d/.test(sample_password);
  const hasSymbol = /[^A-Za-z0-9ÇĞİÖŞÜçğıöşü]/.test(sample_password);
  const charLength = sample_password.length;

  const checks = [
    { label: `Uzunluk: ${charLength} karakter`, ok: charLength >= 12 },
    { label: 'Büyük harf içeriyor', ok: hasUpper },
    { label: 'Küçük harf içeriyor', ok: hasLower },
    { label: 'Rakam içeriyor', ok: hasDigit },
    { label: 'Özel sembol içeriyor', ok: hasSymbol },
  ];

  return (
    <section
      aria-label="Parola değerlendirme alanı"
      className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col"
    >
      <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5 text-sm font-medium text-slate-700">
          <KeyRound className="w-4 h-4 text-sky-600 shrink-0" aria-hidden="true" />
          <span>Parola Yapısı İnceleyici</span>
        </div>
        <span className="text-xs text-slate-500 font-mono tabular-nums">
          {charLength} karakter
        </span>
      </div>

      <div className="p-6 space-y-6 flex-1">
        <div className="space-y-2">
          <div className="text-xs font-medium text-slate-500">Örnek Parola</div>
          <div className="flex items-center justify-between gap-4 bg-slate-900 text-white px-5 py-4 rounded-lg">
            <code className="font-mono text-xl sm:text-2xl tracking-wider break-all">
              {showPassword ? sample_password : '•'.repeat(charLength)}
            </code>
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Parolayı gizle' : 'Parolayı göster'}
              className="p-2 text-slate-300 hover:text-white rounded-md hover:bg-slate-800 transition-colors shrink-0 cursor-pointer"
            >
              {showPassword ? (
                <EyeOff className="w-5 h-5" aria-hidden="true" />
              ) : (
                <Eye className="w-5 h-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        <div className="space-y-2">
          <div className="text-xs font-medium text-slate-500">Kullanım Bağlamı</div>
          <p className="text-[15px] leading-relaxed text-slate-700">
            {context}
          </p>
        </div>

        <div className="pt-4 border-t border-slate-200 space-y-3">
          <div className="text-xs font-medium text-slate-500">
            Biçimsel Özellikler (Not: Tek başına biçim güvenli olmayı garanti etmez; tahmin edilebilirliği de değerlendir)
          </div>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-sm">
            {checks.map((item) => (
              <li
                key={item.label}
                className="flex items-center gap-2.5 px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
              >
                {item.ok ? (
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
                ) : (
                  <X className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
                )}
                <span>{item.label}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
