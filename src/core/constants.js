// ============================================================================
// Module: src/core/constants.js
// Product: ป่วนทะลุด่าน (MAD DASH) — v0.7.0 (110 Custom Characters, Human Bots & Enhanced BGM)
// ============================================================================

const APP_VERSION = '2.5.1-token-save-dance-fix';
const HOST_PLAYER_ID = 'host_local';
const DEFAULT_MAIN_ROOM_CODE = 'PTD1';

const CHAT_EMOJIS = ['👍', '😂', '❤️', '🔥', '🎉', '⚔️', '💎', '👏', '😮', '🏃'];

const LIMITS = {
  MAX_CHAT_LEN: 48,
  MAX_NAME_LEN: 10,
  MAX_PARTICLES: 600,
  MAX_POPUPS: 80,
  MAX_DT: 0.05
};

// 110 Official Characters: 10 Fantasy Beasts + 50 Anime Adventurers + 50 Job Heroes
const AVATARS = [
  {
    "id": 0,
    "mascotId": "char_001",
    "region": "BEAST",
    "emoji": "🔥",
    "body": "#3f3f46",
    "accent": "#f97316",
    "label": "ถ่านน้อย",
    "element": "ไฟ",
    "title": "มังกรหินลาวาปีกหิน",
    "bio": "ร่าเริง พลังล้น พุ่งทะลุทุกด่านด้วยไฟในใจ",
    "signature": "พุ่งลาวาจิ๋ว",
    "scale": 1.0,
    "sprite": "assets/mascots/char_001.png",
    "portrait": "assets/mascots/portraits/char_001.png"
  },
  {
    "id": 1,
    "mascotId": "char_002",
    "region": "BEAST",
    "emoji": "☁️",
    "body": "#60a5fa",
    "accent": "#e0f2fe",
    "label": "ปุยเมฆ",
    "element": "ลม",
    "title": "กิเลนขาวเขาคริสตัล",
    "bio": "ตัวเบาเหมือนปุยเมฆ หยุดนิ่งแม่นยำไม่หวั่นไหว",
    "signature": "ล่องลอยปุยเมฆ",
    "scale": 1.0,
    "sprite": "assets/mascots/char_002.png",
    "portrait": "assets/mascots/portraits/char_002.png"
  },
  {
    "id": 2,
    "mascotId": "char_003",
    "region": "BEAST",
    "emoji": "⚡",
    "body": "#eab308",
    "accent": "#38bdf8",
    "label": "สายฟ้า",
    "element": "สายฟ้า",
    "title": "เสือทองผ้าพันคอสายฟ้า",
    "bio": "ว่องไวปานสายฟ้าแลบ สปีดต้นจัดจ้านทุกสนาม",
    "signature": "คำรามสายฟ้าทอง",
    "scale": 1.0,
    "sprite": "assets/mascots/char_003.png",
    "portrait": "assets/mascots/portraits/char_003.png"
  },
  {
    "id": 3,
    "mascotId": "char_004",
    "region": "BEAST",
    "emoji": "🏮",
    "body": "#ea580c",
    "accent": "#fde047",
    "label": "ขนมผิง",
    "element": "ไฟ",
    "title": "จิ้งจอกส้มถือโคมไฟ",
    "bio": "ขี้เล่น ฉลาดแกมโกง อ่านจังหวะคู่แข่งได้ขาด",
    "signature": "โคมไฟนำทาง",
    "scale": 1.0,
    "sprite": "assets/mascots/char_004.png",
    "portrait": "assets/mascots/portraits/char_004.png"
  },
  {
    "id": 4,
    "mascotId": "char_005",
    "region": "BEAST",
    "emoji": "🪷",
    "body": "#16a34a",
    "accent": "#f472b6",
    "label": "ก้านบัว",
    "element": "น้ำ",
    "title": "กบหมวกใบบัว",
    "bio": "กระโดดไกล หลบสิ่งกีดขวางพริ้วเหมือนลมผ่านบึง",
    "signature": "ก้าวกระโดดใบบัว",
    "scale": 1.0,
    "sprite": "assets/mascots/char_005.png",
    "portrait": "assets/mascots/portraits/char_005.png"
  },
  {
    "id": 5,
    "mascotId": "char_006",
    "region": "BEAST",
    "emoji": "🍙",
    "body": "#d97706",
    "accent": "#ef4444",
    "label": "ถั่วแดง",
    "element": "ดิน",
    "title": "หมาชิบะพกข้าวปั้น",
    "bio": "วิ่งสุดแรงเกิด อึดทน สร้างความสดใสทั้งห้อง",
    "signature": "พลังข้าวปั้นซิ่ง",
    "scale": 1.0,
    "sprite": "assets/mascots/char_006.png",
    "portrait": "assets/mascots/portraits/char_006.png"
  },
  {
    "id": 6,
    "mascotId": "char_007",
    "region": "BEAST",
    "emoji": "🐱",
    "body": "#f59e0b",
    "accent": "#ef4444",
    "label": "นมสด",
    "element": "แสง",
    "title": "แมวสามสีหมวกไหมพรม",
    "bio": "เดินเงียบเชียบ กระโดดหลบพริ้วไหวเหมือนแมว",
    "signature": "ก้าวแมวเหมียว",
    "scale": 1.0,
    "sprite": "assets/mascots/char_007.png",
    "portrait": "assets/mascots/portraits/char_007.png"
  },
  {
    "id": 7,
    "mascotId": "char_008",
    "region": "BEAST",
    "emoji": "🥕",
    "body": "#a855f7",
    "accent": "#fb923c",
    "label": "เผือกหอม",
    "element": "ดิน",
    "title": "กระต่ายม่วงถือแครอททอง",
    "bio": "กระโดดไว หลบหลุมสะพานไม้ได้คล่องสุดๆ",
    "signature": "กระโดดต่ายซิ่ง",
    "scale": 1.0,
    "sprite": "assets/mascots/char_008.png",
    "portrait": "assets/mascots/portraits/char_008.png"
  },
  {
    "id": 8,
    "mascotId": "char_009",
    "region": "BEAST",
    "emoji": "🎋",
    "body": "#15803d",
    "accent": "#dc2626",
    "label": "ใบไผ่",
    "element": "ไม้",
    "title": "แพนด้าชุดกังฟู",
    "bio": "กลมปุ๊กแต่อึดมาก พอกลิ้งตัวแล้วไวเกินคาด",
    "signature": "เพลงหมัดใบไผ่",
    "scale": 1.0,
    "sprite": "assets/mascots/char_009.png",
    "portrait": "assets/mascots/portraits/char_009.png"
  },
  {
    "id": 9,
    "mascotId": "char_010",
    "region": "BEAST",
    "emoji": "🐚",
    "body": "#0284c7",
    "accent": "#a78bfa",
    "label": "เปลือกหอย",
    "element": "น้ำ",
    "title": "นากทะเลเป้หอยฟ้า",
    "bio": "คล่องแคล่ว ชอบผจญภัย ลื่นไถลเก่งทุกด่าน",
    "signature": "ไถลคลื่นวารี",
    "scale": 1.0,
    "sprite": "assets/mascots/char_010.png",
    "portrait": "assets/mascots/portraits/char_010.png"
  },
  {
    "id": 10,
    "mascotId": "char_011",
    "region": "BEAST",
    "emoji": "🦋",
    "body": "#8b5cf6",
    "accent": "#fef08a",
    "label": "แสงจันทร์",
    "element": "แสง",
    "title": "ภูตผีเสื้อราตรี",
    "bio": "พริ้วไหวเงียบเชียบ หยุดนิ่งแม่นยำในเสี้ยววิ",
    "signature": "โผบินเงาจันทร์",
    "scale": 1.0,
    "sprite": "assets/mascots/char_011.png",
    "portrait": "assets/mascots/portraits/char_011.png"
  },
  {
    "id": 11,
    "mascotId": "char_012",
    "region": "BEAST",
    "emoji": "🦔",
    "body": "#ca8a04",
    "accent": "#22c55e",
    "label": "หนามทอง",
    "element": "ดิน",
    "title": "เม่นกลมแว่นกันลม",
    "bio": "กลิ้งหลบสิ่งกีดขวางได้อย่างแข็งแกร่งและแม่นยำ",
    "signature": "กลิ้งหนามสายลม",
    "scale": 1.0,
    "sprite": "assets/mascots/char_012.png",
    "portrait": "assets/mascots/portraits/char_012.png"
  },
  {
    "id": 12,
    "mascotId": "char_013",
    "region": "ANIME",
    "emoji": "🔨",
    "body": "#b45309",
    "accent": "#f97316",
    "label": "เพลิงผา",
    "element": "ไฟ",
    "title": "ช่างตีเหล็กถือค้อนยักษ์",
    "bio": "ใจสู้ ทุ่มสุดแรงทุกปุ่มกด ไม่ปลิวง่ายเมื่อเจอลม",
    "signature": "ค้อนเพลิงทะลุด่าน",
    "scale": 1.0,
    "sprite": "assets/mascots/char_013.png",
    "portrait": "assets/mascots/portraits/char_013.png"
  },
  {
    "id": 13,
    "mascotId": "char_014",
    "region": "ANIME",
    "emoji": "🥷",
    "body": "#4c1d95",
    "accent": "#a855f7",
    "label": "เงาไว",
    "element": "เงา",
    "title": "นินจาควันม่วง",
    "bio": "ว่องไวปานเงา หยุดกึกเมื่อบอสหันมาทันทุกครั้ง",
    "signature": "วิชาควันหายตัว",
    "scale": 1.0,
    "sprite": "assets/mascots/char_014.png",
    "portrait": "assets/mascots/portraits/char_014.png"
  },
  {
    "id": 14,
    "mascotId": "char_015",
    "region": "ANIME",
    "emoji": "🪭",
    "body": "#0f766e",
    "accent": "#fbbf24",
    "label": "คมพัด",
    "element": "ลม",
    "title": "ซามูไรหมวกสานพัดเหล็ก",
    "bio": "นิ่งดั่งขุนเขา เคลื่อนไหวดั่งสายลมในเสี้ยววิ",
    "signature": "พัดเหล็กผ่าวายุ",
    "scale": 1.0,
    "sprite": "assets/mascots/char_015.png",
    "portrait": "assets/mascots/portraits/char_015.png"
  },
  {
    "id": 15,
    "mascotId": "char_016",
    "region": "ANIME",
    "emoji": "🧪",
    "body": "#7e22ce",
    "accent": "#38bdf8",
    "label": "ปรุงยา",
    "element": "อาร์เคน",
    "title": "นักปรุงน้ำยาขวดเรืองแสง",
    "bio": "คำนวณจังหวะไฟแดงและแรงลมได้อย่างแม่นยำ",
    "signature": "สูตรลับเร่งสปีด",
    "scale": 1.0,
    "sprite": "assets/mascots/char_016.png",
    "portrait": "assets/mascots/portraits/char_016.png"
  },
  {
    "id": 16,
    "mascotId": "char_017",
    "region": "ANIME",
    "emoji": "🧭",
    "body": "#1d4ed8",
    "accent": "#facc15",
    "label": "เข็มทิศ",
    "element": "ลม",
    "title": "กัปตันเรือเหาะ",
    "bio": "กะระยะลื่นบนน้ำแข็งได้เหมือนขับเรือเหาะ",
    "signature": "เหินฟ้าสู่เส้นชัย",
    "scale": 1.0,
    "sprite": "assets/mascots/char_017.png",
    "portrait": "assets/mascots/portraits/char_017.png"
  },
  {
    "id": 17,
    "mascotId": "char_018",
    "region": "ANIME",
    "emoji": "⚓",
    "body": "#0369a1",
    "accent": "#ef4444",
    "label": "คลื่นคราม",
    "element": "น้ำ",
    "title": "โจรสลัดสาวสมอจิ๋ว",
    "bio": "บุกลุยไม่กลัวพายุ พร้อมล่าคะแนนอันดับหนึ่ง",
    "signature": "ล่าสมบัติเส้นชัย",
    "scale": 1.0,
    "sprite": "assets/mascots/char_018.png",
    "portrait": "assets/mascots/portraits/char_018.png"
  },
  {
    "id": 18,
    "mascotId": "char_019",
    "region": "ANIME",
    "emoji": "🤠",
    "body": "#b45309",
    "accent": "#dc2626",
    "label": "บ่วงลม",
    "element": "ดิน",
    "title": "คาวบอยควงบ่วงบาศ",
    "bio": "จับจังหวะไว ตอบสนองเฉียบคมทุกสัญญาณ",
    "signature": "ควงบ่วงทะยาน",
    "scale": 1.0,
    "sprite": "assets/mascots/char_019.png",
    "portrait": "assets/mascots/portraits/char_019.png"
  },
  {
    "id": 19,
    "mascotId": "char_020",
    "region": "ANIME",
    "emoji": "🔍",
    "body": "#78350f",
    "accent": "#fbbf24",
    "label": "แว่นขยาย",
    "element": "แสง",
    "title": "นักสืบแว่นขยาย",
    "bio": "อ่านล่วงหน้าได้หมดว่าแผ่นไม้ไหนจะพัง",
    "signature": "ไขปริศนาด่าน",
    "scale": 1.0,
    "sprite": "assets/mascots/char_020.png",
    "portrait": "assets/mascots/portraits/char_020.png"
  },
  {
    "id": 20,
    "mascotId": "char_021",
    "region": "ANIME",
    "emoji": "🎵",
    "body": "#15803d",
    "accent": "#facc15",
    "label": "พิณทอง",
    "element": "ลม",
    "title": "กวีดีดพิณหมวกขนนก",
    "bio": "จับจังหวะเพลงเป๊ะ สร้างเสียงเชียร์ได้ทั้งเวที",
    "signature": "ทำนองแห่งชัยชนะ",
    "scale": 1.0,
    "sprite": "assets/mascots/char_021.png",
    "portrait": "assets/mascots/portraits/char_021.png"
  },
  {
    "id": 21,
    "mascotId": "char_022",
    "region": "ANIME",
    "emoji": "🌿",
    "body": "#16a34a",
    "accent": "#fde047",
    "label": "ใบไม้ไหว",
    "element": "ไม้",
    "title": "ภูตไม้ถือบัวรดน้ำ",
    "bio": "อ่อนโยนแต่ใจสู้ เก็บแต้มสม่ำเสมอทุกเกม",
    "signature": "โปรยละอองพงไพร",
    "scale": 1.0,
    "sprite": "assets/mascots/char_022.png",
    "portrait": "assets/mascots/portraits/char_022.png"
  },
  {
    "id": 22,
    "mascotId": "char_023",
    "region": "ANIME",
    "emoji": "❄️",
    "body": "#0284c7",
    "accent": "#e0f2fe",
    "label": "เกล็ดหิมะ",
    "element": "น้ำแข็ง",
    "title": "นักเดินทางขั้วโลก",
    "bio": "ควบคุมการทรงตัวบนลานน้ำแข็งได้นิ่งสุดๆ",
    "signature": "ก้าวเหยียบหิมะ",
    "scale": 1.0,
    "sprite": "assets/mascots/char_023.png",
    "portrait": "assets/mascots/portraits/char_023.png"
  },
  {
    "id": 23,
    "mascotId": "char_024",
    "region": "ANIME",
    "emoji": "🏜️",
    "body": "#d97706",
    "accent": "#fef08a",
    "label": "ทรายทอง",
    "element": "ดิน",
    "title": "นักสำรวจทะเลทราย",
    "bio": "รู้เส้นทางลัดและจุดหลบภัยในทุกด่าน",
    "signature": "ตะเกียงนำทาง",
    "scale": 1.0,
    "sprite": "assets/mascots/char_024.png",
    "portrait": "assets/mascots/portraits/char_024.png"
  },
  {
    "id": 24,
    "mascotId": "char_025",
    "region": "HERO",
    "emoji": "🍳",
    "body": "#dc2626",
    "accent": "#facc15",
    "label": "กระทะทอง",
    "element": "ไฟ",
    "title": "พ่อครัวควงกระทะ",
    "bio": "คล่องแคล่ว อารมณ์ดี พร้อมเสิร์ฟความสนุกทั้งงาน",
    "signature": "เมนูคอมโบพิเศษ",
    "scale": 1.0,
    "sprite": "assets/mascots/char_025.png",
    "portrait": "assets/mascots/portraits/char_025.png"
  },
  {
    "id": 25,
    "mascotId": "char_026",
    "region": "HERO",
    "emoji": "🧁",
    "body": "#ec4899",
    "accent": "#fbcfe8",
    "label": "น้ำตาลปั้น",
    "element": "แสง",
    "title": "สาวเสิร์ฟคัพเค้ก",
    "bio": "เดินนิ่งไม่ให้ขนมหก ถนัดด่านเออีไอโอยูสุดๆ",
    "signature": "ก้าวละมุนไร้เสียง",
    "scale": 1.0,
    "sprite": "assets/mascots/char_026.png",
    "portrait": "assets/mascots/portraits/char_026.png"
  },
  {
    "id": 26,
    "mascotId": "char_027",
    "region": "HERO",
    "emoji": "🎤",
    "body": "#a855f7",
    "accent": "#f472b6",
    "label": "ไมค์ดาว",
    "element": "แสง",
    "title": "นักร้องป๊อปถือไมค์ดาว",
    "bio": "เจ้าแม่เกมเต้น เรียกเสียงเชียร์ได้ทุกเวที",
    "signature": "สเต็ปไอดอลเป๊ะ",
    "scale": 1.0,
    "sprite": "assets/mascots/char_027.png",
    "portrait": "assets/mascots/portraits/char_027.png"
  },
  {
    "id": 27,
    "mascotId": "char_028",
    "region": "HERO",
    "emoji": "🎸",
    "body": "#b91c1c",
    "accent": "#f97316",
    "label": "คอร์ดไฟ",
    "element": "ไฟ",
    "title": "มือกีตาร์ร็อกแว่นดำ",
    "bio": "กดรัวดุดันตามจังหวะร็อกไม่มีแผ่ว",
    "signature": "โซโล่สปีดร็อก",
    "scale": 1.0,
    "sprite": "assets/mascots/char_028.png",
    "portrait": "assets/mascots/portraits/char_028.png"
  },
  {
    "id": 28,
    "mascotId": "char_029",
    "region": "HERO",
    "emoji": "🎧",
    "body": "#6366f1",
    "accent": "#22d3ee",
    "label": "บีตเด้ง",
    "element": "สายฟ้า",
    "title": "ดีเจหูฟังเรืองแสง",
    "bio": "จับจังหวะเพลงทุกด่านได้เป๊ะระดับมืออาชีพ",
    "signature": "ดรอปบีตเร่งแต้ม",
    "scale": 1.0,
    "sprite": "assets/mascots/char_029.png",
    "portrait": "assets/mascots/portraits/char_029.png"
  },
  {
    "id": 29,
    "mascotId": "char_030",
    "region": "HERO",
    "emoji": "🧢",
    "body": "#eab308",
    "accent": "#3b82f6",
    "label": "สเต็ปไว",
    "element": "ลม",
    "title": "นักเต้นสตรีทฮู้ดเหลือง",
    "bio": "สเต็ปไวและลีลาพริ้วทุกครั้งที่กดลูกศร",
    "signature": "ท่าเต้นสตรีทไฟลุก",
    "scale": 1.0,
    "sprite": "assets/mascots/char_030.png",
    "portrait": "assets/mascots/portraits/char_030.png"
  },
  {
    "id": 30,
    "mascotId": "char_031",
    "region": "HERO",
    "emoji": "🥊",
    "body": "#dc2626",
    "accent": "#facc15",
    "label": "หมัดนวม",
    "element": "ไฟ",
    "title": "นักมวยนวมแดง",
    "bio": "ฟุตเวิร์กหลบซ้ายขวาได้คล่องแคล่วมาก",
    "signature": "ฟุตเวิร์กหลบไว",
    "scale": 1.0,
    "sprite": "assets/mascots/char_031.png",
    "portrait": "assets/mascots/portraits/char_031.png"
  },
  {
    "id": 31,
    "mascotId": "char_032",
    "region": "HERO",
    "emoji": "⚽",
    "body": "#16a34a",
    "accent": "#ffffff",
    "label": "ลูกโทษ",
    "element": "ลม",
    "title": "นักฟุตบอลสปีดจัด",
    "bio": "วิ่งไว กลับตัวเร็ว ครองแชมป์ด่านวิ่งได้ง่าย",
    "signature": "สปรินต์กระชากหนี",
    "scale": 1.0,
    "sprite": "assets/mascots/char_032.png",
    "portrait": "assets/mascots/portraits/char_032.png"
  },
  {
    "id": 32,
    "mascotId": "char_033",
    "region": "HERO",
    "emoji": "🏀",
    "body": "#ea580c",
    "accent": "#fbbf24",
    "label": "ชู้ตแม่น",
    "element": "ไฟ",
    "title": "นักบาสเกตบอล",
    "bio": "กระโดดสูงและเลี้ยงหลบสิ่งกีดขวางได้เนียน",
    "signature": "เลี้ยงหลบเข้าเส้นชัย",
    "scale": 1.0,
    "sprite": "assets/mascots/char_033.png",
    "portrait": "assets/mascots/portraits/char_033.png"
  },
  {
    "id": 33,
    "mascotId": "char_034",
    "region": "HERO",
    "emoji": "🏸",
    "body": "#0d9488",
    "accent": "#99f6e4",
    "label": "ขนไก่ไว",
    "element": "ลม",
    "title": "นักแบดมินตัน",
    "bio": "สลับทิศขึ้น–ลงได้ฉับไวไม่มีเสียหลัก",
    "signature": "ก้าวตบพริ้วไหว",
    "scale": 1.0,
    "sprite": "assets/mascots/char_034.png",
    "portrait": "assets/mascots/portraits/char_034.png"
  },
  {
    "id": 34,
    "mascotId": "char_035",
    "region": "HERO",
    "emoji": "🦆",
    "body": "#0284c7",
    "accent": "#facc15",
    "label": "แว่นฟ้า",
    "element": "น้ำ",
    "title": "นักว่ายน้ำห่วงยางเป็ด",
    "bio": "พุ่งตัวไปข้างหน้าลื่นไหลเหมือนแหวกน้ำ",
    "signature": "พุ่งตัวฟรีสไตล์",
    "scale": 1.0,
    "sprite": "assets/mascots/char_035.png",
    "portrait": "assets/mascots/portraits/char_035.png"
  },
  {
    "id": 35,
    "mascotId": "char_036",
    "region": "HERO",
    "emoji": "🔧",
    "body": "#b45309",
    "accent": "#60a5fa",
    "label": "ช่างจูน",
    "element": "เหล็ก",
    "title": "ช่างเครื่องถือประแจ",
    "bio": "ปรับจูนความเร็วเองได้ ซิกแซกหลบระเบิดแม่นมาก",
    "signature": "จูนเครื่องเทอร์โบ",
    "scale": 1.0,
    "sprite": "assets/mascots/char_036.png",
    "portrait": "assets/mascots/portraits/char_036.png"
  },
  {
    "id": 36,
    "mascotId": "char_037",
    "region": "HERO",
    "emoji": "🚀",
    "body": "#3b82f6",
    "accent": "#fbbf24",
    "label": "ดาวหาง",
    "element": "อวกาศ",
    "title": "นักบินอวกาศไอพ่นดาวตก",
    "bio": "ก้าวกระโดดเหมือนอยู่บนดวงจันทร์ พริ้วทุกด่าน",
    "signature": "ก้าวอวกาศ",
    "scale": 1.0,
    "sprite": "assets/mascots/char_037.png",
    "portrait": "assets/mascots/portraits/char_037.png"
  },
  {
    "id": 37,
    "mascotId": "char_038",
    "region": "HERO",
    "emoji": "⚙️",
    "body": "#b45309",
    "accent": "#fde047",
    "label": "ไขลาน",
    "element": "เหล็ก",
    "title": "หุ่นทองเหลืองไขลาน",
    "bio": "กดลูกศรตรงจังหวะเหมือนนาฬิกาไขลานไม่มีพลาด",
    "signature": "เกียร์เร่งสปีด",
    "scale": 1.0,
    "sprite": "assets/mascots/char_038.png",
    "portrait": "assets/mascots/portraits/char_038.png"
  },
  {
    "id": 38,
    "mascotId": "char_039",
    "region": "HERO",
    "emoji": "🤖",
    "body": "#0ea5e9",
    "accent": "#bae6fd",
    "label": "น็อตจิ๋ว",
    "element": "สายฟ้า",
    "title": "หุ่นจอยิ้มลอยตัว",
    "bio": "ประมวลผลไว ไม่มีอาการตื่นสนาม",
    "signature": "บูสต์ระบบอัตโนมัติ",
    "scale": 1.0,
    "sprite": "assets/mascots/char_039.png",
    "portrait": "assets/mascots/portraits/char_039.png"
  },
  {
    "id": 39,
    "mascotId": "char_040",
    "region": "HERO",
    "emoji": "🏍️",
    "body": "#06b6d4",
    "accent": "#67e8f9",
    "label": "นีออน",
    "element": "สายฟ้า",
    "title": "นักแข่งไซเบอร์",
    "bio": "วิเคราะห์เส้นทางหลบระเบิดได้ในเสี้ยววิ",
    "signature": "สปีดนีออน",
    "scale": 1.0,
    "sprite": "assets/mascots/char_040.png",
    "portrait": "assets/mascots/portraits/char_040.png"
  },
  {
    "id": 40,
    "mascotId": "char_041",
    "region": "HERO",
    "emoji": "🛸",
    "body": "#22c55e",
    "accent": "#a78bfa",
    "label": "ดาวเขียว",
    "element": "อวกาศ",
    "title": "เอเลี่ยนสามตาขี่จานบินจิ๋ว",
    "bio": "น่ารักปนกวน ปรับตัวเข้ากับทุกด่านได้ทันที",
    "signature": "สัญญาณต่างดาว",
    "scale": 1.0,
    "sprite": "assets/mascots/char_041.png",
    "portrait": "assets/mascots/portraits/char_041.png"
  },
  {
    "id": 41,
    "mascotId": "char_042",
    "region": "HERO",
    "emoji": "👾",
    "body": "#7c3aed",
    "accent": "#c4b5fd",
    "label": "สี่แขน",
    "element": "เงา",
    "title": "อสูรม่วงสี่แขนขี้เล่น",
    "bio": "สี่แขนกดปุ่มรัวได้มันกว่าใครและชอบทำท่าตลก",
    "signature": "สี่แขนรัวคอมโบ",
    "scale": 1.0,
    "sprite": "assets/mascots/char_042.png",
    "portrait": "assets/mascots/portraits/char_042.png"
  },
  {
    "id": 42,
    "mascotId": "char_043",
    "region": "HERO",
    "emoji": "👻",
    "body": "#64748b",
    "accent": "#fb923c",
    "label": "โคมขาว",
    "element": "เงา",
    "title": "ผีน้อยถือโคมกระดาษ",
    "bio": "ลอยผ่านอุปสรรคได้อย่างเบาหวิวและน่ารัก",
    "signature": "ลอยหลบวูบวาบ",
    "scale": 1.0,
    "sprite": "assets/mascots/char_043.png",
    "portrait": "assets/mascots/portraits/char_043.png"
  },
  {
    "id": 43,
    "mascotId": "char_044",
    "region": "HERO",
    "emoji": "🧻",
    "body": "#a16207",
    "accent": "#fef08a",
    "label": "ดุ๊กดิ๊ก",
    "element": "ดิน",
    "title": "มัมมี่ตัวป้อมสายฮา",
    "bio": "ถึงจะล้มบ่อยแต่ลุกไวและวิ่งต่อแบบไม่ท้อ",
    "signature": "วิ่งอึดไม่ยอมแพ้",
    "scale": 1.0,
    "sprite": "assets/mascots/char_044.png",
    "portrait": "assets/mascots/portraits/char_044.png"
  },
  {
    "id": 44,
    "mascotId": "char_045",
    "region": "HERO",
    "emoji": "🦇",
    "body": "#991b1b",
    "accent": "#a855f7",
    "label": "ค้างคาวแดง",
    "element": "เงา",
    "title": "แวมไพร์น้อยถือร่ม",
    "bio": "ว่องไวยามคับขัน ปฏิกิริยาตอบสนองยอดเยี่ยม",
    "signature": "พุ่งเงารัตติกาล",
    "scale": 1.0,
    "sprite": "assets/mascots/char_045.png",
    "portrait": "assets/mascots/portraits/char_045.png"
  },
  {
    "id": 45,
    "mascotId": "char_046",
    "region": "HERO",
    "emoji": "🐺",
    "body": "#475569",
    "accent": "#86efac",
    "label": "เขี้ยวเงิน",
    "element": "ลม",
    "title": "มนุษย์หมาป่าเสื้อกั๊กขนฟู",
    "bio": "ความเร็วจัดจ้านโดยเฉพาะช่วงเร่งสปีดท้ายด่าน",
    "signature": "สปรินต์หมาป่า",
    "scale": 1.0,
    "sprite": "assets/mascots/char_046.png",
    "portrait": "assets/mascots/portraits/char_046.png"
  },
  {
    "id": 46,
    "mascotId": "char_047",
    "region": "TROUBLEMAKER",
    "isGameMascot": true,
    "mascotNick": "พรานธนูเอลฟ์สายป่วน",
    "mascotQuote": "พร้อมป่วนด่านหรือยัง? ลุยเลย!",
    "label": "Oat (นักธนูเอลฟ์)",
    "nickname": "Oat",
    "color": "#15803d",
    "body": "#15803d",
    "accent": "#86efac",
    "emoji": "🏹",
    "element": "พงไพร",
    "title": "พรานธนูเผ่าเอลฟ์",
    "bio": "ยิงธนูแม่นทุกดอก คล่องตัวไวเหมือนสายลมกลางป่า",
    "signature": "ศรมรกตทะลวงด่าน",
    "scale": 1.08,
    "sprite": "assets/mascots/char_047.png",
    "portrait": "assets/mascots/portraits/char_047.png",
    "featuredHero": true
  },
  {
    "id": 47,
    "mascotId": "char_048",
    "region": "TROUBLEMAKER",
    "isGameMascot": true,
    "mascotNick": "จิ้งจอกดาราสายฮา",
    "mascotQuote": "เต้นตามจังหวะให้ทันนะ ระวังลื่น!",
    "label": "Mai (จิ้งจอกดารา)",
    "nickname": "Mai",
    "color": "#7c3aed",
    "body": "#7c3aed",
    "accent": "#e9d5ff",
    "emoji": "🔮",
    "element": "อาร์เคน",
    "title": "แม่มดเผ่าจิ้งจอกดารา",
    "bio": "ร่ายวงเวทอาร์เคนพร้อมหางฟูประกายดาว พลิ้วไหวป่วนทุกเวที",
    "signature": "คลื่นเวทม่วงสะท้านฟ้า",
    "scale": 1.08,
    "sprite": "assets/mascots/char_048.png",
    "portrait": "assets/mascots/portraits/char_048.png",
    "featuredHero": true
  },
  {
    "id": 48,
    "mascotId": "char_049",
    "region": "TROUBLEMAKER",
    "isGameMascot": true,
    "mascotNick": "หัวหน้าแก๊งตัวป่วน",
    "mascotQuote": "โล่พร้อม ดาบพร้อม ป่วนทะลุด่านกัน!",
    "label": "Praew (วิหคสวรรค์)",
    "nickname": "Praew",
    "color": "#1d4ed8",
    "body": "#1d4ed8",
    "accent": "#fde047",
    "emoji": "🛡️",
    "element": "ดาราจักร",
    "title": "อัศวินโล่เผ่าวิหคสวรรค์",
    "bio": "สวมมงกุฎปีกสวรรค์คู่โล่ดาวทอง ยิ้มสู้ทุกอุปสรรคไม่เคยถอย",
    "signature": "โล่ดาราพิทักษ์ชัย",
    "scale": 1.08,
    "sprite": "assets/mascots/char_049.png",
    "portrait": "assets/mascots/portraits/char_049.png",
    "featuredHero": true
  },
  {
    "id": 49,
    "mascotId": "char_050",
    "region": "TROUBLEMAKER",
    "isGameMascot": true,
    "mascotNick": "กุนซือแว่นใสสายวางแผน",
    "mascotQuote": "ลองซ้อมรอบทดลองก่อนก็ได้นะ ไม่เสียแต้ม!",
    "label": "Ryu (ปีศาจจิ๋วสายคูล)",
    "nickname": "Ryu",
    "color": "#4c1d95",
    "body": "#4c1d95",
    "accent": "#c084fc",
    "emoji": "💀",
    "element": "เงาเวท",
    "title": "นักเวทเผ่าปีศาจจิ๋ว",
    "bio": "ควบคุมเปลวไฟม่วงพร้อมปีกเงาค้างคาว วางแผนเฉียบคมทุกเกม",
    "signature": "เพลิงเงาอาร์เคน",
    "scale": 1.08,
    "sprite": "assets/mascots/char_050.png",
    "portrait": "assets/mascots/portraits/char_050.png",
    "featuredHero": true
  },
  {
    "id": 50,
    "mascotId": "char_051",
    "region": "TROUBLEMAKER",
    "isGameMascot": true,
    "mascotNick": "ผู้พิทักษ์สายซัพพอร์ต",
    "mascotQuote": "สู้ๆ นะทุกคน เจอกันบนแท่นรางวัล!",
    "label": "Milk (ภูตแสงสวรรค์)",
    "nickname": "Milk",
    "color": "#2563eb",
    "body": "#2563eb",
    "accent": "#fef08a",
    "emoji": "✨",
    "element": "แสงสว่าง",
    "title": "ผู้พิทักษ์เผ่าภูตแสง",
    "bio": "ปีกแสงทองคำพร้อมคทาสุริยัน ส่องทางและเยียวยาใจทั้งปาร์ตี้",
    "signature": "แสงสุริยันแห่งชัยชนะ",
    "scale": 1.08,
    "sprite": "assets/mascots/char_051.png",
    "portrait": "assets/mascots/portraits/char_051.png",
    "featuredHero": true
  },
  {
    "id": 51,
    "mascotId": "char_052",
    "region": "TROUBLEMAKER",
    "isGameMascot": true,
    "mascotNick": "นักรบมังกรไฟสายบู๊",
    "mascotQuote": "10 วิสุดท้ายพุ่งชนชิงผลึกเลย!!",
    "label": "Tee (สายเลือดมังกร)",
    "nickname": "Tee",
    "color": "#b91c1c",
    "body": "#b91c1c",
    "accent": "#fb923c",
    "emoji": "🔥",
    "element": "อัคคี",
    "title": "อัศวินเพลิงเผ่ามังกร",
    "bio": "ปีกและหางมังกรไฟคู่ดาบเพลิงลุกโชน พุ่งทะลุด่านเร็วแรงเกินต้าน",
    "signature": "ดาบอัคคีผ่ามิติ",
    "scale": 1.08,
    "sprite": "assets/mascots/char_052.png",
    "portrait": "assets/mascots/portraits/char_052.png",
    "featuredHero": true
  }
];

