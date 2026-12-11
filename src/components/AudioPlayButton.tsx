import { useEffect, useRef, useState } from 'react';
import { Loader2, Square, Volume2 } from 'lucide-react';
import { requestSpeechAudio } from '../services/coachApi.ts';

interface AudioPlayButtonProps {
  text: string;
  role?: 'learner' | 'interlocutor';
  label?: string;
}

export function AudioPlayButton({
  text,
  role = 'learner',
  label = '발음 듣기',
}: AudioPlayButtonProps) {
  const [status, setStatus] = useState<'idle' | 'loading' | 'playing' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  async function handleTogglePlay() {
    if (status === 'playing' && audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      setStatus('idle');
      return;
    }

    setStatus('loading');
    setErrorMsg(null);

    try {
      const audioSrc = await requestSpeechAudio(text, role);
      if (audioRef.current) {
        audioRef.current.pause();
      }
      const audio = new Audio(audioSrc);
      audioRef.current = audio;

      audio.onended = () => setStatus('idle');
      audio.onerror = () => {
        setStatus('error');
        setErrorMsg('잠시 후 다시 시도해 주세요');
      };

      await audio.play();
      setStatus('playing');
    } catch (err) {
      setStatus('error');
      setErrorMsg(
        err instanceof Error && err.message
          ? err.message
          : '잠시 후 다시 시도해 주세요',
      );
    }
  }

  return (
    <div className="inline-flex flex-col items-start gap-1">
      <button
        type="button"
        onClick={handleTogglePlay}
        disabled={status === 'loading'}
        className={`inline-flex items-center gap-2 px-3.5 py-2 min-h-[40px] text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#781E27] ${
          status === 'playing'
            ? 'bg-[#781E27] text-white border-[#781E27]'
            : 'bg-white text-[#2B2825] border-[#DDD7CC] hover:bg-[#EFECE5]'
        } disabled:opacity-60`}
      >
        {status === 'loading' ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
        ) : status === 'playing' ? (
          <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
        ) : (
          <Volume2 className="w-3.5 h-3.5 text-[#781E27]" aria-hidden="true" />
        )}
        <span>
          {status === 'loading'
            ? '음성 준비 중'
            : status === 'playing'
              ? '재생 중지'
              : label}
        </span>
      </button>
      {status === 'error' && errorMsg && (
        <span className="text-xs text-[#8C1D24]" role="status">
          {errorMsg}
        </span>
      )}
    </div>
  );
}
