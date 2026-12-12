// ============================================================================
// Module: src/games/trivia.js — "รู้มั้ย?" (Trivia Elimination)
// - 6 Thai categories + All-Categories selector for Host
// - 15 seconds per question, 10 questions per round (3 Easy -> 3 Medium -> 4 Hard)
// - 1-wrong = eliminated; bug-proof zero-survivor & last-survivor resolution
// - Full Host + User + Bot (Easy-Medium) interactive 4-quadrant arena
// ============================================================================

const TRIVIA_QUESTION_SECONDS = 15;
const TRIVIA_REVEAL_SECONDS = 3.4;

const TRIVIA_CATEGORIES = [
  { key: 'all', label: '🎲 รวมทุกหมวด' },
  { key: 'food', label: '🍜 อาหารและของกิน' },
  { key: 'entertainment', label: '🎬 บันเทิงและเพลง' },
  { key: 'travel', label: '🗺️ เที่ยวไทยและโลก' },
  { key: 'science', label: '🔬 วิทย์และไอที' },
  { key: 'sports', label: '🎮 เกมและกีฬา' },
  { key: 'daily', label: '💡 ชีวิตประจำวัน' }
];

const TRIVIA_QUADRANT_X = [0.16, 0.39, 0.61, 0.84];
const TRIVIA_CHOICE_META = [
  { idx: 0, key: 'A', label: 'ก', color: '#ef4444', bg: 'assets/ui/trivia_choice_a.png' },
  { idx: 1, key: 'B', label: 'ข', color: '#3b82f6', bg: 'assets/ui/trivia_choice_b.png' },
  { idx: 2, key: 'C', label: 'ค', color: '#10b981', bg: 'assets/ui/trivia_choice_c.png' },
  { idx: 3, key: 'D', label: 'ง', color: '#f59e0b', bg: 'assets/ui/trivia_choice_d.png' }
];