const CHAR_CATEGORIES = [
  { key: 'ALL', label: 'ทั้งหมด (52)' },
  { key: 'TROUBLEMAKER', label: '🌟 ตัวป่วน (6)' },
  { key: 'BEAST', label: '🐾 สัตว์วิเศษ (12)' },
  { key: 'ANIME', label: '🧭 นักผจญภัย (12)' },
  { key: 'HERO', label: '🎉 ปาร์ตี้&ไซไฟ (22)' }
];

const BOT_DIFFICULTIES = {
  easy: {
    key: 'easy', label: 'ง่าย', shortLabel: 'บอทง่าย', badge: '🟢', color: '#22c55e',
    desc: 'กดช้า มีโอกาสพลาดและตื่นสนามบ่อย หยุดไม่ทันและหลบสิ่งกีดขวางน้อย เหมาะสำหรับมือใหม่หรือเน้นฮา',
    stageSpeed: 0.34,
    danceDelayMult: 1.50, danceMistakeBase: 0.20,
    aeiouReactMin: 0.32, aeiouReactMax: 0.54, aeiouStopChance: 0.72,
    dashTapMin: 0.32, dashTapMax: 0.50, dashDodgeChance: 0.48
  },
  medium: {
    key: 'medium', label: 'ปานกลาง', shortLabel: 'บอทกลาง', badge: '🟡', color: '#facc15',
    desc: 'เล่นสมดุลเหมือนคนทั่วไป มีจังหวะเร่ง จังหวะลังเล หยุดทันเป็นส่วนใหญ่ และหลบอุปสรรคได้ดี',
    stageSpeed: 0.46,
    danceDelayMult: 1.0, danceMistakeBase: 0.08,
    aeiouReactMin: 0.14, aeiouReactMax: 0.29, aeiouStopChance: 0.90,
    dashTapMin: 0.19, dashTapMax: 0.33, dashDodgeChance: 0.80
  }
};

