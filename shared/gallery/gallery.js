(() => {
  'use strict';
  const byId = (id) => document.getElementById(id);
  document.querySelectorAll('[data-open]').forEach((trigger) => {
    trigger.addEventListener('click', () => byId(trigger.dataset.open).showModal());
  });
  document.querySelectorAll('dialog').forEach((dialog) => {
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) dialog.close();
    });
    dialog.addEventListener('close', () => { dialog.scrollTop = 0; });
  });
  const share = byId('share'), address = byId('public-url'), status = byId('result');
  if (!/^https?:$/.test(location.protocol)) share.hidden = true;
  share.addEventListener('click', () => {
    // Only the portfolio path, never a URL token, scene state, search, or bookmark.
    address.value = new URL('./', location.href).href;
    status.textContent = '复制后就可以把网址发给朋友。';
    byId('share-card').showModal();
  });
  address.addEventListener('click', () => address.select());
  byId('copy').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(address.value);
      status.textContent = '链接已复制。';
    } catch {
      address.focus();
      address.select();
      status.textContent = '网址已选中。请长按选择复制，或按 Ctrl+C / ⌘C。';
    }
  });
})();
