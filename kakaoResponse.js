// ─── 카카오 응답 포맷 빌더 ────────────────────────────

/**
 * 식당 1개 → 카카오 BasicCard 객체
 */
function buildCard(r) {
  const statusEmoji = r.openNow ? "🟢" : "🔴";
  const statusText = r.openNow
    ? `영업 중 (${r.todayHours})`
    : `영업 종료 — ${r.nextOpen}`;
  const distText =
    r.distance < 1
      ? `${Math.round(r.distance * 1000)}m`
      : `${r.distance.toFixed(1)}km`;

  const mapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    r.name + " " + r.address
  )}`;

  return {
    title: `${statusEmoji} ${r.name}`,
    description: [
      `📍 ${r.address} (${distText})`,
      `🕐 ${statusText}`,
      `⭐ ${r.rating} | ${r.city} · ${r.area}`,
      `💡 ${r.tip}`,
      r.reservation ? "📞 예약 권장" : "🚶 예약 불필요",
    ].join("\n"),
    buttons: [
      {
        action: "webLink",
        label: "🗺️ 지도 보기",
        webLinkUrl: mapUrl,
      },
    ],
  };
}

/**
 * 검색 결과 배열 → 카카오 Carousel 응답
 * 카카오는 카드 최대 10개
 */
function buildCarouselResponse(results, query) {
  const top = results.slice(0, 6);

  if (top.length === 0) {
    return buildSimpleText(
      "😅 근처에서 찾을 수 없어요.\n\n" +
        "반경을 넓혀서 다시 검색해 드릴까요?\n" +
        "또는 '근처 식당 찾아줘'로 전체 검색해보세요!"
    );
  }

  const openCount = results.filter((r) => r.openNow).length;
  const headerText =
    `🔍 "${query || "근처 식당"}" 검색 결과\n` +
    `총 ${results.length}개 발견 · 영업 중 ${openCount}개\n` +
    `(거리 가까운 순 · 영업 중 우선)`;

  return {
    version: "2.0",
    template: {
      outputs: [
        {
          simpleText: { text: headerText },
        },
        {
          carousel: {
            type: "basicCard",
            items: top.map(buildCard),
          },
        },
      ],
      quickReplies: buildQuickReplies(query),
    },
  };
}

/**
 * 단순 텍스트 응답
 */
function buildSimpleText(text, quickReplies = []) {
  return {
    version: "2.0",
    template: {
      outputs: [{ simpleText: { text } }],
      quickReplies:
        quickReplies.length > 0
          ? quickReplies
          : buildQuickReplies(),
    },
  };
}

/**
 * 퀵리플라이 버튼 빌더
 */
function buildQuickReplies(lastQuery = "") {
  const buttons = [
    { label: "🍝 파스타", messageText: "근처 파스타 식당 찾아줘" },
    { label: "🥩 스테이크", messageText: "근처 비스테카 식당 찾아줘" },
    { label: "🍦 젤라토", messageText: "근처 젤라토 찾아줘" },
    { label: "☕ 카페", messageText: "근처 카페 찾아줘" },
    { label: "🦑 칼라마리", messageText: "근처 칼라마리 식당 찾아줘" },
    { label: "🥐 디저트", messageText: "근처 디저트 찾아줘" },
    { label: "🟢 지금 영업 중만", messageText: "지금 영업 중인 근처 식당 찾아줘" },
    { label: "🔄 전체 검색", messageText: "근처 식당 찾아줘" },
  ];

  return buttons.map((b) => ({
    action: "message",
    label: b.label,
    messageText: b.messageText,
  }));
}

/**
 * 위치 요청 응답 (사용자가 위치 공유 안 했을 때)
 */
function buildLocationRequest() {
  return {
    version: "2.0",
    template: {
      outputs: [
        {
          simpleText: {
            text:
              "📍 현재 위치를 공유해주세요!\n\n" +
              "카카오톡 채팅창 하단의 [+] 버튼 → [위치] 를 탭하거나,\n" +
              "아래 버튼을 눌러 위치를 공유해주세요.\n\n" +
              "위치를 공유하면 가장 가까운 맛집을 바로 찾아드려요! 🍽️",
          },
        },
      ],
      quickReplies: [
        {
          action: "message",
          label: "📍 위치 공유 방법 알려줘",
          messageText: "위치 공유 방법 알려줘",
        },
      ],
    },
  };
}

module.exports = {
  buildCarouselResponse,
  buildSimpleText,
  buildLocationRequest,
  buildQuickReplies,
};
