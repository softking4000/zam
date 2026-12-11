/* ==========================================================================
   20층 학교 탈출! 탑다운 좀비 RPG - 3단계 최종 완성 엔진 (game.js)
   [1단계] 탑다운 조작, 1~20층 복도·교실 진입, 층별 좀비 수/배율 강화, 일반(100)/특수(170) 코인 보상
   [2단계] 교실 생존자 구출 4대 버프, 5단계 등급(희귀~초월), 좀비 드롭 확률(35%~0.01%) 및 인벤토리
   [3단계] 층간 70% '랜덤 버프구슬 자판기' & 35% '무기/방어구/치료약/버프구슬 상점'
           (등급 등장 확률: 75% / 50% / 35% / 10% / 1%, 가격: 200 / 350 / 570 / 800 / 1200 코인),
           20층 옥상 헬기 탈출 최종 엔딩, Web Audio API 효과음 엔진 포함!
   ========================================================================== */

// 1. HTML 캔버스와 2D 그리기 도구(ctx) 가져오기
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// 2. 화면 UI 요소들 가져오기
const floorDisplay = document.getElementById('floorDisplay');
const locationDisplay = document.getElementById('locationDisplay');
const hpBarFill = document.getElementById('hpBarFill');
const hpText = document.getElementById('hpText');
const coinDisplay = document.getElementById('coinDisplay');
const survivorDisplay = document.getElementById('survivorDisplay');
const appContainer = document.getElementById('appContainer');
const wideModeBtn = document.getElementById('wideModeBtn');
const fullscreenBtn = document.getElementById('fullscreenBtn');
const soundToggleBtn = document.getElementById('soundToggleBtn');

const statAtk = document.getElementById('statAtk');
const statAspd = document.getElementById('statAspd');
const statSpd = document.getElementById('statSpd');
const statDef = document.getElementById('statDef');

const buffAtkVal = document.getElementById('buffAtkVal');
const buffAspdVal = document.getElementById('buffAspdVal');
const buffSpdVal = document.getElementById('buffSpdVal');
const buffHpVal = document.getElementById('buffHpVal');

const equipWeaponEl = document.getElementById('equipWeapon');
const equipArmorEl = document.getElementById('equipArmor');
const inventoryListEl = document.getElementById('inventoryList');

const zombieScaleText = document.getElementById('zombieScaleText');
const zombieCountText = document.getElementById('zombieCountText');
const interactionHint = document.getElementById('interactionHint');
const gameLog = document.getElementById('gameLog');

// [3단계 추가] 층간 모달 & 20층 엔딩 모달 UI 요소
const intermissionModal = document.getElementById('intermissionModal');
const intermissionTitle = document.getElementById('intermissionTitle');
const intermissionSubtitle = document.getElementById('intermissionSubtitle');
const modalCoinDisplay = document.getElementById('modalCoinDisplay');
const intermissionBody = document.getElementById('intermissionBody');
const nextFloorBtn = document.getElementById('nextFloorBtn');

const victoryModal = document.getElementById('victoryModal');
const victoryStatsGrid = document.getElementById('victoryStatsGrid');
const restartGameBtn = document.getElementById('restartGameBtn');

// 3. 교실 종류 데이터 정의 (일반교실 100코인, 특수교실 170코인)
const ROOM_TYPES = [
  { type: 'normal', name: '일반교실', rewardCoins: 100, color: '#3b82f6', floorColor: '#1e293b' },
  { type: 'special', name: '과학실', rewardCoins: 170, color: '#a855f7', floorColor: '#1e1b4b' },
  { type: 'special', name: '음악실', rewardCoins: 170, color: '#ec4899', floorColor: '#31102f' },
  { type: 'special', name: '급식실', rewardCoins: 170, color: '#f97316', floorColor: '#2a1810' },
  { type: 'special', name: '보건실', rewardCoins: 170, color: '#22c55e', floorColor: '#0f291e' },
  { type: 'special', name: '체육실', rewardCoins: 170, color: '#eab308', floorColor: '#272010' }
];

// 4. 5단계 아이템 등급 데이터 정의 (대표님 기획 확률 & 가격 100% 반영!)
// - shopChance: 자판기 & 상점 등장 확률 (희귀 75%, 초희귀 50%, 영웅 35%, 레전더리 10%, 초월 1%)
// - dropChance: 좀비 처치 시 드롭 확률 (희귀 35%, 초희귀 15%, 영웅 5%, 레전더리 0.5%, 초월 0.01%)
// - price: 등급별 코인 가격 (200, 350, 570, 800, 1200)
const ITEM_TIERS = [
  {
    key: 'rare',
    rank: 1,
    name: '희귀',
    color: '#3b82f6',
    shopChance: 75,
    dropChance: 35,
    price: 200,
    powerMultiplier: 1.0
  },
  {
    key: 'srare',
    rank: 2,
    name: '초희귀',
    color: '#a855f7',
    shopChance: 50,
    dropChance: 15,
    price: 350,
    powerMultiplier: 1.8
  },
  {
    key: 'epic',
    rank: 3,
    name: '영웅',
    color: '#ec4899',
    shopChance: 35,
    dropChance: 5,
    price: 570,
    powerMultiplier: 3.0
  },
  {
    key: 'legend',
    rank: 4,
    name: '레전더리',
    color: '#eab308',
    shopChance: 10,
    dropChance: 0.5,
    price: 800,
    powerMultiplier: 5.0
  },
  {
    key: 'trans',
    rank: 5,
    name: '초월',
    color: '#ef4444',
    shopChance: 1,
    dropChance: 0.01,
    price: 1200,
    powerMultiplier: 9.0
  }
];

// 5. 생존자 구출 시 획득 가능한 4종 버프 정의
const SURVIVOR_BUFFS = [
  { key: 'spd', name: '이동속도 증가', icon: '🏃', desc: '이동속도 +0.25 증가!' },
  { key: 'aspd', name: '공격속도 증가', icon: '⚡', desc: '초당 공격속도 +0.30회 증가!' },
  { key: 'hp', name: '체력 증가', icon: '❤️', desc: '최대 체력 +25 증가 및 회복!' },
  { key: 'atk', name: '공격력 증가', icon: '⚔️', desc: '공격력 +6 증가!' }
];

// ==========================================================================
// [3단계 추가] 외부 파일 없이 브라우저에서 바로 소리 나는 Web Audio 효과음 엔진
// ==========================================================================
const soundEngine = {
  enabled: true,
  ctx: null,
  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  },
  playTone(freq, duration, type = 'sine', volume = 0.08, slideTo = null) {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, this.ctx.currentTime + duration);
    }

    gain.gain.setValueAtTime(volume, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start();
    osc.stop(this.ctx.currentTime + duration);
  },
  attack() { this.playTone(460, 0.07, 'triangle', 0.05, 190); },
  hit() { this.playTone(170, 0.06, 'sawtooth', 0.04, 90); },
  coin() {
    this.playTone(880, 0.08, 'sine', 0.07);
    setTimeout(() => this.playTone(1320, 0.14, 'sine', 0.07), 65);
  },
  rescue() {
    this.playTone(523, 0.1, 'triangle', 0.08);
    setTimeout(() => this.playTone(659, 0.1, 'triangle', 0.08), 90);
    setTimeout(() => this.playTone(784, 0.18, 'triangle', 0.09), 180);
  },
  buy() {
    this.playTone(620, 0.08, 'sine', 0.07);
    setTimeout(() => this.playTone(930, 0.14, 'sine', 0.08), 80);
  },
  victory() {
    const notes = [523, 659, 784, 1046];
    notes.forEach((n, idx) => {
      setTimeout(() => this.playTone(n, 0.22, 'triangle', 0.09), idx * 120);
    });
  }
};

// 6. 게임 전체 상태 관리 객체
const gameState = {
  floor: 1,
  maxFloor: 20,
  scene: 'hallway',          // 'hallway'(복도) 또는 'room'(교실)
  isPaused: false,           // 층간 모달/엔딩 창이 열려있을 때 일시정지
  currentRoom: null,
  coins: 0,
  rescuedSurvivors: 0,
  totalKills: 0,
  doors: [],
  stairs: { x: 760, y: 230, width: 60, height: 80 },
  zombies: [],
  projectiles: [],
  meleeEffects: [],          // 근거리 야구방망이 휘두르기 타격 범위 이펙트 목록
  droppedItems: [],
  survivorInRoom: null,
  floatingTexts: [],
  pendingNextFloor: 2,       // 층간 모달이 끝난 뒤 이동할 다음 층 번호
  // 넓어진 교실 크기 (가로 1600 x 세로 1040, 기존 화면 대비 약 3.7배 면적!)
  roomWidth: 1600,
  roomHeight: 1040,
  // 넓은 교실에서 주인공을 따라다니는 카메라 위치
  camera: { x: 0, y: 0 }
};

// 현재 장소(복도 또는 넓은 교실)의 전체 맵 크기를 반환하는 함수
function getWorldSize() {
  if (gameState.scene === 'room') {
    return { width: gameState.roomWidth, height: gameState.roomHeight };
  }
  return { width: canvas.width, height: canvas.height };
}

// 주인공 위치에 맞춰 카메라를 부드럽게 고정/추적하는 함수
function updateCamera() {
  const world = getWorldSize();
  const maxCamX = Math.max(0, world.width - canvas.width);
  const maxCamY = Math.max(0, world.height - canvas.height);

  gameState.camera.x = Math.max(0, Math.min(maxCamX, player.x - canvas.width / 2));
  gameState.camera.y = Math.max(0, Math.min(maxCamY, player.y - canvas.height / 2));
}

// 7. 플레이어 캐릭터 초기 상태를 생성하는 함수 (새 게임 재시작 시에도 재사용!)
function createInitialPlayer() {
  return {
    x: 100,
    y: 270,
    radius: 18,
    baseMaxHp: 100,
    maxHp: 100,
    hp: 100,
    baseAtk: 25,
    atk: 25,
    baseAspd: 2.5,
    aspd: 2.5,
    baseSpeed: 3.5,
    speed: 3.5,
    baseDef: 0,
    def: 0,
    bonusAtk: 0,
    bonusAspd: 0,
    bonusSpeed: 0,
    bonusHp: 0,
    weapon: { name: '기본 야구방망이', tierName: '기본', rank: 0, atkBonus: 0, color: '#d99b52' },
    armor: { name: '기본 국군 전투복', tierName: '기본', rank: 0, defBonus: 0, hpBonus: 0, color: '#94a3b8' },
    inventory: [],
    angle: 0,
    walkPhase: 0,            // 걸을 때 군화/어깨 흔들림 애니메이션 단계
    swingTimer: 0,           // 야구방망이 휘두르는 모션 타이머
    swingDir: 1,             // 스윙 방향 (좌↔우 번갈아 휘두르기)
    lastAttackTime: 0,
    invincibleUntil: 0,
    savedHallwayX: 100,
    savedHallwayY: 270
  };
}

