// 목표 창: 이야기 목표마다 자세한 힌트, 섬마다의 부탁(곁가지 목표), 지도 깃발. giant.js 다음, map.js 앞에 읽는다
// 이야기 목표(QUESTS)는 번호로 저장되므로 건드리지 않는다. 부탁은 이름표(id)로 저장한다: S.side = { id: 센 수, 마치면 -1 }

// ---- 재료를 얻는 곳
const WHERE = {
  branch: '해변과 숲에 떨어진 가지를 줍습니다.', wood: '돌도끼로 나무를 벱니다.', plank: '작업대에서 통나무로 켭니다.', stone: '작은 돌무더기를 줍거나 돌곡괭이로 바위를 캡니다.', flint: '흑요석 언덕의 검은 바위나 바위산에서 곡괭이로 캡니다.', fiber: '물가와 풀밭의 실갈대에서 얻습니다.', rope: '풀섬유 3개를 꼬아 만듭니다. 작업대가 없어도 됩니다.', berry: '풀밭과 숲의 열매덤불에서 땁니다.', herb: '숲과 물가의 약초를 뜯습니다.', clay: '호숫가와 샘 둘레의 찰흙더미에서 얻습니다.', brick: '가마에서 찰흙으로 굽습니다.', shell: '해변에서 줍습니다.', meat: '사냥한 생물을 손질합니다.', hide: '초롱목이나 뿔바람이처럼 가죽 있는 생물을 손질합니다.', bone: '몸집 있는 생물을 손질합니다.', leather: '건조대에서 생가죽으로 만듭니다.', feather: '칼깃이나 갯두루미를 손질합니다.', tide: '북쪽 잿벌의 큰너울을 쓰러뜨리고 손질합니다.',
  amber: '해돋이땅 층층고원의 주황빛 호박바위를 캡니다.', bluewood: '해돋이땅 푸른등 숲의 나무를 벱니다.', cotton: '해돋이땅 금물결벌의 솜방울풀이나 솜꼬리에게서 얻습니다.', melon: '해돋이땅과 한별섬의 물박덩굴에서 땁니다.', mistcap: '독안개가 낀 동안 해돋이땅 푸른등 숲에 돋습니다.', cattail: '썰물벌 부들밭에서 벱니다.', salt: '홍수가 지난 썰물벌 갯벌과, 솟아오른 소금벌에 있습니다.', iron: '금간뫼에서 지진으로 땅이 갈라진 동안 드러납니다. 땅이 이어진 뒤에는 바다등뼈의 광맥에서도 나옵니다.', ingot: '가마에서 쇳돌 2개로 굽습니다.', cone: '금간뫼 바람솔을 벨 때 가끔 떨어집니다.', ember: '불숨섬에서 용암이 식는 동안 골짜기에 드러납니다. 한별섬의 별바위에서도 가끔 나옵니다.', shard: '그 섬의 우두머리를 쓰러뜨리고 손질합니다.', cavecap: '굴에 버섯밭을 놓거나 벽 속의 버섯 굴을 파면 나옵니다.', starore: '점선 길을 도는 바위메를 때리면 떨어집니다.', nightfang: '밤울음이를 쓰러뜨리고 손질합니다.', '@fish': '물가에서 낚시합니다.',
};
// 이야기 목표의 자세한 힌트. 순서는 QUESTS와 같다
const TIPS = [
  '가지 곁에 서서 행동 단추를 누르거나 가지를 바로 누르세요. 누르고 있으면 이어서 줍습니다.', '해변 안쪽과 풀밭에 많습니다. 큰 바위는 곡괭이가 있어야 캡니다.', '맨손으로 만들 수 있습니다. 가지와 돌이 모자라면 창에 붉게 나옵니다.', '갈퀴숲의 큰 나무를 여러 번 치면 통나무가 나옵니다.', '모닥불은 추위를 막고 요리에 쓰입니다. 불빛 가까이에는 작은 맹수가 다가오지 않습니다.', '만든 뒤 무기 단추에서 고르세요. 무기는 쓸수록 닳습니다.', '붉은 원이 다 차기 전에 구르기로 피하고, 원이 사라진 뒤에 때리세요.', '쓰러진 생물에게 다가가 행동을 누르면 손질합니다. 생고기를 들고 모닥불 곁에서 제작 창을 여세요.', '풀섬유 3개로 밧줄 1개를 꼰 다음 만드세요.', '찌가 잠기면 바로 누르고, 물고기가 날뛸 때는 손을 떼세요. 미끼를 지니면 입질이 빨라집니다.',
  '집을 지을 자리 가까이에 두면 편합니다. 널빤지, 활, 옷을 여기서 만듭니다.', '집 앞에서 저녁 6시부터 잘 수 있고, 쓰러지면 여기서 일어납니다.', '창고 가까이에서는 가방에 없어도 창고의 재료로 만들고 지을 수 있습니다.', '살 곳이 비어 있으면 몇 분 안에 찾아옵니다. 마을 창에서 할 일을 정해 주세요.', '돌이 많이 듭니다. 곡괭이로 흑요석 언덕과 바위를 캐면 빨리 모입니다.', '무엇이든 지으면 숙련이 오릅니다. 울타리가 값싸게 올리기 좋습니다.', '움막 하나에 2명쯤 삽니다. 이음집의 침실이나 굴의 잠자리도 셉니다.', '큰 원이 뜨면 두 번 굴러 멀리 피하세요. 뒤로 돌아가 때리고, 체력이 절반이면 연고를 바르세요. 물러나면 조금씩 회복하니 한 번에 몰아붙이세요.', '벽돌 24개에는 찰흙 48개가 듭니다. 주민에게 채집을 맡기면 쌓입니다. 다 세운 뒤 주민 4명과 함께 등대를 누르세요.',
  '뛰면 달아납니다. 멈춰 섰다가 조금씩 다가가 먹이 단추가 나오면 누르세요. 세 번쯤 먹이면 따라옵니다.', '우리가 하나 늘 때마다 동료를 하나 더 둘 수 있습니다. 넓은 평지가 필요합니다.', '무두가죽은 건조대에서 만듭니다. 안장 하나로 모든 동료를 탑니다.', '벼릴 때마다 흑요석과 뼈가 듭니다. 가장 자주 쓰는 무기 하나에 모으세요.', '물에 닿은 바닷가에서만 지을 수 있습니다. 화면을 바다 쪽으로 옮겨 초록빛 자리를 찾으세요.', '배에 올라 바다로 나아가면 작은 지도에 바람과 땅이 나옵니다. 큰 지도에 깃발을 꽂으면 방향이 보입니다.', '나무와 가지, 풀섬유를 배로 가져가도 되고 노을솔을 베어도 됩니다.', '돌곡괭이 여분을 챙기세요. 바위 하나에서 한두 개가 나옵니다.', '느리지만 한 방이 셉니다. 등 뒤로 돌며 붉은 원을 피하세요.', '지금까지의 창보다 길고 셉니다.',
  '만들면 저절로 씁니다. 안개 속에서 독기가 세 배쯤 천천히 쌓입니다.', '집 가까이에 세우면 안개 속에서도 마을이 맑습니다.', '안개 예고가 뜨면 숲 가까이 가서 기다리세요. 버섯은 안개가 걷히면 사라집니다. 층층고원처럼 높은 곳에서는 숨을 돌릴 수 있습니다.', '물리면 독기가 쌓입니다. 숨가리개를 쓰고, 안개가 없는 때에 싸우면 훨씬 쉽습니다.', '벽돌 16개는 가마가 필요합니다. 해돋이땅에도 가마를 하나 지어 두면 편합니다.', '등대에 불을 밝히면 이 땅의 안개가 절반으로 줄고, 다음 땅의 뱃길이 열립니다.',
  '해돋이땅 북쪽 바닷가에서 배를 타고 위로 곧장 가세요.', '둑은 한가운데 땅을 물에서 지켜 주고, 기둥집은 위에 올라가 피합니다. 높은 솟을언덕에 짓는 것도 방법입니다.', '만들면 저절로 입습니다. 물에 빠져도 뭍까지 갈 틈이 생깁니다.', '홍수가 한 번 지나가면 갯벌에 남아 있습니다. 네 개는 한 번에 모을 수 있습니다.', '갯벌에서 싸우면 발이 묶이지 않습니다. 다음 홍수가 오기 전에 끝내세요.', '소금수정 4개와 별조각은 창고에 넣지 말고 가져오세요. 창고 가까이라면 그대로 써도 됩니다.', '밝히면 홍수가 약해지고 서쪽 뱃길이 열립니다.',
  '썰물벌 서쪽 바닷가에서 배를 타고 왼쪽으로 곧장 가세요.', '집 곁에 서면 왼쪽 아래에 버팀목 단추가 나옵니다. 지진 손상이 3분의 1로 줄어듭니다.', '지도에 나오는 금(fault) 가까이에서 지진을 기다리세요. 틈이 벌어진 동안 가장자리의 붉은 돌을 곡괭이로 캡니다. 틈은 구르기로 건넙니다.', '쇠붙이 2개면 쇳돌 4개가 듭니다.', '내리찍기의 원이 큽니다. 원이 뜨면 두 번 구르세요. 바위산 곁은 낙석이 있으니 들판으로 끌고 나오세요.', '쇠붙이 4개, 곧 쇳돌 8개가 듭니다. 지진 두 번쯤이면 모입니다.', '밝히면 지진이 약해지고 남쪽 뱃길이 열립니다.',
  '금간뫼 남쪽 바닷가에서 배를 타고 아래로 곧장 가세요.', '큰 지도에 용암 골짜기 세 줄이 나옵니다. 막은 골짜기 아래에서는 불돌이 나오지 않으니 한두 줄은 남겨 두세요.', '화산이 멎은 뒤 식는 골짜기에서 붉은 돌을 캡니다. 아직 붉게 흐르는 곳은 밟지 마세요.', '눈과 비에도 꺼지지 않고, 밤울음이도 다가오지 못합니다.', '가장 강한 우두머리입니다. 연고와 해물탕을 넉넉히 챙기고, 달려들 때 옆으로 구르세요.', '불돌 4개와 쇠붙이 3개가 듭니다. 쇳돌은 금간뫼에서 가져와야 합니다.', '밝히면 사흘 뒤 빙하시대가 옵니다. 준비가 끝난 뒤에 밝히셔도 됩니다.',
  '만들면 저절로 지닙니다. 솜누비옷과 함께라면 눈 속에서도 오래 다닐 수 있습니다.', '바다가 물러난 뒤에는 어느 섬에서든 큰 지도의 한가운데로 걸어가면 됩니다.', '집에서 열네 걸음 안에 불돌화로를 세우면 됩니다. 굴이라면 화덕과 잠자리를 한 칸씩 놓으세요. 재료를 미리 창고에 쌓아 두세요.', '바다가 물러난 뒤에는 못에서만 낚입니다. 첫 섬의 거울호수, 한별섬 한가운데의 별못, 큰 지도에서 흰 테를 두른 소금못 여덟 곳이 있습니다. 얼음 위에 서면 낚시 단추가 나옵니다.', '온기가 절반 아래로 내려가면 불 곁으로 가세요. 밭은 얼지만 굴의 버섯밭은 자랍니다.',
  '높은 땅이 가장 좋습니다. 버팀목은 집 곁에 서면 왼쪽 아래 단추로 댑니다.', '안개와 물은 높은 곳, 지진은 트인 곳, 화산은 지붕 밑입니다. 굴은 공기가 탁해지면 잠시 나와야 합니다.', '재해가 날마다 세집니다. 끝내도 건물은 남습니다.', '발이 떨어질 자리에 붉은 원이 뜹니다. 원을 피해 옆구리를 때리세요. 쇠메가 가장 좋습니다.', '낮에 굴을 찾아가 처음 한 방을 크게 때리세요. 크게 다치면 달아나니 탈것을 타고 쫓거나 다음 밤을 기다리세요.', '가장 강한 무기입니다. 별쇳돌은 바위메를, 밤송곳니는 밤울음이를 쫓아 얻으세요.',
];

