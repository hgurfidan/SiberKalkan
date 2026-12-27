import { useState } from 'react';
import { Copy, Check, Download } from 'lucide-react';
import appPyRaw from '../../app.py?raw';
import indexHtmlRaw from '../../templates/index.html?raw';
import styleCssRaw from '../../static/css/style.css?raw';
import appJsRaw from '../../static/js/app.js?raw';
import dashboardHtmlRaw from '../../templates/dashboard.html?raw';
import dashboardCssRaw from '../../static/css/dashboard.css?raw';
import dashboardJsRaw from '../../static/js/dashboard.js?raw';
import type { Scenario } from '../types';

interface JsonViewerProps {
  scenarios: Scenario[];
}

type FileView =
  | 'dashHtml'
  | 'dashCss'
  | 'dashJs'
  | 'backend'
  | 'html'
  | 'css'
  | 'js'
  | 'scenarios';

export function JsonViewer({ scenarios }: JsonViewerProps) {
  const [activeFile, setActiveFile] = useState<FileView>('dashHtml');
  const [copied, setCopied] = useState(false);

  const formattedJson = JSON.stringify(scenarios, null, 2);

  const fileMap: Record<
    FileView,
    { label: string; title: string; subtitle: string; filename: string; mime: string; content: string }
  > = {
    dashHtml: {
      label: 'templates/dashboard.html',
      title: 'Canlı Pano Şablonu: templates/dashboard.html',
      subtitle: '100vh TV / Büyük Ekran Kiosk · 4 ana blok · İnternetsiz çalışır',
      filename: 'dashboard.html',
      mime: 'text/html;charset=utf-8',
      content: dashboardHtmlRaw,
    },
    dashCss: {
      label: 'static/css/dashboard.css',
      title: 'Canlı Pano Stilleri: static/css/dashboard.css',
      subtitle: 'Yüksek kontrastlı koyu tema · 2-3 metreden okunabilir · Kaydırmasız 100vh düzen',
      filename: 'dashboard.css',
      mime: 'text/css;charset=utf-8',
      content: dashboardCssRaw,
    },
    dashJs: {
      label: 'static/js/dashboard.js',
      title: 'Canlı Pano İstemcisi: static/js/dashboard.js',
      subtitle: '5 saniyede bir /api/dashboard-stats canlı yenileme · Boş durum mesajı',
      filename: 'dashboard.js',
      mime: 'application/javascript;charset=utf-8',
      content: dashboardJsRaw,
    },
    backend: {
      label: 'app.py',
      title: 'Flask Backend: app.py',
      subtitle: 'Rotalar: /, /dashboard, /api/scenarios, /api/check, /api/complete, /api/stats, /api/dashboard-stats',
      filename: 'app.py',
      mime: 'text/x-python;charset=utf-8',
      content: appPyRaw,
    },
    html: {
      label: 'templates/index.html',
      title: 'Kiosk Arayüz Şablonu: templates/index.html',
      subtitle: '4 ekranlı fuar stant yapısı · Panik Modu & Hacklendiniz Overlay dahil',
      filename: 'index.html',
      mime: 'text/html;charset=utf-8',
      content: indexHtmlRaw,
    },
    css: {
      label: 'static/css/style.css',
      title: 'Kiosk Stilleri: static/css/style.css',
      subtitle: 'Saf CSS · Kart çevirme, Panik Modu ve Glitch animasyonları dahil',
      filename: 'style.css',
      mime: 'text/css;charset=utf-8',
      content: styleCssRaw,
    },
    js: {
      label: 'static/js/app.js',
      title: 'İstemci Mantığı: static/js/app.js',
      subtitle: 'Fetch API · Hover URL · Sesli geri bildirim · Panik Modu · Parola Laboratuvarı',
      filename: 'app.js',
      mime: 'application/javascript;charset=utf-8',
      content: appJsRaw,
    },
    scenarios: {
      label: 'data/scenarios.json',
      title: 'Veri Seti: data/scenarios.json',
      subtitle: `Toplam ${scenarios.length} senaryo · E-posta: 5 · Web Sitesi: 4 · Parola: 3`,
      filename: 'scenarios.json',
      mime: 'application/json;charset=utf-8',
      content: formattedJson,
    },
  };

  const current = fileMap[activeFile];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(current.content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleDownload = () => {
    const blob = new Blob([current.content], { type: current.mime });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = current.filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const orderedKeys: FileView[] = [
    'dashHtml',
    'dashCss',
    'dashJs',
    'backend',
    'html',
    'css',
    'js',
    'scenarios',
  ];

  return (
    <section className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-slate-200">
        <div className="space-y-2.5">
          <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {orderedKeys.map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setActiveFile(key);
                  setCopied(false);
                }}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  activeFile === key
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {fileMap[key].label}
              </button>
            ))}
          </div>

          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            {current.title}
          </h1>

          <p className="text-sm text-slate-600">{current.subtitle}</p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                <span>Kopyalandı</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4 text-slate-600" aria-hidden="true" />
                <span>Kopyala</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-sky-600 rounded-lg hover:bg-sky-700 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>{current.filename} İndir</span>
          </button>
        </div>
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
        <pre className="p-6 text-xs sm:text-sm font-mono text-slate-100 overflow-x-auto leading-relaxed max-h-[68vh]">
          <code>{current.content}</code>
        </pre>
      </div>
    </section>
  );
}
