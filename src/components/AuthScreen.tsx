import { useState } from 'react';
import { AlertCircle, ArrowRight } from 'lucide-react';
import { loginUser, registerUser, type AuthUser } from '../services/authStorage.ts';

interface AuthScreenProps {
  onAuthenticated: (user: AuthUser) => void;
}

export function AuthScreen({ onAuthenticated }: AuthScreenProps) {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function switchMode(nextMode: 'login' | 'signup') {
    setMode(nextMode);
    setErrorMsg(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setErrorMsg(null);
    setSubmitting(true);

    try {
      if (mode === 'login') {
        const res = await loginUser({ username, password });
        if (!res.ok) {
          setErrorMsg(res.error);
          return;
        }
        onAuthenticated(res.user);
      } else {
        const res = await registerUser({ username, password, displayName });
        if (!res.ok) {
          setErrorMsg(res.error);
          return;
        }
        onAuthenticated(res.user);
      }
    } catch {
      setErrorMsg('처리 중 문제가 발생했습니다. 잠시 후 다시 시도해 주세요.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F7F5F0] text-[#2B2825] flex flex-col justify-between px-4 py-10">
      <div className="max-w-[440px] w-full mx-auto my-auto space-y-8">
        {/* MUJI-inspired quiet stationery header */}
        <div className="space-y-2.5">
          <p className="text-xs tracking-wide text-[#6E6961]">
            러시아어 구어체 · 문화 회화 노트
          </p>
          <h1 className="font-display text-4xl font-semibold text-[#2B2825] tracking-tight">
            따보 · мы с тобой
          </h1>
          <p className="text-sm text-[#6E6961] leading-relaxed">
            상황과 호칭(ты / вы)에 맞는 원어민 구어체를 연습하고, 나만의 회화 복습 노트를 차곡차곡 기록해 보세요.
          </p>
        </div>

        {/* Clean matte card */}
        <div className="bg-white border border-[#DDD7CC] rounded-lg p-6 sm:p-8 space-y-6">
          {/* Mode Switcher */}
          <div
            className="grid grid-cols-2 border border-[#DDD7CC] rounded-md p-1 bg-[#EFECE5]"
            role="tablist"
            aria-label="로그인 및 회원가입 전환"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              onClick={() => switchMode('login')}
              className={`py-2 min-h-[38px] text-xs font-medium rounded transition-colors whitespace-nowrap ${
                mode === 'login'
                  ? 'bg-white text-[#781E27] font-semibold'
                  : 'text-[#6E6961] hover:text-[#2B2825]'
              }`}
            >
              로그인
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signup'}
              onClick={() => switchMode('signup')}
              className={`py-2 min-h-[38px] text-xs font-medium rounded transition-colors whitespace-nowrap ${
                mode === 'signup'
                  ? 'bg-white text-[#781E27] font-semibold'
                  : 'text-[#6E6961] hover:text-[#2B2825]'
              }`}
            >
              회원가입
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div className="space-y-1.5">
              <label
                htmlFor="auth-username"
                className="block text-xs font-medium text-[#2B2825]"
              >
                아이디
              </label>
              <input
                id="auth-username"
                type="text"
                autoComplete="username"
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value);
                  if (errorMsg) setErrorMsg(null);
                }}
                placeholder="사용할 아이디를 입력하세요"
                className="w-full min-h-[42px] px-3.5 py-2 text-sm bg-[#F7F5F0] border border-[#DDD7CC] rounded-md text-[#2B2825] placeholder:text-[#8C857B] focus:outline-none focus:border-[#781E27] focus:bg-white transition-colors"
              />
            </div>

            {mode === 'signup' && (
              <div className="space-y-1.5">
                <label
                  htmlFor="auth-displayname"
                  className="block text-xs font-medium text-[#2B2825]"
                >
                  이름 또는 닉네임
                </label>
                <input
                  id="auth-displayname"
                  type="text"
                  autoComplete="name"
                  value={displayName}
                  onChange={(e) => {
                    setDisplayName(e.target.value);
                    if (errorMsg) setErrorMsg(null);
                  }}
                  placeholder="예: 민준 또는 나스탸"
                  className="w-full min-h-[42px] px-3.5 py-2 text-sm bg-[#F7F5F0] border border-[#DDD7CC] rounded-md text-[#2B2825] placeholder:text-[#8C857B] focus:outline-none focus:border-[#781E27] focus:bg-white transition-colors"
                />
              </div>
            )}

            <div className="space-y-1.5">
              <label
                htmlFor="auth-password"
                className="block text-xs font-medium text-[#2B2825]"
              >
                비밀번호
              </label>
              <input
                id="auth-password"
                type="password"
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (errorMsg) setErrorMsg(null);
                }}
                placeholder={
                  mode === 'signup' ? '4자리 이상 입력' : '비밀번호를 입력하세요'
                }
                className="w-full min-h-[42px] px-3.5 py-2 text-sm bg-[#F7F5F0] border border-[#DDD7CC] rounded-md text-[#2B2825] placeholder:text-[#8C857B] focus:outline-none focus:border-[#781E27] focus:bg-white transition-colors"
              />
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="flex items-start gap-2.5 p-3 rounded-md bg-[#FDF2F2] border border-[#F2C6C6] text-xs text-[#8C1D24] leading-relaxed"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{errorMsg}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] text-sm font-medium rounded-md bg-[#781E27] text-white hover:bg-[#5E161D] disabled:opacity-60 transition-colors whitespace-nowrap"
            >
              <span>
                {mode === 'login' ? '로그인하고 연습 시작하기' : '회원가입 후 바로 시작하기'}
              </span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </form>
        </div>

        <p className="text-center text-xs text-[#8C857B]">
          가입한 계정과 저장된 회화 카드는 현재 브라우저에 안전하게 보관됩니다.
        </p>
      </div>
    </div>
  );
}
