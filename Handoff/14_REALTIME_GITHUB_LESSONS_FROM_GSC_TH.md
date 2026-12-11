# 14 — ถอดบทเรียนระบบเรียลไทม์จาก “แก๊งสามช่า” เพื่อปรับใช้กับ “ป่วนทะลุด่าน”

**แหล่งอ้างอิง:** `Gang_Sam_Cha_Thaa_Dao_Android_APK_GitHub_PARTY_v5.4.9_FIXED.zip`  
**ไฟล์หลักที่ตรวจ:** `README_GITHUB_APK_TH.md`, `.github/workflows/build-apk.yml`, `PartyTransport.js`, `PartyHostOverlay.js`, `PlayerApp.js`, `SpyEngine.js`, `test_spy_online.cjs`, `test_party_url.cjs`, `QA_FIX_REPORT_TH.md`

## 1. ความจริงที่ต้องเข้าใจก่อน: GitHub ไม่ได้ส่งข้อมูลเกมสด

โครงสร้างใน ZIP ที่สองแบ่งเป็น 3 หน้าที่:

```text
GitHub Pages (static site)
  └─ เสิร์ฟ index.html / player.html / CSS / JS / images / audio
             │
             │ ผู้เล่นสแกน QR เปิด player.html?room=ABCD
             ▼
       Player browser บนมือถือ
             │
             │ PeerJS + WebRTC data connection
             ▼
       Host browser / Android WebView
             │
             ├─ เป็นผู้ตัดสิน state และคะแนน
             └─ กระจาย state/ผลเกมไปยัง Player

GitHub Actions
  └─ รัน Node regression tests → ตั้ง JDK/Gradle → build Debug APK → upload artifact
```

- GitHub Pages เป็นเว็บโฮสต์ static files เท่านั้น
- PeerJS ใช้ broker/signalling เพื่อหาคู่เชื่อมต่อ แล้ว WebRTC data channel ส่งข้อมูลเกมระหว่าง Host และ Player
- STUN ช่วยค้นหาเส้นทางเชื่อมต่อ แต่ไม่ใช่ TURN relay
- ใน ZIP ที่สองมี Google STUN สองรายการและไม่มี TURN server ระบุไว้
- BroadcastChannel ใช้ได้เฉพาะหน้าต่าง/แท็บในอุปกรณ์เดียวกัน ไม่ทำให้มือถือคนละเครื่องเชื่อมผ่านอินเทอร์เน็ตได้
- GitHub Actions ทำ build/test ไม่ได้ทำหน้าที่เป็น server ที่เปิดตลอดเวลา

**ผลเชิงปฏิบัติ:** การเปิด GitHub Pages URL สำเร็จ ไม่ได้แปลว่าการเชื่อมต่อ WebRTC สำเร็จเสมอไป ต้องทดสอบสองส่วนแยกกัน: (1) เปิดหน้า Player/โหลด assets (2) เชื่อมต่อ data channel และรับส่ง state ได้จริง

## 2. สิ่งที่ทำจริงในไฟล์แก๊งสามช่า

### 2.1 การกำหนด URL สำหรับ QR

`README_GITHUB_APK_TH.md` อธิบายการใส่ GitHub Pages base URL ใน Settings ส่วน `main.js` มี `normalizePartyWebBase()` ที่:
- trim ช่องว่าง
- parse URL และยอมรับเฉพาะ `http:`/`https:`
- ปฏิเสธ URL ที่มี username/password
- ลบ query/hash และ path ที่ลงท้าย `player.html`, `mc.html` หรือ `index.html`
- บันทึกค่าฐาน แล้ว `PartyHostOverlay.getJoinUrl()` เติมหน้า `player.html?room=ROOMCODE` หรือ `mc.html#room=...&token=...`

ถ้าไม่กำหนด URL: Android Host ใช้ URL จาก local HTTP server ที่ IP ภายในเครือข่ายและ port 8787; ผู้เล่นต้องอยู่ Wi-Fi/เครือข่ายเดียวกัน ส่วน browser host ใช้ URL โฟลเดอร์เว็บปัจจุบัน

### 2.2 PeerJS/WebRTC และ fallback

