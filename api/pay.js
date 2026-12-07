module.exports = async (req, res) => {
  const base = (process.env.GATEWAY_BASE || 'https://onlyjee.my.id/v1/payments').replace(/\/+$/, '');
  const p = req.query.path;
  const path = p ? '/' + [].concat(p).join('/') : '';
  const m = req.method;
  const ok = (path === '' && m === 'POST') ||
    (/^\/[\w-]+$/.test(path) && m === 'GET') ||
    (/^\/[\w-]+\/qr$/.test(path) && m === 'GET') ||
    (/^\/[\w-]+\/cancel$/.test(path) && m === 'POST');
  if (!ok) return res.status(404).json({ success: false, message: 'Not found' });
  if (!process.env.GATEWAY_API_KEY) return res.status(500).json({ success: false, message: 'GATEWAY_API_KEY belum diset' });

  let body;
  if (path === '') {
    const d = req.body || {};
    const amount = Number(d.amount);
    if (!Number.isInteger(amount) || amount < 1000 || amount % 1000 !== 0)
      return res.status(400).json({ success: false, message: 'Nominal tidak valid' });
    body = JSON.stringify({
      order_id: String(d.order_id || ('ORDER-' + Date.now())).slice(0, 64),
      amount, expires_minutes: 10, environment: process.env.ENVIRONMENT || 'live'
    });
  }
  try {
    const r = await fetch(base + path, {
      method: m, body,
      headers: { 'X-API-Key': process.env.GATEWAY_API_KEY, 'Content-Type': 'application/json' }
    });
    res.status(r.status);
    res.setHeader('Content-Type', r.headers.get('content-type') || 'application/json');
    res.send(Buffer.from(await r.arrayBuffer()));
  } catch (e) {
    res.status(502).json({ success: false, message: 'Gateway tidak bisa dihubungi' });
  }
};
