# 배포 전 확인 사항 (장바구니·결제·정기구독·관리자)

> 이 파일은 커밋하지 않은 작업 메모입니다. 배포할 때 위에서부터 순서대로 확인하세요.

## 1. 데이터베이스 (Neon)
- 개발과 운영이 **같은 Neon DB**를 씁니다. 아래 변경은 **이미 적용돼 있고**, 기존 데이터는 건드리지 않는 추가 전용 변경입니다.
  - `users`: `marketing_updated_at`, `role`, `toss_customer_key` 컬럼 추가
  - 새 테이블: `carts`, `addresses`, `payment_methods`, `subscriptions`, `orders`, `billing_attempts`, `notifications`
- 다른 DB(예: 운영 전용)를 새로 만들면 `db/schema.sql` → `db/commerce.sql` 순서로 실행하세요.
- **권장:** 정식 오픈 전에 운영 전용 Neon 브랜치/DB를 분리하세요. 지금은 개발 테스트가 운영 DB를 쓰고 있습니다.

## 2. Cloudflare Pages 환경변수 (Production)
**Secret(암호화)**

| 이름 | 설명 |
|---|---|
| `BILLING_ENC_KEY` | 카드 결제키 암호화 키 (base64 32바이트). `openssl rand -base64 32`로 새로 생성. **한 번 정하면 바꾸면 저장된 카드를 복호화할 수 없음** |
| `CRON_SECRET` | 스케줄러가 청구 API를 호출할 때 쓰는 비밀값 (`openssl rand -hex 24`) |
| `TOSS_API_SECRET_KEY` | 토스 개별 연동 시크릿 키 (정기결제용) |
| `TOSS_WIDGET_SECRET_KEY` | 토스 결제위젯 시크릿 키 (1회성 결제용) |

**Text (빌드 시점에 코드에 들어감 → 값 변경 후 반드시 재배포)**

| 이름 | 설명 |
|---|---|
| `NEXT_PUBLIC_TOSS_WIDGET_CLIENT_KEY` | 결제위젯 클라이언트 키 |
| `NEXT_PUBLIC_TOSS_API_CLIENT_KEY` | 개별 연동 클라이언트 키 (카드 등록 창) |

**선택 (없으면 해당 알림은 '건너뜀'으로 기록됨)**

