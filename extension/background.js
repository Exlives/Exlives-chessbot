const appUrl = chrome.runtime.getURL('popup.html');
const wait = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds));

function squareCenter(square, boardRect, flipped) {
  if (!/^[a-h][1-8]$/.test(square)) throw new Error('Geçersiz satranç karesi.');
  let file = square.charCodeAt(0) - 97;
  let row = 8 - Number(square[1]);
  if (flipped) {
    file = 7 - file;
    row = 7 - row;
  }
  return {
    x: boardRect.x + (file + 0.5) * boardRect.width / 8,
    y: boardRect.y + (row + 0.5) * boardRect.height / 8
  };
}

// Hamleyi sayfanın içinden (MAIN dünyası) sentetik fare olaylarıyla uygular.
// chrome.debugger kullanılmadığı için Chrome'un "hata ayıklama" uyarısı çıkmaz.
// Lichess'in chessground'u sentetik (isTrusted=false) olayları yutuyor; bu yüzden
// orada hamleyi debugger üzerinden gerçek input olarak gönderiyoruz.
async function dispatchDebuggerChessMove(tabId, move, flipped, mode = 'drag') {
  if (!Number.isInteger(tabId) || !move?.from || !move?.to) {
    throw new Error('Hamle bilgisi geçersiz.');
  }
  const tab = await chrome.tabs.get(tabId);
  const host = new URL(tab.url || '').hostname;
  if (!/(?:^|\.)lichess\.org$/i.test(host)) {
    throw new Error('Hedef sekme lichess.org değil.');
  }
  const target = { tabId };
  await chrome.debugger.attach(target, '1.3');
  try {
    const currentLayout = await chrome.debugger.sendCommand(target, 'Runtime.evaluate', {
      expression: `(() => {
          const candidates = [...document.querySelectorAll('cg-board')]
            .map(board => board.getBoundingClientRect())
            .filter(rect => rect.width > 120 && rect.height > 120 &&
              Math.abs(rect.width - rect.height) <= Math.max(rect.width, rect.height) * 0.2 &&
              rect.right > 0 && rect.bottom > 0 &&
              rect.left < innerWidth && rect.top < innerHeight)
            .sort((a, b) => b.width * b.height - a.width * a.height);
          const rect = candidates[0];
          return rect ? { x: rect.x, y: rect.y, width: rect.width, height: rect.height } : null;
        })()`,
      returnByValue: true
    });
    const rect = currentLayout?.result?.value;
    if (!rect || ![rect.x, rect.y, rect.width, rect.height].every(Number.isFinite)) {
      throw new Error('Satranç tahtasının güncel boyutlarını okuyamadım.');
    }
    const from = squareCenter(move.from, rect, flipped);
    const to = squareCenter(move.to, rect, flipped);
    const mouse = params => chrome.debugger.sendCommand(target, 'Input.dispatchMouseEvent', params);
    if (mode === 'click') {
      const clickSquare = async point => {
        await mouse({ type: 'mouseMoved', x: point.x, y: point.y, button: 'none', buttons: 0 });
        await wait(25);
        await mouse({ type: 'mousePressed', x: point.x, y: point.y, button: 'left', buttons: 1, clickCount: 1 });
        await wait(35);
        await mouse({ type: 'mouseReleased', x: point.x, y: point.y, button: 'left', buttons: 0, clickCount: 1 });
        await wait(55);
      };
      await clickSquare(from);
      await clickSquare(to);
      return { ok: true };
    }
    if (mode !== 'drag') throw new Error('Bilinmeyen hamle giriş yöntemi.');
    await mouse({ type: 'mouseMoved', x: from.x, y: from.y, button: 'none', buttons: 0 });
    await mouse({ type: 'mousePressed', x: from.x, y: from.y, button: 'left', buttons: 1, clickCount: 1 });
    await wait(35);
    for (let step = 1; step <= 8; step++) {
      const progress = step / 8;
      await mouse({
        type: 'mouseMoved',
        x: from.x + (to.x - from.x) * progress,
        y: from.y + (to.y - from.y) * progress,
        button: 'left', buttons: 1
      });
      await wait(25);
    }
    await wait(35);
    await mouse({ type: 'mouseReleased', x: to.x, y: to.y, button: 'left', buttons: 0, clickCount: 1 });
  } finally {
    await chrome.debugger.detach(target);
  }
  return { ok: true };
}

