import { ApexBrowserX402 } from './apex-x402-browser.js';

// Allow forks deployed on localhost, Vercel, Netlify, or GitHub Pages to settle against APEX production APIs
const API_ORIGIN =
  typeof window !== 'undefined' && window.APEX_X402_ORIGIN
    ? window.APEX_X402_ORIGIN
    : location.hostname === 'apexfaucet.xyz' || location.hostname.endsWith('.apexfaucet.xyz') || location.port === '3000'
      ? location.origin
      : 'https://apexfaucet.xyz';

const BOSSES = [
  { name: 'Lv.1 Gas Goblin', icon: '👹', maxHp: 100, xp: 60, lore: 'Hoards Gwei in dark mempools. Weak to Speed & Precision.' },
  { name: 'Lv.2 Honeypot Hydra', icon: '🐉', maxHp: 140, xp: 100, lore: '99% sell-tax venom. Weak to Rug Gates & Counter-Strikes.' },
  { name: 'Lv.3 Sandwich MEV Titan', icon: '🤖', maxHp: 180, xp: 140, lore: 'Front-runs slow trades. Weak to Atomic Strikes.' },
  { name: 'Lv.4 Quantum Shor Reaper', icon: '💀', maxHp: 220, xp: 190, lore: 'Cracks classical ECDSA keys. Weak to Fondula ML-DSA-65.' },
  { name: 'Lv.5 The 402 Leviathan', icon: '🐙', maxHp: 280, xp: 250, lore: 'Final Boss of the HTTP 402 Abyss. 5x Glory.' },
];

const $ = (id) => document.getElementById(id);
const esc = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

let toastTimer = null;
function showToast(msg, isErr = false) {
  const el = $('toast');
  el.textContent = msg;
  el.className = isErr ? 'toast err' : 'toast';
  el.style.display = 'block';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.style.display = 'none';
  }, 4600);
}

const sessionStats = { calls: 0, spentUsd: 0, receipts: [] };
let lastAlphaSnapshot = null;
const chatHistory = [
  { role: 'system', content: 'You are APEX AI Studio running on x402 micropayments. Be sharp, concise, accurate, and high-signal.' },
];

const duelState = {
  playerHp: 100,
  playerMaxHp: 100,
  bossIdx: 0,
  bossHp: BOSSES[0].maxHp,
  streak: 0,
  xp: 0,
  buffText: null,
  busy: false,
};

const client = new ApexBrowserX402({
  baseUrl: API_ORIGIN,
  mode: 'auto',
  maxSpendUsd: 0.15,
  onStateChange: renderAuthState,
  onPayment: (ev) => {
    sessionStats.calls += 1;
    sessionStats.spentUsd = +(sessionStats.spentUsd + (ev.costUsd || 0)).toFixed(6);
    sessionStats.receipts.unshift(ev);
    if (sessionStats.receipts.length > 25) sessionStats.receipts.length = 25;
    renderReceipts();
    renderAuthState(client.getState());
  },
});

function renderAuthState(st) {
  $('st-pass').textContent = st.hasPass
    ? `${st.passPrefix}${st.passBalance != null ? ` ($${st.passBalance.toFixed(4)})` : ''}`
    : 'None';
  $('st-wallet').textContent = st.account ? `${st.account.slice(0, 6)}...${st.account.slice(-4)}` : 'Not connected';
  $('st-usdc').textContent = st.usdcBalance != null ? `$${st.usdcBalance.toFixed(4)}` : '—';
  $('st-calls').textContent = String(sessionStats.calls);
  $('st-spent').textContent = `$${sessionStats.spentUsd.toFixed(4)}`;
  if (st.account && !$('gas-to').value) $('gas-to').value = st.account;
  document.querySelectorAll('.mode-switch button').forEach((b) => {
    b.classList.toggle('active', b.dataset.mode === st.mode);
  });
}

function renderReceipts() {
  $('rain-count').textContent = `${sessionStats.calls} call${sessionStats.calls === 1 ? '' : 's'}`;
  const box = $('rain-list');
  if (!sessionStats.receipts.length) return;
  box.innerHTML = sessionStats.receipts
    .map((r) => {
      const txLink = r.txHash
        ? `<a href="https://basescan.org/tx/${esc(r.txHash)}" target="_blank" rel="noopener">BaseScan ${esc(r.txHash.slice(0, 10))}...</a>`
        : r.receipt
          ? `<span style="color:var(--cyan);">Receipt ${esc(String(r.receipt).slice(0, 18))}</span>`
          : `<span class="muted">${esc(r.paymentMode)}</span>`;
      return `<div class="rain-item">
        <div class="rain-top">
          <strong style="color:var(--mint);">${esc(r.path.replace('/api/x402/', ''))}</strong>
          <span style="color:var(--gold);">$${Number(r.costUsd || 0).toFixed(4)} · ${r.ms}ms</span>
        </div>
        <div class="rain-top">${txLink}<span class="muted">${new Date(r.at).toLocaleTimeString()}</span></div>
      </div>`;
    })
    .join('');
}

