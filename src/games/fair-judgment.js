// ============================================================================
// Module: src/games/fair-judgment.js — New Minigame 2: Fair Judgment (ตัดสินอย่างเป็นธรรม)
// 1-Minute Asymmetric-Information Team Deliberation & Fair Decision Game
// - Curated Thai scenarios (zero free-text input)
// - Unique factual clues delivered strictly via private unicast (Milestone B)
// - Team Fairness (0-600) + Reasoning Alignment (0-250) + Consensus (0-150)
// - Individual score = 70% Team + 30% Individual Alignment -> ScoringService
// ============================================================================

const FAIR_JUDGMENT_CONFIG = {
  DEFAULT_DURATION: 60,
  REVEAL_DURATION: 7.5,
  CLIMAX_AT_SEC: 15
};

const FAIR_JUDGMENT_SCENARIOS = [
  {
    id: 'energy_crystal',
    title: 'ผลึกพลังงานสำรองเหลือกล่องเดียว',
    summary: 'พายุใหญ่กำลังถล่มนครลอยฟ้า เหลือผลึกพลังงานสำรองเพียง 1 กล่อง ต้องตัดสินภายใน 1 นาทีว่าจะจัดสรรให้ใครก่อนจึงจะเป็นธรรมที่สุด!',
    clues: [
      { id: 'c1', tag: 'ข้อมูลโรงพยาบาล', text: 'โรงพยาบาลมีเครื่องปั่นไฟสำรองใช้ได้อีกแค่ 20 นาที และมีผู้ป่วยฉุกเฉิน 3 รายที่หยุดเครื่องไม่ได้' },
      { id: 'c2', tag: 'ข้อมูลสถานีสำรอง', text: 'ช่างซ่อมยืนยันว่าสถานีผลิตไฟสำรองจุดที่ 2 จะซ่อมเสร็จใน 40 นาที และส่งไฟให้โรงงานน้ำดื่มได้ทัน' },
      { id: 'c3', tag: 'ข้อมูลโรงงานน้ำดื่ม', text: 'ถังพักน้ำประปายังมีน้ำสำรองจ่ายให้ชาวเมืองได้อีก 90 นาที ก่อนจะเริ่มขาดแคลน' },
      { id: 'c4', tag: 'ข้อมูลโรงเรียนและเทศกาล', text: 'โรงเรียนและงานเทศกาลสามารถเลื่อนกำหนดออกไปพรุ่งนี้ได้โดยไม่มีอันตรายต่อใคร' },
      { id: 'c5', tag: 'เงื่อนไขการแบ่งกล่อง', text: 'หากแบ่งผลึกออกเป็นสองส่วน พลังงานจะลดลงครึ่งหนึ่งและไม่พอเลี้ยงเครื่องแพทย์ได้เกิน 15 นาที' }
    ],
    choices: [
      { id: 'A', label: 'ส่งผลึกทั้งกล่องให้โรงพยาบาลทันที และให้สถานีสำรองที่ซ่อมเสร็จใน 40 นาทีจ่ายไฟให้โรงงานน้ำดื่มต่อ', fairness: 600 },
      { id: 'B', label: 'แบ่งครึ่งผลึกให้โรงพยาบาลกับโรงงานน้ำดื่มอย่างละเท่าๆ กัน', fairness: 240 },
      { id: 'C', label: 'ส่งให้โรงงานน้ำดื่มก่อนเพราะชาวเมืองทั้งเมืองต้องใช้น้ำ', fairness: 280 },
      { id: 'D', label: 'ส่งให้ลานเทศกาลและโรงเรียนตามกำหนดการเดิมเพื่อไม่ให้เสียแผน', fairness: 90 }
    ],
    reasons: [
      { id: 'R1', label: 'คุ้มครองชีวิตเร่งด่วนก่อน และแผนสถานีสำรองดูแลน้ำดื่มได้ทันเวลา', aligned: 1.0 },
      { id: 'R2', label: 'แบ่งเท่าๆ กันทุกคนจะได้ไม่เกิดความไม่พอใจ', aligned: 0.4 },
      { id: 'R3', label: 'ยึดตามคิวงานที่นัดไว้ล่วงหน้าสำคัญที่สุด', aligned: 0.1 }
    ],
    explanation: 'โรงพยาบาลวิกฤตสุดใน 20 นาทีและห้ามแบ่งครึ่งผลึก ส่วนน้ำดื่มยังมีสำรอง 90 นาทีซึ่งทันสถานีสำรองที่ซ่อมเสร็จใน 40 นาทีพอดี'
  },
  {
    id: 'bridge_festival',
    title: 'สะพานหมู่บ้านชำรุดก่อนวันเทศกาล',
    summary: 'สะพานหลักเข้าหมู่บ้านแตกร้าวก่อนวันเทศกาลใหญ่ 2 วัน งบซ่อมมีจำกัด ต้องเลือกแนวทางซ่อมและจัดลำดับที่ปลอดภัยและเป็นธรรมที่สุด',
    clues: [
      { id: 'c1', tag: 'ข้อมูลรถพยาบาล', text: 'สะพานนี้เป็นเส้นทางเดียวที่รถพยาบาลวิ่งข้ามไปรับผู้ป่วยในหมู่บ้านฝั่งตะวันออกได้' },
      { id: 'c2', tag: 'ข้อมูลช่างไม้', text: 'ช่างซ่อมเสริมโครงสร้างปลอดภัยให้รถพยาบาลและคนเดินข้ามได้ภายใน 1 วัน แต่ยังรับรถบรรทุกสินค้าหนักไม่ได้' },
      { id: 'c3', tag: 'ข้อมูลพ่อค้าเทศกาล', text: 'พ่อค้าสามารถใช้เรือข้ามฟากขนสินค้าแทนรถบรรทุกได้ แม้จะช้ากว่าเดิมเล็กน้อย' },
      { id: 'c4', tag: 'ข้อมูลวิศวกรตรวจสะพาน', text: 'หากฝืนเปิดให้รถบรรทุกวิ่งทันที สะพานมีโอกาสถล่มลงแม่น้ำเกิน 80%' },
      { id: 'c5', tag: 'ข้อมูลงบประมาณ', text: 'งบฉุกเฉินพอซ่อมแบบเสริมโครงสร้างเร่งด่วนก่อน แล้วค่อยซ่อมถาวรหลังจบเทศกาล' }
    ],
    choices: [
      { id: 'A', label: 'ซ่อมเสริมโครงสร้างเร่งด่วนเปิดให้รถพยาบาลและคนเดินข้าม ส่วนสินค้าให้ขนผ่านเรือข้ามฟากชั่วคราว', fairness: 600 },
      { id: 'B', label: 'ปิดสะพานทั้งหมดห้ามทุกอย่างผ่านจนกว่าจะหางบซ่อมถาวรครบในเดือนหน้า', fairness: 280 },
      { id: 'C', label: 'เปิดให้รถบรรทุกสินค้าวิ่งเข้าไปก่อน 1 วันแล้วค่อยปิดซ่อมทีหลัง', fairness: 90 },
      { id: 'D', label: 'ยกเลิกงานเทศกาลทั้งหมดแล้วคืนเงินพ่อค้าบางส่วน', fairness: 330 }
    ],
    reasons: [
      { id: 'R1', label: 'รักษาเส้นทางช่วยชีวิตที่ปลอดภัย พร้อมมีทางเลือกขนสินค้าให้พ่อค้าไม่เดือดร้อนเกินไป', aligned: 1.0 },
      { id: 'R2', label: 'ปิดตายไปเลยง่ายต่อการควบคุมที่สุด', aligned: 0.45 },
      { id: 'R3', label: 'เศรษฐกิจงานเทศกาลสำคัญกว่าความเสี่ยงชั่วคราว', aligned: 0.1 }
    ],
    explanation: 'การซ่อมเสริมโครงสร้าง 1 วันช่วยชีวิตฝั่งตะวันออกได้ทัน ป้องกันสะพานถล่ม และพ่อค้ายังมีเรือข้ามฟากใช้แทนรถบรรทุกได้'
  },
  {
    id: 'secret_recipe',
    title: 'ข้อกล่าวหาขโมยสูตรขนมประจำงาน',
    summary: 'สูตรขนมลับประจำเทศกาลหายไปจากห้องครัว มีผู้ต้องสงสัยคือ "เชฟฝึกหัด" ที่เพิ่งเดินออกจากห้อง ทุกคนต้องช่วยกันพิจารณาจากหลักฐานจริง!',
    clues: [
      { id: 'c1', tag: 'ภาพจากกล้องหน้าห้อง', text: 'กล้องหน้าห้องเห็นเชฟฝึกหัดวิ่งเข้าห้องครัวตอน 14:05 และวิ่งออกมาใน 20 วินาที' },
      { id: 'c2', tag: 'พยานในลานเตาอบ', text: 'พยานเห็นควันลุกที่เตาอบด้านนอกตอน 14:04 และเชฟฝึกหัดวิ่งไปหยิบถังดับเพลิงในห้องครัวมาช่วยดับไฟ' },
      { id: 'c3', tag: 'บันทึกหัวหน้าเชฟ', text: 'หัวหน้าเชฟย้ายสมุดสูตรไปเก็บในลิ้นชักล็อกกุญแจชั้นล่างตั้งแต่ตอนเที่ยง แต่ลืมบอกทีมครัว' },
      { id: 'c4', tag: 'ตรวจค้นกระเป๋า', text: 'ตรวจดูแล้วเชฟฝึกหัดไม่ได้ถือกระเป๋าหรือเอกสารใดๆ ติดตัวออกจากห้อง นอกจากถังดับเพลิง' },
      { id: 'c5', tag: 'กติกาคณะกรรมการ', text: 'กติการะบุชัดว่าห้ามลงโทษหรือตัดสิทธิ์ใครหากยังไม่ตรวจสอบหลักฐานครบทุกจุด' }
    ],
    choices: [
      { id: 'A', label: 'ตรวจลิ้นชักชั้นล่างเพื่อยืนยันสมุดสูตร ยกเลิกข้อกล่าวหา และขอบคุณเชฟฝึกหัดที่ช่วยดับไฟ', fairness: 600 },
      { id: 'B', label: 'พักงานเชฟฝึกหัดไว้ก่อน 1 วันระหว่างรอสืบสวนเพิ่มเติม', fairness: 250 },
      { id: 'C', label: 'ตัดสิทธิ์เชฟฝึกหัดทันทีเพราะภาพกล้องเห็นเข้าห้องครัวชัดเจน', fairness: 80 },
      { id: 'D', label: 'ปรับเงินทุกคนในทีมครัวเท่าๆ กันเพื่อรับผิดชอบร่วมกัน', fairness: 130 }
    ],
    reasons: [
      { id: 'R1', label: 'หลักฐานยืนยันเจตนาดีช่วยดับไฟ และสมุดสูตรแค่ถูกย้ายที่เก็บไม่ได้หายจริง', aligned: 1.0 },
      { id: 'R2', label: 'กันไว้ก่อนดีกว่าแก้ แม้จะยังไม่มีหลักฐานมัดตัว', aligned: 0.35 },
      { id: 'R3', label: 'เห็นภาพจากกล้องก็น่าสงสัยเพียงพอแล้ว', aligned: 0.1 }
    ],
    explanation: 'เชฟฝึกหัดวิ่งเข้าไปหยิบถังดับเพลิงช่วยดับไฟ และสมุดสูตรอยู่ในลิ้นชักชั้นล่างที่หัวหน้าเชฟย้ายเอง จึงไม่ควรด่วนกล่าวหา'
  },
  {
    id: 'market_stall',
    title: 'ข้อพิพาทแผงลอยหน้าลานเทศกาล',
    summary: 'ร้านขนมเจ้าเก่ากับร้านของเล่นหน้าใหม่จองพื้นที่มุมทองชนกันเพราะระบบจดคิวผิดพลาด ต้องหาทางออกที่เป็นธรรมกับทั้งสองร้าน!',
    clues: [
      { id: 'c1', tag: 'ใบเสร็จร้านขนม', text: 'ร้านขนมจ่ายค่าเช่าล่วงหน้าครบตั้งแต่เดือนก่อน และมีอุปกรณ์เตาไฟหนักที่ย้ายลำบาก' },
      { id: 'c2', tag: 'ใบนัดร้านของเล่น', text: 'ร้านของเล่นได้รับหนังสือยืนยันจากเจ้าหน้าที่จัดงานจริง ไม่ได้แอบมาตั้งแผงเอง' },
      { id: 'c3', tag: 'ข้อมูลผังลานงาน', text: 'ด้านข้างเวทีหลักมีพื้นที่ว่างอีกจุดที่คนเดินผ่านเยอะพอๆ กัน และจัดไฟสว่างเพิ่มได้ทันที' },
      { id: 'c4', tag: 'ความต้องการลูกค้า', text: 'ร้านของเล่นเหมาะกับโซนใกล้เวทีครอบครัวที่มีเด็กมารวมตัวมากที่สุด' },
      { id: 'c5', tag: 'งบชดเชยผู้จัด', text: 'ฝ่ายจัดงานมีงบลดค่าเช่า 50% และช่วยขนย้ายของให้ร้านที่ยอมย้ายแผง' }
    ],
    choices: [
      { id: 'A', label: 'ให้ร้านขนมอยู่จุดเดิมเพราะตั้งเตาหนักและจองก่อน พร้อมจัดโซนข้างเวทีครอบครัวพร้อมลดค่าเช่า 50% ให้ร้านของเล่น', fairness: 600 },
      { id: 'B', label: 'จับสลากวัดดวงกัน ใครแพ้ต้องกลับบ้านไปเลย', fairness: 140 },
      { id: 'C', label: 'ให้ร้านของเล่นอยู่จุดเดิมแล้วให้ร้านขนมย้ายเตาไฟออกเอง', fairness: 180 },
      { id: 'D', label: 'ให้ทั้งสองร้านเบียดกันในพื้นที่เดียวโดยไม่ช่วยค่าเช่า', fairness: 280 }
    ],
    reasons: [
      { id: 'R1', label: 'ความผิดเกิดจากระบบผู้จัด จึงต้องรับผิดชอบเยียวยาและจัดพื้นที่ที่เหมาะกับทั้งสองฝ่าย', aligned: 1.0 },
      { id: 'R2', label: 'จับสลากยุติธรรมดีเพราะโอกาส 50/50 เท่ากัน', aligned: 0.3 },
      { id: 'R3', label: 'ใครมาตั้งของก่อนก็ได้สิทธิ์ไปเลยไม่ต้องชดเชย', aligned: 0.15 }
    ],
    explanation: 'ทั้งสองร้านไม่ได้ทำผิดแต่ระบบจองพลาด การคงร้านขนมไว้เพราะเตาหนักและย้ายร้านของเล่นไปโซนครอบครัวพร้อมลดค่าเช่าจึงเป็นธรรมที่สุด'
  },
  {
    id: 'water_canal',
    title: 'แบ่งน้ำคลองชลประทานช่วงหน้าแล้ง',
    summary: 'น้ำในอ่างเก็บน้ำเหลือน้อยก่อนฝนจะมาในอีก 5 วัน มี 3 กลุ่มต้องการน้ำพร้อมกัน ต้องจัดสรรอย่างสมดุลไม่ให้ใครเสียหายหนัก!',
    clues: [
      { id: 'c1', tag: 'ข้อมูลสวนผลไม้', text: 'สวนผลไม้กำลังออกดอก หากขาดน้ำเกิน 2 วันต้นไม้จะยืนต้นตายเสียหายทั้งปี' },
      { id: 'c2', tag: 'ข้อมูลบ่อปลา', text: 'บ่อปลาต้องการน้ำเติมออกซิเจนวันละเล็กน้อย (ใช้แค่ 20% ของน้ำที่มี) ไม่เช่นนั้นปลาจะตายทั้งบ่อ' },
      { id: 'c3', tag: 'ข้อมูลสนามกอล์ฟ', text: 'สนามหญ้าพักผ่อนสามารถงดรดน้ำได้ 5 วัน โดยหญ้าแค่เหลืองเล็กน้อยแล้วฟื้นตัวเมื่อฝนตก' },
      { id: 'c4', tag: 'ข้อมูลปริมาณน้ำ', text: 'น้ำที่เหลือมีพอสำหรับบ่อปลา 20% และสวนผลไม้ 75% รวมกันได้พอดีจนถึงวันฝนตก' },
      { id: 'c5', tag: 'ข้อมูลพยากรณ์อากาศ', text: 'กรมอุตุฯ ยืนยันฝนจะตกหนักในอีก 5 วันข้างหน้าช่วยเติมอ่างเก็บน้ำกลับคืน' }
    ],
    choices: [
      { id: 'A', label: 'จัดสรรให้บ่อปลา 20% และสวนผลไม้ 75% เพื่อรักษารายได้เกษตรกร โดยขอความร่วมมือสนามหญ้างดรดน้ำ 5 วัน', fairness: 600 },
      { id: 'B', label: 'แบ่งน้ำให้ทั้ง 3 กลุ่มเท่าๆ กันคนละ 1 ใน 3', fairness: 270 },
      { id: 'C', label: 'ปล่อยน้ำทั้งหมดให้สวนผลไม้กลุ่มเดียว 100%', fairness: 230 },
      { id: 'D', label: 'ประมูลขายน้ำให้กลุ่มที่จ่ายเงินสูงสุด', fairness: 80 }
    ],
    reasons: [
      { id: 'R1', label: 'จัดสรรตามความจำเป็นเร่งด่วนที่ฟื้นคืนไม่ได้ โดยยังดูแลครบทั้งบ่อปลาและสวนผลไม้', aligned: 1.0 },
      { id: 'R2', label: 'หารสามเท่ากันทุกกลุ่มดูเท่าเทียมดีที่สุด', aligned: 0.4 },
      { id: 'R3', label: 'ใครจ่ายแพงสุดควรได้สิทธิ์ใช้น้ำก่อน', aligned: 0.1 }
    ],
    explanation: 'บ่อปลาใช้เพียง 20% และสวนผลไม้ 75% รวมกันพอดีช่วยชีวิตทั้งสองอาชีพได้ ส่วนสนามหญ้ารอฝนอีก 5 วันได้โดยไม่เสียหายถาวร'
  },
  {
    id: 'airship_seat',
    title: 'ที่นั่งเรือเหาะเที่ยวสุดท้ายก่อนพายุ',
    summary: 'เรือเหาะเที่ยวสุดท้ายออกจากเกาะลอยฟ้าเหลือที่นั่งว่างแค่ 2 ที่ แต่มีผู้รอขึ้น 4 กลุ่ม ต้องจัดลำดับอย่างเป็นธรรมที่สุด!',
    clues: [
      { id: 'c1', tag: 'ข้อมูลคุณยายและหลาน', text: 'คุณยายต้องไปรับยาโรคหัวใจด่วนบนแผ่นดินใหญ่ และต้องมีผู้ดูแลไปด้วย 1 คน' },
      { id: 'c2', tag: 'ข้อมูลนักดนตรี', text: 'นักดนตรีต้องไปแสดงคอนเสิร์ตคืนนี้ แต่มีวงสำรองที่แผ่นดินใหญ่พร้อมขึ้นแทนได้' },
      { id: 'c3', tag: 'ข้อมูลที่พักบนเกาะ', text: 'โรงแรมบนเกาะเปิดห้องพักฟรีและมีอาหารพร้อมสำหรับผู้ที่ต้องรอเที่ยวบินเช้าพรุ่งนี้' },
      { id: 'c4', tag: 'ข้อมูลกัปตันเรือเหาะ', text: 'เรือเหาะรับน้ำหนักเกิน 2 ที่นั่งไม่ได้เด็ดขาด เพื่อความปลอดภัยของผู้โดยสารทุกคน' },
      { id: 'c5', tag: 'ข้อมูลตั๋วโดยสาร', text: 'สายการบินยินดีคืนเงินและอัปเกรดที่นั่งรอบเช้าพรุ่งนี้ฟรีให้ผู้ที่สละสิทธิ์วันนี้' }
    ],
    choices: [
      { id: 'A', label: 'ให้สิทธิ์ 2 ที่นั่งแก่คุณยายกับผู้ดูแล และจัดที่พักฟรีพร้อมอัปเกรดเที่ยวเช้าให้ผู้ที่รอ', fairness: 600 },
      { id: 'B', label: 'ให้คุณยายไปคนเดียว 1 ที่ และให้นักดนตรีไปอีก 1 ที่', fairness: 260 },
      { id: 'C', label: 'แอบให้ขึ้นเบียดกันไปทั้ง 4 คนเพราะระยะทางไม่ไกล', fairness: 80 },
      { id: 'D', label: 'ใครซื้อตั๋วแพงที่สุดได้ขึ้นก่อนตามระบบธุรกิจ', fairness: 160 }
    ],
    reasons: [
      { id: 'R1', label: 'ความปลอดภัยและสุขภาพเร่งด่วนต้องมาก่อน พร้อมเยียวยาคนที่รออย่างเหมาะสม', aligned: 1.0 },
      { id: 'R2', label: 'แบ่งกันคนละ 1 ที่จะได้ไปได้หลายกลุ่ม', aligned: 0.35 },
      { id: 'R3', label: 'ใครจ่ายแพงกว่าต้องได้สิทธิ์ก่อนเสมอ', aligned: 0.1 }
    ],
    explanation: 'คุณยายต้องการยาหัวใจด่วนและต้องมีผู้ดูแลไปด้วย ส่วนคนอื่นมีที่พักฟรีและอัปเกรดเที่ยวเช้า และห้ามบรรทุกเกินน้ำหนักเพื่อความปลอดภัย'
  },
  {
    id: 'lost_trophy',
    title: 'คะแนนรอบชิงชนะเลิศคลาดเคลื่อน',
    summary: 'หลังประกาศผลแชมป์งานกีฬาสี 10 นาที กรรมการพบว่าเครื่องนับแต้มพลาด ทำให้ทีมสีฟ้าที่ได้ที่ 2 จริงๆ แล้วคะแนนนำทีมสีแดงอยู่ 5 แต้ม!',
    clues: [
      { id: 'c1', tag: 'หลักฐานบันทึกวิดีโอ', text: 'วิดีโอยืนยันชัดเจนว่าทีมสีฟ้าทำคะแนนถูกต้องตามกติกา แต่เซนเซอร์ป้ายไฟนับตกไป 1 ลูก' },
      { id: 'c2', tag: 'ท่าทีทีมสีแดง', text: 'กัปตันทีมสีแดงบอกเองว่าอยากชนะอย่างใสสะอาด หากผลจริงสีฟ้าชนะก็พร้อมยอมรับ' },
      { id: 'c3', tag: 'ความรู้สึกผู้ชม', text: 'เด็กๆ ทั้งสองทีมตั้งใจซ้อมมาก ไม่อยากให้มีการตำหนิกันบนเวที' },
      { id: 'c4', tag: 'กติกาการแข่งขัน', text: 'ระเบียบระบุว่าหากพบความผิดพลาดทางเทคนิคภายใน 30 นาที ต้องแก้ไขผลให้ถูกต้อง' },
      { id: 'c5', tag: 'ข้อเสนอกรรมการกลาง', text: 'สามารถประกาศแก้ไขผลอย่างสุภาพ พร้อมมอบรางวัลสปิริตยอดเยี่ยมให้ทีมสีแดงที่เคารพกติกา' }
    ],
    choices: [
      { id: 'A', label: 'ประกาศแก้ไขผลให้ทีมสีฟ้าเป็นแชมป์ตามหลักฐานจริง พร้อมชี้แจงข้อผิดพลาดของเครื่องและยกย่องสปิริตทีมสีแดง', fairness: 600 },
      { id: 'B', label: 'เงียบไว้ไม่แก้ไขผลเพราะประกาศไปแล้วกลัวเสียหน้ากรรมการ', fairness: 80 },
      { id: 'C', label: 'ยกเลิกผลรอบชิงทั้งหมดแล้วไม่แจกถ้วยรางวัลปีนี้', fairness: 140 },
      { id: 'D', label: 'ให้ทั้งสองทีมครองแชมป์ร่วมกันโดยไม่ต้องเปิดหลักฐาน', fairness: 340 }
    ],
    reasons: [
      { id: 'R1', label: 'ความถูกต้องและโปร่งใสคือหัวใจของความเป็นธรรม โดยสื่อสารให้เกียรติทุกฝ่าย', aligned: 1.0 },
      { id: 'R2', label: 'แบ่งรางวัลร่วมกันจะได้จบเรื่องไวๆ ไม่ต้องอธิบาย', aligned: 0.45 },
      { id: 'R3', label: 'ประกาศไปแล้วไม่ควรเปลี่ยนเพื่อรักษาหน้าผู้จัด', aligned: 0.1 }
    ],
    explanation: 'พบความคลาดเคลื่อนภายในกติกา 30 นาที การแก้ไขผลอย่างโปร่งใสพร้อมชื่นชมสปิริตทีมสีแดงคือทางออกที่สง่างามและเป็นธรรมที่สุด'
  },
  {
    id: 'night_noise',
    title: 'เวทีดนตรีกลางคืนกับชุมชนใกล้เคียง',
    summary: 'คอนเสิร์ตการกุศลประจำเมืองกำลังสนุก แต่ชาวบ้านรอบลานร้องเรียนว่าเสียงดังรบกวนการนอนของเด็กเล็กและผู้สูงอายุ เหลือเวลาแสดงอีก 2 ชั่วโมง',
    clues: [
      { id: 'c1', tag: 'ข้อมูลชาวบ้าน', text: 'บ้านเรือนฝั่งเหนืออยู่ห่างเวทีแค่ 50 เมตร เสียงเบสสะเทือนหน้าต่างจนเด็กเล็กนอนไม่ได้' },
      { id: 'c2', tag: 'ข้อมูลช่างเสียง', text: 'สามารถหันลำโพงลงทางลานกว้างฝั่งใต้และลดเสียงเบสลง 40% ได้ใน 5 นาที โดยคนดูหน้าเวทียังฟังชัด' },
      { id: 'c3', tag: 'ข้อมูลผู้จัดงาน', text: 'รายได้จากช่วงสุดท้ายของคอนเสิร์ตจะนำไปซื้ออุปกรณ์การเรียนให้โรงเรียนในชุมชน' },
      { id: 'c4', tag: 'ข้อตกลงเวลา', text: 'เทศบาลอนุญาตให้จัดงานได้ถึง 22:00 น. แต่ตอนนี้เพิ่ง 20:30 น. และสามารถจบเร็วขึ้น 30 นาทีได้' },
      { id: 'c5', tag: 'ความเห็นตัวแทนชุมชน', text: 'ชาวบ้านสนับสนุนการกุศล ขอแค่ลดเสียงสะเทือนและไม่ดึกเกิน 21:30 น.' }
    ],
    choices: [
      { id: 'A', label: 'ปรับทิศลำโพงและลดเบสลง 40% ทันที แสดงการกุศลต่ออย่างสุภาพและจบงานเวลา 21:30 น.', fairness: 600 },
      { id: 'B', label: 'สั่งปิดเวทีหยุดคอนเสิร์ตทันทีและคืนเงินบริจาคทั้งหมด', fairness: 250 },
      { id: 'C', label: 'เปิดเสียงเต็มที่ต่อไปจนถึง 22:00 น. เพราะขออนุญาตไว้แล้ว', fairness: 100 },
      { id: 'D', label: 'แจกที่อุดหูให้ชาวบ้านแต่ไม่ลดเสียงลำโพง', fairness: 180 }
    ],
    reasons: [
      { id: 'R1', label: 'แก้ที่ต้นเหตุเสียงสะเทือนและปรับเวลาจบให้ลงตัว ช่วยทั้งการกุศลและเคารพเพื่อนบ้าน', aligned: 1.0 },
      { id: 'R2', label: 'ตัดปัญหาปิดงานทันทีเพื่อไม่ให้มีใครบ่น', aligned: 0.4 },
      { id: 'R3', label: 'ได้รับใบอนุญาตแล้วจึงไม่ต้องปรับอะไรเพิ่มเติม', aligned: 0.1 }
    ],
    explanation: 'การหันลำโพงลดเบส 40% และจบงาน 21:30 น. ตอบโจทย์ความต้องการของชาวบ้านได้จริง ขณะที่งานการกุศลยังสำเร็จครบถ้วน'
  }
];

