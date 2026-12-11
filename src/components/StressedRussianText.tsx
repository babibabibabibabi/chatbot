import type { ReactNode } from 'react';

interface StressedRussianTextProps {
  text: string;
  className?: string;
}

export function StressedRussianText({ text, className = '' }: StressedRussianTextProps) {
  const parts: ReactNode[] = [];
  const chars = Array.from(text);

  for (let i = 0; i < chars.length; i++) {
    const current = chars[i];
    const next = chars[i + 1];

    if (next === '\u0301') {
      parts.push(
        <span
          key={`${i}-stressed`}
          className="text-[#781E27] font-semibold underline decoration-[#781E27]/40 decoration-2 underline-offset-4"
        >
          {current}
          {next}
        </span>,
      );
      i++;
    } else {
      parts.push(current);
    }
  }

  return <span className={className}>{parts}</span>;
}