async function recordArcadeEvent(payload) {
  try {
    const st = client.getState();
    await fetch(`${API_ORIGIN}/api/arcade/record`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        handle: ($('f-name').value || '').trim() || 'Anon Agent',
        fighterClass: $('f-class').value,
        wallet: st.account || undefined,
        ...payload,
      }),
    });
    loadGlobalStats();
  } catch {}
}

async function loadGlobalStats() {
  try {
    const res = await fetch(`${API_ORIGIN}/api/arcade/stats`);
    const j = await res.json();
    if (!j || !j.ok) return;
    $('k-plays').textContent = String(j.totals.plays ?? 0);
    $('k-kills').textContent = String(j.totals.bossKills ?? 0);
    $('k-onchain').textContent = String(j.totals.onChainPlays ?? 0);

    const lb = $('lb-body');
    if (!j.leaderboard.length) {
      lb.innerHTML = '<tr><td colspan="4" class="muted">No kills yet — claim #1 spot right now!</td></tr>';
    } else {
      lb.innerHTML = j.leaderboard
        .slice(0, 12)
        .map(
          (p) => `<tr>
          <td><strong>#${p.rank}</strong></td>
          <td>
            <strong>${esc(p.handle)}</strong>
            ${p.onChainVerified ? '<span class="badge-chain">BASE</span>' : ''}
            <div class="muted" style="font-size:.73rem;">${esc(p.fighterClass)}</div>
          </td>
          <td style="color:var(--mint);font-weight:800;">${p.xp}</td>
          <td style="color:var(--gold);">${p.bossKills}</td>
        </tr>`
        )
        .join('');
    }

    const feed = $('global-feed');
    if (!j.feed.length) {
      feed.innerHTML = '<div class="muted">Be the first player on the live global feed!</div>';
    } else {
      feed.innerHTML = j.feed
        .slice(0, 14)
        .map(
          (ev) => `<div class="rain-item">
          <div class="rain-top">
            <strong>${esc(ev.handle)}</strong>
            <span style="color:var(--gold);">$${Number(ev.costUsd || 0).toFixed(3)}</span>
          </div>
          <div>${esc(ev.summary)}</div>
          <div class="muted" style="font-size:.72rem;">${ev.txHash ? `<a href="https://basescan.org/tx/${esc(ev.txHash)}" target="_blank" rel="noopener">Base TX</a> · ` : ''}${new Date(ev.at).toLocaleTimeString()}</div>
        </div>`
        )
        .join('');
    }
  } catch {}
}

function handlePaymentError(res) {
  const msg =
    res?.error ||
    res?.data?.error ||
    res?.data?.errorMessage ||
    res?.data?.message ||
    `HTTP ${res?.status || '?'}`;
  if (res?.status === 402) {
    showToast('Payment required: click "Free Trial ($0.05)" or connect your Base wallet!', true);
  } else {
    showToast(String(msg).slice(0, 140), true);
  }
}

// ---------- WALLET & PASS CONTROLS ----------
$('btn-trial').addEventListener('click', async () => {
  const btn = $('btn-trial');
  btn.disabled = true;
  try {
    const out = await client.startFreeTrial('apex-arcade');
    showToast(`Trial loaded! $${Number(out.balanceUsd || 0.05).toFixed(2)} credit (~50 turns ready).`);
  } catch (e) {
    showToast(e.message, true);
  } finally {
    btn.disabled = false;
  }
});

$('btn-connect').addEventListener('click', async () => {
  const btn = $('btn-connect');
  btn.disabled = true;
  try {
    const acct = await client.connectWallet();
    showToast(`Connected Base wallet ${acct.slice(0, 6)}...${acct.slice(-4)}`);
  } catch (e) {
    showToast(e.message, true);
  } finally {
    btn.disabled = false;
  }
});

$('btn-pass-x402').addEventListener('click', async () => {
  const btn = $('btn-pass-x402');
  btn.disabled = true;
  try {
    const out = await client.buyArcadePassWithWallet();
    showToast(`120-Turn Arcade Pass unlocked! $0.12 credit loaded (0 popups).`);
    recordArcadeEvent({
      kind: 'pass_buy',
      endpoint: '/api/x402/api-pass-starter',
      costUsd: 0.1,
      xpDelta: 35,
      summary: 'Loaded 120-Turn x402 Session Pass ($0.10 Base USDC)',
      txHash: out.txHash,
      receipt: out.receipt,
    });
  } catch (e) {
    showToast(e.message, true);
  } finally {
    btn.disabled = false;
  }
});

$('btn-card').addEventListener('click', async () => {
  const btn = $('btn-card');
  btn.disabled = true;
  try {
    const out = await client.startCardCheckout('entry', '/arcade/');
    window.location.href = out.url;
  } catch (e) {
    showToast(e.message, true);
    btn.disabled = false;
  }
});

document.querySelectorAll('.mode-switch button').forEach((btn) => {
  btn.addEventListener('click', () => client.setMode(btn.dataset.mode));
});

