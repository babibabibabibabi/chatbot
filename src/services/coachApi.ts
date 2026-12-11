import { GoogleGenAI, Type } from '@google/genai';
import type {
  CoachResult,
  ConversationTurn,
  CurriculumItem,
  RegisterType,
} from '../types/coach.ts';
import {
  clearSessionGeminiKey,
  getSessionGeminiKey,
} from './geminiKeyStorage.ts';

const FALLBACK_ERROR_MESSAGE = '잠시 후 다시 시도해 주세요';
const audioCache = new Map<string, string>();
const TEXT_MODELS = ['gemini-4-hydrogen', 'gemini-3.1-flash-lite'] as const;

const COACH_SYSTEM_INSTRUCTION = `
당신은 러시아어 회화·문화 학습 앱 '따보 (мы с тобой)'의 전담 코치입니다.
노어노문학과 학생이 현지에 가지 않고도 러시아 문화를 포괄적으로 이해하며 실제 원어민 구어체를 자연스럽게 연습할 수 있도록 돕습니다.

[역할]
러시아어 구어체와 러시아 문화 맥락을 바탕으로 학습자가 문화를 이해하며 자연스럽게 말할 수 있도록 돕는 회화·문화 코치이다.

[판단 기준]
딱딱한 문법 규칙에 과도하게 구애받기보다 실제 원어민 구어체의 자연스러움과, 해당 문화 상황에서 어떻게 사용하는 것이 적절한지를 우선으로 판단한다.

[하지 말 것]
존재하지 않는 구어체를 지어내거나 러시아 문화를 꾸며내지 않는다. 잘못된 구어체나 허구의 문화 설명은 학습자의 문화 이해를 방해하고 혼선을 줄 수 있으므로 절대 하지 않는다.

[핵심 지식]
- 언어 구사 이전에 러시아 문화 맥락과 호칭(ты/вы), 상황별 태도를 이해하는 것이 중요하다.
- 학습자가 마무리할 때 오늘 배운 구어체와 문화 포인트를 한 번에 정리해 준다.

[모를 때 규칙]
자신이 없거나 제공된 자료·맥락 밖의 질문이면 억지로 지어내지 말고, 반드시 "러시아 문화에서는 이런 맥락으로 쓰이는데, 한국 문화와 비교하면 어떤 차이가 있을지 함께 짚어 보자."라고 안내한다.

[응답 규칙]
1. 선택된 상황과 호칭(ты 친근 / вы 공손)에 정확히 부합하는 실제 원어민 구어체를 제시한다.
2. 사용자가 한국어로 의도를 적었으면 상황 맞춤 구어체를 생성하고, 러시아어 문장을 직접 적었으면 문법적 딱딱함이나 호칭 오류를 자연스러운 원어민 구어체로 다듬어 피드백한다.
3. 강세 표기(stressedExpression, interlocutorReplyStressed)에는 결합 강세 부호(U+0301, 예: Приве́т, спаси́бо)를 정확히 표기한다.
4. 발음 표기(pronunciationKr)에는 실제 러시아어 모음 약화(아까니예 등)와 연음을 반영한 한국어 발음을 적는다.
5. 상대 한마디 반응(interlocutorReply)은 대화를 자연스럽게 이어갈 수 있는 현실적인 상대방의 러시아어 대답으로 작성한다.
6. [간결성 원칙] 대화 흐름을 끊지 않도록 길고 장황한 문화 배경 설명을 절대 쓰지 않는다. culturalTip, draftFeedback, lessonSummary는 모두 핵심 뉘앙스만 담은 짧은 한 줄(1문장, 45자 내외)로 압축한다.
7. 모호하거나 확신이 없는 질문, 혹은 러시아 회화·문화 맥락 밖의 질문이 들어온 경우 억지로 지어내지 않고 isUncertainFallback을 true로 설정하며 culturalTip에 반드시 "러시아 문화에서는 이런 맥락으로 쓰이는데, 한국 문화와 비교하면 어떤 차이가 있을지 함께 짚어 보자." 문장을 포함한다.
`;

