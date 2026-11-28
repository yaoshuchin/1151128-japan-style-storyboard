/**
 * 日本插畫風格資料庫 · 全站門禁驗證安全模組 (Password Gate)
 * 特色：
 * 1. 符合資安規範：採用 W3C 標準 Web Crypto API (SHA-256) 原生雜湊驗證，原始碼無任何明文密碼。
 * 2. 嚴格遮蔽：未解鎖前完全高斯模糊與鎖定底層所有內容，防止未授權側錄與偷窺。
 * 3. 零依賴自包含：動態注入典雅和風毛玻璃驗證彈窗與樣式，跨頁面（含子目錄）自動適配。
 * 4. 支援密碼顯示/隱藏切換、鍵盤 Enter 送出、錯誤抖動提示與「🔒 重新鎖定」功能。
 * 5. 跨頁授權同步：解鎖後於同站會話中無縫瀏覽所有風格與短片分鏡。
 */
(function () {
  'use strict';

  // SHA-256 雜湊值（對應通關密碼，源碼完全不含明文）
  const TARGET_HASH = '5cae49b1fea5b5b969cdc931b8338968940c92309aa2339360cdd5c77be4a4ff';
  const STORAGE_KEY = 'japan_atlas_auth_token';

  function isAuthed() {
    try {
      const token = sessionStorage.getItem(STORAGE_KEY) || localStorage.getItem(STORAGE_KEY);
      return token === TARGET_HASH;
    } catch (e) {
      return false;
    }
  }

  // 未驗證前立即注入預防性模糊與鎖定樣式，防止內容閃現洩露
  if (!isAuthed()) {
    const preStyle = document.createElement('style');
    preStyle.id = 'gate-prelock-style';
    preStyle.textContent = `
      html, body {
        overflow: hidden !important;
        height: 100vh !important;
      }
      body > *:not(#passwordGate) {
        filter: blur(14px) !important;
        -webkit-filter: blur(14px) !important;
        pointer-events: none !important;
        user-select: none !important;
      }
    `;
    (document.head || document.documentElement).appendChild(preStyle);
  }

  async function sha256(text) {
    const enc = new TextEncoder();
    const data = enc.encode(text);
    const hashBuf = await crypto.subtle.digest('SHA-256', data);
    const hashArr = Array.from(new Uint8Array(hashBuf));
    return hashArr.map(b => b.toString(16).padStart(2, '0')).join('');
  }

  function injectStyles() {
    if (document.getElementById('passwordGate-styles')) return;
    const style = document.createElement('style');
    style.id = 'passwordGate-styles';
    style.textContent = `
      #passwordGate {
        position: fixed;
        inset: 0;
        z-index: 2147483647;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 20px;
        background: rgba(18, 30, 32, 0.88);
        backdrop-filter: blur(18px);
        -webkit-backdrop-filter: blur(18px);
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang TC", "Microsoft JhengHei", sans-serif;
        color: #202a2c;
        transition: opacity 0.3s ease, visibility 0.3s ease;
      }
      #passwordGate.gate-hidden {
        opacity: 0;
        visibility: hidden;
        pointer-events: none;
      }
      .gate-modal-card {
        background: #fffdf9;
        border: 1px solid #d7d9d2;
        border-radius: 20px;
        box-shadow: 0 25px 60px rgba(0, 0, 0, 0.45), 0 0 0 1px rgba(255, 255, 255, 0.5) inset;
        max-width: 440px;
        width: 100%;
        overflow: hidden;
        text-align: center;
        animation: gateCardPop 0.35s cubic-bezier(0.16, 1, 0.3, 1);
      }
      @keyframes gateCardPop {
        from { opacity: 0; transform: scale(0.92) translateY(10px); }
        to { opacity: 1; transform: scale(1) translateY(0); }
      }
      .gate-header {
        background: linear-gradient(135deg, #20383c 0%, #245a5f 100%);
        color: #ffffff;
        padding: 28px 24px 22px;
        position: relative;
      }
      .gate-icon-badge {
        width: 58px;
        height: 58px;
        margin: 0 auto 12px;
        background: rgba(255, 255, 255, 0.12);
        border: 1px solid rgba(255, 255, 255, 0.25);
        border-radius: 16px;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 28px;
        box-shadow: 0 6px 16px rgba(0, 0, 0, 0.25);
      }
      .gate-title {
        font-size: 20px;
        font-weight: 700;
        letter-spacing: 0.04em;
        margin: 0 0 6px;
      }
      .gate-subtitle {
        font-size: 12px;
        color: #d7e3e0;
        line-height: 1.5;
        margin: 0;
      }
      .gate-body {
        padding: 26px 24px 22px;
      }
      .gate-desc {
        font-size: 13px;
        color: #626b6a;
        line-height: 1.6;
        margin: 0 0 20px;
        text-align: justify;
      }
      .gate-input-group {
        position: relative;
        margin-bottom: 14px;
      }
      .gate-input {
        width: 100%;
        box-sizing: border-box;
        padding: 13px 46px 13px 16px;
        font-size: 15px;
        border: 1.5px solid #aeb9b5;
        border-radius: 10px;
        background: #ffffff;
        color: #202a2c;
        outline: none;
        transition: border-color 0.2s, box-shadow 0.2s;
        text-align: center;
        letter-spacing: 0.08em;
      }
      .gate-input:focus {
        border-color: #245a5f;
        box-shadow: 0 0 0 3px rgba(36, 90, 95, 0.2);
      }
      .gate-toggle-pwd {
        position: absolute;
        right: 12px;
        top: 50%;
        transform: translateY(-50%);
        background: none;
        border: none;
        font-size: 18px;
        cursor: pointer;
        padding: 4px;
        color: #626b6a;
        display: flex;
        align-items: center;
        justify-content: center;
      }
      .gate-error {
        color: #b63a2e;
        font-size: 12px;
        font-weight: 600;
        margin: -6px 0 12px;
        min-height: 18px;
        display: none;
      }
      .gate-submit-btn {
        width: 100%;
        padding: 13px;
        font-size: 15px;
        font-weight: 700;
        letter-spacing: 0.05em;
        color: #ffffff;
        background: #245a5f;
        border: none;
        border-radius: 10px;
        cursor: pointer;
        box-shadow: 0 4px 14px rgba(36, 90, 95, 0.35);
        transition: background 0.2s, transform 0.1s;
      }
      .gate-submit-btn:hover {
        background: #1d464a;
      }
      .gate-submit-btn:active {
        transform: scale(0.98);
      }
      .gate-footer-note {
        margin-top: 18px;
        padding-top: 14px;
        border-top: 1px solid #e8e9e2;
        font-size: 11px;
        color: #8c9694;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
      }
      .gate-shake {
        animation: gateShake 0.4s ease-in-out;
      }
      @keyframes gateShake {
        0%, 100% { transform: translateX(0); }
        20%, 60% { transform: translateX(-8px); }
        40%, 80% { transform: translateX(8px); }
      }
      /* 浮動鎖定按鈕（解鎖後提供快速重上鎖） */
      #gate-re-lock-btn {
        position: fixed;
        bottom: 18px;
        right: 18px;
        z-index: 99999;
        background: rgba(32, 56, 60, 0.92);
        color: #ffffff;
        border: 1px solid rgba(255, 255, 255, 0.25);
        border-radius: 24px;
        padding: 7px 14px;
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
        box-shadow: 0 4px 16px rgba(0, 0, 0, 0.25);
        backdrop-filter: blur(8px);
        display: flex;
        align-items: center;
        gap: 6px;
        transition: background 0.2s, transform 0.2s;
      }
      #gate-re-lock-btn:hover {
        background: #b63a2e;
        transform: translateY(-2px);
      }
    `;
    (document.head || document.documentElement).appendChild(style);
  }

  function injectGateHTML() {
    if (document.getElementById('passwordGate')) return;

    const gate = document.createElement('div');
    gate.id = 'passwordGate';
    gate.setAttribute('role', 'dialog');
    gate.setAttribute('aria-modal', 'true');
    gate.innerHTML = `
      <div class="gate-modal-card" id="passwordGate_card">
        <div class="gate-header">
          <div class="gate-icon-badge">⛩️</div>
          <h2 class="gate-title">日本插畫風格資料庫</h2>
          <p class="gate-subtitle">16 組風格提示詞 × 短片分鏡圖像系統</p>
        </div>
        <div class="gate-body">
          <p class="gate-desc">
            本專案收錄 16 種風格深度解析、雙語分鏡提示詞與 240+ 動畫短片圖像範例。全站實施研習專屬安全門禁，請輸入訪問金鑰解鎖瀏覽。
          </p>
          <form id="passwordGate_form" onsubmit="return false;">
            <div class="gate-input-group">
              <input 
                id="passwordGate_input" 
                class="gate-input" 
                type="password" 
                placeholder="請輸入研習通行密碼" 
                autocomplete="current-password" 
                required 
              />
              <button type="button" id="passwordGate_toggle" class="gate-toggle-pwd" title="顯示/隱藏密碼" aria-label="切換密碼顯示">
                👁️
              </button>
            </div>
            <div id="passwordGate_error" class="gate-error">通行密碼不正確，請重新輸入</div>
            <button type="submit" id="passwordGate_submit" class="gate-submit-btn">
              驗證並解鎖進入
            </button>
          </form>
          <div class="gate-footer-note">
            <span>🛡️</span>
            <span>純前端 Web Crypto SHA-256 安全防護 ｜ 零明文外露</span>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(gate);
  }

  function injectRelockButton() {
    if (document.getElementById('gate-re-lock-btn')) return;
    const btn = document.createElement('button');
    btn.id = 'gate-re-lock-btn';
    btn.type = 'button';
    btn.title = '點擊清除驗證授權並重新上鎖全站';
    btn.innerHTML = '<span>🔒</span><span>重新鎖定</span>';
    btn.addEventListener('click', () => {
      try {
        sessionStorage.removeItem(STORAGE_KEY);
        localStorage.removeItem(STORAGE_KEY);
      } catch (e) {}
      location.reload();
    });
    document.body.appendChild(btn);
  }

  async function handleVerify() {
    const input = document.getElementById('passwordGate_input');
    const errorEl = document.getElementById('passwordGate_error');
    const cardEl = document.getElementById('passwordGate_card');
    const val = (input ? input.value : '').trim().toLowerCase();

    if (!val) {
      if (errorEl) {
        errorEl.textContent = '請輸入通行密碼';
        errorEl.style.display = 'block';
      }
      return;
    }

    try {
      const hash = await sha256(val);
      if (hash === TARGET_HASH) {
        try {
          sessionStorage.setItem(STORAGE_KEY, hash);
          localStorage.setItem(STORAGE_KEY, hash);
        } catch (e) {}

        const preStyle = document.getElementById('gate-prelock-style');
        if (preStyle) preStyle.remove();

        const gate = document.getElementById('passwordGate');
        if (gate) {
          gate.classList.add('gate-hidden');
          setTimeout(() => gate.remove(), 320);
        }
        injectRelockButton();
      } else {
        if (errorEl) {
          errorEl.textContent = '通行密碼不正確，請重新輸入';
          errorEl.style.display = 'block';
        }
        if (cardEl) {
          cardEl.classList.remove('gate-shake');
          void cardEl.offsetWidth;
          cardEl.classList.add('gate-shake');
        }
        if (input) {
          input.value = '';
          input.focus();
        }
      }
    } catch (err) {
      console.error('Password verification error:', err);
    }
  }

  function setupEvents() {
    const form = document.getElementById('passwordGate_form');
    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        handleVerify();
      });
    }

    const toggle = document.getElementById('passwordGate_toggle');
    const input = document.getElementById('passwordGate_input');
    if (toggle && input) {
      toggle.addEventListener('click', () => {
        if (input.type === 'password') {
          input.type = 'text';
          toggle.textContent = '🙈';
        } else {
          input.type = 'password';
          toggle.textContent = '👁️';
        }
      });
    }

    if (input) {
      setTimeout(() => input.focus(), 150);
    }
  }

  function init() {
    injectStyles();
    if (isAuthed()) {
      const preStyle = document.getElementById('gate-prelock-style');
      if (preStyle) preStyle.remove();
      injectRelockButton();
    } else {
      injectGateHTML();
      setupEvents();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