| 이름 | 설명 |
|---|---|
| `SITE_URL` | 알림 속 링크 기준 주소 (기본값 https://chamoatcare.com) |
| `ADMIN_WEBHOOK_URL` | 운영자 알림용 웹훅 (슬랙·디스코드 호환) |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` | 운영자 텔레그램 알림 |
| `BREVO_API_KEY`, `EMAIL_FROM` | 고객 이메일 발송 (brevo.com 무료 플랜, 하루 300통). `EMAIL_FROM` 예: `참오트케어 <no-reply@chamoatcare.com>` (Brevo에서 인증한 보내는 주소) |

기존 로그인 키(`AUTH_*`, `DATABASE_URL`)는 그대로 둡니다. `TOSS_SECURITY_KEY`는 현재 코드에서 쓰지 않습니다.

그리고 **Settings → Compatibility flags**에 `nodejs_compat`이 Production에 있는지 확인하세요.

## 3. 정기 청구 스케줄러 (Cloudflare Worker)
Pages는 cron을 직접 못 돌려서 작은 Worker가 대신 호출합니다. 폴더: `workers/billing-cron`
```
cd workers/billing-cron
npx wrangler login
npx wrangler deploy
npx wrangler secret put CRON_SECRET     # 사이트의 CRON_SECRET과 같은 값
```
- 매일 09:00(KST): 결제일이 된 구독 청구 + 결제 2일 전 안내
- 매시 30분: 바로 못 보낸 알림 재발송, 결제 확인 중 주문 정리, 자동 답변 못 한 문의 처리 (알림은 생기는 즉시 발송됨. 10분 간격은 Neon 무료 컴퓨트를 다 써서 바꿈)
- 배포 전에는 `/admin` 의 **오늘 결제 실행 / 알림 발송** 버튼으로 수동 실행할 수 있습니다. (실제 카드 결제가 진행되니 주의)

## 4. 토스 관련
- 지금 키는 **테스트 키**입니다. 위젯 키는 토스 공개 샘플 키(`docs`)라, 상점 키가 나오면 위 4개 값을 교체하세요.
- **정기결제 테스트 한계:** 토스 테스트 서버에서 빌링키로 결제하면 `NOT_SUPPORTED_CARD_TYPE`(지원되지 않는 카드 종류)가 반환됩니다. 샘플 상점의 제한으로 보이며, 계약된 상점 테스트 키로 다시 확인해야 합니다. (카드 등록 → 빌링키 발급, 결제 취소, 위젯 승인 오류 처리는 실서버로 확인함)
- 아직 **웹훅은 없습니다.** 결제 확정은 성공 페이지 리다이렉트 + 정기 청구 작업으로 처리합니다. 사용자가 결제 직후 창을 닫는 경우를 대비해 토스 웹훅(`PAYMENT_STATUS_CHANGED`) 수신 라우트를 추가하는 것을 권장합니다.
- 계약 완료 후 live 키로 바꾼 뒤, 소액으로 실결제 → 취소 한 번씩 점검하세요.

## 5. 임시로 정한 정책값 (사업 정책에 맞게 확인)
| 항목 | 현재 값 | 위치 |
|---|---|---|
| 정기구독 할인 | 5% | `src/lib/catalog.ts` `SUBSCRIPTION_DISCOUNT_RATE` |
| 배송 주기 선택 | 10~60일, 5일 단위 (기본: 20개입 20일, 30개입 30일) | `CYCLE_MIN/MAX/STEP` |
| 배송비 | 세트 포함 시 무료, 낱개만이면 3,000원 (낱개 20개 = 한 박스 이상 무료) | `SHIPPING_FEE`, `FREE_SHIPPING_MIN_COUNT` (`BOX_SIZE`) |
| 결제 실패 재시도 | 3일 간격, 3회 실패 시 구독 정지 | `src/lib/subscription-types.ts` |
| 20·30개입 맛 구성 | 맛은 5개 단위, 합계가 정확히 20/30개 | `MIX_UNIT` |
| 직접 취소 가능 시점 | 결제 완료(발송 전)까지 | `src/lib/order-status.ts` |

화면에 보이는 가격 문구(`Sections.tsx`)와 `catalog.ts`의 가격은 아직 따로 관리됩니다. 가격을 바꿀 때는 두 곳을 같이 고치세요.

## 6. 개인정보처리방침·이용약관
`LegalPage.tsx`에 정기구독, 결제(토스페이먼츠), 국외 이전(Neon·Cloudflare), 탈퇴 시 처리, 이메일 발송 업체를 추가했습니다. **실제로 쓰는 업체와 일치하는지**(이메일 발송 업체 등) 확인하고 법률 검토를 받으세요.

## 7. 관리자
- 관리자는 DB의 `users.role = 'admin'` 으로 판단합니다. 현재 운영자님 구글 가입 계정에 설정돼 있습니다.
- 관리자 추가: `update users set role = 'admin' where id = '<회원 id>';`
- 접속: `/admin` (일반 회원에게는 404로 보임)

## 8. 로컬 테스트 도구 (`.devtools/`, git 제외)
- `node .devtools/mock-toss.mjs` : 토스 흉내 서버(포트 4010)
- `TOSS_API_BASE=http://localhost:4010 npm run dev` 로 개발 서버를 띄우고 `test-billing.mjs`, `test-once.mjs`, `test-admin.mjs`, `test-withdraw.mjs` 실행
- `test-real-toss.mjs` 는 토스 테스트 서버로 직접 (모의 서버 없이 개발 서버 실행)
- `ui-check.mjs <출력폴더>` : 브라우저로 화면을 직접 조작하고 스크린샷 저장
- 테스트용 계정은 `provider_account_id`가 `test-`로 시작합니다. 테스트 후 지워 두었습니다.

## 9. 아직 없는 것
- 토스 웹훅 수신, 카카오 알림톡 발송기, 상품·가격 관리 화면, 후기, 쿠폰/적립금, 부분 환불

## 10. 쿠폰 · 첫 회 증정 · 최소 이용기간 (추가)
**DB:** `db/commerce.sql` 맨 아래(쿠폰, 최소 이용기간 컬럼)는 공유 Neon DB에 **이미 적용돼 있어요.**

| 규칙 | 동작 | 코드 위치 |
|---|---|---|
| 가입 쿠폰 | 신규 가입(소셜 로그인으로 처음 계정 생성) 시 3,000원 · 30일 · 낱개·10개 맛보기 세트는 합계 20개(한 박스) 이상(20·30개 세트·정기구독은 개수 무관) · 1인 1장 · 결제 화면에서 쓸 수 있는 쿠폰 자동 선택 | `catalog.ts` `WELCOME_COUPON_*`, 발급: `src/auth.ts` |
| 쿠폰 사용 | 주문 1건에 1장. 결제 전 보류 → 결제 성공 시 사용 처리. 실패·취소·30분 방치 시 자동 복원, 환불 시 기간이 남았으면 복원 | `src/lib/coupons.ts` |
| 정기구독 쿠폰 | **첫 결제(가장 짧은 주기 구독의 첫 주문)에만** 적용 | `api/checkout/subscribe` |
| 쉐이커 보틀 | 회원 **1인 1회**, 첫 구독 첫 주문에 0원 사은품 라인으로 포함(주문·관리자 화면에 표시). 그 주문을 환불하면 다시 받을 수 있음 | `catalog.ts` `GIFT_SHAKER_NAME`, `users.shaker_gifted_at` |
| 최소 이용기간 | **2회 결제 전**에는 일시정지·건너뛰기·즉시 해지·회원 탈퇴 불가. 해지 신청 시 **해지 예약**되고 2회차 결제 후 자동 해지 | `catalog.ts` `MIN_SUBSCRIPTION_CHARGES` |
| 법정 권리 | 발송 전 주문 취소(환불) 시 그 회차는 이용 횟수에서 빠지고, 첫 회차를 환불하면 구독도 종료 | `src/lib/payments.ts` |
| 관리자 | 운영자는 최소 이용기간과 상관없이 구독을 즉시 해지할 수 있음 | `/admin/subscriptions` |

- 가입 쿠폰이 없는 회원에게 지급하려면:
  `insert into coupons (user_id, source, name, amount, min_order, expires_at) select id, 'welcome', '신규 가입 쿠폰', 3000, 20000, now() + interval '30 days' from users where id not in (select user_id from coupons);`
- 정기구독 할인율(5%)은 `SUBSCRIPTION_DISCOUNT_RATE`, 쿠폰 최소 수량(20개)은 `WELCOME_COUPON_MIN_COUNT`에서 바꿉니다 (DB `coupons.min_order`에는 개수가 들어가요).
- 이용약관 제4조(정기구독: 최소 이용기간, 결제일 기준, 증정품)와 제6조(쿠폰)에 같은 내용이 들어 있습니다. 법률 검토를 받으세요.

## 11. 리뷰 · 리뷰 이벤트 (추가)
**DB:** `db/reviews.sql`을 Neon SQL 편집기에서 한 번 실행하세요 (새 테이블·컬럼만 추가, 기존 데이터 변경 없음). 실행 전에는 리뷰 화면이 "준비 중"으로 보여요.

**사진 업로드 (Cloudflare R2):** Pages 환경변수에 아래 5개를 넣으면 리뷰 사진 올리기가 켜져요. 없으면 글 리뷰만 받아요.
| 변수 | 값 |
|---|---|
| `R2_ACCOUNT_ID` | Cloudflare 계정 ID |
| `R2_ACCESS_KEY_ID` / `R2_SECRET_ACCESS_KEY` | R2 → API 토큰 관리 → "객체 읽기 및 쓰기" 토큰 (해당 버킷만) |
| `R2_BUCKET` | 버킷 이름 (지금 이미지에 쓰는 버킷이면 `reviews/` 폴더에 저장돼요) |
| `R2_PUBLIC_URL` | 그 버킷의 공개 URL (예: `https://pub-….r2.dev`, 끝에 `/` 없이) |
사진은 브라우저에서 긴 변 1280px · WebP로 줄여서(보통 150~400KB) 올리고, 서버는 800KB를 넘으면 거절해요.

| 규칙 | 동작 | 코드 |
|---|---|---|
| 작성 자격 | 발송(배송중·배송완료)된 주문만. 일반 구매는 상품마다 1번, 정기구독은 구독마다 1번 | `lib/reviews.ts` `listReviewables` |
| 자동 차단 | 욕설·개인정보·광고로 보이면 등록 안 됨 (작성자에게 이유 안내) | `lib/review-filter.ts` |
| 관리자 삭제 | 유형(욕설/개인정보/광고/기타) + 사유 필수. 기타 외에는 위반 1회, 미사용 이벤트 쿠폰 회수 | `/admin/reviews` |
| 위반 3회 | 리뷰 작성 제한 → 관리자 화면에 "회원 제명" 버튼 (구독 해지, 계정 삭제, 같은 소셜 계정 재가입 차단) | `REVIEW_STRIKE_LIMIT` |
| 리뷰 이벤트 | 작성 시 선택. 글 1,000원 / 사진 2,000원 쿠폰 즉시 지급, 리뷰에 "리뷰 이벤트 참여 · 쿠폰 지급" 표시 | `REVIEW_REWARD_*` |
| 쿠폰 유효기간 | 모든 쿠폰 90일 | `COUPON_VALID_DAYS` |

## 12. 교환·반품 (마이페이지 접수)

- DB: `db/returns.sql` 실행 (새 테이블 `return_requests`만 추가, 기존 데이터 변경 없음). 실행 전에는 주문 상세에 신청 버튼이 나타나지 않아요.
- 고객: 마이페이지 > 주문·배송 > 주문 상세 > [교환·반품 신청] (`/mypage/orders/<주문번호>/return`).
  - 단순 변심: 받은 날부터 7일, 미개봉만, 반품(환불)만. 주문 전체 왕복 6,000원 / 일부 편도 3,000원을 환불 금액에서 차감.
  - 상품 하자·오배송: 받은 날부터 3개월(법정 최소 기간, 줄일 수 없음). 사진 필수(날짜 표시 사진 또는 사진 상세정보 캡처), 조작 경고 동의 필수. 배송비 회사 부담. 환불 또는 같은 상품 교환.
  - "받은 날" = 배송 완료로 바꾼 날, 없으면 발송일 + 2일.
- 관리자: `/admin/returns` — 승인(택배사 회수 접수는 직접) → 검수 후 [환불 실행](토스 부분 취소) 또는 [교환 재발송 완료], 또는 사유를 적어 반려. 고객에게 알림이 가요.
- 사진은 R2 `returns/` 폴더에 저장돼요 (리뷰 사진과 같은 업로드 경로, purpose=return).

## 13. 상품 문의 · FAQ 자동 답변 (Cloudflare Workers AI 무료 모델)

- DB: `db/inquiries.sql` 실행 (새 테이블 `faqs`, `inquiries`만 추가). 그다음 관리자 > FAQ (자동 답변)에서 [기본 FAQ 넣기]로 기본 답변을 넣어요 (FAQ가 비어 있을 때만).
- AI 연결 (둘 중 하나):
  1. **추천:** Cloudflare Pages > 프로젝트 > Settings > Bindings > Add > **Workers AI**, Variable name `AI` (Production, Preview 모두). 키가 필요 없어요.
  2. 또는 환경변수 `CF_AI_TOKEN` (Workers AI 권한 API 토큰) + `CF_ACCOUNT_ID` (없으면 `R2_ACCOUNT_ID` 사용).
  - 모델: 기본 `@cf/zai-org/glm-4.7-flash`, 바꾸려면 `AI_MODEL` 환경변수.
  - AI가 연결되지 않아도 동작해요: 질문과 FAQ의 글자가 확실히 비슷할 때만 자동 답변하고, 나머지는 담당자 답변 대기로 가요.
- 동작: FAQ 표 = AI 참고 정보. 질문과 관련된 정보(최대 8개 + 그 상품의 표기사항)를 골라 AI가 그 내용만으로 답변을 작성해요 ("AI 자동 답변" 표시). 정보로 답할 수 없으면 "모름" → 담당자 대기. 답변에 참고 정보에 없는 숫자(단위 포함 비교)나 효능 표현이 있으면 자동 보류. 불만·하자·건강/질병 문의와 개인정보가 들어간 문의는 AI에 보내지 않고 담당자에게 넘겨요. 질문은 바로 등록되고 답변은 백그라운드(waitUntil) + 스케줄러 재시도.
- 관리자: `/admin/inquiries` (답변 대기 → 답변하면서 [FAQ에 추가]), `/admin/faqs` (FAQ 추가·수정·중지, [시험하기]로 어떤 답이 나가는지 확인).
- 회원만 작성, 비밀글 가능, 하루 10건 제한. 답변은 상품 페이지와 마이페이지 > 상품 문의에서 확인 (메일은 보내지 않음).

## 14. 공유하기 · 친구 초대 쿠폰

- DB: `db/referrals.sql` 실행 (users.referral_code 컬럼, referrals 테이블 추가).
- 회원마다 초대 코드(7자리)가 생기고, 공유 링크에 `?ref=코드`가 붙어요. 링크로 들어오면 30일 쿠키(oc_ref)에 기억하고 주소창에서는 지워요. 네이버 앱·크롬으로 넘길 때도 코드가 같이 가요.
- 그 링크로 **새로 가입**하면 초대 기록(referrals: joined). 매일 결제 작업 때 친구의 첫 주문이 배송 완료 + 7일(취소·교환·반품 없음)이 지났는지 확인해서, 이름·전화번호·주소·이메일 중 2가지 이상이 한 기존 회원(초대한 회원 포함)과 같지 않으면 **둘 다 2,000원 쿠폰** (source 'referral', 90일). 인원 제한 없음.
- 카카오톡 공유는 카카오 JS SDK(Kakao.Share). 안 되면 링크 복사로 대신해요.
- 마이페이지 > 친구 초대: 내 링크, 기준, 초대한 친구 상태. 약관 제6조의2.

## 15. 쿠폰과 이벤트·혜택 알림 동의

- DB: `db/consent-coupons.sql` 실행 (coupons.pending·pending_until, users.welcome_bonus_at 컬럼과 인덱스 추가, 기존 데이터 변경 없음).
- (16번에서 바뀜) 알림 동의 혜택은 이제 3,000원 '알림 받기 쿠폰' 1장이에요. 가입 쿠폰을 올려 주는 건 앱 설치 혜택이에요.
- 리뷰 이벤트·친구 초대 쿠폰: 동의한 회원은 바로, 아닌 회원은 30일 동안 '받을 준비 중'(pending). 동의하는 순간 발급. 이미 받은 쿠폰은 동의를 철회해도 회수하지 않아요(철회 방해 금지).
- 동의 경로: 가입 화면, 결제 화면 토글(결제 버튼을 누를 때 확정), 쿠폰함·리뷰 완료 [알림 켜고 받기], 내 정보 토글. 모두 `lib/consent.ts`를 거치고, 동의·철회 결과를 메일로 알려요(알림 종류 marketing_consent).
- 신규 가입 쿠폰은 배송지(주소 또는 받는 분 연락처) 한 곳에 한 번: 다른 계정이 같은 곳으로 이미 썼으면 적용되지 않아요.
- 아직 없는 것: 수신 동의 2년마다 재확인 안내(정보통신망법) 자동 메일.

## 16. 홈 화면 앱(PWA) · 가입 쿠폰 3단계 · 로그인 유지 · 관리자 보호

- DB: `db/app-install.sql` 실행 (users.app_installed_at·session_version, login_handoffs 테이블, 알림 쿠폰 1인 1장 인덱스; 쓰지 않던 users.welcome_bonus_at 삭제).
- 앱: `public/manifest.webmanifest`, `public/sw.js`(페이지는 항상 네트워크, 오프라인일 때만 `offline.html`), 아이콘 `icon-512.png`, `icon-maskable-*.png`. 외부 설정 없음.
- 가입 쿠폰 3단계 (각각 회원당 한 번, 쿠폰은 주문 1건에 1장, 각 90일):
  1. 가입 1,000원
  2. 홈 화면 아이콘으로 처음 들어오면 3,000원으로 올라감. 올릴 수 없으면(이미 사용, 기존 회원의 3,000원 쿠폰) 2,000원 '앱 설치 쿠폰'(source welcome_bonus)
  3. 이벤트·혜택 알림 동의하면 3,000원 '알림 받기 쿠폰'(source consent)
  - 세 쿠폰 모두 배송지(주소 또는 받는 분 연락처) 한 곳에 한 번.
- 설치 안내: 가입 직후 한 번(설치 창), 홈 화면 아래 얇은 띠(휴대폰, 닫으면 14일), 메뉴 '📲 앱 설치', 마이페이지 홈·쿠폰함·주문 완료 카드. 홈 화면 아이콘으로 들어온 사람, 이 브라우저에서 설치한 사람, 앱으로 한 번이라도 들어온 회원에게는 보이지 않아요.
- 카카오톡·네이버 앱 안에서는 설치가 안 돼서 크롬(안드로이드)·사파리(아이폰 카카오톡)로 넘겨요. 회원이면 일회용 로그인 링크(3분, 1회)를 같이 넘겨요(`lib/handoff.ts`, Credentials provider 'handoff').
- 로그인 유지 180일(들어올 때마다 연장). 내 정보 > [모든 기기에서 로그아웃], 관리자 > 회원 > [모든 기기 로그아웃] (users.session_version을 올리면 그 회원의 모든 로그인이 끝남).
- 관리자 화면: `src/middleware.ts`가 렌더링 전에 확인 (비로그인 → 로그인, 관리자 아님 → 404, 12시간 안 쓴 관리자 → `/reauth`에서 다시 로그인). 관리자 API(requireAdmin)도 같은 12시간 기준.
  - 이전에는 app/admin/layout.tsx에서만 확인해서, 관리자 페이지 데이터가 로그인하지 않은 요청의 응답에도 실려 나갔어요. 이번 배포로 막았어요.
- 실제 휴대폰 확인 필요: 안드로이드 크롬·삼성 인터넷 설치 버튼, 아이폰 사파리 홈 화면 추가, 카카오톡 → 크롬/사파리 넘기기 후 로그인 유지, 아이폰 홈 화면 앱에서 처음 로그인(사파리와 로그인 정보를 따로 보관할 수 있음).

## 17. 보안: 관리자 접속 기록 · 보안 헤더

- DB: `db/access-log.sql` 실행 (admin_access_log 테이블만 추가).
- `src/middleware.ts`가 /admin과 /api/admin의 모든 요청을 기록해요 (관리자 접속, 비로그인·관리자 아님 차단, 12시간 미사용 재로그인). 관리자 API도 여기서 먼저 막아요(401/403).
- 관리자 > 접속 기록 (`/admin/access-log`): [차단된 시도만]으로 낯선 IP를 월 1회 확인. 2년 지난 기록은 매일 결제 작업 때 지워요.
- 보안 헤더(next.config.mjs): HSTS 1년(서브도메인 포함), X-Frame-Options SAMEORIGIN, Permissions-Policy(카메라·마이크·위치 끔), nosniff, Referrer-Policy.
- Cloudflare(무료)에서 할 일: Security > Security rules > Custom rules에 스캐너 차단 규칙 (/.git, /.env, /wp- 등).
