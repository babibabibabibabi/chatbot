import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  KeyRound,
  Loader2,
  LogOut,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  Volume2,
} from 'lucide-react';
import { DEFAULT_CURRICULUM, SITUATION_CATEGORIES } from './data/scenarios.ts';
import {
  getCurrentUser,
  logoutUser,
  type AuthUser,
} from './services/authStorage.ts';
import { loadSavedCards, persistSavedCards } from './services/cardStorage.ts';
import { hasSessionGeminiKey } from './services/geminiKeyStorage.ts';
import {
  CoachApiError,
  requestCoachAnalysis,
  requestCurriculumRecommendation,
  requestSpeechAudio,
} from './services/coachApi.ts';
import type {
  ConversationEntry,
  ConversationTurn,
  CurriculumItem,
  GeminiKeyStatus,
  RegisterType,
  SavedCard,
} from './types/coach.ts';
import { useSpeechRecognition } from './hooks/useSpeechRecognition.ts';
import { AuthScreen } from './components/AuthScreen.tsx';
import {
  GeminiKeyModal,
  getGeminiStatusLabel,
} from './components/GeminiKeyModal.tsx';
import { ResultCard } from './components/ResultCard.tsx';
import { CurriculumSection } from './components/CurriculumSection.tsx';
import { SavedArchiveSection } from './components/SavedArchiveSection.tsx';
import { CulturalGuideSection } from './components/CulturalGuideSection.tsx';

type NavTab = 'practice' | 'curriculum' | 'archive' | 'guide';

