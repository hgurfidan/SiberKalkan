import { useMemo, useState } from 'react';
import { ArrowRight, Check, Eye, EyeOff, X } from 'lucide-react';

interface PasswordLabProps {
  onFinish: () => void;
}

const COMMON_PATTERNS = ['1234', 'qwerty', 'asdf', 'password', 'parola', 'sifre', 'admin', '0000', '1111'];

function estimateCrackTime(password: string, hasCommonPattern: boolean): string {
  if (!password) return '—';
  let charset = 0;
  if (/[a-zçğıöşü]/.test(password)) charset += 26;
  if (/[A-ZÇĞİÖŞÜ]/.test(password)) charset += 26;
  if (/\d/.test(password)) charset += 10;
  if (/[^A-Za-z0-9ÇĞİÖŞÜçğıöşü]/.test(password)) charset += 32;
  if (charset === 0) charset = 26;

  const effectiveLength = hasCommonPattern ? Math.max(4, password.length - 4) : password.length;
  const combinations = Math.pow(charset, effectiveLength);
  // Assume fast offline cracking (~10^10 guesses/sec)
  const seconds = combinations / 1e10;

  if (seconds < 1) return '1 saniyeden kısa';
  if (seconds < 60) return `${Math.round(seconds)} saniye`;
  if (seconds < 3600) return `${Math.round(seconds / 60)} dakika`;
  if (seconds < 86400) return `${Math.round(seconds / 3600)} saat`;
  if (seconds < 86400 * 365) return `${Math.round(seconds / 86400)} gün`;
  const years = seconds / (86400 * 365);
  if (years < 1000) return `${Math.round(years)} yıl`;
  if (years < 1e6) return `${Math.round(years / 1000)} bin yıl`;
  return 'Yüzyıllar+';
}