// ---- 섬마다의 부탁. L은 섬 번호, 6은 하나로 이어진 땅. n()이 있으면 그 값을 센다
const petN = (...k) => () => S.pets.filter(p => k.includes(p.k)).length, onLand = (k, L) => () => S.blds.filter(b => b.k === k && landAt(b.x) === L).length;
const SIDE = [
  { id: 'e1', L: 1, x: '푸른등나무 모으기', t: 'get', k: 'bluewood', c: 8, h: '푸른등 숲의 푸르게 빛나는 나무를 돌도끼로 베세요. 밤에 더 잘 보입니다.', r: { rope: 3 } },
  { id: 'e2', L: 1, x: '솜방울 모으기', t: 'get', k: 'cotton', c: 12, h: '금물결벌의 하얀 솜방울풀에서 땁니다. 달아나는 솜꼬리에게서도 얻습니다.', r: { leather: 2 } },
  { id: 'e3', L: 1, x: '모래송곳 세 마리 잡기', t: 'kill', k: 'dart', c: 3, h: '붉은 바닷가와 고원 둘레에서 떼로 다닙니다. 한 마리씩 끌어내세요.', r: { salve: 2 } },
  { id: 'e4', L: 1, x: '솜누비옷 만들기', t: 'make', k: 'quilt', c: 1, h: '작업대에서 솜방울 12개로 만듭니다. 뒷날 빙하시대에 큰 도움이 됩니다.', r: { hide: 4 } },
  { id: 'e5', L: 1, x: '물박죽 두 그릇 끓이기', t: 'make', k: 'melonsoup', c: 2, h: '물박 2개와 약초를 들고 모닥불 곁에서 만드세요.', r: { bait: 6 } },
  { id: 'e6', L: 1, x: '호박목걸이 만들기', t: 'make', k: 'charm', c: 1, h: '작업대에서 호박석과 조개로 만듭니다. 기력이 훨씬 빨리 찹니다.', r: { amber: 2 } },
  { id: 'e7', L: 1, x: '해돋이땅의 생물 길들이기', t: 'pet', k: 'sail', ks: ['sail', 'dart'], n: petN('sail', 'dart'), c: 1, h: '돛등이는 물때열매로, 모래송곳은 지치게 한 뒤 생고기로 길들입니다.', r: { melon: 4 } },
  { id: 'f1', L: 2, x: '부들 모으기', t: 'get', k: 'cattail', c: 16, h: '물가 부들밭에 빽빽합니다. 기둥집과 둑, 뜸조끼에 두루 쓰입니다.', r: { rope: 3 } },
  { id: 'f2', L: 2, x: '밀물돔 낚기', t: 'fish', k: 'snapper', c: 1, wet: 1, h: '홍수로 물이 찬 동안에만 썰물벌에서 낚입니다. 솟을언덕이나 기둥집에서 줄을 던지세요.', r: { salve: 3 } },
  { id: 'f3', L: 2, x: '뻘물이 세 마리 잡기', t: 'kill', k: 'snap', c: 3, h: '갯골 둘레에 삽니다. 물속에서는 싸울 수 없으니 뭍으로 끌어내세요.', r: { bone: 4 } },
  { id: 'f4', L: 2, x: '갯두루미의 깃 얻기', t: 'kill', k: 'crane', c: 2, h: '겁이 많아 달아납니다. 깃활로 멀리서 노리거나 탈것을 타고 쫓으세요.', r: { arrow: 16 } },
  { id: 'f5', L: 2, x: '기둥집과 둑을 모두 갖추기', n: () => (onLand('stilt', 2)() ? 1 : 0) + (onLand('levee', 2)() ? 1 : 0), t: 'build', k: 'levee', ks: ['stilt', 'levee'], c: 2, h: '물을 막는 길과 피하는 길을 하나씩 마련해 두세요.', r: { brick: 6 } },
  { id: 'f6', L: 2, x: '홍수를 위에서 지켜보기', c: 1, wet: 1, f: () => tide > 1 && (!!pl.perch || pl.lv > 0 && !pl.under), h: '홍수가 찼을 때 기둥집이나 이음집 위층에 올라가 있으면 됩니다.', r: { grillfish: 4 } },
  { id: 'f7', L: 2, x: '뻘물이 길들이기', t: 'pet', k: 'snap', n: petN('snap'), c: 1, h: '힘을 뺀 뒤 생고기를 던지세요. 타고 헤엄치면 기력이 줄지 않습니다.', r: { meat: 5 } },
  { id: 'f8', L: 2, x: '해독즙 두 병 끓이기', t: 'make', k: 'antidote', c: 2, h: '안개버섯과 약초를 모닥불에서 끓입니다. 뒷날 별돌의 사흘에도 쓰입니다.', r: { herb: 5 } },
  { id: 'r1', L: 3, x: '돌뿔이 두 마리 잡기', t: 'kill', k: 'ramhorn', c: 2, h: '보라덤불벌에 삽니다. 먼저 건드리지 않으면 덤비지 않습니다. 돌진할 때 옆으로 구르세요.', r: { leather: 2 } },
  { id: 'r2', L: 3, x: '벼랑발톱 세 마리 잡기', t: 'kill', k: 'crack', c: 3, h: '바위산 기슭에 삽니다. 빠르니 벽을 등지고 싸우세요.', r: { salve: 3 } },
  { id: 'r3', L: 3, x: '솔씨 줍기', t: 'get', k: 'cone', c: 4, h: '바람솔을 벨 때 세 번에 한 번쯤 떨어집니다.', r: { wood: 8 } },
  { id: 'r4', L: 3, x: '쇠붙이 네 개 굽기', t: 'make', k: 'ingot', c: 4, h: '가마 곁에서 쇳돌 2개와 가지 2개로 하나를 굽습니다.', r: { brick: 6 } },
  { id: 'r5', L: 3, x: '건물 세 채에 버팀목 대기', c: 3, n: () => S.blds.filter(b => b.br).length, h: '건물 곁에 서서 왼쪽 아래 단추를 누르세요. 높은 집일수록 먼저 대는 것이 좋습니다.', r: { plank: 8 } },
  { id: 'r6', L: 3, x: '상한 건물 고치기', t: 'mend', k: '*', c: 1, h: '지진으로 기운 건물 곁에 서면 고치기 단추가 나옵니다. 널빤지가 듭니다.', r: { plank: 6 } },
  { id: 'r7', L: 3, x: '금간뫼의 생물 길들이기', t: 'pet', k: 'ramhorn', ks: ['ramhorn', 'crack'], n: petN('ramhorn', 'crack'), c: 1, h: '돌뿔이는 물때열매로, 벼랑발톱은 지치게 한 뒤 생고기로 길들입니다.', r: { berry: 10 } },
  { id: 'r8', L: 3, x: '무기를 +5까지 벼리기', c: 5, n: () => upBest(), h: '작업대 곁 제작 창의 무기 벼리기에서 올립니다. 흑요석과 뼈를 모아 두세요.', r: { flint: 6 } },
  { id: 'b1', L: 4, x: '잿등이 두 마리 잡기', t: 'kill', k: 'slag', c: 2, h: '잿빛들에 삽니다. 느리지만 단단하니 쇠메로 비틀거리게 하세요.', r: { leather: 2 } },
  { id: 'b2', L: 4, x: '불씨꼬리 세 마리 잡기', t: 'kill', k: 'wisp', c: 3, h: '숯나무 숲에 삽니다. 밤에는 꼬리 불씨가 멀리서도 보입니다.', r: { salve: 3 } },
  { id: 'b3', L: 4, x: '따뜻한 샘에 몸 담그기', c: 1, f: () => landAt(pl.x) === 4 && Math.hypot(pl.x - FIRE.x - SPA.x, pl.z - SPA.z) < 7, at: () => ({ x: FIRE.x + SPA.x, z: SPA.z }), h: '산 서쪽에 김이 오르는 샘이 있습니다. 가까이 가면 몸이 녹습니다.', r: { salve: 2 } },
  { id: 'b4', L: 4, x: '화산을 지붕 밑에서 넘기기', c: 1, f: () => landAt(pl.x) === 4 && blowNow().ph === 'on' && blowNow().left < 25 && roofed(), h: '화산이 멎을 때 지붕이나 굴 안에 있으면 됩니다. 돌에 맞지 않게 미리 들어가세요.', r: { stew: 2 } },
  { id: 'b5', L: 4, x: '불돌 모으기', t: 'get', k: 'ember', c: 10, h: '식는 골짜기를 따라 여러 개가 드러납니다. 두 번째 화산까지 기다려도 됩니다.', r: { ingot: 2 } },
  { id: 'b6', L: 4, x: '용암둑 두 곳 쌓기', t: 'build', k: 'dam', c: 2, n: onLand('dam', 4), h: '세 골짜기 가운데 두 곳만 막으면 마을과 불돌을 모두 지킵니다.', r: { clay: 8 } },
  { id: 'b7', L: 4, x: '불숨섬의 생물 길들이기', t: 'pet', k: 'slag', ks: ['slag', 'wisp'], n: petN('slag', 'wisp'), c: 1, h: '잿등이는 물때열매로, 불씨꼬리는 지치게 한 뒤 생고기로 길들입니다. 곁에 있으면 덜 춥습니다.', r: { meat: 5 } },
  { id: 'b8', L: 4, x: '식은 흑요석 캐기', t: 'get', k: 'flint', c: 10, h: '용암이 식은 골짜기의 검게 반짝이는 돌이나 검은바위를 캐세요.', r: { arrow: 16 } },
  { id: 'h1', L: 5, x: '별송곳니 두 마리 잡기', t: 'kill', k: 'fang', c: 2, h: '하늘솔숲과 별돌밭에 삽니다. 덩치가 커도 뒤로 돌면 느립니다.', r: { bone: 6 } },
  { id: 'h2', L: 5, x: '바람발이 길들이기', t: 'pet', k: 'gale', n: petN('gale'), c: 1, h: '가장 빠른 탈것입니다. 멈춰 서서 가까이 올 때까지 기다린 뒤 물때열매를 던지세요.', r: { berry: 10 } },
  { id: 'h3', L: 5, x: '구름목이나 별송곳니 길들이기', t: 'pet', k: 'tower', ks: ['tower', 'fang'], n: petN('tower', 'fang'), c: 1, h: '구름목이는 물때열매 여덟 번, 별송곳니는 지치게 한 뒤 생고기 여섯 번입니다.', r: { melon: 5 } },
  { id: 'h4', L: 5, x: '별샘 찾아가기', c: 1, f: () => landAt(pl.x) === 5 && Math.hypot(pl.x - HUB.x - SPRING6.x, pl.z - SPRING6.z) < 9, at: () => ({ x: HUB.x + SPRING6.x, z: SPRING6.z }), h: '별못 서쪽에 있는 작고 둥근 샘입니다.', r: { herb: 6 } },
  { id: 'h5', L: 5, x: '별바위 캐기', t: 'node', k: 'starrock', c: 3, h: '별돌밭의 보랏빛 바위입니다. 가끔 불돌이 나옵니다.', r: { ember: 2 } },
  { id: 'h6', L: 5, x: '굴버섯 거두기', t: 'get', k: 'cavecap', c: 8, h: '굴에 버섯밭을 놓으면 반나절마다 네 개씩 거둡니다. 빙하시대에도 자랍니다.', r: { clay: 6 } },
  { id: 'h7', L: 5, x: '버섯탕 끓이기', t: 'make', k: 'cavesoup', c: 1, h: '굴의 화덕이나 모닥불에서 굴버섯 3개와 약초로 끓입니다.', r: { salve: 3 } },
  { id: 'h8', L: 5, x: '굴을 스무 칸까지 파기', c: 20, n: () => Math.max(0, ...S.blds.filter(b => b.k === 'cave').map(b => b.cells.length)), h: '넓은 굴은 별돌의 사흘 동안 공기도 오래갑니다. 버팀목을 잊지 마세요.', r: { plank: 10 } },
  { id: 'j1', L: 6, x: '드러난 옛것 일곱 곳 찾기', c: 7, n: () => SITES.filter((s, i) => S.seen['site' + i]).length, at: () => { const l = SITES.map((s, i) => ({ s, i, p: toLand(s.x, s.z) })).filter(o => !S.seen['site' + o.i]).sort((a, b) => ringDist(a.p, pl) - ringDist(b.p, pl))[0]; return l?.p; }, h: '옛 등대와 바다짐승의 뼈, 난파선이 큰 지도에 이름으로 나옵니다. 닿을 때마다 선물이 있습니다.', r: { ingot: 4 } },
  { id: 'j2', L: 6, x: '바다밑 광맥 캐기', t: 'node', k: 'deepvein', c: 4, h: '바다등뼈 언덕의 붉은 점이 박힌 바위입니다. 지진을 기다리지 않아도 쇳돌이 나옵니다.', r: { ember: 2 } },
  { id: 'j3', L: 6, x: '마른 산호 캐기', t: 'node', k: 'coral', c: 6, h: '분홍빛 마른 산호숲에 많습니다. 곡괭이가 필요합니다.', r: { rope: 4 } },
  { id: 'j4', L: 6, x: '노을목이의 열매 받기', t: 'fruit', k: '*', c: 3, at: () => near4('sunneck'), h: '큰 지도에 나오는 노을목이 무리 곁을 함께 걸으면 이따금 떨어뜨립니다.', r: { melon: 6 } },
  { id: 'j5', L: 6, x: '어린 노을목이 길들이기', t: 'pet', k: 'calf', n: petN('calf'), c: 1, h: '물박 8개를 모아 무리 곁으로 가세요. 때리면 어른들이 화를 냅니다.', r: { melon: 6 } },
  { id: 'j6', L: 6, x: '밤울음이를 불돌화로로 막아 내기', c: 1, f: () => !!S.seen.ward, h: '밤에 울음이 들리면 불돌화로 곁에 서 있으세요. 다가오지 못하고 돌아갑니다.', r: { meat: 8 } },
  { id: 'j7', L: 6, x: '별쇠갑옷 만들기', t: 'make', k: 'starmail', c: 1, h: '작업대에서 별쇳돌 6개로 만듭니다. 받는 피해가 절반으로 줄어듭니다.', r: { salve: 5 } },
  { id: 'j8', L: 6, x: '바위메 쓰러뜨리기', t: 'kill', k: 'titan', c: 1, h: '아주 오래 걸립니다. 붉은 원을 피하며 며칠에 나누기보다 한 번에 몰아붙이세요. 물러나면 회복합니다.', r: { starore: 4 } },
];
const LANDS7 = ['첫 섬', '해돋이땅', '썰물벌', '금간뫼', '불숨섬', '한별섬', '하나의 땅'], landOpen = L => L === 6 ? riseK === 1 : L === 0 || !!S.seen[[0, 'east', 'flat', 'rift', 'ember', 'hub'][L]];
const near4 = k => { const e = beasts.filter(e => e.k === k && !e.gone && !e.dead).sort((a, b) => ringDist(a, pl) - ringDist(b, pl))[0]; return e && { x: e.x, z: e.z }; };
const sideDone = q => S.side?.[q.id] === -1, sideOpen = q => landOpen(q.L) && !(q.wet && riseK > 0 && !sideDone(q)), sideList = () => SIDE.filter(sideOpen);
const sideN = q => { if (sideDone(q)) return q.c; let n = S.side?.[q.id] || 0; if (q.n) n = Math.max(n, q.n()); if (q.t === 'make' && S.gear[q.k]) n = q.c; if (q.t === 'get') n = Math.max(n, (S.inv[q.k] || 0) + (S.stock[q.k] || 0)); return Math.min(n, q.c); };
{ const q0 = quest; quest = (t, k, n) => { q0(t, k, n); if (!S.side) S.side = {}; for (const q of SIDE) if (q.t === t && !q.n && (q.k === '*' || q.k === k) && !sideDone(q) && sideOpen(q)) S.side[q.id] = (S.side[q.id] || 0) + n; };
  const g0 = gatherHit; gatherHit = a => { const e = a.e, h = e?.hp; g0(a); if (e?.kind === 'node' && h > 0 && !(e.hp > 0)) quest('node', e.k, 1); };
  const m0 = mend; mend = () => { const b = mendable(), was = b?.dm >= 1; m0(); if (was && !(b.dm >= 1)) quest('mend', b.k, 1); }; }