const TRIVIA_BANK = [
  // --- 1. FOOD ---
  { cat: 'food', diff: 'easy', q: 'ส้มตำไทยดั้งเดิมใช้ผลไม้ชนิดใดเป็นวัตถุดิบหลัก?', c: ['มะม่วงสุก', 'มะละกอดิบ', 'แตงโมอ่อน', 'ฝรั่งสุก'], a: 1 },
  { cat: 'food', diff: 'easy', q: 'ต้มยำกุ้งมีรสชาติเด่นที่สุดคือรสใด?', c: ['เปรี้ยวเผ็ด', 'หวานมัน', 'จืดเค็ม', 'ขมฝาด'], a: 0 },
  { cat: 'food', diff: 'easy', q: 'ขนมไทยชนิดใดที่นิยมกินคู่กับข้าวเหนียวมูนมากที่สุด?', c: ['ทุเรียนทอด', 'มะม่วงสุก', 'แตงไทย', 'สับปะรด'], a: 1 },
  { cat: 'food', diff: 'easy', q: 'กาแฟเอสเปรสโซ่ผสมนมสดและฟองนมหนานุ่มเรียกว่าอะไร?', c: ['อเมริกาโน่', 'คาปูชิโน่', 'มัทฉะ', 'โอเลี้ยง'], a: 1 },
  { cat: 'food', diff: 'medium', q: 'วัตถุดิบใดทำให้แกงเขียวหวานมีสีเขียวตามธรรมชาติ?', c: ['ใบเตยคั้น', 'พริกขี้หนูสีเขียวและใบพริก', 'ชาเขียวผง', 'ผักบุ้งบด'], a: 1 },
  { cat: 'food', diff: 'medium', q: 'ซูชิคำว่า "แซลมอน" ในภาษาญี่ปุ่นนิยมเรียกทับศัพท์ว่าอะไร?', c: ['มากุโระ', 'ซาเกะ / ซามอน', 'อุนางิ', 'เอบิ'], a: 1 },
  { cat: 'food', diff: 'medium', q: 'จังหวัดใดขึ้นชื่อว่าเป็นต้นตำรับ "หมูย่างเมืองตรัง"?', c: ['กระบี่', 'ภูเก็ต', 'ตรัง', 'สงขลา'], a: 2 },
  { cat: 'food', diff: 'medium', q: 'ขนม "ทองหยิบ ทองหยอด ฝอยทอง" ได้รับอิทธิพลมาจากชาติใด?', c: ['ฝรั่งเศส', 'โปรตุเกส', 'อังกฤษ', 'ญี่ปุ่น'], a: 1 },
  { cat: 'food', diff: 'hard', q: 'ชีสชนิดใดที่เป็นต้นตำรับดั้งเดิมของพิซซ่ามาร์เกอริต้าอิตาลี?', c: ['เชดดาร์ชีส', 'มอสซาเรลล่าสด', 'บลูชีส', 'ครีมชีส'], a: 1 },
  { cat: 'food', diff: 'hard', q: 'เครื่องเทศราคาแพงที่สุดในโลกเมื่อเทียบต่อน้ำหนักคือข้อใด?', c: ['วานิลลา', 'หญ้าฝรั่น (แซฟฟรอน)', 'กระวานเขียว', 'กานพลู'], a: 1 },
  { cat: 'food', diff: 'hard', q: 'น้ำปลาแท้ชั้นดีของไทยผลิตจากการหมักปลาชนิดใดเป็นหลัก?', c: ['ปลาทู', 'ปลากะตัก', 'ปลาช่อน', 'ปลาดุก'], a: 1 },
  { cat: 'food', diff: 'hard', q: 'ชื่อ "ข้าวซอย" อาหารขึ้นชื่อภาคเหนือ เดิมได้รับอิทธิพลจากกลุ่มใด?', c: ['จีนฮ่อ (ยูนนาน)', 'มองโกล', 'เกาหลีโบราณ', 'รัสเซีย'], a: 0 },

  // --- 2. ENTERTAINMENT ---
  { cat: 'entertainment', diff: 'easy', q: 'ตัวการ์ตูนแมวสีฟ้าที่มีกระเป๋าวิเศษหน้าท้องคือใคร?', c: ['ปิกาจู', 'โดราเอมอน', 'ชินจัง', 'โคนัน'], a: 1 },
  { cat: 'entertainment', diff: 'easy', q: 'เพลง "ทรงอย่างแบด" เป็นเพลงดังของวงดนตรีใด?', c: ['Paper Planes', 'Bodyslam', 'Potato', 'Three Man Down'], a: 0 },
  { cat: 'entertainment', diff: 'easy', q: 'ภาพยนตร์ไทยเรื่องใดทำรายได้สูงสุดตลอดกาลจากตำนานแม่นาค?', c: ['พี่มาก..พระโขนง', 'สัปเหร่อ', 'ธี่หยด', 'หลานม่า'], a: 0 },
  { cat: 'entertainment', diff: 'easy', q: 'ซูเปอร์ฮีโร่คนใดสวมชุดเกราะสีแดงทองและชื่อจริงคือ โทนี่ สตาร์ค?', c: ['ธอร์', 'ไอรอนแมน', 'แบทแมน', 'สไปเดอร์แมน'], a: 1 },
  { cat: 'entertainment', diff: 'medium', q: 'วงเกิร์ลกรุ๊ปเกาหลีที่มีสมาชิกชาวไทย "ลิซ่า" คือวงใด?', c: ['TWICE', 'BLACKPINK', 'IVE', 'NewJeans'], a: 1 },
  { cat: 'entertainment', diff: 'medium', q: 'ในเรื่องแฮร์รี่ พอตเตอร์ บ้านใดมีสัญลักษณ์เป็นสิงโต?', c: ['สลิธีริน', 'เรเวนคลอ', 'กริฟฟินดอร์', 'ฮัฟเฟิลพัฟ'], a: 2 },
  { cat: 'entertainment', diff: 'medium', q: 'อนิเมะเรื่อง "วันพีซ" พระเอกชื่อ ลูฟี่ กินผลปีศาจชนิดใด?', c: ['ผลไฟ', 'ผลยางยืด', 'ผลน้ำแข็ง', 'ผลสายฟ้า'], a: 1 },
  { cat: 'entertainment', diff: 'medium', q: 'เครื่องดนตรีสากลใดมีคีย์สีขาวและสีดำมาตรฐาน 88 คีย์?', c: ['ไวโอลิน', 'เปียโน', 'กีตาร์ไฟฟ้า', 'แซกโซโฟน'], a: 1 },
  { cat: 'entertainment', diff: 'hard', q: 'ภาพยนตร์จากเกาหลีใต้เรื่องแรกที่คว้ารางวัลออสการ์ภาพยนตร์ยอดเยี่ยมคือ?', c: ['Train to Busan', 'Parasite', 'Oldboy', 'Minari'], a: 1 },
  { cat: 'entertainment', diff: 'hard', q: 'สตูดิโอแอนิเมชันญี่ปุ่นผู้สร้างเรื่อง Spirited Away และ Totoro คือ?', c: ['Toei Animation', 'Studio Ghibli', 'MAPPA', 'Kyoto Animation'], a: 1 },
  { cat: 'entertainment', diff: 'hard', q: 'คีตกวีชื่อดังคนใดประพันธ์ซิมโฟนีหมายเลข 9 ขณะที่หูหนวกเกือบสนิท?', c: ['โมสาร์ท', 'เบโธเฟน', 'บาค', 'โชแปง'], a: 1 },
  { cat: 'entertainment', diff: 'hard', q: 'ในภาพยนตร์ไทย "ฉลาดเกมส์โกง" ตัวเอกใช้วิธีส่งคำตอบข้อสอบ STIC ผ่านอะไร?', c: ['รหัสมอร์สเคาะโต๊ะ', 'ลายแทงบนยางลบและบาร์โค้ดดินสอ', 'หูฟังบลูทูธ', 'แอปแชทลับ'], a: 1 },

  // --- 3. TRAVEL ---
  { cat: 'travel', diff: 'easy', q: 'ประเทศไทยมีทั้งหมดกี่จังหวัด (รวมกรุงเทพมหานคร)?', c: ['75 จังหวัด', '76 จังหวัด', '77 จังหวัด', '78 จังหวัด'], a: 2 },
  { cat: 'travel', diff: 'easy', q: 'ยอดดอยที่สูงที่สุดในประเทศไทยคือดอยใด?', c: ['ดอยสุเทพ', 'ดอยอินทนนท์', 'ดอยอ่างขาง', 'ภูทับเบิก'], a: 1 },
  { cat: 'travel', diff: 'easy', q: 'หอไอเฟลตั้งอยู่ในเมืองหลวงของประเทศใด?', c: ['อิตาลี', 'ฝรั่งเศส', 'สเปน', 'เยอรมนี'], a: 1 },
  { cat: 'travel', diff: 'easy', q: 'ภูเขาไฟฟูจิเป็นสัญลักษณ์สำคัญของประเทศใด?', c: ['เกาหลีใต้', 'ญี่ปุ่น', 'จีน', 'อินโดนีเซีย'], a: 1 },
  { cat: 'travel', diff: 'medium', q: 'จังหวัดใดมีพื้นที่ใหญ่ที่สุดในประเทศไทย?', c: ['เชียงใหม่', 'นครราชสีมา', 'กาญจนบุรี', 'ตาก'], a: 1 },
  { cat: 'travel', diff: 'medium', q: 'เกาะที่ใหญ่ที่สุดในประเทศไทยคือเกาะใด?', c: ['เกาะสมุย', 'เกาะช้าง', 'เกาะภูเก็ต', 'เกาะลันตา'], a: 2 },
  { cat: 'travel', diff: 'medium', q: 'อุทยานประวัติศาสตร์สุโขทัยเป็นราชธานีแห่งแรกของไทยในสมัยพ่อขุนท่านใด?', c: ['พ่อขุนศรีอินทราทิตย์', 'พระเจ้าอู่ทอง', 'พระเจ้าตากสิน', 'พระนเรศวร'], a: 0 },
  { cat: 'travel', diff: 'medium', q: 'อ่าวนางและหาดไร่เลย์อยู่ในจังหวัดใดของภาคใต้?', c: ['พังงา', 'กระบี่', 'สุราษฎร์ธานี', 'ชุมพร'], a: 1 },
  { cat: 'travel', diff: 'hard', q: 'เมืองหลวงของประเทศออสเตรเลียคือเมืองใด?', c: ['ซิดนีย์', 'เมลเบิร์น', 'แคนเบอร์รา', 'เพิร์ท'], a: 2 },
  { cat: 'travel', diff: 'hard', q: 'จังหวัดใดในประเทศไทยที่มีพื้นที่เล็กที่สุด?', c: ['สิงห์บุรี', 'สมุทรสงคราม', 'นนทบุรี', 'ภูเก็ต'], a: 1 },
  { cat: 'travel', diff: 'hard', q: 'แม่น้ำสายใดที่ไหลผ่านใจกลางกรุงลอนดอน ประเทศอังกฤษ?', c: ['แม่น้ำแซน', 'แม่น้ำเทมส์', 'แม่น้ำดานูบ', 'แม่น้ำไรน์'], a: 1 },
  { cat: 'travel', diff: 'hard', q: 'ประเทศใดมีพรมแดนติดกับประเทศไทยยาวที่สุด?', c: ['ลาว', 'เมียนมา', 'กัมพูชา', 'มาเลเซีย'], a: 1 },

  // --- 4. SCIENCE & IT ---
  { cat: 'science', diff: 'easy', q: 'ดาวเคราะห์ดวงใดที่อยู่ใกล้ดวงอาทิตย์มากที่สุด?', c: ['ดาวศุกร์', 'ดาวพุธ', 'โลก', 'ดาวอังคาร'], a: 1 },
  { cat: 'science', diff: 'easy', q: 'น้ำบริสุทธิ์เดือดที่อุณหภูมิกี่องศาเซลเซียสที่ความดันปกติ?', c: ['80 °C', '90 °C', '100 °C', '120 °C'], a: 2 },
  { cat: 'science', diff: 'easy', q: 'สัญลักษณ์ทางเคมีของ "น้ำ" คือข้อใด?', c: ['CO2', 'H2O', 'O2', 'NaCl'], a: 1 },
  { cat: 'science', diff: 'easy', q: 'อวัยวะใดในร่างกายมนุษย์ทำหน้าที่สูบฉีดเลือด?', c: ['ปอด', 'ตับ', 'หัวใจ', 'ไต'], a: 2 },
  { cat: 'science', diff: 'medium', q: 'แก๊สชนิดใดมีปริมาณมากที่สุดในชั้นบรรยากาศโลก?', c: ['ออกซิเจน', 'ไนโตรเจน', 'คาร์บอนไดออกไซด์', 'ฮีเลียม'], a: 1 },
  { cat: 'science', diff: 'medium', q: '1 กิโลไบต์ (KB) ในระบบเลขฐานสองของคอมพิวเตอร์เท่ากับกี่ไบต์?', c: ['512 ไบต์', '1,000 ไบต์', '1,024 ไบต์', '2,048 ไบต์'], a: 2 },
  { cat: 'science', diff: 'medium', q: 'ดาวเคราะห์ดวงใดในระบบสุริยะที่มีขนาดใหญ่ที่สุด?', c: ['ดาวเสาร์', 'ดาวพฤหัสบดี', 'ดาวยูเรนัส', 'ดาวเนปจูน'], a: 1 },
  { cat: 'science', diff: 'medium', q: 'สัตว์เลี้ยงลูกด้วยนมชนิดใดที่สามารถบินได้จริง?', c: ['กระรอกบิน', 'ค้างคาว', 'นกเพนกวิน', 'ปลากระเบน'], a: 1 },
  { cat: 'science', diff: 'hard', q: 'ธาตุใดในตารางธาตุที่มีสัญลักษณ์ว่า "Au"?', c: ['เงิน', 'ทองคำ', 'อะลูมิเนียม', 'ทองแดง'], a: 1 },
  { cat: 'science', diff: 'hard', q: 'แสงจากดวงอาทิตย์ใช้เวลาเดินทางมาถึงโลกประมาณกี่นาที?', c: ['ประมาณ 1 นาที', 'ประมาณ 8 นาที', 'ประมาณ 30 นาที', 'ประมาณ 1 ชั่วโมง'], a: 1 },
  { cat: 'science', diff: 'hard', q: 'HTTP Status Code "404" บนเว็บไซต์หมายถึงข้อใด?', c: ['เซิร์ฟเวอร์ล่ม', 'ไม่พบหน้าที่ร้องขอ', 'เชื่อมต่อสำเร็จ', 'ไม่มีสิทธิ์เข้าถึง'], a: 1 },
  { cat: 'science', diff: 'hard', q: 'กรุ๊ปเลือดใดที่สามารถรับเลือดจากทุกกรุ๊ปในระบบ ABO ได้ (ผู้รับสากล)?', c: ['กรุ๊ป O', 'กรุ๊ป A', 'กรุ๊ป B', 'กรุ๊ป AB'], a: 3 },

  // --- 5. GAMES & SPORTS ---
  { cat: 'sports', diff: 'easy', q: 'กีฬาฟุตบอลในสนามมาตรฐานลงเล่นได้ฝั่งละกี่คน (รวมผู้รักษาประตู)?', c: ['9 คน', '10 คน', '11 คน', '12 คน'], a: 2 },
  { cat: 'sports', diff: 'easy', q: 'ในเกม ROV / MOBA ทั่วไปมีผู้เล่นฝั่งละกี่คน?', c: ['3 คน', '4 คน', '5 คน', '6 คน'], a: 2 },
  { cat: 'sports', diff: 'easy', q: 'กีฬาแบดมินตันแข่งขันกันกี่แต้มจึงจะชนะใน 1 เกม (กรณีไม่ดิวส์)?', c: ['15 แต้ม', '21 แต้ม', '25 แต้ม', '30 แต้ม'], a: 1 },
  { cat: 'sports', diff: 'easy', q: 'ตัวละครช่างประปาใส่หมวกแดงในเกมของ Nintendo ชื่อว่าอะไร?', c: ['โซนิค', 'มาริโอ้', 'เคอร์บี้', 'ลิงก์'], a: 1 },
  { cat: 'sports', diff: 'medium', q: 'กีฬาโอลิมปิกฤดูร้อนจัดขึ้นทุกๆ กี่ปี?', c: ['2 ปี', '3 ปี', '4 ปี', '5 ปี'], a: 2 },
  { cat: 'sports', diff: 'medium', q: 'ลูกบาสเกตบอลที่ชู้ตลงห่วงจากนอกเส้นโค้งไกลจะได้กี่คะแนน?', c: ['1 คะแนน', '2 คะแนน', '3 คะแนน', '4 คะแนน'], a: 2 },
  { cat: 'sports', diff: 'medium', q: 'นักเทควันโดหญิงไทยคนแรกที่คว้าเหรียญทองโอลิมปิก 2 สมัยติดคือใคร?', c: ['น้องเมย์ รัชนก', 'น้องเทนนิส พาณิภัค', 'น้องบิว ภูริพล', 'น้องวิว กุลวุฒิ'], a: 1 },
  { cat: 'sports', diff: 'medium', q: 'ในเกม Minecraft บล็อกที่แข็งแกร่งที่สุดจนขุดไม่ได้ในโหมดเอาชีวิตรอดคือ?', c: ['ออบซิเดียน', 'เบดร็อก (Bedrock)', 'เพชร', 'เนเธอร์ไรต์'], a: 1 },
  { cat: 'sports', diff: 'hard', q: 'ในกีฬาวอลเลย์บอล หากเสมอกัน 2-2 เซต เซตตัดสินที่ 5 แข่งกันกี่แต้ม?', c: ['11 แต้ม', '15 แต้ม', '21 แต้ม', '25 แต้ม'], a: 1 },
  { cat: 'sports', diff: 'hard', q: 'ประเทศใดคว้าแชมป์ฟุตบอลโลก (FIFA World Cup) มากสมัยที่สุด?', c: ['เยอรมนี', 'อิตาลี', 'บราซิล', 'อาร์เจนตินา'], a: 2 },
  { cat: 'sports', diff: 'hard', q: 'ในเกมหมากรุกสากล ตัวหมากใดเดินเป็นรูปตัว L และกระโดดข้ามตัวอื่นได้?', c: ['เรือ (Rook)', 'ม้า (Knight)', 'โคน (Bishop)', 'ควีน (Queen)'], a: 1 },
  { cat: 'sports', diff: 'hard', q: 'การแข่งขัน "มาราธอน" มาตรฐานสากลมีระยะทางประมาณกี่กิโลเมตร?', c: ['21.1 กม.', '32.5 กม.', '42.195 กม.', '50.0 กม.'], a: 2 },

  // --- 6. DAILY LIFE ---
  { cat: 'daily', diff: 'easy', q: 'ไฟจราจรสีใดหมายถึงให้ผู้ขับขี่เตรียมหยุดรถ?', c: ['สีเขียว', 'สีเหลือง', 'สีแดง', 'สีน้ำเงิน'], a: 1 },
  { cat: 'daily', diff: 'easy', q: 'ธนบัตรไทยใบละ 1,000 บาทในปัจจุบันมีโทนสีหลักคือสีใด?', c: ['สีเขียว', 'สีฟ้า', 'สีม่วง', 'สีน้ำตาลเทา'], a: 3 },
  { cat: 'daily', diff: 'easy', q: 'วันสงกรานต์ตรงกับวันที่เท่าไรของทุกปี?', c: ['1 มกราคม', '13 เมษายน', '1 พฤษภาคม', '12 สิงหาคม'], a: 1 },
  { cat: 'daily', diff: 'easy', q: 'เดือนกุมภาพันธ์ในปีอธิกสุรทิน (Leap Year) มีกี่วัน?', c: ['28 วัน', '29 วัน', '30 วัน', '31 วัน'], a: 1 },
  { cat: 'daily', diff: 'medium', q: 'เบอร์โทรสายด่วนแจ้งเหตุด่วนเหตุร้ายของตำรวจไทยคือเลขใด?', c: ['1669', '191', '199', '1193'], a: 1 },
  { cat: 'daily', diff: 'medium', q: 'แม่สีของแสง (RGB) ประกอบด้วยสีใดบ้าง?', c: ['แดง เหลือง น้ำเงิน', 'แดง เขียว น้ำเงิน', 'ฟ้า ม่วง เหลือง', 'ขาว ดำ เทา'], a: 1 },
  { cat: 'daily', diff: 'medium', q: '1 ศตวรรษ เท่ากับกี่ปี?', c: ['10 ปี', '50 ปี', '100 ปี', '1,000 ปี'], a: 2 },
  { cat: 'daily', diff: 'medium', q: 'ทิศตรงข้ามกับ "ทิศตะวันออกเฉียงเหนือ" คือทิศใด?', c: ['ทิศตะวันตกเฉียงเหนือ', 'ทิศตะวันตกเฉียงใต้', 'ทิศตะวันออกเฉียงใต้', 'ทิศใต้'], a: 1 },
  { cat: 'daily', diff: 'hard', q: 'คำว่า "สยาม" เปลี่ยนชื่อประเทศเป็น "ประเทศไทย" อย่างเป็นทางการในปี พ.ศ. ใด?', c: ['พ.ศ. 2475', 'พ.ศ. 2482', 'พ.ศ. 2490', 'พ.ศ. 2500'], a: 1 },
  { cat: 'daily', diff: 'hard', q: 'หมายเลขสายด่วนเจ็บป่วยฉุกเฉินแห่งชาติของไทยคือเบอร์ใด?', c: ['1669', '1155', '1543', '1677'], a: 0 },
  { cat: 'daily', diff: 'hard', q: 'หน่วยวัด "1 ไร่" ของไทยมีพื้นที่เท่ากับกี่ตารางวา?', c: ['100 ตารางวา', '200 ตารางวา', '400 ตารางวา', '1,600 ตารางวา'], a: 2 },
  { cat: 'daily', diff: 'hard', q: 'พยัญชนะไทยมีทั้งหมด 44 ตัว แบ่งออกเป็นอักษรสูงกี่ตัว?', c: ['9 ตัว', '11 ตัว', '14 ตัว', '24 ตัว'], a: 1 }
];

