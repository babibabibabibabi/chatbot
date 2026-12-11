import { useState } from 'react';
import { Check, Copy, Trash2 } from 'lucide-react';
import type { RegisterType, SavedCard } from '../types/coach.ts';
import { AudioPlayButton } from './AudioPlayButton.tsx';
import { StressedRussianText } from './StressedRussianText.tsx';

interface SavedArchiveSectionProps {
  ownerName: string;
  cards: SavedCard[];
  onDeleteCard: (id: string) => void;
  onGoToPractice: () => void;
}

export function SavedArchiveSection({
  ownerName,
  cards,
  onDeleteCard,
  onGoToPractice,
}: SavedArchiveSectionProps) {
  const [filter, setFilter] = useState<'all' | RegisterType>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filteredCards = cards.filter((card) =>
    filter === 'all' ? true : card.register === filter,
  );

  async function handleCopy(card: SavedCard) {
    try {
      await navigator.clipboard.writeText(card.colloquialExpression);
      setCopiedId(card.id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Ignore clipboard failure
    }
  }

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-4 border-b border-[#DDD7CC]">
        <div className="space-y-1">
          <h2 className="font-display text-3xl font-semibold text-[#2B2825]">
            {ownerName}님의 회화 카드 보관함
          </h2>
          <p className="text-sm text-[#6E6961]">
            총 <span className="font-mono-num font-medium text-[#2B2825]">{cards.length}</span>개의 구어체·문화 노트가 계정에 저장되어 있습니다.
          </p>
        </div>

        <div
          className="inline-flex items-center gap-1 p-1 bg-[#EFECE5] rounded-md border border-[#DDD7CC]"
          role="tablist"
          aria-label="호칭별 회화 카드 필터"
        >
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`px-3.5 py-1.5 min-h-[36px] text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
              filter === 'all'
                ? 'bg-white text-[#2B2825] font-semibold'
                : 'text-[#6E6961] hover:text-[#2B2825]'
            }`}
          >
            전체 ({cards.length})
          </button>
          <button
            type="button"
            onClick={() => setFilter('ty')}
            className={`px-3.5 py-1.5 min-h-[36px] text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
              filter === 'ty'
                ? 'bg-white text-[#2B2825] font-semibold'
                : 'text-[#6E6961] hover:text-[#2B2825]'
            }`}
          >
            친근 ты
          </button>
          <button
            type="button"
            onClick={() => setFilter('vy')}
            className={`px-3.5 py-1.5 min-h-[36px] text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
              filter === 'vy'
                ? 'bg-white text-[#2B2825] font-semibold'
                : 'text-[#6E6961] hover:text-[#2B2825]'
            }`}
          >
            공손 вы
          </button>
        </div>
      </div>

      {filteredCards.length === 0 ? (
        <div className="bg-white border border-[#DDD7CC] rounded-lg p-10 text-center space-y-4">
          <p className="font-display text-2xl font-semibold text-[#2B2825]">
            아직 저장된 회화 카드가 없습니다
          </p>
          <p className="text-sm text-[#6E6961] max-w-md mx-auto leading-relaxed">
            회화 연습실에서 대화를 나눈 뒤 ‘회화 카드 저장’ 버튼을 누르면 {ownerName}님의 복습 노트에 차곡차곡 쌓입니다.
          </p>
          <div>
            <button
              type="button"
              onClick={onGoToPractice}
              className="inline-flex items-center justify-center px-5 py-2.5 min-h-[42px] text-xs font-medium rounded-md bg-[#781E27] text-white hover:bg-[#5E161D] transition-colors whitespace-nowrap shrink-0"
            >
              회화 연습하러 가기
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {filteredCards.map((card) => (
            <article
              key={card.id}
              className="bg-white border border-[#DDD7CC] rounded-lg p-6 flex flex-col justify-between space-y-5"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2 text-xs text-[#6E6961]">
                  <div className="flex items-center gap-2">
                    <span>{card.situationLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span>{card.register === 'ty' ? '친근 (ты)' : '공손 (вы)'}</span>
                  </div>
                  <span className="font-mono-num text-[#8C857B]">
                    {new Date(card.createdAt).toLocaleDateString('ko-KR')}
                  </span>
                </div>

                <div className="space-y-1.5">
                  <p className="font-display text-2xl font-semibold text-[#2B2825] leading-snug">
                    <StressedRussianText
                      text={card.stressedExpression || card.colloquialExpression}
                    />
                  </p>
                  <p className="text-sm text-[#6E6961]">{card.koreanMeaning}</p>
                  <p className="text-xs text-[#8C857B]">발음: {card.pronunciationKr}</p>
                </div>

                <div className="bg-[#F7F5F0] border border-[#DDD7CC] rounded-md p-3.5 space-y-1">
                  <h4 className="text-xs font-semibold text-[#781E27]">문화 팁</h4>
                  <p className="text-xs leading-relaxed text-[#2B2825]">
                    {card.culturalTip}
                  </p>
                </div>

                <div className="text-xs leading-relaxed text-[#6E6961]">
                  <span className="font-semibold text-[#2B2825]">상대 반응: </span>
                  <span className="font-display text-sm text-[#2B2825]">
                    {card.interlocutorReply}
                  </span>{' '}
                  ({card.interlocutorReplyKr})
                </div>

                <div className="pt-2 border-t border-[#DDD7CC] text-xs text-[#2F5949]">
                  <span className="font-semibold">정리: </span>
                  <span className="text-[#2B2825]">{card.lessonSummary}</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                <div className="flex flex-wrap items-center gap-2">
                  <AudioPlayButton
                    text={card.colloquialExpression}
                    role="learner"
                    label="발음 듣기"
                  />
                  <button
                    type="button"
                    onClick={() => handleCopy(card)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-medium rounded-md border border-[#DDD7CC] bg-white text-[#2B2825] hover:bg-[#EFECE5] transition-colors whitespace-nowrap shrink-0"
                  >
                    {copiedId === card.id ? (
                      <Check className="w-3.5 h-3.5 text-[#2F5949]" aria-hidden="true" />
                    ) : (
                      <Copy className="w-3.5 h-3.5 text-[#6E6961]" aria-hidden="true" />
                    )}
                    <span>{copiedId === card.id ? '복사됨' : '복사'}</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => onDeleteCard(card.id)}
                  aria-label="회화 카드 삭제"
                  className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] text-xs font-medium rounded-md text-[#8C857B] hover:text-[#8C1D24] hover:bg-[#FDF2F2] transition-colors whitespace-nowrap shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>삭제</span>
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