// Human-like Bot Personas & Gimmicks (affect playstyle feel without breaking fairness)
const BOT_PERSONAS = {
  rusher: {
    key: 'rusher', label: 'สายบุกใจร้อน', badge: '🔥',
    tapBurstMult: 0.84, mistakeMod: 0.025, hesitateChance: 0.06, clutchBoost: 0.08, socialCheerRate: 0.14,
    taunts: ['ลุยก่อนเลย!', 'แซงแล้วนะ!', 'ไวกว่านี้ได้อีก!', 'ไม่รอแล้วจ้า!'],
    panics: ['เบรกไม่ทัน!', 'อ้าวเห้ย!', 'เกือบปลิว!']
  },
  clutch: {
    key: 'clutch', label: 'สายพลิกท้ายเกม', badge: '⚡',
    tapBurstMult: 1.04, mistakeMod: -0.015, hesitateChance: 0.12, clutchBoost: 0.28, socialCheerRate: 0.10,
    taunts: ['ของจริงท้ายเกม!', 'เร่งเครื่องแล้ว!', 'โค้งสุดท้ายมาแน่!', 'แซงโค้ง!'],
    panics: ['ใจเย็นๆ...', 'เกือบไปแล้ว!', 'ตั้งสติก่อน!']
  },
  joker: {
    key: 'joker', label: 'สายฮาจอมป่วน', badge: '😜',
    tapBurstMult: 0.98, mistakeMod: 0.035, hesitateChance: 0.16, clutchBoost: 0.10, socialCheerRate: 0.32,
    taunts: ['เฮ้! ดูท่านี้!', 'ฮ่าๆ สนุกจัง!', 'มาแข่งกัน!', 'ขำไม่ไหว!'],
    panics: ['โอ๊ยย ลื่น!', 'ว้ายยย!', 'ช่วยด้วยย!']
  },
  steady: {
    key: 'steady', label: 'สายนิ่งคุมจังหวะ', badge: '🎯',
    tapBurstMult: 0.96, mistakeMod: -0.025, hesitateChance: 0.04, clutchBoost: 0.12, socialCheerRate: 0.08,
    taunts: ['สบายมาก!', 'จังหวะกำลังดี', 'เป๊ะทุกก้าว!', 'นิ่งไว้ชนะแน่'],
    panics: ['อ๊ะ เกือบพลาด', 'ระวังหน่อย', 'คุมสติอยู่!']
  },
  panicker: {
    key: 'panicker', label: 'สายล่กตื่นสนาม', badge: '💦',
    tapBurstMult: 0.92, mistakeMod: 0.04, hesitateChance: 0.24, clutchBoost: 0.15, socialCheerRate: 0.18,
    taunts: ['รอดแล้ว!!', 'หัวใจจะวาย!', 'ตกใจหมด!', 'วิ่งหนีเร็ว!'],
    panics: ['ว้ากกก!', 'อย่าหันมานะ!', 'ระเบิดมาแล้ว!!']
  },
  rival: {
    key: 'rival', label: 'สายไล่ล่าที่ 1', badge: '👑',
    tapBurstMult: 0.90, mistakeMod: -0.01, hesitateChance: 0.07, clutchBoost: 0.24, socialCheerRate: 0.15,
    taunts: ['ที่ 1 ต้องเป็นเรา!', 'ตามทันแล้ว!', 'อย่าหนีนะ!', 'เจอกันเส้นชัย!'],
    panics: ['ยอมไม่ได้!', 'ต้องรีบตาม!', 'พลาดนิดเดียว!']
  }
};