function shuffleTriviaList(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = a[i]; a[i] = a[j]; a[j] = tmp;
  }
  return a;
}

function buildTriviaDeck(catKey, isPractice) {
  const pool = (!catKey || catKey === 'all')
    ? TRIVIA_BANK
    : TRIVIA_BANK.filter(q => q.cat === catKey);

  const easyPool = shuffleTriviaList(pool.filter(q => q.diff === 'easy'));
  const medPool  = shuffleTriviaList(pool.filter(q => q.diff === 'medium'));
  const hardPool = shuffleTriviaList(pool.filter(q => q.diff === 'hard'));

  const wantE = isPractice ? 2 : 3;
  const wantM = isPractice ? 2 : 3;
  const wantH = isPractice ? 1 : 4;

  const picked = [
    ...easyPool.slice(0, wantE),
    ...medPool.slice(0, wantM),
    ...hardPool.slice(0, wantH)
  ];

  return picked.map((item, idx) => {
    const order = shuffleTriviaList([0, 1, 2, 3]);
    const choices = order.map(origIdx => item.c[origIdx]);
    const answerIdx = order.indexOf(item.a);
    return { num: idx + 1, cat: item.cat, diff: item.diff, q: item.q, choices, answerIdx };
  });
}

function layoutTriviaPlayers(resetChoice = false) {
  const arr = Array.from(HOST.players.values());
  const total = Math.max(1, arr.length);
  arr.forEach((p, i) => {
    if (resetChoice) {
      p.triviaChoice = -1;
      p.triviaPickAt = 0;
      p.triviaBotDelay = 1.6 + Math.random() * 6.5;
    }
    if (!p.alive) return;
    if (p.triviaChoice >= 0 && p.triviaChoice <= 3) {
      const baseX = TRIVIA_QUADRANT_X[p.triviaChoice];
      const jitterX = ((i % 5) - 2) * 0.026;
      const jitterY = 0.67 + (Math.floor(i / 5) % 3) * 0.072;
      p.botTargetX = Math.max(0.06, Math.min(0.94, baseX + jitterX));
      p.botTargetY = Math.max(0.65, Math.min(0.88, jitterY));
    } else {
      const col = i % Math.min(8, total);
      const row = Math.floor(i / 8);
      p.botTargetX = 0.14 + (col / Math.max(1, Math.min(8, total) - 1)) * 0.72;
      p.botTargetY = 0.76 + (row % 2) * 0.06;
      if (resetChoice) { p.x = p.botTargetX; p.y = p.botTargetY; }
    }
  });
}

