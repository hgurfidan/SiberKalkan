import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  ShieldCheck,
  ShieldAlert,
  Lightbulb,
  ArrowRight,
  RotateCcw,
  CheckCircle2,
  XCircle,
  Volume2,
  VolumeX,
} from 'lucide-react';
import rawScenarios from '../data/scenarios.json';
import { CATEGORY_LABELS, type Scenario, type ScenarioCategory } from './types';
import { ScenarioStage } from './components/ScenarioStage';
import { JsonViewer } from './components/JsonViewer';
import { PasswordLab } from './components/PasswordLab';
import { LiveDashboard, type ExtendedBoothStats } from './components/LiveDashboard';
import { WelcomeScreen } from './components/WelcomeScreen';
import { playAnswerFeedback } from './utils/sound';

type ActiveTab = 'all' | ScenarioCategory | 'lab' | 'dashboard' | 'json';

const SCENARIOS = rawScenarios as Scenario[];
const BOOTH_STATS_KEY = 'siber_kalkan_booth_stats_v2';

function createEmptyStats(): ExtendedBoothStats {
  return {
    totalParticipants: 0,
    totalScoreSum: 0,
    averageScore: 0,
    badges: {
      'Siber Dedektif': 0,
      'Dikkatli Kullanıcı': 0,
      'Siber Çaylak': 0,
    },
    scenarioStats: {},
  };
}

function loadBoothStats(): ExtendedBoothStats {
  try {
    const raw = window.localStorage.getItem(BOOTH_STATS_KEY);
    if (!raw) return createEmptyStats();
    const parsed = JSON.parse(raw) as Partial<ExtendedBoothStats>;
    return {
      totalParticipants: Number(parsed.totalParticipants) || 0,
      totalScoreSum: Number(parsed.totalScoreSum) || 0,
      averageScore: Number(parsed.averageScore) || 0,
      badges: {
        'Siber Dedektif': Number(parsed.badges?.['Siber Dedektif']) || 0,
        'Dikkatli Kullanıcı': Number(parsed.badges?.['Dikkatli Kullanıcı']) || 0,
        'Siber Çaylak': Number(parsed.badges?.['Siber Çaylak']) || 0,
      },
      scenarioStats: parsed.scenarioStats || {},
    };
  } catch {
    return createEmptyStats();
  }
}

type BadgeTitle = 'Siber Çaylak' | 'Dikkatli Kullanıcı' | 'Siber Dedektif';

function getAwarenessLevel(score: number): BadgeTitle {
  if (score <= 49) return 'Siber Çaylak';
  if (score <= 79) return 'Dikkatli Kullanıcı';
  return 'Siber Dedektif';
}

type AnswerValue = boolean | 'timeout';

const PANIC_DURATION_SEC = 15;
const PANIC_LAST_QUESTIONS = 3;

