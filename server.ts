import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { getFhmzWeatherData } from './server/fhmz.ts';
import { getCityAirQuality } from './server/airQuality.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  app.disable('x-powered-by');

  const ALLOWED_ORIGINS = new Set([
    'https://localhost',
    'http://localhost',
    'capacitor://localhost',
    'ionic://localhost',
  ]);

  app.use('/api', (req, res, next) => {
    const origin = req.headers.origin;
    if (origin && ALLOWED_ORIGINS.has(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    }
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/weather', async (req, res) => {
    try {
      const forceRefresh = req.query.refresh === '1';
      const data = await getFhmzWeatherData(forceRefresh);
      res.setHeader('Cache-Control', 'public, max-age=120');
      res.json(data);
    } catch (error) {
      console.error('FHMZ weather fetch failed:', error instanceof Error ? error.message : 'Unknown error');
      res.status(502).json({
        error: 'Trenutno nije moguće preuzeti podatke sa FHMZ BiH stranice. Pokušajte ponovo za nekoliko trenutaka.',
      });
    }
  });

  app.get('/api/air-quality', async (req, res) => {
    const rawCity = req.query.city;
    if (typeof rawCity !== 'string' || !/^[a-z0-9-]{2,40}$/.test(rawCity)) {
      res.status(400).json({ error: 'Neispravan identifikator grada.' });
      return;
    }
    const rawName = typeof req.query.name === 'string' ? req.query.name.slice(0, 60) : rawCity;

    try {
      const data = await getCityAirQuality(rawCity, rawName);
      if (!data) {
        res.status(404).json({ error: 'Podaci o kvalitetu zraka nisu dostupni za odabrani grad.' });
        return;
      }
      res.setHeader('Cache-Control', 'public, max-age=300');
      res.json(data);
    } catch (error) {
      console.error('Air quality fetch failed:', error instanceof Error ? error.message : 'Unknown error');
      res.status(502).json({
        error: 'Trenutno nije moguće preuzeti podatke o kvalitetu zraka.',
      });
    }
  });

  app.get('/api/widget', async (req, res) => {
    const rawCity = typeof req.query.city === 'string' ? req.query.city.trim().toLowerCase() : 'mostar';
    if (!/^[a-z0-9-]{2,40}$/.test(rawCity)) {
      res.status(400).json({ error: 'Neispravan identifikator grada.' });
      return;
    }

    try {
      const weather = await getFhmzWeatherData(false);
      const city =
        weather.cities.find((c) => c.id === rawCity) ||
        weather.cities.find((c) => c.id === 'mostar') ||
        weather.cities[0];

      if (!city) {
        res.status(404).json({ error: 'Grad nije pronađen.' });
        return;
      }

      const aqi = await getCityAirQuality(city.id, city.name).catch(() => null);
      const today = city.forecast[0] || null;
      const topWarning = city.activeWarnings[0] || null;

      res.setHeader('Cache-Control', 'public, max-age=180');
      res.json({
        city: city.name,
        cityId: city.id,
        region: city.region,
        tempC: city.current?.tempC ?? today?.maxTempC ?? null,
        minTempC: today?.minTempC ?? null,
        maxTempC: today?.maxTempC ?? null,
        condition: city.current?.condition || today?.pm?.condition || today?.am?.condition || '',
        windKmh: city.current?.windKmh ?? null,
        windDir: city.current?.windDir || '',
        humidity: city.current?.humidity ?? null,
        pressureHpa: city.current?.seaLevelPressureHpa ?? city.current?.pressureHpa ?? null,
        aqi: aqi?.europeanAqi ?? null,
        aqiLabel: aqi?.levelLabel ?? null,
        warningCount: city.activeWarnings.length,
        warningLabel: topWarning ? topWarning.severityLabel : null,
        warningSummary: topWarning ? topWarning.summary : null,
        forecast: city.forecast.slice(0, 3).map((d) => ({
          day: d.shortDay,
          date: d.date,
          min: d.minTempC,
          max: d.maxTempC,
          condition: d.pm?.condition || d.am?.condition || '',
        })),
        updatedAt: weather.fetchedAt,
        source: 'FHMZ BiH & Open-Meteo',
      });
    } catch (error) {
      console.error('Widget feed failed:', error instanceof Error ? error.message : 'Unknown error');
      res.status(502).json({ error: 'Trenutno nije moguće učitati podatke za widget.' });
    }
  });

  if (isProduction) {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
      },
      appType: 'spa',
    });

    app.get('/@vite/client', async (_req, res, next) => {
      try {
        const result = await vite.transformRequest('/@vite/client');
        if (!result) {
          next();
          return;
        }
        const patched = result.code
          .replace(
            'transport.connect(createHMRHandler(handleMessage));',
            '/* HMR WebSocket disabled in middleware mode */'
          )
          .replace(
            'this.transport.send(payload).catch((err) => {',
            'Promise.resolve().catch((err) => {'
          );
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        res.send(patched);
      } catch (err) {
        next(err);
      }
    });

    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
