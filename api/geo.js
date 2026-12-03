// Devolve a localização aproximada do visitante a partir dos cabeçalhos
// de geolocalização que a Vercel adiciona a cada requisição (baseados no IP).
// Nada é salvo e nenhum serviço de terceiros é chamado.
module.exports = (req, res) => {
  const h = req.headers;
  const decode = v => {
    if (!v) return null;
    try { return decodeURIComponent(v).slice(0, 60); } catch { return String(v).slice(0, 60); }
  };
  const lat = parseFloat(h['x-vercel-ip-latitude']);
  const lon = parseFloat(h['x-vercel-ip-longitude']);

  res.setHeader('Cache-Control', 'private, no-store');
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
    res.statusCode = 204;
    return res.end();
  }
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify({
    lat,
    lon,
    city: decode(h['x-vercel-ip-city']),
    region: decode(h['x-vercel-ip-country-region']),
    country: decode(h['x-vercel-ip-country']),
  }));
};
