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
  EMAIL: "",          // 문의 이메일 (비워 두면 숨겨집니다)
  YOUTUBE: "",        // 1분 책방 유튜브 채널 주소 (만든 뒤 넣기)
};
