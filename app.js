/* ===== Modern Kids — boot ===== */
(async function () {
  try { await boot(); } catch (e) { console.error(e); renderLogin(); }
  // auto backup once a day, quietly
  try {
    if (S.staff && can('backup.export')) {
      const last = await sel('backups', 'select=created_at&order=created_at.desc&limit=1');
      const stamp = last && last[0] ? new Date(last[0].created_at).getTime() : 0;
      if (Date.now() - stamp > 12 * 3600 * 1000) {
        rpc('api_backup', { p_kind: 'auto' }).catch(() => {});
      }
    }
  } catch (e) { }
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
})();