`PartyTransport.js`:
- โหลด PeerJS 1.5.4 โดยลอง unpkg ก่อน แล้วลอง jsDelivr หากโหลดไม่ได้
- Host ใช้ Peer ID รูปแบบ `samcha-party-<ROOMCODE>`
- Client สร้าง Peer ชั่วคราว แล้ว `connect()` ไปหา Peer ID ของ Host
- ใช้ reliable data connection และ Google STUN
- มี BroadcastChannel ชื่อ `gsc_party_<ROOMCODE>` เป็นช่องทางเสริมสำหรับหน้าต่างในเครื่องเดียวกัน
- สร้าง `msgId` และ deduper เก็บได้ 600 รายการ โดยมี TTL 90 วินาที
- Client reconnect หลัง connection close/error และมี watchdog ตรวจการหายไปของ heartbeat

### 2.3 Heartbeat และสถานะ

`PartyHostOverlay.startHostLoops()` กระจาย `host_heartbeat` ทุก 2.5 วินาที มี `hostSessionId`, เวลา server และสถานะรอบปัจจุบัน ส่วน `PlayerApp.js` ส่ง heartbeat ทุก 4 วินาที และ `PartyTransport.js` มี watchdog ตรวจว่าไม่ได้รับ packet จาก Host เกินประมาณ 8.5 วินาที

แนวคิดที่นำไปใช้ได้คือแยก “การเชื่อมต่อเปิดอยู่” ออกจาก “Host ยังมีชีวิตและ state ยังเดินอยู่” เพราะ DataChannel อาจค้าง/เงียบโดยไม่เกิด close event ทันที

### 2.4 Host-authoritative และ private payload

Host เป็นผู้รับคำถาม/คำตอบ/โหวต แล้วตรวจสิทธิ์และสถานะก่อนเปลี่ยนเกม

ตัวอย่างที่ดีใน `SpyEngine.js`:
- มีเพดานจำนวนผู้เล่นและเงื่อนไขขั้นต่ำก่อนเริ่ม
- ผู้เล่นที่มีอยู่แล้วสามารถกลับเข้าห้องได้ตามเงื่อนไข
- role card ส่งเป็น private message แยกผู้รับ
- `getOnlinePublicState()` ไม่เผยค่า `isSpy`
- ผู้เล่นถามได้หนึ่งครั้งต่อรอบและต้องเป็นคนที่ถึงคิว
- ผู้เล่นโหวตได้ครั้งเดียว ห้ามโหวตตัวเอง
- เมื่อ Host ปิดโหมดออนไลน์ ส่ง `spy_closed` และล้าง private state เก่าบนมือถือ

### 2.5 Regression tests และ GitHub Actions

Workflow `.github/workflows/build-apk.yml`:
- ทำงานเมื่อ push ไป `main`/`master` หรือสั่ง `workflow_dispatch`
- ตั้ง Node.js 20 แล้วรัน `tests/test_spy_online.cjs` และ `tests/test_party_url.cjs`
- ตั้ง JDK 17 และ Gradle 8.7
- build `assembleDebug`
- upload APK artifact อายุ 30 วัน

**ข้อควรแยก:** workflow นี้เป็น APK build workflow ไม่ใช่ Pages deployment workflow ใน ZIP มีไฟล์เว็บใน `docs/` สำหรับตั้ง GitHub Pages ได้ แต่การ publish ต้องตั้ง Pages source ใน repository settings แยกต่างหาก

## 3. เทียบกับป่วนทะลุด่าน: อะไรมีอยู่แล้ว / อะไรควรเติม

