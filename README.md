# Jadebell Hub

[체험하기](https://demo.jeongwonjo.dev/)　[기능 검증 바로 열기](https://demo.jeongwonjo.dev/#feature?id=0&r=1)　[Atlas 포트폴리오](https://atlas.jeongwonjo.dev/)

대표님이 팀원에게 일일이 묻지 않고도 지난주에 마친 일과 남은 일을 확인하도록 만든 사내 도구입니다. 업무일지 옆에 개발 기록을 쉬운 말로 풀어 쓰고, 요청한 조건을 실제 변경 내역과 대조할 수 있게 했습니다.

## 점검 목록에는 12건인데 왜 파일에는 18건이 담겼을까요?

1. 첫 화면에서 **요청과 결과 비교**를 엽니다.
2. 변경 기록 **#76**에서 **근거 연결**을 누릅니다.
3. **재분석**을 누른 뒤 **실제 테스트 비교하기**에서 어떤 조건이 빠졌는지 확인합니다.

체험판은 가상의 팀과 업무 기록으로 동작합니다. GitHub와 Teams의 응답, AI 분석 결과도 예시 데이터입니다. 변경 사항은 현재 탭에만 저장하고 **처음으로 초기화**를 누르면 지웁니다.

## 실행과 배포

정적 페이지의 원본은 `dist/`에 있습니다. 별도 빌드나 API 키 없이 실행합니다.

```sh
node scripts/check.mjs
python -m http.server 8080 --bind 127.0.0.1 --directory dist
```

[로컬 화면](http://127.0.0.1:8080/)을 열면 체험 안내가 나옵니다.

`main`에 변경을 올리면 [GitHub Actions](https://github.com/2rlo/jadebell-hub/actions/workflows/deploy-pages.yml)가 스크립트 구문, 참조 파일, 공유 이미지를 검사합니다. 검사를 통과하면 GitHub Pages에 `dist/`만 배포합니다. 도메인은 저장소의 **Settings → Pages**에서 관리합니다.
