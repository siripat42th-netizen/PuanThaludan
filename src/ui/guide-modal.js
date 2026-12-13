// ============================================================================
// Module: src/ui/guide-modal.js
// Complete In-Game Guide: Rules, How-to-Play, 18-Hero & 4-Boss Codex, Scoring
// ============================================================================

let activeGuideTab = 'rules';
let activeGuideCharFilter = 'ALL';

function openGameGuide(tabKey = 'rules') {
  activeGuideTab = tabKey || 'rules';
  renderGameGuideModal();
  const modal = document.getElementById('guideModal');
  if (modal) modal.classList.add('open');
}

function switchGuideTab(tabKey) {
  activeGuideTab = tabKey || 'rules';
  renderGameGuideModal();
}

function filterGuideCharacters(region) {
  activeGuideCharFilter = region || 'ALL';
  renderGameGuideModal();
}

function renderGameGuideModal() {
  const tabsBar = document.getElementById('guideTabBar');
  const bodyEl = document.getElementById('guideBodyContent');
  if (!tabsBar || !bodyEl) return;

  tabsBar.querySelectorAll('button[data-gtab]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.gtab === activeGuideTab);
  });

  if (activeGuideTab === 'rules') {
    const flowHtml = GAME_GUIDE_DATA.partyFlow
      .map((step, i) => `<li><strong>ขั้นที่ ${i + 1}:</strong> ${escapeHtml(step)}</li>`)
      .join('');
    const modesHtml = GAME_GUIDE_DATA.modeRules.map(m => `
      <div class="guide-card">
        <h4>${m.icon} ${escapeHtml(m.title)}</h4>
        <div class="guide-sub">${escapeHtml(m.summary)}</div>
        <ul class="guide-list">${m.bullets.map(b => `<li>${escapeHtml(b)}</li>`).join('')}</ul>
      </div>
    `).join('');
    const botHtml = Object.values(BOT_DIFFICULTIES).map(b => `
      <div class="guide-bot-row">
        <span class="guide-bot-pill" style="border-color:${b.color};color:${b.color};">${b.badge} ระดับ${escapeHtml(b.label)}</span>
        <span>${escapeHtml(b.desc)}</span>
      </div>
    `).join('');

    bodyEl.innerHTML = `
      <div class="guide-card highlight">
        <h4>🎉 ภาพรวมและขั้นตอนปาร์ตี้อัตโนมัติ</h4>
        <ol class="guide-list">${flowHtml}</ol>
      </div>
      ${modesHtml}
      <div class="guide-card">
        <h4>🤖 ระดับความเก่งของบอท (เลือกเพิ่มได้ทุกเวลา)</h4>
        <div class="guide-bot-wrap">${botHtml}</div>
      </div>
    `;
  } else if (activeGuideTab === 'howto') {
    const mobRows = GAME_GUIDE_DATA.controls.mobile.map(c => `
      <div class="guide-ctrl-row">
        <div class="guide-ctrl-mode">${escapeHtml(c.mode)}</div>
        <div class="guide-ctrl-act">${escapeHtml(c.action)}</div>
      </div>
    `).join('');
    const hostRows = GAME_GUIDE_DATA.controls.hostKeyboard.map(c => `
      <div class="guide-ctrl-row">
        <div class="guide-ctrl-mode">${escapeHtml(c.mode)}</div>
        <div class="guide-ctrl-act">${escapeHtml(c.action)}</div>
      </div>
    `).join('');

    bodyEl.innerHTML = `
      <div class="guide-card">
        <h4>📱 วิธีเล่นสำหรับผู้เล่นบนมือถือ (เข้าผ่านคิวอาร์หรือลิงก์)</h4>
        <div class="guide-ctrl-list">${mobRows}</div>
      </div>
      <div class="guide-card">
        <h4>⌨️ วิธีเล่นสำหรับพิธีกรบนจอใหญ่ (คีย์บอร์ดและจอยเกม)</h4>
        <div class="guide-ctrl-list">${hostRows}</div>
      </div>
      <div class="guide-card highlight">
        <h4>💡 เคล็ดลับการเชื่อมต่อและการเล่นให้ลื่น</h4>
        <ul class="guide-list">
          <li>หากมือถือหลุดหรือเผลอรีเฟรชหน้าจอ ระบบจะจำรหัสผู้เล่นและกู้คะแนนเดิมให้อัตโนมัติเมื่อกลับเข้าห้องเดิม</li>
          <li>สามารถหมุนมือถือเป็นแนวนอนเพื่อดูภาพสดฝั่งซ้ายและกดปุ่มฝั่งขวาได้สะดวกขึ้น</li>
          <li>พิธีกรสามารถปรับความดังเพลงประกอบ/เสียงเอฟเฟกต์แยกกัน หรือเปิดโหมดลดการเคลื่อนไหวได้ในปุ่ม "⚙️ ตั้งค่า"</li>
        </ul>
      </div>
    `;
  } else if (activeGuideTab === 'characters') {
    const filterHtml = `
      <div class="hero-filter-row" style="margin:0 0 10px;">
        <button type="button" class="btn sm ${activeGuideCharFilter === 'ALL' ? 'active' : ''}" onclick="filterGuideCharacters('ALL')">ทั้งหมด (${AVATARS.length})</button>
        <button type="button" class="btn sm ${activeGuideCharFilter === 'TROUBLEMAKER' ? 'active' : ''}" onclick="filterGuideCharacters('TROUBLEMAKER')">🌟 ตัวป่วน (${AVATARS.filter(a => a.region === 'TROUBLEMAKER').length})</button>
        <button type="button" class="btn sm ${activeGuideCharFilter === 'BEAST' ? 'active' : ''}" onclick="filterGuideCharacters('BEAST')">🐾 สัตว์วิเศษ (${AVATARS.filter(a => a.region === 'BEAST').length})</button>
        <button type="button" class="btn sm ${activeGuideCharFilter === 'ANIME' ? 'active' : ''}" onclick="filterGuideCharacters('ANIME')">🧭 นักผจญภัย (${AVATARS.filter(a => a.region === 'ANIME').length})</button>
        <button type="button" class="btn sm ${activeGuideCharFilter === 'HERO' ? 'active' : ''}" onclick="filterGuideCharacters('HERO')">🎉 ปาร์ตี้&ไซไฟ (${AVATARS.filter(a => a.region === 'HERO').length})</button>
        <button type="button" class="btn sm ${activeGuideCharFilter === 'BOSS' ? 'active' : ''}" onclick="filterGuideCharacters('BOSS')">👾 สัตว์ประหลาด (4)</button>
      </div>
    `;

    let cardsHtml = '';
    if (activeGuideCharFilter === 'BOSS') {
      cardsHtml = `<div class="guide-char-grid">` + Object.values(MONSTERS).map(m => `
        <div class="guide-char-card boss">
          <img class="guide-char-img" src="${escapeHtml(m.sprite)}" alt="${escapeHtml(m.name)}" />
          <div class="guide-char-info">
            <div class="guide-char-name">${m.emoji} ${escapeHtml(m.name)}</div>
            <div class="guide-char-meta"><span class="guide-tag" style="background:rgba(239,68,68,0.22);color:#fca5a5;">บอสเออีไอโอยู</span></div>
            <div class="guide-char-bio">${escapeHtml(m.ability)}</div>
            <div class="guide-char-sig">💡 ${escapeHtml(m.tip)}</div>
          </div>
        </div>
      `).join('') + `</div>`;
    } else {
      const list = activeGuideCharFilter === 'ALL'
        ? AVATARS
        : AVATARS.filter(av => av.region === activeGuideCharFilter);
      cardsHtml = `
        <div class="guide-sub" style="margin-bottom:8px;">ฮีโร่ทุกตัวมีความสามารถสมดุลเท่าเทียมกันในการแข่งขัน เลือกตัวที่ชอบได้เลย!</div>
        <div class="guide-char-grid">` + list.map(av => `
        <div class="guide-char-card">
          <img class="guide-char-img" loading="lazy" src="${escapeHtml(av.portrait)}" alt="${escapeHtml(av.label)}" />
          <div class="guide-char-info">
            <div class="guide-char-name">${av.emoji} ${escapeHtml(av.label)}</div>
            <div class="guide-char-meta">
              <span class="guide-tag">${av.region === 'TROUBLEMAKER' ? '🌟 ตัวป่วน' : (av.region === 'BEAST' ? '🐾 สัตว์วิเศษ' : (av.region === 'ANIME' ? '🧭 นักผจญภัย' : '🎉 ปาร์ตี้&ไซไฟ'))}</span>
              <span class="guide-tag" style="border-color:${av.accent};color:${av.accent};">${escapeHtml(av.element || '')} • ${escapeHtml(av.title || '')}</span>
            </div>
            <div class="guide-char-bio">${escapeHtml(av.bio || '')}</div>
            <div class="guide-char-sig">✨ ท่าประจำตัว: ${escapeHtml(av.signature || '')}</div>
          </div>
        </div>
      `).join('') + `</div>`;
    }

    bodyEl.innerHTML = filterHtml + cardsHtml;
  } else if (activeGuideTab === 'scoring') {
    const sc = GAME_GUIDE_DATA.scoring;
    const rawHtml = sc.rawTable.map(r => `
      <div class="guide-ctrl-row">
        <div class="guide-ctrl-mode">${escapeHtml(r.game)}</div>
        <div class="guide-ctrl-act">${escapeHtml(r.formula)}</div>
      </div>
    `).join('');
    const tieHtml = sc.tieBreakers.map(t => `<li>${escapeHtml(t)}</li>`).join('');

    bodyEl.innerHTML = `
      <div class="guide-card">
        <h4>📊 คะแนนดิบของแต่ละโหมดเกม</h4>
        <div class="guide-ctrl-list">${rawHtml}</div>
      </div>
      <div class="guide-card highlight">
        <h4>⚖️ ระบบปรับฐานคะแนนมาตรฐาน (โหมดปาร์ตี้ 1,000 แต้ม/เกม)</h4>
        <p class="guide-p">${escapeHtml(sc.partyFormula)}</p>
        <div class="guide-example">
          <strong>ตัวอย่าง:</strong> ที่ 1 เกมเต้น (900 แต้มดิบ) และที่ 1 เออีไอโอยู (320 แต้มดิบ) จะได้รับ <strong>1,000 แต้มมาตรฐาน</strong> เท่ากันทั้งคู่ ทำให้ทุกเกมมีผลชี้ขาดเท่าเทียมกัน!
        </div>
      </div>
      <div class="guide-card">
        <h4>🥇 กติกาตัดสินเมื่อคะแนนเท่ากัน (เรียงตามลำดับ)</h4>
        <ul class="guide-list">${tieHtml}</ul>
        <div class="guide-sub" style="margin-top:8px;">🤖 <strong>นโยบายบอท:</strong> ${escapeHtml(sc.botPolicy)}</div>
      </div>
    `;
  }
}

function buildHeroPreviewHtml(av) {
  if (!av) return '';
  const regionLabel = av.region === 'TROUBLEMAKER' ? '🌟 แก๊งตัวป่วน (มาสคอต)' : (av.region === 'BEAST' ? '🐾 สัตว์วิเศษ' : (av.region === 'ANIME' ? '🧭 นักผจญภัย' : '🎉 ปาร์ตี้&ไซไฟ'));
  return `
    <img class="hero-preview-img" src="${escapeHtml(av.portrait)}" alt="${escapeHtml(av.label)}" />
    <div class="hero-preview-meta">
      <div class="hero-preview-name">${av.emoji} ${escapeHtml(av.label)} <span class="guide-tag">${regionLabel}</span></div>
      <div class="hero-preview-sub">${escapeHtml(av.element || '')} • ${escapeHtml(av.title || '')}</div>
      <div class="hero-preview-bio">${escapeHtml(av.bio || '')}</div>
    </div>
  `;
}
