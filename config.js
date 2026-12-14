// 1분 책방 의뢰 페이지 설정
// Supabase 연결 정보는 '쇼츠 도우미'(shorts_web/config.js)와 같은 프로젝트를 씁니다.
// anon(publishable) 키는 공개용이라 웹에 올려도 안전합니다. service_role 키는 절대 넣지 마세요!
window.BOOK_CONFIG = {
  SUPABASE_URL: "https://xkkpurtkfgxjuslvatoh.supabase.co",
  SUPABASE_ANON_KEY: "sb_publishable_CCs9UmDwjX8OTvl8uVrm-Q_vEsMgq6D",
  BUCKET: "manuscripts",

  // 연락처
  PHONE: "010-4540-2549",
  KAKAO: "",          // 카카오톡 오픈채팅 주소 (비워 두면 버튼이 숨겨집니다)
  EMAIL: "007zava@gmail.com",        // 문의 이메일 (비워 두면 숨겨집니다)
  YOUTUBE: "",        // 1분 책방 유튜브 채널 주소 (만든 뒤 넣기)

  // 제작 사례 실적: 실제로 확인된 숫자만 넣으세요. 비워 두면 실적 칸이 숨겨집니다.
  STATS: {
    VIEWS: "1만 회 돌파",    // 예: "1.2만 회"
    SALES: "500권 이상",     // 예: "100권 이상"
    SOURCE: "2026년 12월 기준",
  },
};
