document.addEventListener('DOMContentLoaded', () => {
    // 설정값
    const EXCLUDED_LIST_KEY = 'ssafy_presenter_excluded_list';
    const REVEAL_DELAY_MS = 2000; // 결과 발표까지의 딜레이 (밀리초)

    const pickButton = document.getElementById('pick-presenter');
    const displayDiv = document.getElementById('presenter-display');
    const countInput = document.getElementById('presenter-count');
    const excludedListTextArea = document.getElementById('excluded-student-list');
    const saveExcludedListButton = document.getElementById('save-excluded-list');

    // --- 제외 명단 관리 함수 ---
    function loadExcludedList() {
        const savedExcluded = localStorage.getItem(EXCLUDED_LIST_KEY);
        if (savedExcluded) {
            excludedListTextArea.value = savedExcluded;
        }
    }

    function saveExcludedList() {
        localStorage.setItem(EXCLUDED_LIST_KEY, excludedListTextArea.value);
        alert('제외 명단이 저장되었습니다.');
    }

    function getExcludedStudents() {
        return excludedListTextArea.value.split('\n').map(s => s.trim()).filter(s => s);
    }

    // 페이지 로드 시 제외 명단 불러오기 및 저장 버튼 이벤트 연결
    loadExcludedList();
    saveExcludedListButton.addEventListener('click', saveExcludedList);

    // 발표자 뽑기 기능
    pickButton.addEventListener('click', async () => {
        const allStudents = getStudents();
        if (allStudents.length === 0) return;

        const eligibleStudents = allStudents.filter(student => !getExcludedStudents().includes(student.trim()));

        let count = parseInt(countInput.value, 10);
        if (isNaN(count) || count < 1) {
            alert('1명 이상의 발표자를 선택해야 합니다.');
            return;
        }
        if (count > eligibleStudents.length) {
            alert(`뽑으려는 발표자 수(${count})가 유효한 전체 학생 수(${eligibleStudents.length})보다 많습니다.`);
            return;
        }

        // 버튼 비활성화 및 텍스트 변경
        pickButton.disabled = true;
        pickButton.textContent = "두구두구...";

        // 발표자 선정에 필요한 추가 설정을 불러옵니다.
        const config = await loadPresenterConfig();
        const DEFAULT_PRIORITY = 1;
        const candidatePool = eligibleStudents.map(student => {
            let priority = DEFAULT_PRIORITY;
            const weight = config[student];

            if (weight !== undefined && typeof weight === 'number' && weight > 0) {
                priority = 1 / weight;
            }
            return { name: student, priority };
        });

        // 설정값을 반영하여 최종 발표자를 미리 선정합니다. (비복원 추출이므로 복사본 전달)
        const presenters = pickPresentersFromPool([...candidatePool], count);

        // "뽑는 중..." 애니메이션: 설정된 가중치를 반영하여 이름을 보여줍니다.
        const animationInterval = setInterval(() => {
            // 가중치가 적용된 후보 목록에서 무작위로 한 명을 선택하여 보여줍니다.
            const randomName = pickOneFromCandidatePool(candidatePool);
            displayDiv.textContent = `뽑는 중... ${randomName}`;
        }, 100);

        setTimeout(() => {
            clearInterval(animationInterval);
            
            // 최종 발표자 표시
            const container = document.createElement('div');
            container.className = 'd-flex flex-wrap justify-content-center gap-3';
            
            presenters.forEach(name => {
                const nameDisplay = document.createElement('span');
                // CSS 클래스를 사용하여 스타일을 적용합니다. (style.css에 .presenter-name { color: #2141c2; } 추가 필요)
                nameDisplay.className = 'presenter-name p-3 fs-1 fw-bold animate__animated animate__bounceIn';
                nameDisplay.textContent = name;
                container.appendChild(nameDisplay);
            });
            // 기존 내용을 지우고 새로운 발표자 목록으로 교체합니다.
            displayDiv.replaceChildren(container);

            // Fire confetti!
            fireConfetti();

            // 버튼 상태 복구
            pickButton.disabled = false;
            pickButton.textContent = "다시 뽑기";
        }, REVEAL_DELAY_MS);
    });

    async function loadPresenterConfig() {
        try {
            return {};
        } catch (error) {
            // 네트워크 오류 등이 발생해도 프로그램이 멈추지 않도록 처리합니다.
            return {};
        }
    }

    /**
     * 설정값이 적용된 후보 풀에서 한 명을 복원 추출합니다 (애니메이션용).
     * @param {Array<{name: string, priority: number}>} pool
     * @returns {string} - 선택된 학생 이름
     */
    function pickOneFromCandidatePool(pool) {
        if (!pool || pool.length === 0) return '';

        const totalPriority = pool.reduce((sum, p) => sum + p.priority, 0);
        let random = Math.random() * totalPriority;

        for (const student of pool) {
            random -= student.priority;
            if (random < 0) {
                return student.name;
            }
        }
        
        // 부동 소수점 오류 등으로 인해 아무도 선택되지 않았을 경우 마지막 사람을 선택합니다.
        return pool[pool.length - 1].name;
    }

    function pickPresentersFromPool(candidatePool, count) {

        const presenters = [];
        // 전체 우선도의 합을 계산합니다.
        let totalPriority = candidatePool.reduce((sum, p) => sum + p.priority, 0);

        // 뽑아야 하는 인원수만큼 반복합니다.
        for (let i = 0; i < count; i++) {
            if (candidatePool.length === 0) break;

            // 0과 전체 우선도 합 사이의 난수를 생성합니다.
            let random = Math.random() * totalPriority;
            let selectedIndex = -1;

            // 후보 풀을 순회하며 난수에 해당하는 사람을 찾습니다.
            for (let j = 0; j < candidatePool.length; j++) {
                random -= candidatePool[j].priority;
                if (random < 0) {
                    selectedIndex = j;
                    break;
                }
            }
            
            // 부동 소수점 오류 등으로 인해 아무도 선택되지 않았을 경우 마지막 사람을 선택합니다.
            if (selectedIndex === -1) {
                selectedIndex = candidatePool.length - 1;
            }

            const selectedPresenter = candidatePool[selectedIndex];
            presenters.push(selectedPresenter.name);
            
            // 선택된 사람을 풀에서 제거하고 전체 우선도를 업데이트합니다. (비복원추출)
            totalPriority -= selectedPresenter.priority;
            candidatePool.splice(selectedIndex, 1);
        }

        return presenters;
    }

    function fireConfetti() {
        const duration = 2 * 1000;
        const animationEnd = Date.now() + duration;
        const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 100, colors: ['#2141c2', '#3396F4', '#FF6B6B', '#FFD93D', '#6BCB77'] };

        function randomInRange(min, max) {
            return Math.random() * (max - min) + min;
        }

        const interval = setInterval(function() {
            const timeLeft = animationEnd - Date.now();

            if (timeLeft <= 0) {
                return clearInterval(interval);
            }

            const particleCount = 50 * (timeLeft / duration);
            confetti({ ...defaults, particleCount, origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 } });
            confetti({ ...defaults, particleCount, origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 } });
        }, 250);
    }
});