export function PasswordLab({ onFinish }: PasswordLabProps) {
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(true);

  const analysis = useMemo(() => {
    const lengthOk = password.length >= 12;
    const upperOk = /[A-ZÇĞİÖŞÜ]/.test(password);
    const lowerOk = /[a-zçğıöşü]/.test(password);
    const digitOk = /\d/.test(password);
    const symbolOk = /[^A-Za-z0-9ÇĞİÖŞÜçğıöşü]/.test(password);
    const lowerVal = password.toLowerCase();
    const hasPattern = COMMON_PATTERNS.some((p) => lowerVal.includes(p));
    const patternOk = password.length > 0 && !hasPattern;

    const rules = [
      { label: 'En az 12 karakter uzunluk', ok: lengthOk },
      { label: 'En az bir büyük harf (A-Z)', ok: upperOk },
      { label: 'En az bir küçük harf (a-z)', ok: lowerOk },
      { label: 'En az bir rakam (0-9)', ok: digitOk },
      { label: 'En az bir özel sembol (!@#$% vb.)', ok: symbolOk },
      { label: 'Yaygın desen içermemesi (1234, qwerty vb.)', ok: patternOk },
    ];

    let score = 0;
    if (password.length >= 8) score += 1;
    if (lengthOk) score += 2;
    if (upperOk) score += 1;
    if (lowerOk) score += 1;
    if (digitOk) score += 1;
    if (symbolOk) score += 2;
    if (hasPattern) score = Math.max(1, score - 3);

    let level: 'empty' | 'weak' | 'medium' | 'strong' = 'empty';
    let label = 'Henüz girilmedi';
    let percent = 0;

    if (password.length > 0) {
      if (score <= 3) {
        level = 'weak';
        label = 'Zayıf';
        percent = 30;
      } else if (score <= 6) {
        level = 'medium';
        label = 'Orta';
        percent = 65;
      } else {
        level = 'strong';
        label = 'Güçlü';
        percent = 100;
      }
    }

    const tips: string[] = [];
    if (!password) {
      tips.push('Analizi görmek için yukarıya bir deneme parolası yaz.');
    } else {
      if (!lengthOk) tips.push('Parolanı en az 12 karaktere çıkar (3 ilgisiz kelime birleştirmek harika bir yöntemdir).');
      if (!upperOk) tips.push('En az bir büyük harf ekle.');
      if (!lowerOk) tips.push('En az bir küçük harf ekle.');
      if (!digitOk) tips.push('Tahmin edilmesi zor rastgele rakamlar ekle (doğum yılı yerine).');
      if (!symbolOk) tips.push('#, !, -, ? gibi özel semboller ekle.');
      if (hasPattern) tips.push('Klavye dizilimi (qwerty, 1234) veya yaygın sözcük kalıplarını çıkar.');
      if (tips.length === 0) {
        tips.push('Harika! Bu parola uzun, çeşitli ve kaba kuvvet saldırılarına karşı çok dayanıklı.');
      }
    }

    return {
      rules,
      level,
      label,
      percent,
      crackTime: estimateCrackTime(password, hasPattern),
      tips,
    };
  }, [password]);

  const barColor =
    analysis.level === 'strong'
      ? 'bg-emerald-600'
      : analysis.level === 'medium'
      ? 'bg-amber-500'
      : 'bg-red-600';

  const labelColor =
    analysis.level === 'strong'
      ? 'text-emerald-700'
      : analysis.level === 'medium'
      ? 'text-amber-700'
      : analysis.level === 'weak'
      ? 'text-red-700'
      : 'text-slate-600';

  return (
    <section className="max-w-4xl mx-auto bg-white border border-slate-200 rounded-xl p-8 space-y-6">
      <div className="space-y-1.5">
        <div className="text-xs font-semibold text-sky-700">Uygulamalı Mini Deney</div>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
          Etkileşimli Parola Laboratuvarı
        </h1>
        <p className="text-sm sm:text-base text-slate-600 max-w-2xl">
          Raporunu görmeden önce kendi deneme parolanı yaz. Yazdığın metin hiçbir yere kaydedilmez;
          güç düzeyi, eksikler ve tahmini kırılma süresi tarayıcıda anlık hesaplanır.
        </p>
      </div>

      <div className="space-y-2">
        <label htmlFor="preview-lab-input" className="text-xs font-semibold text-slate-600 block">
          Deneme Parolanı Yaz
        </label>
        <div className="flex items-center gap-2.5">
          <input
            id="preview-lab-input"
            type={visible ? 'text' : 'password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Örn: Mavi#Kaktus-74!Bulut"
            autoComplete="off"
            spellCheck={false}
            className="flex-1 min-h-13 px-4 py-3 font-mono text-lg bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:border-sky-600 focus:bg-white"
          />
          <button
            type="button"
            onClick={() => setVisible((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-4 py-3 text-sm font-medium text-slate-700 bg-slate-50 border border-slate-300 rounded-lg hover:bg-slate-100 cursor-pointer whitespace-nowrap"
          >
            {visible ? <EyeOff className="w-4 h-4" aria-hidden="true" /> : <Eye className="w-4 h-4" aria-hidden="true" />}
            <span>{visible ? 'Gizle' : 'Göster'}</span>
          </button>
        </div>
      </div>

      <div className="p-5 bg-slate-50 border border-slate-200 rounded-lg space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
          <div>
            <span className="text-slate-500 mr-2">Parola Gücü:</span>
            <strong className={`font-semibold ${labelColor}`}>{analysis.label}</strong>
          </div>
          <div>
            <span className="text-slate-500 mr-2">Tahmini Kırılma Süresi:</span>
            <strong className="font-mono text-slate-900 tabular-nums">{analysis.crackTime}</strong>
          </div>
        </div>
        <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-200 ${barColor}`}
            style={{ width: `${analysis.percent}%` }}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="p-5 bg-slate-50 border border-slate-200 rounded-lg space-y-3">
          <h2 className="text-sm font-semibold text-slate-900">Güvenlik Kriterleri</h2>
          <ul className="space-y-2 text-sm">
            {analysis.rules.map((rule) => (
              <li
                key={rule.label}
                className={`flex items-center gap-2 ${
                  rule.ok ? 'text-emerald-800 font-medium' : 'text-slate-600'
                }`}
              >
                {rule.ok ? (
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
                ) : (
                  <X className="w-4 h-4 text-red-500 shrink-0" aria-hidden="true" />
                )}
                <span>{rule.label}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="p-5 bg-slate-50 border border-slate-200 rounded-lg space-y-3">
          <h2 className="text-sm font-semibold text-slate-900">Anlık İyileştirme Önerileri</h2>
          <ul className="space-y-2 text-sm text-slate-700">
            {analysis.tips.map((tip) => (
              <li key={tip} className="p-2.5 bg-white border border-slate-200 rounded-md">
                {tip}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="flex justify-end pt-2">
        <button
          type="button"
          onClick={onFinish}
          className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
        >
          <span>Raporumu Gör</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