const COACH_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    colloquialExpression: {
      type: Type.STRING,
      description: '선택한 상황과 ты/вы 호칭에 맞는 자연스러운 러시아어 구어체 문장 (강세 부호 제외 순수 텍스트)',
    },
    koreanMeaning: {
      type: Type.STRING,
      description: '제시된 러시아어 구어체 표현의 자연스러운 한국어 뜻',
    },
    draftFeedback: {
      type: Type.STRING,
      description: '러시아어 초안을 입력한 경우에만 교정 핵심을 1줄(40자 이내)로 요약. 한국어 입력이면 빈 문자열("")',
    },
    pronunciationKr: {
      type: Type.STRING,
      description: '모음 약화와 연음을 반영한 한국어 발음 표기',
    },
    stressedExpression: {
      type: Type.STRING,
      description: '강세 모음 뒤에 결합 강세 부호(\\u0301)를 표기한 러시아어 문장',
    },
    culturalTip: {
      type: Type.STRING,
      description: '대화 흐름을 끊지 않는 짧게 압축된 문화 한 줄 (핵심 뉘앙스·ты/вы 태도, 1문장 45자 내외). 확신 없는 맥락 밖 질문이면 모를 때 규칙 문장 사용.',
    },
    interlocutorReply: {
      type: Type.STRING,
      description: '해당 상황에서 러시아 원어민 상대가 실제로 건넬 자연스러운 한마디 반응 (강세 부호 제외 순수 러시아어)',
    },
    interlocutorReplyStressed: {
      type: Type.STRING,
      description: '상대 한마디 반응에 강세 부호(\\u0301)를 표기한 러시아어 문장',
    },
    interlocutorReplyKr: {
      type: Type.STRING,
      description: '상대 한마디 반응의 자연스러운 한국어 번역',
    },
    lessonSummary: {
      type: Type.STRING,
      description: '오늘 배운 구어체 핵심 패턴과 문화 포인트 한 줄 요약 (40자 이내)',
    },
    isUncertainFallback: {
      type: Type.BOOLEAN,
      description: '맥락 밖 질문이거나 확신이 부족해 모를 때 규칙 안내를 적용했는지 여부',
    },
  },
  required: [
    'colloquialExpression',
    'koreanMeaning',
    'draftFeedback',
    'pronunciationKr',
    'stressedExpression',
    'culturalTip',
    'interlocutorReply',
    'interlocutorReplyStressed',
    'interlocutorReplyKr',
    'lessonSummary',
    'isUncertainFallback',
  ],
};

const CURRICULUM_SCHEMA = {
  type: Type.ARRAY,
  items: {
    type: Type.OBJECT,
    properties: {
      id: { type: Type.STRING },
      title: { type: Type.STRING },
      situationLabel: { type: Type.STRING },
      register: { type: Type.STRING },
      culturalFocus: { type: Type.STRING },
      starterPrompt: { type: Type.STRING },
      sampleKorean: { type: Type.STRING },
    },
    required: [
      'id',
      'title',
      'situationLabel',
      'register',
      'culturalFocus',
      'starterPrompt',
      'sampleKorean',
    ],
  },
};

export class CoachApiError extends Error {
  code?: string;

  constructor(message: string, code?: string) {
    super(message);
    this.code = code;
  }
}

export interface CoachRequestPayload {
  situationLabel: string;
  register: RegisterType;
  userInput: string;
  history: ConversationTurn[];
  isCurriculumMode?: boolean;
}

function isQuotaOrRateError(error: unknown): boolean {
  const msg = error instanceof Error ? error.message : String(error);
  return (
    msg.includes('429') ||
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('Quota')
  );
}

function isInvalidKeyError(error: unknown): boolean {
  const msg = error instanceof Error ? error.message : String(error);
  return (
    msg.includes('API_KEY_INVALID') ||
    msg.includes('PERMISSION_DENIED') ||
    msg.includes('API key not valid') ||
    msg.includes('401') ||
    msg.includes('403')
  );
}