let sideT = 1, sideFor = null; function sideStep(dt) {
  if (sideFor !== S) { sideFor = S; sideT = 1; } if ((sideT -= dt) > 0) return; sideT = .5; if (!S.side) S.side = {}; const done = [];
  for (const q of SIDE) if (!sideDone(q) && sideOpen(q)) { if (q.f && q.f()) S.side[q.id] = q.c; if (sideN(q) >= q.c) { S.side[q.id] = -1; done.push(q); } } if (!done.length) return;
  for (const q of done) for (const [k, n] of Object.entries(q.r)) { if (weight() + ITEMS[k].w * n <= cap()) S.inv[k] = (S.inv[k] || 0) + n; else S.stock[k] = (S.stock[k] || 0) + n; }
  const q = done[0]; toast(done.length > 2 ? `이미 해낸 섬 부탁 ${done.length}가지의 보상을 받았습니다` : done.map(q => `섬 부탁을 마쳤습니다: ${q.x}. ${rewardOf(q)}을(를) 받았습니다`).join(' '), 1); if (S.pin && done.some(q => q.id === S.pin)) delete S.pin; sfx('quest'); dirty = true;
}
const rewardOf = q => Object.entries(q.r).map(([k, n]) => `${ITEMS[k].n} ${n}개`).join(', ');
{ const p0 = perilStep; perilStep = dt => { p0(dt); sideStep(dt); }; const s0 = parseSave; parseSave = t => { const o = s0(t); if (o) { const r = {}; for (const q of SIDE) { const v = o.side?.[q.id]; if (Number.isFinite(v)) r[q.id] = v < 0 ? -1 : Math.min(q.c, Math.floor(v)); } o.side = r; if (!SIDE.some(q => q.id === o.pin && r[q.id] !== -1)) delete o.pin; } return o; }; }

