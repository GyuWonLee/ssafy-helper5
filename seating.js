document.addEventListener('DOMContentLoaded', () => {
    const generateSeatsButton = document.getElementById('generate-seats');
    const confirmSeatsButton = document.getElementById('confirm-seats');
    const group1Div = document.getElementById('group-1');
    const group2Div = document.getElementById('group-2');
    const group3Div = document.getElementById('group-3');

    const HISTORY_KEY = 'ssafy17_partner_history';
    const DEFAULT_HISTORY_LIMIT = 5; // 기본 제외 기록 횟수를 3회에서 5회로 늘립니다.

    // 로컬 추가 설정을 읽어오는 함수
    async function loadSeatingConfig() {
        try {
            const response = await fetch('seating.local.json');
            if (!response.ok) {
                return {};
            }
            return await response.json();
        } catch (error) {
            console.log("로컬 추가 설정 파일을 찾을 수 없습니다. 기본 설정으로 진행합니다.");
            return {};
        }
    }

    // 히스토리 불러오기
    function loadHistory(limit) {
        const data = localStorage.getItem(HISTORY_KEY);
        if (data) {
            try { return JSON.parse(data); } catch (e) { console.error('히스토리 파싱 오류', e); }
        }
        return { history_limit: limit, user_history: {} };
    }

    // 히스토리 저장
    function saveHistory(data) {
        localStorage.setItem(HISTORY_KEY, JSON.stringify(data));
    }

    // 여러 조건(히스토리, 규칙)을 필터링하여 랜덤 배치하는 함수
    function generateFilteredPairs(students, historyData, avoidPairingRules = []) {
        const userHistory = historyData.user_history || {};
        const maxRetries = 100;

        
        const isRestrictedPair = (s1, s2) => {
            if (!avoidPairingRules || avoidPairingRules.length === 0) {
                return false;
            }
            for (const pair of avoidPairingRules) {
                if ((pair[0] === s1 && pair[1] === s2) || (pair[0] === s2 && pair[1] === s1)) {
                    return true;
                }
            }
            return false;
        };

        for (let attempt = 0; attempt < maxRetries; attempt++) {
            let pool = shuffle([...students]);
            let pairs = [];
            let singleStudentPair = null;

            if (pool.length % 2 !== 0) {
                singleStudentPair = [pool.pop(), '짝꿍 없음'];
            }

            let success = true;
            while (pool.length > 0) {
                const student1 = pool.pop();
                let paired = false;

                for (let i = pool.length - 1; i >= 0; i--) {
                    const candidate = pool[i];
                    const s1History = userHistory[student1] || [];
                    const s2History = userHistory[candidate] || [];

                    // 조건 체크: 히스토리 및 지정된 규칙에 위배되지 않는지 확인
                    if (!s1History.includes(candidate) && !s2History.includes(student1) && !isRestrictedPair(student1, candidate)) {
                        pairs.push([student1, pool.splice(i, 1)[0]]);
                        paired = true;
                        break;
                    }
                }
                if (!paired) {
                    success = false;
                    break; 
                }
            }
            if (success) return { pairs, singleStudentPair };
        }

        // 1단계 시도 실패 시, 히스토리를 제외하고 재시도
        console.warn(`[알림] 모든 조건(히스토리 포함)을 만족하는 배치를 찾지 못했습니다. 히스토리를 무시하고 사용자 지정 규칙만 적용하여 재시도합니다.`);
        for (let attempt = 0; attempt < maxRetries; attempt++) {
            let pool = shuffle([...students]);
            let pairs = [];
            let singleStudentPair = null;

            if (pool.length % 2 !== 0) {
                singleStudentPair = [pool.pop(), '짝꿍 없음'];
            }

            let success = true;
            while (pool.length > 0) {
                const student1 = pool.pop();
                let paired = false;

                for (let i = pool.length - 1; i >= 0; i--) {
                    const candidate = pool[i];
                    // 히스토리 체크를 제외하고, 사용자 지정 규칙만 확인
                    if (!isRestrictedPair(student1, candidate)) {
                        pairs.push([student1, pool.splice(i, 1)[0]]);
                        paired = true;
                        break;
                    }
                }
                if (!paired) {
                    success = false;
                    break; 
                }
            }
            if (success) return { pairs, singleStudentPair };
        }

        // 2단계 시도마저 실패 시, null을 반환하여 배치 불가 알림
        console.error(`[오류] 지정된 규칙(짝 제외 등)으로는 배치가 불가능합니다. 규칙을 완화하거나 학생 수를 확인해주세요.`);
        return null;
    }

    // 카드 DOM을 생성하고 애니메이션을 실행하는 헬퍼 함수
    function createSeatCardDOM(pair) {
        const container = document.createElement('div');
        container.className = 'seat-container';
        const card = document.createElement('div');
        card.className = 'seat-card';
        const front = document.createElement('div');
        front.className = 'seat-front';
        front.textContent = 'SSAFY';
        const back = document.createElement('div');
        back.className = 'seat-back';
        back.textContent = `${pair[0]} - ${pair[1]}`;
        // 생성된 이름표를 직접 수정할 수 있도록 contenteditable 속성 추가
        back.setAttribute('contenteditable', 'true');

        card.appendChild(front);
        card.appendChild(back);
        container.appendChild(card);
        
        return { container, card };
    }

    // URL에서 좌석을 불러올 때 사용하는, 이미 뒤집힌 카드 DOM 생성 함수
    function createFlippedSeatCardDOM(content) {
        const container = document.createElement('div');
        container.className = 'seat-container';
        const card = document.createElement('div');
        card.className = 'seat-card flipped'; // 처음부터 뒤집힌 상태
        const front = document.createElement('div');
        front.className = 'seat-front';
        front.textContent = 'SSAFY';
        const back = document.createElement('div');
        back.className = 'seat-back';
        back.textContent = content;
        back.setAttribute('contenteditable', 'true');

        card.appendChild(front);
        card.appendChild(back);
        container.appendChild(card);
        
        return container;
    }

    // 현재 좌석 배치를 브라우저 세션(sessionStorage)에 저장하는 함수 (URL 노출 방지)
    function saveCurrentSeats() {
        const g1 = Array.from(group1Div.querySelectorAll('.seat-back')).map(el => el.textContent).join(';');
        const g2 = Array.from(group2Div.querySelectorAll('.seat-back')).map(el => el.textContent).join(';');
        const g3 = Array.from(group3Div.querySelectorAll('.seat-back')).map(el => el.textContent).join(';');

        sessionStorage.setItem('current_seats_g1', g1);
        sessionStorage.setItem('current_seats_g2', g2);
        sessionStorage.setItem('current_seats_g3', g3);
        
        // 주소창에 파라미터가 남아있다면 깔끔하게 지워줍니다.
        if (window.location.search) {
            history.replaceState(null, '', window.location.pathname);
        }
    }

    // 세션 스토리지에서 좌석을 복원하는 함수
    function loadCurrentSeats() {
        // 기존 URL 방식 링크를 타고 온 경우도 호환되도록 처리
        const params = new URLSearchParams(window.location.search);
        const g1 = params.get('g1') || sessionStorage.getItem('current_seats_g1');
        const g2 = params.get('g2') || sessionStorage.getItem('current_seats_g2');
        const g3 = params.get('g3') || sessionStorage.getItem('current_seats_g3');

        if (!g1 && !g2 && !g3) {
            return; // 저장된 좌석 정보가 없으면 종료
        }

        group1Div.innerHTML = '';
        group2Div.innerHTML = '';
        group3Div.innerHTML = '';

        if (g1) {
            g1.split(';').filter(c => c).forEach(content => {
                group1Div.appendChild(createFlippedSeatCardDOM(content));
            });
        }
        if (g2) {
            g2.split(';').filter(c => c).forEach(content => {
                group2Div.appendChild(createFlippedSeatCardDOM(content));
            });
        }
        if (g3) {
            g3.split(';').filter(c => c).forEach(content => {
                group3Div.appendChild(createFlippedSeatCardDOM(content));
            });
        }
        
        // 복원 후 URL이 지저분하다면 정리
        if (window.location.search) {
            history.replaceState(null, '', window.location.pathname);
        }
    }

    // --- 페이지 로드 및 이벤트 리스너 설정 ---

    // 1. 메인 화면 등에서 링크를 클릭해 새로 넘어온 경우(navigate) 이전 좌석을 초기화하여 빈 화면으로 시작합니다.
    // (새로고침(reload)을 하거나 뒤로가기로 왔을 때만 자리를 유지합니다.)
    const navEntries = performance.getEntriesByType("navigation");
    if (navEntries.length > 0 && navEntries[0].type === "navigate") {
        sessionStorage.removeItem('current_seats_g1');
        sessionStorage.removeItem('current_seats_g2');
        sessionStorage.removeItem('current_seats_g3');
    }

    // 2. 세션에서 좌석 정보를 불러와 복원 시도 (위에서 초기화되었다면 빈 화면 유지)
    loadCurrentSeats();

    // 3. 사용자가 수동으로 좌석 이름을 수정하면 상태를 저장하도록 리스너 추가
    document.getElementById('seating-chart').addEventListener('blur', (event) => {
        if (event.target.matches('.seat-back[contenteditable="true"]')) {
            saveCurrentSeats();
        }
    }, true);

    // 자리 생성 기능
    generateSeatsButton.addEventListener('click', async () => {
        const students = getStudents();
        if (students.length === 0) return;
 
        const config = await loadSeatingConfig();
        const historyLimit = config.history_limit || DEFAULT_HISTORY_LIMIT;
        // 로컬 설정에서 '짝으로 만들지 않을' 학생 쌍 목록을 불러옵니다.
        const avoidPairingRules = (config.avoid_pairing || []).map(pair => 
            pair.map(name => typeof name === 'string' ? name.trim() : name)
        );

        const allCards = [];

        // Clear previous results
        group1Div.innerHTML = '';
        group2Div.innerHTML = '';
        group3Div.innerHTML = '';
        
        // 최근 기록을 피해서 짝 생성
        const historyData = loadHistory(historyLimit);
        const result = generateFilteredPairs(students, historyData, avoidPairingRules);

        if (!result) {
            alert('현재 설정된 규칙(짝 제외 등)으로는 배치가 불가능합니다.\n로컬 설정 파일의 내용을 확인해주세요.');
            return;
        }
        let { pairs, singleStudentPair } = result; // let으로 변경하여 재할당 가능하게 함

        // --- 자리 배치 선호도 적용 로직 ---
        const preferences = config.seating_preferences || {};
        const avoidFrontStudents = (preferences.avoid_front || []).map(s => typeof s === 'string' ? s.trim() : s).filter(Boolean);
        const allowedGroupsRules = preferences.allowed_groups || {};

        const hasPreferences = avoidFrontStudents.length > 0 || Object.keys(allowedGroupsRules).length > 0;
        
        const numPairsTotal = pairs.length + (singleStudentPair ? 1 : 0);
        let finalOrderedPairs;

        if (hasPreferences) {
            const newPairs = new Array(numPairsTotal);
            const occupiedIndices = new Set();
            let placementSuccess = true;

            // 1. 홀수 인원일 경우, 1분단 맨 뒷자리를 미리 선점합니다.
            const singleStudentSeatIndex = 4; // 1분단 5번째 자리 (인덱스 4)
            if (singleStudentPair) {
                newPairs[singleStudentSeatIndex] = singleStudentPair;
                occupiedIndices.add(singleStudentSeatIndex);
            }

            // 2. 좌석을 속성(분단, 앞/뒤)에 따라 풀(Pool)로 정의합니다.
            const seatPools = {
                g1Front: new Set(), g1Middle: new Set(), g1Back: new Set(),
                g2Front: new Set(), g2Middle: new Set(), g2Back: new Set(),
                g3Front: new Set(), g3Middle: new Set(), g3Back: new Set(),
            };
            const numGroup1 = 5; // 1분단은 5줄 고정
            const frontRows = 2; // 1, 2번째 줄을 "앞자리"로 간주
            const middleRowsEnd = 5; // 3,4,5번째 줄까지를 "중간자리"로 간주

            // 1분단 좌석 풀 할당
            for (let i = 0; i < Math.min(numGroup1, numPairsTotal); i++) {
                if (i < frontRows) { // 1, 2번째 줄
                    seatPools.g1Front.add(i);
                } else if (i < middleRowsEnd) { // 3, 4, 5번째 줄
                    seatPools.g1Middle.add(i);
                } else { // 6번째 줄 이후
                    seatPools.g1Back.add(i);
                }
            }

            // 2, 3분단 좌석 풀 할당
            const remainingPairsStartIdx = numGroup1;
            let g2RowCount = 0, g3RowCount = 0;
            for (let i = 0; i < numPairsTotal - remainingPairsStartIdx; i++) {
                const pairIndex = remainingPairsStartIdx + i;
                if (i % 2 === 0) { // 2분단
                    if (g2RowCount < frontRows) seatPools.g2Front.add(pairIndex);
                    else if (g2RowCount < middleRowsEnd) seatPools.g2Middle.add(pairIndex);
                    else seatPools.g2Back.add(pairIndex);
                    g2RowCount++;
                } else { // 3분단
                    if (g3RowCount < frontRows) seatPools.g3Front.add(pairIndex);
                    else if (g3RowCount < middleRowsEnd) seatPools.g3Middle.add(pairIndex);
                    else seatPools.g3Back.add(pairIndex);
                    g3RowCount++;
                }
            }

            // 3. 선호도 규칙에 따라 페어를 그룹으로 분류합니다.
            const pairGroups = {
                highlyConstrained: [], // 앞자리 회피 AND 특정 분단 선호
                avoidFront: [],        // 앞자리 회피만
                specificGroup: [],     // 특정 분단 선호만
                unconstrained: [],     // 규칙 없음
            };

            const studentToRules = new Map();
            avoidFrontStudents.forEach(s => studentToRules.set(s, { avoidFront: true }));
            Object.entries(allowedGroupsRules).forEach(([student, groups]) => {
                const rules = studentToRules.get(student) || {};
                rules.allowedGroups = new Set(groups);
                studentToRules.set(student, rules);
            });

            pairs.forEach(pair => {
                let hasAvoidFront = false;
                let allowedGroups = new Set(['group1', 'group2', 'group3']);
                let isConstrainedByGroup = false;

                pair.forEach(student => {
                    const rules = studentToRules.get(student);
                    if (rules) {
                        if (rules.avoidFront) hasAvoidFront = true;
                        if (rules.allowedGroups) {
                            if (!isConstrainedByGroup) {
                                allowedGroups = new Set(rules.allowedGroups);
                                isConstrainedByGroup = true;
                            } else {
                                allowedGroups = new Set([...allowedGroups].filter(g => rules.allowedGroups.has(g)));
                            }
                        }
                    }
                });

                if (hasAvoidFront && isConstrainedByGroup) {
                    pairGroups.highlyConstrained.push({ pair, allowedGroups });
                } else if (hasAvoidFront) {
                    pairGroups.avoidFront.push({ pair });
                } else if (isConstrainedByGroup) {
                    pairGroups.specificGroup.push({ pair, allowedGroups });
                } else {
                    pairGroups.unconstrained.push({ pair });
                }
            });

            console.log("DEBUG: studentToRules", studentToRules);
            console.log("DEBUG: pairGroups classification", pairGroups);
            // 4. 가장 제약이 강한 그룹부터 순서대로 자리를 배치합니다.
            const tryPlace = (itemsToPlace, targetPools) => {
                // 1. 배치할 아이템들을 무작위로 섞어 어떤 아이템이 먼저 배치될지 모르게 합니다.
                const shuffledItems = shuffle([...itemsToPlace]);
                
                // 2. 배치 가능한 좌석 목록을 가져와 무작위로 섞습니다.
                const availableIndices = shuffle(targetPools.flatMap(pool => Array.from(pool)).filter(idx => !occupiedIndices.has(idx)));

                const unplaced = [];
                
                // 3. 섞인 아이템들을 순회하며 배치합니다.
                shuffledItems.forEach(item => {
                    if (availableIndices.length > 0) {
                        // 배치할 자리가 있으면, 자리를 하나 뽑아 배치합니다.
                        const spot = availableIndices.pop();
                        newPairs[spot] = item.pair;
                        occupiedIndices.add(spot);
                    } else {
                        // 배치할 자리가 없으면, 배치 실패 목록에 추가합니다.
                        unplaced.push(item);
                    }
                });

                if (unplaced.length > 0) placementSuccess = false;

                return unplaced; // 배치에 실패한 아이템 목록을 반환합니다.
            };
            
            let unplacedPairs = [];

            // A. 가장 제약이 강한 그룹 배치
            const highlyConstrainedByGroup = pairGroups.highlyConstrained.reduce((acc, item) => {
                const key = Array.from(item.allowedGroups).sort().join(',');
                if (!acc[key]) acc[key] = [];
                acc[key].push(item);
                return acc;
            }, {});
            for (const groupKey in highlyConstrainedByGroup) {
                const items = highlyConstrainedByGroup[groupKey];
                const allowed = new Set(groupKey.split(','));
                const targetPools = [];
                if (allowed.has('group1')) targetPools.push(seatPools.g1Middle);
                if (allowed.has('group2')) targetPools.push(seatPools.g2Middle);
                if (allowed.has('group3')) targetPools.push(seatPools.g3Middle);
                unplacedPairs.push(...tryPlace(items, targetPools));
            }

            // B. 앞자리 회피 그룹 배치
            unplacedPairs.push(...tryPlace(pairGroups.avoidFront, [seatPools.g1Middle, seatPools.g2Middle, seatPools.g3Middle]));

            // C. 특정 분단 선호 그룹 배치
            const specificGroupByGroup = pairGroups.specificGroup.reduce((acc, item) => {
                const key = Array.from(item.allowedGroups).sort().join(',');
                if (!acc[key]) acc[key] = [];
                acc[key].push(item);
                return acc;
            }, {});
            for (const groupKey in specificGroupByGroup) {
                const items = specificGroupByGroup[groupKey];
                const allowed = new Set(groupKey.split(','));
                const targetPools = [];
                if (allowed.has('group1')) targetPools.push(seatPools.g1Front, seatPools.g1Middle, seatPools.g1Back);
                if (allowed.has('group2')) targetPools.push(seatPools.g2Front, seatPools.g2Middle, seatPools.g2Back);
                if (allowed.has('group3')) targetPools.push(seatPools.g3Front, seatPools.g3Middle, seatPools.g3Back);
                unplacedPairs.push(...tryPlace(items, targetPools));
            }

            // D. 규칙이 없는 나머지 페어를 남는 자리에 배치합니다.
            // 제약 조건(A,B,C) 배치에 실패한 페어(unplacedPairs)는 여기서 다시 시도하지 않습니다.
            // 이는 'avoid_front'와 같은 규칙이 항상 지켜지도록 보장하기 위함입니다.
            tryPlace(pairGroups.unconstrained, Object.values(seatPools));

            console.log("DEBUG: newPairs after all placements", newPairs);
            console.log("DEBUG: occupiedIndices after all placements", occupiedIndices);
            console.log("DEBUG: unplacedPairs remaining after all attempts", unplacedPairs);
            if (!placementSuccess) {
                alert("경고: 일부 학생의 자리 배치 선호도를 모두 만족시키지 못했습니다. 학생 수나 선호도 규칙이 너무 엄격할 수 있습니다.");
            }

            finalOrderedPairs = newPairs;

        } else {
            // 적용할 규칙이 없으면, 1분단 맨 뒤만 고정하고 나머지는 랜덤 셔플
            let tempPairs = shuffle(pairs);
            if (singleStudentPair) {
                tempPairs.splice(4, 0, singleStudentPair);
            }
            finalOrderedPairs = tempPairs;
        }

        // --- 최종 좌석 DOM 렌더링 ---
        // finalOrderedPairs 배열의 순서(인덱스)가 실제 좌석 위치가 됩니다.
        const numGroup1 = 5;
        finalOrderedPairs.forEach((pair, index) => {
            if (!pair) return; // 배치에 실패했거나 빈 자리일 경우 건너뜁니다.

            const { container, card } = createSeatCardDOM(pair);
            allCards.push(card);

            if (index < numGroup1) {
                // 1분단 좌석
                group1Div.appendChild(container);
            } else {
                // 2, 3분단 좌석
                const g2g3Index = index - numGroup1;
                if (g2g3Index % 2 === 0) {
                    group2Div.appendChild(container);
                } else {
                    group3Div.appendChild(container);
                }
            }
        });

        // 좌석 생성 후 상태 저장
        saveCurrentSeats();

        // 모든 카드를 DOM에 추가한 후, 순차적으로 애니메이션 실행
        allCards.forEach((card, index) => {
            setTimeout(() => {
                card.classList.add('flipped');
            }, 100 + (index * 75)); // 0.075초 간격으로 더 빠르게 공개하여 '촤르르' 뒤집히는 효과를 연출
        });
    });

    // 확정 버튼 기능 (최근 3회 기록 저장)
    if (confirmSeatsButton) {
        confirmSeatsButton.addEventListener('click', async () => {
            const seatBacks = document.querySelectorAll('.seat-back');
            if (seatBacks.length === 0) {
                alert('먼저 자리를 생성해주세요.');
                return;
            }

            const config = await loadSeatingConfig();
            const limit = config.history_limit || DEFAULT_HISTORY_LIMIT;

            const historyData = loadHistory(limit);
            if (!historyData.user_history) historyData.user_history = {};
            const userHist = historyData.user_history;

            let confirmedCount = 0;
            seatBacks.forEach(seat => {
                const text = seat.textContent;
                if (!text || !text.includes(' - ')) return;
                
                const parts = text.split(' - ');
                if (parts.length >= 2) {
                    const student1 = parts[0].trim();
                    const student2 = parts[1].trim();

                    if (!student1 || !student2 || student2 === '짝꿍 없음') return;

                    if (!userHist[student1]) userHist[student1] = [];
                    if (!userHist[student2]) userHist[student2] = [];

                    // 기록 중복 방지: 이미 제일 최근에 확정된 기록과 같다면 무시
                    if (userHist[student1][userHist[student1].length - 1] !== student2) {
                        userHist[student1].push(student2);
                        if (userHist[student1].length > limit) userHist[student1].shift();
                        confirmedCount++;
                    }
                    if (userHist[student2][userHist[student2].length - 1] !== student1) {
                        userHist[student2].push(student1);
                        if (userHist[student2].length > limit) userHist[student2].shift();
                    }
                }
            });

            if (confirmedCount > 0) {
                // 현재 적용된 limit 값도 함께 저장
                historyData.history_limit = limit;
                saveHistory(historyData);
                // 오늘 날짜를 기록해두어 리셋 시 오늘 저장분만 지울 수 있도록 함
                localStorage.setItem('ssafy17_last_saved_date', new Date().toDateString());
                alert('현재 짝꿍 배치가 확정되어 기록에 저장되었습니다.\n배치 이미지 다운로드를 시작합니다.');
                downloadSeatingImage();
            } else {
                alert('이미 기록되었거나 저장할 짝꿍 데이터가 없습니다.');
            }
        });
    }

    // 이미지 캡처 및 다운로드 공통 함수
    function downloadSeatingImage(prefix = 'SSAFY_자리배치') {
        const captureArea = document.querySelector('#seating-chart');
        document.body.classList.add('html2canvas-rendering');

        html2canvas(captureArea, { 
            backgroundColor: "#ffffff",
            scale: 2 
        }).then(canvas => {
            document.body.classList.remove('html2canvas-rendering');
            const link = document.createElement('a');
            
            const today = new Date();
            const dateString = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
            link.download = `${prefix}_${dateString}.png`;
            link.href = canvas.toDataURL('image/png');
            link.click();
        });
    }
});
