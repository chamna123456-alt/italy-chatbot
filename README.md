# 🍝 이탈리아 맛집 카카오톡 챗봇 — 설정 가이드

## 📁 파일 구조
```
kakao-chatbot/
├── server.js          # Express 웹훅 서버 (메인)
├── utils.js           # 거리 계산 / 영업시간 / 검색 로직
├── kakaoResponse.js   # 카카오 응답 포맷 빌더
├── package.json
└── data/
    └── restaurants.js # 식당 데이터 (로마/피렌체/베네치아)
```

---

## 🚀 1단계: 서버 실행

```bash
cd kakao-chatbot
npm install
npm start
# → http://localhost:3000 에서 실행
```

---

## 🌐 2단계: 외부 공개 URL 만들기

카카오 오픈빌더는 **HTTPS** 웹훅 URL이 필요합니다.

### 옵션 A — ngrok (로컬 테스트용, 무료)
```bash
# ngrok 설치 후
ngrok http 3000
# → https://xxxx.ngrok.io 형태의 URL 발급
```

### 옵션 B — Railway (무료 배포, 추천)
1. https://railway.app 가입
2. 새 프로젝트 → "Deploy from GitHub" 선택
3. 이 폴더를 GitHub에 push 후 연결
4. 자동으로 `https://your-app.up.railway.app` URL 발급

### 옵션 C — Render (무료 배포)
1. https://render.com 가입
2. New Web Service → GitHub 연결
3. Build Command: `npm install`
4. Start Command: `node server.js`

---

## 💬 3단계: 카카오 i 오픈빌더 설정

### 3-1. 채널 & 챗봇 생성
1. https://business.kakao.com → 카카오채널 개설
2. https://i.kakao.com → 오픈빌더 접속
3. "새 챗봇 만들기" → 채널 연결

### 3-2. 위치 블록 생성 (핵심!)
1. 블록 관리 → "새 블록" 생성
2. 블록 이름: `위치_기반_검색`
3. 패턴 등록:
   - `근처 식당 찾아줘`
   - `근처 * 찾아줘`
   - `주변 * 어때`
   - `지금 영업 중*`
   - `근처 파스타*`
   - `근처 스테이크*`
   - `근처 젤라토*`
   - `근처 카페*`
   - `근처 칼라마리*`

### 3-3. 파라미터 설정 (위치 받기)
블록의 "파라미터 설정"에서:
- 파라미터 이름: `location`
- 타입: `위치(location)`
- 필수 여부: 필수

→ 이렇게 하면 카카오가 자동으로 위치 공유 UI를 띄워줍니다.

### 3-4. 웹훅 URL 등록
블록의 "스킬(Skill)" 탭에서:
- 스킬 이름: `맛집검색`
- URL: `https://your-domain.com/webhook`
- 메서드: POST

### 3-5. 폴백 블록
- 인식 못한 발화 → "근처 식당을 찾으시나요? '근처 식당 찾아줘'라고 입력해보세요!" 안내

---

## 💡 사용 예시 (카카오톡에서)

| 사용자 입력 | 동작 |
|---|---|
| `근처 식당 찾아줘` | 위치 공유 요청 → 반경 3km 전체 식당 |
| `근처 파스타 식당 찾아줘` | 파스타 카테고리 필터 |
| `근처 칼라마리 찾아줘` | 칼라마리 있는 식당 |
| `지금 영업 중인 근처 카페 찾아줘` | 현재 영업 중 + 카페 필터 |
| `근처 젤라토 1km` | 반경 1km 내 젤라토 |

---

## ⏰ 영업시간 주의사항

- 영업시간은 **이탈리아 현지 시간** 기준입니다
- 실제 운영 시 `luxon` 라이브러리로 `Europe/Rome` 타임존 처리 권장:
  ```bash
  npm install luxon
  ```
  utils.js의 `new Date()`를 아래로 교체:
  ```js
  const { DateTime } = require("luxon");
  const now = DateTime.now().setZone("Europe/Rome").toJSDate();
  ```

---

## 🔧 식당 데이터 추가/수정

`data/restaurants.js`에서 객체를 추가하면 됩니다.

```js
{
  id: "r99",
  name: "식당 이름",
  city: "로마",       // 로마 / 피렌체 / 베네치아
  area: "지역명",
  address: "주소",
  lat: 41.9000,       // 위도
  lng: 12.4800,       // 경도
  categories: ["파스타", "카르보나라"],  // 검색 키워드
  hours: {
    mon: [["12:00","15:00"],["19:00","23:00"]],
    tue: [["12:00","15:00"],["19:00","23:00"]],
    wed: null,         // null = 휴무
    // ...
  },
  reservation: true,
  tip: "팁 내용",
  rating: 4.5,
}
```

---

## 🗺️ 지도 링크
결과 카드의 "지도 보기" 버튼은 Google Maps 딥링크를 사용합니다.
카카오맵으로 바꾸려면 `kakaoResponse.js`의 `mapUrl`을:
```js
const mapUrl = `kakaomap://search?q=${encodeURIComponent(r.name)}`;
```
로 교체하세요 (카카오맵 앱 설치 필요).