$('btn-toggle-key').addEventListener('click', () => {
  const d = $('key-drawer');
  d.style.display = d.style.display === 'none' ? 'flex' : 'none';
});
$('btn-save-key').addEventListener('click', async () => {
  const k = $('input-key').value.trim();
  if (!k) return showToast('Paste a valid apx_... key first.', true);
  client.setPassKey(k);
  const bal = await client.refreshPassBalance();
  if (bal != null) showToast(`Pass key loaded! Balance: $${bal.toFixed(4)}`);
  else showToast('Key saved (balance check failed or key invalid).', true);
  $('key-drawer').style.display = 'none';
});
$('btn-clear-key').addEventListener('click', () => {
  client.setPassKey(null);
  $('input-key').value = '';
  showToast('Pass key cleared.');
});

// ---------- TABS ----------
document.querySelectorAll('.tab').forEach((tab) => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach((t) => t.classList.remove('active'));
    document.querySelectorAll('.panel').forEach((p) => p.classList.remove('active'));
    tab.classList.add('active');
    $(`tab-${tab.dataset.tab}`).classList.add('active');
  });
});

// ---------- MODE 1: AI BOSS DUEL ----------
function renderDuel() {
  const boss = BOSSES[duelState.bossIdx];
  $('player-title').textContent = ($('f-name').value || 'Neon Ronin').trim();
  $('player-meta').textContent = `${$('f-class').value} · Streak: ${duelState.streak} · XP: ${duelState.xp}`;
  $('hp-player-bar').style.width = `${Math.max(0, (duelState.playerHp / duelState.playerMaxHp) * 100)}%`;
  $('hp-player-txt').textContent = `${duelState.playerHp} / ${duelState.playerMaxHp} HP`;

  $('boss-title').textContent = boss.name;
  $('boss-avatar').textContent = boss.icon;
  $('boss-meta').textContent = boss.lore;
  $('hp-boss-bar').style.width = `${Math.max(0, (duelState.bossHp / boss.maxHp) * 100)}%`;
  $('hp-boss-txt').textContent = `${duelState.bossHp} / ${boss.maxHp} HP`;
}

function appendBattleLog(html) {
  const log = $('battle-log');
  const div = document.createElement('div');
  div.className = 'log-line';
  div.innerHTML = html;
  log.prepend(div);
}

function flashCard(id, cls) {
  const el = $(id);
  el.classList.remove('hit', 'crit');
  void el.offsetWidth;
  el.classList.add(cls);
  setTimeout(() => el.classList.remove(cls), 500);
}

$('f-name').addEventListener('input', renderDuel);
$('f-class').addEventListener('change', renderDuel);
$('boss-select').addEventListener('change', () => {
  duelState.bossIdx = Number($('boss-select').value) || 0;
  duelState.bossHp = BOSSES[duelState.bossIdx].maxHp;
  duelState.playerHp = duelState.playerMaxHp;
  renderDuel();
  appendBattleLog(`<span class="muted">Entered arena against <strong>${esc(BOSSES[duelState.bossIdx].name)}</strong>!</span>`);
});
$('btn-reset-duel').addEventListener('click', () => {
  duelState.playerHp = duelState.playerMaxHp;
  duelState.bossHp = BOSSES[duelState.bossIdx].maxHp;
  renderDuel();
  showToast('Arena HP restored.');
});

$('btn-summon').addEventListener('click', async () => {
  const btn = $('btn-summon');
  btn.disabled = true;
  try {
    const fighter = `${($('f-name').value || 'Neon Ronin').trim()}, ${$('f-class').value} hero portrait, glowing neon armor, dramatic lighting`;
    const out = await client.image(fighter, { style: 'cyberpunk', size: 'square' });
    if (!out.ok) return handlePaymentError(out);
    const b64 = out.data?.image_base64 || out.data?.data?.image_base64;
    const mime = out.data?.mime || out.data?.data?.mime || 'image/jpeg';
    if (b64) {
      $('player-avatar').innerHTML = `<img src="data:${mime};base64,${b64}" alt="Fighter Portrait">`;
      duelState.xp += 40;
      renderDuel();
      appendBattleLog(`<span class="dmg-pill dmg-c">SUMMONED</span> FLUX.2 forged custom portrait for <strong>${esc($('f-name').value)}</strong> (+40 XP)!`);
      recordArcadeEvent({
        kind: 'summon',
        endpoint: '/api/x402/image-generate',
        costUsd: out.costUsd || 0.005,
        xpDelta: 40,
        streak: duelState.streak,
        summary: `Summoned FLUX portrait for ${$('f-name').value}`,
        txHash: out.txHash,
        receipt: out.receipt,
      });
    }
  } catch (e) {
    showToast(e.message, true);
  } finally {
    btn.disabled = false;
  }
});

$('btn-intel-buff').addEventListener('click', async () => {
  const btn = $('btn-intel-buff');
  btn.disabled = true;
  try {
    const sOut = await client.search('crypto defi base solana breaking', 3);
    if (!sOut.ok) return handlePaymentError(sOut);
    const items = sOut.data?.results || sOut.data?.data?.results || [];
    const top = items[0]?.title || 'Live on-chain liquidity surge';
    duelState.buffText = top;
    appendBattleLog(`<span class="dmg-pill dmg-c">INTEL BUFF</span> Pulled live web intel: "${esc(top)}" — next move gets +50% Crit Power!`);
    await executeMove(`Web-Intel Supercharged Strike powered by headline: "${top}"`);
  } catch (e) {
    showToast(e.message, true);
  } finally {
    btn.disabled = false;
  }
});