function getTriviaDiffLabel(diff) {
  if (diff === 'easy') return '🟢 ง่าย';
  if (diff === 'medium') return '🟡 ปานกลาง';
  return '🔴 ยาก';
}

function getTriviaCatLabel(catKey) {
  const found = TRIVIA_CATEGORIES.find(x => x.key === catKey);
  return found ? found.label : '🎲 รวมทุกหมวด';
}

function renderHostTriviaBoard() {
  const board = document.getElementById('triviaBoard');
  if (!board) return;
  const tr = HOST.trivia;
  if (HOST.mode !== 'trivia' || !tr || !tr.active) {
    board.classList.add('hidden');
    return;
  }
  const qObj = tr.deck[tr.qIndex];
  if (!qObj) {
    board.classList.add('hidden');
    return;
  }

  const aliveList = Array.from(HOST.players.values()).filter(p => !p.spectating && p.alive);
  const counts = [0, 0, 0, 0];
  aliveList.forEach(p => { if (p.triviaChoice >= 0 && p.triviaChoice <= 3) counts[p.triviaChoice]++; });

  const hp = (typeof HostInputAdapter !== 'undefined') ? HostInputAdapter.getHostPlayer() : null;
  const hostChoice = (hp && hp.alive) ? hp.triviaChoice : -1;
  const hostCanAnswer = Boolean(hp && hp.alive && !hp.spectating && tr.phase === 'question');

  const isReveal = tr.phase === 'reveal';
  const secLeft = Math.max(0, Math.ceil(tr.timer));
  const pct = isReveal ? 0 : Math.max(0, Math.min(100, (tr.timer / TRIVIA_QUESTION_SECONDS) * 100));

  const statusLine = isReveal
    ? (tr.revealMsg || '✨ เฉลยคำตอบแล้ว!')
    : `เหลือเวลา ${secLeft} วิ • ผู้รอดชีวิต ${aliveList.length} คน`;

  const choicesHtml = qObj.choices.map((txt, idx) => {
    const meta = TRIVIA_CHOICE_META[idx];
    const isCorrect = isReveal && idx === qObj.answerIdx;
    const isWrong = isReveal && idx !== qObj.answerIdx;
    const isPicked = hostChoice === idx;
    const cls = [
      'trivia-choice-card',
      'tc-' + meta.key.toLowerCase(),
      isPicked ? 'picked' : '',
      isCorrect ? 'is-correct' : '',
      isWrong ? 'is-wrong' : ''
    ].filter(Boolean).join(' ');
    return `
      <button type="button" class="${cls}" ${hostCanAnswer ? `onclick="pickHostTriviaChoice(${idx})"` : 'disabled'}>
        <span class="tc-badge">${meta.key}</span>
        <span class="tc-text">${escapeHtml(txt)}</span>
        <span class="tc-count tabular-num">${counts[idx]} คน</span>
      </button>
    `;
  }).join('');

  board.innerHTML = `
    <div class="trivia-scroll-head">
      <div class="trivia-meta-row">
        <span class="trivia-pill">❓ รู้มั้ย? ข้อ ${tr.qIndex + 1}/${tr.deck.length}</span>
        <span class="trivia-pill diff-${qObj.diff}">${getTriviaDiffLabel(qObj.diff)}</span>
        <span class="trivia-pill cat">${escapeHtml(getTriviaCatLabel(qObj.cat))}</span>
        <span class="trivia-pill timer tabular-num ${secLeft <= 4 && !isReveal ? 'urgent' : ''}">${isReveal ? '✨ เฉลย' : ('⏱ ' + secLeft + ' วิ')}</span>
      </div>
      <div class="trivia-q-text">${escapeHtml(qObj.q)}</div>
      <div class="trivia-timer-bar"><div class="trivia-timer-fill" style="width:${pct}%"></div></div>
      <div class="trivia-status-line">${escapeHtml(statusLine)}</div>
    </div>
    <div class="trivia-choices-grid">${choicesHtml}</div>
  `;
  board.classList.remove('hidden');
}