| ความสามารถ | แก๊งสามช่า (ZIP 2) | ป่วนทะลุด่าน (ZIP 1) | การปรับใช้ที่แนะนำ |
|---|---|---|---|
| GitHub Pages เป็นหน้าเว็บ | มี `/docs` และ URL ตั้งค่าได้ | README ระบุ deploy root ของ repository; QR สร้าง URL จากหน้าเว็บปัจจุบัน | คงแบบหน้าเดียว `index.html?room=...` ได้ แต่เพิ่มการ validate/base URL หากต้องรองรับ custom domain หรือ APK host |
| realtime transport | PeerJS/WebRTC + BroadcastChannel | PeerJS/WebRTC + BroadcastChannel | คง `NetworkAdapter` ของเกมแรก; ไม่ย้ายทั้ง PartyTransport มาทับ |
| Host authoritative | Host ตรวจ turn/question/vote/score | Host คำนวณ movement/gameplay/score | รักษาแนวนี้อย่างเคร่งครัด |
| reconnect | client reconnect, host heartbeat/watchdog, host session id | session token, reconnect backoff, host peer reconnect | เติม host heartbeat/watchdog และ host restart policy |
| duplicate messages | `msgId` deduper | `roundId` lock ที่ scoring; ยังควรเพิ่ม action/event dedupe ฝั่ง transport | เพิ่ม idempotency key สำหรับ event ที่ให้ผลครั้งเดียว |
| message allowlist | allowlist ฝั่ง Host overlay | `ALLOWED_MSG_TYPES` + normalize schema | ใช้ schema per message type ที่ตรวจ required fields ครบ |
| rate limit | มี click/command locks และ Spy action จำกัดครั้ง | มี rate limit ต่อ sender/type และ cap dash/cheer | คงระบบเดิม แต่ผูก limiter กับ authenticated connection identity ไม่ใช่ค่าที่ client ส่งมาเอง |
| private messages | `sendTo(playerId, ...)` และ role state แยก public/private | `sendPlayerPersonal()` ปัจจุบัน broadcast ไปทุก client | เพิ่ม private unicast path สำหรับ token/ข้อมูลเฉพาะคน |
| late join | Spy เช็ค room capacity และ state ช่วง lobby | spectator กลางรอบและ admit รอบถัดไป | คง spectator queue ของเกมแรก แล้วทดสอบ transition จริง |
| diagnostics | status/roster/heartbeat/round counters | FPS, packet counts, dropped schema/rate/stale, reconnect, late join | เพิ่ม RTT/latency/last heartbeat และ error reason เมื่อวัดได้ |
| CI regression | สอง Node suites ก่อน APK build | Python test suites 4 ชุด; ไม่มี workflow ใน ZIP | เพิ่ม GitHub Actions สำหรับ build+test ของเกมเว็บ และแยก Pages deploy job |

## 4. จุดแข็งที่ควรรักษาไว้ในป่วนทะลุด่าน

1. **Session token reconnect:** `mobile-controller.js` เก็บ `playerId`/`sessionToken`/profile ใน localStorage แยกตาม room และกลับมาใช้ token เดิมเมื่อเชื่อมใหม่
2. **Rate limit:** มี window 1 วินาที, จำกัด message ต่อวินาที, จำกัด Dash taps และ cheers แยก
3. **Schema normalization:** `validateIncomingMessage()` allowlist message types, sanitize name, clamp movement vectors และตรวจ arrow
4. **Stale round guard:** input ระบุ `roundId` เพื่อไม่ให้คำสั่งเก่าจากเกมก่อนวิ่งเข้ารอบใหม่
5. **Late join spectator:** ผู้เล่นเข้ากลาง minigame ดูภาพสดก่อน แล้วรอ admit รอบ/ด่านใหม่
6. **Host เป็น authority:** client ส่ง `move`, `jump`, `dance_input`, `aeiou_hold`, `dash_tap`, `dash_steer` ไม่ส่ง score มาสั่ง Host
7. **Live snapshot แบบ compact:** `buildLiveFramePayload()` ใช้ array ของผู้เล่น/สิ่งกีดขวาง และส่งประมาณ 16 Hz แทนการส่ง DOM หรือ asset ทั้งก้อน
8. **Diagnostics:** มีตัวนับ packet, schema drop, rate-limit drop, stale-round drop, reconnect และ late join

## 5. จุดเสี่ยงที่พบจากการอ่านโค้ดเกมแรก — ต้องแก้/ทดสอบก่อนเรียกว่าปลอดภัย

รายการนี้เป็น **static code review finding** ไม่ใช่รายงานว่าถูกโจมตีสำเร็จแล้ว

### P0 — identity binding และการส่งข้อมูลเฉพาะผู้รับ

- `NetworkAdapter.connToPlayerId` ถูกเติมตอน join แต่การ resolve ผู้เล่นใน `handleIncomingMessage()` ใช้ `sessionToken || msg.playerId || senderId` แทนที่จะบังคับใช้ player ID ที่ผูกกับ connection นั้น
- `leave` ก็ใช้ token หรือ playerId จาก payload ได้ ควรใช้ connection binding เป็นตัวตัดสินหลัก และตรวจ token/playerId ว่าตรงกัน
- `sendDirectOrBroadcast(conn, payload)` ถ้าไม่มี connection เปิดอยู่จะ fallback เป็น broadcast ทุก connection และ BroadcastChannel แม้ payload อาจเป็น `join_ack` ที่มี `sessionToken`
- ให้สร้าง `sendPrivateToConnection()` ซึ่ง **fail closed**: ถ้าส่งไปยัง connection เจ้าของไม่ได้ ให้บันทึก error และไม่ส่งออกทาง broadcast
- ห้ามส่ง session token, private control token หรือ private player data ผ่าน live frame/broadcast