const BOT_PERSONA_KEYS = Object.keys(BOT_PERSONAS);

const BOT_NAMES = [
  'บอส', 'แพรว', 'ต้น', 'เมย์', 'เจมส์', 'ฝ้าย', 'กอล์ฟ', 'มินต์', 'แบงค์', 'พลอย',
  'นัท', 'น้ำฝน', 'โอ๊ต', 'จูน', 'พีท', 'เบลล์', 'เต้', 'ออม', 'ปอนด์', 'แจน',
  'เก่ง', 'วิว', 'ตั้ม', 'กิ๊ฟ', 'ฟลุ๊ค', 'อาย', 'บิ๊ก', 'มายด์', 'เนส', 'ปาล์ม',
  'เอิร์ธ', 'นิว', 'บอล', 'โบว์', 'กัน', 'หวาน', 'ท็อป', 'นุ่น', 'อาร์ม', 'ตาล',
  'แม็ก', 'การ์ตูน', 'วิน', 'แพร', 'บอย', 'หมิว', 'คิง', 'แนน', 'เอก', 'ฟาง'
];

const ARROWS = [
  { key: 'up', symbol: '▲', label: 'ขึ้น', cls: 'arrow-up' },
  { key: 'down', symbol: '▼', label: 'ลง', cls: 'arrow-down' },
  { key: 'left', symbol: '◄', label: 'ซ้าย', cls: 'arrow-left' },
  { key: 'right', symbol: '►', label: 'ขวา', cls: 'arrow-right' }
];