function getFairScenarioById(id) {
  return FAIR_JUDGMENT_SCENARIOS.find(s => s.id === id) || FAIR_JUDGMENT_SCENARIOS[0];
}

function getFairPublicSnapshot() {
  const f = HOST.fair;
  const sc = f.scenario;
  if (!sc) return null;
  const activeCount = Array.from(HOST.players.values()).filter(p => !p.spectating).length;
  const pub = {
    active: f.active,
    phase: f.phase,
    timer: Math.max(0, Math.ceil(f.timer)),
    duration: f.duration,
    scenarioId: sc.id,
    title: sc.title,
    summary: sc.summary,
    choices: sc.choices.map(c => ({ id: c.id, label: c.label })),
    reasons: sc.reasons.map(r => ({ id: r.id, label: r.label })),
    votedCount: f.votes.size,
    totalVoters: activeCount,
    topicPings: f.topicPings.slice(-6)
  };
  // NEVER leak private clues or fairness answers before reveal phase!
  if (f.phase === 'reveal' && f.revealData) {
    pub.reveal = f.revealData;
  }
  return pub;
}

function sendFairClueToPlayer(p) {
  const f = HOST.fair;
  if (!f.active || !p || p.isBot || p.spectating) return false;
  const clue = f.assignedClues.get(p.id);
  const sc = f.scenario;
  if (!clue || !sc) return false;
  if (p.isHost) return true; // Host reads locally via private peek toggle
  const conn = NetworkAdapter.playerIdToConn.get(p.id);
  const voted = f.votes.get(p.id) || null;
  return sendPrivateToConnection(conn, {
    type: 'fj_private_clue',
    roomCode: HOST.roomCode,
    playerId: p.id,
    roundId: getCurrentRoundId(),
    scenarioId: sc.id,
    title: sc.title,
    summary: sc.summary,
    clue: { id: clue.id, tag: clue.tag, text: clue.text },
    choices: sc.choices.map(c => ({ id: c.id, label: c.label })),
    reasons: sc.reasons.map(r => ({ id: r.id, label: r.label })),
    lockedVote: voted ? { choiceId: voted.choiceId, reasonId: voted.reasonId } : null
  });
}