### P0 — strict message validation

- `validateIncomingMessage()` แปลง `roundId` ที่หายไปเป็น string ว่าง
- stale-round guard ทำงานเมื่อ `GAMEPLAY_MSG_TYPES.has(msg.type) && msg.roundId` เท่านั้น ดังนั้นข้อความ gameplay ที่ไม่มี roundId จะไม่ผ่าน guard นี้
- `seq` ถูกอ่านและ normalize แต่ใน code path ที่ตรวจพบยังไม่มีกลไก monotonic sequence check เพื่อป้องกัน replay/out-of-order
- ทำ schema ราย type: required fields, type, range, max string length, payload size, room identity, allowed game phase
- ทุก gameplay input ต้องมี `roundId` ที่ตรง active round; missing/unknown phase ให้ reject
- ตรวจ `seq` เพิ่มขึ้นต่อ connection/player และทิ้ง packet ซ้ำ/ย้อนหลัง

### P1 — token generation และ lifetime

- Mobile controller สร้าง token เริ่มต้นด้วย `Math.random()` และ fallback token ฝั่ง Host ใช้เวลา+`Math.random()`
- เปลี่ยนเป็น `crypto.getRandomValues()` และกำหนด token length/entropy ที่เหมาะสม ห้ามใช้ token ใน URL/QR
- token ปัจจุบันอยู่ใน localStorage ฝั่งมือถือ ส่วน `HOST.sessionTokens` เป็น Map ใน memory; ไม่ควรรับรองว่าคะแนน/identity จะกลับมาได้หลัง Host refresh หรือเปิดห้องใหม่ จนกว่าจะมี persistence/recovery policy ที่ทดสอบแล้ว
- กำหนด expiration, rotate/revoke, cleanup เมื่อ room ปิด และกติกาเมื่อ token เดียวกันเปิดหลาย connection

### P1 — rate limit identity

- Rate limiter ใช้ `sessionToken || playerId || senderId` จาก payload เป็น key; payload ที่ไม่น่าเชื่อถือไม่ควรเป็นแหล่ง identity หลัก
- ให้ key ด้วย transport connection ID ที่ Host เห็น (`conn.peer`) แล้วผูกกับ authenticated playerId/session; ทำ per-connection + per-player limit
- แยก control messages, heartbeat และ gameplay actions เพื่อไม่ให้ heartbeat ทำให้ผู้เล่นถูก rate-limit ตอนเล่นจริง

### P1 — Peer lifecycle / NAT traversal

- เกมแรกใช้ PeerJS Peer ID คงรูป `PARTYGAME_<roomCode>` และ Host Peer error ส่งสถานะ fallback; ยังไม่พบ retry/room-conflict flow แบบละเอียดเท่าเกมที่สอง
- ZIP เกมที่สองกำหนด Google STUN สองรายการไว้อย่างชัดเจน ส่วนเกมแรกสร้าง PeerJS ด้วย Peer ID โดยไม่ได้กำหนด `iceServers` เองใน `peer-adapter.js`
- ทั้งสอง ZIP ไม่ระบุ TURN server ที่โครงการควบคุมเอง; STUN-only หรือค่าเริ่มต้นของ PeerJS ไม่รับประกันการเชื่อมต่อจากทุกเครือข่ายมือถือ/เราเตอร์ หาก NAT/firewall เข้มงวดอาจต้องใช้ TURN relay
- เพิ่ม retry แบบจำกัดครั้งเมื่อ Peer ID ยังถูกจองหลัง refresh, room-code rotation ที่แจ้งผู้เล่น และทดสอบเครือข่ายมือถือจริง
- อย่าอ้างว่า BroadcastChannel เป็น remote fallback; ให้ระบุว่าเป็น same-device fallback เท่านั้น

### P1 — dependency / CDN

- `build.py` ของเกมแรกโหลด PeerJS จาก unpkg, QRCode.js จาก cdnjs และ Kanit จาก Google Fonts
- เพิ่ม fallback/timeout/error state หรือ bundle dependency ที่จำเป็นใน package โดยตรวจ license/version; ถ้า CDN ล้ม การเปิดหน้าเกมไม่ควรทำให้เข้าใจผิดว่าเชื่อมออนไลน์ได้

## 6. ข้อเสนอ message contract สำหรับเกมแรก