let player = createInitialPlayer();

// 8. 키보드 및 마우스 입력 저장소
const keys = {};
const mouse = {
  x: canvas.width / 2,
  y: canvas.height / 2,
  isDown: false
};

// ==========================================================================
// [함수 1] 플레이어 최종 능력치 재계산 함수 (기본 + 누적 버프 + 장착 장비)
// ==========================================================================
function recalculatePlayerStats() {
  const prevMaxHp = player.maxHp;
  player.maxHp = player.baseMaxHp + player.bonusHp + (player.armor ? player.armor.hpBonus : 0);

  if (player.maxHp > prevMaxHp) {
    player.hp += (player.maxHp - prevMaxHp);
  }
  player.hp = Math.min(player.hp, player.maxHp);

  player.atk = player.baseAtk + player.bonusAtk + (player.weapon ? player.weapon.atkBonus : 0);
  player.aspd = player.baseAspd + player.bonusAspd;
  player.speed = player.baseSpeed + player.bonusSpeed;
  player.def = player.baseDef + (player.armor ? player.armor.defBonus : 0);
}

// ==========================================================================
// [함수 2] 실시간 전투 및 경제 로그 출력 함수
// ==========================================================================
function addLog(message, type = 'info') {
  const item = document.createElement('div');
  item.className = `log-item ${type}`;
  item.textContent = message;
  gameLog.prepend(item);

  while (gameLog.children.length > 40) {
    gameLog.removeChild(gameLog.lastChild);
  }
}

// ==========================================================================
// [함수 3] 화면에 떠오르는 텍스트(데미지, 버프, 아이템 획득) 추가 함수
// ==========================================================================
function addFloatingText(x, y, text, color = '#ffffff') {
  gameState.floatingTexts.push({
    x: x,
    y: y,
    text: text,
    color: color,
    alpha: 1.0,
    life: 52
  });
}

// ==========================================================================
// [함수 4] 층별 좀비 강화 배율 계산 함수 (층이 올라갈수록 체력과 공격력이 크게 상승!)
// ==========================================================================
function getZombieMultiplier(floor) {
  return 1 + (floor - 1) * 0.25;
}

// ==========================================================================
// [함수 5] 좀비 처치 시 5단계 등급별 아이템 드롭 확률 판정
// (희귀 35%, 초희귀 15%, 영웅 5%, 레전더리 0.5%, 초월 0.01%)
// ==========================================================================
function rollZombieDropTier() {
  const roll = Math.random() * 100;
  if (roll < 0.01) return ITEM_TIERS[4]; // 초월 (0.01%)
  if (roll < 0.5)  return ITEM_TIERS[3]; // 레전더리 (0.5%)
  if (roll < 5.0)  return ITEM_TIERS[2]; // 영웅 (5%)
  if (roll < 15.0) return ITEM_TIERS[1]; // 초희귀 (15%)
  if (roll < 35.0) return ITEM_TIERS[0]; // 희귀 (35%)
  return null;
}

// ==========================================================================
// [함수 6] 특정 등급(tier)과 카테고리(선택 가능)의 아이템 생성 함수
// ==========================================================================
function createItemByTier(tier, forcedCategory = null) {
  const categories = ['weapon', 'armor', 'potion', 'orb'];
  const category = forcedCategory || categories[Math.floor(Math.random() * categories.length)];
  const mult = tier.powerMultiplier;

  if (category === 'weapon') {
    const weaponNames = {
      rare: '강철 야구방망이',
      srare: '전기 충격 배턴',
      epic: '화염 개조 샷건',
      legend: '플라즈마 레일건',
      trans: '초월자의 태양검'
    };
    const atkBonus = Math.round(12 * mult);
    return {
      id: Date.now() + Math.random(),
      category: 'weapon',
      icon: '🗡️',
      tierKey: tier.key,
      tierName: tier.name,
      rank: tier.rank,
      color: tier.color,
      price: tier.price,
      name: `[${tier.name}] ${weaponNames[tier.key]}`,
      atkBonus: atkBonus,
      desc: `공격력 +${atkBonus}`
    };
  } else if (category === 'armor') {
    const armorNames = {
      rare: '강화 안전 조끼',
      srare: '특수 기동대 방탄복',
      epic: '티타늄 전술 아머',
      legend: '나노 입자 방어 슈트',
      trans: '초월의 절대수호 갑옷'
    };
    const defBonus = Math.round(4 * mult);
    const hpBonus = Math.round(25 * mult);
    return {
      id: Date.now() + Math.random(),
      category: 'armor',
      icon: '🦺',
      tierKey: tier.key,
      tierName: tier.name,
      rank: tier.rank,
      color: tier.color,
      price: tier.price,
      name: `[${tier.name}] ${armorNames[tier.key]}`,
      defBonus: defBonus,
      hpBonus: hpBonus,
      desc: `방어력 +${defBonus}, 최대체력 +${hpBonus}`
    };
  } else if (category === 'potion') {
    const healAmount = Math.round(45 * mult);
    return {
      id: Date.now() + Math.random(),
      category: 'potion',
      icon: '🧪',
      tierKey: tier.key,
      tierName: tier.name,
      rank: tier.rank,
      color: tier.color,
      price: tier.price,
      name: `[${tier.name}] 응급 치료약`,
      healAmount: healAmount,
      desc: `체력 +${healAmount} 즉시 회복`
    };
  } else {
    // 버프구슬: 4대 스탯 중 하나를 등급 배율만큼 영구 상승!
    const buffTypes = [
      { type: 'atk', label: '공격력', val: Math.round(5 * mult) },
      { type: 'aspd', label: '공격속도', val: Number((0.2 * mult).toFixed(2)) },
      { type: 'spd', label: '이동속도', val: Number((0.18 * mult).toFixed(2)) },
      { type: 'hp', label: '최대체력', val: Math.round(20 * mult) }
    ];
    const picked = buffTypes[Math.floor(Math.random() * buffTypes.length)];
    return {
      id: Date.now() + Math.random(),
      category: 'orb',
      icon: '🔮',
      tierKey: tier.key,
      tierName: tier.name,
      rank: tier.rank,
      color: tier.color,
      price: tier.price,
      name: `[${tier.name}] ${picked.label} 버프구슬`,
      buffType: picked.type,
      buffLabel: picked.label,
      buffVal: picked.val,
      desc: `영구 ${picked.label} +${picked.val}`
    };
  }
}

// ==========================================================================
// [함수 7] 아이템 획득/구매 공통 처리 함수 (장착/가방/즉시 버프 적용)
// ==========================================================================
function acquireItem(item, fromShop = false) {
  if (item.category === 'orb') {
    applyOrbBuff(item);
    if (!fromShop) addFloatingText(player.x, player.y - 32, `🔮 ${item.name} (${item.desc})`, item.color);
    addLog(`🔮 ${item.name} 적용 완료! (${item.desc})`, 'buff');
  } else if (item.category === 'weapon') {
    if (item.atkBonus > player.weapon.atkBonus) {
      player.weapon = item;
      recalculatePlayerStats();
      if (!fromShop) addFloatingText(player.x, player.y - 32, `🗡️ ${item.name} 장착!`, item.color);
      addLog(`🗡️ ${item.name}을(를) 즉시 장착했습니다! (${item.desc})`, 'reward');
    } else {
      player.inventory.push(item);
      if (!fromShop) addFloatingText(player.x, player.y - 32, `🎒 ${item.name} 가방 보관`, item.color);
      addLog(`🎒 ${item.name}을(를) 가방에 보관했습니다.`, 'info');
    }
  } else if (item.category === 'armor') {
    if (item.defBonus > player.armor.defBonus) {
      player.armor = item;
      recalculatePlayerStats();
      if (!fromShop) addFloatingText(player.x, player.y - 32, `🦺 ${item.name} 장착!`, item.color);
      addLog(`🦺 ${item.name}을(를) 즉시 장착했습니다! (${item.desc})`, 'reward');
    } else {
      player.inventory.push(item);
      if (!fromShop) addFloatingText(player.x, player.y - 32, `🎒 ${item.name} 가방 보관`, item.color);
      addLog(`🎒 ${item.name}을(를) 가방에 보관했습니다.`, 'info');
    }
  } else if (item.category === 'potion') {
    if (!fromShop && player.hp <= player.maxHp * 0.6) {
      player.hp = Math.min(player.maxHp, player.hp + item.healAmount);
      addFloatingText(player.x, player.y - 32, `🧪 체력 +${item.healAmount} 회복!`, '#4ade80');
      addLog(`🧪 위급 회복! ${item.name}을(를) 사용해 체력을 +${item.healAmount} 회복했습니다!`, 'buff');
    } else {
      player.inventory.push(item);
      if (!fromShop) addFloatingText(player.x, player.y - 32, `🧪 ${item.name} 획득! ([Q] 사용)`, item.color);
      addLog(`🧪 ${item.name}을(를) 가방에 넣었습니다. [Q]키나 클릭으로 사용하세요!`, 'info');
    }
  }

  renderInventory();
  updateHUD();
}

// ==========================================================================
// [함수 8] 버프구슬 영구 능력치 적용 함수
// ==========================================================================
function applyOrbBuff(orbItem) {
  if (orbItem.buffType === 'atk') {
    player.bonusAtk += orbItem.buffVal;
  } else if (orbItem.buffType === 'aspd') {
    player.bonusAspd = Number((player.bonusAspd + orbItem.buffVal).toFixed(2));
  } else if (orbItem.buffType === 'spd') {
    player.bonusSpeed = Number((player.bonusSpeed + orbItem.buffVal).toFixed(2));
  } else if (orbItem.buffType === 'hp') {
    player.bonusHp += orbItem.buffVal;
  }
  recalculatePlayerStats();
}

// ==========================================================================
// [함수 9] 가방(인벤토리) 목록 화면 렌더링 및 아이템 클릭 사용/장착
// ==========================================================================
function renderInventory() {
  inventoryListEl.innerHTML = '';

  if (player.inventory.length === 0) {
    inventoryListEl.innerHTML = '<p class="empty-inv">아이템을 획득하면 여기에 표시됩니다.</p>';
    return;
  }

  player.inventory.forEach((item, index) => {
    const div = document.createElement('div');
    div.className = 'inv-item';
    div.style.borderLeftColor = item.color;

    const actionLabel = item.category === 'potion' ? '회복' : '장착';
    div.innerHTML = `
      <div>
        <strong style="color:${item.color}">${item.icon} ${item.name}</strong>
        <div style="color:#94a3b8; font-size:0.72rem;">${item.desc}</div>
      </div>
      <button class="inv-use-btn">${actionLabel}</button>
    `;

    div.addEventListener('click', () => useInventoryItem(index));
    inventoryListEl.appendChild(div);
  });
}