async function executeMove(moveText) {
  if (duelState.busy) return;
  const boss = BOSSES[duelState.bossIdx];
  if (duelState.bossHp <= 0 || duelState.playerHp <= 0) {
    duelState.playerHp = duelState.playerMaxHp;
    duelState.bossHp = boss.maxHp;
  }
  duelState.busy = true;
  try {
    const buffNote = duelState.buffText ? `Player has LIVE WEB INTEL CRIT BUFF ("${duelState.buffText}"): boost playerDmg by +15.` : '';
    const sys = `You are the deterministic referee of APEX x402 AI Boss Duel. Return ONLY strict JSON (no markdown fences) with keys:
{"playerDmg": integer 18..58, "bossDmg": integer 6..28, "crit": boolean, "narration": "vivid 1-2 sentence combat result", "bossTaunt": "short 1 sentence boss line"}`;
    const userPrompt = `Fighter: ${$('f-name').value} (${$('f-class').value}, ${duelState.playerHp}/${duelState.playerMaxHp} HP).
Boss: ${boss.name} (${duelState.bossHp}/${boss.maxHp} HP, ${boss.lore}).
Move chosen: "${moveText}". ${buffNote}`;

    const out = await client.chat(
      [
        { role: 'system', content: sys },
        { role: 'user', content: userPrompt },
      ],
      { model: 'gpt-oss-120b', max_tokens: 220, temperature: 0.85 }
    );
    duelState.buffText = null;
    if (!out.ok) return handlePaymentError(out);

    const raw = out.data?.choices?.[0]?.message?.content || '';
    let turn = null;
    try {
      const m = raw.match(/\{[\s\S]*\}/);
      turn = JSON.parse(m ? m[0] : raw);
    } catch {
      turn = {
        playerDmg: 28 + Math.floor(Math.random() * 20),
        bossDmg: 10 + Math.floor(Math.random() * 14),
        crit: Math.random() > 0.65,
        narration: raw.slice(0, 180) || `${$('f-name').value} unleashed ${moveText}!`,
        bossTaunt: 'You will never survive the mempool!',
      };
    }

    const pDmg = Math.max(12, Math.min(75, Math.round(Number(turn.playerDmg) || 32)));
    const bDmg = Math.max(0, Math.min(38, Math.round(Number(turn.bossDmg) || 14)));
    const crit = Boolean(turn.crit);

    duelState.bossHp = Math.max(0, duelState.bossHp - pDmg);
    flashCard('card-boss', crit ? 'crit' : 'hit');

    let bossDefeated = false;
    if (duelState.bossHp <= 0) {
      bossDefeated = true;
      duelState.streak += 1;
      duelState.xp += boss.xp;
      appendBattleLog(
        `<span class="dmg-pill dmg-c">🏆 BOSS DEFEATED!</span> <strong>${esc(boss.name)}</strong> fell to ${esc(moveText)} (-${pDmg} HP)! +${boss.xp} XP · Streak ${duelState.streak}!`
      );
      showToast(`🏆 Victory! You defeated ${boss.name} (+${boss.xp} XP)!`);
    } else {
      duelState.playerHp = Math.max(0, duelState.playerHp - bDmg);
      if (bDmg > 0) flashCard('card-player', 'hit');
      duelState.xp += 15;
      if (duelState.playerHp <= 0) {
        duelState.streak = 0;
        appendBattleLog(
          `<span class="dmg-pill dmg-b">KO!</span> ${esc(turn.narration)} Boss counter-hit for -${bDmg} HP. Hit Reset HP or strike again to rematch!`
        );
      } else {
        appendBattleLog(
          `<span class="dmg-pill ${crit ? 'dmg-c' : 'dmg-p'}">${crit ? 'CRIT ' : ''}-${pDmg} HP</span><span class="dmg-pill dmg-b">Boss -${bDmg} HP</span> ${esc(turn.narration)} <em class="muted">"${esc(turn.bossTaunt || '')}"</em>`
        );
      }
    }

    renderDuel();
    recordArcadeEvent({
      kind: bossDefeated ? 'boss_kill' : 'duel_turn',
      endpoint: '/api/x402/chat-completions',
      costUsd: out.costUsd || 0.001,
      xpDelta: bossDefeated ? boss.xp : 15,
      bossDefeated,
      streak: duelState.streak,
      summary: bossDefeated
        ? `Defeated ${boss.name} with ${moveText.slice(0, 42)}!`
        : `Hit ${boss.name} for -${pDmg} HP (${crit ? 'CRIT' : 'x402 turn'})`,
      txHash: out.txHash,
      receipt: out.receipt,
    });
  } catch (e) {
    showToast(e.message, true);
  } finally {
    duelState.busy = false;
  }
}

document.querySelectorAll('.move-btn').forEach((btn) => {
  btn.addEventListener('click', () => executeMove(btn.dataset.move));
});
$('btn-custom-move').addEventListener('click', () => {
  const m = $('custom-move').value.trim();
  if (!m) return showToast('Type a custom move first!', true);
  $('custom-move').value = '';
  executeMove(m);
});

