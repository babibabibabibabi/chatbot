export function CulturalGuideSection() {
  const quickRules = [
    {
      index: '01',
      label: '교수님 · 공손 вы',
      phrase: 'Здравствуйте, Анна Сергеевна!',
      oneLiner: '직함(Профессор) 대신 «이름+부칭»과 Вы를 함께 씁니다.',
    },
    {
      index: '02',
      label: '카페·식당 주문',
      phrase: 'Можно мне латте, пожалуйста?',
      oneLiner: '«Дайте(주세요)»보다 «Можно мне(될까요)»가 훨씬 부드럽습니다.',
    },
    {
      index: '03',
      label: '친구 안부 · 친근 ты',
      phrase: 'Как ты? — Да потихоньку.',
      oneLiner: '가벼운 인사치레보다 솔직한 근황을 한마디 보태는 편입니다.',
    },
    {
      index: '04',
      label: '거리감 전환',
      phrase: 'Можно на «ты»?',
      oneLiner: '친해지기 전까지는 상대 동의 없이 ты로 먼저 바꾸지 않습니다.',
    },
  ];

  return (
    <section className="space-y-6">
      <div className="space-y-1.5 pb-4 border-b border-[#DDD7CC]">
        <h2 className="font-display text-3xl font-semibold text-[#2B2825]">
          실전 문화 한 줄 노트
        </h2>
        <p className="text-sm text-[#6E6961]">
          긴 설명 없이 바로 입에 붙이는 상황별 핵심 뉘앙스만 모았습니다.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {quickRules.map((item) => (
          <article
            key={item.index}
            className="bg-white border border-[#DDD7CC] rounded-lg p-5 space-y-2"
          >
            <div className="flex items-center gap-2 text-xs text-[#781E27]">
              <span className="font-mono-num font-semibold">{item.index}</span>
              <span aria-hidden="true">·</span>
              <span className="font-medium text-[#6E6961]">{item.label}</span>
            </div>
            <p className="font-display text-xl font-semibold text-[#2B2825]">
              {item.phrase}
            </p>
            <p className="text-sm text-[#6E6961]">{item.oneLiner}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