function useInventoryItem(index) {
  const item = player.inventory[index];
  if (!item) return;

  if (item.category === 'potion') {
    if (player.hp >= player.maxHp) {
      addFloatingText(player.x, player.y - 25, '이미 체력이 가득 찼습니다!', '#facc15');
      return;
    }
    player.hp = Math.min(player.maxHp, player.hp + item.healAmount);
    soundEngine.rescue();
    addFloatingText(player.x, player.y - 30, `🧪 +${item.healAmount} 회복!`, '#4ade80');
    addLog(`🧪 ${item.name}을(를) 사용해 체력을 회복했습니다!`, 'buff');
    player.inventory.splice(index, 1);
  } else if (item.category === 'weapon') {
    player.weapon = item;
    recalculatePlayerStats();
    soundEngine.buy();
    addLog(`🗡️ ${item.name}을(를) 장착했습니다!`, 'info');
    player.inventory.splice(index, 1);
  } else if (item.category === 'armor') {
    player.armor = item;
    recalculatePlayerStats();
    soundEngine.buy();
    addLog(`🦺 ${item.name}을(를) 장착했습니다!`, 'info');
    player.inventory.splice(index, 1);
  }

  renderInventory();
  updateHUD();
}

function useQuickPotion() {
  if (gameState.isPaused) return;
  const potionIdx = player.inventory.findIndex(it => it.category === 'potion');
  if (potionIdx === -1) {
    addFloatingText(player.x, player.y - 25, '보유한 치료약이 없습니다!', '#94a3b8');
    return;
  }
  useInventoryItem(potionIdx);
}

// ==========================================================================
// [함수 10] [3단계 핵심] 층과 층 사이 이벤트 판정 및 모달 열기
// - 70% 확률로 '랜덤 버프구슬 자판기' 등장
// - 35% 확률로 '무기&방어구&치료약&버프구슬 상점' 등장
// - 각 자판기/상점 내 상품 등급 등장 확률: 희귀 75%, 초희귀 50%, 영웅 35%, 레전더리 10%, 초월 1%
// - 각 등급 코인 가격: 희귀 200, 초희귀 350, 영웅 570, 레전더리 800, 초월 1200
// ==========================================================================
function triggerFloorIntermission(nextFloorNum) {
  // 1) 층간 시설 등장 확률 판정 (독립 확률)
  const hasVendingMachine = Math.random() < 0.70; // 70% 확률
  const hasGeneralShop = Math.random() < 0.35;    // 35% 확률

  // 둘 다 안 나왔다면 로그만 남기고 바로 다음 층으로 올라갑니다!
  if (!hasVendingMachine && !hasGeneralShop) {
    addLog(`🪜 ${gameState.floor}층→${nextFloorNum}층 계단 사이에 자판기/상점이 나타나지 않아 바로 이동합니다.`, 'info');
    initFloor(nextFloorNum);
    return;
  }

  // 모달 열기 및 게임 일시정지
  gameState.isPaused = true;
  gameState.pendingNextFloor = nextFloorNum;
  mouse.isDown = false;

  intermissionTitle.textContent = `🪜 ${gameState.floor}층 → ${nextFloorNum}층 계단 휴식 구역`;
  const appearedList = [];
  if (hasVendingMachine) appearedList.push('🔮 랜덤 버프구슬 자판기(70%)');
  if (hasGeneralShop) appearedList.push('🛒 종합 상점(35%)');
  intermissionSubtitle.textContent = `발견된 시설: ${appearedList.join(' + ')}! 코인을 사용해 전력을 강화하세요.`;
  nextFloorBtn.textContent = `🚀 ${nextFloorNum}층으로 출발하기`;

  // 모달 내부 HTML 초기화 후 발견된 시설 생성
  intermissionBody.innerHTML = '';

  // [시설 A] 70% 확률 '랜덤 버프구슬 자판기' 생성
  if (hasVendingMachine) {
    buildVendingMachineSection();
  }

  // [시설 B] 35% 확률 '무기 & 방어구 & 치료약 & 버프구슬 상점' 생성
  if (hasGeneralShop) {
    buildGeneralShopSection();
  }

  refreshIntermissionModalCoins();
  intermissionModal.classList.remove('hidden');
  soundEngine.coin();
  addLog(`✨ 층간 휴식 구역 발견! (${appearedList.join(', ')})`, 'reward');
}

// 등급별 확률(75% / 50% / 35% / 10% / 1%)로 입고된 등급 목록을 뽑는 헬퍼 함수
function rollAvailableShopTiers() {
  const rolledTiers = [];
  for (const tier of ITEM_TIERS) {
    // 각 등급의 shopChance(75, 50, 35, 10, 1)% 확률로 등장 여부 독립 판정!
    if (Math.random() * 100 < tier.shopChance) {
      rolledTiers.push(tier);
    }
  }
  // 만약 희박한 확률로 5등급 모두 미등장했다면 기본 희귀(200코인) 1개 입고 보장
  if (rolledTiers.length === 0) {
    rolledTiers.push(ITEM_TIERS[0]);
  }
  return rolledTiers;
}

// [3단계] 랜덤 버프구슬 자판기 UI 섹션 조립 함수
function buildVendingMachineSection() {
  const section = document.createElement('div');
  section.className = 'facility-section';
  section.innerHTML = `
    <div class="facility-title-row">
      <h3>🔮 랜덤 버프구슬 자판기</h3>
      <span class="facility-badge">등장 확률 70% | 구매 시 4대 스탯 중 랜덤 버프 즉시 적용!</span>
    </div>
    <div class="shop-grid" id="vendingGrid"></div>
  `;
  const grid = section.querySelector('#vendingGrid');

  const availableTiers = rollAvailableShopTiers();

  availableTiers.forEach((tier) => {
    const card = document.createElement('div');
    card.className = 'shop-item-card';
    card.style.borderColor = tier.color;
    card.style.boxShadow = `0 0 14px ${tier.color}33`;

    card.innerHTML = `
      <div>
        <span class="item-tier-pill" style="background-color:${tier.color}">${tier.name} 등급 (등장 ${tier.shopChance}%)</span>
        <div class="item-card-name">🔮 랜덤 버프구슬</div>
        <div class="item-card-desc">공격력 / 공속 / 이속 / 최대체력 중 1종 영구 강화 (배율 x${tier.powerMultiplier})</div>
      </div>
      <button class="buy-btn" data-price="${tier.price}">💰 ${tier.price.toLocaleString()} 코인 뽑기</button>
    `;

    const btn = card.querySelector('.buy-btn');
    btn.addEventListener('click', () => {
      if (gameState.coins < tier.price) return;

      // 코인 차감 & 해당 등급의 랜덤 버프구슬 즉시 뽑기!
      gameState.coins -= tier.price;
      const rolledOrb = createItemByTier(tier, 'orb');
      acquireItem(rolledOrb, true);
      soundEngine.buy();

      // 뽑힌 결과를 카드에 바로 표시하고 품절 처리
      card.querySelector('.item-card-name').textContent = `✨ ${rolledOrb.name}`;
      card.querySelector('.item-card-desc').textContent = `적용 완료: ${rolledOrb.desc}!`;
      btn.textContent = '✔ 뽑기 완료';
      card.classList.add('sold');

      refreshIntermissionModalCoins();
      updateHUD();
    });

    grid.appendChild(card);
  });

  intermissionBody.appendChild(section);
}

// [3단계] 무기 & 방어구 & 치료약 & 버프구슬 종합 상점 UI 섹션 조립 함수
function buildGeneralShopSection() {
  const section = document.createElement('div');
  section.className = 'facility-section';
  section.innerHTML = `
    <div class="facility-title-row">
      <h3>🛒 무기 · 방어구 · 치료약 · 버프구슬 상점</h3>
      <span class="facility-badge">등장 확률 35% | 등급별 코인 가격 (200 ~ 1,200코인)</span>
    </div>
    <div class="shop-grid" id="generalShopGrid"></div>
  `;
  const grid = section.querySelector('#generalShopGrid');

  const availableTiers = rollAvailableShopTiers();

  // 각 등장 등급마다 무기/방어구/치료약/버프구슬 중 하나의 실물 아이템 진열
  availableTiers.forEach((tier) => {
    const shopItem = createItemByTier(tier);
    const card = document.createElement('div');
    card.className = 'shop-item-card';
    card.style.borderColor = tier.color;
    card.style.boxShadow = `0 0 14px ${tier.color}33`;

    card.innerHTML = `
      <div>
        <span class="item-tier-pill" style="background-color:${tier.color}">${tier.name} 등급 (등장 ${tier.shopChance}%)</span>
        <div class="item-card-name">${shopItem.icon} ${shopItem.name}</div>
        <div class="item-card-desc">${shopItem.desc}</div>
      </div>
      <button class="buy-btn" data-price="${tier.price}">💰 ${tier.price.toLocaleString()} 코인 구매</button>
    `;

    const btn = card.querySelector('.buy-btn');
    btn.addEventListener('click', () => {
      if (gameState.coins < tier.price) return;

      gameState.coins -= tier.price;
      acquireItem(shopItem, true);
      soundEngine.buy();

      btn.textContent = '✔ 구매 완료';
      card.classList.add('sold');

      refreshIntermissionModalCoins();
      updateHUD();
    });

    grid.appendChild(card);
  });

  intermissionBody.appendChild(section);
}

// 층간 모달 내 보유 코인 및 구매 버튼 활성화/비활성화 실시간 갱신 함수
function refreshIntermissionModalCoins() {
  modalCoinDisplay.textContent = gameState.coins.toLocaleString();
  const buyButtons = intermissionBody.querySelectorAll('.buy-btn');
  buyButtons.forEach((btn) => {
    const card = btn.closest('.shop-item-card');
    if (card && card.classList.contains('sold')) {
      btn.disabled = true;
      return;
    }
    const price = Number(btn.dataset.price);
    btn.disabled = gameState.coins < price;
  });
}

// 층간 모달에서 "다음 층으로 출발하기" 버튼 클릭 시 실행
nextFloorBtn.addEventListener('click', () => {
  intermissionModal.classList.add('hidden');
  gameState.isPaused = false;
  initFloor(gameState.pendingNextFloor);
});

