# 13 — แผนพัฒนาระยะยาว 20 ปี: ป่วนทะลุด่าน (MAD DASH)

**หลักคิด:** วางทิศทางระยะยาว แต่ลงมือเป็นช่วง 6–12 เดือน เพราะเทคโนโลยี browser, มือถือ, AI coding และบริการเครือข่ายจะเปลี่ยนมากในช่วง 20 ปี

## A. วิสัยทัศน์ 20 ปี

ทำให้ป่วนทะลุด่านเป็นเกมปาร์ตี้ส่วนตัวที่เจ้าของเปิดเล่นกับเพื่อนได้ง่าย มีเกมย่อยหลายแบบ มีภาพและเสียงที่มีเอกลักษณ์ ทุกคนมีส่วนร่วม ไม่ทิ้งผู้เล่นที่แพ้หรือต่อสายหลุด และสามารถซ่อมแซม/ขยายเกมด้วย Gemini/GPT ได้โดยไม่ต้องย้ายไปใช้ game engine ภายนอก

**ความสำเร็จไม่วัดจากยอดขายหรือจำนวนบัญชี** แต่วัดจากเพื่อนเปิดเล่นได้จริง เข้าใจกติกาเร็ว สนุกจนอยาก rematch เกมไม่ค้าง คะแนนไม่เพี้ยน และเจ้าของยังสามารถดูแล source ได้

## B. หลักการออกแบบที่ห้ามหลุด

1. **Friend-first:** สร้างเพื่อกลุ่มเพื่อนและการเล่นส่วนตัว ไม่สร้างระบบ monetization, pay-to-win, โฆษณา หรือร้านค้าจริงเป็นแกนหลัก
2. **Fast to fun:** เปิดลิงก์/สแกน QR แล้วเข้า lobby ได้เร็ว กติกาแต่ละเกมอธิบายได้ในไม่กี่ประโยค และมี countdown ก่อนเริ่ม
3. **Everyone matters:** ออกแบบให้ผู้เล่นที่ช้าหรือพลาดยังมีสิ่งให้ทำ เช่น spectator feedback, challenge ระหว่างรอ, comeback opportunity หรือทีมช่วยกัน
4. **Fair but chaotic:** ความป่วนมาจากจังหวะและเหตุการณ์ในเกม ไม่ใช่การสุ่มที่ทำให้ผู้เล่นบางคนแพ้โดยไม่มีโอกาสตอบสนอง
5. **Skill over stats:** ตัวละครควรต่างกันด้านรูปลักษณ์/ท่าทาง/เสียงเป็นหลัก ไม่เพิ่มค่าสถานะจนเกิด pay-to-win หรือทำให้เลือกตัวหนึ่งเหนือกว่า
6. **Host-authoritative:** Host เป็นผู้ตัดสิน game state, round, score และ ranking; โทรศัพท์ส่ง input intent ไม่ส่งคะแนนที่ตัวเองคำนวณ
7. **No false QA:** ทดสอบไม่ถึงต้องบอก BLOCKED/NOT RUN ห้ามแต่งผลหรือโฆษณาจำนวนผู้เล่นที่ยังไม่เคยทดสอบ
8. **AI-maintainable:** ทุก feature ต้องมี spec, module boundary, tests และ handoff ที่ AI รุ่นต่อไปอ่านต่อได้
9. **No external game engine:** ไม่ใช้ Unity/Unreal/Godot หรือ game engine ภายนอก โค้ด runtime ของเกมให้โครงการดูแลเองบน Web APIs
10. **Portable and preservable:** เก็บ source, assets, manifests, build scripts, test data, release hashes และวิธี rollback ทุก milestone

## C. ข้อจำกัดด้านเทคนิคที่เลือกไว้

### Runtime ที่โครงการเป็นเจ้าของ

- HTML/CSS สำหรับ UI และ mobile controller
- JavaScript เป็นภาษา gameplay, state, input, networking orchestration
- Canvas 2D เป็น renderer หลักในระยะปัจจุบัน
- Web Audio API สำหรับเสียง
- requestAnimationFrame loop ที่มีเจ้าของชัดเจนเพียงหนึ่งชุด
- GameAdapter สำหรับ interface ของแต่ละ minigame
- PartyDirector สำหรับลำดับ playlist และ state machine
- Renderer/AssetLoader/MascotRegistry/ScoringService/Diagnostics แยกหน้าที่