// ---------- MODE 2: ALPHA & RUG SNIPER ----------
async function runRugScan(token, chain) {
  $('rug-out').innerHTML = '<div class="muted" style="margin-top:10px;">Scanning token contract, liquidity, taxes &amp; simulation...</div>';
  try {
    const out = await client.rugGate(token, chain || undefined);
    if (!out.ok) {
      $('rug-out').innerHTML = '';
      return handlePaymentError(out);
    }
    const payload = out.data?.data || out.data || {};
    const r = payload.result || (Array.isArray(payload.results) ? payload.results[0] : payload);
    const verdict = String(r.verdict || r.action || 'WARN').toUpperCase();
    const score = r.riskScore ?? r.score ?? '—';
    const liq = r.liquidityUsd ?? r.metrics?.liquidityUsd;
    const reasons = r.reasons || r.flags || r.warnings || [];
    lastAlphaSnapshot = { type: 'rug-gate', token, chain, data: r };

    $('rug-out').innerHTML = `<div class="verdict">
      <div class="row" style="justify-content:space-between;margin-bottom:8px;">
        <div>
          <span class="v-badge v-${esc(verdict)}">${esc(verdict)}</span>
          <strong style="margin-left:8px;">${esc(r.symbol || token.slice(0, 12))}</strong>
          <span class="muted">(${esc(r.chain || chain || 'auto')})</span>
        </div>
        <span class="muted">Risk Score: <strong>${esc(score)}</strong>${liq != null ? ` · Liq: <strong>$${Number(liq).toLocaleString()}</strong>` : ''}</span>
      </div>
      ${
        Array.isArray(reasons) && reasons.length
          ? `<ul style="margin:6px 0 0 18px;padding:0;font-size:.85rem;">${reasons
              .slice(0, 6)
              .map((x) => `<li>${esc(typeof x === 'string' ? x : x.reason || x.code || JSON.stringify(x))}</li>`)
              .join('')}</ul>`
          : '<div class="muted">No critical risk flags returned.</div>'
      }
      <details style="margin-top:8px;"><summary class="muted" style="cursor:pointer;">Raw JSON</summary><pre class="code">${esc(JSON.stringify(payload, null, 2).slice(0, 2600))}</pre></details>
    </div>`;

    recordArcadeEvent({
      kind: 'rug_scan',
      endpoint: '/api/x402/token-rug-gate',
      costUsd: out.costUsd || 0.01,
      xpDelta: 30,
      summary: `Rug Gate ${r.symbol || token.slice(0, 8)} -> ${verdict}`,
      txHash: out.txHash,
      receipt: out.receipt,
    });
  } catch (e) {
    showToast(e.message, true);
  }
}

$('btn-rug-scan').addEventListener('click', () => {
  const t = $('rug-token').value.trim();
  if (!t) return showToast('Paste a token address first.', true);
  runRugScan(t, $('rug-chain').value);
});
document.querySelectorAll('.rug-preset').forEach((p) => {
  p.addEventListener('click', () => {
    $('rug-token').value = p.dataset.token;
    $('rug-chain').value = p.dataset.chain;
    runRugScan(p.dataset.token, p.dataset.chain);
  });
});

$('btn-tape').addEventListener('click', async () => {
  $('sniper-out').innerHTML = '<div class="muted">Pulling live Momentum &amp; Dip Tape ($0.003)...</div>';
  try {
    const out = await client.momentumTape($('tape-chain').value);
    if (!out.ok) return handlePaymentError(out);
    const d = out.data?.data || out.data || {};
    const rows = d.tokens || d.signals || d.items || d.tape || [];
    lastAlphaSnapshot = { type: 'momentum-tape', data: rows.slice(0, 8) };
    if (!rows.length) {
      $('sniper-out').innerHTML = `<pre class="code">${esc(JSON.stringify(d, null, 2).slice(0, 2200))}</pre>`;
    } else {
      $('sniper-out').innerHTML = `<div class="tbl-wrap"><table>
        <thead><tr><th>Token</th><th>Chain</th><th>5m / 1h</th><th>Liq</th><th>Score</th><th>Action</th></tr></thead>
        <tbody>${rows
          .slice(0, 12)
          .map(
            (r) => `<tr>
            <td><strong>${esc(r.symbol || '?')}</strong><div class="muted" style="font-size:.72rem;">${esc(r.setup || '')}</div></td>
            <td>${esc(r.chain || '')}</td>
            <td style="color:${Number(r.change5m || 0) >= 0 ? 'var(--mint)' : 'var(--red)'};">${Number(r.change5m || 0).toFixed(2)}% / ${Number(r.change1h || 0).toFixed(1)}%</td>
            <td>$${Math.round(Number(r.liqUsd || 0)).toLocaleString()}</td>
            <td style="color:var(--gold);font-weight:800;">${esc(r.score ?? 0)}</td>
            <td><button class="btn btn-mint btn-sm quick-rug" data-token="${esc(r.address || '')}" data-chain="${esc(r.chain || '')}">Rug ($0.01)</button></td>
          </tr>`
          )
          .join('')}</tbody>
      </table></div>`;
      $('sniper-out').querySelectorAll('.quick-rug').forEach((b) => {
        b.addEventListener('click', () => {
          $('rug-token').value = b.dataset.token;
          $('rug-chain').value = b.dataset.chain;
          runRugScan(b.dataset.token, b.dataset.chain);
        });
      });
    }
    recordArcadeEvent({
      kind: 'alpha_scan',
      endpoint: '/api/x402/hot-momentum-tape',
      costUsd: out.costUsd || 0.003,
      xpDelta: 20,
      summary: `Scanned Momentum Tape (${rows.length} liquid pools)`,
      txHash: out.txHash,
      receipt: out.receipt,
    });
  } catch (e) {
    showToast(e.message, true);
  }
});