// ==========================================================================
// [함수 11] [3단계 핵심] 20층 옥상 돌파 최종 엔딩 화면 표시 & 새 게임 재시작
// ==========================================================================
function showVictoryEnding() {
  gameState.isPaused = true;
  mouse.isDown = false;
  soundEngine.victory();

  victoryStatsGrid.innerHTML = `
    <div class="victory-stat-item">
      <span>🧑‍🤝‍🧑 총 구출한 생존자</span>
      <strong style="color:#4ade80;">${gameState.rescuedSurvivors}명</strong>
    </div>
    <div class="victory-stat-item">
      <span>🧟 총 처치한 좀비</span>
      <strong style="color:#f87171;">${gameState.totalKills}마리</strong>
    </div>
    <div class="victory-stat-item">
      <span>💰 최종 보유 코인</span>
      <strong style="color:#facc15;">${gameState.coins.toLocaleString()} 코인</strong>
    </div>
    <div class="victory-stat-item">
      <span>⚔️ 최종 공격력 / 🛡️ 방어력</span>
      <strong style="color:#38bdf8;">${player.atk} / ${player.def}</strong>
    </div>
    <div class="victory-stat-item">
      <span>🗡️ 최종 장착 무기</span>
      <strong style="color:${player.weapon.color};">${player.weapon.name}</strong>
    </div>
    <div class="victory-stat-item">
      <span>🦺 최종 장착 방어구</span>
      <strong style="color:${player.armor.color};">${player.armor.name}</strong>
    </div>
  `;

  victoryModal.classList.remove('hidden');
  addLog('🏆 20층 옥상 구조 헬기에 탑승해 모든 생존자와 함께 무사히 탈출했습니다!', 'reward');
}

restartGameBtn.addEventListener('click', () => {
  victoryModal.classList.add('hidden');
  player = createInitialPlayer();
  gameState.coins = 0;
  gameState.rescuedSurvivors = 0;
  gameState.totalKills = 0;
  gameState.isPaused = false;
  gameLog.innerHTML = '';
  renderInventory();
  initFloor(1);
});

// ==========================================================================
// [함수 12] 새로운 층(복도 및 교실 문 4개) 생성 함수
// ==========================================================================
function initFloor(floorNumber) {
  gameState.floor = floorNumber;
  gameState.scene = 'hallway';
  gameState.currentRoom = null;
  gameState.zombies = [];
  gameState.projectiles = [];
  gameState.droppedItems = [];
  gameState.survivorInRoom = null;

  player.x = 80;
  player.y = 270;
  gameState.camera.x = 0;
  gameState.camera.y = 0;

  gameState.doors = [];
  const doorPositionsX = [170, 320, 470, 620];

  for (let i = 0; i < doorPositionsX.length; i++) {
    let pickedRoom;
    if (Math.random() < 0.5) {
      pickedRoom = ROOM_TYPES[0]; // 일반교실 (100코인)
    } else {
      const specialIndex = 1 + Math.floor(Math.random() * (ROOM_TYPES.length - 1));
      pickedRoom = ROOM_TYPES[specialIndex]; // 특수교실 (170코인)
    }

    gameState.doors.push({
      id: i + 1,
      x: doorPositionsX[i],
      y: 70,
      width: 86,
      height: 26,
      roomType: pickedRoom.type,
      roomName: `${floorNumber}층 ${pickedRoom.name}`,
      shortName: pickedRoom.name,
      rewardCoins: pickedRoom.rewardCoins,
      color: pickedRoom.color,
      floorColor: pickedRoom.floorColor,
      cleared: false
    });
  }

  if (floorNumber === gameState.maxFloor) {
    addLog('🚁 드디어 마지막 [20층 옥상 구역]에 도착했습니다! 교실을 돌파하고 구조 헬기에 탑승하세요!', 'reward');
  } else {
    addLog(`🏫 [${floorNumber}층] 복도에 도착했습니다! 교실 문을 열고 생존자를 구출하세요.`, 'info');
  }

  updateHUD();
}

// ==========================================================================
// [함수 13] 교실 문을 열고 진입하는 함수 (층별 좀비 스폰 + 생존자 배치)
// ==========================================================================
function enterRoom(door) {
  player.savedHallwayX = player.x;
  player.savedHallwayY = player.y;

  gameState.scene = 'room';
  gameState.currentRoom = door;
  gameState.projectiles = [];
  gameState.zombies = [];
  gameState.droppedItems = [];
  gameState.survivorInRoom = null;

  const rw = gameState.roomWidth;
  const rh = gameState.roomHeight;

  // 넓어진 교실의 아래쪽 입구 중앙에 플레이어 배치
  player.x = rw / 2;
  player.y = rh - 85;
  updateCamera();

  if (!door.cleared) {
    const scale = getZombieMultiplier(gameState.floor);
    // 교실 넓이가 커진 만큼 각 교실의 좀비 수를 대폭 증가! (1층 10~14마리 -> 20층 52~56마리)
    const baseCount = Math.floor(8 + gameState.floor * 2.2);
    const totalZombies = door.roomType === 'special' ? baseCount + 4 : baseCount;

    // 교실 안쪽 중앙 상단에 생존자 1명 배치
    gameState.survivorInRoom = {
      x: rw / 2,
      y: 165,
      radius: 17,
      rescued: false
    };

    for (let i = 0; i < totalZombies; i++) {
      // 넓은 교실 전역에 골고루 배치하되, 플레이어 시작 위치 바로 앞(260px 이내)은 피해서 안전 스폰
      let zx = 100;
      let zy = 140;
      for (let tries = 0; tries < 25; tries++) {
        zx = 95 + Math.random() * (rw - 190);
        zy = 115 + Math.random() * (rh - 245);
        if (Math.hypot(zx - player.x, zy - player.y) > 260) break;
      }

      const isHeavy = Math.random() < 0.24;
      // 좀비 체력을 대폭 상향! (일반 150 * 배율, 대형 엘리트 280 * 배율)
      const maxHp = Math.round((isHeavy ? 280 : 150) * scale);

      gameState.zombies.push({
        x: zx,
        y: zy,
        radius: isHeavy ? 22 : 16,
        maxHp: maxHp,
        hp: maxHp,
        atk: Math.round((isHeavy ? 14 : 9) * scale),
        speed: isHeavy ? 1.2 + Math.min(0.8, gameState.floor * 0.03) : 1.7 + Math.min(1.2, gameState.floor * 0.05),
        color: isHeavy ? '#991b1b' : '#16a34a',
        isHeavy: isHeavy,
        angle: Math.PI / 2,
        walkPhase: Math.random() * Math.PI * 2
      });
    }

    addLog(`🚪 [${door.roomName}] 진입! 어두운 교실에 좀비 ${totalZombies}마리가 숨어 있습니다! 오른쪽 위 지도를 확인하세요!`, 'combat');
  } else {
    addLog(`🚪 이미 클리어한 [${door.roomName}]입니다.`, 'info');
  }

  updateHUD();
}

// ==========================================================================
// [함수 14] 생존자 구출 처리 함수 (교실 클리어 버프 제거: 구출 인원수만 반영)
// ==========================================================================
function rescueSurvivor() {
  const surv = gameState.survivorInRoom;
  if (!surv || surv.rescued) return;

  surv.rescued = true;
  gameState.rescuedSurvivors += 1;
  soundEngine.rescue();

  addFloatingText(surv.x, surv.y - 28, '🙌 생존자 구출 완료!', '#4ade80');
  addLog(`🙌 생존자를 무사히 구출했습니다! (총 구출: ${gameState.rescuedSurvivors}명)`, 'info');
  updateHUD();
}

// ==========================================================================
// [함수 15] 교실 클리어 처리 함수 (일반 100코인 / 특수 170코인 + 생존자 구출)
// ==========================================================================
function handleRoomClear() {
  const room = gameState.currentRoom;
  if (!room || room.cleared) return;

  room.cleared = true;

  const earnedCoins = room.rewardCoins;
  gameState.coins += earnedCoins;
  soundEngine.coin();

  addFloatingText(player.x, player.y - 30, `+${earnedCoins} 코인 획득!`, '#facc15');
  addLog(`🎉 [${room.roomName}] 클리어! 보상으로 ${earnedCoins} 코인을 획득했습니다!`, 'reward');

  rescueSurvivor();
  updateHUD();
}

// ==========================================================================
// [함수 16] 교실에서 복도로 나가는 함수
// ==========================================================================
function exitToHallway() {
  if (gameState.zombies.length > 0) {
    addFloatingText(player.x, player.y - 25, '좀비를 모두 처치해야 나갈 수 있습니다!', '#f87171');
    return;
  }

  // 바닥에 남아있던 드롭 아이템은 나가는 길에 자동 회수
  while (gameState.droppedItems.length > 0) {
    const leftItem = gameState.droppedItems.pop();
    acquireItem(leftItem, false);
  }

  gameState.scene = 'hallway';
  gameState.currentRoom = null;
  gameState.projectiles = [];
  gameState.survivorInRoom = null;

  player.x = player.savedHallwayX;
  player.y = player.savedHallwayY;
  gameState.camera.x = 0;
  gameState.camera.y = 0;

  addLog('🏫 복도로 나왔습니다. 다른 교실을 탐색하거나 계단(탈출구)으로 이동하세요.', 'info');
  updateHUD();
}

// ==========================================================================
// [함수 17] 플레이어 근거리(야구방망이 근접 부채꼴) 공격 함수
// - 원거리 투사체 발사를 제거하고, 야구 방망이가 닿는 근거리 전방 부채꼴 범위 안의 좀비를 타격!
// ==========================================================================
function performAttack(targetAngle) {
  const now = performance.now();
  const cooldownMs = 1000 / player.aspd;

  if (now - player.lastAttackTime < cooldownMs) return;
  player.lastAttackTime = now;

  // 야구방망이 휘두르는 스윙 애니메이션 발동!
  player.swingTimer = 14;
  player.swingDir *= -1;
  soundEngine.attack();

  // 근거리 공격 사거리 및 전방 부채꼴 반각 설정
  const meleeRange = 84;           // 주인공 기준 84px 이내 근거리 타격!
  const meleeHalfArc = Math.PI * 0.45; // 전방 좌우 약 81도(총 162도) 넓게 휘두르기
  const slashColor = player.weapon.rank > 0 ? player.weapon.color : '#fef08a';

  // 화면에 근거리 야구방망이 타격 범위 이펙트 추가
  gameState.meleeEffects.push({
    x: player.x,
    y: player.y,
    angle: targetAngle,
    range: meleeRange,
    halfArc: meleeHalfArc,
    color: slashColor,
    life: 12,
    maxLife: 12
  });

  // 근거리 범위 안에 들어온 좀비들을 즉시 판정하여 타격 (다수 동시 타격 + 살짝 밀어내기!)
  const world = getWorldSize();
  let hitAny = false;

  for (let j = gameState.zombies.length - 1; j >= 0; j--) {
    const z = gameState.zombies[j];
    const dist = Math.hypot(z.x - player.x, z.y - player.y);

    // 사거리 안에 들어왔는지 확인 (좀비 몸체 반지름까지 포함해 자연스럽게 판정)
    if (dist <= meleeRange + z.radius) {
      const angleToZombie = Math.atan2(z.y - player.y, z.x - player.x);
      const angleDiff = Math.abs(Math.atan2(
        Math.sin(angleToZombie - targetAngle),
        Math.cos(angleToZombie - targetAngle)
      ));

      // 아주 바짝 붙었거나(32px 이내) 전방 부채꼴 각도 안에 있으면 명중!
      if (dist < 32 || angleDiff <= meleeHalfArc) {
        z.hp -= player.atk;
        hitAny = true;
        addFloatingText(z.x, z.y - 18, `-${player.atk}`, '#f87171');

        // 근접 야구방망이 타격감: 맞은 좀비를 살짝 뒤로 밀어냄(넉백)
        const knockback = z.isHeavy ? 10 : 18;
        z.x = Math.max(45, Math.min(world.width - 45, z.x + Math.cos(angleToZombie) * knockback));
        z.y = Math.max(75, Math.min(world.height - 45, z.y + Math.sin(angleToZombie) * knockback));

        // 좀비 처치 판정 (좀비 아이템 드롭 없음!)
        if (z.hp <= 0) {
          gameState.zombies.splice(j, 1);
          gameState.totalKills += 1;
          updateHUD();

          if (gameState.scene === 'room' && gameState.zombies.length === 0) {
            handleRoomClear();
          }
        }
      }
    }
  }

  if (hitAny) {
    soundEngine.hit();
  }
}