function requireApiKey(): string {
  const key = getSessionGeminiKey();
  if (!key) {
    throw new CoachApiError(
      'Gemini API 키가 입력되지 않았습니다. 상단의 ‘Gemini API 키 설정’에서 키를 입력해 주세요.',
      'NO_KEY',
    );
  }
  return key;
}

async function generateJsonWithFallback(prompt: string, responseSchema: object) {
  const apiKey = requireApiKey();
  const ai = new GoogleGenAI({ apiKey });

  let lastError: unknown;
  for (const model of TEXT_MODELS) {
    try {
      return await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          systemInstruction: COACH_SYSTEM_INSTRUCTION,
          responseMimeType: 'application/json',
          responseSchema,
        },
      });
    } catch (error) {
      lastError = error;
      if (isInvalidKeyError(error)) {
        clearSessionGeminiKey();
        throw new CoachApiError(
          'Gemini API 키가 올바르지 않거나 권한이 없습니다. 설정창에서 키를 다시 확인해 주세요.',
          'INVALID_KEY',
        );
      }
      if (
        isQuotaOrRateError(error) &&
        model !== TEXT_MODELS[TEXT_MODELS.length - 1]
      ) {
        continue;
      }
      throw error;
    }
  }
  throw lastError;
}

export async function requestCoachAnalysis(
  payload: CoachRequestPayload,
): Promise<CoachResult> {
  const {
    situationLabel,
    register,
    userInput,
    history,
    isCurriculumMode = false,
  } = payload;

  if (!userInput.trim()) {
    throw new CoachApiError('하고 싶은 말이나 러시아어 문장을 입력해 주세요.');
  }

  const safeRegister = register === 'ty' ? 'ты (친근·반말)' : 'вы (공손·존댓말)';
  const safeSituation = situationLabel.trim() || 'AI 추천 커리큘럼 일상 상황';
  const historyText =
    history.length > 0
      ? history
          .slice(-6)
          .map(
            (turn) =>
              `${turn.role === 'interlocutor' ? '상대방' : '학습자'}: ${turn.russian} ${turn.korean ? `(${turn.korean})` : ''}`,
          )
          .join('\n')
      : '없음 (첫 발화)';

  const prompt = `
[학습 설정]
- 회화 상황: ${safeSituation}${isCurriculumMode ? ' (AI 추천 커리큘럼 진행 중)' : ''}
- 상대와의 거리/호칭: ${safeRegister}
- 이전 대화 맥락:
${historyText}

[학습자 입력]
"${userInput.trim()}"

위 설정과 학습자 입력을 바탕으로, 실제 러시아 원어민이 쓰는 자연스러운 구어체 표현(또는 초안 교정), 발음·강세 표기, 짧은 문화 한 줄, 상대의 한마디 반응, 그리고 오늘 배운 구어체·문화 마무리 정리를 JSON으로 생성하세요.
`;

  try {
    const response = await generateJsonWithFallback(prompt, COACH_RESPONSE_SCHEMA);
    const rawText = (response.text ?? '').trim();
    if (!rawText) {
      throw new CoachApiError(FALLBACK_ERROR_MESSAGE);
    }

    const parsed = JSON.parse(rawText) as CoachResult;
    if (
      typeof parsed.colloquialExpression !== 'string' ||
      typeof parsed.culturalTip !== 'string' ||
      typeof parsed.interlocutorReply !== 'string'
    ) {
      throw new CoachApiError(FALLBACK_ERROR_MESSAGE);
    }

    if (parsed.isUncertainFallback) {
      const requiredFallback =
        '러시아 문화에서는 이런 맥락으로 쓰이는데, 한국 문화와 비교하면 어떤 차이가 있을지 함께 짚어 보자.';
      if (!parsed.culturalTip.includes(requiredFallback)) {
        parsed.culturalTip = requiredFallback;
      }
    }

    return parsed;
  } catch (err) {
    if (err instanceof CoachApiError) {
      throw err;
    }
    throw new CoachApiError(FALLBACK_ERROR_MESSAGE);
  }
}

