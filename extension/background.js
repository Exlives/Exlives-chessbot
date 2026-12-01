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
async function dispatchTrustedChessMove(tabId, move, boardRect, flipped, mode = 'drag') {
  if (!Number.isInteger(tabId) || !move?.from || !move?.to) {
    throw new Error('Hamle bilgisi geçersiz.');
  }
  const tab = await chrome.tabs.get(tabId);
  const host = new URL(tab.url || '').hostname;
  if (!/^(?:[^.]+\.)?(?:chess\.com|lichess\.org|worldchess\.com)$/i.test(host)) {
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
      const board = [...document.querySelectorAll(selector)]
        .map(b => b.getBoundingClientRect())
        .filter(r => r.width > 120 && r.height > 120 &&
          Math.abs(r.width - r.height) <= Math.max(r.width, r.height) * 0.2 &&
          r.right > 0 && r.bottom > 0 && r.left < innerWidth && r.top < innerHeight)
        .sort((a, b) => b.width * b.height - a.width * a.height)[0];
      if (!board) return { error: 'Satranç tahtası bulunamadı.' };

      const center = sq => {
        let f = sq.charCodeAt(0) - 97;
        let r = 8 - Number(sq[1]);
        if (flipped) { f = 7 - f; r = 7 - r; }
        return { x: board.left + (f + 0.5) * board.width / 8, y: board.top + (r + 0.5) * board.height / 8 };
      };
      const fire = (type, p, buttons) => {
        const el = document.elementFromPoint(p.x, p.y) || document.body;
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
  const okeyTab = /rekoroyun\.com\/(?:okey\.html|embed\/okey\/)/i.test(tab?.url || '');
  const appUrl = chrome.runtime.getURL(okeyTab ? 'okey.html' : 'popup.html');
  let readerError = '';
  if (okeyTab && Number.isInteger(tab?.id)) {
    try {
      await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['okey-content.js'] });
    } catch (error) {
      readerError = error?.message || String(error);
    }
  }
  const windows = await chrome.windows.getAll({ populate: true });
  const existing = windows.find((win) => win.type === 'popup' &&
    win.tabs?.some((item) => /(?:popup|okey)\.html(?:\?|$)/.test(item.url || '')));
  const params = new URLSearchParams();
  if (Number.isInteger(tab?.id)) params.set('tabId', tab.id);
  if (Number.isInteger(tab?.windowId)) params.set('windowId', tab.windowId);
  if (readerError) params.set('readerError', readerError);
  const query = params.toString();
  const target = query ? `?${query}` : '';
  if (existing) {
    if (tab?.id != null) {
      const appTab = existing.tabs.find((item) => /(?:popup|okey)\.html/.test(item.url || ''));
      if (appTab?.id != null) await chrome.tabs.update(appTab.id, { url: `${appUrl}${target}` });
    }
    await chrome.windows.update(existing.id, { focused: true });
    return;
  }
  await chrome.windows.create({
    url: `${appUrl}${target}`,
    type: 'popup',
    focused: true,
    ...await getWindowLayout(!okeyTab)
  });
});