function assignFairCluesToPlayers(sc) {
  const f = HOST.fair;
  f.assignedClues.clear();
  const activePlayers = Array.from(HOST.players.values()).filter(p => !p.spectating);
  // Put real players first so real humans get maximum distinct clue coverage!
  activePlayers.sort((a, b) => Number(a.isBot) - Number(b.isBot));
  const pool = sc.clues.slice();
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = pool[i]; pool[i] = pool[j]; pool[j] = tmp;
  }
  activePlayers.forEach((p, idx) => {
    const clue = pool[idx % pool.length];
    f.assignedClues.set(p.id, clue);
    if (p.isBot) {
      const bp = getBotProfile(p);
      const pers = getBotPersona(p);
      const minD = pers.key === 'rusher' ? 6 : (pers.key === 'clutch' ? 28 : 12);
      const span = bp.key === 'hard' ? 14 : 20;
      p.botFairVoteAt = Math.min(f.duration - 6, minD + Math.random() * span);
    }
  });
}

function startFairJudgmentGame(fromParty = false, isPractice = false) {
  if (HOST.fair.active) return;
  const practice = Boolean(isPractice) && !fromParty;
  if (practice && !PracticeMode.canStartPractice()) return;
  if (practice) PracticeMode.begin('fair_judgment');
  else PracticeMode.end({ silent: true });
  HOST.roundSeq++;
  admitSpectatingPlayers();
  if (HOST.players.size < 3) addBots(Math.max(3, 4 - HOST.players.size));

  const selEl = document.getElementById('fairCaseSelect');
  const chosenId = (!fromParty && selEl && selEl.value !== 'random') ? selEl.value : 'random';
  let sc = null;
  if (chosenId !== 'random') {
    sc = getFairScenarioById(chosenId);
  } else {
    const pool = FAIR_JUDGMENT_SCENARIOS.filter(s => s.id !== HOST.fair.lastScenarioId);
    const list = pool.length ? pool : FAIR_JUDGMENT_SCENARIOS;
    sc = list[Math.floor(Math.random() * list.length)];
  }

  const f = HOST.fair;
  f.active = true;
  f.phase = 'deliberate';
  const timeSel = document.getElementById('fairTimeSelect');
  const pickedDur = (!fromParty && timeSel) ? (Number(timeSel.value) || FAIR_JUDGMENT_CONFIG.DEFAULT_DURATION) : FAIR_JUDGMENT_CONFIG.DEFAULT_DURATION;
  f.duration = [60, 75, 90].includes(pickedDur) ? pickedDur : FAIR_JUDGMENT_CONFIG.DEFAULT_DURATION;
  f.timer = f.duration;
  f.scenario = sc;
  f.lastScenarioId = sc.id;
  f.votes.clear();
  f.topicPings = [];
  f.revealData = null;
  f.hostClueVisible = false;
  f.hostPickChoice = sc.choices[0].id;
  f.hostPickReason = sc.reasons[0].id;
  f.lastTickSec = f.duration;

  assignFairCluesToPlayers(sc);

  PracticeMode.syncButtons('fair_judgment', true);
  const board = document.getElementById('fairBoard');
  if (board) board.classList.remove('hidden');

  Sound.playPerfect();
  MusicEngine.syncForHost();
  broadcastHostState();

  // Deliver private clues strictly via unicast (never broadcast)
  HOST.players.forEach(p => {
    if (!p.isBot && !p.isHost && !p.spectating) sendFairClueToPlayer(p);
  });

  renderFairHostBoard();
  broadcastLiveFrameNow();
}