const MONSTERS = {
  cat: {
    id: 'cat', name: 'แมวยักษ์ตาแดง', emoji: '🐱', hitText: 'โดนแมวเป่าปลิว!', color: '#ff3b5c',
    ability: 'ส่งเสียงเมี้ยวขู่ก่อนหันจ้อง และหลังผ่านไป 8 วินาทีจะเข้าสู่โหมดคลั่งหันเร็วพร้อมคลื่นขู่สั่นจอ!',
    tip: 'หลังผ่านไป 8 วินาทีบอสจะเข้าสู่โหมดคลั่ง หันเร็วขึ้นมาก อย่าโลภก้าวสุดท้าย!',
    sprite: 'assets/monsters/monster_cat.png', bgKey: 'bg_aeiou'
  },
  octopus: {
    id: 'octopus', name: 'ปลาหมึกยักษ์', emoji: '🐙', hitText: 'โดนหนวดปลาหมึกจับ!', color: '#a855f7',
    ability: 'กวาดลำแสงไฟฉายไป–กลับ พร้อมพ่นวงหมึกดำบนพื้น ใครเหยียบหมึกจะเดินหนืดช้าลงครึ่งหนึ่ง!',
    tip: 'อยู่นอกลำแสงย่องต่อได้ แต่ระวังวงหมึกดำทำให้เดินช้า!',
    sprite: 'assets/monsters/monster_octopus.png', bgKey: 'bg_aeiou_octopus'
  },
  dragon: {
    id: 'dragon', name: 'มังกรพ่นไฟ', emoji: '🐉', hitText: 'โดนเพลิงมังกรเป่าปลิว!', color: '#f97316',
    ability: 'จอมแกล้งหลอก! บางครั้งทำท่าเตือนแล้วไม่หันจริง แต่ถ้าหันจริงจะพ่นคลื่นไฟร้อนเป่าปลิวสุดแรง!',
    tip: 'หยุดปลอดภัยตอนไฟเหลือง ถ้าแกล้งหลอกค่อยรีบย่องต่อ',
    sprite: 'assets/monsters/monster_dragon.png', bgKey: 'bg_aeiou_dragon'
  },
  ghost: {
    id: 'ghost', name: 'ผีไทยสุดป่วน', emoji: '👻', hitText: 'โดนผีไทยหลอกปลิว!', color: '#38bdf8',
    ability: 'จังหวะวาร์ปหันเร็วสลับช้า พร้อมพัดลมเย็นสวนเป็นระยะตอนไฟเขียว ต้องกดค้างฝืนลมเข้าเส้นชัย!',
    tip: 'อย่ากดค้างเพลิน เตรียมปล่อยนิ้วไวตลอดเวลา!',
    sprite: 'assets/monsters/monster_ghost.png', bgKey: 'bg_aeiou_ghost'
  },
  owl: {
    id: 'owl', name: 'นกฮูกตาไฟ', emoji: '🦉', hitText: 'โดนนกฮูกจ้องเผา!', color: '#f59e0b',
    ability: 'สุ่มหันเร็วปานสายฟ้าสลับจ้องนิ่งยาว พร้อมคลื่นตาไฟเตือนสั้นมาก เดาทางยากสุดๆ!',
    tip: 'ย่องเป็นจังหวะสั้นๆ อย่าวัดดวงกับสายตานกฮูก!',
    sprite: 'assets/monsters/monster_owl.png', bgKey: 'bg_aeiou_owl'
  },
  robot: {
    id: 'robot', name: 'หุ่นยนต์สแกน', emoji: '🤖', hitText: 'โดนเลเซอร์สแกนจับ!', color: '#06b6d4',
    ability: 'ยิงลำแสงสแกนคู่ 2 เส้นกวาดสวนทางกันทั่วสนาม ใครขยับโดนเส้นใดเส้นหนึ่งตกรอบทันที!',
    tip: 'มองจังหวะช่องว่างระหว่างลำแสงคู่แล้วค่อยแอบย่อง!',
    sprite: 'assets/monsters/monster_robot.png', bgKey: 'bg_aeiou_robot'
  },
  witch: {
    id: 'witch', name: 'แม่มดแช่แข็ง', emoji: '🧙‍♀️', hitText: 'โดนเวทน้ำแข็งซัดปลิว!', color: '#60a5fa',
    ability: 'เสกวงน้ำแข็งบนพื้น ใครเหยียบจะถูกแช่แข็งเดินช้าลงมาก ต้องรีบหลุดพ้นก่อนหมดเวลา!',
    tip: 'ช่วงโดนน้ำแข็งจะเดินช้า แต่ตอนไฟแดงยังปลอดภัยถ้านิ่งไว้!',
    sprite: 'assets/monsters/monster_witch.png', bgKey: 'bg_aeiou_witch'
  },
  cyclops: {
    id: 'cyclops', name: 'ยักษ์ตาเดียว', emoji: '👁️', hitText: 'โดนกระบองยักษ์ฟาดปลิว!', color: '#eab308',
    ability: 'แกล้งหลอกหันได้ และเมื่อหันจริงจะทุบกระบองปล่อยคลื่นกระแทกผลักทุกคนถอยหลังเล็กน้อย!',
    tip: 'แม้จะโดนคลื่นผลักตอนไฟแดง ขอแค่ไม่กดเดินก็รอด!',
    sprite: 'assets/monsters/monster_cyclops.png', bgKey: 'bg_aeiou_cyclops'
  }
};