ให้ใช้ envelope กลางดังนี้ (เป็นข้อเสนอสำหรับออกแบบ ไม่ใช่ schema ที่ runtime ใช้อยู่แล้ว):

```json
{
  "v": 1,
  "type": "dash_tap",
  "roomCode": "ABCD",
  "playerId": "p_example",
  "sessionToken": "opaque-secret-token",
  "roundId": "dash_12_s2",
  "seq": 104,
  "msgId": "m_unique_id",
  "sentAt": 1790000000000,
  "payload": {}
}
```

กติกา:
- Host ต้องไม่เชื่อ `playerId` จาก payload จนตรวจ connection binding + token แล้ว
- `roomCode` ต้องตรง room ปัจจุบัน
- `roundId` ต้องบังคับสำหรับ gameplay message ทุกชนิด
- `seq` ต้องเพิ่มขึ้นต่อผู้เล่น/connection; `msgId` ใช้ dedupe event ที่ไม่ควรเกิดซ้ำ
- ข้อความที่มีข้อมูลส่วนตัวส่ง private unicast เท่านั้น
- Host คำนวณคะแนนและสถานะจริงเอง
- ขนาด payload และทุก numeric range ต้องมี upper/lower bound

## 7. Tests ที่ควรเพิ่มจากบทเรียนเกมที่สอง

1. URL normalize: project Pages path, root domain, URL ที่ลงท้าย `index.html`, query/hash, `javascript:`/credential URL ที่ผิดรูปแบบ
2. Peer lifecycle: Peer unavailable, unavailable-id, Host refresh, client refresh, host close, room closed, network offline/online
3. Security: missing/invalid token, token mismatch, playerId spoof, connection A ส่งคำสั่งแทน player B, private join_ack ไม่รั่วไป connection อื่น
4. Replay: duplicate msgId, duplicate seq, old seq, missing roundId, stale roundId, wrong game phase
5. Abuse: rate burst, extreme movement vector, invalid arrow, unknown type, oversized string/payload
6. Reconnect: score/mascot/playerId คงเดิมเมื่อ client กลับมาใน Host session เดิม, token เดียวกันบนหลายหน้าต่าง, host restart policy
7. Late join: เข้ากลาง Dance/Aeiou/Dash แต่ละ stage, spectator state, admit ในรอบต่อไป, disconnect ตอน spectator
8. Live stream: snapshot ก่อน/หลัง join, frame order, stale frame, packet load และ FPS ที่ 1/2/5/10 เครื่อง

## 8. วิธีใช้ GitHub กับเกมแรก

- เกมแรกมี `index.html` และ `assets/` ที่ root ตาม README จึงตั้ง GitHub Pages source เป็น branch `main` + `/(root)` ได้ตามเอกสารเดิม
- `python3 build.py` ต้องรันก่อน publish หากแก้ source modules
- เพิ่ม GitHub Actions สำหรับ build + tests + upload artifact เพื่อให้ทุก push ตรวจ regression
- แยก workflow สำหรับ publish Pages ออกจาก workflow สร้าง Android APK (หากมี wrapper APK ในอนาคต)
- หากจะเลือก Pages source เป็น `/docs` ต้องคัดลอก/สร้าง output และ assets ลง `/docs` ให้ตรง ไม่ใช่เปลี่ยน setting โดยไม่ย้ายไฟล์
- QR URL เปิดหน้าเว็บได้ แต่ยังต้องทดสอบ PeerJS/WebRTC handshake แยก
- ห้ามเก็บ session secret, TURN credential หรือ API secret ใน public repository; TURN credentials ควรออกแบบเป็น short-lived credentials หากจำเป็น

## 9. บทสรุป

สิ่งที่ควรยืมจากแก๊งสามช่าคือ URL settings/validation, heartbeat/watchdog, private unicast concept, `msgId` dedupe, regression tests และ CI pipeline ส่วน gameplay architecture, PartyDirector, ScoringService, mobile controller และ live renderer ของป่วนทะลุด่านควรรักษาไว้

**ข้อกำหนดสำคัญที่สุด:** อย่าตีความคำว่า “ออนไลน์ผ่าน GitHub” ว่า GitHub เป็น realtime server — GitHub Pages เสิร์ฟหน้าเว็บ, GitHub Actions ตรวจและสร้างไฟล์, ส่วนข้อมูลเกมสดยังต้องมี transport ที่เชื่อม Host กับผู้เล่นได้จริง