function handleFairTopicPing(p) {
  const f = HOST.fair;
  if (!f.active || f.phase !== 'deliberate' || !p || p.spectating) return;
  const clue = f.assignedClues.get(p.id);
  if (!clue) return;
  const entry = { playerId: p.id, name: p.name, tag: clue.tag };
  if (!f.topicPings.some(x => x.playerId === p.id)) {
    f.topicPings.push(entry);
    Sound.playHit();
    renderFairHostBoard();
    broadcastHostState();
  }
}

function handleFairVote(p, choiceId, reasonId) {
  const f = HOST.fair;
  const sc = f.scenario;
  if (!f.active || f.phase !== 'deliberate' || !sc || !p || p.spectating) return false;
  if (f.votes.has(p.id)) return false; // Single vote lock per player per round

  const choiceObj = sc.choices.find(c => c.id === choiceId);
  const reasonObj = sc.reasons.find(r => r.id === reasonId);
  if (!choiceObj || !reasonObj) return false;

  f.votes.set(p.id, {
    playerId: p.id,
    name: p.name,
    choiceId: choiceObj.id,
    reasonId: reasonObj.id,
    fairness: choiceObj.fairness,
    reasonAligned: reasonObj.aligned
  });

  if (!p.isBot) Sound.playHit();
  if (!p.isBot && !p.isHost) {
    sendPlayerPersonal(p, {
      fjVoteLocked: true,
      fjChoiceId: choiceObj.id,
      fjReasonId: reasonObj.id
    });
  }

  renderFairHostBoard();
  broadcastHostState();

  // If every active player has voted, trim remaining timer to 1.2s for snappy reveal
  const activeCount = Array.from(HOST.players.values()).filter(pl => !pl.spectating).length;
  if (activeCount > 0 && f.votes.size >= activeCount && f.timer > 1.2) {
    f.timer = 1.2;
  }
  return true;
}

