// Korean version: same layout/components as the English homepage,
// with Korean text (including exhibition keywords) swapped in at runtime.
const MAIL =
  'mailto:help@arcawave.xyz?subject=' +
  encodeURIComponent('[제작 의뢰 문의] 인터랙티브 전시·어린이 체험전시') +
  '&body=' +
  encodeURIComponent(
    '안녕하세요, 아르카웨이브 담당자님.\n\n정부·공공기관 전시 제작 의뢰로 문의드립니다.\n\n- 기관명:\n- 담당자 성함/연락처:\n- 전시 공간·장소:\n- 희망 일정:\n- 대상 연령·관람객:\n- 원하는 체험 방식(인터랙티브 전시/어린이 체험전시 등):\n- 예산 범위(가능한 경우):\n\n검토 후 회신 부탁드립니다. 감사합니다.'
  );
const T = {
  Work: '작업', About: '소개', 'Contact ↗': '제작 의뢰 문의 ↗', Contact: '제작 의뢰 문의',
  'We make interactions intelligent.': '상호작용에 지능을 더합니다.', 'Explore ↓': '둘러보기 ↓', Explore: '둘러보기',
  'See.': '보고.', 'Understand.': '이해하고.', 'Respond.': '반응합니다.', Aggression: '공격성 감지',
  'Fights, rough contact, a child getting hurt. The space flags the moment and keeps a pose-only replay, so teachers have a clear record of what happened.': '싸움, 거친 접촉, 아이가 다치는 순간. 공간이 그 순간을 표시하고 자세만 담은 재생 기록을 남겨, 교사가 무슨 일이 있었는지 명확히 확인할 수 있습니다.',
  'rough-contact alerts': '거친 접촉 알림', 'pose replay': '자세 재생 기록', 'incident records': '사건 기록', 'Early Detection': '조기 감지',
  'Small patterns that repeat for weeks: leaving the seat, repeated movement, staying apart. Observation records that help teachers and specialists act sooner, never a diagnosis.': '몇 주 동안 반복되는 작은 패턴들: 자리 이탈, 반복 움직임, 혼자 떨어져 있기. 진단이 아닌, 교사와 전문가가 더 빨리 도울 수 있게 하는 관찰 기록입니다.',
  'weekly patterns': '주간 패턴', 'personal baseline': '개인 기준선', 'observation records': '관찰 기록',
  "WHAT WE'RE DOING": '우리가 하는 일', 'AI Creative Companion · Anywhere': 'AI 창작 동반자 · 어디서나',
  'A creative AI companion that grows with every child, wherever they are.': '어디에 있든, 모든 아이와 함께 자라는 창의적인 AI 동반자입니다.',
  'Interactive AI Experiences · Public Spaces': '인터랙티브 전시 · 어린이 체험전시 · 공공공간', Exhibitions: '인터랙티브 전시·어린이 체험전시',
  'Public spaces that see who is there and play back.': '정부·공공기관, 백화점 등 공공공간에서 어린이와 가족이 직접 참여하는 인터랙티브 전시와 어린이 체험전시를 기획·제작합니다. 공간이 관람객을 보고, 반응하며 함께 놉니다.',
  'Aggression & Early Detection · Classrooms': '공격성·조기 감지 · 교실', 'Gamani : Classroom Intelligence': 'Gamani : 교실 지능',
  'One classroom device that records rough incidents and notices early signs, without identifying anyone.': '누구인지 식별하지 않으면서 거친 사건을 기록하고 초기 신호를 알아채는 교실용 기기 하나.',
  ABOUT: '소개', 'AI for how children learn, play, and grow.': '아이의 배움·놀이·성장을 위한 AI.',
  'Arcawave builds AI products and experiences designed around children. From creative learning with MongleKids, to interactive exhibitions, to classroom intelligence with Gamani, we use AI to support how children learn, play, stay safe, and grow.': '아르카웨이브(Arcawave)는 아이를 중심에 둔 AI 제품과 경험을 만듭니다. 창의 학습 MongleKids부터 인터랙티브 전시·어린이 체험전시 제작, 교실 지능 Gamani까지, 아이가 배우고 놀고 안전하게 자라는 과정을 AI로 돕습니다.',
  Creativity: '창의성', Play: '놀이', Behavior: '행동', Safety: '안전', Development: '발달', 'PARTNERS & COLLABORATORS': '파트너 및 협력 기관', scroll: '스크롤',
  'The next interface': '다음 인터페이스는', 'is the world around us.': '우리 주변의 세상입니다.', 'Building the intelligence layer': '사람과 물리적 세상 사이,', 'between people and the physical world.': '지능의 층을 만듭니다.', 'Work with us →': '제작 의뢰 문의 →',
};
function translate(root) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  for (const node of nodes) {
    const key = node.nodeValue.trim();
    if (T[key]) node.nodeValue = node.nodeValue.replace(key, T[key]);
  }
  document.querySelectorAll('a').forEach((a) => {
    const label = a.textContent.trim();
    if (label.startsWith('제작 의뢰 문의') || a.href.includes('help@arcawave.xyz')) a.href = MAIL;
    if (label === '한국어') { a.textContent = 'English'; a.href = '/'; }
  });
}
// Bottom mail-inquiry section (Korean only): dark CTA band above the footer,
// big heading + mail button, after recent Korean landing pages (e.g. andever.kr).
function addContactSection() {
  if (document.getElementById('ko-contact')) return;
  const main = document.querySelector('main');
  if (!main) return;
  const section = document.createElement('section');
  section.id = 'ko-contact';
  section.style.cssText = 'background:#101010;color:#fff;padding:110px 6vw 120px;position:relative;overflow:hidden';
  section.innerHTML =
    '<p style="letter-spacing:.14em;font-size:13px;font-weight:700;color:#9a9aff;margin:0 0 18px">CONTACT · 제작 의뢰</p>' +
    '<h2 style="font-size:clamp(28px,4.4vw,48px);line-height:1.3;margin:0 0 20px;font-weight:700">정부·공공기관 전시 제작,<br/>함께 만들 파트너를 기다립니다.</h2>' +
    '<p style="color:#c9c9c9;font-size:17px;line-height:1.7;max-width:640px;margin:0 0 34px">인터랙티브 전시와 어린이 체험전시 제작 의뢰를 메일로 보내주세요. 기관명, 전시 공간, 희망 일정, 대상 연령을 적어주시면 검토 후 회신드립니다.</p>' +
    '<a href="' + MAIL + '" style="display:inline-block;background:#fff;color:#111;padding:16px 30px;border-radius:999px;text-decoration:none;font-weight:700;font-size:16px">메일 문의하기 →</a>' +
    '<p style="margin:22px 0 0;color:#9a9a9a;font-size:15px">help@arcawave.xyz</p>';
  main.appendChild(section);
}
export function applyKorean() {
  document.documentElement.lang = 'ko';
  document.title = 'Arcawave 아르카웨이브 — 인터랙티브 전시·어린이 체험전시, 아이를 위한 AI';
  const desc = document.querySelector('meta[name="description"]');
  if (desc) desc.setAttribute('content', '아르카웨이브(Arcawave)는 아이가 배우고, 놀고, 자라는 방식을 위한 AI를 만듭니다. 정부·공공기관을 위한 AI 인터랙티브 전시와 어린이 체험전시 제작 의뢰: help@arcawave.xyz');
  translate(document.body);
  addContactSection();
  const observer = new MutationObserver(() => { translate(document.body); addContactSection(); });
  observer.observe(document.body, { childList: true, subtree: true });
}