function pickHostTriviaChoice(choiceIdx) {
  if (typeof HostInputAdapter !== 'undefined') {
    HostInputAdapter.dispatch({ type: 'trivia_answer', choiceIdx: Number(choiceIdx) });
  }
}

function startTriviaGame(fromParty = false, practice = false) {
  if (HOST.mode !== 'trivia') switchMode('trivia', fromParty);
  if (practice && !PracticeMode.canStartPractice()) return;
  if (practice) PracticeMode.begin('trivia');
  else PracticeMode.end({ silent: true });

  const catEl = document.getElementById('triviaCategorySelect');
  const category = (fromParty || !catEl) ? 'all' : (catEl.value || 'all');

  if (HOST.players.size === 0) {
    RoomService.ensureHostPlayer();
    if (HOST.players.size === 0) addBots(6);
  }
  const deck = buildTriviaDeck(category, Boolean(practice));
  if (!deck.length) return;

  const tr = HOST.trivia;
  tr.active = true;
  tr.category = category;
  tr.deck = deck;
  tr.qIndex = 0;
  tr.phase = 'question';
  tr.timer = TRIVIA_QUESTION_SECONDS;
  tr.revealMsg = '';
  tr.endReason = '';
  tr.startedCount = 0;

  HOST.players.forEach(p => {
    p.spectating = false;
    p.alive = true;
    p.finished = false;
    p.pose = 'idle';
    p.fallingTimer = 0;
    p.flyAngle = 0;
    p.stunTimer = 0;
    p.triviaSurvived = 0;
    p.triviaRoundScore = 0;
    p.triviaChoice = -1;
    p.triviaPickAt = 0;
    tr.startedCount++;
  });

  if (!fromParty) HOST.manualRoundId = 'man_trivia_' + Date.now();
  layoutTriviaPlayers(true);

  PracticeMode.syncButtons('trivia', true);
  renderHostTriviaBoard();
  broadcastHostState();
  broadcastLiveFrameNow();
  if (typeof MusicEngine !== 'undefined') MusicEngine.syncForHost();
  setHostLog(`${practice ? '🧪 ทดลอง ' : ''}❓ รู้มั้ย? (${getTriviaCatLabel(category)}) — ${deck.length} ข้อ ข้อละ ${TRIVIA_QUESTION_SECONDS} วิ!`);
  Sound.playWarn();
}