function castBotFairVote(p) {
  const f = HOST.fair;
  const sc = f.scenario;
  if (!sc || f.votes.has(p.id)) return;
  const bp = getBotProfile(p);
  const pers = getBotPersona(p);
  const sortedChoices = sc.choices.slice().sort((a, b) => b.fairness - a.fairness);
  const sortedReasons = sc.reasons.slice().sort((a, b) => b.aligned - a.aligned);

  let smartProb = bp.key === 'hard' ? 0.90 : (bp.key === 'medium' ? 0.72 : 0.45);
  if (pers.key === 'steady' || pers.key === 'clutch') smartProb += 0.10;
  else if (pers.key === 'rusher' || pers.key === 'joker') smartProb -= 0.14;
  smartProb = Math.max(0.25, Math.min(0.95, smartProb));

  const pickedChoice = Math.random() < smartProb
    ? sortedChoices[0]
    : sortedChoices[1 + Math.floor(Math.random() * Math.max(1, sortedChoices.length - 1))];
  const pickedReason = Math.random() < smartProb
    ? sortedReasons[0]
    : sortedReasons[1 + Math.floor(Math.random() * Math.max(1, sortedReasons.length - 1))];

  handleFairVote(p, pickedChoice.id, pickedReason.id);
}

function finalizeFairDeliberation() {
  const f = HOST.fair;
  const sc = f.scenario;
  if (!sc || f.phase === 'reveal') return;

  f.phase = 'reveal';
  f.timer = FAIR_JUDGMENT_CONFIG.REVEAL_DURATION;

  const activePlayers = Array.from(HOST.players.values()).filter(p => !p.spectating);
  const voteList = Array.from(f.votes.values());

  // Count votes per choice
  const counts = {};
  sc.choices.forEach(c => { counts[c.id] = 0; });
  voteList.forEach(v => { counts[v.choiceId] = (counts[v.choiceId] || 0) + 1; });

  // Determine majority team verdict (deterministic tie-break: higher fairness, then choice ID)
  let verdictChoice = sc.choices[0];
  let bestCount = -1;
  sc.choices.forEach(c => {
    const cnt = counts[c.id] || 0;
    if (cnt > bestCount || (cnt === bestCount && c.fairness > verdictChoice.fairness)) {
      bestCount = cnt;
      verdictChoice = c;
    }
  });

  const totalVotes = voteList.length;
  const teamFairness = totalVotes > 0 ? verdictChoice.fairness : 100;
  const avgReasonAlign = totalVotes > 0
    ? voteList.reduce((s, v) => s + (v.reasonAligned || 0), 0) / totalVotes
    : 0;
  const reasoningBonus = Math.round(avgReasonAlign * 250);
  const consensusRatio = totalVotes > 0 ? (bestCount / totalVotes) : 0;
  const consensusBonus = (totalVotes > 0 && verdictChoice.fairness >= 300)
    ? Math.round(consensusRatio * 150)
    : Math.round(consensusRatio * 40);
  const teamTotal = Math.min(1000, teamFairness + reasoningBonus + consensusBonus);

  // Award raw points (70% team + 30% individual alignment) to each active player
  activePlayers.forEach(p => {
    const v = f.votes.get(p.id);
    let indivRaw = 100; // participation floor if timed out
    if (v) {
      const choiceScaled = Math.round((v.fairness / 600) * 700);
      const reasonScaled = Math.round((v.reasonAligned || 0) * 300);
      indivRaw = Math.min(1000, choiceScaled + reasonScaled);
    }
    const rawGained = Math.round(teamTotal * 0.70 + indivRaw * 0.30);
    const gained = PracticeMode.awardScore(p, rawGained);
    if (!p.isBot && !p.isHost) {
      sendPlayerPersonal(p, {
        gained,
        isPractice: Boolean(HOST.practiceRound),
        fjRevealSummary: {
          verdictId: verdictChoice.id,
          verdictLabel: verdictChoice.label,
          teamTotal,
          gained,
          isPractice: Boolean(HOST.practiceRound),
          explanation: sc.explanation
        }
      });
    }
  });

  // Build clue holders map for reveal board
  const clueHolders = sc.clues.map(cl => {
    const holders = [];
    activePlayers.forEach(p => {
      const assigned = f.assignedClues.get(p.id);
      if (assigned && assigned.id === cl.id) holders.push(p.name);
    });
    return { id: cl.id, tag: cl.tag, text: cl.text, holders };
  });

  const bestChoice = sc.choices.slice().sort((a, b) => b.fairness - a.fairness)[0];
  f.revealData = {
    verdictId: verdictChoice.id,
    verdictLabel: verdictChoice.label,
    bestChoiceId: bestChoice.id,
    bestChoiceLabel: bestChoice.label,
    teamFairness,
    reasoningBonus,
    consensusBonus,
    teamTotal,
    counts,
    totalVotes,
    explanation: sc.explanation,
    clueHolders
  };

  Sound.playWin();
  MusicEngine.syncForHost();
  renderFairHostBoard();
  if (typeof renderHostRosterRail === 'function') renderHostRosterRail();
  broadcastHostState();
  broadcastLiveFrameNow();
}