// ---- 어디로 가면 되는가: 가장 가까운 곳에 깃발을 꽂는다
const gives = (n, k) => NODES[n.k].out.some(o => o[0] === k), nearest4 = l => l.reduce((m, e) => { const d = ringDist(e, pl) + (joined || landAt(e.x) === landAt(pl.x) ? 0 : 400); return d < (m?.d ?? 1e9) ? { e, d } : m; }, null)?.e;
function spotOf(k, deep = 0) { // 재료 k를 얻을 가장 가까운 곳
  const raw = { plank: 'wood', rope: 'fiber', brick: 'clay', leather: 'hide', ingot: 'iron' }[k]; if (raw && deep < 2) return spotOf(raw, deep + 1); if (k === '@fish') return null;
  const n = nearest4(nodes.filter(n => n.hp > 0 && gives(n, k) && landOpen(landAt(n.x)))), b = nearest4(beasts.filter(e => !e.gone && !e.dead && BEASTS[e.k].drop[k] && !(BEASTS[e.k].boss && !['tide', 'shard', 'nightfang', 'starore'].includes(k)) && landOpen(landAt(e.x)))); return n && b ? nearest4([n, b]) : n || b;
}
const SMELT = () => nearest4([{ x: LAKE.x, z: LAKE.z }, ...(landOpen(5) || riseK === 1 ? [{ x: HUB.x, z: 0 }] : []), ...(riseK === 1 ? BRINE.map(l => toLand(l.x, l.z)) : [])]);
const LANDQ = { land: 1, flat: 2, rift: 3, ember: 4, hub: 5 }, BOSSQ = { shard: 'gloom', shard3: 'maw', shard4: 'mount', shard5: 'crest' }, LITQ = { lit2: 'light2', lit3: 'light3', lit4: 'light4', lit5: 'light5' };
const needOf = q => q.t === 'make' ? RECIPES.find(r => r.id === q.k)?.need : q.t === 'build' ? BUILDS[q.k]?.need : null;
const missing = q => { const n = needOf(q); if (!n) return []; const l = Object.keys(n).filter(k => has(k) < n[k]); if (q.ks && q.t === 'build') return Object.keys(BUILDS[q.k].need).filter(k => has(k) < BUILDS[q.k].need[k]); return l; };
function locate(q) {
  if (!q) return null; if (q.at) return q.at(); if (q.k === 'smelt') return SMELT(); if (LANDQ[q.t]) { const L = LANDQ[q.t]; return toLand(RP[L].x * .86, RP[L].z * .86); } if (BOSSQ[q.t]) return near4(BOSSQ[q.t]); if (LITQ[q.t]) return S.blds.find(b => b.k === LITQ[q.t]);
  if (q.t === 'kill') return q.k === '*' ? nearest4(beasts.filter(e => !e.gone && !e.dead && landAt(e.x) === landAt(pl.x))) : near4(q.k); if (q.t === 'pet') { const ks = q.ks || (q.k === '*' ? ['neck'] : [q.k]); return nearest4(beasts.filter(e => ks.includes(e.k) && !e.gone && !e.dead)); }
  if (q.t === 'get') return spotOf(q.k); if (q.t === 'node') return nearest4(nodes.filter(n => n.k === q.k && n.hp > 0)); for (const k of missing(q)) { const p = spotOf(k); if (p) return p; } return null;
}
function flagTo(q) { const p = locate(q); if (!p) return toast('지금은 가리킬 곳이 없습니다. 힌트를 따라가 보세요'); const at = { x: p.x, z: p.z }; if (landAt(at.x) && !(S.lit || S.seen.sail)) return toast('아직 갈 수 없는 땅입니다'); const d = ringDist(at, pl); if (d < 4) return toast('바로 곁에 있습니다', 1); sheet(null); S.flag = { x: +at.x.toFixed(1), z: +at.z.toFixed(1) }; dirty = true; sfx('pick'); toast(`${wayName(ringOf(at.x, at.z).x, ringOf(at.x, at.z).z)}으로 ${Math.round(d)}걸음 떨어진 곳에 깃발을 꽂았습니다`, 1); }