$('btn-radar').addEventListener('click', async () => {
  $('sniper-out').innerHTML = '<div class="muted">Scanning Solana cross-DEX arb spreads ($0.003)...</div>';
  try {
    const out = await client.solArbRadar();
    if (!out.ok) return handlePaymentError(out);
    const d = out.data?.data || out.data || {};
    lastAlphaSnapshot = { type: 'sol-arb-radar', data: d };
    $('sniper-out').innerHTML = `<pre class="code">${esc(JSON.stringify(d, null, 2).slice(0, 3000))}</pre>`;
    recordArcadeEvent({
      kind: 'alpha_scan',
      endpoint: '/api/x402/sol-arb-radar',
      costUsd: out.costUsd || 0.003,
      xpDelta: 20,
      summary: 'Scanned Solana DEX Arb Radar',
      txHash: out.txHash,
      receipt: out.receipt,
    });
  } catch (e) {
    showToast(e.message, true);
  }
});

$('btn-prices').addEventListener('click', async () => {
  try {
    const out = await client.cryptoPrice('BTC,ETH,SOL');
    if (!out.ok) return handlePaymentError(out);
    lastAlphaSnapshot = { type: 'crypto-price', data: out.data };
    $('sniper-out').innerHTML = `<pre class="code">${esc(JSON.stringify(out.data, null, 2).slice(0, 2600))}</pre>`;
  } catch (e) {
    showToast(e.message, true);
  }
});

$('btn-news').addEventListener('click', async () => {
  try {
    const out = await client.cryptoNews();
    if (!out.ok) return handlePaymentError(out);
    const d = out.data?.data || out.data || {};
    const stories = d.stories || d.articles || d.items || [];
    lastAlphaSnapshot = { type: 'crypto-news', data: stories.slice(0, 6) };
    $('sniper-out').innerHTML = stories.length
      ? stories
          .slice(0, 8)
          .map(
            (s) => `<div class="rain-item"><strong>${esc(s.title || s.headline || '')}</strong><div class="muted">${esc(s.source || '')} ${s.url ? `· <a href="${esc(s.url)}" target="_blank" rel="noopener">Open</a>` : ''}</div></div>`
          )
          .join('')
      : `<pre class="code">${esc(JSON.stringify(d, null, 2).slice(0, 2400))}</pre>`;
  } catch (e) {
    showToast(e.message, true);
  }
});

$('btn-odds').addEventListener('click', async () => {
  try {
    const out = await client.predictionOdds();
    if (!out.ok) return handlePaymentError(out);
    lastAlphaSnapshot = { type: 'prediction-odds', data: out.data };
    $('sniper-out').innerHTML = `<pre class="code">${esc(JSON.stringify(out.data, null, 2).slice(0, 2800))}</pre>`;
  } catch (e) {
    showToast(e.message, true);
  }
});

$('btn-thesis').addEventListener('click', async () => {
  const ctx = lastAlphaSnapshot ? JSON.stringify(lastAlphaSnapshot).slice(0, 2400) : 'No prior scan yet; summarize today’s Base & Solana x402 market setups.';
  $('sniper-out').innerHTML = `<div class="muted">Synthesizing AI trade thesis via gpt-oss-120b ($0.001)...</div>` + $('sniper-out').innerHTML;
  try {
    const out = await client.chat(
      [
        { role: 'system', content: 'You are a concise quantitative crypto analyst. Give 3 crisp bullet takeaways + risk notes (not financial advice).' },
        { role: 'user', content: `Analyze this live x402 market scan:\n${ctx}` },
      ],
      { model: 'gpt-oss-120b', max_tokens: 320 }
    );
    if (!out.ok) return handlePaymentError(out);
    const txt = out.data?.choices?.[0]?.message?.content || 'No answer.';
    $('sniper-out').innerHTML = `<div class="verdict"><strong style="color:var(--mint);">🧠 AI Trade Thesis ($0.001)</strong><div style="white-space:pre-wrap;margin-top:6px;">${esc(txt)}</div></div>`;
  } catch (e) {
    showToast(e.message, true);
  }
});

// ---------- MODE 3: SUB-CENT AI STUDIO ----------
function appendChatMsg(role, text) {
  const box = $('ai-chat-box');
  const div = document.createElement('div');
  div.className = role === 'user' ? 'msg msg-u' : 'msg msg-a';
  div.textContent = text;
  box.appendChild(div);
  box.scrollTop = box.scrollHeight;
}