function updateFairJudgment(dt) {
  const f = HOST.fair;
  if (!f.active) return;

  if (f.phase === 'deliberate') {
    const prevT = f.timer;
    f.timer = Math.max(0, f.timer - dt);
    const elapsed = f.duration - f.timer;

    // Climax BGM + final 15s tick sound
    if (prevT > FAIR_JUDGMENT_CONFIG.CLIMAX_AT_SEC && f.timer <= FAIR_JUDGMENT_CONFIG.CLIMAX_AT_SEC) {
      Sound.playWarn();
      MusicEngine.syncForHost();
    }
    const secCeil = Math.ceil(f.timer);
    if (secCeil < f.lastTickSec) {
      f.lastTickSec = secCeil;
      if (secCeil <= 15 && secCeil > 0) Sound.tone(620, 0.05, 'triangle', 0.08);
      updateFairTimerUi();
    }

    // Bots cast their votes naturally over the deliberation minute
    HOST.players.forEach(p => {
      if (p.isBot && !p.spectating && !f.votes.has(p.id)) {
        if (elapsed >= (p.botFairVoteAt || 20)) castBotFairVote(p);
      }
    });

    if (f.timer <= 0) finalizeFairDeliberation();
  } else if (f.phase === 'reveal') {
    f.timer = Math.max(0, f.timer - dt);
    updateFairTimerUi();
    if (f.timer <= 0) finishFairJudgmentGame();
  }
}