// ==========================================================================
// [함수 18] E키 상호작용 처리 (교실 진입 / 복도 복귀 / 층간 이벤트 / 20층 탈출)
// ==========================================================================
function handleInteraction() {
  if (gameState.isPaused) return;

  if (gameState.scene === 'hallway') {
    for (const door of gameState.doors) {
      const doorCenterX = door.x + door.width / 2;
      const doorCenterY = door.y + door.height / 2;
      const dist = Math.hypot(player.x - doorCenterX, player.y - doorCenterY);

      if (dist < 65) {
        enterRoom(door);
        return;
      }
    }

    const st = gameState.stairs;
    const stairCenterX = st.x + st.width / 2;
    const stairCenterY = st.y + st.height / 2;
    const stairDist = Math.hypot(player.x - stairCenterX, player.y - stairCenterY);

    if (stairDist < 75) {
      const clearedCount = gameState.doors.filter(d => d.cleared).length;
      if (clearedCount === 0) {
        addFloatingText(player.x, player.y - 25, '이 층의 교실을 최소 1곳 이상 클리어하세요!', '#f87171');
        addLog('⚠️ 다음 층(또는 탈출구)으로 가려면 현재 층의 교실을 최소 1곳 이상 클리어해야 합니다.', 'combat');
        return;
      }

      if (gameState.floor < gameState.maxFloor) {
        // [3단계 핵심] 다음 층으로 올라가기 전 70% 자판기 / 35% 상점 이벤트 판정!
        triggerFloorIntermission(gameState.floor + 1);
      } else {
        // [3단계 핵심] 20층 옥상 최종 탈출 엔딩!
        showVictoryEnding();
      }
    }
  } else if (gameState.scene === 'room') {
    const exitDoorX = gameState.roomWidth / 2;
    const exitDoorY = gameState.roomHeight - 30;
    const dist = Math.hypot(player.x - exitDoorX, player.y - exitDoorY);

    if (dist < 85) {
      exitToHallway();
    }
  }
}

// ==========================================================================
// [함수 19] 상단 및 좌측 UI 상태 업데이트 함수
// ==========================================================================
function updateHUD() {
  recalculatePlayerStats();

  floorDisplay.textContent = gameState.floor === gameState.maxFloor
    ? `🚁 20층 옥상 (최종)`
    : `${gameState.floor}층 / ${gameState.maxFloor}층`;

  if (gameState.scene === 'hallway') {
    locationDisplay.textContent = gameState.floor === gameState.maxFloor
      ? '🚁 옥상 탈출 복도'
      : '🏫 학교 복도';
  } else if (gameState.currentRoom) {
    locationDisplay.textContent = `🚪 ${gameState.currentRoom.roomName}`;
  }

  const hpPercent = Math.max(0, Math.min(100, (player.hp / player.maxHp) * 100));
  hpBarFill.style.width = `${hpPercent}%`;
  hpText.textContent = `${Math.ceil(player.hp)} / ${player.maxHp}`;

  coinDisplay.textContent = gameState.coins.toLocaleString();
  survivorDisplay.textContent = gameState.rescuedSurvivors;

  statAtk.textContent = player.atk;
  statAspd.textContent = `${player.aspd.toFixed(2)}회`;
  statSpd.textContent = player.speed.toFixed(2);
  statDef.textContent = player.def;

  buffAtkVal.textContent = player.bonusAtk;
  buffAspdVal.textContent = player.bonusAspd.toFixed(2);
  buffSpdVal.textContent = player.bonusSpeed.toFixed(2);
  buffHpVal.textContent = player.bonusHp;

  equipWeaponEl.innerHTML = `🗡️ 무기: <span style="color:${player.weapon.color}">${player.weapon.name} (+${player.weapon.atkBonus})</span>`;
  equipArmorEl.innerHTML = `🦺 방어구: <span style="color:${player.armor.color}">${player.armor.name} (방어+${player.armor.defBonus}/체력+${player.armor.hpBonus})</span>`;

  const scale = getZombieMultiplier(gameState.floor);
  zombieScaleText.textContent = `x${scale.toFixed(2)}`;
  zombieCountText.textContent = `${gameState.zombies.length}마리`;
}

// ==========================================================================
// [함수 20] 매 프레임 물리/이동/전투/드롭 업데이트 함수
// ==========================================================================
function update() {
  // 층간 모달이나 엔딩 창이 열려있을 때는 게임 루프 일시 정지
  if (gameState.isPaused) return;

  // 1. 플레이어 이동 처리
  let dx = 0;
  let dy = 0;
  if (keys['KeyW'] || keys['ArrowUp']) dy -= 1;
  if (keys['KeyS'] || keys['ArrowDown']) dy += 1;
  if (keys['KeyA'] || keys['ArrowLeft']) dx -= 1;
  if (keys['KeyD'] || keys['ArrowRight']) dx += 1;

  if (dx !== 0 && dy !== 0) {
    const length = Math.hypot(dx, dy);
    dx /= length;
    dy /= length;
  }

  player.x += dx * player.speed;
  player.y += dy * player.speed;

  // 이동 중이면 한국군인 걸음걸이 애니메이션 진행
  if (dx !== 0 || dy !== 0) {
    player.walkPhase += 0.25;
  }
  // 야구방망이 스윙 타이머 감소
  if (player.swingTimer > 0) {
    player.swingTimer--;
  }

  const world = getWorldSize();
  const margin = 45;
  player.x = Math.max(margin, Math.min(world.width - margin, player.x));
  player.y = Math.max(margin + 30, Math.min(world.height - margin, player.y));

  // 넓은 교실에서 주인공을 따라다니는 카메라 위치 갱신
  updateCamera();

  // 2. 마우스 방향으로 플레이어 시선 회전 (카메라 오프셋을 더해 월드 좌표로 정확히 변환!)
  const worldMouseX = mouse.x + gameState.camera.x;
  const worldMouseY = mouse.y + gameState.camera.y;
  player.angle = Math.atan2(worldMouseY - player.y, worldMouseX - player.x);

  // 3. 공격 처리
  if (mouse.isDown) {
    performAttack(player.angle);
  } else if (keys['Space']) {
    if (gameState.zombies.length > 0) {
      let nearest = gameState.zombies[0];
      let minDist = Math.hypot(nearest.x - player.x, nearest.y - player.y);
      for (const z of gameState.zombies) {
        const d = Math.hypot(z.x - player.x, z.y - player.y);
        if (d < minDist) {
          minDist = d;
          nearest = z;
        }
      }
      const autoAngle = Math.atan2(nearest.y - player.y, nearest.x - player.x);
      player.angle = autoAngle;
      performAttack(autoAngle);
    } else {
      performAttack(player.angle);
    }
  }

  // 4. 근거리 야구방망이 타격 이펙트 수명 감소 (좀비 처치 및 타격은 performAttack에서 근접 처리!)
  for (let i = gameState.meleeEffects.length - 1; i >= 0; i--) {
    gameState.meleeEffects[i].life--;
    if (gameState.meleeEffects[i].life <= 0) {
      gameState.meleeEffects.splice(i, 1);
    }
  }

  // 5. 바닥에 떨어진 드롭 아이템 획득 판정
  for (let i = gameState.droppedItems.length - 1; i >= 0; i--) {
    const item = gameState.droppedItems[i];
    const dist = Math.hypot(player.x - item.x, player.y - item.y);
    if (dist < player.radius + item.radius + 14) {
      soundEngine.buy();
      acquireItem(item, false);
      gameState.droppedItems.splice(i, 1);
    }
  }

  // 6. 좀비 AI 이동 및 접촉 피해 판정
  const now = performance.now();
  for (const z of gameState.zombies) {
    const angleToPlayer = Math.atan2(player.y - z.y, player.x - z.x);
    z.angle = angleToPlayer;
    z.walkPhase = (z.walkPhase || 0) + 0.16;
    z.x += Math.cos(angleToPlayer) * z.speed;
    z.y += Math.sin(angleToPlayer) * z.speed;

    const dist = Math.hypot(player.x - z.x, player.y - z.y);
    if (dist < player.radius + z.radius) {
      if (now > player.invincibleUntil) {
        const damage = Math.max(1, z.atk - player.def);
        player.hp = Math.max(0, player.hp - damage);
        player.invincibleUntil = now + 600;
        addFloatingText(player.x, player.y - 25, `-${damage} 피해!`, '#ef4444');
        updateHUD();

        if (player.hp <= 0) {
          player.hp = player.maxHp;
          addLog('💀 체력이 모두 소진되어 현재 층 복도 입구에서 재정비합니다!', 'combat');
          initFloor(gameState.floor);
          return;
        }
      }
    }
  }

  // 7. 떠오르는 텍스트 애니메이션 업데이트
  for (let i = gameState.floatingTexts.length - 1; i >= 0; i--) {
    const ft = gameState.floatingTexts[i];
    ft.y -= 0.8;
    ft.life--;
    ft.alpha = ft.life / 52;
    if (ft.life <= 0) {
      gameState.floatingTexts.splice(i, 1);
    }
  }

  updateInteractionHint();
}

