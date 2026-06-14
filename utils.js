const restaurants = require("./data/restaurants");

// ─── 거리 계산 (Haversine) ───────────────────────────
function calcDistance(lat1, lng1, lat2, lng2) {
  const R = 6371; // km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// ─── 영업 여부 확인 ───────────────────────────────────
// 이탈리아 시간(UTC+2 여름 / UTC+1 겨울) — 여기선 단순 로컬 Date 사용
// 실제 서비스에서는 luxon 등으로 IANA timezone("Europe/Rome") 처리 권장
function isOpen(restaurant, now = new Date()) {
  const dayNames = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
  const dayKey = dayNames[now.getDay()];
  const slots = restaurant.hours[dayKey];

  if (!slots) return false; // 휴무

  // 시간 → 분 변환
  const toMin = (str) => {
    const [h, m] = str.split(":").map(Number);
    return h * 60 + m;
  };

  const currentMin = now.getHours() * 60 + now.getMinutes();

  // slots는 ["HH:MM","HH:MM"] 또는 [["HH:MM","HH:MM"], ["HH:MM","HH:MM"]]
  const normalizedSlots =
    typeof slots[0] === "string" ? [slots] : slots;

  return normalizedSlots.some(([open, close]) => {
    const openMin = toMin(open);
    let closeMin = toMin(close);
    // 자정 넘어가는 경우 (예: 23:00 ~ 01:30)
    if (closeMin < openMin) closeMin += 24 * 60;
    const adjusted =
      closeMin > 24 * 60 && currentMin < openMin
        ? currentMin + 24 * 60
        : currentMin;
    return adjusted >= openMin && adjusted < closeMin;
  });
}

// ─── 다음 영업 시간 텍스트 ────────────────────────────
function nextOpenText(restaurant, now = new Date()) {
  const dayNames = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
  const dayKo = ["일", "월", "화", "수", "목", "금", "토"];
  for (let i = 1; i <= 7; i++) {
    const d = (now.getDay() + i) % 7;
    const slots = restaurant.hours[dayNames[d]];
    if (slots) {
      const firstSlot = typeof slots[0] === "string" ? slots : slots[0];
      return `다음 영업: ${dayKo[d]}요일 ${firstSlot[0]}`;
    }
  }
  return "영업 정보 없음";
}

// ─── 오늘 영업 시간 텍스트 ───────────────────────────
function todayHoursText(restaurant, now = new Date()) {
  const dayNames = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
  const dayKey = dayNames[now.getDay()];
  const slots = restaurant.hours[dayKey];
  if (!slots) return "오늘 휴무";
  const normalizedSlots = typeof slots[0] === "string" ? [slots] : slots;
  return normalizedSlots.map(([o, c]) => `${o}~${c}`).join(" / ");
}

// ─── 키워드 → 카테고리 매핑 ──────────────────────────
const keywordMap = {
  카르보나라: ["카르보나라"],
  파스타: ["파스타", "트러플파스타", "튀김파스타"],
  피자: ["피자"],
  샌드위치: ["샌드위치"],
  스테이크: ["스테이크", "비스테카", "고기"],
  비스테카: ["비스테카", "스테이크"],
  티본: ["비스테카", "스테이크"],
  젤라토: ["젤라토"],
  티라미수: ["티라미수"],
  마리토초: ["마리토초"],
  수플리: ["수플리"],
  칼라마리: ["칼라마리"],
  해산물: ["해산물", "생선", "생선튀김", "프리토미스토"],
  카페: ["카페", "커피", "에스프레소"],
  커피: ["카페", "커피", "에스프레소"],
  에스프레소: ["카페", "커피", "에스프레소"],
  그라니타: ["그라니타", "카페"],
  치케티: ["치케티", "바카로"],
  바카로: ["치케티", "바카로"],
  트러플: ["트러플파스타", "트러플"],
  고기: ["스테이크", "비스테카", "고기"],
  생선: ["해산물", "생선", "칼라마리"],
  디저트: ["디저트", "젤라토", "티라미수", "마리토초", "베이커리"],
  베이커리: ["베이커리"],
  스트리트푸드: ["스트리트푸드"],
  리소토: ["리소토", "해산물"],
  카초에페페: ["파스타", "카르보나라"],
  "카초엔페페": ["파스타", "카르보나라"],
  아마트리치아나: ["아마트리치아나", "전통요리"],
  미슐랭: ["미슐랭"],
};

function extractKeywords(text) {
  const found = [];
  for (const [kw, cats] of Object.entries(keywordMap)) {
    if (text.includes(kw)) found.push(...cats);
  }
  return [...new Set(found)];
}

// ─── 메인 검색 함수 ───────────────────────────────────
/**
 * @param {number} userLat
 * @param {number} userLng
 * @param {string} query        - 사용자 입력 텍스트
 * @param {number} radiusKm     - 검색 반경 (기본 3km)
 * @param {boolean} openNowOnly - 현재 영업 중만 필터
 * @returns {Array} 결과 식당 목록
 */
function searchRestaurants({ userLat, userLng, query = "", radiusKm = 3, openNowOnly = false }) {
  const now = new Date();
  const keywords = extractKeywords(query);

  let results = restaurants
    .map((r) => ({
      ...r,
      distance: calcDistance(userLat, userLng, r.lat, r.lng),
      openNow: isOpen(r, now),
      todayHours: todayHoursText(r, now),
      nextOpen: nextOpenText(r, now),
    }))
    .filter((r) => r.distance <= radiusKm);

  if (openNowOnly) {
    results = results.filter((r) => r.openNow);
  }

  // 키워드 있으면 카테고리 필터
  if (keywords.length > 0) {
    results = results.filter((r) =>
      keywords.some((kw) => r.categories.includes(kw))
    );
  }

  // 정렬: 영업 중 우선 → 거리 순
  results.sort((a, b) => {
    if (a.openNow !== b.openNow) return a.openNow ? -1 : 1;
    return a.distance - b.distance;
  });

  return results;
}

module.exports = { searchRestaurants, isOpen, todayHoursText, nextOpenText };