function finishFairJudgmentGame() {
  const f = HOST.fair;
  const wasPractice = PracticeMode.isActive();
  f.active = false;
  f.phase = 'idle';
  PracticeMode.syncButtons('fair_judgment', false);
  const board = document.getElementById('fairBoard');
  if (board) board.classList.add('hidden');
  if (wasPractice) PracticeMode.end({ completed: true, gameName: 'ตัดสินอย่างเป็นธรรม' });
  MusicEngine.syncForHost();
  broadcastHostState();
  if (wasPractice) return;
  if (PartyDirector.isActive()) {
    PartyDirector.onMinigameCompleted('fair_judgment');
  } else {
    openLeaderboardModal('⚖️ สรุปผลเกมตัดสินอย่างเป็นธรรม!');
  }
}

function stopFairJudgmentGame(silent = false) {
  const wasActive = HOST.fair.active;
  const wasPractice = PracticeMode.isActive();
  HOST.fair.active = false;
  HOST.fair.phase = 'idle';
  HOST.fair.assignedClues.clear();
  HOST.fair.votes.clear();
  HOST.fair.hostClueVisible = false;
  PracticeMode.syncButtons('fair_judgment', false);
  const board = document.getElementById('fairBoard');
  if (board) board.classList.add('hidden');
  if (wasActive && wasPractice) PracticeMode.end({ silent: Boolean(silent) });
  if (!silent && wasActive) broadcastHostState();
}

// Host local player interaction helpers
function toggleHostFairCluePeek() {
  HOST.fair.hostClueVisible = !HOST.fair.hostClueVisible;
  renderFairHostBoard();
}

function selectHostFairChoice(choiceId) {
  const f = HOST.fair;
  if (!f.active || f.phase !== 'deliberate' || f.votes.has(HOST_PLAYER_ID)) return;
  f.hostPickChoice = choiceId;
  renderFairHostBoard();
}

function selectHostFairReason(reasonId) {
  const f = HOST.fair;
  if (!f.active || f.phase !== 'deliberate' || f.votes.has(HOST_PLAYER_ID)) return;
  f.hostPickReason = reasonId;
  renderFairHostBoard();
}

function submitHostFairVote() {
  const hp = HostInputAdapter.getHostPlayer();
  if (!hp) return;
  const f = HOST.fair;
  if (handleFairVote(hp, f.hostPickChoice, f.hostPickReason)) {
    if (typeof showAstralToast === 'function') showAstralToast('⚖️ พิธีกรยืนยันคำตัดสินแล้ว!');
  }
}

function pingHostFairTopic() {
  const hp = HostInputAdapter.getHostPlayer();
  if (hp) handleFairTopicPing(hp);
}

function updateFairTimerUi() {
  const f = HOST.fair;
  const tEl = document.getElementById('fairTimerBadge');
  if (tEl) {
    const sec = Math.max(0, Math.ceil(f.timer));
    tEl.textContent = f.phase === 'reveal' ? `✨ สรุปผลใน ${sec} วิ` : `⏱ เหลือ ${sec} วิ`;
    tEl.classList.toggle('urgent', f.phase === 'deliberate' && sec <= 15);
  }
}