การใช้ Canvas, Web Audio หรือ PeerJS ไม่ได้หมายถึงเปลี่ยนไปใช้ game engine ภายนอก Canvas และ Web Audio เป็น Web APIs ส่วน PeerJS เป็น networking library/transport ไม่ใช่ game engine หากในอนาคตต้องใช้ WebGL เพื่อเอฟเฟกต์หรือจำนวนวัตถุมากขึ้น ให้ทำ technical spike และเทียบกับ Canvas ก่อนเท่านั้น

### บทบาทของ GitHub

- GitHub repository: เก็บ source, history, issues, tags และ release packages
- GitHub Pages: เสิร์ฟไฟล์เว็บ static เช่น `index.html` และ assets
- GitHub Actions: build, test, lint และแนบ artifact ของ release
- GitHub Pages/Actions ไม่ใช่ persistent realtime server และไม่ควรใช้เก็บ state เกมสด
- realtime transport ปัจจุบัน: PeerJS/WebRTC ระหว่าง Host browser กับมือถือ

หากต้องมี relay/backend ในอนาคต ก็ยังทำเป็น service ขนาดเล็กที่โครงการดูแลเองได้ โดยไม่ต้องเปลี่ยน game engine ไม่จำเป็นต้องรีบสร้างจนกว่าการทดสอบ peer-to-peer จะชี้ว่าจำเป็น

## D. Roadmap แบ่ง 20 ปี

### ระยะ 0 — ปิดช่องว่างจากฐานปัจจุบัน (เดือน 0–12)

**เป้าหมาย:** ทำให้ v0.6.0-guide เล่นกับเพื่อนได้จริงอย่างเชื่อถือได้ก่อนเพิ่มระบบใหญ่

งานหลัก:
- harden network identity/session/token/round validation ตามเอกสาร 14 และ 15
- แก้เรื่อง reconnect, peer room collision, private message delivery และ token handling
- deploy HTTPS จาก GitHub Pages และแยก pipeline build/test ออกจากการ publish
- ทดสอบมือถือจริง 1/2/5/10 เครื่องในสถานการณ์ Wi-Fi เดียวกันและต่างเครือข่าย; ระบุ capacity ตามผลเท่านั้น
- ทดสอบเกมทุกโหมดและ Dash ทั้ง 4 ด่านกับผู้เล่นจริง
- เก็บ gameplay feedback เรื่องความยาวรอบ ความเข้าใจกติกา ความยาก และการรอของผู้เล่นที่แพ้
- ตัดสินใจเรื่อง roster 5 มาสคอตจริง เทียบกับฮีโร่ 18 ตัวที่มีอยู่แล้ว
- ทำ bug triage, known issues, build hash, test report และ rollback ให้เป็นมาตรฐานทุก release

**Release gate:** ไม่มี S0/S1, ผลทดสอบจริงแนบครบ, reconnect ไม่ทำคะแนนหาย, เล่น full party จบได้ซ้ำ, มีคำประกาศจำนวนเครื่องที่ทดสอบจริงเท่านั้น

### ระยะ 1 — ปีที่ 2–3: ทำให้เกมหลักสนุกและเล่นซ้ำ

**เป้าหมาย:** เพิ่มความลึกของเกม ไม่เพิ่มจำนวน feature เพียงเพื่อให้ดูใหญ่

งานหลัก:
- ปรับ Dance ให้มี pattern หลายระดับ, rhythm variation และระบบ combo ที่เข้าใจง่าย
- ปรับ Aeiou ให้ monster แต่ละตัวมี telegraph ที่อ่านออกและมีวิธีรับมือแตกต่าง แต่ยังยุติธรรม
- ปรับ Dash 4 ด่านให้มีเส้นทาง/จังหวะสิ่งกีดขวางหลายชุด ไม่เกิด unavoidable obstacle
- เพิ่ม playlist preset เช่น ปาร์ตี้สั้น, ปาร์ตี้เต็ม, โหมดวุ่นวาย และ house rules ที่ Host ปรับได้
- ทำทีม 2 ฝ่าย/relay/co-op เป็น prototype แยกจากโหมดแข่งขันเดิม
- สร้างระบบสรุป session แบบ local: MVP, comeback, best dodge, perfect streak, funniest moment โดยไม่เก็บข้อมูลส่วนบุคคลเกินจำเป็น
- ทำ tutorial แบบ interactive และ practice mode ที่ไม่ลงคะแนน

**Release gate:** กลุ่มเพื่อนหลายขนาดทดลองแล้ว, คนใหม่เริ่มเล่นได้โดยไม่ต้องมีคนอธิบายทุกปุ่ม, ผู้เล่นส่วนใหญ่เข้าใจคะแนน, มีเหตุผลอยาก rematch