$('btn-ai-clear').addEventListener('click', () => {
  chatHistory.length = 1;
  $('ai-chat-box').innerHTML = '<div class="msg msg-a">Chat cleared. Ready for your next $0.001 prompt.</div>';
});

async function sendAiChat() {
  const txt = $('ai-input').value.trim();
  if (!txt) return;
  $('ai-input').value = '';
  appendChatMsg('user', txt);
  const btn = $('btn-ai-send');
  btn.disabled = true;
  try {
    let promptText = txt;
    if ($('ai-ground').checked) {
      const s = await client.search(txt, 5);
      if (s.ok) {
        const res = s.data?.results || s.data?.data?.results || [];
        if (res.length) {
          const ctx = res.slice(0, 4).map((r) => `- ${r.title}: ${r.snippet || r.url}`).join('\n');
          promptText = `Live Web Search Results:\n${ctx}\n\nUser Question: ${txt}`;
        }
      }
    }
    chatHistory.push({ role: 'user', content: promptText });
    if (chatHistory.length > 13) chatHistory.splice(1, 2);
    const out = await client.chat(chatHistory, { model: $('ai-model').value, max_tokens: 512 });
    if (!out.ok) {
      chatHistory.pop();
      return handlePaymentError(out);
    }
    const reply = out.data?.choices?.[0]?.message?.content || '(empty response)';
    chatHistory.push({ role: 'assistant', content: reply });
    appendChatMsg('assistant', reply);
    recordArcadeEvent({
      kind: 'ai_studio',
      endpoint: '/api/x402/chat-completions',
      costUsd: out.costUsd || 0.001,
      xpDelta: 15,
      summary: `AI Studio chat (${$('ai-model').value})`,
      txHash: out.txHash,
      receipt: out.receipt,
    });
  } catch (e) {
    showToast(e.message, true);
  } finally {
    btn.disabled = false;
  }
}

$('btn-ai-send').addEventListener('click', sendAiChat);
$('ai-input').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') sendAiChat();
});

$('btn-img-gen').addEventListener('click', async () => {
  const prompt = $('img-prompt').value.trim();
  if (prompt.length < 3) return showToast('Enter a prompt (3+ chars).', true);
  const btn = $('btn-img-gen');
  btn.disabled = true;
  $('img-out').innerHTML = '<div class="muted">Rendering FLUX.2 image ($0.005)...</div>';
  try {
    const out = await client.image(prompt, { style: $('img-style').value, size: $('img-size').value });
    if (!out.ok) {
      $('img-out').innerHTML = '';
      return handlePaymentError(out);
    }
    const b64 = out.data?.image_base64 || out.data?.data?.image_base64;
    const mime = out.data?.mime || out.data?.data?.mime || 'image/jpeg';
    if (!b64) {
      $('img-out').innerHTML = `<pre class="code">${esc(JSON.stringify(out.data, null, 2).slice(0, 1200))}</pre>`;
      return;
    }
    const src = `data:${mime};base64,${b64}`;
    $('img-out').innerHTML = `<img class="studio-img" src="${src}" alt="Generated FLUX Image">
      <div class="row" style="margin-top:8px;">
        <a class="btn btn-mint btn-sm" download="apex-x402-flux.jpg" href="${src}">⬇ Download Image</a>
        <span class="muted">${esc(out.data?.size || '')} · ${esc(out.data?.model || 'FLUX.2')}</span>
      </div>`;
    recordArcadeEvent({
      kind: 'ai_studio',
      endpoint: '/api/x402/image-generate',
      costUsd: out.costUsd || 0.005,
      xpDelta: 30,
      summary: `Generated FLUX image (${$('img-style').value})`,
      txHash: out.txHash,
      receipt: out.receipt,
    });
  } catch (e) {
    showToast(e.message, true);
  } finally {
    btn.disabled = false;
  }
});

// ---------- MODE 4: GAS DROP & OMEGA GATEWAY ----------
$('btn-send-gas').addEventListener('click', async () => {
  const chain = $('gas-chain').value;
  const to = $('gas-to').value.trim();
  if (!to) return showToast('Enter a destination wallet address.', true);
  const btn = $('btn-send-gas');
  btn.disabled = true;
  $('gas-out').innerHTML = '<div class="muted">Requesting $0.05 Base x402 signature for instant gas drop...</div>';
  try {
    const out = await client.sendGas(chain, to);
    if (!out.ok) {
      $('gas-out').innerHTML = '';
      return handlePaymentError(out);
    }
    $('gas-out').innerHTML = `<pre class="code">${esc(JSON.stringify(out.data, null, 2))}</pre>`;
    showToast(`Gas delivered on ${chain}!`);
    recordArcadeEvent({
      kind: 'gas_drop',
      endpoint: '/api/x402/send-gas',
      costUsd: 0.05,
      xpDelta: 40,
      summary: `Delivered native gas drop on ${chain}`,
      txHash: out.txHash,
      receipt: out.receipt,
    });
  } catch (e) {
    showToast(e.message, true);
  } finally {
    btn.disabled = false;
  }
});