const DASH_STAGES = [
  { id: 1, title: 'ด่าน 1: สะพานไม้ผุ', emoji: '🌉', bgKey: 'bg_dash_1', bgmKey: 'dash_1', tip: 'บังคับจอยสติ๊กหลบแผ่นไม้สั่นและช่องขาด อย่าให้ตกหลุม!' },
  { id: 2, title: 'ด่าน 2: พายุลมแรง', emoji: '🌪️', bgKey: 'bg_dash_2', bgmKey: 'dash_2', tip: 'พายุพัดถอยหลัง! บังคับจอยต้านลมหรือหลบหลังกำบังหิน' },
  { id: 3, title: 'ด่าน 3: ลานน้ำแข็งลื่น', emoji: '🧊', bgKey: 'bg_dash_3', bgmKey: 'dash_3', tip: 'พื้นน้ำแข็งลื่น! บังคับจอยกะจังหวะหลบแท่งน้ำแข็งล่วงหน้า' },
  { id: 4, title: 'ด่าน 4: ดงหินกลิ้งและระเบิด', emoji: '💣', bgKey: 'bg_dash_4', bgmKey: 'dash_4', tip: 'บังคับจอยซิกแซกหลบหินกลิ้งสวนทางและวงระเบิดจากฟ้า!' },
  { id: 5, title: 'ด่าน 5: โรงงานสายพานเลื่อน', emoji: '⚙️', bgKey: 'bg_dash_5', bgmKey: 'dash_5', tip: 'สายพานเลื่อนไป–กลับสลับเลน! สลับเลนวิ่งตามสายพานส่งและหลบเฟืองเหล็ก' },
  { id: 6, title: 'ด่าน 6: ทะเลทรายทรายดูด', emoji: '🏜️', bgKey: 'bg_dash_6', bgmKey: 'dash_6', tip: 'หลีกเลี่ยงหลุมทรายดูดที่ดึงเข้ากลางและทำให้เดินช้า!' },
  { id: 7, title: 'ด่าน 7: ปราสาทเลเซอร์', emoji: '⚡', bgKey: 'bg_dash_7', bgmKey: 'dash_7', tip: 'รอจังหวะลำแสงเลเซอร์ดับแล้วค่อยพุ่งผ่าน โดนช็อตจะกระเด็นถอยหลัง!' },
  { id: 8, title: 'ด่าน 8: สะพานอวกาศไร้แรงโน้มถ่วง', emoji: '🌌', bgKey: 'bg_dash_8', bgmKey: 'dash_8', tip: 'แรงโน้มถ่วงต่ำลื่นลอย! กะจังหวะหลบอุกกาบาตที่พุ่งข้ามทาง' }
];

const GAME_CATALOG = {
  dance: {
    key: 'dance', title: 'เกมเต้นตามจังหวะ', icon: '🎵',
    desc: 'กดลูกศร 4 ทิศตามจอใหญ่ให้ครบและไวที่สุด!',
    hostKeys: '⌨️ พิธีกร: ลูกศร ↑↓←→ หรือ W/A/S/D กดตามจังหวะ • Esc พักเกม'
  },
  aeiou: {
    key: 'aeiou', title: 'เกมเออีไอโอยู', icon: '🐱',
    desc: 'กดค้างเพื่อย่องเข้าเส้นชัย — ปล่อยมือทันทีเมื่อสัตว์ประหลาดหันมา!',
    hostKeys: '⌨️ พิธีกร: กดค้าง Space หรือ → / D เพื่อเดิน • ปล่อยเพื่อหยุด • Esc พักเกม'
  },
  trivia: {
    key: 'trivia', icon: '❓', title: 'รู้มั้ย?',
    desc: 'ตอบคำถามคัดออก 10 ข้อ (ง่าย 3 กลาง 3 ยาก 4) ข้อละ 15 วิ ผิดคัดออกทันที!',
    hostKeys: '⌨️ พิธีกร: กดเลข 1-4 หรือแตะแผ่นป้าย A-D เพื่อเลือกคำตอบ • Esc พักเกม'
  },
  dash: {
    key: 'dash', title: 'เกมวิ่งฝ่าด่านข้ามฟาก', icon: '🏃',
    desc: 'บังคับจอยสติ๊กวิ่งฝ่า 4 ด่านสุดโหดให้ถึงเส้นชัยก่อนใคร!',
    hostKeys: '⌨️ พิธีกร: ลูกศร ↑↓←→ หรือ W/A/S/D บังคับวิ่งฝ่าด่าน • Esc พักเกม'
  },
  relic_rush: {
    key: 'relic_rush', title: 'ชิงผลึกข้ามมิติ', icon: '💎',
    desc: 'เก็บผลึกในลานลอยฟ้าแล้วนำกลับแท่นฝากมิติ พุ่งชนแย่งผลึกทองและหลบผู้พิทักษ์ก่อนหมด 60 วิ!',
    hostKeys: '⌨️ พิธีกร: ลูกศร/WASD เดิน • Space/Shift พุ่งตัว (Dash) • Esc พักเกม'
  },
  fair_judgment: {
    key: 'fair_judgment', title: 'ตัดสินอย่างเป็นธรรม', icon: '⚖️',
    desc: 'ทุกคนได้ข้อมูลคนละส่วนในสถานการณ์เดียวกัน คุยแลกเปลี่ยนข้อเท็จจริงและร่วมกันตัดสินให้เป็นธรรมใน 1 นาที!',
    hostKeys: '⌨️ พิธีกร: กดเลข 1–4 เลือกทางออก • คลิกเหตุผล • Enter ยืนยันคำตัดสิน • Esc พักเกม'
  }
};


