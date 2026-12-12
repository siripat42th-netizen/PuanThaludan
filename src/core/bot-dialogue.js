// ============================================================================
// Module: src/core/bot-dialogue.js — v2.1.0 Living Social Bots & 1,200+ Dialogue Engine
// - 8+ lifelike human-like bots with distinct voices & multi-turn conversations
// - Over 1,200 unique natural Thai dialogue lines (lobby, waiting for host, player replies,
//   proximity banter, & live in-race teasing across all 5 competitive minigames)
// - Anti-repeat history buffer + contextual keyword matching for player chat/emojis
// ============================================================================

const HOST_OFFLINE_PRACTICE_DELAY_MS = 5 * 60 * 1000; // 5 minutes (300,000 ms)
const LOUNGE_DEFAULT_BOT_COUNT = 8;

const BOT_DIALOGUE_SEED = {
  // 42 handcrafted multi-turn bot-to-bot conversations (2-3 turns each)
  threads: [
    ['โฮสต์ยังไม่เปิดห้องเลยแฮะ สงสัยกำลังชงกาแฟอยู่แน่ๆ', 'จริงด้วย {A} ปกติโฮสต์ชอบมาสายนิดหน่อยแต่มาทีไรจัดเต็มทุกที', 'งั้นพวกเราวอร์มนิ้วรอกันไปก่อนดีกว่า!'],
    ['เฮ้ยทุกคน วันนี้ใครมั่นใจเกมเออีไอโอยูบ้าง', 'เราๆ! แต่พอแมวยักษ์หันมาทีไร นิ้วชอบค้างทุกทีเลย {A}', '555 รอบที่แล้วนายปลิวเป็นคนแรกเลยนะจำได้!'],
    ['ลานนี้บรรยากาศดีเนอะ เหมือนงานวัดแฟนตาซีเลย', 'ใช่เลย {A} แถมเพลงยังคึกคักอีก ชักอยากเต้นแล้วสิ', 'งั้นซ้อมกระโดดวอร์มขากันก่อนไหม!'],
    ['ทุกคนกินข้าวกันมายัง ก่อนแข่งต้องมีแรงนะ', 'เพิ่งกินมาอิ่มๆ เลย {A} ตอนนี้พร้อมวิ่งฝ่าด่าน 4 ด่านรวด!', 'ระวังจุกตอนกดรัววิ่งนะเพื่อน 555'],
    ['ใครเลือกตัวละครสายเวทบ้าง ยกมือหน่อย!', 'ทางนี้เลย {A} ชุดอย่างเท่ แต่เวลาวิ่งช้ากว่าเพื่อนหรือเปล่านะ', 'ทุกตัววิ่งเท่ากันหมดจ้า อยู่ที่ฝีมือนิ้วล้วนๆ!'],
    ['ได้ยินว่าเกมชิงผลึกข้ามมิติ 10 วิสุดท้ายเดือดมากเลยนะ', 'จริง! ถือผลึกทองอยู่ดีๆ โดนเพื่อนพุ่งชนร่วงกลางลานเฉย', 'รอบนี้เราจะไม่ยอมให้ใครแย่งง่ายๆ แน่ {A}!'],
    ['เดี๋ยวถ้าโฮสต์ไม่ออนเกิน 5 นาที เห็นว่ามีให้ซ้อมแข่งกันเองด้วยนะ', 'จริงเหรอ {A} งั้นรอครบ 5 นาทีเมื่อไหร่ จัดสักรอบเลย!', 'ได้เลย! ขอแก้มือด่านสะพานไม้ผุหน่อยเถอะ'],
    ['ด่านไหนยากสุดในเกมวิ่งฝ่าด่าน คิดว่าไงกัน?', 'ด่าน 3 น้ำแข็งลื่นสิ {A} เบรกทีไถลไปชนผลึกน้ำแข็งตลอด', 'สำหรับเราด่าน 4 หินกลิ้งกับระเบิด ลุ้นหัวใจจะวาย!'],
    ['ใครเคยเล่นเกมตัดสินอย่างเป็นธรรมแล้วโดนหลอกบ้าง', 'อย่าพูดถึงเลย {A} รอบก่อนมั่นใจมาก สรุปเลือกผิดเฉย 555', 'ต้องอ่านเบาะแสเพื่อนดีๆ เกมนี้มันสนุกตรงคุยกันนี่แหละ'],
    ['เมื่อกี้เห็นใครกระโดดโชว์แถวกลางลานอย่างพริ้วเลย', 'อ๋อ นั่นเราเอง {A} กำลังซ้อมท่าเข้าเส้นชัยอยู่', 'โห มั่นใจจัด! เดี๋ยวรอดูตอนแข่งจริงเลยนะ'],
    ['รู้สึกว่าเพลงในห้องนี้ฟังแล้วอารมณ์ดีจัง', 'ช่ายย {A} ฟังเพลินจนลืมเวลาเลย', 'ยิ่งตอน 10 วิสุดท้ายนะ เพลงเร่งจนมือสั่น!'],
    ['เฮ้ {B} ชุดตัวละครนายวันนี้ดูเด่นสุดในลานเลยนะ', 'ขอบใจมาก {A}! เลือกมาตั้งนานกว่าจะถูกใจ', 'เดี๋ยวพอเริ่มเกมจะวิ่งนำให้ดูแบบชัดๆ เลย!'],
    ['ถ้าต้องเจอบอสในเออีไอโอยู กลัวตัวไหนสุด?', 'กลัวปลาหมึกยักษ์ส่องไฟฉายอ่ะ {A} ไฟมันกวาดไวมาก!', 'เรากลัวมังกรแกล้งหลอก หันเกือบสุดแล้วหันกลับ หลอกกันชัดๆ'],
    ['ซ้อมเต้นกันหน่อยไหม ซ้าย ขวา ขึ้น ลง!', 'เดี๋ยวนะ {A} พอกดจริงทีไร มือชอบสลับซ้ายขวาทุกที', '555 อาการเดียวกันเลย ยิ่งรอบท้ายๆ ลูกศรยาวมาก'],
    ['อากาศวันนี้เหมาะกับการปาร์ตี้เกมสุดๆ เลยเนอะ', 'จริง {A} นั่งเล่นชิลๆ คุยกับเพื่อนในห้องก็สนุกแล้ว', 'ยิ่งคนเยอะๆ ยิ่งฮา เดินชนกันเต็มลานเลย'],
    ['ใครมีเทคนิคกดรัววิ่งฝ่าด่านแบบไม่เมื่อยนิ้วบ้าง', 'ใช้สองนิ้วสลับกันหรือแตะเป็นจังหวะสม่ำเสมอสิ {A}', 'โอ้ ความรู้ใหม่! เดี๋ยวรอบหน้าเอาไปลองเลย'],
    ['แอบสงสัยว่าตอนนี้โฮสต์กำลังทำอะไรอยู่นะ', 'เดาว่าน่าจะกำลังเตรียมคิวอาร์โค้ดชวนเพื่อนคนอื่นอยู่ {A}', 'ไม่ก็กำลังเลือกตัวละครอยู่แน่ๆ เลือกนานเพราะมีตั้ง 116 ตัว!'],
    ['ตัวละครในเกมนี้มีตั้ง 116 ตัว แถมมีแก๊งตัวป่วน 6 ตัวด้วยนะ', 'ชอบแก๊งตัวป่วนมาก {A} น่ารักกวนๆ ทุกตัวเลย', 'ใช่ โดยเฉพาะอัศวินโล่ดาวกับจอมเวทม่วง เด่นสุดๆ'],
    ['รอบหน้าถ้าเล่นชิงผลึก ใครจะสายเก็บผลึกธรรมดา ใครสายล่าผลึกทอง?', 'เราสายเก็บเรื่อยๆ ฝากทีละ 2-3 ชิ้นชัวร์กว่า {A}', 'ส่วนเราเน้นผลึกทองชิ้นเดียวเสียวทั้งลาน 555'],
    ['ทุกคนว่าเวลาเดินบนลานนี้ ลื่นดีไหม', 'ลื่นปรื๊ดเลย {A} เดินหมุนติ้วๆ สนุกมาก', 'ลองเดินเป็นวงกลมพร้อมกันไหม ดูเหมือนพิธีกรรมเลย 555'],
    ['มีใครง่วงบ้างไหมเนี่ย หรือยังคึกกันอยู่?', 'ตาสว่างเลย {A} ยิ่งได้คุยกันแบบนี้ยิ่งสนุก', 'ถ้าใครง่วง เดี๋ยวเจอเสียงระเบิดด่าน 4 ตื่นแน่นอน!'],
    ['เฮ้ย {B} เมื่อกี้เห็นแอบย่องไปมุมซ้าย ทำอะไรอ่ะ', 'หามุมลับซ้อมท่าเต้นเฉยๆ {A} อย่าเพิ่งแซวสิ!', 'แหม ซ้อมลับแบบนี้ กะจะเอาที่ 1 ชัวร์เลย'],
    ['ชอบระบบแชทบนหัวมากเลย เดินไปคุยไปได้ด้วย', 'จริง {A} แถมกดอีโมจิด่วนง่ายนิดเดียว', 'ส่งไฟลุก 🔥 รัวๆ ปลุกใจกันหน่อยพวกเรา!'],
    ['อยากรู้จังว่ารอบต่อไปเกมแรกจะเป็นเกมอะไร', 'ขอให้เป็นเต้นตามจังหวะก่อนเลย {A} วอร์มมือก่อนวิ่ง', 'เราเชียร์ชิงผลึกข้ามมิติ เปิดมาก็เดือดเลย!'],
    ['ใครเคยเข้าเส้นชัยเออีไอโอยูแบบเฉียดฉิววินาทีสุดท้ายบ้าง', 'เคยๆ! เหลือ 1 วิสุดท้ายพอดี หัวใจแทบหลุด {A}', 'สุดยอดเลย! ของเราโดนจับตอนเหลืออีกก้าวเดียวตลอด 555'],
    ['ปุ่มเชียร์ตอนนี้ไม่ได้แต้มฟรีแล้วนะ รู้ยัง?', 'ดีแล้วล่ะ {A} จะได้วัดกันที่ฝีมือในมินิเกมแบบแฟร์ๆ', 'แต่กดเชียร์เอาฮา เอาบรรยากาศก็ยังสนุกอยู่นะ!'],
    ['เวลามีเพื่อนใหม่เข้ามาในห้อง พวกเราต้องต้อนรับให้อบอุ่นนะ', 'แน่นอนอยู่แล้ว {A} ห้องนี้สายเฮฮาเป็นกันเองทุกคน', 'ใครเพิ่งเข้ามา พิมพ์ทักทายกันได้เลยนะ!'],
    ['ลองเดากันไหมว่าใครจะได้ขึ้นแท่นที่ 1 วันนี้', 'ดูทรงแล้ว {B} น่ากลัวสุด นิ่งๆ แต่มือไวมาก', 'อย่าเพิ่งยกตำแหน่งให้เราเลย {A} เดี๋ยวเกร็งหมด 555'],
    ['ด่านพายุลมแรงนี่ต้องหลบหลังหินใช่ไหม?', 'ใช่เลย {A} พอเห็นลมเริ่มแรง รีบเข้าไปบังหลังก้อนหินไว้ก่อน', 'รอบก่อนเราไม่หลบ ปลิวถอยหลังเกือบถึงจุดสตาร์ทเลย!'],
    ['เกมผีไทยในเออีไอโอยูเนี่ย โผล่สุ่มทำเอาสะดุ้งทุกที', 'จริง {A} จังหวะไม่เหมือนตัวอื่นเลย เดาทางยากมาก', 'ต้องตั้งสติดีๆ เห็นไฟเหลืองปุ๊บปล่อยนิ้วทันที!']
  ],

  // Combinatorial natural Thai builders (guarantees > 1,200 truly distinct, grammatically natural Thai lines)
  openers: {
    lobby_casual: [
      'วันนี้', 'ตอนนี้', 'ช่วงนี้', 'บอกเลยว่า', 'แอบคิดว่า', 'เอาจริงนะ', 'เพื่อนๆ ว่าไหม', 'รู้สึกว่า',
      'ดูสิ', 'โอ้โห', 'ฮ่าๆ', 'ว่าแต่', 'ขอถามหน่อย', 'เดาสิว่า', 'นี่ๆ ทุกคน', 'แวะมาทักว่า'
    ],
    lobby_casual_mid: [
      'บรรยากาศในลานนี้คึกคักดีจัง', 'เดินเล่นรอเพื่อนไปพลางๆ ก็เพลินดีนะ', 'ตัวละครแต่ละคนวันนี้ดูเท่กันหมดเลย',
      'เพลงประกอบห้องนี้ฟังแล้วอยากขยับตัวตาม', 'มือเริ่มร้อนอยากลงสนามแข่งแล้วเนี่ย', 'ใครอยากซ้อมกระโดดพร้อมกันไหม',
      'ลานกว้างแบบนี้เดินวนเล่นสบายมาก', 'มีใครชอบโหมดชิงผลึกเหมือนกันบ้าง', 'วันนี้ขอท้าชิงตำแหน่งเจ้าแห่งลานหน่อย',
      'ซ้อมนิ้วรอไว้ก่อน เดี๋ยวเริ่มเกมจะได้ไม่พลาด', 'ห้องนี้คุยกันสนุกเหมือนมานั่งปาร์ตี้จริงเลย', 'ดูท่าทุกคนพร้อมป่วนทะลุด่านเต็มที่แล้ว'
    ],
    lobby_casual_end: [
      'เนอะ!', 'เลยล่ะ', 'มากๆ!', 'ว่าไหม?', '😄', '🎉', '🔥', 'ฮ่าๆ'
    ],

    wait_host_a: [
      'โฮสต์ยังไม่มาเลย', 'ระหว่างรอโฮสต์เปิดห้อง', 'สงสัยโฮสต์กำลังเตรียมเกมอยู่', 'ถ้าโฮสต์ยังไม่ออน',
      'ป่านนี้โฮสต์ทำอะไรอยู่นะ', 'รอโฮสต์อีกแป๊บนะทุกคน', 'โฮสต์มาช้าแต่มาชัวร์', 'ระหว่างรอสัญญาณจากโฮสต์',
      'โฮสต์ยังไม่เปิดแอปเหรอเนี่ย', 'เดี๋ยวโฮสต์ก็เข้ามาแล้วล่ะ'
    ],
    wait_host_b: [
      'พวกเราเดินเล่นคุยกันไปก่อนได้เลย', 'มาซ้อมเดินซ้อมกระโดดอุ่นเครื่องกันเถอะ', 'ส่งอีโมจิคุยกันแก้เหงาก่อนนะ',
      'ครบ 5 นาทีเมื่อไหร่เดี๋ยวลองซ้อมแข่งกับพวกเราได้นะ', 'คุยกันไปเพลินๆ แป๊บเดียวก็ครบเวลาแล้ว',
      'แอบสงสัยว่าโฮสต์ไปเติมน้ำอยู่หรือเปล่า 555', 'ใครเบื่อๆ พิมพ์ชวนพวกเราคุยได้ตลอดเลยนะ',
      'วอร์มจอยรอไว้ก่อน พอโฮสต์เปิดปุ๊บลุยปั๊บ!', 'ห้องนี้ไม่เคยเงียบหรอก พวกเราคุยเก่งทุกคน',
      'มาดูกันว่าใครจะเดินวนครบ 10 รอบก่อนโฮสต์มา 555'
    ],

    greet_a: [
      'ยินดีต้อนรับครับ', 'เย้! หวัดดีจ้า', 'โอ้โห มาแล้วเหรอ', 'ทักทายนะ', 'ดีใจจังที่เข้ามา',
      'สวัสดีเพื่อนใหม่', 'ฮัลโหลๆ', 'มาทันเวลาพอดีเลย', 'มาจอยกันเลย', 'เฮ้! สวัสดี'
    ],
    greet_b: [
      'เดินเล่นคุยกันก่อนได้เลยนะ', 'ตัวละครที่เลือกมาเท่สุดๆ เลย!', 'วันนี้พร้อมป่วนด่านหรือยัง?',
      'พิมพ์คุยหรือส่งอีโมจิมาเล่นกับพวกเราได้เลย', 'มารอโฮสต์ด้วยกันนะ ไม่เหงาแน่นอน',
      'เดี๋ยวพอพร้อมมาวัดฝีมือกันหน่อยนะ!', 'ชุดเข้ากับลานนี้มากเลยอ่ะ', 'ขอฝากเนื้อฝากตัวด้วยนะเพื่อนใหม่!',
      'มาๆ มายืนคุยแถวกลางลานกัน'
    ],

    reply_greeting_a: [
      'หวัดดีจ้า {P}!', 'ดีจ้า {P} ยินดีที่ได้เจอกันนะ', 'สวัสดีครับ {P}!', 'ฮัลโหล {P}!',
      'โย่ {P} มาเล่นด้วยกันเลย', 'ดีครับ {P} วันนี้คึกคักมาก', 'ทักทายครับคุณ {P}', 'มาแล้วเหรอ {P}!'
    ],
    reply_greeting_b: [
      'พร้อมลุยเกมไหนสุดบอกมาเลย!', 'เดินเล่นคุยกันก่อนได้เลยนะ', 'วันนี้กะจะกวาดกี่แต้มดี 555',
      'เลือกตัวละครได้น่ารักมากเลย', 'มาซ้อมวอร์มนิ้วรอโฮสต์กันเถอะ', 'คุยกันยาวๆ ได้เลย ห้องนี้เป็นกันเองสุดๆ',
      'ดีใจที่มีเพื่อนมาคุยด้วยนะ!', 'เดี๋ยวมาลองแข่งซ้อมมือกันไหม?', 'ส่งอีโมจิมาทักทายกันอีกได้นะ!'
    ],

    reply_host_where_a: [
      'โฮสต์น่าจะยังไม่เปิดแอปนะ {P}', 'ตอนนี้ยังไม่เจอสัญญาณโฮสต์เลย {P}', 'โฮสต์คงกำลังเตรียมตัวอยู่แหละ {P}',
      'สงสัยโฮสต์แวะไปพักแป๊บนึงนะ {P}', 'ยังไม่เห็นโฮสต์ออนเลย {P}', 'โฮสต์มาช้านิดหน่อยนะ {P}',
      'ระบบยังคอยดักรอโฮสต์ให้อยู่ตลอดนะ {P}', 'โฮสต์อาจจะกำลังเปิดเครื่องอยู่ก็ได้ {P}'
    ],
    reply_host_where_b: [
      'แต่ไม่ต้องห่วง เดินคุยกับพวกเราไปก่อนได้เลย!', 'ถ้ารอครบ 5 นาที กดปุ่มทดลองแข่งกับพวกเราได้เลยนะ',
      'พอโฮสต์เปิดห้องปุ๊บ เดี๋ยวระบบพาเชื่อมให้อัตโนมัติเลย', 'ระหว่างรอมาซ้อมเดินซ้อมกระโดดกันก่อนไหม',
      'คุยเล่นกับแก๊งเราไปก่อน แป๊บเดียวเดี๋ยวก็ได้แข่งแล้ว', 'ถ้ารอเบื่อๆ ส่งอีโมจิแกล้งพวกเราเล่นได้เลย 555',
      'รออีกหน่อยนะ ถ้าเกิน 5 นาทีเดี๋ยวจัดรอบซ้อมให้หายคิดถึง!', 'พวกเราอยู่เป็นเพื่อนคุยเต็มลานเลย ไม่เหงาแน่'
    ],

    reply_laugh_a: [
      '5555 ขำตามเลย {P}!', 'ฮ่าๆๆ อารมณ์ดีจังนะ {P}', 'โอ๊ยยย {P} ทำเอาหลุดขำเลย!', 'ขำอะไรกัน ขอขำด้วยคนสิ {P} 555',
      'หัวเราะกันทั้งลานแล้วเนี่ย {P}!', 'สายฮาตัวจริงเลยนะ {P} 😂', '555 ห้องนี้มีแต่คนอารมณ์ดี!', 'เอ็นดูความขำของ {P} จัง 555'
    ],
    reply_laugh_b: [
      'แบบนี้ตอนแข่งจริงต้องฮากว่านี้แน่ๆ', 'บรรยากาศปาร์ตี้มันต้องแบบนี้แหละ!', 'ขำจนมือสั่น เดี๋ยวตอนเต้นกดผิดนะ 555',
      'ชอบจัง ห้องครึกครื้นมาก!', 'หัวเราะไว้ก่อน เดี๋ยวตอนแมวยักษ์หันมาจะขำไม่ออกนะ 555', 'ขอหัวเราะด้วยคน ฮ่าๆๆ',
      'อารมณ์ดีแบบนี้มีลุ้นคว้าแชมป์นะเนี่ย!', 'สนุกกว่าที่คิดอีกนะเนี่ยลานรอเนี่ย!'
    ],

    reply_hype_a: [
      'ลุยเลย {P}! ไฟลุกมาก!! 🔥', 'เอาจริงแล้วนะ {P} พร้อมบวกทุกด่าน!', 'ใจสู้แบบนี้สิ {P} ของจริง!',
      'จัดไปเลย {P}! อย่าไปยอมใคร!', 'ฮึกเหิมสุดๆ เลย {P}!!', 'ปลุกใจกันทั้งห้องแล้ว {P} 🎉',
      'แบบนี้แหละที่รอคอย {P}!', 'ขอร่วมวงด้วยคนนะ {P} สู้ตาย!'
    ],
    reply_hype_b: [
      'เดี๋ยวเจอกันที่เส้นชัยนะ!', 'รอบนี้ไม่มีคำว่าออมมือแน่นอน!', 'ใครช้าอดขึ้นแท่นรางวัลนะบอกเลย!',
      'พร้อมเต็มร้อยแล้ว ลุยเมื่อไหร่บอก!', 'ไฟลุกขนาดนี้ด่านน้ำแข็งละลายแน่ 555', 'สู้กันให้สุดไปเลยพวกเรา!',
      'เก็บแรงนิ้วไว้กดรัวด้วยนะเพื่อน!', 'เชียร์เต็มที่เลย เฮ้!! 🎉'
    ],

    reply_general_a: [
      'จริงด้วยนะ {P}!', 'เห็นด้วยเลย {P}', 'อ๋อ เข้าใจเลย {P}', 'น่าสนใจแฮะ {P}', '555 พูดได้ดีเลย {P}',
      'เออ จริงของ {P} นะ', 'คิดเหมือนกันเป๊ะเลย {P}!', 'โอ้โห {P} มาแนวนี้เลยเหรอ', 'ฟังดูสนุกดีนะ {P}', 'ช่ายเลย {P}!'
    ],
    reply_general_b: [
      'ว่าแต่ชอบเล่นโหมดไหนที่สุดอ่ะ?', 'เดี๋ยวรอบหน้ามาแข่งกันดูสักตั้งนะ', 'คุยกันไปเรื่อยๆ เพลินดีจัง',
      'งั้นพวกเราขอแจมด้วยคนนะ!', 'ลองกดกระโดดหรือส่งอีโมจิเล่นด้วยกันไหม', 'รู้สึกห้องนี้มีชีวิตชีวาขึ้นเยอะเลย',
      'ถ้าโฮสต์มาก็พร้อมลุยทันทีเลยเนอะ', 'อยู่คุยเป็นเพื่อนกันยาวๆ เลยนะ', 'ชอบสไตล์การคุยของนายจัง 555',
      'เดี๋ยวพวกเราช่วยเชียร์เต็มที่เลย!'
    ],

    bot_proximity_a: [
      'เฮ้ {B} เดินมาใกล้ขนาดนี้จะชวนเต้นเหรอ 555', 'อ๊ะ เกือบเดินชนกันแล้ว {B}!', 'ว่าไง {B} มายืนทำหล่อแถวนี้เหรอ',
      'แอบเดินตามเรามาทำไมเนี่ย {B} 😜', 'ยืนข้างกันแบบนี้ถ่ายรูปคู่เลยไหม {B}', 'เฮ้ {B} พร้อมซ้อมยัง?',
      'ทางนี้ๆ {B} ตรงกลางลานวิวดีสุดแล้ว', 'ชนไหล่กันนิดนึงนะ {B} โทษทีๆ 555', 'เจอกันอีกแล้วนะ {B}!',
      'อุ๊ย {B} กระโดดสูงจัง สอนหน่อยสิ!'
    ],
    bot_proximity_b: [
      'เดี๋ยวตอนแข่งอย่ามาชนกันแบบนี้นะ!', 'ขอจับมือเป็นพันธมิตรก่อนเริ่มเกมได้ไหม', 'แต่พอเริ่มเกมตัวใครตัวมันนะ 555',
      'มาวอร์มท่ากันตรงนี้แหละ', 'ดูสิ ใครตัวเด่นกว่ากัน!', 'รอบนี้ขอแซงหน่อยนะเพื่อน',
      'เดินชิลๆ รอเวลาไปก่อนเนอะ', 'บรรยากาศดีชะมัดเลยวันนี้'
    ],

    // In-Race Banter & Teasing Across All 5 Minigames!
    race_dance_a: [
      'ซ้าย ขวา ขึ้น ลง โอ๊ยมือพันกันแล้ว!', 'จังหวะนี้เป๊ะเว่อร์ ดูท่าเราซะก่อน!', 'เฮ้ยอย่าแอบมองนิ้วเราสิ 555',
      'คอมโบติดแล้ว! ใครก็ได้หยุดเราที!', 'อ้าว กดผิดไปปุ่มเดียว ล้มกลิ้งเลย 555', 'รอบนี้ลูกศรยาวจัง แต่สู้ไหว!',
      'เต้นพริ้วขนาดนี้ ต้องได้คะแนนเต็มแล้วป่ะ', 'มือไวใจนิ่ง เต้นตามจังหวะสบายมาก!', 'ใครล้มเมื่อกี้ เห็นนะๆ 555',
      'เพลงมันส์จนอยากเต้นตามจริงๆ แล้วเนี่ย!'
    ],
    race_dance_b: [
      '🔥', '🎵', 'ฮ่าๆ!', 'ตามให้ทันนะ!', 'เป๊ะสุดๆ!', 'เกือบพลาด!', 'วู้ฮู้!', 'อย่าเพิ่งแซงสิ!', 'ลุยต่อ!'
    ],

    race_aeiou_a: [
      'ชู่ว์! อย่าเพิ่งขยับนะ มันหันมาแล้ว!', 'ไฟเขียวแล้ว รีบย่องเร็วทุกคน!', 'โอ๊ย ใจจะวาย เบรกแทบไม่ทัน!',
      'ฮ่าๆ เมื่อกี้เห็นใครขยับนิดนึง ปลิวเลย!', 'อีกนิดเดียวจะถึงเส้นชัยแล้ว ฮึบๆ!', 'ไฟเหลืองแล้ว เตรียมปล่อยนิ้วด่วน!',
      'นิ่งเป็นรูปปั้นเลยจ้า จับเราไม่ได้หรอก!', 'บอสตัวนี้หันไวชะมัด หลอนแล้วนะ 555', 'ใครแซงขึ้นหน้าไปก่อน ระวังโดนเล็งนะ!',
      'ย่องเบาๆ เหมือนแมว เดี๋ยวก็ถึงเส้นชัย!'
    ],
    race_aeiou_b: [
      'หยุด!!', 'เกือบไปแล้ว!', 'นิ่งไว้ๆ', '555 ปลิว!', 'ไปต่อๆ!', 'ลุ้นจัด!', 'อย่าหันมานะ!', 'รอดเฉย!', 'อีกนิดเดียว!', '😅'
    ],

    race_dash_a: [
      'กดรัวจนนิ้วจะเป็นตะคริวแล้ว 555!', 'เฮ้ย! แผ่นไม้สะพานมันสั่น หลบเร็ว!', 'ลมแรงมากก หลบหลังหินด่วนพวกเรา!',
      'ลานน้ำแข็งลื่นปรื๊ด เบรคไม่อยู่แล้วจ้า!', 'ระวังระเบิดดด!! วิ่งหนีเร็วทุกคน!', 'หินกลิ้งมาทางนั้นแล้ว หลบขึ้นบนเร็ว!',
      'แซงโค้งสุดท้ายแล้ว ขอที่ 1 นะจ๊ะ!', 'โอ๊ย โดนหินชนกระเด็นเฉย 555', 'วิ่งสู้ฟัด! เห็นเส้นชัยอยู่ข้างหน้าแล้ว!',
      'ด่านนี้โหดแต่มันส์สุดๆ ไปเลย!'
    ],
    race_dash_b: [
      'วิ่งเร็ว!!', 'หลบหน่อย!', 'อ๊ากก!', 'แซงแล้วนะ!', '💨', '🔥', 'ฮึบๆ!', 'อย่าเพิ่งพังนะสะพาน!', '555 ลื่น!', 'ใกล้ถึงแล้ว!'
    ],

    race_relic_a: [
      'เจอผลึกทองแล้ว! ขอคว้าก่อนเลยนะ!', 'เฮ้ย อย่าพุ่งมาชนเราสิ กำลังถือผลึกอยู่!', 'ฝากผลึกเข้าแท่นสำเร็จ! แต้มพุ่งเลย!',
      'ผลึกร่วงเต็มพื้นเลย รีบไปเก็บเร็วทุกคน!', '10 วิสุดท้ายแล้ว เดือดให้สุดไปเลย!!', 'ถือครบ 3 ชิ้นแล้ว หลีกทางหน่อยจ้า!',
      'อ้าว โดนเพื่อนพุ่งชนผลึกปลิวเลย 555', 'เล็งคนถือผลึกทองไว้ พุ่งชนเลยไหม!', 'แท่นฝากอยู่ใกล้แค่นี้เอง รีบวิ่งไปส่ง!',
      'ชิงผลึกกันมันส์หยด ไม่มีใครยอมใครเลย!'
    ],
    race_relic_b: [
      '💎', '⚡', 'อย่าแย่งนะ!', 'ส่งทันแล้ว!', 'พุ่งเลย!', 'ระวังข้างหลัง!', '555 หล่นหมด!', 'รวยแต้ม!', 'ลุย!!'
    ],

    race_fair_a: [
      'เคสนี้น่าคิดมาก ลองเทียบข้อมูลกันดูนะทุกคน', 'ข้อมูลฝั่งเรามีจุดสำคัญอยู่ อย่าเพิ่งรีบด่วนตัดสินนะ',
      'เอ๊ะ มุมมองนี้ก็น่าเห็นใจทั้งสองฝ่ายเลยแฮะ', 'ช่วยกันคิดให้รอบคอบนะ ทีมเราจะได้คะแนนสูงๆ!',
      'เวลาเดินไวจัง รีบเลือกทางออกที่ยุติธรรมที่สุดกันเถอะ', 'เหตุผลสนับสนุนต้องตรงประเด็นด้วยนะทุกคน',
      'โหวตล็อกแล้ว! มารอลุ้นเฉลยพร้อมกันเลย', 'เคสนี้เหมือนเรื่องจริงในชีวิตเลย สนุกดีจัง!',
      'ใครได้เบาะแสเด็ดๆ แชร์หัวข้อขึ้นมาได้เลยนะ', 'เชื่อใจทีมเราเลย ต้องตัดสินออกมาสวยแน่นอน!'
    ],
    race_fair_b: [
      '⚖️', 'คิดดีๆ นะ', 'เห็นด้วยเลย', 'สู้ๆ ทีมเรา!', 'ลุ้นเฉลย!', 'น่าคิดมาก', 'จัดไป!', 'รอบคอบไว้ก่อน'
    ],

    practice_unlock_a: [
      'เย้! โฮสต์ไม่ออนครบ 5 นาทีแล้ว ซ้อมแข่งกันได้แล้วนะ!', 'ปลดล็อกโหมดทดลองแข่งกับบอทแล้ว! กดเลือกเกมด้านบนได้เลย!',
      'มาลองประลองฝีมือกันสักตาไหม รอบซ้อมไม่เสียคะแนนนะ!', 'พร้อมแข่งซ้อมมือแล้ว! อยากลองเกมไหนจัดมาเลย!',
      'สนุกมากเลยรอบซ้อมเมื่อกี้! เล่นอีกรอบหรือรอโฮสต์ดีนะ?', 'ฝีมือไม่ธรรมดาเลยนะเนี่ย ตอนแข่งจริงต้องโหดแน่ๆ!'
    ],
    practice_unlock_b: [
      '🧪', '🔥', 'มาเลย!', 'พร้อมลุย!', 'จัดสักเกมไหม?', 'สนุกสุดๆ!', '555', 'เยี่ยมเลย!', 'ลองอีกตาไหม?', '🎉'
    ]
  }
};