function resolveTriviaQuestion() {
  const tr = HOST.trivia;
  const qObj = tr.deck[tr.qIndex];
  if (!qObj) { finishTriviaGame(); return; }

  const diffMult = qObj.diff === 'hard' ? 1.5 : (qObj.diff === 'medium' ? 1.25 : 1.0);
  let correctCount = 0;
  let wrongCount = 0;
  let aliveAfter = 0;
  let lastSurvivor = null;

  HOST.players.forEach(p => {
    if (p.spectating || !p.alive) return;
    if (p.triviaChoice === qObj.answerIdx) {
      correctCount++;
      aliveAfter++;
      lastSurvivor = p;
      p.triviaSurvived = (p.triviaSurvived || 0) + 1;
      const speedBonus = Math.max(0, Math.min(90, Math.round((p.triviaPickAt || 0) * 6)));
      const rawPts = Math.round((120 + speedBonus) * diffMult);
      const pts = PracticeMode.awardScore(p, rawPts);
      p.triviaRoundScore = (p.triviaRoundScore || 0) + pts;
      p.pose = 'cheer';
      p.poseTimer = 2.6;
      p.jumpV = 0.36;
      spawnParticles(p.x, p.y - 0.05, '#22c55e', 14);
      spawnPopup(p.x, p.y - 0.09, HOST.practiceRound ? '🧪 ถูกต้อง!' : `✓ +${pts}`, '#4ade80');
      if (!p.isBot && !p.isHost) sendPlayerPersonal(p, { triviaResult: 'correct', gained: pts, alive: true, isPractice: Boolean(HOST.practiceRound) });
    } else {
      wrongCount++;
      p.alive = false;
      p.pose = 'sad';
      p.poseTimer = 2.8;
      p.fallingTimer = 1.6;
      p.flyAngle = (Math.random() - 0.5) * 1.6;
      spawnParticles(p.x, p.y - 0.04, '#ef4444', 16);
      spawnPopup(p.x, p.y - 0.09, p.triviaChoice < 0 ? '⏰ ไม่ทันตอบ!' : '💥 ตกรอบ!', '#f87171');
      if (!p.isBot && !p.isHost) sendPlayerPersonal(p, { triviaResult: 'wrong', gained: 0, alive: false, isPractice: Boolean(HOST.practiceRound) });
    }
  });

  const correctLetter = TRIVIA_CHOICE_META[qObj.answerIdx].key;
  const correctText = qObj.choices[qObj.answerIdx];

  if (aliveAfter === 0) {
    tr.endReason = 'all_eliminated';
    tr.revealMsg = `💥 ตอบผิดยกห้อง! เฉลย: ${correctLetter}) ${correctText} — จบรอบทันที`;
    Sound.playBlast();
  } else if (tr.startedCount >= 2 && aliveAfter === 1 && lastSurvivor) {
    tr.endReason = 'last_survivor';
    const crownPts = PracticeMode.awardScore(lastSurvivor, 250);
    lastSurvivor.triviaRoundScore = (lastSurvivor.triviaRoundScore || 0) + crownPts;
    tr.revealMsg = `👑 ผู้รอดชีวิตคนสุดท้าย: ${lastSurvivor.name}! เฉลย: ${correctLetter}) ${correctText}`;
    spawnPopup(lastSurvivor.x, lastSurvivor.y - 0.14, HOST.practiceRound ? '👑 ชนะรอบซ้อม!' : `👑 +${crownPts}`, '#fde047');
    if (!lastSurvivor.isBot && !lastSurvivor.isHost) sendPlayerPersonal(lastSurvivor, { triviaResult: 'winner', gained: crownPts, alive: true, finished: true });
    Sound.playWin();
  } else if (tr.qIndex >= tr.deck.length - 1) {
    tr.endReason = 'completed_all';
    tr.revealMsg = `🏆 จบครบ ${tr.deck.length} ข้อ! ผู้รอดชีวิต ${aliveAfter} คน • เฉลย: ${correctLetter}) ${correctText}`;
    Sound.playWin();
  } else {
    tr.endReason = '';
    tr.revealMsg = `✨ เฉลย: ${correctLetter}) ${correctText} • รอด ${correctCount} / ตกรอบ ${wrongCount}`;
    if (correctCount > 0) Sound.playPerfect(); else Sound.playMiss();
  }

  tr.phase = 'reveal';
  tr.timer = TRIVIA_REVEAL_SECONDS;
  renderHostTriviaBoard();
  broadcastHostState();
  broadcastLiveFrameNow();
  if (typeof renderHostRosterRail === 'function') renderHostRosterRail();
}

