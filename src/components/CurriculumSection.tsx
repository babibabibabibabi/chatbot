import { useState } from 'react';
import { ArrowRight, KeyRound, Loader2, RefreshCw } from 'lucide-react';
import type { CurriculumItem, GeminiKeyStatus } from '../types/coach.ts';
import { DEFAULT_CURRICULUM } from '../data/scenarios.ts';
import {
  CoachApiError,
  requestCurriculumRecommendation,
} from '../services/coachApi.ts';

interface CurriculumSectionProps {
  geminiStatus: GeminiKeyStatus;
  onRequireKey: (message?: string) => void;
  onStatusVerified: () => void;
  onKeyCleared: () => void;
  onSelectCurriculumItem: (item: CurriculumItem) => void;
}

export function CurriculumSection({
  geminiStatus,
  onRequireKey,
  onStatusVerified,
  onKeyCleared,
  onSelectCurriculumItem,
}: CurriculumSectionProps) {
  const [items, setItems] = useState<CurriculumItem[]>(DEFAULT_CURRICULUM);
  const [focusTopic, setFocusTopic] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleGenerateCurriculum(e: React.FormEvent) {
    e.preventDefault();
    if (geminiStatus === 'none') {
      onRequireKey(
        'Gemini API 키가 입력되지 않았습니다. 상단의 ‘Gemini API 키 설정’에서 키를 입력해 주세요.',
      );
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    try {
      const nextItems = await requestCurriculumRecommendation(focusTopic);
      setItems(nextItems);
      onStatusVerified();
    } catch (err) {
      if (
        err instanceof CoachApiError &&
        (err.code === 'NO_KEY' || err.code === 'INVALID_KEY')
      ) {
        onKeyCleared();
        onRequireKey(err.message);
      } else {
        setErrorMsg(
          err instanceof Error && err.message
            ? err.message
            : '잠시 후 다시 시도해 주세요',
        );
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-6 border-b border-[#DDD7CC]">
        <div className="space-y-2 max-w-xl">
          <h2 className="font-display text-3xl font-semibold text-[#2B2825]">
            AI 추천 회화 커리큘럼
          </h2>
          <p className="text-sm text-[#6E6961] leading-relaxed">
            마땅한 주제가 떠오르지 않을 때, 실제 러시아 캠퍼스·카페·일상에서 자주 마주치는 상황으로 바로 대화를 시작해 보세요.
          </p>
        </div>

        <form
          onSubmit={handleGenerateCurriculum}
          className="flex flex-col sm:flex-row gap-2 w-full md:w-auto"
        >
          <input
            type="text"
            value={focusTopic}
            onChange={(e) => setFocusTopic(e.target.value)}
            placeholder="테마 입력 (예: 기숙사, 서점)"
            className="min-h-[42px] px-3.5 py-2 text-sm bg-white border border-[#DDD7CC] rounded-md text-[#2B2825] placeholder:text-[#8C857B] focus:outline-none focus:border-[#781E27]"
          />
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 min-h-[42px] text-xs font-medium rounded-md bg-[#781E27] text-white hover:bg-[#5E161D] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
          >
            {loading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span>{loading ? '추천 생성 중' : '새 주제 추천받기'}</span>
          </button>
        </form>
      </div>

      {errorMsg && (
        <div
          className="flex items-center justify-between gap-3 p-3.5 rounded-md bg-[#FDF2F2] border border-[#F2C6C6] text-xs text-[#8C1D24]"
          role="alert"
        >
          <span>{errorMsg}</span>
          {geminiStatus === 'none' && (
            <button
              type="button"
              onClick={() => onRequireKey()}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#E6B3B3] bg-white text-[#781E27] whitespace-nowrap shrink-0"
            >
              <KeyRound className="w-3 h-3" aria-hidden="true" />
              <span>키 설정 열기</span>
            </button>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {items.map((item) => (
          <article
            key={item.id}
            className="bg-white border border-[#DDD7CC] rounded-lg p-6 flex flex-col justify-between space-y-5"
          >
            <div className="space-y-2.5">
              <div className="flex items-center gap-2 text-xs text-[#8C857B]">
                <span>{item.situationLabel}</span>
                <span aria-hidden="true">·</span>
                <span>{item.register === 'ty' ? '친근 (ты)' : '공손 (вы)'}</span>
              </div>
              <h3 className="font-display text-xl font-semibold text-[#2B2825] leading-snug">
                {item.title}
              </h3>
              <p className="text-sm text-[#6E6961] leading-relaxed">
                {item.culturalFocus}
              </p>
            </div>

            <button
              type="button"
              onClick={() => onSelectCurriculumItem(item)}
              className="inline-flex items-center justify-center gap-2 w-full px-4 py-2.5 min-h-[42px] text-xs font-medium rounded-md border border-[#781E27] text-[#781E27] hover:bg-[#781E27] hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              <span>이 주제로 말해보기</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </article>
        ))}
      </div>
    </section>
  );
}