async function dispatchTrustedChessMove(tabId, move, boardRect, flipped, mode = 'drag') {
  if (!Number.isInteger(tabId) || !move?.from || !move?.to) {
    throw new Error('Hamle bilgisi geçersiz.');
  }
  const tab = await chrome.tabs.get(tabId);
  const host = new URL(tab.url || '').hostname;
  if (/lichess\.org$/i.test(host)) {
    return dispatchDebuggerChessMove(tabId, move, flipped, mode);
  }
  if (!/^(?:[^.]+\.)?(?:chess\.com|worldchess\.com)$/i.test(host)) {
    throw new Error('Hedef sekme desteklenen bir satranç sitesi değil.');
  }
  const boardSelector = host.endsWith('worldchess.com')
    ? '[data-cg-type="board"].cg-board'
    : host.endsWith('lichess.org') ? 'cg-board' : 'wc-chess-board';

  const [injected] = await chrome.scripting.executeScript({
    target: { tabId },
    world: 'MAIN',
    args: [boardSelector, move.from, move.to, !!flipped, mode],
    func: async (selector, from, to, flipped, mode) => {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      const boardEl = [...document.querySelectorAll(selector)]
        .map(b => ({ el: b, rect: b.getBoundingClientRect() }))
        .filter(x => x.rect.width > 120 && x.rect.height > 120 &&
          Math.abs(x.rect.width - x.rect.height) <= Math.max(x.rect.width, x.rect.height) * 0.2 &&
          x.rect.right > 0 && x.rect.bottom > 0 && x.rect.left < innerWidth && x.rect.top < innerHeight)
        .sort((a, b) => b.rect.width * b.rect.height - a.rect.width * a.rect.height)[0]?.el;
      if (!boardEl) return { error: 'Satranç tahtası bulunamadı.' };
      const board = boardEl.getBoundingClientRect();
      // Lichess/WorldChess tahtaları shadow DOM içinde; vuruşu orada yap ki
      // sentetik olaylar chessground'un kendi dinleyicilerine ulaşsın.
      const hitRoot = boardEl.shadowRoot || document;
      const hitTest = (x, y) =>
        (hitRoot.elementFromPoint ? hitRoot.elementFromPoint(x, y) : null) ||
        document.elementFromPoint(x, y) || document.body;

      const center = sq => {
        let f = sq.charCodeAt(0) - 97;
        let r = 8 - Number(sq[1]);
        if (flipped) { f = 7 - f; r = 7 - r; }
        return { x: board.left + (f + 0.5) * board.width / 8, y: board.top + (r + 0.5) * board.height / 8 };
      };
      const fire = (type, p, buttons) => {
        const el = hitTest(p.x, p.y);
        const common = { bubbles: true, cancelable: true, composed: true, clientX: p.x, clientY: p.y, button: 0, buttons, view: window };
        el.dispatchEvent(new PointerEvent(type, { ...common, pointerId: 1, pointerType: 'mouse', isPrimary: true }));
        el.dispatchEvent(new MouseEvent(type.replace('pointer', 'mouse'), common));
        return el;
      };

      const a = center(from);
      const b = center(to);
      if (mode === 'click') {
        fire('pointerdown', a, 1); await wait(35); fire('pointerup', a, 0);
        await wait(90);
        fire('pointerdown', b, 1); await wait(35); fire('pointerup', b, 0);
        return { ok: true };
      }
      fire('pointerdown', a, 1);
      await wait(35);
      for (let step = 1; step <= 8; step++) {
        const t = step / 8;
        fire('pointermove', { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }, 1);
        await wait(25);
      }
      await wait(35);
      fire('pointerup', b, 0);
      return { ok: true };
    }
  });
  const result = injected?.result;
  if (!result) throw new Error('Hamle sayfaya uygulanamadı.');
  if (result.error) throw new Error(result.error);
  return { ok: true };
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type !== 'APPLY_TRUSTED_CHESS_MOVE') return;
  if (sender.id !== chrome.runtime.id || !sender.url?.startsWith(chrome.runtime.getURL(''))) {
    sendResponse({ error: 'Hamle isteğinin kaynağı doğrulanamadı.' });
    return;
  }
  dispatchTrustedChessMove(message.tabId, message.move, message.boardRect, message.flipped, message.mode)
    .then(sendResponse)
    .catch(error => sendResponse({ error: error?.message || String(error) }));
  return true;
});