function finishTriviaGame() {
  const tr = HOST.trivia;
  if (!tr.active) return;
  const wasPractice = PracticeMode.isActive();
  tr.active = false;
  tr.phase = 'idle';
  PracticeMode.syncButtons('trivia', false);

  const board = document.getElementById('triviaBoard');
  if (board) board.classList.add('hidden');

  if (wasPractice) {
    PracticeMode.end({ completed: true, gameName: 'รู้มั้ย?' });
  } else if (tr.endReason === 'all_eliminated') {
    setHostLog('💥 จบเกม รู้มั้ย? — ตอบผิดยกห้อง ไม่มีผู้รอดชีวิต จัดอันดับจากจำนวนข้อที่รอดมาได้!');
    if (typeof showAstralToast === 'function') showAstralToast('💥 ตอบผิดยกห้อง! จบรอบและจัดอันดับตามจำนวนข้อที่รอด', 4200);
  } else {
    setHostLog('🏆 จบเกม รู้มั้ย? เรียบร้อยแล้ว!');
  }

  broadcastHostState();
  broadcastLiveFrameNow();
  if (typeof MusicEngine !== 'undefined') MusicEngine.syncForHost();
  if (PartyDirector.isActive()) PartyDirector.onMinigameCompleted('trivia');
  else if (!wasPractice && typeof openLeaderboardModal === 'function') openLeaderboardModal('❓ สรุปผลเกม รู้มั้ย?');
}