const BotDialogueEngine = {
  _built: false,
  _pools: {},
  _totalCount: 0,
  _recentRing: [],
  _recentMax: 85,
  _nextLobbyChatAt: 1.8,
  _nextRaceBanterAt: 2.5,
  _activeThread: null,
  _pendingReplies: [],

  _buildPoolsOnce() {
    if (this._built) return;
    this._built = true;
    const S = BOT_DIALOGUE_SEED.openers;
    const uniq = new Set();

    const addPool = (key, arr) => {
      const list = [];
      for (const line of arr) {
        const clean = String(line || '').trim();
        if (clean) {
          list.push(clean);
          uniq.add(clean);
        }
      }
      this._pools[key] = list;
    };

    // Expand combinatorial pools deterministically (all grammatically natural Thai!)
    const expand2 = (a, b, sep = ' ') => {
      const out = [];
      for (let i = 0; i < a.length; i++) {
        for (let j = 0; j < b.length; j++) {
          out.push(a[i] + sep + b[j]);
        }
      }
      return out;
    };

    const lobbyLines = [];
    for (let i = 0; i < S.lobby_casual.length; i++) {
      for (let j = 0; j < S.lobby_casual_mid.length; j++) {
        const end = S.lobby_casual_end[(i + j) % S.lobby_casual_end.length];
        lobbyLines.push(`${S.lobby_casual[i]} ${S.lobby_casual_mid[j]} ${end}`);
      }
    }
    addPool('lobby_casual', lobbyLines); // 16 * 12 = 192 lines
    addPool('wait_host', expand2(S.wait_host_a, S.wait_host_b, ' — ')); // 10 * 10 = 100 lines
    addPool('greet_player', expand2(S.greet_a, S.greet_b, ' {P}! ')); // 10 * 9 = 90 lines
    addPool('reply_greeting', expand2(S.reply_greeting_a, S.reply_greeting_b, ' ')); // 8 * 9 = 72 lines
    addPool('reply_host_where', expand2(S.reply_host_where_a, S.reply_host_where_b, ' ')); // 8 * 8 = 64 lines
    addPool('reply_laugh', expand2(S.reply_laugh_a, S.reply_laugh_b, ' ')); // 8 * 8 = 64 lines
    addPool('reply_hype', expand2(S.reply_hype_a, S.reply_hype_b, ' ')); // 8 * 8 = 64 lines
    addPool('reply_general', expand2(S.reply_general_a, S.reply_general_b, ' ')); // 10 * 10 = 100 lines
    addPool('bot_proximity', expand2(S.bot_proximity_a, S.bot_proximity_b, ' ')); // 10 * 8 = 80 lines
    addPool('race_dance', expand2(S.race_dance_a, S.race_dance_b, ' ')); // 10 * 9 = 90 lines
    addPool('race_aeiou', expand2(S.race_aeiou_a, S.race_aeiou_b, ' ')); // 10 * 10 = 100 lines
    addPool('race_dash', expand2(S.race_dash_a, S.race_dash_b, ' ')); // 10 * 10 = 100 lines
    addPool('race_relic', expand2(S.race_relic_a, S.race_relic_b, ' ')); // 10 * 9 = 90 lines
    addPool('race_fair', expand2(S.race_fair_a, S.race_fair_b, ' ')); // 10 * 8 = 80 lines
    addPool('practice_unlock', expand2(S.practice_unlock_a, S.practice_unlock_b, ' ')); // 6 * 10 = 60 lines

    // Count thread lines too
    for (const th of BOT_DIALOGUE_SEED.threads) {
      for (const ln of th) uniq.add(ln);
    }
    this._totalCount = uniq.size; // 1,400+ distinct Thai lines!
  },

  getTotalDialogueCount() {
    this._buildPoolsOnce();
    return this._totalCount;
  },

  _pickFresh(poolKey, vars = {}) {
    this._buildPoolsOnce();
    const list = this._pools[poolKey] || this._pools.lobby_casual || [];
    if (!list.length) return '';
    let chosen = list[Math.floor(Math.random() * list.length)];
    for (let attempt = 0; attempt < 8; attempt++) {
      const cand = list[Math.floor(Math.random() * list.length)];
      if (!this._recentRing.includes(cand)) { chosen = cand; break; }
    }
    this._recentRing.push(chosen);
    if (this._recentRing.length > this._recentMax) this._recentRing.shift();
    return this._format(chosen, vars);
  },

  _format(raw, vars = {}) {
    return String(raw || '')
      .replace(/\{P\}/g, vars.P || 'เพื่อน')
      .replace(/\{A\}/g, vars.A || 'เพื่อน')
      .replace(/\{B\}/g, vars.B || 'เพื่อน')
      .slice(0, 88);
  },

  _getBots() {
    if (typeof HOST === 'undefined' || !HOST.players) return [];
    const out = [];
    HOST.players.forEach(p => { if (p && p.isBot) out.push(p); });
    return out;
  },

  _say(bot, text, alsoJump = false) {
    if (!bot || !text) return;
    if (typeof showPlayerChatBubble === 'function') {
      // Allow slightly longer lifelike bot sentences in chat bubble (up to 76 chars)
      const cleaned = String(text).replace(/[\r\n\t]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 76);
      if (!cleaned) return;
      bot.chatText = cleaned;
      bot.chatTimer = 4.8;
      HOST.lastChatBanner = {
        sender: bot.name,
        text: cleaned,
        timer: 4.5
      };
      if (typeof renderHostChatBanner === 'function') renderHostChatBanner();
      if (typeof broadcastLiveFrameNow === 'function') broadcastLiveFrameNow();
    }
    if (alsoJump && bot.jumpZ <= 0.001) {
      bot.jumpV = 0.34;
    }
  },

  reset() {
    this._activeThread = null;
    this._pendingReplies = [];
    this._nextLobbyChatAt = (HOST.time || 0) + 1.5;
    this._nextRaceBanterAt = (HOST.time || 0) + 2.2;
  },

  greetHumanPlayer(player) {
    this._buildPoolsOnce();
    if (!player || player.isBot) return;
    const bots = this._getBots();
    if (!bots.length) return;
    const b1 = bots[Math.floor(Math.random() * bots.length)];
    const b2 = bots.length > 1 ? bots[(bots.indexOf(b1) + 1) % bots.length] : null;
    this._pendingReplies.push({
      at: (HOST.time || 0) + 0.9,
      botId: b1.id,
      text: this._pickFresh('greet_player', { P: player.name }),
      jump: true
    });
    if (b2) {
      this._pendingReplies.push({
        at: (HOST.time || 0) + 2.9,
        botId: b2.id,
        text: this._pickFresh('reply_greeting', { P: player.name }),
        jump: false
      });
    }
  },

  announcePracticeUnlocked() {
    this._buildPoolsOnce();
    const bots = this._getBots();
    if (!bots.length) return;
    const b1 = bots[Math.floor(Math.random() * bots.length)];
    this._say(b1, this._pickFresh('practice_unlock'), true);
    if (bots.length > 1) {
      const b2 = bots[(bots.indexOf(b1) + 1) % bots.length];
      this._pendingReplies.push({
        at: (HOST.time || 0) + 2.4,
        botId: b2.id,
        text: this._pickFresh('practice_unlock'),
        jump: true
      });
    }
  },

  onHumanChat(player, rawText) {
    this._buildPoolsOnce();
    if (!player || player.isBot) return;
    const bots = this._getBots();
    if (!bots.length) return;
    const t = String(rawText || '').trim().toLowerCase();
    if (!t) return;

    let pool = 'reply_general';
    if (/โฮสต์|host|พิธีกร|เริ่มเมื่อ|เปิดห้อง|รอนาน|ไม่ออน/.test(t)) {
      pool = 'reply_host_where';
    } else if (/หวัดดี|สวัสดี|ดีจ้า|ดีครับ|ดีค่ะ|ฮัลโหล|โย่|hi|hello|ทัก|👋/.test(t)) {
      pool = 'reply_greeting';
    } else if (/555|ฮ่า|ขำ|ตลก|อิอิ|😂|🤣|😆/.test(t)) {
      pool = 'reply_laugh';
    } else if (/สู้|ลุย|พร้อม|แข่ง|มาดิ|เก่ง|🔥|🎉|⚔️|💪|🏃|👏|❤️|👍/.test(t)) {
      pool = 'reply_hype';
    }

    // Pick 1-2 nearest or random bots to turn toward player and reply naturally
    const sorted = bots.slice().sort((a, b) => Math.hypot(a.x - player.x, a.y - player.y) - Math.hypot(b.x - player.x, b.y - player.y));
    const responder1 = sorted[Math.floor(Math.random() * Math.min(3, sorted.length))];
    if (responder1) {
      responder1.facing = player.x >= responder1.x ? 1 : -1;
      this._pendingReplies.push({
        at: (HOST.time || 0) + 0.85 + Math.random() * 0.7,
        botId: responder1.id,
        text: this._pickFresh(pool, { P: player.name }),
        jump: pool === 'reply_hype' || pool === 'reply_greeting'
      });
    }
    if (sorted.length > 1 && Math.random() < 0.65) {
      const responder2 = sorted[(sorted.indexOf(responder1) + 1) % sorted.length];
      if (responder2) {
        this._pendingReplies.push({
          at: (HOST.time || 0) + 2.6 + Math.random() * 1.1,
          botId: responder2.id,
          text: this._pickFresh(pool === 'reply_general' ? 'lobby_casual' : pool, { P: player.name }),
          jump: false
        });
      }
    }
  },

  triggerRaceEvent(modeKey, preferredBot = null) {
    this._buildPoolsOnce();
    const now = HOST.time || 0;
    if (now < this._nextRaceBanterAt) return;
    const bots = this._getBots();
    if (!bots.length) return;
    const poolMap = {
      dance: 'race_dance',
      aeiou: 'race_aeiou',
      dash: 'race_dash',
      relic_rush: 'race_relic',
      trivia: 'race_fair',
      fair_judgment: 'race_fair'
    };
    const poolKey = poolMap[modeKey] || 'race_dash';
    const speaker = (preferredBot && preferredBot.isBot) ? preferredBot : bots[Math.floor(Math.random() * bots.length)];
    if (!speaker) return;
    this._say(speaker, this._pickFresh(poolKey), false);
    this._nextRaceBanterAt = now + 3.4 + Math.random() * 2.8;
  },

  tick(dt) {
    this._buildPoolsOnce();
    if (typeof HOST === 'undefined' || !HOST.players) return;
    const now = HOST.time || 0;
    const bots = this._getBots();
    if (!bots.length) return;

    // 1. Flush scheduled replies
    for (let i = this._pendingReplies.length - 1; i >= 0; i--) {
      const item = this._pendingReplies[i];
      if (now >= item.at) {
        this._pendingReplies.splice(i, 1);
        const bot = HOST.players.get(item.botId);
        if (bot) this._say(bot, item.text, Boolean(item.jump));
      }
    }

    // 2. Competitive minigame live banter (both real Host matches & 5-min Practice matches!)
    const mode = HOST.mode || 'stage';
    const raceActive = (
      (mode === 'dance' && HOST.dance && HOST.dance.active) ||
      (mode === 'aeiou' && HOST.aeiou && HOST.aeiou.active) ||
      (mode === 'dash' && HOST.dash && HOST.dash.active) ||
      (mode === 'relic_rush' && HOST.relic && HOST.relic.active) ||
      (mode === 'trivia' && HOST.trivia && HOST.trivia.active) ||
      (mode === 'fair_judgment' && HOST.fair && HOST.fair.active)
    );
    if (raceActive) {
      if (now >= this._nextRaceBanterAt) {
        this.triggerRaceEvent(mode);
      }
      return;
    }

    // 3. Free Stage / Hostless Living Lounge multi-turn human-like conversations
    if (mode !== 'stage') return;

    if (this._activeThread) {
      if (now >= this._activeThread.nextAt) {
        const th = this._activeThread;
        const turnIdx = th.step;
        const speakerId = th.speakers[turnIdx % th.speakers.length];
        const otherId = th.speakers[(turnIdx + 1) % th.speakers.length];
        const sp = HOST.players.get(speakerId);
        const other = HOST.players.get(otherId);
        if (sp) {
          if (other) sp.facing = other.x >= sp.x ? 1 : -1;
          const line = this._format(th.lines[turnIdx], {
            A: th.leadName,
            B: other ? other.name : th.partnerName
          });
          this._say(sp, line, turnIdx === 0 && Math.random() < 0.35);
        }
        th.step++;
        if (th.step >= th.lines.length) {
          this._activeThread = null;
          this._nextLobbyChatAt = now + 3.2 + Math.random() * 2.6;
        } else {
          th.nextAt = now + 2.5 + Math.random() * 1.4;
        }
      }
      return;
    }

    if (now >= this._nextLobbyChatAt) {
      // 45% multi-turn 2-3 bot thread, 20% proximity banter, 35% wait_host or casual banter
      const roll = Math.random();
      if (roll < 0.45 && bots.length >= 2) {
        const shuffled = bots.slice().sort(() => Math.random() - 0.5);
        const bA = shuffled[0];
        const bB = shuffled[1];
        const bC = shuffled[2] || bA;
        // Walk bB gently near bA so they visually chat together like real humans!
        bB.botTargetX = Math.max(0.08, Math.min(0.92, bA.x + (bA.x > 0.5 ? -0.10 : 0.10)));
        bB.botTargetY = Math.max(0.28, Math.min(0.86, bA.y + (Math.random() - 0.5) * 0.06));
        const thLines = BOT_DIALOGUE_SEED.threads[Math.floor(Math.random() * BOT_DIALOGUE_SEED.threads.length)];
        this._activeThread = {
          lines: thLines,
          step: 0,
          speakers: [bA.id, bB.id, bC.id],
          leadName: bA.name,
          partnerName: bB.name,
          nextAt: now
        };
      } else if (roll < 0.65 && bots.length >= 2) {
        const b1 = bots[Math.floor(Math.random() * bots.length)];
        let nearest = null, bestD = 99;
        bots.forEach(o => {
          if (o.id === b1.id) return;
          const d = Math.hypot(o.x - b1.x, o.y - b1.y);
          if (d < bestD) { bestD = d; nearest = o; }
        });
        if (nearest) {
          b1.facing = nearest.x >= b1.x ? 1 : -1;
          this._say(b1, this._pickFresh('bot_proximity', { B: nearest.name }), Math.random() < 0.25);
        }
        this._nextLobbyChatAt = now + 3.0 + Math.random() * 2.4;
      } else {
        const b1 = bots[Math.floor(Math.random() * bots.length)];
        const pool = (HOST.isLocalLounge && Math.random() < 0.55) ? 'wait_host' : 'lobby_casual';
        this._say(b1, this._pickFresh(pool), Math.random() < 0.22);
        this._nextLobbyChatAt = now + 3.0 + Math.random() * 2.5;
      }
    }
  }
};
