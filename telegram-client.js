window.hawalaTelegram = async function(kind, data) {
  try {
    if (location.origin !== 'http://127.0.0.1:8787') throw Error('local server required');
    const r = await fetch('/api/telegram', {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({kind,...data})});
    const result = await r.json();
    if(!result.ok) throw Error('Telegram delivery failed');
    return true;
  } catch {
    console.warn('Telegram notification not confirmed');
    alert('عملیات حواله انجام شد، اما ارسال پیام تلگرام تأیید نشد. حواله را دوباره ثبت نکنید؛ اتصال سرور تلگرام را بررسی کنید.');
    return false;
  }
};