function renderFairHostBoard() {
  const board = document.getElementById('fairBoard');
  if (!board) return;
  const f = HOST.fair;
  const sc = f.scenario;
  if (!f.active || !sc) {
    board.classList.add('hidden');
    return;
  }
  board.classList.remove('hidden');

  const activeCount = Array.from(HOST.players.values()).filter(p => !p.spectating).length;
  const sec = Math.max(0, Math.ceil(f.timer));

  if (f.phase === 'deliberate') {
    const pingsHtml = f.topicPings.length
      ? `<div class="fj-ping-row">💬 หัวข้อที่เพื่อนหยิบมาคุย: ${f.topicPings.map(x => `<span class="fj-ping-chip">${escapeHtml(x.name)}: ${escapeHtml(x.tag)}</span>`).join('')}</div>`
      : '<div class="fj-ping-row muted">🗣️ คุยแลกเปลี่ยนข้อเท็จจริงที่แต่ละคนเห็นบนมือถือให้ครบก่อนตัดสิน!</div>';

    const choicesHtml = sc.choices.map((c, idx) => `
      <div class="fj-choice-card ${HOST.hostProfile.participating && f.hostPickChoice === c.id ? 'host-picked' : ''}" onclick="selectHostFairChoice('${escapeHtml(c.id)}')">
        <span class="fj-choice-key">${idx + 1}</span>
        <span>${escapeHtml(c.label)}</span>
      </div>
    `).join('');

    let hostPlayPanel = '';
    if (HOST.hostProfile.participating && HOST.players.has(HOST_PLAYER_ID)) {
      const myClue = f.assignedClues.get(HOST_PLAYER_ID);
      const myVote = f.votes.get(HOST_PLAYER_ID);
      const clueText = f.hostClueVisible && myClue
        ? `<div class="fj-host-clue-box"><strong>🔍 ข้อมูลเฉพาะพิธีกร (${escapeHtml(myClue.tag)}):</strong> ${escapeHtml(myClue.text)}</div>`
        : '';
      const reasonsHtml = sc.reasons.map(r => `
        <button type="button" class="btn sm ${f.hostPickReason === r.id ? 'active' : ''}" onclick="selectHostFairReason('${escapeHtml(r.id)}')" ${myVote ? 'disabled' : ''}>${escapeHtml(r.label)}</button>
      `).join('');
      hostPlayPanel = `
        <div class="fj-host-panel">
          <div class="fj-host-panel-head">
            <span>👑 มุมตัดสินของพิธีกร ${myVote ? '(✓ ล็อกคำตอบแล้ว)' : '(กดเลข 1–4 หรือคลิกเลือกทางออกด้านบน)'}</span>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <button type="button" class="btn sm cyan" onclick="toggleHostFairCluePeek()">${f.hostClueVisible ? '🙈 ซ่อนข้อมูลพิธีกร' : '👁️ แอบดูข้อมูลพิธีกร'}</button>
              <button type="button" class="btn sm" onclick="pingHostFairTopic()">💬 แชร์หัวข้อ</button>
            </div>
          </div>
          ${clueText}
          <div class="fj-host-reasons">
            <span style="font-size:0.78rem;color:var(--sun-gold);font-weight:700;">เหตุผลหลัก:</span>
            ${reasonsHtml}
            <button type="button" class="btn sm gold" onclick="submitHostFairVote()" ${myVote ? 'disabled' : ''}>${myVote ? '✓ ยืนยันแล้ว' : '⚖️ ยืนยันคำตัดสิน (Enter)'}</button>
          </div>
        </div>
      `;
    }

    board.innerHTML = `
      <div class="fj-card">
        <div class="fj-head">
          <div>
            <div class="modal-eyebrow">FAIR JUDGMENT • ตัดสินอย่างเป็นธรรม</div>
            <h2 class="fj-title">⚖️ ${escapeHtml(sc.title)}</h2>
          </div>
          <div class="fj-head-badges">
            <span class="fj-timer-badge tabular-num ${sec <= 15 ? 'urgent' : ''}" id="fairTimerBadge">⏱ เหลือ ${sec} วิ</span>
            <span class="fj-vote-badge tabular-num">🗳️ ลงมติแล้ว ${f.votes.size} / ${activeCount} คน</span>
          </div>
        </div>
        <div class="fj-summary">${escapeHtml(sc.summary)}</div>
        ${pingsHtml}
        <div class="fj-choices-grid">${choicesHtml}</div>
        ${hostPlayPanel}
      </div>
    `;
  } else if (f.phase === 'reveal' && f.revealData) {
    const rv = f.revealData;
    const cluesHtml = rv.clueHolders.map(cl => `
      <div class="fj-reveal-clue">
        <div class="fj-reveal-clue-head">
          <strong>🔎 ${escapeHtml(cl.tag)}</strong>
          <span class="fj-holder-tag">${cl.holders.length ? 'ผู้ถือข้อมูล: ' + escapeHtml(cl.holders.join(', ')) : 'ข้อมูลเสริมกลาง'}</span>
        </div>
        <div>${escapeHtml(cl.text)}</div>
      </div>
    `).join('');

    const isBest = rv.verdictId === rv.bestChoiceId;
    board.innerHTML = `
      <div class="fj-card fj-reveal">
        <div class="fj-head">
          <div>
            <div class="modal-eyebrow">VERDICT REVEALED • เฉลยข้อเท็จจริงครบทุกด้าน</div>
            <h2 class="fj-title">${isBest ? '🏆 ทีมตัดสินได้อย่างเป็นธรรมยอดเยี่ยม!' : '⚖️ สรุปมติของทีมและข้อเท็จจริงทั้งหมด'}</h2>
          </div>
          <div class="fj-head-badges">
            <span class="fj-timer-badge tabular-num" id="fairTimerBadge">✨ สรุปผลใน ${sec} วิ</span>
            <button type="button" class="btn sm gold" onclick="finishFairJudgmentGame()">⏭ ไปต่อเลย</button>
          </div>
        </div>

        <div class="fj-verdict-box">
          <div class="fj-verdict-line"><strong>มติของทีม (${rv.totalVotes} เสียง):</strong> ${escapeHtml(rv.verdictLabel)}</div>
          <div class="fj-score-strip tabular-num">
            <span class="stat-badge">⚖️ ความเป็นธรรม: ${rv.teamFairness}/600</span>
            <span class="stat-badge">💡 เหตุผลตรงจุด: +${rv.reasoningBonus}/250</span>
            <span class="stat-badge">🤝 ความร่วมมือ: +${rv.consensusBonus}/150</span>
            <span class="stat-badge" style="border-color:var(--sun-gold);color:var(--sun-gold-bright);">${HOST.practiceRound ? "🧪 รอบทดลอง (ไม่เก็บคะแนน)" : ("🌟 คะแนนทีมรวม: " + rv.teamTotal)}</span>
          </div>
          <div class="fj-explain">${escapeHtml(rv.explanation)}</div>
          <div class="fj-formula-note">📊 สูตรคิดคะแนน: <strong>70% คะแนนทีม</strong> (ความเป็นธรรม + เหตุผล + ความร่วมมือ) + <strong>30% คำตัดสินและเหตุผลรายบุคคล</strong> (เลือกถูกและเหตุผลดีได้คะแนนสูงแม้เสียงข้างมากเห็นต่าง)</div>
        </div>

        <div class="fj-reveal-clues-grid">${cluesHtml}</div>
      </div>
    `;
  }
}

GameRegistry.register('fair_judgment', {
  setup() {
    HOST.fair.phase = 'idle';
    const board = document.getElementById('fairBoard');
    if (board) board.classList.add('hidden');
  },
  start(fromParty = false) { startFairJudgmentGame(fromParty); },
  update(dt) { updateFairJudgment(dt); },
  handleInput(p, msg) {
    if (!p || p.spectating) return;
    if (msg.type === 'fj_vote') handleFairVote(p, msg.choiceId, msg.reasonId);
    else if (msg.type === 'fj_ping_topic') handleFairTopicPing(p);
  },
  stop(silent = false) { stopFairJudgmentGame(silent); },
  reset() { stopFairJudgmentGame(true); },
  getScore(p) { return p ? p.score : 0; }
});