function stopTriviaGame(silent = false) {
  const tr = HOST.trivia;
  const wasActive = Boolean(tr && tr.active);
  const wasPractice = PracticeMode.isActive();
  if (tr) {
    tr.active = false;
    tr.phase = 'idle';
  }
  const board = document.getElementById('triviaBoard');
  if (board) board.classList.add('hidden');
  PracticeMode.syncButtons('trivia', false);
  if (wasActive && wasPractice) PracticeMode.end({ silent: Boolean(silent) });
  if (!silent) {
    broadcastHostState();
    broadcastLiveFrameNow();
  }
}

function updateTriviaMode(dt) {
  const tr = HOST.trivia;
  if (!tr || !tr.active) return;

  const qObj = tr.deck[tr.qIndex];
  HOST.players.forEach(p => {
    if (p.spectating) return;
    if (!p.alive) {
      if (p.fallingTimer > 0) {
        p.fallingTimer = Math.max(0, p.fallingTimer - dt);
        p.y = Math.min(1.18, p.y + dt * 0.45);
      }
      return;
    }

    if (p.isBot && tr.phase === 'question' && qObj) {
      p.triviaBotDelay = (p.triviaBotDelay || 0) - dt;
      if (p.triviaBotDelay <= 0 && p.triviaChoice < 0) {
        const bp = getBotProfile(p);
        let acc = 0.65;
        if (qObj.diff === 'easy') acc = bp.key === 'easy' ? 0.72 : 0.88;
        else if (qObj.diff === 'medium') acc = bp.key === 'easy' ? 0.48 : 0.68;
        else acc = bp.key === 'easy' ? 0.28 : 0.46;

        let pick = qObj.answerIdx;
        if (Math.random() > acc) {
          const wrongs = [0, 1, 2, 3].filter(i => i !== qObj.answerIdx);
          pick = wrongs[Math.floor(Math.random() * wrongs.length)];
        }
        p.triviaChoice = pick;
        p.triviaPickAt = tr.timer;
        layoutTriviaPlayers(false);
        if (Math.random() < 0.22 && typeof BotDialogueEngine !== 'undefined') {
          BotDialogueEngine.triggerRaceEvent('trivia', p);
        }
      }
    }

    const tx = typeof p.botTargetX === 'number' ? p.botTargetX : p.x;
    const ty = typeof p.botTargetY === 'number' ? p.botTargetY : p.y;
    const dx = tx - p.x, dy = ty - p.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 0.012) {
      const spd = 0.44;
      p.vx = (dx / dist) * spd;
      p.vy = (dy / dist) * spd;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (Math.abs(p.vx) > 0.04) p.facing = p.vx > 0 ? 1 : -1;
      p.animPhase += dt * 13;
    } else {
      p.vx = 0; p.vy = 0;
    }
  });

  tr.timer -= dt;
  if (tr.phase === 'question') {
    if (Math.floor((tr.timer + dt) * 4) !== Math.floor(tr.timer * 4)) {
      renderHostTriviaBoard();
    }
    if (tr.timer <= 0) {
      tr.timer = 0;
      resolveTriviaQuestion();
    }
  } else if (tr.phase === 'reveal') {
    if (tr.timer <= 0) {
      if (tr.endReason) {
        finishTriviaGame();
      } else {
        tr.qIndex++;
        if (typeof MusicEngine !== 'undefined') MusicEngine.syncForHost();
        if (tr.qIndex >= tr.deck.length) {
          finishTriviaGame();
        } else {
          tr.phase = 'question';
          tr.timer = TRIVIA_QUESTION_SECONDS;
          tr.revealMsg = '';
          layoutTriviaPlayers(true);
          renderHostTriviaBoard();
          broadcastHostState();
          broadcastLiveFrameNow();
          Sound.tone(520, 0.08, 'triangle', 0.1);
        }
      }
    }
  }
}

GameRegistry.register('trivia', {
  setup() {
    HOST.trivia.active = false;
    HOST.trivia.phase = 'idle';
    HOST.players.forEach(p => {
      p.alive = true; p.finished = false; p.pose = 'idle';
      p.fallingTimer = 0; p.flyAngle = 0; p.triviaChoice = -1;
    });
    layoutTriviaPlayers(true);
    const board = document.getElementById('triviaBoard');
    if (board) board.classList.add('hidden');
  },
  start(fromParty = false) { startTriviaGame(fromParty, false); },
  update(dt) { updateTriviaMode(dt); },
  handleInput(p, msg) {
    if (!p || !HOST.trivia || !HOST.trivia.active) return;
    if (HOST.trivia.phase !== 'question') return;
    if (!p.alive || p.spectating) return;
    if (msg.type === 'trivia_answer') {
      const idx = Math.floor(Number(msg.choiceIdx));
      if (!Number.isFinite(idx) || idx < 0 || idx > 3) return;
      p.triviaChoice = idx;
      p.triviaPickAt = Math.max(0, HOST.trivia.timer);
      layoutTriviaPlayers(false);
      renderHostTriviaBoard();
      if (!p.isBot && !p.isHost) sendPlayerPersonal(p, { triviaPicked: idx });
      broadcastLiveFrameNow();
    }
  },
  stop(silent = false) { stopTriviaGame(silent); },
  reset() { this.setup(); },
  getScore(p) { return p ? (p.triviaRoundScore || 0) : 0; }
});