export default function App() {
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(() =>
    getCurrentUser(),
  );
  const [activeTab, setActiveTab] = useState<NavTab>('practice');

  // Client-side sessionStorage Gemini API key status
  const [geminiStatus, setGeminiStatus] = useState<GeminiKeyStatus>(() =>
    hasSessionGeminiKey() ? 'configured' : 'none',
  );
  const [isKeyModalOpen, setIsKeyModalOpen] = useState(false);

  // Situation & Register
  const [selectedSituationId, setSelectedSituationId] = useState<string>(
    SITUATION_CATEGORIES[0].id,
  );
  const [register, setRegister] = useState<RegisterType>(
    SITUATION_CATEGORIES[0].defaultRegister,
  );
  const [userInput, setUserInput] = useState('');
  const [autoPlayReply, setAutoPlayReply] = useState(true);

  // AI Curriculum state
  const [curriculumItems, setCurriculumItems] =
    useState<CurriculumItem[]>(DEFAULT_CURRICULUM);
  const [activeCurriculumItem, setActiveCurriculumItem] =
    useState<CurriculumItem>(DEFAULT_CURRICULUM[0]);
  const [curriculumLoading, setCurriculumLoading] = useState(false);

  // Conversation turns
  const [entries, setEntries] = useState<ConversationEntry[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [errorNeedsKey, setErrorNeedsKey] = useState(false);

  // Per-user Saved Cards
  const [savedCards, setSavedCards] = useState<SavedCard[]>(() => {
    const initialUser = getCurrentUser();
    return initialUser ? loadSavedCards(initialUser.username) : [];
  });

  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const autoAudioRef = useRef<HTMLAudioElement | null>(null);

  const {
    isSupported: micSupported,
    isListening,
    speechLang,
    setSpeechLang,
    toggleListening,
  } = useSpeechRecognition((transcript) => {
    setUserInput((prev) => (prev.trim() ? `${prev.trim()} ${transcript}` : transcript));
  });

  useEffect(() => {
    return () => {
      autoAudioRef.current?.pause();
    };
  }, []);

  function handleOpenKeyPrompt(message?: string) {
    if (message) {
      setErrorMessage(message);
      setErrorNeedsKey(true);
    }
    setIsKeyModalOpen(true);
  }

  function handleAuthenticated(user: AuthUser) {
    setCurrentUser(user);
    setSavedCards(loadSavedCards(user.username));
    setEntries([]);
    setUserInput('');
    setErrorMessage(null);
    setErrorNeedsKey(false);
    setActiveTab('practice');
  }

  function handleLogout() {
    autoAudioRef.current?.pause();
    logoutUser();
    setCurrentUser(null);
    setSavedCards([]);
    setEntries([]);
    setUserInput('');
    setErrorMessage(null);
    setErrorNeedsKey(false);
    setActiveTab('practice');
  }

  if (!currentUser) {
    return <AuthScreen onAuthenticated={handleAuthenticated} />;
  }

  const activeUsername = currentUser.username;
  const isCurriculumMode = selectedSituationId === 'ai-curriculum';
  const currentCategory =
    SITUATION_CATEGORIES.find((cat) => cat.id === selectedSituationId) ?? null;

  const activeSituationLabel = isCurriculumMode
    ? activeCurriculumItem.situationLabel
    : (currentCategory?.label ?? '일상 회화');

  const activeCulturalHint = isCurriculumMode
    ? activeCurriculumItem.culturalFocus
    : (currentCategory?.culturalHint ?? '');

  function handleSelectSituation(situationId: string) {
    setSelectedSituationId(situationId);
    setErrorMessage(null);
    setErrorNeedsKey(false);

    if (situationId === 'ai-curriculum') {
      setRegister(activeCurriculumItem.register);
      return;
    }

    const found = SITUATION_CATEGORIES.find((cat) => cat.id === situationId);
    if (found) {
      setRegister(found.defaultRegister);
    }
  }

  function handleSelectCurriculumFromTab(item: CurriculumItem) {
    setActiveCurriculumItem(item);
    setSelectedSituationId('ai-curriculum');
    setRegister(item.register);
    setUserInput(item.sampleKorean);
    setEntries([]);
    setErrorMessage(null);
    setErrorNeedsKey(false);
    setActiveTab('practice');
    setTimeout(() => inputRef.current?.focus(), 60);
  }

  async function handleRefreshInlineCurriculum() {
    if (!hasSessionGeminiKey()) {
      setGeminiStatus('none');
      handleOpenKeyPrompt(
        'Gemini API 키가 입력되지 않았습니다. 상단의 ‘Gemini API 키 설정’에서 키를 입력해 주세요.',
      );
      return;
    }

    setCurriculumLoading(true);
    setErrorMessage(null);
    setErrorNeedsKey(false);
    try {
      const next = await requestCurriculumRecommendation();
      setCurriculumItems(next);
      setActiveCurriculumItem(next[0]);
      setRegister(next[0].register);
      setUserInput(next[0].sampleKorean);
      setGeminiStatus('verified');
    } catch (err) {
      if (
        err instanceof CoachApiError &&
        (err.code === 'NO_KEY' || err.code === 'INVALID_KEY')
      ) {
        setGeminiStatus('none');
        handleOpenKeyPrompt(err.message);
      } else {
        setErrorMessage(
          err instanceof Error && err.message
            ? err.message
            : '잠시 후 다시 시도해 주세요',
        );
      }
    } finally {
      setCurriculumLoading(false);
    }
  }

  function buildHistory(): ConversationTurn[] {
    const history: ConversationTurn[] = [];
    for (const entry of entries) {
      history.push({
        role: 'learner',
        russian: entry.result.colloquialExpression,
        korean: entry.result.koreanMeaning,
      });
      history.push({
        role: 'interlocutor',
        russian: entry.result.interlocutorReply,
        korean: entry.result.interlocutorReplyKr,
      });
    }
    return history;
  }

  async function playInterlocutorVoice(russianText: string) {
    try {
      const src = await requestSpeechAudio(russianText, 'interlocutor');
      autoAudioRef.current?.pause();
      const audio = new Audio(src);
      autoAudioRef.current = audio;
      await audio.play();
    } catch {
      // Non-blocking: user can still replay manually via the card button
    }
  }

  async function handleSubmitTurn(e: React.FormEvent) {
    e.preventDefault();
    const text = userInput.trim();
    if (!text || isLoading) {
      if (!text) {
        setErrorMessage('하고 싶은 말이나 러시아어 문장을 말하거나 입력해 주세요.');
        setErrorNeedsKey(false);
      }
      return;
    }

    if (!hasSessionGeminiKey()) {
      setGeminiStatus('none');
      handleOpenKeyPrompt(
        'Gemini API 키가 입력되지 않았습니다. 상단의 ‘Gemini API 키 설정’에서 키를 입력해 주세요.',
      );
      return;
    }

    const isFollowUp = entries.length > 0;
    setIsLoading(true);
    setErrorMessage(null);
    setErrorNeedsKey(false);

    try {
      const result = await requestCoachAnalysis({
        situationLabel: activeSituationLabel,
        register,
        userInput: text,
        history: isFollowUp ? buildHistory() : [],
        isCurriculumMode,
      });

      const nextEntry: ConversationEntry = {
        id: `entry-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        userInput: text,
        situationId: selectedSituationId,
        situationLabel: activeSituationLabel,
        register,
        result,
        createdAt: new Date().toISOString(),
      };

      setEntries((prev) => [...prev, nextEntry]);
      setUserInput('');
      setGeminiStatus('verified');

      setTimeout(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
      }, 80);

      if (autoPlayReply && result.interlocutorReply) {
        void playInterlocutorVoice(result.interlocutorReply);
      }
    } catch (err) {
      if (
        err instanceof CoachApiError &&
        (err.code === 'NO_KEY' || err.code === 'INVALID_KEY')
      ) {
        setGeminiStatus('none');
        handleOpenKeyPrompt(err.message);
      } else {
        setErrorMessage(
          err instanceof Error && err.message
            ? err.message
            : '잠시 후 다시 시도해 주세요',
        );
      }
    } finally {
      setIsLoading(false);
    }
  }

  function handleReplyClick(entry: ConversationEntry) {
    setErrorMessage(null);
    setErrorNeedsKey(false);
    inputRef.current?.focus();
    inputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    if (!userInput.trim()) {
      setUserInput(`(상대 말 "${entry.result.interlocutorReplyKr}" 에 대한 대답) `);
    }
  }

  function handleSaveCard(entry: ConversationEntry) {
    const exists = savedCards.some(
      (c) =>
        c.colloquialExpression === entry.result.colloquialExpression &&
        c.situationLabel === entry.situationLabel,
    );
    if (exists) return;

    const newCard: SavedCard = {
      id: entry.id,
      situationId: entry.situationId,
      situationLabel: entry.situationLabel,
      register: entry.register,
      userInput: entry.userInput,
      colloquialExpression: entry.result.colloquialExpression,
      koreanMeaning: entry.result.koreanMeaning,
      stressedExpression: entry.result.stressedExpression,
      pronunciationKr: entry.result.pronunciationKr,
      culturalTip: entry.result.culturalTip,
      interlocutorReply: entry.result.interlocutorReply,
      interlocutorReplyStressed: entry.result.interlocutorReplyStressed,
      interlocutorReplyKr: entry.result.interlocutorReplyKr,
      lessonSummary: entry.result.lessonSummary,
      createdAt: entry.createdAt,
    };

    const nextCards = [newCard, ...savedCards];
    setSavedCards(nextCards);
    persistSavedCards(activeUsername, nextCards);
  }

  function handleDeleteCard(id: string) {
    const nextCards = savedCards.filter((card) => card.id !== id);
    setSavedCards(nextCards);
    persistSavedCards(activeUsername, nextCards);
  }

  function handleResetConversation() {
    autoAudioRef.current?.pause();
    setEntries([]);
    setUserInput('');
    setErrorMessage(null);
    setErrorNeedsKey(false);
    setActiveTab('practice');
    setTimeout(() => inputRef.current?.focus(), 60);
  }

  const keyStatusLabel = getGeminiStatusLabel(geminiStatus);

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F5F0] text-[#2B2825]">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="border-b border-[#DDD7CC] bg-[#F7F5F0]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => setActiveTab('practice')}
            className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#2B2825] hover:text-[#781E27] transition-colors whitespace-nowrap shrink-0"
          >
            따보 · мы с тобой
          </button>

          <nav
            className="hidden lg:flex items-center gap-6 text-sm font-medium text-[#6E6961]"
            aria-label="주요 메뉴"
          >
            <button
              type="button"
              onClick={() => setActiveTab('practice')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'practice'
                  ? 'border-[#781E27] text-[#2B2825]'
                  : 'border-transparent hover:text-[#2B2825]'
              }`}
            >
              회화 연습
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('curriculum')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'curriculum'
                  ? 'border-[#781E27] text-[#2B2825]'
                  : 'border-transparent hover:text-[#2B2825]'
              }`}
            >
              추천 커리큘럼
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('archive')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'archive'
                  ? 'border-[#781E27] text-[#2B2825]'
                  : 'border-transparent hover:text-[#2B2825]'
              }`}
            >
              보관함 ({savedCards.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('guide')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'guide'
                  ? 'border-[#781E27] text-[#2B2825]'
                  : 'border-transparent hover:text-[#2B2825]'
              }`}
            >
              문화 팁
            </button>
          </nav>

          {/* Zone 3: Gemini API key setting + user greeting + logout */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setIsKeyModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] text-xs font-medium rounded-md border border-[#DDD7CC] bg-white text-[#2B2825] hover:bg-[#EFECE5] transition-colors whitespace-nowrap shrink-0"
            >
              <KeyRound
                className={`w-3.5 h-3.5 ${
                  geminiStatus === 'verified'
                    ? 'text-[#2F5949]'
                    : geminiStatus === 'configured'
                      ? 'text-[#781E27]'
                      : 'text-[#6E6961]'
                }`}
                aria-hidden="true"
              />
              <span>Gemini API 키 설정</span>
              <span className="text-[#8C857B]" aria-hidden="true">
                ·
              </span>
              <span
                className={
                  geminiStatus === 'verified'
                    ? 'text-[#2F5949]'
                    : geminiStatus === 'configured'
                      ? 'text-[#781E27]'
                      : 'text-[#6E6961]'
                }
              >
                {keyStatusLabel}
              </span>
            </button>

            <span className="hidden sm:inline text-xs text-[#6E6961] whitespace-nowrap truncate max-w-[140px]">
              {currentUser.displayName}님 환영합니다
            </span>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] text-xs font-medium rounded-md border border-[#DDD7CC] bg-white text-[#2B2825] hover:bg-[#EFECE5] transition-colors whitespace-nowrap shrink-0"
            >
              <LogOut className="w-3.5 h-3.5 text-[#6E6961]" aria-hidden="true" />
              <span>로그아웃</span>
            </button>
          </div>
        </div>

        <nav
          className="lg:hidden flex items-center justify-between gap-4 px-4 pb-3 overflow-x-auto text-xs font-medium text-[#6E6961]"
          aria-label="모바일 메뉴"
        >
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => setActiveTab('practice')}
              className={`py-1 border-b-2 whitespace-nowrap shrink-0 ${
                activeTab === 'practice'
                  ? 'border-[#781E27] text-[#2B2825]'
                  : 'border-transparent'
              }`}
            >
              회화 연습
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('curriculum')}
              className={`py-1 border-b-2 whitespace-nowrap shrink-0 ${
                activeTab === 'curriculum'
                  ? 'border-[#781E27] text-[#2B2825]'
                  : 'border-transparent'
              }`}
            >
              추천 커리큘럼
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('archive')}
              className={`py-1 border-b-2 whitespace-nowrap shrink-0 ${
                activeTab === 'archive'
                  ? 'border-[#781E27] text-[#2B2825]'
                  : 'border-transparent'
              }`}
            >
              보관함 ({savedCards.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('guide')}
              className={`py-1 border-b-2 whitespace-nowrap shrink-0 ${
                activeTab === 'guide'
                  ? 'border-[#781E27] text-[#2B2825]'
                  : 'border-transparent'
              }`}
            >
              문화 팁
            </button>
          </div>
          <span className="sm:hidden text-[11px] text-[#8C857B] whitespace-nowrap shrink-0">
            {currentUser.displayName}님 환영합니다
          </span>
        </nav>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-8 space-y-8">
        {activeTab === 'practice' && (
          <>
            {/* Minimal MUJI Stationery Situation & Register Strip */}
            <section className="space-y-4 pb-6 border-b border-[#DDD7CC]">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#2B2825] text-balance">
                  오늘 어떤 상황에서 이야기해 볼까요?
                </h1>

                <div className="flex items-center gap-2">
                  <div
                    className="inline-flex items-center gap-1 p-1 bg-[#EFECE5] rounded-md border border-[#DDD7CC]"
                    role="group"
                    aria-label="상대와의 거리 선택"
                  >
                    <button
                      type="button"
                      onClick={() => setRegister('ty')}
                      className={`px-3 py-1.5 min-h-[36px] text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                        register === 'ty'
                          ? 'bg-white text-[#781E27] font-semibold'
                          : 'text-[#6E6961] hover:text-[#2B2825]'
                      }`}
                    >
                      친근 · ты
                    </button>
                    <button
                      type="button"
                      onClick={() => setRegister('vy')}
                      className={`px-3 py-1.5 min-h-[36px] text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                        register === 'vy'
                          ? 'bg-white text-[#781E27] font-semibold'
                          : 'text-[#6E6961] hover:text-[#2B2825]'
                      }`}
                    >
                      공손 · вы
                    </button>
                  </div>

                  {entries.length > 0 && (
                    <button
                      type="button"
                      onClick={handleResetConversation}
                      className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] text-xs font-medium rounded-md border border-[#DDD7CC] bg-white text-[#6E6961] hover:text-[#2B2825] hover:bg-[#EFECE5] transition-colors whitespace-nowrap shrink-0"
                    >
                      <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>새 대화</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {SITUATION_CATEGORIES.map((category) => {
                  const active = selectedSituationId === category.id;
                  return (
                    <button
                      key={category.id}
                      type="button"
                      onClick={() => handleSelectSituation(category.id)}
                      className={`px-3.5 py-2 min-h-[38px] text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-[#781E27] text-white border-[#781E27]'
                          : 'bg-white text-[#2B2825] border-[#DDD7CC] hover:bg-[#EFECE5]'
                      }`}
                    >
                      {category.label}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => handleSelectSituation('ai-curriculum')}
                  className={`px-3.5 py-2 min-h-[38px] text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                    isCurriculumMode
                      ? 'bg-[#781E27] text-white border-[#781E27]'
                      : 'bg-[#EFECE5] text-[#781E27] border-[#DDD7CC] hover:bg-[#E6E1D8]'
                  }`}
                >
                  AI 추천 주제
                </button>
              </div>

              {isCurriculumMode && (
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {curriculumItems.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setActiveCurriculumItem(item);
                        setRegister(item.register);
                        setUserInput(item.sampleKorean);
                      }}
                      className={`px-3 py-1.5 text-xs rounded-md border transition-colors ${
                        activeCurriculumItem.id === item.id
                          ? 'bg-white border-[#781E27] text-[#2B2825] font-medium'
                          : 'bg-transparent border-[#DDD7CC] text-[#6E6961] hover:bg-white'
                      }`}
                    >
                      {item.title}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={handleRefreshInlineCurriculum}
                    disabled={curriculumLoading}
                    className="text-xs text-[#781E27] underline underline-offset-2 px-2 py-1 whitespace-nowrap"
                  >
                    {curriculumLoading ? '추천 중...' : '다른 추천 보기'}
                  </button>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#6E6961]">
                <p>{activeCulturalHint}</p>
                <button
                  type="button"
                  onClick={() => setAutoPlayReply((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 text-xs text-[#6E6961] hover:text-[#2B2825] whitespace-nowrap shrink-0"
                >
                  <Volume2
                    className={`w-3.5 h-3.5 ${
                      autoPlayReply ? 'text-[#781E27]' : 'text-[#8C857B]'
                    }`}
                    aria-hidden="true"
                  />
                  <span>상대 답변 음성 {autoPlayReply ? '자동 재생 켜짐' : '꺼짐'}</span>
                </button>
              </div>
            </section>

            {/* Missing API key prompt */}
            {geminiStatus === 'none' && (
              <div className="bg-white border border-[#DDD7CC] rounded-lg px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-[#6E6961]">
                <span>
                  Gemini API 키가 아직 입력되지 않았습니다. 상단의 ‘Gemini API 키 설정’에 본인 키를 입력하면 AI 회화 생성·점검과 음성 듣기를 바로 이용할 수 있습니다. (탭을 닫으면 키는 자동 삭제됩니다.)
                </span>
                <button
                  type="button"
                  onClick={() => setIsKeyModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] text-xs font-medium rounded-md border border-[#781E27] text-[#781E27] hover:bg-[#781E27] hover:text-white transition-colors whitespace-nowrap shrink-0"
                >
                  <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Gemini API 키 입력</span>
                </button>
              </div>
            )}

            {/* Dialogue Thread */}
            <section className="space-y-8" aria-live="polite">
              {entries.length === 0 && !isLoading && (
                <div className="py-4 space-y-4">
                  <p className="text-sm text-[#6E6961]">
                    아래 노트에 <strong className="font-semibold text-[#2B2825]">말하고 싶은 내용(한국어)</strong>이나{' '}
                    <strong className="font-semibold text-[#2B2825]">직접 말해 본 러시아어 문장</strong>을 적거나 마이크로 말해 보세요.
                  </p>
                  {currentCategory && (
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs text-[#8C857B]">바로 연습해 보기:</span>
                      {currentCategory.quickPrompts.map((sample) => (
                        <button
                          key={sample.label}
                          type="button"
                          onClick={() => {
                            setUserInput(sample.text);
                            inputRef.current?.focus();
                          }}
                          className="px-3 py-1.5 min-h-[34px] text-xs rounded-md border border-[#DDD7CC] bg-white text-[#2B2825] hover:bg-[#EFECE5] transition-colors whitespace-nowrap shrink-0"
                        >
                          {sample.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {entries.map((entry, idx) => {
                const isSaved = savedCards.some(
                  (c) =>
                    c.colloquialExpression ===
                      entry.result.colloquialExpression &&
                    c.situationLabel === entry.situationLabel,
                );
                return (
                  <ResultCard
                    key={entry.id}
                    entry={entry}
                    turnNumber={idx + 1}
                    isSaved={isSaved}
                    onSaveCard={handleSaveCard}
                    onReplyClick={handleReplyClick}
                  />
                );
              })}

              {isLoading && (
                <div
                  role="status"
                  className="bg-white border border-[#DDD7CC] rounded-lg p-6 flex items-center gap-3 text-sm text-[#6E6961]"
                >
                  <Loader2
                    className="w-4 h-4 animate-spin text-[#781E27] shrink-0"
                    aria-hidden="true"
                  />
                  <span>
                    원어민 구어체 표현과 상대방의 대답을 준비하고 있습니다...
                  </span>
                </div>
              )}

              {errorMessage && (
                <div
                  role="alert"
                  className="bg-[#FDF2F2] border border-[#F2C6C6] rounded-md p-4 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-2.5 text-sm text-[#8C1D24]">
                    <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{errorMessage}</span>
                  </div>
                  {errorNeedsKey && (
                    <button
                      type="button"
                      onClick={() => setIsKeyModalOpen(true)}
                      className="px-3 py-1.5 min-h-[34px] text-xs font-medium rounded-md border border-[#E6B3B3] bg-white text-[#781E27] hover:bg-[#EFECE5] whitespace-nowrap shrink-0"
                    >
                      API 키 설정 열기
                    </button>
                  )}
                </div>
              )}

              <div ref={bottomRef} />
            </section>

            {/* Conversational Composer */}
            <form
              onSubmit={handleSubmitTurn}
              className="bg-white border border-[#DDD7CC] rounded-lg p-4 sm:p-5 space-y-3"
            >
              <label htmlFor="conversation-input" className="sr-only">
                하고 싶은 말 또는 러시아어 문장 입력
              </label>
              <textarea
                ref={inputRef}
                id="conversation-input"
                rows={2}
                maxLength={1000}
                value={userInput}
                onChange={(e) => setUserInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    void handleSubmitTurn(e);
                  }
                }}
                placeholder={
                  entries.length > 0
                    ? '상대방 말에 이어서 대답해 보세요 (한국어 또는 러시아어)...'
                    : '하고 싶은 말을 적거나 마이크로 직접 말해 보세요 (한국어 또는 러시아어)...'
                }
                className="w-full text-sm sm:text-base leading-relaxed text-[#2B2825] placeholder:text-[#8C857B] bg-transparent focus:outline-none resize-none"
              />

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#DDD7CC]">
                <div className="flex items-center gap-2">
                  {micSupported && (
                    <>
                      <button
                        type="button"
                        onClick={() => toggleListening()}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                          isListening
                            ? 'bg-[#781E27] text-white border-[#781E27]'
                            : 'bg-[#F7F5F0] text-[#2B2825] border-[#DDD7CC] hover:bg-[#EFECE5]'
                        }`}
                      >
                        {isListening ? (
                          <MicOff className="w-3.5 h-3.5" aria-hidden="true" />
                        ) : (
                          <Mic className="w-3.5 h-3.5 text-[#781E27]" aria-hidden="true" />
                        )}
                        <span>{isListening ? '음성 인식 중지' : '마이크로 말하기'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setSpeechLang((prev) =>
                            prev === 'ru-RU' ? 'ko-KR' : 'ru-RU',
                          )
                        }
                        className="px-2.5 py-2 min-h-[40px] text-xs text-[#6E6961] hover:text-[#2B2825] rounded-md border border-[#DDD7CC] bg-white whitespace-nowrap shrink-0"
                        title="음성 인식 언어 전환"
                      >
                        {speechLang === 'ru-RU' ? '인식: 러시아어' : '인식: 한국어'}
                      </button>
                    </>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="inline-flex items-center gap-2 px-5 py-2 min-h-[40px] text-xs sm:text-sm font-medium rounded-md bg-[#781E27] text-white hover:bg-[#5E161D] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 ml-auto"
                >
                  {isLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Send className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>표현 만들기 / 점검하기</span>
                </button>
              </div>
            </form>
          </>
        )}

        {activeTab === 'curriculum' && (
          <CurriculumSection
            geminiStatus={geminiStatus}
            onRequireKey={handleOpenKeyPrompt}
            onStatusVerified={() => setGeminiStatus('verified')}
            onKeyCleared={() => setGeminiStatus('none')}
            onSelectCurriculumItem={handleSelectCurriculumFromTab}
          />
        )}

        {activeTab === 'archive' && (
          <SavedArchiveSection
            ownerName={currentUser.displayName}
            cards={savedCards}
            onDeleteCard={handleDeleteCard}
            onGoToPractice={() => setActiveTab('practice')}
          />
        )}

        {activeTab === 'guide' && <CulturalGuideSection />}
      </main>

      <GeminiKeyModal
        isOpen={isKeyModalOpen}
        status={geminiStatus}
        onClose={() => setIsKeyModalOpen(false)}
        onStatusChange={(next) => {
          setGeminiStatus(next);
          if (next === 'configured' || next === 'verified') {
            setErrorNeedsKey(false);
            setErrorMessage(null);
          }
        }}
      />
    </div>
  );
}