// ==========================================================================
// [함수 21] 하단 안내 문구 업데이트 함수
// ==========================================================================
function updateInteractionHint() {
  if (gameState.scene === 'hallway') {
    for (const door of gameState.doors) {
      const dist = Math.hypot(player.x - (door.x + door.width / 2), player.y - (door.y + door.height / 2));
      if (dist < 65) {
        const statusText = door.cleared ? '(클리어 완료)' : `(클리어 보상: ${door.rewardCoins}코인)`;
        interactionHint.textContent = `🚪 [E]키를 눌러 [${door.roomName}]에 진입하기 ${statusText}`;
        return;
      }
    }

    const st = gameState.stairs;
    const stairDist = Math.hypot(player.x - (st.x + st.width / 2), player.y - (st.y + st.height / 2));
    if (stairDist < 75) {
      interactionHint.textContent = gameState.floor === gameState.maxFloor
        ? '🚁 [E]키를 눌러 구조 헬기에 탑승하고 탈출 완료하기!'
        : `🪜 [E]키를 눌러 ${gameState.floor + 1}층으로 이동 (층간 자판기 70% / 상점 35% 판정)`;
      return;
    }

    interactionHint.textContent = '💡 복도의 교실 문 앞에서 [E]키로 진입 | 계단에서 [E]키로 다음 층 이동 | [Q] 치료약 사용';
  } else if (gameState.scene === 'room') {
    if (gameState.zombies.length > 0) {
      interactionHint.textContent = `⚔️ 좀비를 모두 처치해 생존자를 구출하세요! (남은 좀비: ${gameState.zombies.length}마리)`;
    } else {
      interactionHint.textContent = '✅ 교실 클리어 & 생존자 구출 완료! 아래쪽 출구 문에서 [E]키를 눌러 복도로 나가세요!';
    }
  }
}

// ==========================================================================
// [함수 22] 화면(Canvas) 렌더링 함수 (카메라 + 깜깜한 주변 시야 + 오른쪽 위 지도 포함!)
// ==========================================================================
function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // [1단계] 월드 좌표(카메라 이동 적용)로 배경, 아이템, 투사체, 좀비, 주인공 그리기
  ctx.save();
  ctx.translate(-gameState.camera.x, -gameState.camera.y);

  if (gameState.scene === 'hallway') {
    drawHallway();
  } else {
    drawRoom();
  }

  // 바닥에 떨어진 드롭 아이템 그리기
  for (const item of gameState.droppedItems) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(item.x, item.y, item.radius, 0, Math.PI * 2);
    ctx.fillStyle = item.color;
    ctx.shadowColor = item.color;
    ctx.shadowBlur = 14;
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.font = '14px Malgun Gothic';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(item.icon, item.x, item.y);

    ctx.font = 'bold 11px Malgun Gothic';
    ctx.fillStyle = item.color;
    ctx.fillText(item.name, item.x, item.y - 20);
    ctx.restore();
  }

  // 근거리 야구방망이 휘두르기 타격 범위 이펙트 그리기 (부채꼴 근접 스윙!)
  for (const fx of gameState.meleeEffects) {
    const alpha = fx.life / fx.maxLife;
    ctx.save();
    ctx.translate(fx.x, fx.y);

    // 근거리 부채꼴 타격 영역 반투명 채우기
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, fx.range, fx.angle - fx.halfArc, fx.angle + fx.halfArc);
    ctx.closePath();
    ctx.fillStyle = fx.color;
    ctx.globalAlpha = alpha * 0.22;
    ctx.fill();

    // 바깥쪽 날카로운 스윙 궤적 선
    ctx.beginPath();
    ctx.arc(0, 0, fx.range - 3, fx.angle - fx.halfArc, fx.angle + fx.halfArc);
    ctx.strokeStyle = fx.color;
    ctx.globalAlpha = alpha * 0.9;
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.shadowColor = fx.color;
    ctx.shadowBlur = 12;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, fx.range - 5, fx.angle - fx.halfArc * 0.85, fx.angle + fx.halfArc * 0.85);
    ctx.strokeStyle = '#ffffff';
    ctx.globalAlpha = alpha * 0.8;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.restore();
  }

  // 좀비 캐릭터 그리기 (동그라미 대신 탑다운 좀비 캐릭터로 렌더링!)
  for (const z of gameState.zombies) {
    drawZombie(z);
  }

  // 플레이어 캐릭터 그리기 (한국군인 + 야구 방망이)
  drawPlayer();

  ctx.restore();

  // [2단계] 주인공 주변 시야를 깜깜하게 덮는 어둠(Fog of War) 레이어 그리기
  drawDarknessOverlay();

  // [3단계] 데미지/코인 획득 텍스트는 어둠 위에서도 또렷하게 보이도록 화면 좌표로 그리기
  for (const ft of gameState.floatingTexts) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, ft.alpha);
    ctx.font = 'bold 15px Malgun Gothic';
    ctx.fillStyle = ft.color;
    ctx.textAlign = 'center';
    ctx.fillText(ft.text, ft.x - gameState.camera.x, ft.y - gameState.camera.y);
    ctx.restore();
  }

  // [4단계] 화면 오른쪽 위에 전술 지도(미니맵) 그리기 (초록색=좀비, 파란색=주인공!)
  drawMinimap();
}

// ==========================================================================
// [함수 22-A] 주인공 주변 시야를 깜깜하게 만드는 어둠 레이어 그리기
// ==========================================================================
function drawDarknessOverlay() {
  const screenPlayerX = player.x - gameState.camera.x;
  const screenPlayerY = player.y - gameState.camera.y;

  // 교실 내부는 공포감을 살려 시야를 더 좁고 깜깜하게, 복도는 살짝 여유 있게 설정
  const innerRadius = gameState.scene === 'room' ? 58 : 75;
  const outerRadius = gameState.scene === 'room' ? 230 : 285;

  const grad = ctx.createRadialGradient(
    screenPlayerX,
    screenPlayerY,
    innerRadius,
    screenPlayerX,
    screenPlayerY,
    outerRadius
  );
  grad.addColorStop(0.0, 'rgba(0, 0, 0, 0)');         // 주인공 바로 주변은 선명하게 보임
  grad.addColorStop(0.45, 'rgba(2, 6, 23, 0.28)');    // 조금 떨어지면 어둑어둑해짐
  grad.addColorStop(0.78, 'rgba(2, 6, 23, 0.85)');    // 시야 끝자락이 급격히 깜깜해짐
  grad.addColorStop(1.0, 'rgba(2, 6, 23, 0.97)');     // 바깥 영역은 거의 완전 암흑!

  ctx.save();
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.restore();
}

// ==========================================================================
// [함수 22-B] 게임 화면 오른쪽 위 전술 지도(미니맵) 그리기
// - 좀비가 있는 곳: 🟢 초록색 점 (#22c55e)
// - 주인공이 있는 위치: 🔵 파란색 점 (#3b82f6)
// ==========================================================================
function drawMinimap() {
  const world = getWorldSize();
  const mapW = 172;
  const mapH = 114;
  const mapX = canvas.width - mapW - 14;
  const mapY = 14;
  const headerH = 20;

  const innerX = mapX + 6;
  const innerY = mapY + headerH + 4;
  const innerW = mapW - 12;
  const innerH = mapH - headerH - 10;

  ctx.save();

  // 1) 미니맵 외곽 박스 배경 및 네온 테두리
  ctx.fillStyle = 'rgba(9, 13, 22, 0.88)';
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(mapX, mapY, mapW, mapH, 8);
  ctx.fill();
  ctx.stroke();

  // 2) 상단 헤더 타이틀 및 색상 범례 (파랑=나, 초록=좀비)
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(mapX + 2, mapY + 2, mapW - 4, headerH);
  ctx.font = 'bold 11px Malgun Gothic';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#e2e8f0';
  ctx.fillText('🗺️ 지도', mapX + 8, mapY + 15);

  ctx.textAlign = 'right';
  ctx.font = '10px Malgun Gothic';
  ctx.fillStyle = '#60a5fa';
  ctx.fillText('●나', mapX + mapW - 46, mapY + 15);
  ctx.fillStyle = '#4ade80';
  ctx.fillText('●좀비', mapX + mapW - 8, mapY + 15);

  // 3) 미니맵 내부 바닥 구역
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(innerX, innerY, innerW, innerH);
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 1;
  ctx.strokeRect(innerX, innerY, innerW, innerH);

  // 월드 좌표 -> 미니맵 좌표 변환 도우미
  const toMapX = (wx) => innerX + (wx / world.width) * innerW;
  const toMapY = (wy) => innerY + (wy / world.height) * innerH;

  // 4) 현재 장소의 주요 지형 표시 (복도 문/계단 또는 교실 출구/생존자)
  if (gameState.scene === 'hallway') {
    for (const door of gameState.doors) {
      ctx.fillStyle = door.cleared ? '#64748b' : '#facc15';
      ctx.fillRect(toMapX(door.x), toMapY(door.y), (door.width / world.width) * innerW, 5);
    }
    const st = gameState.stairs;
    ctx.fillStyle = gameState.floor === gameState.maxFloor ? '#eab308' : '#38bdf8';
    ctx.fillRect(
      toMapX(st.x),
      toMapY(st.y),
      Math.max(6, (st.width / world.width) * innerW),
      Math.max(10, (st.height / world.height) * innerH)
    );
  } else {
    // 넓은 교실에서 현재 카메라가 보고 있는 시야 범위 사각형 표시
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.lineWidth = 1;
    ctx.strokeRect(
      toMapX(gameState.camera.x),
      toMapY(gameState.camera.y),
      (canvas.width / world.width) * innerW,
      (canvas.height / world.height) * innerH
    );

    // 교실 하단 출구 문 표시
    ctx.fillStyle = gameState.zombies.length === 0 ? '#22c55e' : '#94a3b8';
    ctx.fillRect(toMapX(world.width / 2) - 9, innerY + innerH - 4, 18, 4);

    // 생존자 위치 표시 (노란 작은 점)
    if (gameState.survivorInRoom) {
      ctx.beginPath();
      ctx.arc(toMapX(gameState.survivorInRoom.x), toMapY(gameState.survivorInRoom.y), 3, 0, Math.PI * 2);
      ctx.fillStyle = '#facc15';
      ctx.fill();
    }
  }

  // 5) 🟢 좀비 위치 표시 (모든 좀비를 선명한 초록색 점으로 표시!)
  for (const z of gameState.zombies) {
    ctx.beginPath();
    ctx.arc(toMapX(z.x), toMapY(z.y), z.isHeavy ? 3.4 : 2.5, 0, Math.PI * 2);
    ctx.fillStyle = '#22c55e';
    ctx.fill();
  }

  // 6) 🔵 주인공 위치 표시 (선명한 파란색 점 + 흰색 테두리)
  const px = toMapX(player.x);
  const py = toMapY(player.y);
  ctx.beginPath();
  ctx.arc(px, py, 4.2, 0, Math.PI * 2);
  ctx.fillStyle = '#3b82f6';
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.restore();
}

