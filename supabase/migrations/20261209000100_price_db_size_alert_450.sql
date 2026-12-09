-- DB 크기 문턱을 400MB에서 450MB로 올린다 (catalog-scale/03 뒤속).
-- 2026-12-08 운영 388MB. 보존 정리(KAMIS 90일, 참가격 6 조사일)가 자리를 잡아 크기가 거의 멈췄는데,
-- 참가격 새 조사일(약 25MB)이 들어오고 월요일 정리 전까지 7 조사일을 들고 있는 며칠 동안 400MB를 잠깐 넘을 수 있다.
-- 그때마다 알림이 열리지 않도록 Free 500MB의 90%로 올린다. 남는 여유는 50MB(참가격 조사일 두 개 정도).
-- 백필(backfill/run.ts)도 이 값에서 멈춘다.
update price.calc_param
   set value = '450',
       decided_in = 'catalog-scale/03',
       note = 'DB 크기가 이 MB 이상이면 heartbeat가 알리고 백필이 멈춘다. Free 500MB의 90% (2026-12-09, 보존 정리 뒤 정상 상태 약 390MB에 참가격 조사일 하나가 일시로 더해져도 울리지 않게). 플랜을 바꾸면 그 용량에 맞춰 고친다 (catalog-scale/02)'
 where key = 'db.size_alert_mb';
