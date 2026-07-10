// api/kv.js
// Función serverless de Vercel: hace de "puente" seguro entre la página
// y la base de datos (Upstash Redis). El token secreto nunca llega al navegador.
//
// Necesita dos variables de entorno configuradas en Vercel:
//   UPSTASH_REDIS_REST_URL
//   UPSTASH_REDIS_REST_TOKEN

module.exports = async function handler(req, res) {
  const UPSTASH_URL = process.env.UPSTASH_REDIS_REST_URL;
  const UPSTASH_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN;

  if (!UPSTASH_URL || !UPSTASH_TOKEN) {
    res.status(500).json({
      error: "Falta configurar UPSTASH_REDIS_REST_URL y UPSTASH_REDIS_REST_TOKEN en Vercel (Project Settings > Environment Variables)."
    });
    return;
  }

  const isGet = req.method === "GET";
  const action = isGet ? req.query.action : req.body?.action;
  const key = isGet ? req.query.key : req.body?.key;
  const value = isGet ? undefined : req.body?.value;

  if (!key) {
    res.status(400).json({ error: "Falta el parámetro 'key'." });
    return;
  }

  try {
    if (action === "get") {
      const r = await fetch(`${UPSTASH_URL}/get/${encodeURIComponent(key)}`, {
        headers: { Authorization: `Bearer ${UPSTASH_TOKEN}` }
      });
      const data = await r.json();
      res.status(200).json({ value: data.result });
    } else if (action === "set") {
      const r = await fetch(`${UPSTASH_URL}/set/${encodeURIComponent(key)}`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${UPSTASH_TOKEN}`,
          "Content-Type": "text/plain"
        },
        body: value ?? ""
      });
      const data = await r.json();
      res.status(200).json({ ok: data.result === "OK" });
    } else if (action === "delete") {
      const r = await fetch(`${UPSTASH_URL}/del/${encodeURIComponent(key)}`, {
        headers: { Authorization: `Bearer ${UPSTASH_TOKEN}` }
      });
      const data = await r.json();
      res.status(200).json({ ok: true, deleted: data.result });
    } else {
      res.status(400).json({ error: "Acción inválida. Usa 'get', 'set' o 'delete'." });
    }
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};