// ==========================================================================
// [함수 23] 학교 복도 및 계단(20층일 때는 구조 헬기 탈출구) 그리기
// ==========================================================================
function drawHallway() {
  const isRooftop = gameState.floor === gameState.maxFloor;

  ctx.fillStyle = isRooftop ? '#1e3a5f' : '#1e293b';
  ctx.fillRect(20, 60, canvas.width - 40, canvas.height - 80);

  ctx.strokeStyle = isRooftop ? '#38bdf844' : '#334155';
  ctx.lineWidth = 1;
  for (let x = 20; x < canvas.width - 20; x += 60) {
    ctx.beginPath();
    ctx.moveTo(x, 60);
    ctx.lineTo(x, canvas.height - 20);
    ctx.stroke();
  }

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(20, 20, canvas.width - 40, 55);

  for (const door of gameState.doors) {
    ctx.fillStyle = door.cleared ? '#475569' : door.color;
    ctx.fillRect(door.x, door.y, door.width, door.height);
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 2;
    ctx.strokeRect(door.x, door.y, door.width, door.height);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 13px Malgun Gothic';
    ctx.textAlign = 'center';
    ctx.fillText(door.shortName, door.x + door.width / 2, door.y - 18);

    ctx.font = '11px Malgun Gothic';
    ctx.fillStyle = door.cleared ? '#4ade80' : '#facc15';
    const subLabel = door.cleared ? '✔ 구출 완료' : `💰${door.rewardCoins}코인`;
    ctx.fillText(subLabel, door.x + door.width / 2, door.y - 4);
  }

  // 오른쪽 계단 또는 20층 구조 헬기 탈출구
  const st = gameState.stairs;
  ctx.fillStyle = isRooftop ? '#eab308' : '#0284c7';
  ctx.fillRect(st.x, st.y, st.width, st.height);
  ctx.strokeStyle = isRooftop ? '#fef08a' : '#38bdf8';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(st.x, st.y, st.width, st.height);

  ctx.fillStyle = isRooftop ? '#090d16' : '#ffffff';
  ctx.font = 'bold 13px Malgun Gothic';
  ctx.textAlign = 'center';
  ctx.fillText(isRooftop ? '🚁 헬기' : `${gameState.floor + 1}층 계단`, st.x + st.width / 2, st.y + st.height / 2 - 4);
  ctx.font = '11px Malgun Gothic';
  ctx.fillText(isRooftop ? '[E] 탈출' : '[E] 이동', st.x + st.width / 2, st.y + st.height / 2 + 14);
}

// ==========================================================================
// [함수 24] 넓어진 교실 내부(1600x1040) 및 생존자 NPC 그리기
// ==========================================================================
function drawRoom() {
  const room = gameState.currentRoom;
  const rw = gameState.roomWidth;
  const rh = gameState.roomHeight;

  // 교실 전체 어두운 외벽 테두리
  ctx.fillStyle = '#090d16';
  ctx.fillRect(0, 0, rw, rh);

  // 넓어진 교실 바닥
  ctx.fillStyle = room ? room.floorColor : '#1e293b';
  ctx.fillRect(28, 45, rw - 56, rh - 75);

  // 넓은 교실 바닥 타일 격자 무늬 (이동 속도감 & 공간감 표현)
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.12)';
  ctx.lineWidth = 1;
  for (let x = 28; x < rw - 28; x += 80) {
    ctx.beginPath();
    ctx.moveTo(x, 45);
    ctx.lineTo(x, rh - 30);
    ctx.stroke();
  }
  for (let y = 45; y < rh - 30; y += 80) {
    ctx.beginPath();
    ctx.moveTo(28, y);
    ctx.lineTo(rw - 28, y);
    ctx.stroke();
  }

  // 교실 바닥 장식용 책상 실루엣 (전투에 방해되지 않는 배경 소품)
  ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.18)';
  ctx.lineWidth = 1.5;
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 5; col++) {
      const dx = 190 + col * 280;
      const dy = 260 + row * 220;
      ctx.fillRect(dx, dy, 96, 48);
      ctx.strokeRect(dx, dy, 96, 48);
    }
  }

  // 교실 위쪽 대형 칠판
  ctx.fillStyle = '#064e3b';
  ctx.fillRect(rw / 2 - 220, 45, 440, 22);
  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(rw / 2 - 220, 45, 440, 22);

  // 교실 이름 타이틀
  ctx.fillStyle = '#e2e8f0';
  ctx.font = 'bold 20px Malgun Gothic';
  ctx.textAlign = 'center';
  ctx.fillText(room ? `${room.roomName} (클리어 보상: ${room.rewardCoins}코인)` : '교실', rw / 2, 102);

  // 교실 안 생존자 NPC 그리기 (교실 클리어 버프 문구 제거)
  if (gameState.survivorInRoom) {
    const surv = gameState.survivorInRoom;
    ctx.save();
    ctx.beginPath();
    ctx.arc(surv.x, surv.y, surv.radius, 0, Math.PI * 2);
    ctx.fillStyle = surv.rescued ? '#22c55e' : '#f59e0b';
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.font = 'bold 13px Malgun Gothic';
    ctx.fillStyle = surv.rescued ? '#4ade80' : '#fde047';
    ctx.textAlign = 'center';
    const label = surv.rescued ? '🙌 생존자 구출 완료!' : '🆘 구출 대기 생존자';
    ctx.fillText(label, surv.x, surv.y - 24);
    ctx.restore();
  }

  // 넓은 교실 하단 중앙 복도 출구 문
  const exitX = rw / 2 - 70;
  const exitY = rh - 38;
  const canExit = gameState.zombies.length === 0;

  ctx.fillStyle = canExit ? '#22c55e' : '#64748b';
  ctx.fillRect(exitX, exitY, 140, 20);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.strokeRect(exitX, exitY, 140, 20);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px Malgun Gothic';
  ctx.fillText(canExit ? '복도로 나가기 [E]' : '🔒 좀비 처치 필요', rw / 2, exitY - 8);
}

