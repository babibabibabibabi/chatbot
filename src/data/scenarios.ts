import type { CurriculumItem, SituationCategory } from '../types/coach.ts';

export const SITUATION_CATEGORIES: SituationCategory[] = [
  {
    id: 'professor',
    label: '교수님께 연락',
    russianLabel: 'Обращение к преподавателю',
    defaultRegister: 'vy',
    culturalHint: '문화 한 줄: 교수님께는 이름+부칭과 Вы를 함께 쓰는 것이 기본입니다.',
    quickPrompts: [
      {
        label: '과제 기한 문의',
        text: '교수님, 죄송하지만 이번 리포트 제출 기한을 하루만 늦춰 주실 수 있을까요?',
      },
      {
        label: '러시아어 초안 점검',
        text: 'Извините, профессор. Я могу сдать домашнее задание завтра?',
      },
    ],
  },
  {
    id: 'cafe',
    label: '카페 주문',
    russianLabel: 'В кофейне',
    defaultRegister: 'vy',
    culturalHint: '문화 한 줄: "Дайте" 대신 "Можно мне...?"가 훨씬 자연스럽습니다.',
    quickPrompts: [
      {
        label: '라떼 오트밀크 변경',
        text: '아이스 라떼 한 잔 주시고, 우유는 귀리우유로 바꿔 주세요.',
      },
      {
        label: '러시아어 초안 점검',
        text: 'Дайте мне пожалуйста один капучино с собой.',
      },
    ],
  },
  {
    id: 'restaurant',
    label: '식당 주문·계산',
    russianLabel: 'В ресторане',
    defaultRegister: 'vy',
    culturalHint: '문화 한 줄: 직원을 부를 땐 눈맞춤 뒤 "Простите, пожалуйста"로 시작하세요.',
    quickPrompts: [
      {
        label: '메뉴 추천 & 계산',
        text: '여기서 제일 잘 나가는 전통 요리가 뭐예요? 그리고 계산서 좀 부탁드려요.',
      },
      {
        label: '러시아어 초안 점검',
        text: 'Можно счет, пожалуйста? Я хочу платить картой.',
      },
    ],
  },
  {
    id: 'friend',
    label: '친구와 일상 대화',
    russianLabel: 'Разговор с другом',
    defaultRegister: 'ty',
    culturalHint: '문화 한 줄: 또래 친구(ты) 사이에서는 솔직한 근황 리액션이 자연스럽습니다.',
    quickPrompts: [
      {
        label: '주말 약속 잡기',
        text: '이번 주말에 별일 없으면 같이 커피 마시면서 시험 준비할래?',
      },
      {
        label: '러시아어 초안 점검',
        text: 'Привет! Что ты делаешь на выходных? Пойдем в кафе.',
      },
    ],
  },
  {
    id: 'presentation',
    label: '세미나·수업 발표',
    russianLabel: 'Выступление на семинаре',
    defaultRegister: 'vy',
    culturalHint: '문화 한 줄: 질의응답 시 "Спасибо за вопрос" 한마디로 여유를 보입니다.',
    quickPrompts: [
      {
        label: '발표 시작 & 질문 받기',
        text: '오늘 제 발표 주제는 러시아 문학 속 상트페테르부르크입니다. 궁금한 점 있으면 편하게 질문해 주세요.',
      },
      {
        label: '러시아어 초안 점검',
        text: 'Сегодня я хочу рассказать про русскую культуру. Есть вопросы?',
      },
    ],
  },
  {
    id: 'interview',
    label: '면접·인턴 지원',
    russianLabel: 'Собеседование',
    defaultRegister: 'vy',
    culturalHint: '문화 한 줄: 과도한 겸손보다 경험과 동기를 또렷한 Вы로 말하는 편이 좋습니다.',
    quickPrompts: [
      {
        label: '지원 동기 어필',
        text: '러시아어와 한국 문화 사이의 가교 역할을 하고 싶어서 이번 인턴십에 지원했습니다.',
      },
      {
        label: '러시아어 초안 점검',
        text: 'Я учу русский язык 3 года и хочу работать в вашей компании.',
      },
    ],
  },
];

export const DEFAULT_CURRICULUM: CurriculumItem[] = [
  {
    id: 'cur-1',
    title: '01. 교수님 연구실 방문과 정중한 부탁',
    situationLabel: '교수님께 연락',
    register: 'vy',
    culturalFocus: '부칭(Отчество) 호칭과 부담을 줄이는 완곡 구어체 ("Не могли бы вы...")',
    starterPrompt: '교수님, 잠깐 시간 괜찮으시면 졸업 논문 주제 관련해서 여쭤봐도 될까요?',
    sampleKorean: '교수님, 잠깐 시간 괜찮으시면 졸업 논문 주제 관련해서 여쭤봐도 될까요?',
  },
  {
    id: 'cur-2',
    title: '02. 모스크바 동네 카페에서 자연스럽게 주문하기',
    situationLabel: '카페 주문',
    register: 'vy',
    culturalFocus: '"Дайте" 명령형 대신 실제 원어민이 쓰는 "Можно мне..." / "Будьте добры" 어조',
    starterPrompt: '따뜻한 아메리카노 한 잔이랑 크루아상 하나 포장해 주세요.',
    sampleKorean: '따뜻한 아메리카노 한 잔이랑 크루아상 하나 포장해 주세요.',
  },
  {
    id: 'cur-3',
    title: '03. 기숙사·학과 친구와 안부 묻고 약속 잡기',
    situationLabel: '친구와 일상 대화',
    register: 'ty',
    culturalFocus: '교과서 "Нормально"를 넘어서는 실제 대학생 구어체 리액션과 ты 거리감',
    starterPrompt: '어제 시험 잘 봤어? 끝나고 배고프면 같이 저녁 먹으러 가자.',
    sampleKorean: '어제 시험 잘 봤어? 끝나고 배고프면 같이 저녁 먹으러 가자.',
  },
];
