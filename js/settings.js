// ============================================================
//  게임 설정  —  숫자를 바꾸면 게임이 달라져요! 마음껏 바꿔 보세요.
// ============================================================

const PLAYER = {
  speed: 7.6,        // 달리는 속도
  jump: 11.6,        // 점프 힘
  jump2: 10.2,       // 공중에서 한 번 더 뛰는 힘
  jumps: 2,          // 연속 점프 횟수 (2 = 2단 점프)
  gravity: 30,       // 중력 (작을수록 둥둥 떠요)
  hearts: 5,         // 기본 하트
  attack: 2,         // 칼 공격력
  attackDelay: 0.36, // 칼을 다시 휘두르기까지 걸리는 시간(초)
};

// 팻: 장점과 단점이 하나씩 다 있어요
// ride=탔을 때 [몸집, 달리는 속도 곱하기]
// hearts=하트 더하기, attack/speed/jump=곱하기, jumps=점프 횟수 더하기, bite=팻이 무는 힘
const PETS = {
  lion:   { name: '사자',     rank: 'S', ride: [1.55, 1.25], hearts: 0,  attack: 1.5,  speed: 0.95, jump: 1.0,  jumps: 0, bite: 3, biteDelay: 2.2, skill: '포효',      cool: 10,
            good: '공격력이 가장 세요', bad: '발이 조금 느려요', info: '크게 울부짖어 주변 적을 모두 기절시켜요' },
  hyena:  { name: '하이에나', rank: 'A', ride: [1.7, 1.35], hearts: -1, attack: 1.15, speed: 1.08, jump: 1.0,  jumps: 0, bite: 1, biteDelay: 0.8, skill: '연속 물기', cool: 9,
            good: '아주 빠르게 물어요', bad: '하트가 1개 적어요', info: '적을 네 번 물고 하트 1개를 회복해요' },
  boar:   { name: '멧돼지',   rank: 'B', ride: [1.55, 1.25], hearts: 2,  attack: 1.0,  speed: 1.0,  jump: 0.93, jumps: 0, bite: 2, biteDelay: 1.8, skill: '돌진',      cool: 8,
            good: '하트가 2개 많아요', bad: '점프가 조금 낮아요', info: '앞으로 돌진하고 3초 동안 다치지 않아요' },
  weasel: { name: '족제비',   rank: 'C', ride: [2.5, 1.4], hearts: -1, attack: 0.8,  speed: 1.15, jump: 1.0,  jumps: 1, bite: 1, biteDelay: 1.4, skill: '회오리 점프', cool: 7,
            good: '빠르고 3단 점프를 해요', bad: '공격력과 하트가 적어요', info: '회오리를 타고 하늘 높이 솟아올라요' },
  eagle:  { name: '강철독수리', rank: '★', hearts: 3, attack: 2.0, speed: 1.15, jump: 1.05, jumps: 1, bite: 6, biteDelay: 1.2, skill: '타고 날기', cool: 1,
            good: '하늘을 날 수 있어요', bad: '단점이 없어요!', info: '등에 타요. 점프를 누르고 있으면 올라가요' },
  // 깊은 바다에서 랜덤으로 만나는 거대 해수들. 타면 물 위를 달려요!
  snake:  { name: '파도뱀',   rank: '해', ride: [1.9, 1.5],  hearts: 0,  attack: 1.0,  speed: 1.1,  jump: 1.0,  jumps: 0, bite: 2, biteDelay: 1.4, skill: '파도 타기',   cool: 7,
            good: '타면 가장 빨라요', bad: '공격력은 평범해요', info: '파도를 타고 멀리 돌진해요' },
  angler: { name: '등불아귀', rank: '해', ride: [1.45, 1.2], hearts: 0,  attack: 1.45, speed: 0.95, jump: 0.95, jumps: 0, bite: 4, biteDelay: 2.0, skill: '번쩍 등불',   cool: 10,
            good: '큰 입으로 세게 물어요', bad: '조금 느리고 점프가 낮아요', info: '등불을 번쩍여 적을 오래 기절시켜요' },
  shark:  { name: '톱날상어', rank: '해', ride: [1.6, 1.35], hearts: -1, attack: 1.6,  speed: 1.05, jump: 1.0,  jumps: 0, bite: 3, biteDelay: 1.3, skill: '톱날 돌진',   cool: 7,
            good: '공격력이 아주 세요', bad: '하트가 1개 적어요', info: '톱날로 적을 가르며 돌진해요' },
  turtle: { name: '섬거북',   rank: '해', ride: [1.35, 1.1], hearts: 4,  attack: 1.0,  speed: 0.95, jump: 0.95, jumps: 0, bite: 2, biteDelay: 2.0, skill: '등딱지 방패', cool: 12,
            good: '하트가 4개나 많아요', bad: '느리고 점프가 낮아요', info: '6초 동안 다치지 않아요' },
  dragon: { name: '황금해룡', rank: '★', ride: [2.0, 1.5],  hearts: 2,  attack: 1.8,  speed: 1.1,  jump: 1.05, jumps: 1, bite: 5, biteDelay: 1.3, skill: '해룡의 숨결', cool: 8,
            good: '무엇이든 잘해요', bad: '아주아주 드물게 나와요', info: '앞으로 강한 물줄기를 뿜어요' },
};

// 첫 점프맵 기록(초). 이 시간 안에 도착하면 그 등급을 받아요. 떨어지면 +4초!
const RANKS = [
  { rank: 'S', pet: 'lion',   time: 34 },
  { rank: 'A', pet: 'hyena',  time: 48 },
  { rank: 'B', pet: 'boar',   time: 70 },
  { rank: 'C', pet: 'weasel', time: Infinity },
];

const BOSS = {
  hp: 240,           // 강철독수리 체력
  stunCannon: 6,     // 대포에 맞았을 때 쓰러져 있는 시간(초)
  stunDive: 3,       // 내려찍은 뒤 부리가 박혀 있는 시간(초)
};

// 마을 상점
const SHOP = [
  { id: 'heart', name: '튼튼한 심장', desc: '하트 +1', cost: [30, 60, 100] },
  { id: 'sword', name: '칼 갈기',     desc: '공격력 +1', cost: [30, 70, 120] },
  { id: 'boots', name: '바람 신발',   desc: '달리기 +5%', cost: [25, 50, 90] },
];