// ==========================================================================
// [함수 25] 탑다운 좀비 캐릭터 그리기 (일반 학교 좀비 & 대형 엘리트 좀비)
// ==========================================================================
function drawZombie(z) {
  const scale = z.isHeavy ? 1.3 : 1.0;
  const phase = z.walkPhase || 0;
  const wobble = Math.sin(phase) * 0.14;        // 비틀거리는 좀비 걸음 흔들림
  const leftArmReach = Math.sin(phase) * 2.5;   // 양팔 교차 뻗기
  const rightArmReach = -Math.sin(phase) * 2.5;

  ctx.save();
  ctx.translate(z.x, z.y);
  ctx.rotate((z.angle || 0) + wobble);
  ctx.scale(scale, scale);

  // 1) 발밑 그림자
  ctx.beginPath();
  ctx.ellipse(0, 2, 16, 14, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
  ctx.fill();

  // 2) 앞으로 쭉 뻗은 좀비 두 팔 (좀비의 상징!)
  const skinColor = z.isHeavy ? '#9b3d3d' : '#74ab5d';
  const skinDark = z.isHeavy ? '#5c1f1f' : '#3d6131';

  // 왼팔
  ctx.fillStyle = skinColor;
  ctx.strokeStyle = skinDark;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(4, -14, 17 + leftArmReach, 6, 3);
  ctx.fill();
  ctx.stroke();
  // 왼손 핏자국
  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.arc(20 + leftArmReach, -11, 2.2, 0, Math.PI * 2);
  ctx.fill();

  // 오른팔
  ctx.fillStyle = skinColor;
  ctx.beginPath();
  ctx.roundRect(4, 8, 17 + rightArmReach, 6, 3);
  ctx.fill();
  ctx.stroke();
  // 오른손 핏자국
  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.arc(20 + rightArmReach, 11, 2.2, 0, Math.PI * 2);
  ctx.fill();

  // 3) 찢어진 학교 교복(일반) / 피 묻은 체육복(대형 엘리트) 어깨와 몸통
  ctx.fillStyle = z.isHeavy ? '#7f1d1d' : '#334155';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-9, -15, 17, 30, 7);
  ctx.fill();
  ctx.stroke();

  // 교복 디테일 (일반: 흰 셔츠 조각 & 핏자국 / 대형: 흰 체육복 줄무늬)
  if (z.isHeavy) {
    ctx.fillStyle = '#fca5a5';
    ctx.fillRect(-5, -14, 3, 28);
    ctx.fillStyle = '#450a0a';
    ctx.beginPath();
    ctx.arc(-2, 7, 4.5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(1, -5, 5, 10);
    // 어깨 핏자국
    ctx.fillStyle = '#b91c1c';
    ctx.beginPath();
    ctx.arc(-2, -9, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(2, 8, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }

  // 4) 좀비 머리 (부패한 피부 + 헝클어진 머리카락 + 흉터)
  ctx.beginPath();
  ctx.arc(1, 0, 10.5, 0, Math.PI * 2);
  ctx.fillStyle = skinColor;
  ctx.fill();
  ctx.strokeStyle = skinDark;
  ctx.lineWidth = 2;
  ctx.stroke();

  // 뒤통수 헝클어진 어두운 머리카락
  ctx.fillStyle = z.isHeavy ? '#271212' : '#1e293b';
  ctx.beginPath();
  ctx.arc(-2, 0, 9.5, Math.PI * 0.55, Math.PI * 1.45);
  ctx.fill();
  // 삐죽 나온 머리카락 가닥
  ctx.fillRect(-10, -6, 5, 2.5);
  ctx.fillRect(-11, 2, 6, 2.5);

  // 이마 상처 자국
  ctx.strokeStyle = '#991b1b';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(1, -5);
  ctx.lineTo(5, -2);
  ctx.stroke();

  // 5) 어둠 속에서 빛나는 좀비의 두 눈 (정면 +X 방향)
  ctx.fillStyle = z.isHeavy ? '#ff2a2a' : '#fde047';
  ctx.shadowColor = z.isHeavy ? '#ef4444' : '#facc15';
  ctx.shadowBlur = 6;
  ctx.beginPath();
  ctx.arc(7.2, -3.6, 2.1, 0, Math.PI * 2);
  ctx.arc(7.2, 3.6, 2.1, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  // 6) 머리 위 체력 바 (좀비 회전과 무관하게 항상 수평으로 표시)
  const barW = z.isHeavy ? 42 : 34;
  const barH = 6;
  const hpRatio = Math.max(0, z.hp / z.maxHp);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(z.x - barW / 2, z.y - z.radius - 16, barW, barH);
  ctx.fillStyle = z.isHeavy ? '#f97316' : '#ef4444';
  ctx.fillRect(z.x - barW / 2, z.y - z.radius - 16, barW * hpRatio, barH);
}

// ==========================================================================
// [함수 26] 주인공 캐릭터 그리기: 🇰🇷 한국군인 + 야구 방망이 (스윙 애니메이션 포함!)
// ==========================================================================
function drawPlayer() {
  const walkSwing = Math.sin(player.walkPhase || 0) * 4.5;

  ctx.save();
  ctx.translate(player.x, player.y);
  ctx.rotate(player.angle);

  // 피격 무적 시간 동안 깜빡임 표시
  if (performance.now() < player.invincibleUntil) {
    ctx.globalAlpha = 0.6;
  }

  // 1) 발밑 그림자
  ctx.beginPath();
  ctx.ellipse(0, 2, 20, 16, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
  ctx.fill();

  // 2) 검은색 한국군 전투화(군화) - 이동 시 앞뒤로 교차하며 걸음 표현
  ctx.fillStyle = '#111827';
  ctx.strokeStyle = '#374151';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(-2 + walkSwing, -13, 10, 6, 2.5);
  ctx.roundRect(-2 - walkSwing, 7, 10, 6, 2.5);
  ctx.fill();
  ctx.stroke();

  // 3) 등 뒤 전술 배낭 (군장 파우치)
  ctx.fillStyle = '#3a472e';
  ctx.strokeStyle = '#1f2918';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(-18, -11, 9, 22, 3);
  ctx.fill();
  ctx.stroke();
  // 배낭 고정 스트랩
  ctx.fillStyle = '#1f2937';
  ctx.fillRect(-17, -6, 7, 2.5);
  ctx.fillRect(-17, 3.5, 7, 2.5);

  // 4) 야구 방망이 + 전술 장갑 팔 그리기 (공격 시 힘차게 휘두르는 스윙 모션!)
  // 대기 시에는 오른쪽 앞(-0.55 rad)으로 들고 있고, 공격 시 반대쪽까지 호쾌하게 스윙
  let batSwingAngle = 0.45;
  if (player.swingTimer > 0) {
    const progress = 1 - (player.swingTimer / 14); // 0 -> 1
    const startAngle = -1.35 * player.swingDir;
    const endAngle = 1.35 * player.swingDir;
    batSwingAngle = startAngle + (endAngle - startAngle) * progress;

    // 스윙 중 반달 모양 타격 궤적(잔상) 이펙트 그리기
    if (player.swingTimer > 3) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(4, 0, 34, Math.min(startAngle, batSwingAngle), Math.max(startAngle, batSwingAngle));
      ctx.strokeStyle = player.weapon.rank > 0 ? player.weapon.color : '#fef08a';
      ctx.globalAlpha = (player.swingTimer / 14) * 0.65;
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.restore();
    }
  }

  // 야구 방망이 몸체 렌더링
  ctx.save();
  ctx.translate(6, 5);
  ctx.rotate(batSwingAngle);

  // 오른팔 (전투복 소매 + 검은 전술 장갑)
  ctx.fillStyle = '#4b5c3b';
  ctx.beginPath();
  ctx.roundRect(-5, -4, 13, 8, 3);
  ctx.fill();
  ctx.fillStyle = '#1f2937';
  ctx.beginPath();
  ctx.arc(8, 0, 4.2, 0, Math.PI * 2);
  ctx.fill();

  // 야구 방망이 실루엣 (손잡이 끝 놉 -> 검은 그립 -> 굵어지는 배트 배럴!)
  const batMainColor = player.weapon.rank > 0 ? player.weapon.color : '#d99b52';
  const batHighlight = player.weapon.rank > 0 ? '#ffffff88' : '#f5d096';

  // 방망이 놉(끝부분)
  ctx.fillStyle = '#18181b';
  ctx.beginPath();
  ctx.arc(2, 0, 3, 0, Math.PI * 2);
  ctx.fill();

  // 방망이 본체 (점점 굵어지는 진짜 야구 방망이 모양)
  ctx.beginPath();
  ctx.moveTo(4, -2.2);
  ctx.lineTo(14, -2.6);
  ctx.lineTo(31, -5.8);
  ctx.arc(31, 0, 5.8, -Math.PI / 2, Math.PI / 2);
  ctx.lineTo(14, 2.6);
  ctx.lineTo(4, 2.2);
  ctx.closePath();
  ctx.fillStyle = batMainColor;
  ctx.fill();
  ctx.strokeStyle = '#291c0e';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // 검은 그립 테이프 감긴 손잡이
  ctx.fillStyle = '#18181b';
  ctx.fillRect(4, -2.5, 9, 5);

  // 배트 나무결 / 메탈 광택 하이라이트 & 포인트 링
  ctx.fillStyle = batHighlight;
  ctx.fillRect(15, -3.5, 16, 2);
  ctx.fillStyle = '#1f2937';
  ctx.fillRect(26, -5.2, 2.4, 10.4);
  ctx.restore();

  // 왼팔 (균형 잡는 전술 장갑 팔)
  ctx.fillStyle = '#4b5c3b';
  ctx.beginPath();
  ctx.roundRect(-2, -17, 13, 7, 3);
  ctx.fill();
  ctx.fillStyle = '#1f2937';
  ctx.beginPath();
  ctx.arc(11, -13.5, 3.8, 0, Math.PI * 2);
  ctx.fill();

  // 5) 한국군 디지털 위장 전투복 상체 & 어깨
  ctx.fillStyle = '#4d5e3c'; // 한국군 국방 카키/올리브 베이스
  ctx.strokeStyle = player.armor.rank > 0 ? player.armor.color : '#1f2918';
  ctx.lineWidth = player.armor.rank > 0 ? 2.8 : 2;
  ctx.beginPath();
  ctx.roundRect(-10, -16, 19, 32, 8);
  ctx.fill();
  ctx.stroke();

  // 한국군 화강암 디지털 픽셀 위장무늬 패치 (어깨 & 등)
  const camoPatches = [
    { x: -7, y: -13, w: 5, h: 4, c: '#2e3b23' },
    { x: -2, y: -9, w: 4, h: 5, c: '#9e956f' },
    { x: -8, y: 2, w: 5, h: 5, c: '#2b2d2f' },
    { x: -1, y: 7, w: 6, h: 4, c: '#2e3b23' },
    { x: 2, y: -12, w: 4, h: 4, c: '#8f8764' },
    { x: 1, y: 10, w: 4, h: 4, c: '#9e956f' }
  ];
  for (const cp of camoPatches) {
    ctx.fillStyle = cp.c;
    ctx.fillRect(cp.x, cp.y, cp.w, cp.h);
  }

  // 🇰🇷 왼쪽 어깨 한국군 태극기 패치!
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(-5, -15, 7.5, 5);
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 0.6;
  ctx.strokeRect(-5, -15, 7.5, 5);
  // 태극 원 (위 빨강, 아래 파랑)
  ctx.beginPath();
  ctx.arc(-1.25, -12.5, 1.5, Math.PI, 0);
  ctx.fillStyle = '#dc2626';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(-1.25, -12.5, 1.5, 0, Math.PI);
  ctx.fillStyle = '#2563eb';
  ctx.fill();

  // 6) 한국군 디지털 위장 방탄모(헬멧) & 전술 고글
  ctx.beginPath();
  ctx.arc(1, 0, 11.5, 0, Math.PI * 2);
  ctx.fillStyle = '#485738';
  ctx.fill();
  ctx.strokeStyle = '#1f2918';
  ctx.lineWidth = 2;
  ctx.stroke();

  // 방탄모 위 디지털 픽셀 위장무늬
  ctx.fillStyle = '#2b3620';
  ctx.fillRect(-5, -6, 5, 4);
  ctx.fillRect(0, 2, 5, 4);
  ctx.fillStyle = '#9c936d';
  ctx.fillRect(-6, 2, 4, 4);
  ctx.fillRect(1, -6, 4, 3);
  ctx.fillStyle = '#27292b';
  ctx.fillRect(-2, -1, 4, 3);

  // 방탄모 앞면 전술 고글 스트랩 & 검은 고글 렌즈
  ctx.strokeStyle = '#111827';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(1, 0, 11, -Math.PI * 0.45, Math.PI * 0.45);
  ctx.stroke();

  // 앞쪽 고글 렌즈 2개
  ctx.fillStyle = '#0f172a';
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(7.5, -6.5, 4.2, 5.2, 1.5);
  ctx.roundRect(7.5, 1.3, 4.2, 5.2, 1.5);
  ctx.fill();
  ctx.stroke();

  // 고글 유리 반사광
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(9.2, -5.2, 1.2, 2.2);
  ctx.fillRect(9.2, 2.5, 1.2, 2.2);

  ctx.restore();
}

// ==========================================================================
// 9. 키보드, 마우스 및 사운드 토글 이벤트 리스너 등록
// ==========================================================================
// [넓은 화면 모드] 토글 함수 (버튼 클릭 또는 키보드 F키)
function toggleWideMode() {
  const isWide = appContainer.classList.toggle('wide-mode');
  wideModeBtn.classList.toggle('active', isWide);
  wideModeBtn.textContent = isWide ? '🖥️ 기본 화면' : '🖥️ 넓은 화면';
}

wideModeBtn.addEventListener('click', toggleWideMode);

// [전체화면 모드] 토글 함수
fullscreenBtn.addEventListener('click', () => {
  if (!document.fullscreenElement) {
    appContainer.requestFullscreen?.().catch(() => {});
  } else {
    document.exitFullscreen?.().catch(() => {});
  }
});

document.addEventListener('fullscreenchange', () => {
  const isFs = Boolean(document.fullscreenElement);
  fullscreenBtn.classList.toggle('active', isFs);
  fullscreenBtn.textContent = isFs ? '⛶ 전체화면 종료' : '⛶ 전체화면';
});

soundToggleBtn.addEventListener('click', () => {
  soundEngine.enabled = !soundEngine.enabled;
  soundToggleBtn.textContent = soundEngine.enabled ? '🔊 소리 ON' : '🔇 소리 OFF';
});

window.addEventListener('keydown', (e) => {
  keys[e.code] = true;
  if (e.code === 'KeyE') {
    handleInteraction();
  } else if (e.code === 'KeyQ') {
    useQuickPotion();
  } else if (e.code === 'KeyF' && !gameState.isPaused) {
    toggleWideMode();
  }
});

window.addEventListener('keyup', (e) => {
  keys[e.code] = false;
});

canvas.addEventListener('mousemove', (e) => {
  const rect = canvas.getBoundingClientRect();
  mouse.x = (e.clientX - rect.left) * (canvas.width / rect.width);
  mouse.y = (e.clientY - rect.top) * (canvas.height / rect.height);
});

canvas.addEventListener('mousedown', (e) => {
  if (e.button === 0 && !gameState.isPaused) {
    mouse.isDown = true;
  }
});

window.addEventListener('mouseup', (e) => {
  if (e.button === 0) {
    mouse.isDown = false;
  }
});

// ==========================================================================
// 10. 게임 시작 및 메인 루프 실행
// ==========================================================================
function gameLoop() {
  update();
  draw();
  requestAnimationFrame(gameLoop);
}

renderInventory();
initFloor(1);
gameLoop();
