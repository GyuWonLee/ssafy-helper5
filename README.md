<div align="center">

# 🤖 SSAFY 도우미

**반 운영에 필요한 자리 바꾸기와 발표자 뽑기를 한 번에 해결하는 웹 도구**

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat-square&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat-square&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat-square&logo=javascript&logoColor=black)
![Bootstrap](https://img.shields.io/badge/Bootstrap_5-7952B3?style=flat-square&logo=bootstrap&logoColor=white)

[🔗 바로 사용해 보기](https://gyuwonlee.github.io/ssafy-helper5/)

</div>

<br />

## 💡 소개

SSAFY 교육 중 매번 손으로 하던 **짝 자리 배치**와 **발표자 선정**을 공정하고 빠르게 하려고 만든 페이지입니다. 실제로 반에서 사용했습니다.

- 설치나 서버 없이 정적 페이지로 동작합니다.
- 명단과 기록은 브라우저 `localStorage`에만 저장됩니다.

<br />

## 🖼️ 화면

<p align="center">
  <img src="docs/images/main.jpg" width="720" alt="SSAFY 도우미 메인 화면" />
</p>

<div align="center">

| 자리 바꾸기 | 발표자 뽑기 |
| :---: | :---: |
| <img src="docs/images/seating.jpg" width="400" alt="3분단 짝 자리 배치 결과" /> | <img src="docs/images/presenter.jpg" width="400" alt="발표자 뽑기 결과" /> |

<sub>화면의 명단은 예시입니다.</sub>

</div>

<br />

## ✨ 주요 기능

### 🪑 자리 바꾸기
- 3분단 · 분단별 2명 구성으로 짝 자리를 랜덤 배치합니다.
- **최근 5회 동안 짝이었던 사람은 다시 짝이 되지 않도록** 기록을 참고합니다.
- 조건을 모두 만족하는 배치가 없으면 *기록 반영 → 규칙만 반영 → 완전 랜덤* 순으로 단계적으로 물러납니다.
- 함께 앉으면 안 되는 조합, 앞자리 제외 같은 규칙을 설정 파일로 지정할 수 있습니다.
- 생성된 이름표를 클릭해 직접 고칠 수 있고, **배치 확정** 시에만 기록에 남습니다.

### 🎤 발표자 뽑기
- 뽑을 인원 수를 정하면 **비복원 추출**로 중복 없이 선정합니다.
- 사람마다 우선도를 두는 **가중치 추첨**을 지원하고, 제외 명단도 저장할 수 있습니다.
- 추첨 애니메이션과 컨페티 효과로 분위기를 살렸습니다.

### ⚙️ 공통
- 명단은 한 번 저장하면 모든 페이지에서 함께 씁니다.
- 가능하면 `crypto.getRandomValues()`로 난수를 만들어 치우침을 줄였습니다.
- 라이트/다크 테마를 지원합니다.

<br />

## 🛠 구현 포인트

- **백트래킹 기반 짝 매칭**: 최근 짝 기록과 회피 규칙을 제약 조건으로 두고, 실패 시 3단계로 조건을 완화해 항상 결과가 나오도록 했습니다.
- **누적합을 이용한 가중치 추첨**: 우선도 합 안에서 난수를 뽑고, 뽑힌 사람을 풀에서 빼며 합계를 갱신합니다.
- **XSS 방지**: 직접 수정 가능한 이름표(`contenteditable`)의 입력을 검증합니다.

<br />

## 🚀 실행 방법

빌드 과정이 없습니다. 저장소를 받은 뒤 정적 서버로 열면 됩니다.

```bash
python -m http.server 8000
# http://localhost:8000
```

자리 규칙은 `seating.local.json`에 둘 수 있으며, 이 파일은 Git에 올라가지 않습니다.

```json
{
  "history_limit": 5,
  "avoid_pairing": [["학생01", "학생02"]],
  "seating_preferences": { "avoid_front": ["학생03"] }
}
```

<br />

## 📁 구조

```
index.html          # 메인
seating.html / .js  # 자리 바꾸기 (짝 매칭, 기록)
presenter.html / .js# 발표자 뽑기 (가중치 추첨)
common.js           # 명단 저장·불러오기, 난수, 테마
style.css
```