### ระยะ 2 — ปีที่ 4–5: เพิ่มเนื้อหาและรูปแบบการเล่น

**เป้าหมาย:** จากชุด minigame ที่ดี ให้กลายเป็นคลัง party games ที่เลือกเล่นได้ตามวงเพื่อน

งานหลัก:
- พัฒนา minigame เพิ่มทีละเกม โดยใช้ GameAdapter contract เดิม
- วาง game design template: objective, controls, round length, score model, failure recovery, spectator behavior, accessibility, network message schema
- เพิ่มโหมดทีมและ challenge แบบร่วมมือกับ boss ถ้าผล playtest สนับสนุน
- เพิ่ม event modifiers ที่สุ่มแบบมีขอบเขต เช่น low gravity, reverse controls ช่วงสั้น, moving hazards, double points window โดยแจ้งก่อนและไม่สุ่มซ้อนจนเล่นไม่ได้
- เพิ่มระบบ custom playlist, tournament brackets แบบ local และ rematch rules
- เพิ่มการ export ผลการแข่งขันเป็นภาพ/CSV และนำเข้า preset ได้

**Release gate:** เกมใหม่ต้องไม่ทำให้ PartyDirector, scoring หรือ network regress; มี test suite ของตัวเองและเล่นกับผู้เล่นจริงก่อนรวมเข้า playlist หลัก

### ระยะ 3 — ปีที่ 6–10: เครื่องมือสร้างและระบบส่วนขยาย

**เป้าหมาย:** ทำให้เจ้าของเกมเพิ่มคอนเทนต์ได้โดยไม่ต้องแก้ core runtime ทุกครั้ง

งานหลัก:
- ทำ data-driven content packs เช่น stage layouts, hazard schedules, dance sequences, question/challenge decks และ visual themes
- ใช้ JSON schema และ validator ที่ชัดเจน; ไม่รัน JavaScript จาก pack ที่ผู้เล่นภายนอกส่งมาโดยตรง
- ทำเครื่องมือ preview/validate assets, manifests, sprites และ audio
- ทำ versioned save format และ migration tests
- พิจารณา spectator, larger rooms หรือ relay server เฉพาะเมื่อ peer-to-peer มีผลทดสอบชี้ bottleneck
- ทำ room diagnostics ที่แสดง RTT, packet rate, reconnect และ dropped messages โดยแสดงเฉพาะข้อมูลที่จำเป็น
- เพิ่ม local co-op/remote play options โดยไม่บังคับระบบบัญชี

**Release gate:** content pack เก่าต้องเปิดได้ตาม migration policy, malformed content ต้องไม่ทำให้เกม crash, และการเพิ่มเกมใหม่ต้องไม่ต้องแก้ระบบหลักหลายจุด

### ระยะ 4 — ปีที่ 11–15: ความทนทานและความเป็นอิสระจากแพลตฟอร์ม

**เป้าหมาย:** ป้องกันไม่ให้เกมเสียเพราะ browser API, CDN, library หรือบริการภายนอกเปลี่ยน

งานหลัก:
- ทบทวน dependency, license, API support และ security ทุกปี
- ลด CDN runtime dependency ด้วยการ bundle/vendor library ที่อนุญาตและ pin version อย่างมีหลักฐาน
- รองรับ offline/local install สำหรับการเล่นในบ้าน และมี fallback ที่บอกข้อจำกัดชัดเจน
- ทบทวน transport layer; สามารถสลับ PeerJS ไป transport อื่นโดยไม่แก้ gameplay ด้วย NetworkAdapter interface
- ทบทวน renderer/asset pipeline ตาม browser hardware จริง; ไม่ย้าย renderer เพียงเพราะเทคโนโลยีใหม่
- เก็บ release archive, source hashes, screenshots, test fixtures และคู่มือซ่อมระบบ

**Release gate:** build เก่าที่เก็บไว้สามารถตรวจสอบ/กู้คืนได้, save data migration ผ่าน, ไม่มี dependency ที่หมดอายุหรือถูกใช้โดยไม่ทราบ license

### ระยะ 5 — ปีที่ 16–20: การสืบทอดและปรับโฉมรุ่นใหม่

**เป้าหมาย:** ทำให้เกมยังเล่นได้และยังเป็นเกมที่เพื่อนอยากเปิด แม้เทคโนโลยีรอบตัวเปลี่ยนไป

