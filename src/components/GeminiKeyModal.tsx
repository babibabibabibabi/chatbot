import { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  KeyRound,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react';
import type { GeminiKeyStatus } from '../types/coach.ts';
import {
  clearSessionGeminiKey,
  setSessionGeminiKey,
} from '../services/geminiKeyStorage.ts';

interface GeminiKeyModalProps {
  isOpen: boolean;
  status: GeminiKeyStatus;
  onClose: () => void;
  onStatusChange: (nextStatus: GeminiKeyStatus) => void;
}

export function getGeminiStatusLabel(status: GeminiKeyStatus): string {
  switch (status) {
    case 'verified':
      return '연결 확인됨';
    case 'configured':
      return '세션 저장됨';
    default:
      return '키 미설정';
  }
}

export function GeminiKeyModal({
  isOpen,
  status,
  onClose,
  onStatusChange,
}: GeminiKeyModalProps) {
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const [feedbackOk, setFeedbackOk] = useState<string | null>(null);

  if (!isOpen) return null;

  function handleSaveKey(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = apiKeyInput.trim();
    if (!trimmed) {
      setFeedbackError('Gemini API 키를 입력해 주세요.');
      setFeedbackOk(null);
      return;
    }
    if (trimmed.length < 15 || /\s/.test(trimmed)) {
      setFeedbackError('올바른 형식의 Gemini API 키를 입력해 주세요.');
      setFeedbackOk(null);
      return;
    }

    setSessionGeminiKey(trimmed);
    setApiKeyInput('');
    setFeedbackError(null);
    setFeedbackOk('현재 탭의 sessionStorage에 임시 저장되었습니다. 이제 회화 연습을 시작해 보세요.');
    onStatusChange('configured');
  }

  function handleDeleteKey() {
    clearSessionGeminiKey();
    setApiKeyInput('');
    setFeedbackError(null);
    setFeedbackOk('임시 저장된 API 키를 삭제했습니다.');
    onStatusChange('none');
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-[#2B2825]/45 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gemini-key-modal-title"
    >
      <div className="bg-white border border-[#DDD7CC] rounded-lg max-w-lg w-full p-6 space-y-5">
        <div className="flex items-start justify-between gap-4 pb-3 border-b border-[#DDD7CC]">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs text-[#6E6961]">
              <KeyRound className="w-3.5 h-3.5 text-[#781E27]" aria-hidden="true" />
              <span>현재 상태:</span>
              <span
                className={`font-semibold ${
                  status === 'verified'
                    ? 'text-[#2F5949]'
                    : status === 'configured'
                      ? 'text-[#781E27]'
                      : 'text-[#6E6961]'
                }`}
              >
                {getGeminiStatusLabel(status)}
              </span>
            </div>
            <h2
              id="gemini-key-modal-title"
              className="font-display text-2xl font-semibold text-[#2B2825]"
            >
              Gemini API 키 설정
            </h2>
          </div>

          <button
            type="button"
            onClick={() => {
              setApiKeyInput('');
              onClose();
            }}
            aria-label="설정창 닫기"
            className="p-2 rounded-md text-[#6E6961] hover:text-[#2B2825] hover:bg-[#EFECE5] transition-colors"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="bg-[#F7F5F0] border border-[#DDD7CC] rounded-md p-4 space-y-2 text-xs leading-relaxed text-[#6E6961]">
          <p className="font-semibold text-[#781E27] flex items-center gap-1.5">
            <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>정적 웹사이트(GitHub Pages) 직접 호출 안내</span>
          </p>
          <p>
            입력하신 Gemini API 키는 브라우저의{' '}
            <strong className="text-[#2B2825]">sessionStorage</strong>에만 임시 저장되며, 브라우저 탭을 닫으면 자동으로 사라집니다.
          </p>
          <p>
            별도 서버 없이 브라우저에서 직접 호출하는 방식이므로 공용 PC에서는 사용 후 반드시 ‘키 삭제’를 눌러 주시고, 본인의 키만 사용해 주세요.
          </p>
        </div>

        <form onSubmit={handleSaveKey} className="space-y-3" autoComplete="off">
          <div className="space-y-1.5">
            <label
              htmlFor="gemini-api-key-input"
              className="block text-xs font-medium text-[#2B2825]"
            >
              Gemini API 키 (비밀번호 마스킹)
            </label>
            <input
              id="gemini-api-key-input"
              type="password"
              autoComplete="off"
              value={apiKeyInput}
              onChange={(e) => {
                setApiKeyInput(e.target.value);
                if (feedbackError) setFeedbackError(null);
              }}
              placeholder="AIza... 형태의 본인 Gemini API 키 입력"
              className="w-full min-h-[42px] px-3.5 py-2 text-sm bg-[#F7F5F0] border border-[#DDD7CC] rounded-md text-[#2B2825] placeholder:text-[#8C857B] focus:outline-none focus:border-[#781E27] focus:bg-white"
            />
          </div>

          {feedbackError && (
            <div
              role="alert"
              className="flex items-start gap-2 p-3 rounded-md bg-[#FDF2F2] border border-[#F2C6C6] text-xs text-[#8C1D24]"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{feedbackError}</span>
            </div>
          )}

          {feedbackOk && (
            <div
              role="status"
              className="flex items-start gap-2 p-3 rounded-md bg-[#F2F7F4] border border-[#C6DFD1] text-xs text-[#2F5949]"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{feedbackOk}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2">
            <button
              type="button"
              onClick={handleDeleteKey}
              disabled={status === 'none'}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-medium rounded-md border border-[#DDD7CC] bg-white text-[#6E6961] hover:text-[#8C1D24] hover:bg-[#FDF2F2] disabled:opacity-45 transition-colors whitespace-nowrap shrink-0"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>키 삭제</span>
            </button>

            <div className="flex items-center gap-2 ml-auto">
              <button
                type="button"
                onClick={() => {
                  setApiKeyInput('');
                  onClose();
                }}
                className="px-4 py-2 min-h-[40px] text-xs font-medium rounded-md border border-[#DDD7CC] bg-white text-[#2B2825] hover:bg-[#EFECE5] transition-colors whitespace-nowrap shrink-0"
              >
                닫기
              </button>
              <button
                type="submit"
                className="px-4 py-2 min-h-[40px] text-xs font-medium rounded-md bg-[#781E27] text-white hover:bg-[#5E161D] transition-colors whitespace-nowrap shrink-0"
              >
                임시 저장
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