async function getWindowLayout(restoreSavedBounds = false) {
  const settings = restoreSavedBounds
    ? await chrome.storage.local.get(['chessbotWindowBounds', 'chessbotWindowMode'])
    : {};
  // The app always opens in the normal view. The mini/micro buttons remain
  // available after launch, but the last compact mode is not restored.
  const savedWindowMode = 'full';
  const storedBounds = settings.chessbotWindowBounds;
  const hasFlatBounds = storedBounds &&
    [storedBounds.left, storedBounds.top, storedBounds.width, storedBounds.height].every(Number.isFinite);
  const isNormalSize = bounds => bounds && bounds.width >= 320 && bounds.height >= 560;
  // A legacy flat value may be the old mini/micro size. Only reuse it when
  // it was explicitly saved while the app was in normal mode.
  const savedBounds = hasFlatBounds
    ? (settings.chessbotWindowMode === 'full' && isNormalSize(storedBounds) ? storedBounds : null)
    : (isNormalSize(storedBounds?.[savedWindowMode]) ? storedBounds[savedWindowMode] : null);
  try {
    const displays = await chrome.system.display.getInfo();
    const hasSavedBounds = savedBounds &&
      [savedBounds.left, savedBounds.top, savedBounds.width, savedBounds.height].every(Number.isFinite);
    const savedDisplay = hasSavedBounds && displays.find(({ workArea }) =>
      savedBounds.left + savedBounds.width / 2 >= workArea.left &&
      savedBounds.left + savedBounds.width / 2 < workArea.left + workArea.width &&
      savedBounds.top + savedBounds.height / 2 >= workArea.top &&
      savedBounds.top + savedBounds.height / 2 < workArea.top + workArea.height);
    const display = savedDisplay || displays.find((item) => item.isPrimary) || displays[0];
    const area = display?.workArea;
    if (area) {
      if (hasSavedBounds) {
        const width = Math.min(Math.max(180, savedBounds.width), area.width);
        const height = Math.min(Math.max(88, savedBounds.height), area.height);
        return {
          width,
          height,
          left: Math.min(Math.max(savedBounds.left, area.left), area.left + area.width - width),
          top: Math.min(Math.max(savedBounds.top, area.top), area.top + area.height - height)
        };
      }
      const { width, height } = savedWindowMode === 'micro'
        ? { width: 230, height: 88 }
        : savedWindowMode === 'mini'
          ? { width: Math.max(180, Math.min(320, area.width - 16)), height: 190 }
          : {
              width: Math.min(520, Math.max(320, area.width - 24)),
              height: Math.min(1000, Math.max(560, area.height))
            };
      const safeWidth = Math.min(width, area.width);
      const safeHeight = Math.min(height, area.height);
      return {
        width: safeWidth,
        height: safeHeight,
        left: area.left + area.width - safeWidth,
        top: area.top
      };
    }
  } catch { /* Use the browser's default placement if display info is unavailable. */ }
  return {};
}

chrome.action.onClicked.addListener(async (tab) => {
  const appUrl = chrome.runtime.getURL('popup.html');
  const windows = await chrome.windows.getAll({ populate: true });
  const existing = windows.find((win) => win.type === 'popup' &&
    win.tabs?.some((item) => /popup\.html(?:\?|$)/.test(item.url || '')));
  const params = new URLSearchParams();
  if (Number.isInteger(tab?.id)) params.set('tabId', tab.id);
  if (Number.isInteger(tab?.windowId)) params.set('windowId', tab.windowId);
  const query = params.toString();
  const target = query ? `?${query}` : '';
  if (existing) {
    if (tab?.id != null) {
      const appTab = existing.tabs.find((item) => /popup\.html/.test(item.url || ''));
      if (appTab?.id != null) await chrome.tabs.update(appTab.id, { url: `${appUrl}${target}` });
    }
    await chrome.windows.update(existing.id, { focused: true });
    return;
  }
  await chrome.windows.create({
    url: `${appUrl}${target}`,
    type: 'popup',
    focused: true,
    ...await getWindowLayout(true)
  });
});
