import { useState } from 'react';
import {
  Bookmark,
  BookmarkCheck,
  Check,
  Copy,
  CornerDownRight,
} from 'lucide-react';
import type { ConversationEntry } from '../types/coach.ts';
import { AudioPlayButton } from './AudioPlayButton.tsx';
import { StressedRussianText } from './StressedRussianText.tsx';

interface ResultCardProps {
  entry: ConversationEntry;
  turnNumber: number;
  isSaved: boolean;
  onSaveCard: (entry: ConversationEntry) => void;
  onReplyClick: (entry: ConversationEntry) => void;
}

export function ResultCard({
  entry,
  turnNumber,
  isSaved,
  onSaveCard,
  onReplyClick,
}: ResultCardProps) {
  const [copied, setCopied] = useState(false);
  const { result } = entry;
  const registerLabel = entry.register === 'ty' ? '친근 ты' : '공손 вы';

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(result.colloquialExpression);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  }

  return (
    <article className="space-y-3.5">
      <div className="flex items-center justify-between gap-3 text-xs text-[#6E6961]">
        <div className="flex items-center gap-2">
          <span className="font-mono-num font-semibold text-[#781E27]">
            {String(turnNumber).padStart(2, '0')}
          </span>
          <span aria-hidden="true">·</span>
          <span>{entry.situationLabel}</span>
          <span aria-hidden="true">·</span>
          <span>{registerLabel}</span>
        </div>
        <span className="truncate max-w-[240px]">“{entry.userInput}”</span>
      </div>

      {/* Learner expression + compressed 1-line cultural nuance */}
      <div className="bg-white border border-[#DDD7CC] rounded-lg p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1 flex-1 min-w-[220px]">
            <p className="text-xs font-medium text-[#781E27]">나의 한마디</p>
            <p className="font-display text-2xl sm:text-3xl font-semibold text-[#2B2825] leading-snug">
              <StressedRussianText
                text={result.stressedExpression || result.colloquialExpression}
              />
            </p>
            <p className="text-sm text-[#6E6961]">{result.koreanMeaning}</p>
          </div>
          <AudioPlayButton
            text={result.colloquialExpression}
            role="learner"
            label="내 문장 듣기"
          />
        </div>

        <div className="pt-3.5 border-t border-[#DDD7CC] space-y-2 text-xs sm:text-sm">
          <p className="text-[#6E6961]">
            <span className="font-semibold text-[#2B2825] mr-2">발음</span>
            <span>{result.pronunciationKr}</span>
          </p>

          {result.draftFeedback && result.draftFeedback.trim().length > 0 && (
            <p className="text-[#6E6961]">
              <span className="font-semibold text-[#2B2825] mr-2">교정</span>
              <span>{result.draftFeedback}</span>
            </p>
          )}

          <p className="text-[#2B2825]">
            <span className="font-semibold text-[#781E27] mr-2">문화 한 줄</span>
            <span>{result.culturalTip}</span>
          </p>
        </div>
      </div>

      {/* Interlocutor dialogue bubble */}
      <div className="bg-[#EFECE5] border border-[#DDD7CC] rounded-lg p-5 space-y-3 sm:ml-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1 flex-1 min-w-[220px]">
            <p className="text-xs font-medium text-[#6E6961]">상대방의 대답</p>
            <p className="font-display text-xl sm:text-2xl font-semibold text-[#2B2825] leading-snug">
              <StressedRussianText
                text={result.interlocutorReplyStressed || result.interlocutorReply}
              />
            </p>
            <p className="text-sm text-[#6E6961]">{result.interlocutorReplyKr}</p>
          </div>
          <AudioPlayButton
            text={result.interlocutorReply}
            role="interlocutor"
            label="상대 말 듣기"
          />
        </div>

        <p className="pt-2.5 border-t border-[#DDD7CC] text-xs text-[#2F5949]">
          <span className="font-semibold">핵심 정리 · </span>
          <span className="text-[#2B2825]">{result.lessonSummary}</span>
        </p>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <button
            type="button"
            onClick={() => onReplyClick(entry)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-medium rounded-md bg-[#781E27] text-white hover:bg-[#5E161D] transition-colors whitespace-nowrap shrink-0"
          >
            <CornerDownRight className="w-3.5 h-3.5" aria-hidden="true" />
            <span>이 말에 답장하기</span>
          </button>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-medium rounded-md border border-[#DDD7CC] bg-white text-[#2B2825] hover:bg-[#F7F5F0] transition-colors whitespace-nowrap shrink-0"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-[#2F5949]" aria-hidden="true" />
            ) : (
              <Copy className="w-3.5 h-3.5 text-[#6E6961]" aria-hidden="true" />
            )}
            <span>{copied ? '복사됨' : '문장 복사'}</span>
          </button>

          <button
            type="button"
            onClick={() => onSaveCard(entry)}
            disabled={isSaved}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
              isSaved
                ? 'border-[#2F5949]/30 bg-white text-[#2F5949]'
                : 'border-[#DDD7CC] bg-white text-[#2B2825] hover:bg-[#F7F5F0]'
            }`}
          >
            {isSaved ? (
              <BookmarkCheck className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <Bookmark className="w-3.5 h-3.5 text-[#781E27]" aria-hidden="true" />
            )}
            <span>{isSaved ? '저장됨' : '회화 카드 저장'}</span>
          </button>
        </div>
      </div>
    </article>
  );
}
