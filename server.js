/**
 * 이탈리아 맛집 카카오톡 챗봇 — 웹훅 서버
 * Node.js + Express
 *
 * 실행: node server.js
 * 포트: 3000 (환경변수 PORT로 변경 가능)
 */

const express = require("express");
const { searchRestaurants } = require("./utils");
const {
  buildCarouselResponse,
  buildSimpleText,
  buildLocationRequest,
} = require("./kakaoResponse");

const app = express();
app.use(express.json());

// ─── 헬스 체크 ──────────────────────────────────────
app.get("/", (req, res) => {
  res.json({ status: "ok", message: "이탈리아 맛집 챗봇 서버 가동 중 🍝" });
});

// ─── 카카오 오픈빌더 웹훅 엔드포인트 ─────────────────
app.post("/webhook", (req, res) => {
  try {
    const body = req.body;

    // ── 사용자 발화 텍스트
    const utterance =
      body?.userRequest?.utterance?.trim() || "";

    // ── 위치 정보 (카카오가 넘겨주는 clientExtra 또는 action params)
    // 카카오 오픈빌더에서 위치 블록 사용 시 userRequest.user.properties에 포함되거나
    // 별도 파라미터로 넘어옵니다. 아래는 두 경우 모두 처리.
    const params = body?.action?.params || {};
    const clientExtra = body?.userRequest?.clientExtra || {};

    let userLat = null;
    let userLng = null;

    // 방법 1: 위치 블록 파라미터 (카카오 위치 공유)
    if (params.location) {
      try {
        const loc =
          typeof params.location === "string"
            ? JSON.parse(params.location)
            : params.location;
        userLat = parseFloat(loc.lat || loc.latitude);
        userLng = parseFloat(loc.lng || loc.longitude);
      } catch (_) {}
    }

    // 방법 2: clientExtra에 위치가 있는 경우
    if (!userLat && clientExtra.latitude) {
      userLat = parseFloat(clientExtra.latitude);
      userLng = parseFloat(clientExtra.longitude);
    }

    // 방법 3: 발화에서 직접 파라미터로 온 경우
    if (!userLat && params.lat) {
      userLat = parseFloat(params.lat);
      userLng = parseFloat(params.lng);
    }

    // ── 위치 없으면 위치 요청
    if (!userLat || !userLng || isNaN(userLat) || isNaN(userLng)) {
      // 도움말 발화인지 체크
      if (
        utterance.includes("위치 공유 방법") ||
        utterance.includes("위치 공유하는 법")
      ) {
        return res.json(
          buildSimpleText(
            "📍 위치 공유 방법\n\n" +
              "1️⃣ 채팅창 하단 [+] 버튼 탭\n" +
              "2️⃣ [위치] 아이콘 선택\n" +
              "3️⃣ '현재 위치 전송' 탭\n\n" +
              "위치를 공유하면 바로 주변 맛집을 찾아드려요! 🍽️"
          )
        );
      }
      return res.json(buildLocationRequest());
    }

    // ── 검색 옵션 파싱
    const openNowOnly =
      utterance.includes("지금") ||
      utterance.includes("영업 중") ||
      utterance.includes("열려있");

    // 반경: 기본 3km, '500m' / '1km' / '5km' 등 언급 시 적용
    let radiusKm = 3;
    const radiusMatch = utterance.match(/(\d+(?:\.\d+)?)\s*(km|킬로|km|m|미터)/i);
    if (radiusMatch) {
      const val = parseFloat(radiusMatch[1]);
      const unit = radiusMatch[2].toLowerCase();
      radiusKm = unit === "m" || unit === "미터" ? val / 1000 : val;
    }

    // ── 검색 실행
    const results = searchRestaurants({
      userLat,
      userLng,
      query: utterance,
      radiusKm,
      openNowOnly,
    });

    // ── 응답
    const response = buildCarouselResponse(results, utterance);
    return res.json(response);
  } catch (err) {
    console.error("[webhook error]", err);
    return res.json(
      buildSimpleText(
        "😥 일시적인 오류가 발생했어요.\n잠시 후 다시 시도해주세요!"
      )
    );
  }
});

// ─── 서버 시작 ───────────────────────────────────────
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🍝 이탈리아 맛집 챗봇 서버 실행 중: http://localhost:${PORT}`);
  console.log(`📮 카카오 웹훅 URL: http://YOUR_DOMAIN:${PORT}/webhook`);
});