// ---- 목표 창과 왼쪽 위 안내
const openQ = {}, openD = (id, was) => (openQ[id] ?? !!was) ? ' open' : ''; // 창을 다시 그려도 펼친 것은 그대로 둔다
$('sbody').addEventListener('toggle', e => { const id = e.target.dataset?.d; if (id) openQ[id] = e.target.open; }, true);
const pinned = () => { const q = S.pin && SIDE.find(q => q.id === S.pin); return q && sideOpen(q) && !sideDone(q) ? q : null; };
const sideWord = () => { const l = sideList(), n = l.filter(sideDone).length; return l.length ? ` · 섬 부탁 ${n}/${l.length}` : ''; };
function guide(q, tip) { // 힌트, 재료, 재료를 얻는 곳
  const need = needOf(q), miss = missing(q), r = q.t === 'make' ? RECIPES.find(r => r.id === q.k) : null, lvN = (r?.lv || q.t === 'build' && BUILDS[q.k]?.lv), out = [`<p>${q.h}</p>`]; if (tip) out.push(`<p>${tip}</p>`);
  if (lvN && lv(lvN[0]) < lvN[1]) out.push(`<p><b>${SKILLS[lvN[0]]} 숙련 ${lvN[1]}레벨이 필요합니다.</b> 지금은 ${lv(lvN[0])}레벨입니다.</p>`); if (r?.st) out.push(`<p class="mute">만드는 곳: ${STATIONS[r.st]}</p>`);
  if (need) out.push(needs(need)); const ask = need ? miss : q.t === 'get' && WHERE[q.k] ? [q.k] : []; if (ask.length) out.push(`<ul class="where">${ask.map(k => `<li><b>${itemName(k)}</b> ${WHERE[k] || ''}</li>`).join('')}</ul>`); return out.join('');
}
const TABS_Q = () => [['지금 목표', 0], ['섬 부탁', sideList().filter(q => !sideDone(q)).length], ['이야기 전체', 0]];
function questView() {
  const q = questShown(), tab = tabNow.quest;
  if (tab === '지금 목표') { const nx = q && QUESTS[S.q + 1], p = pinned(); return `${q ? `<article class="goal"><h3>${q.x}<small>${q.c > 1 ? `${q.n} / ${q.c}` : ''}</small></h3>${guide(q, TIPS[S.q])}<div class="row"><button class="go" data-a="find">지도에 깃발 꽂기</button></div></article>${nx ? `<p class="mute">다음 목표: ${nx.x}</p>` : ''}` : `<article class="goal"><h3>${!S.lit ? '물때등대에 불 밝히기' : '이야기 목표를 모두 마쳤습니다'}</h3><p>${!S.lit ? '주민 4명이 모이면 물때등대 앞에서 불 밝히기를 누르세요.' : '섬 부탁을 돌아보거나 마을을 가꾸며 지내셔도 좋습니다.'}</p></article>`}${p ? `<h3>따라가는 부탁</h3>${sideCard(p, 1)}` : ''}`; }
  if (tab === '이야기 전체') { const at = q ? S.q : S.lit ? QUESTS.length : 19; return `<p class="mute">마친 목표를 누르면 그때의 힌트를 다시 볼 수 있습니다.</p>${QUESTS.slice(0, Math.min(QUESTS.length, at + 1)).map((o, i) => `<details class="old" data-d="q${i}"${openD('q' + i, i === at)}><summary>${i < at ? '✓ ' : ''}${o.x}</summary><p>${o.h}</p><p>${TIPS[i]}</p></details>`).reverse().join('')}`; }
  const ls = [...new Set(sideList().map(q => q.L))], here = riseK === 1 && landAt(pl.x) !== 5 && onBed(pl.x, pl.z) ? 6 : landAt(pl.x); if (!ls.length) return '<p>해돋이땅에 닿으면 섬마다 부탁이 생깁니다. 순서 없이 하고 싶은 것부터 하시면 되고, 마치면 보상을 받습니다.</p>';
  return `<p class="mute">순서 없이 하고 싶은 것부터 하세요. 마치면 바로 보상을 받습니다.</p>${ls.sort((a, b) => (b === here) - (a === here) || b - a).map(L => { const l = sideList().filter(q => q.L === L), n = l.filter(sideDone).length; return `<h3>${LANDS7[L]}<small>${n} / ${l.length}</small></h3>${l.sort((a, b) => sideDone(a) - sideDone(b)).map(q => sideCard(q)).join('')}`; }).join('')}`;
}
const sideCard = (q, open) => sideDone(q) ? `<p class="done">✓ ${q.x}</p>` : `<details class="side" data-d="${q.id}"${openD(q.id, open)}><summary><b>${q.x}</b>${q.c > 1 ? `<span>${sideN(q)} / ${q.c}</span>` : ''}</summary>${guide(q)}<p class="mute">보상: ${rewardOf(q)}</p><div class="row"><button data-a="find:${q.id}">지도에 깃발 꽂기</button><button data-a="pin:${q.id}" aria-pressed="${S.pin === q.id}">${S.pin === q.id ? '그만 따라가기' : '화면에 띄우기'}</button></div></details>`;
$('sbody').addEventListener('click', e => { const b = e.target.closest('[data-a^="find"],[data-a^="pin:"]'); if (!b) return; e.stopImmediatePropagation(); const [a, id] = b.dataset.a.split(':'), q = id ? SIDE.find(q => q.id === id) : questNow(); if (a === 'find') return flagTo(q); if (S.pin === id) delete S.pin; else { S.pin = id; toast('왼쪽 위에 함께 보여 드립니다', 1); } dirty = true; sheet('quest', null, 1); }, true);
{ const el = $('quest'); el.setAttribute('role', 'button'); el.tabIndex = 0; el.setAttribute('aria-label', '목표와 힌트 열기'); const go = () => { if (!playing || $('tale') && !$('tale').hidden) return; audio(); open_ === 'quest' ? sheet(null) : sheet('quest'); }; el.addEventListener('click', go); el.addEventListener('keydown', e => { if (e.key === 'Enter') go(); }); addEventListener('keydown', e => { if (e.code === 'KeyJ' && playing && !e.repeat && !e.target.matches('input,textarea')) go(); }); }