const EXTERNAL_DEPS = {
  peerjs: {
    version: '1.5.4',
    license: 'MIT',
    primary: 'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js',
    fallback: 'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js'
  },
  qrcodejs: {
    version: '1.0.0',
    license: 'MIT',
    primary: 'https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js',
    fallback: 'https://cdn.jsdelivr.net/npm/qrcodejs@1.0.0/qrcode.min.js'
  },
  fonts: {
    family: 'Kanit + Noto Sans Thai',
    license: 'SIL Open Font License 1.1',
    fallback: 'system-ui, -apple-system, sans-serif'
  }
};

const NETWORK_LIMITS = {
  RATE_WINDOW_MS: 1000,
  MAX_MSGS_PER_SEC: 42,
  MAX_CONTROL_MSGS_PER_SEC: 20,
  MAX_DASH_TAPS_PER_SEC: 18,
  MAX_CHEERS_PER_SEC: 6,
  MAX_RELIC_DASHES_PER_SEC: 4,
  MAX_CHAT_MSGS_PER_SEC: 3,
  MAX_PAYLOAD_BYTES: 2048,
  MAX_MSG_ID_LEN: 64,
  MSG_ID_TTL_MS: 90000,
  MSG_ID_MAX_ENTRIES: 1000,
  SESSION_TOKEN_BYTES: 24,
  SESSION_TOKEN_TTL_MS: 14400000,
  RECONNECT_BASE_MS: 1500,
  RECONNECT_MAX_MS: 10000,
  RECONNECT_MAX_ATTEMPTS: 8,
  HOST_HEARTBEAT_INTERVAL_MS: 2500,
  CLIENT_HEARTBEAT_INTERVAL_MS: 4000,
  CLIENT_WATCHDOG_TIMEOUT_MS: 9000,
  HOST_PLAYER_SILENT_TIMEOUT_MS: 12000,
  HOST_PLAYER_OFFLINE_EXPIRE_MS: 10 * 60 * 1000,
  HOST_ID_RETRY_MAX: 3,
  HOST_ID_RETRY_DELAY_MS: 1600,
  HOST_SESSION_PERSIST_TTL_MS: 1800000,
  ICE_SERVERS: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' }
  ]
};

const OBSTACLE_SPRITES = {
  plank_solid: 'assets/obstacles/obs_plank_solid.png',
  plank_crack: 'assets/obstacles/obs_plank_crack.png',
  shelter_rock: 'assets/obstacles/obs_shelter_rock.png',
  ice_crystal: 'assets/obstacles/obs_ice_crystal.png',
  snowman: 'assets/obstacles/obs_snowman.png',
  boulder: 'assets/obstacles/obs_boulder.png',
  bomb: 'assets/obstacles/obs_bomb.png',
  explosion: 'assets/obstacles/obs_explosion.png'
};