งานหลัก:
- ประเมิน UX ใหม่จากอุปกรณ์/จอ/วิธีควบคุมที่มีจริงในเวลานั้น
- ปรับ art direction, audio, accessibility และ controls โดยเก็บ identity ของเกมไว้
- รีแฟกเตอร์เฉพาะส่วนที่มีต้นทุนดูแลสูง พร้อม compatibility adapter สำหรับ save/content เก่า
- เก็บ “classic mode” เพื่อให้เล่นรูปแบบเดิมได้
- ส่งมอบ handoff ให้ AI/ผู้ดูแลรุ่นถัดไป: architecture map, ADR, dependency map, tests, release archive และ backlog
- ไม่บังคับให้มีบัญชี cloud หรือบริการต่อเนื่อง หากการเล่นในบ้านแบบ offline ยังตอบโจทย์

**Release gate:** มีทั้ง classic build ที่เก็บรักษาไว้และ modern build ที่ผ่าน QA; data format เก่ามีวิธีเปิด/แปลงที่ทดสอบได้

## E. ระบบออกแบบความสนุกที่ควรทำอย่างต่อเนื่อง

### Party rhythm

ค่าเริ่มต้นจากเกมปัจจุบันคือ Lobby → Ready Check → Countdown → Dance → Results → Aeiou → Results → Dash 4 ด่าน → Final Results → Rematch/Lobby ให้รักษาความแตกต่างของอารมณ์แต่ละเกม: ใช้จังหวะ/ความจำ, ปฏิกิริยา/การหยุด, และการเคลื่อนที่/หลบสิ่งกีดขวาง ไม่ให้เกมต่อกันเป็นกิจกรรมแบบเดียวซ้ำ ๆ

### ความยุติธรรม

- ใช้ normalized score 0–1000 ต่อเกมตามระบบเดิม พร้อมอธิบาย 60% performance + 40% rank portion
- ตรวจว่าเกมที่มีผู้เล่นน้อย/ผู้เล่นจำนวนมากไม่เกิดคะแนนเอียงโดยไม่ตั้งใจ
- ลดช่วงรอของผู้เล่นที่ตกรอบ และให้ spectator มีข้อมูล/กิจกรรมที่ไม่รบกวนผู้เล่น
- แยกความยากจากความสามารถตัวละคร; หลีกเลี่ยงตัวละครที่ได้เปรียบเชิงสถิติ
- ใช้การสุ่มที่จำกัดและบันทึก seed ใน QA เพื่อทำซ้ำ bug ได้

### Candidate ideas (เป็นข้อเสนอ ไม่ใช่ requirement ที่อนุมัติแล้ว)

- Team Dash: วิ่งเป็นทีมและส่ง baton โดยใช้ผลรวมของทุกคน
- Cooperative Boss: ผู้เล่นร่วมมือหลอกล่อหรือหลบ monster แทนการแข่งกันทุกคน
- Party Relay: แต่ละคนรับช่วง challenge คนละประเภทในรอบเดียว
- Chaos Modifier: event สั้น ๆ ที่เปลี่ยนสภาพสนามแต่มีสัญญาณเตือน
- Spectator Mini-Challenge: คนที่รอทาย/ทำนาย/โหวตเหตุการณ์ โดยไม่แทรกการควบคุมเกมหลัก

ให้ทำ prototype หนึ่งแนวคิดต่อครั้งและทดสอบกับเพื่อนก่อนพัฒนาระบบเต็ม

## F. วงจรทบทวนทุกปี

1. เล่นกับกลุ่มเพื่อนจริงอย่างน้อยหลายขนาดกลุ่ม
2. เก็บคำตอบ 3 ข้อ: ช่วงไหนสนุกที่สุด, ช่วงไหนน่าเบื่อ/สับสนที่สุด, อยาก rematch หรือไม่และเพราะอะไร
3. เทียบ crash-free session, reconnect success, time-to-first-game, game completion, FPS/latency และ bug severity
4. เลือกไม่เกิน 3 เป้าหมายใหญ่สำหรับ 12 เดือนถัดไป
5. ย้าย feature ที่ไม่ช่วยความสนุก/ความเสถียรออกจาก roadmap
6. อัปเดต architecture decision records, dependency audit, handoff และ rollback

**กฎสำคัญ:** Roadmap 20 ปีไม่ใช่สัญญาว่าต้องสร้างทุกอย่าง แต่เป็นกรอบตัดสินใจระยะยาว ทุกปีเจ้าของเกมมีสิทธิ์เปลี่ยนลำดับ เปลี่ยน feature หรือหยุดงานที่ไม่สนุกได้