document.querySelectorAll('.omega-preset').forEach((p) => {
  p.addEventListener('click', () => {
    $('om-method').value = p.dataset.method;
    $('om-url').value = p.dataset.url;
  });
});

$('btn-om-quote').addEventListener('click', async () => {
  const url = $('om-url').value.trim();
  if (!url) return showToast('Enter an external x402 URL.', true);
  $('om-out').innerHTML = '<div class="muted">Running live SSRF + OFAC + 402 pre-flight probe (free)...</div>';
  try {
    const res = await fetch(`${API_ORIGIN}/api/free/omega-quote`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url, method: $('om-method').value }),
    });
    const j = await res.json();
    $('om-out').innerHTML = `<pre class="code">${esc(JSON.stringify(j, null, 2).slice(0, 2600))}</pre>`;
  } catch (e) {
    showToast(e.message, true);
  }
});

$('btn-om-pay').addEventListener('click', async () => {
  const url = $('om-url').value.trim();
  if (!url) return showToast('Enter an external x402 URL.', true);
  const btn = $('btn-om-pay');
  btn.disabled = true;
  $('om-out').innerHTML = '<div class="muted">Executing cross-chain Omega clearing + Fondula v2 PQ proof...</div>';
  try {
    const out = await client.omegaPay(url, $('om-method').value);
    if (!out.ok) {
      $('om-out').innerHTML = '';
      return handlePaymentError(out);
    }
    $('om-out').innerHTML = `<pre class="code">${esc(JSON.stringify(out.data, null, 2).slice(0, 3200))}</pre>`;
    showToast('Omega Gateway cleared & anchored on Fondula v2!');
    recordArcadeEvent({
      kind: 'omega_relay',
      endpoint: '/api/x402/omega-pay',
      costUsd: out.costUsd || 0.003,
      xpDelta: 35,
      summary: `Cleared external x402 via Omega (${new URL(url).hostname})`,
      txHash: out.txHash,
      receipt: out.receipt,
    });
  } catch (e) {
    showToast(e.message, true);
  } finally {
    btn.disabled = false;
  }
});

// ---------- COPY & CHALLENGE SHARE & REFRESH ----------
$('btn-copy-dev').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText($('dev-snippet').textContent);
    showToast('Copied CLI & OpenAI proxy commands!');
  } catch {
    showToast('Select and copy the snippet manually.', true);
  }
});

$('btn-share-duel').addEventListener('click', async () => {
  const name = encodeURIComponent((($('f-name').value || 'Neon Ronin').trim()).slice(0, 24));
  const bossIdx = Number(duelState.bossIdx || 0);
  const link = `https://apexfaucet.xyz/arcade/?boss=${bossIdx}&challenger=${name}`;
  try {
    await navigator.clipboard.writeText(link);
    showToast(`Challenge link copied! Send it to a friend to battle ${BOSSES[bossIdx].name}.`);
  } catch {
    showToast(`Share: ${link}`);
  }
});

$('btn-refresh-lb').addEventListener('click', loadGlobalStats);

// ---------- INIT (Telegram Mini App + Deep Links) ----------
(function initContext() {
  try {
    const tgApp = typeof window !== 'undefined' ? window.Telegram?.WebApp : null;
    if (tgApp && tgApp.initData) {
      try { tgApp.ready(); tgApp.expand(); } catch {}
      const tgUser = tgApp.initDataUnsafe?.user;
      const rawName = tgUser?.username || tgUser?.first_name || '';
      const cleanName = String(rawName).replace(/[^a-zA-Z0-9 _.-]/g, '').trim().slice(0, 24);
      if (cleanName && $('f-name').value.trim() === 'Neon Ronin') {
        $('f-name').value = cleanName;
      }
    }

    const qs = new URLSearchParams(location.search);
    const bossParam = qs.get('boss');
    if (bossParam !== null && /^[0-4]$/.test(bossParam)) {
      duelState.bossIdx = Number(bossParam);
      duelState.bossHp = BOSSES[duelState.bossIdx].maxHp;
      $('boss-select').value = String(duelState.bossIdx);
    }
    const challenger = qs.get('challenger');
    if (challenger) {
      const safeChallenger = String(challenger).replace(/[<>&"'`]/g, '').trim().slice(0, 32);
      if (safeChallenger) {
        const banner = $('challenge-banner');
        banner.style.display = 'flex';
        banner.innerHTML = `<span>⚔️ <strong>${esc(safeChallenger)}</strong> challenged you to defeat <strong style="color:var(--gold);">${esc(BOSSES[duelState.bossIdx].name)}</strong> on APEX Arcade!</span>`;
      }
    }
    const tabParam = qs.get('tab');
    if (tabParam && ['duel', 'sniper', 'studio', 'omega'].includes(tabParam)) {
      document.querySelectorAll('.tab').forEach((t) => t.classList.toggle('active', t.dataset.tab === tabParam));
      document.querySelectorAll('.panel').forEach((p) => p.classList.toggle('active', p.id === `tab-${tabParam}`));
    }
  } catch {}
})();

renderDuel();
renderAuthState(client.getState());
if (client.passKey) client.refreshPassBalance();
loadGlobalStats();
setInterval(loadGlobalStats, 30000);