const GAME_GUIDE_DATA = {
  partyFlow: [
    'พิธีกรเปิดหน้าเกมบนจอใหญ่ แล้วกดปุ่ม "📲 คิวอาร์" ให้ผู้เล่นใช้มือถือสแกนหรือเปิดลิงก์เข้าห้อง',
    'ผู้เล่นตั้งชื่อและเลือกตัวละครที่ชอบได้ครบ 52 ตัว (แก๊งตัวป่วน 6 เผ่าพันธุ์ + ตัวละครใหม่ปลอดลิขสิทธิ์ 46 ตัว) พร้อมชมภาพสดทุกด่านบนมือถือ',
    'พิธีกรเพิ่มบอทได้ 3 ระดับความเก่ง โดยบอทแต่ละตัวจะมีบุคลิกเหมือนคนเล่นจริง (สายบุก สายพลิกท้ายเกม สายฮา สายนิ่ง สายล่ก สายไล่ล่าที่ 1)',
    'กดปุ่ม "🚀 เริ่มปาร์ตี้!" ครั้งเดียว ระบบจะรันอัตโนมัติครบทุกเกมพร้อมเพลงประกอบลุ้นระทึกเฉพาะด่านจนประกาศแชมป์บนแท่นรางวัล'
  ],
  modeRules: [
    {
      icon: '🎤', title: 'เวทีอิสระ (ห้องรอและวอร์มอัพ)',
      summary: 'เดินเล่น ทักทาย กระโดด และกดเชียร์เรียกเสียงเฮระหว่างรอเพื่อนเข้าห้อง',
      bullets: [
        'เหมาะสำหรับให้ผู้เล่นลองควบคุมตัวละครก่อนเริ่มแข่งจริง',
        'กดปุ่ม "เชียร์" เพื่อทำท่าดีใจและสะสมแต้มพิเศษได้ทันที',
        'ผู้เล่นที่เข้าห้องทีหลังขณะเกมอื่นกำลังแข่งอยู่ จะชมภาพสดแล้วถูกส่งลงสนามอัตโนมัติในรอบถัดไป'
      ]
    },
    {
      icon: '🎵', title: 'เกม 1: เต้นตามจังหวะสไตล์ออดิชั่น (6–12 รอบ)',
      summary: 'กดปุ่มลูกศร 4 ทิศตามลำดับ แล้วกด Spacebar หรือปุ่ม "⚡ ตบจังหวะ!" ให้ตรงจุดสว่าง!',
      bullets: [
        'แต่ละรอบมีลูกศร 5 ถึง 8 ปุ่ม กดถูกปุ่มจะสว่างนวล กดผิดปุ่มจะหรี่มืดแล้วไปปุ่มถัดไปได้ทันที',
        'พอกดลูกศรครบแถว ปุ่ม "⚡ ตบจังหวะ!" จะสว่างขึ้น ให้กดให้ตรงจุดสว่างบนแถบวิ่งเพื่อรับระดับ PERFECT / GREAT / GOOD',
        'กดครบทุกปุ่มและตบจังหวะได้ PERFECT ติดกันหลายรอบจะสะสมโบนัสคอมโบพุ่งแรง!'
      ]
    },
    {
      icon: '🐱', title: 'เกม 2: เออีไอโอยู (8 บอสสุดป่วน • 45 วินาที)',
      summary: 'ย่องเดินเข้าเส้นชัยให้ไวที่สุด แต่ต้องหยุดนิ่งทันทีเมื่อบอสหันมาจ้อง!',
      bullets: [
        'ไฟเขียว: กดค้างเพื่อเดิน • ไฟเหลือง: เตรียมหยุด • ไฟแดง: ปล่อยมือหยุดนิ่งทันที',
        'มีบอส 8 ตัวพร้อมลูกเล่นเฉพาะตัว: แมวคลั่งท้ายเกม, ปลาหมึกไฟฉาย+หมึกหนืด, มังกรแกล้งหลอก+คลื่นไฟ, ผีลมเย็น, นกฮูกตาไฟ, หุ่นยนต์เลเซอร์คู่, แม่มดน้ำแข็ง และยักษ์ตาเดียวทุบคลื่น',
        'ช่วง 12 วินาทีสุดท้ายเพลงจะเร่งจังหวะเพื่อลุ้นโค้งสุดท้าย!'
      ]
    },
    {
      icon: '🏃', title: 'เกม 3: วิ่งฝ่าด่านข้ามฟาก (ครบ 8 ด่าน / สุ่ม 4 ด่าน)',
      summary: 'บังคับจอยสติ๊กวิ่งฝ่าอุปสรรคสุดโหดทั้ง 8 ด่านให้ถึงเส้นชัยก่อนใคร',
      bullets: [
        '🌉 ด่าน 1–4 คลาสสิก: สะพานไม้ผุ, พายุลมแรง, ลานน้ำแข็งลื่น และดงหินกลิ้งกับระเบิด',
        '⚙️ ด่าน 5 โรงงานสายพานเลื่อน: สลับเลนวิ่งตามสายพานส่งและหลบเฟืองเหล็กหมุน',
        '🏜️ ด่าน 6 ทะเลทรายทรายดูด: อ้อมหลบหลุมทรายดูดที่ดึงเข้ากลางและทำให้เดินช้า',
        '⚡ ด่าน 7–8 ปราสาทเลเซอร์ & สะพานอวกาศ: รอจังหวะลำแสงดับแล้วพุ่งผ่าน และหลบอุกกาบาตในแรงโน้มถ่วงต่ำ!'
      ]
    },
    {
      icon: '💎', title: 'เกม 4: ชิงผลึกข้ามมิติ (60 วินาที)',
      summary: 'เก็บผลึกในสนามลอยฟ้าแล้วนำกลับแท่นฝากซ้าย–ขวา พุ่งชนแย่งผลึกจากคู่แข่งได้!',
      bullets: [
        'ถือผลึกได้สูงสุดครั้งละ 3 ชิ้น — ต้องเดินเข้าแท่นฝากมิติจึงจะได้คะแนน',
        'ผลึกทั่วไป +100 แต้ม • ผลึกทองหายาก +250 แต้ม (มีแสงเด่นรอบตัวและเดินช้าลง 12% เสี่ยงโดนเพื่อนพุ่งชนให้ตก)',
        'ปุ่มพุ่งตัว (Dash) มีคูลดาวน์ 2.2 วินาที ใช้เร่งหนีหรือชนคู่แข่งให้ทำผลึกตก 1 ชิ้นเพื่อแย่งได้',
        'ระวังผู้พิทักษ์ลาดตระเวนกลางสนาม หากชนจะมึนงงและทำผลึกหล่น 1 ชิ้น • ช่วง 10 วินาทีสุดท้ายผลึกทองจะโผล่เพิ่ม!'
      ]
    },
    {
      icon: '⚖️', title: 'เกม 5: ตัดสินอย่างเป็นธรรม (1 นาที)',
      summary: 'ทุกคนเจอสถานการณ์จำลองเดียวกัน แต่ได้รับข้อเท็จจริงคนละส่วนบนมือถือ ต้องคุยกันและเลือกทางออกที่เป็นธรรมที่สุด',
      bullets: [
        'ข้อมูลส่วนตัวแต่ละคนส่งตรงถึงมือถือเจ้าตัวเท่านั้น ไม่โชว์บนจอใหญ่ก่อนหมดเวลา',
        'พูดคุยแลกเปลี่ยนข้อเท็จจริงในวงเพื่อนให้ครบ แล้วเลือกทางตัดสินและเหตุผลหลักก่อนหมดเวลา 60 วินาที',
        'คะแนนทีมคิดจากความเป็นธรรม + เหตุผลตรงข้อเท็จจริง + ความร่วมมือ แล้วเฉลยข้อเท็จจริงครบทุกด้านพร้อมชื่อผู้ถือข้อมูล'
      ]
    }
  ],
  controls: {
    mobile: [
      { mode: '🎤 เวทีอิสระ', action: 'ลากปุ่มวงกลมเพื่อเดินรอบเวที • กด "กระโดด" หรือ "เชียร์" (แสดงท่าทางและเสียง ไม่บวกคะแนน)' },
      { mode: '🎵 เต้นตามจังหวะ', action: 'ดูลำดับลูกศรบนจอสดด้านบน แล้วแตะปุ่ม ▲ ▼ ◄ ► ตามลำดับให้ครบ' },
      { mode: '🐱 เออีไอโอยู', action: 'แตะค้างปุ่มกลมสีเขียวเพื่อเดิน • รีบปล่อยนิ้วทันทีเมื่อขึ้นไฟแดง' },
      { mode: '🏃 วิ่งฝ่าด่าน', action: 'แตะรัวปุ่มสีเหลืองเพื่อเร่งความเร็ว • กดค้างปุ่ม ▲ / ▼ เพื่อหลบขึ้น–ลง' },
      { mode: '💎 ชิงผลึกข้ามมิติ', action: 'ลากวงกลมเพื่อเดินเก็บและฝากผลึก • แตะปุ่มพุ่งตัว (Dash) เพื่อเร่งหรือชนแย่งผลึก' },
      { mode: '⚖️ ตัดสินอย่างเป็นธรรม', action: 'อ่านข้อมูลเฉพาะของคุณบนมือถือ คุยแชร์กับเพื่อน แตะเลือกทางออก + เหตุผล แล้วกดยืนยันก่อนหมด 1 นาที' },
      { mode: '📺 หน้าจอสดเรียลไทม์', action: 'ดูการแข่งขันทุกด่านสดๆ บนมือถือ มีวงสีฟ้าล้อมตัวละครของคุณ และกด "ขยายจอ" หรือหมุนแนวนอนได้' }
    ],
    hostKeyboard: [
      { mode: '🎤 เวทีอิสระ', action: 'ลูกศร ↑↓←→ หรือ W/A/S/D เดิน • Space กระโดด • E หรือ Shift เชียร์' },
      { mode: '🎵 เต้นตามจังหวะ', action: 'กดลูกศร ↑↓←→ หรือ W/A/S/D ตามชุดลูกศรบนจอ' },
      { mode: '🐱 เออีไอโอยู', action: 'กดค้าง Space หรือ → / D เพื่อเดิน • ปล่อยปุ่มเพื่อหยุดนิ่ง' },
      { mode: '🏃 วิ่งฝ่าด่าน', action: 'กดรัว Space หรือ → / D เพื่อวิ่ง • กด ↑↓ หรือ W/S เพื่อหลบขึ้น–ลง' },
      { mode: '💎 ชิงผลึกข้ามมิติ', action: 'ลูกศรหรือ W/A/S/D เดิน • กด Space หรือ Shift พุ่งตัว (Dash)' },
      { mode: '⚖️ ตัดสินอย่างเป็นธรรม', action: 'กดปุ่มแอบดูข้อมูลพิธีกร กดเลข 1–4 เลือกทางออก เลือกเหตุผล แล้วกด Enter ยืนยัน' },
      { mode: '🎛️ คุมปาร์ตี้ & จอยเกม', action: 'กด Esc เพื่อพัก/เล่นต่อ • รองรับจอยเกม (คันโยกซ้ายเดิน/หลบ, ปุ่ม A กระโดด/วิ่ง/ย่อง, ปุ่ม B เชียร์)' }
    ]
  },
  scoring: {
    rawTable: [
      { game: '🎤 เวทีอิสระ', formula: 'โหมดอุ่นเครื่องและทักทาย — กดเชียร์แสดงท่าทาง/เสียง (ได้ 0 คะแนน เพื่อความยุติธรรม)' },
      { game: '🎵 เต้นตามจังหวะ', formula: 'กดครบชุดได้ 100 แต้ม + โบนัสความไวสูงสุด 80 แต้ม + โบนัสคอมโบ +25 แต้มต่อรอบที่ถูกติดกัน (กดผิดหรือหมดเวลาได้ 0)' },
      { game: '🐱 เออีไอโอยู', formula: 'เข้าเส้นชัยอันดับ 1 ได้ 320 แต้ม (อันดับถัดไปลดทีละ 35 แต้ม ขั้นต่ำ 80 แต้ม) • ผู้รอดชีวิตที่ยังไม่ถึงเส้นชัยได้สูงสุด ~120 แต้มตามระยะทาง' },
      { game: '🏃 วิ่งฝ่าด่าน (ต่อ 1 ด่าน)', formula: 'เข้าเส้นชัยอันดับ 1 ได้ 260 แต้ม (อันดับถัดไปลดทีละ 25 แต้ม ขั้นต่ำ 60 แต้ม) • ไม่ถึงเส้นชัยได้ 10–55 แต้มตามระยะทาง' },
      { game: '💎 ชิงผลึกข้ามมิติ', formula: 'ฝากผลึกทั่วไป +100 แต้ม • ผลึกทองหายาก +250 แต้ม • โบนัสฝากต่อเนื่อง +25 ถึง +100 แต้ม (ต้องนำกลับแท่นฝากจึงจะนับคะแนน)' },
      { game: '⚖️ ตัดสินอย่างเป็นธรรม', formula: '70% คะแนนทีม (ความเป็นธรรม 0–600 + เหตุผล 0–250 + ความร่วมมือ 0–150) + 30% ความสอดคล้องของคำตัดสินส่วนตัว' }
    ],
    partyFormula: 'ในโหมด "เริ่มปาร์ตี้!" คะแนนดิบของแต่ละเกมจะถูกปรับฐานให้เต็ม 1,000 แต้มเท่ากันทุกเกม (60% จากสัดส่วนคะแนนเทียบที่ 1 ของเกมนั้น + 40% จากโบนัสอันดับ) เพื่อไม่ให้เกมใดเกมหนึ่งแต้มเฟ้อกว่าเกมอื่น หากทุกคนได้ 0 จะได้รับคะแนนมีส่วนร่วมคนละ 100 แต้ม',
    tieBreakers: [
      '1. คะแนนมาตรฐานรวมปาร์ตี้ (สูงกว่าชนะ)',
      '2. จำนวนเกมที่คว้าอันดับ 1 ร่วมหรือเดี่ยว (มากกว่าชนะ)',
      '3. คะแนนสูงสุดที่ทำได้ในเกมใดเกมหนึ่ง (สูงกว่าชนะ)',
      '4. คะแนนดิบสะสมรวมทั้งหมด (สูงกว่าชนะ)',
      '5. เรียงตามตัวอักษรชื่อผู้เล่นเพื่อความเป็นธรรมและคงที่'
    ],
    botPolicy: 'ค่าเริ่มต้นในโหมดปาร์ตี้จะไม่นำบอทขึ้นแท่นรางวัลเมื่อมีผู้เล่นจริงอยู่ (สามารถเปิด–ปิดนโยบายนี้ได้ในหน้าตั้งค่า)'
  }
};
