# 아세테이트 레이어 (Acetate Layers)

> **Google AI Studio · Gemini API**를 붙인 무료 레이어 분리 웹앱
> 사진 한 장을 투명 필름 여러 장으로 나눠 2D 라이트 테이블에 겹치거나, 3D로 띄워 돌려 봅니다.

**🔗 바로 사용:** https://djai32521.github.io/Acetate_Layers/
**🧪 데모 모드(API 키 없이 AI 화면까지):** https://djai32521.github.io/Acetate_Layers/?demo

![3D 라이트 테이블](docs/iso_ko.png)

## 주요 기능

| 기능 | 설명 |
|---|---|
| 색과 위치로 나누기 | 슈퍼픽셀(SLIC)로 쪼갠 뒤 비슷한 이웃을 합쳐 3~9장으로. 앞뒤 순서는 위치와 둘러싸임으로 추정 |
| 떼어 내기 | 물체를 상자로 감싸면 새 필름으로 분리하고 아래 필름의 빈자리를 메움 |
| CMYK 색판 | 시안·마젠타·노랑·먹 네 장. 겹쳐 비추면 원래 색으로 돌아옴 |
| Gemini가 보고 나누기 | 떼어 낼 물체와 앞뒤 순서를 구조화 출력으로 받아 자동 분리 |
| 말로 연출하기 | "등대만 진하게" 같은 문장을 필름 조작 명령으로 변환 |
| 2D 라이트 테이블 | 겹치기·펼치기, 끌어서 옮기기, 진하기, 순서, 합치기, 더하기·지우기 붓 |
| 3D 라이트 테이블 | three.js. 간격 조절, 비스듬히·옆·위 시점, 시차 보기 |
| 내보내기 | 투명 PNG 묶음(ZIP + layers.json), OpenRaster(.ora), 낱장 PNG, 화면 그대로 PNG |

예시 장면 3장은 모두 캔버스로 직접 그린 한 장짜리 그림입니다. `?demo`의 AI 응답은 실시간 생성이 아니라 **사전 준비된 예시**이고, 분리·빈자리 메우기·내보내기는 데모에서도 실제로 계산합니다.

## 사용 방법

1. 사진을 끌어다 놓거나 예시 장면을 고릅니다.
2. **색과 위치로 나누기**, **CMYK 색판**, **Gemini가 보고 나누기** 중 하나를 누르거나, **떼어 내기**로 직접 상자를 그립니다.
3. 레이어 표에서 이름, 보임, 진하기, 순서를 정합니다.
4. **3D 테이블**에서 간격을 벌리고 돌려 봅니다.
5. ZIP이나 ORA로 저장합니다.

AI 기능은 [Google AI Studio](https://aistudio.google.com/apikey)에서 만든 키를 **API 키** 버튼에 넣으면 켜집니다. 기본 모델은 `gemini-4-neon`, `gemini-4-carbon` / `gemini-helium` / 직접 입력도 고를 수 있습니다. 배경을 AI로 메우기는 `gemini-nano-banana-3`을 쓰는 선택 기능입니다.

## 핵심 코드: 색판 네 장을 겹치면 원본이 되는 이유

빛이 필름을 통과할 때마다 색이 곱해집니다. 그래서 곱셈으로 나누면 곱셈으로 돌아옵니다.

```js
const k = (1 - Math.max(r, g, b) - 0.08) * 0.95;   // 먹판 (0 미만은 0)
const cyan    = 1 - r / (1 - k);
const magenta = 1 - g / (1 - k);
const yellow  = 1 - b / (1 - k);
// 화면: 흰 빛 × 시안판 × 마젠타판 × 노랑판 × 먹판 = 원본
ctx.globalCompositeOperation = "multiply";
```

## 로컬 실행

```bash
git clone https://github.com/djai32521/Acetate_Layers.git
cd Acetate_Layers
npx serve .
```

3D 화면은 three.js 0.170.0을 CDN에서 불러옵니다.

## 파일 구조

```
index.html   화면 구조, SEO 메타
cutter.js    물체 따기 엔진, 거리 변환
layers.js    자동 분리, 떼어 내기, 빈자리 메우기, 색판, ZIP·ORA 만들기
table3d.js   three.js 라이트 테이블
scenes.js    직접 그린 예시 장면 3장
app.js       2D 테이블, 레이어 표, Gemini 호출
i18n.js      한국어/영어 문구, 데모용 준비 응답
```

## 한계

- 자동 분리는 색을 보고 나눕니다. 색이 여러 가지인 물체는 조각날 수 있어 합치기나 떼어 내기로 다듬어야 합니다.
- 가려진 부분은 주변 색을 번지게 해서 메웁니다. 실제로 무엇이 있었는지는 알 수 없습니다.
- 앞뒤 순서는 추정입니다. 표에서 바꿀 수 있습니다.
- 긴 변 1200px로 줄여서 작업합니다.

## 시리즈

Google AI Studio 신작 10선의 8번째 앱입니다. 다른 앱은 [GitHub 프로필](https://github.com/djai32521)에서 볼 수 있습니다.

## 라이선스

MIT

---

### English

**Acetate Layers** splits one photo into transparent films and lays them on a 2D or 3D light table. Split by colour and position (SLIC superpixels plus region merging), lift objects out with a box, or separate into CMYK plates that multiply back to the original. Films can be moved, reordered, faded, merged and touched up, then exported as a ZIP of aligned transparent PNGs or a layered OpenRaster file. With your own Gemini key it plans the layers and turns plain-language direction into film operations. In `?demo`, AI replies are pre-made examples; splitting, filling and export are computed live. Korean by default, `?lang=en` for English.