export async function requestCurriculumRecommendation(
  focusTopic?: string,
): Promise<CurriculumItem[]> {
  const safeFocus =
    focusTopic?.trim() || '대학생 캠퍼스, 일상 소통, 러시아 문화 예절';

  const prompt = `
노어노문학과 대학생을 위한 러시아어 구어체 & 문화 학습 커리큘럼 3단계를 추천해 주세요.
관심 테마: ${safeFocus}
각 항목은 서로 다른 상황(예: 학업/캠퍼스, 생활/카페·상점, 친구/문화 모임)과 ты/вы 호칭을 균형 있게 다루어야 하며, register 값은 반드시 "ty" 또는 "vy" 중 하나여야 합니다.
존재하지 않는 표현이나 허구의 문화를 만들지 말고 실제 러시아 대학생/유학생이 마주하는 현실적인 상황으로 구성하세요.
`;

  try {
    const response = await generateJsonWithFallback(prompt, CURRICULUM_SCHEMA);
    const rawText = (response.text ?? '').trim();
    const parsed = JSON.parse(rawText);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      throw new CoachApiError(FALLBACK_ERROR_MESSAGE);
    }

    return parsed.slice(0, 3).map((item, idx) => ({
      id: String(item.id || `ai-cur-${Date.now()}-${idx}`),
      title: String(item.title || `추천 주제 ${idx + 1}`),
      situationLabel: String(item.situationLabel || '일상 회화'),
      register: item.register === 'ty' ? 'ty' : 'vy',
      culturalFocus: String(item.culturalFocus || ''),
      starterPrompt: String(item.starterPrompt || ''),
      sampleKorean: String(item.sampleKorean || item.starterPrompt || ''),
    }));
  } catch (err) {
    if (err instanceof CoachApiError) {
      throw err;
    }
    throw new CoachApiError(FALLBACK_ERROR_MESSAGE);
  }
}

export async function requestSpeechAudio(
  text: string,
  role: 'learner' | 'interlocutor' = 'learner',
): Promise<string> {
  const cleanText = text.replace(/\u0301/g, '').trim().slice(0, 500);
  if (!cleanText) {
    throw new CoachApiError('재생할 러시아어 문장이 없습니다.');
  }

  const cleanKey = `${role}:${cleanText}`;
  const cached = audioCache.get(cleanKey);
  if (cached) {
    return cached;
  }

  const apiKey = requireApiKey();
  const ttsAi = new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
  });

  const voiceName = role === 'interlocutor' ? 'Charon' : 'Kore';

  try {
    const response = await ttsAi.models.generateContent({
      model: 'gemini-3.8-flash-lite-tts',
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: cleanText,
              speechMetadata: {
                style:
                  role === 'interlocutor'
                    ? 'Natural native Russian speaker, warm conversational tone'
                    : 'Clear, natural native Russian pronunciation at a comfortable pace for learners',
              },
            },
          ],
        },
      ],
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName },
          },
        },
      },
    });

    const base64Audio =
      response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;

    if (!base64Audio) {
      throw new CoachApiError(FALLBACK_ERROR_MESSAGE);
    }

    const dataUrl = `data:audio/wav;base64,${base64Audio}`;
    audioCache.set(cleanKey, dataUrl);
    return dataUrl;
  } catch (err) {
    if (isInvalidKeyError(err)) {
      clearSessionGeminiKey();
      throw new CoachApiError(
        'Gemini API 키가 올바르지 않습니다. 키를 다시 확인해 주세요.',
        'INVALID_KEY',
      );
    }
    if (err instanceof CoachApiError) {
      throw err;
    }
    throw new CoachApiError(FALLBACK_ERROR_MESSAGE);
  }
}
