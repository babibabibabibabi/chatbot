const GEMINI_SESSION_KEY = 'ttabo_gemini_api_key_v1';

export function getSessionGeminiKey(): string {
  try {
    return window.sessionStorage.getItem(GEMINI_SESSION_KEY)?.trim() ?? '';
  } catch {
    return '';
  }
}

export function setSessionGeminiKey(apiKey: string): void {
  const trimmed = apiKey.trim();
  if (!trimmed) return;
  try {
    window.sessionStorage.setItem(GEMINI_SESSION_KEY, trimmed);
  } catch {
    // Ignore storage errors safely
  }
}

export function clearSessionGeminiKey(): void {
  try {
    window.sessionStorage.removeItem(GEMINI_SESSION_KEY);
  } catch {
    // Ignore storage errors safely
  }
}

export function hasSessionGeminiKey(): boolean {
  return getSessionGeminiKey().length > 0;
}