export default function App() {
  const [showWelcome, setShowWelcome] = useState(true);
  const [participantName, setParticipantName] = useState('');
  const [nameInput, setNameInput] = useState('');
  const [nameError, setNameError] = useState('');
  const [activeTab, setActiveTab] = useState<ActiveTab>('all');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, AnswerValue>>({});
  const [showClue, setShowClue] = useState(false);
  const [showSummary, setShowSummary] = useState(false);
  const [sessionRecorded, setSessionRecorded] = useState(false);
  const [boothStats, setBoothStats] = useState<ExtendedBoothStats>(() => loadBoothStats());
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [flipPhase, setFlipPhase] = useState<'idle' | 'out' | 'in'>('idle');
  const [panicRemaining, setPanicRemaining] = useState(PANIC_DURATION_SEC);
  const [showHackedOverlay, setShowHackedOverlay] = useState(false);
  const flipTimersRef = useRef<number[]>([]);
  const hackedTimerRef = useRef<number | null>(null);

  const clearFlipTimers = () => {
    flipTimersRef.current.forEach((id) => window.clearTimeout(id));
    flipTimersRef.current = [];
  };

  const closeHackedOverlay = () => {
    if (hackedTimerRef.current !== null) {
      window.clearTimeout(hackedTimerRef.current);
      hackedTimerRef.current = null;
    }
    setShowHackedOverlay(false);
  };

  useEffect(() => {
    return () => {
      clearFlipTimers();
      if (hackedTimerRef.current !== null) {
        window.clearTimeout(hackedTimerRef.current);
      }
    };
  }, []);

  const transitionToIndex = (nextIndex: number) => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    clearFlipTimers();
    setShowClue(false);
    setShowSummary(false);

    if (prefersReduced || nextIndex === safeIndex) {
      setCurrentIndex(nextIndex);
      setFlipPhase('idle');
      return;
    }

    setFlipPhase('out');
    const swapTimer = window.setTimeout(() => {
      setCurrentIndex(nextIndex);
      setFlipPhase('in');
      const settleTimer = window.setTimeout(() => {
        setFlipPhase('idle');
      }, 270);
      flipTimersRef.current.push(settleTimer);
    }, 170);
    flipTimersRef.current.push(swapTimer);
  };

  const filteredScenarios = useMemo(() => {
    if (
      activeTab === 'all' ||
      activeTab === 'json' ||
      activeTab === 'lab' ||
      activeTab === 'dashboard'
    ) {
      return SCENARIOS;
    }
    return SCENARIOS.filter((s) => s.category === activeTab);
  }, [activeTab]);

  const safeIndex = Math.min(currentIndex, Math.max(filteredScenarios.length - 1, 0));
  const currentScenario = filteredScenarios[safeIndex];

  const answeredCount = Object.keys(answers).length;
  const correctCount = SCENARIOS.filter(
    (s) => answers[s.id] !== undefined && answers[s.id] === s.is_safe
  ).length;
  const scoreOutOf100 = Math.round((correctCount / SCENARIOS.length) * 100);
  const awarenessLevel = getAwarenessLevel(scoreOutOf100);

  const currentUserChoice = currentScenario ? answers[currentScenario.id] : undefined;
  const isAnswered = currentUserChoice !== undefined;
  const isTimedOut = currentUserChoice === 'timeout';
  const isCorrect =
    isAnswered && !isTimedOut && currentScenario
      ? currentUserChoice === currentScenario.is_safe
      : false;

  const isPanicQuestion =
    !showWelcome &&
    activeTab !== 'json' &&
    activeTab !== 'lab' &&
    activeTab !== 'dashboard' &&
    !showSummary &&
    filteredScenarios.length > 0 &&
    safeIndex >= filteredScenarios.length - PANIC_LAST_QUESTIONS;

  const persistBoothStats = (updater: (prev: ExtendedBoothStats) => ExtendedBoothStats) => {
    setBoothStats((prev) => {
      const next = updater(prev);
      try {
        window.localStorage.setItem(BOOTH_STATS_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  };

  useEffect(() => {
    if (!isPanicQuestion || !currentScenario || isAnswered) {
      return;
    }

    setPanicRemaining(PANIC_DURATION_SEC);
    const intervalId = window.setInterval(() => {
      setPanicRemaining((prev) => {
        if (prev <= 1) {
          window.clearInterval(intervalId);
          setAnswers((existing) => {
            if (existing[currentScenario.id] !== undefined) return existing;
            return { ...existing, [currentScenario.id]: 'timeout' };
          });
          persistBoothStats((stats) => {
            const existing = stats.scenarioStats[currentScenario.id] || { attempts: 0, mistakes: 0 };
            return {
              ...stats,
              scenarioStats: {
                ...stats.scenarioStats,
                [currentScenario.id]: {
                  attempts: existing.attempts + 1,
                  mistakes: existing.mistakes + 1,
                },
              },
            };
          });
          if (soundEnabled) {
            playAnswerFeedback(false);
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [isPanicQuestion, currentScenario?.id, isAnswered, soundEnabled]);

  const recordBoothSession = () => {
    if (!sessionRecorded && answeredCount > 0) {
      persistBoothStats((prev) => {
        const nextParticipants = prev.totalParticipants + 1;
        const nextSum = prev.totalScoreSum + scoreOutOf100;
        return {
          ...prev,
          totalParticipants: nextParticipants,
          totalScoreSum: nextSum,
          averageScore: Math.round((nextSum / nextParticipants) * 100) / 100,
          badges: {
            ...prev.badges,
            [awarenessLevel]: (prev.badges[awarenessLevel] || 0) + 1,
          },
        };
      });
      setSessionRecorded(true);
    }
  };

  const handleStartSimulation = (event: FormEvent) => {
    event.preventDefault();
    const cleaned = nameInput.trim().replace(/\s+/g, ' ').slice(0, 28);
    if (cleaned.length < 2) {
      setNameError('Lütfen başlamak için adını veya en az 2 karakterli bir takma ad yaz.');
      return;
    }
    setNameError('');
    setParticipantName(cleaned);
    setShowWelcome(false);
    setActiveTab('all');
    setCurrentIndex(0);
    setShowClue(false);
    setShowSummary(false);
  };

  const handleSelectTab = (tab: ActiveTab) => {
    clearFlipTimers();
    closeHackedOverlay();
    setFlipPhase('idle');
    setActiveTab(tab);
    setCurrentIndex(0);
    setShowClue(false);
    setShowSummary(false);
    if (tab !== 'json' && tab !== 'dashboard' && !participantName) {
      setShowWelcome(true);
    }
  };

  const handleAnswer = (userMarkedSafe: boolean) => {
    if (!currentScenario || isAnswered) return;
    setAnswers((prev) => ({
      ...prev,
      [currentScenario.id]: userMarkedSafe,
    }));
    const correct = userMarkedSafe === currentScenario.is_safe;
    persistBoothStats((stats) => {
      const existing = stats.scenarioStats[currentScenario.id] || { attempts: 0, mistakes: 0 };
      return {
        ...stats,
        scenarioStats: {
          ...stats.scenarioStats,
          [currentScenario.id]: {
            attempts: existing.attempts + 1,
            mistakes: existing.mistakes + (correct ? 0 : 1),
          },
        },
      };
    });
    if (soundEnabled) {
      playAnswerFeedback(correct);
    }
    if (userMarkedSafe === true && currentScenario.is_safe === false) {
      closeHackedOverlay();
      setShowHackedOverlay(true);
      hackedTimerRef.current = window.setTimeout(() => {
        closeHackedOverlay();
      }, 2500);
    }
  };

  const handleNext = () => {
    if (safeIndex < filteredScenarios.length - 1) {
      transitionToIndex(safeIndex + 1);
    } else {
      clearFlipTimers();
      setFlipPhase('idle');
      setShowClue(false);
      setActiveTab('lab');
    }
  };

  const handleFinishLab = () => {
    recordBoothSession();
    setActiveTab('all');
    setShowSummary(true);
  };

  const handleJumpTo = (index: number) => {
    transitionToIndex(index);
  };

  const handleReset = () => {
    clearFlipTimers();
    closeHackedOverlay();
    setFlipPhase('idle');
    setParticipantName('');
    setNameInput('');
    setNameError('');
    setShowWelcome(true);
    setAnswers({});
    setCurrentIndex(0);
    setShowClue(false);
    setShowSummary(false);
    setSessionRecorded(false);
    setActiveTab('all');
  };

  const navItems: { id: ActiveTab; label: string }[] = [
    { id: 'all', label: 'Simülasyon' },
    { id: 'email', label: 'E-posta' },
    { id: 'lab', label: 'Parola Lab' },
    { id: 'dashboard', label: 'Canlı Pano' },
    { id: 'json', label: 'Dosyalar' },
  ];

  const categoryBreakdown = (['email', 'website', 'password'] as ScenarioCategory[]).map(
    (cat) => {
      const items = SCENARIOS.filter((s) => s.category === cat);
      const correct = items.filter((s) => answers[s.id] === s.is_safe).length;
      const done = items.filter((s) => answers[s.id] !== undefined).length;
      return { category: cat, total: items.length, correct, done };
    }
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      {/* Strict 3-Zone Top Bar */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-20">
        <div className="max-w-[1280px] mx-auto px-6 py-4 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => handleSelectTab('all')}
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Siber Kalkan
          </button>

          <nav
            aria-label="Kategori ve görünüm seçimi"
            className="flex items-center gap-6 overflow-x-auto text-sm font-medium"
          >
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectTab(item.id)}
                  className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                    active
                      ? 'text-sky-700 border-sky-600'
                      : 'text-slate-600 border-transparent hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Yeniden Başlat</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-[1280px] w-full mx-auto px-6 py-8">
        {activeTab === 'json' ? (
          <JsonViewer scenarios={SCENARIOS} />
        ) : activeTab === 'dashboard' ? (
          <LiveDashboard stats={boothStats} scenarios={SCENARIOS} />
        ) : showWelcome ? (
          <WelcomeScreen
            boothStats={boothStats}
            nameInput={nameInput}
            nameError={nameError}
            onNameInputChange={(value) => {
              setNameInput(value);
              if (nameError && value.trim().length >= 2) {
                setNameError('');
              }
            }}
            onStart={handleStartSimulation}
          />
        ) : activeTab === 'lab' ? (
          <PasswordLab onFinish={handleFinishLab} />
        ) : showSummary ? (
          <section className="max-w-3xl mx-auto bg-white border border-slate-200 rounded-xl p-8 space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-slate-200">
              <div className="space-y-2">
                <div className="text-sm text-slate-500">
                  {participantName
                    ? `${participantName} · Bilim Fuarı Farkındalık Değerlendirmesi`
                    : 'Bilim Fuarı Farkındalık Değerlendirmesi'}
                </div>
                <h1 className="text-3xl font-bold text-slate-900 tracking-tight">
                  {awarenessLevel}
                </h1>
                <p className="text-base text-slate-600">
                  {participantName ? `${participantName}, toplam ` : 'Toplam '}
                  <span className="font-semibold text-slate-900 tabular-nums">{answeredCount} / {SCENARIOS.length}</span> senaryoyu değerlendirdin ve <span className="font-semibold text-emerald-700 tabular-nums">{correctCount}</span> doğru tespit yaptın.
                </p>
              </div>
              <div className="text-left sm:text-right shrink-0">
                <div className="text-xs font-medium text-slate-500">Toplam Puan</div>
                <div className="text-4xl font-bold font-mono tabular-nums text-sky-700">
                  {scoreOutOf100}
                  <span className="text-lg font-medium text-slate-400"> / 100</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {categoryBreakdown.map((row) => (
                <div
                  key={row.category}
                  className="p-5 bg-slate-50 border border-slate-200 rounded-lg space-y-1.5"
                >
                  <div className="text-xs font-medium text-slate-500">
                    {CATEGORY_LABELS[row.category]}
                  </div>
                  <div className="text-2xl font-bold text-slate-900 font-mono tabular-nums">
                    {row.correct} / {row.total}
                  </div>
                  <div className="text-xs text-slate-600 tabular-nums">
                    Tamamlanan: {row.done} / {row.total}
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-4 text-sm text-slate-600 tabular-nums">
              <span>Stant İstatistikleri</span>
              <div className="flex flex-wrap items-center gap-3">
                <span>
                  Katılımcı: <strong className="text-slate-900 font-mono">{boothStats.totalParticipants}</strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  Ortalama Puan: <strong className="text-slate-900 font-mono">{boothStats.averageScore}</strong>
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-sky-600 rounded-lg hover:bg-sky-700 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                <span>Yeni Oturum Başlat</span>
              </button>
              <button
                type="button"
                onClick={() => setShowSummary(false)}
                className="px-5 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
              >
                Senaryolara Dön
              </button>
            </div>
          </section>
        ) : currentScenario ? (
          <div className="space-y-6">
            {/* Compact header strip with unboxed metadata */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-slate-200">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 tabular-nums">
                  {participantName && (
                    <>
                      <span className="font-semibold text-slate-800">
                        Katılımcı: {participantName}
                      </span>
                      <span aria-hidden="true">·</span>
                    </>
                  )}
                  <span>
                    Senaryo {String(safeIndex + 1).padStart(2, '0')} /{' '}
                    {String(filteredScenarios.length).padStart(2, '0')}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{CATEGORY_LABELS[currentScenario.category]}</span>
                  <span aria-hidden="true">·</span>
                  <span>Doğru Tespit: {correctCount} / {answeredCount}</span>
                  <span aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={() => setSoundEnabled((prev) => !prev)}
                    aria-pressed={soundEnabled}
                    className="inline-flex items-center gap-1.5 text-slate-600 hover:text-slate-900 font-medium cursor-pointer"
                  >
                    {soundEnabled ? (
                      <Volume2 className="w-3.5 h-3.5 text-sky-600" aria-hidden="true" />
                    ) : (
                      <VolumeX className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                    )}
                    <span>{soundEnabled ? 'Ses Açık' : 'Ses Kapalı'}</span>
                  </button>
                </div>
                <h1 className="text-2xl sm:text-[28px] font-bold text-slate-900 tracking-tight">
                  {currentScenario.title}
                </h1>
              </div>

              {/* Scenario quick-step selector */}
              <div
                aria-label="Senaryo adımları"
                className="flex flex-wrap items-center gap-1.5"
              >
                {filteredScenarios.map((item, idx) => {
                  const ans = answers[item.id];
                  const isCurrent = idx === safeIndex;
                  const itemCorrect = ans !== undefined && ans === item.is_safe;

                  let style = 'bg-white border-slate-200 text-slate-600 hover:border-slate-400';
                  if (isCurrent) {
                    style = 'bg-slate-900 border-slate-900 text-white';
                  } else if (ans !== undefined) {
                    style = itemCorrect
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                      : 'bg-red-50 border-red-300 text-red-800';
                  }

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleJumpTo(idx)}
                      aria-label={`Senaryo ${idx + 1}: ${item.title}`}
                      className={`w-9 h-9 rounded-lg border text-xs font-mono font-semibold tabular-nums transition-colors cursor-pointer ${style}`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>
            </div>

            {isPanicQuestion && (
              <div
                role="timer"
                className={`rounded-xl border px-5 py-3.5 transition-colors ${
                  panicRemaining <= 5 && !isAnswered
                    ? 'bg-red-50 border-red-300 text-red-900 panic-urgent-pulse'
                    : 'bg-amber-50 border-amber-200 text-amber-950'
                }`}
              >
                <div className="flex items-center justify-between gap-4 text-sm mb-2">
                  <span className="font-bold">⏱️ Panik Modu: Hızlı Karar Ver!</span>
                  <span className="font-mono font-bold tabular-nums">
                    {isAnswered ? (isTimedOut ? '0 sn' : `${panicRemaining} sn (Durduruldu)`) : `${panicRemaining} sn`}
                  </span>
                </div>
                <div className="w-full h-2.5 bg-black/10 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-700 ${
                      panicRemaining <= 5 && !isAnswered ? 'bg-red-600' : 'bg-amber-600'
                    }`}
                    style={{ width: `${Math.round((panicRemaining / PANIC_DURATION_SEC) * 100)}%` }}
                  />
                </div>
              </div>
            )}

            {/* Two-Zone Educational Sandbox Layout */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Primary Interactive Inspection Stage */}
              <div className="lg:col-span-7 xl:col-span-8 scenario-flip-stage">
                <div
                  className={`scenario-flip-card ${
                    flipPhase === 'out'
                      ? 'scenario-flip-out'
                      : flipPhase === 'in'
                      ? 'scenario-flip-in'
                      : ''
                  }`}
                >
                  <ScenarioStage scenario={currentScenario} />
                </div>
              </div>

              {/* Right Control & Concept Deck */}
              <aside className="lg:col-span-5 xl:col-span-4 space-y-5">
                <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                  <div className="space-y-1">
                    <h2 className="text-base font-semibold text-slate-900">
                      Kararını Ver
                    </h2>
                    <p className="text-sm text-slate-600">
                      {currentScenario.category === 'password'
                        ? 'Verilen parola ve kullanım bağlamını inceleyerek güvenli mi yoksa zayıf mı olduğunu belirle.'
                        : 'Göndericiyi, bağlantıyı ve içeriği inceleyerek güvenli mi yoksa şüpheli mi olduğunu seç.'}
                    </p>
                  </div>

                  {/* Clue progressive disclosure */}
                  <div className="space-y-2.5">
                    <button
                      type="button"
                      onClick={() => setShowClue((prev) => !prev)}
                      className="inline-flex items-center gap-2 text-sm font-medium text-sky-700 hover:text-sky-800 cursor-pointer py-1"
                    >
                      <Lightbulb className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{showClue ? 'İpucunu Gizle' : 'İpucu Göster'}</span>
                    </button>
                    {showClue && (
                      <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg text-sm text-amber-950 leading-relaxed">
                        {currentScenario.clue}
                      </div>
                    )}
                  </div>

                  {/* Primary decision buttons */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <button
                      type="button"
                      disabled={isAnswered}
                      onClick={() => handleAnswer(true)}
                      className={`inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold rounded-lg border transition-colors whitespace-nowrap ${
                        isAnswered
                          ? currentUserChoice === true
                            ? 'bg-emerald-600 border-emerald-600 text-white'
                            : 'bg-slate-50 border-slate-200 text-slate-400 cursor-not-allowed'
                          : 'bg-white border-emerald-600 text-emerald-700 hover:bg-emerald-50 cursor-pointer'
                      }`}
                    >
                      <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Güvenli</span>
                    </button>

                    <button
                      type="button"
                      disabled={isAnswered}
                      onClick={() => handleAnswer(false)}
                      className={`inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold rounded-lg border transition-colors whitespace-nowrap ${
                        isAnswered
                          ? currentUserChoice === false
                            ? 'bg-red-600 border-red-600 text-white'
                            : 'bg-slate-50 border-slate-200 text-slate-400 cursor-not-allowed'
                          : 'bg-white border-red-600 text-red-700 hover:bg-red-50 cursor-pointer'
                      }`}
                    >
                      <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>
                        {currentScenario.category === 'password' ? 'Zayıf' : 'Şüpheli'}
                      </span>
                    </button>
                  </div>
                </div>

                {/* Educational Explanation Feedback Panel */}
                {isAnswered && (
                  <div
                    role="status"
                    className={`rounded-xl border p-6 space-y-4 ${
                      isCorrect
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                        : 'bg-red-50 border-red-200 text-red-950'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      {isCorrect ? (
                        <CheckCircle2
                          className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                      ) : (
                        <XCircle
                          className="w-5 h-5 text-red-700 shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                      )}
                      <div className="space-y-1">
                        <div className="text-base font-bold">
                          {isTimedOut
                            ? 'Süre Doldu!'
                            : isCorrect
                            ? 'Doğru Tespit'
                            : 'Yanlış Karar'}
                        </div>
                        <div className="text-xs font-medium opacity-80">
                          Doğru Sonuç:{' '}
                          {currentScenario.is_safe
                            ? 'Güvenli'
                            : currentScenario.category === 'password'
                            ? 'Zayıf Parola'
                            : 'Şüpheli / Oltalama'}
                        </div>
                      </div>
                    </div>

                    <p className="text-sm leading-relaxed">
                      {isTimedOut
                        ? `Süre Doldu! Saldırganlar düşünmenizi engellemek için tam da bu aciliyet hissini kullanır. ${currentScenario.explanation}`
                        : currentScenario.explanation}
                    </p>

                    <button
                      type="button"
                      onClick={handleNext}
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
                    >
                      <span>
                        {safeIndex < filteredScenarios.length - 1
                          ? 'Sonraki Senaryo'
                          : 'Parola Laboratuvarına Geç'}
                      </span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                )}
              </aside>
            </div>
          </div>
        ) : null}
      </main>

      {showHackedOverlay && (
        <div
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="preview-hacked-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-red-950/90 backdrop-blur-xs"
        >
          <div className="w-full max-w-xl bg-slate-950 text-slate-100 border-2 border-red-500 rounded-xl overflow-hidden shadow-2xl hacked-glitch-card">
            <div className="px-5 py-3 bg-red-950 border-b border-red-800 flex items-center justify-between text-xs font-mono text-red-200">
              <span>SIMULATION_ALERT // PHISHING_TRAP</span>
              <span className="font-bold text-white">EĞİTİM MODU</span>
            </div>
            <div className="p-7 space-y-5">
              <h2
                id="preview-hacked-title"
                className="font-mono text-lg sm:text-xl font-bold text-red-400 leading-snug"
              >
                ⚠️ SİMÜLASYON UYARISI: OLTALAMA TUZAĞINA DÜŞTÜNÜZ!
              </h2>
              <p className="text-sm sm:text-base text-slate-200 leading-relaxed">
                Gerçek bir saldırıda şifreniz veya kişisel bilgileriniz şu an saldırgana iletilmiş olacaktı.
                Korkmayın, bu sadece bir eğitim simülasyonudur.
              </p>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={closeHackedOverlay}
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-red-600 rounded-lg hover:bg-red-700 transition-colors cursor-pointer"
                >
                  Analizi Gör
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
