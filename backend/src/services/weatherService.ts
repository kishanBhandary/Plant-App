import { prisma } from '../lib/prisma.js';

export interface WeatherCareAdvice {
  cityName: string;
  temperatureC: number;
  humidityPct: number;
  precipitationMm: number;
  conditionLabel: string;
  wateringAdvice: string;
  cached: boolean;
}

export function buildWateringAdvice(tempC: number, humidityPct: number, precipitationMm: number): string {
  if (precipitationMm >= 4) {
    return 'Rain is expected or recent—skip outdoor watering and check soil drainage before watering.';
  }
  if (tempC >= 30 && humidityPct < 45) {
    return 'Warm, dry air increases evaporation. Check outdoor and windowsill plants a day earlier than usual.';
  }
  if (tempC <= 10) {
    return 'Cooler temperatures slow plant growth. Let the topsoil dry a bit longer before watering.';
  }
  return 'Mild conditions today—stick to your regular watering schedule and check topsoil moisture first.';
}

const CACHE_TTL_MS = 30 * 60 * 1000;

export async function getWeatherCareAdvice(city: string): Promise<WeatherCareAdvice> {
  const cityKey = city.trim().toLowerCase();
  const cached = await prisma.weatherAdviceCache.findUnique({ where: { cityKey } });
  if (cached && Date.now() - cached.fetchedAt.getTime() < CACHE_TTL_MS) {
    return {
      cityName: cached.cityName,
      temperatureC: cached.temperatureC,
      humidityPct: cached.humidityPct,
      precipitationMm: cached.precipitationMm,
      conditionLabel: cached.conditionLabel,
      wateringAdvice: cached.wateringAdvice,
      cached: true,
    };
  }

  try {
    const geoRes = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`,
    );
    const geoJson = (await geoRes.json()) as { results?: Array<{ name: string; latitude: number; longitude: number }> };
    const place = geoJson.results?.[0];
    if (!place) {
      throw new Error('City not found');
    }

    const weatherRes = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,relative_humidity_2m,precipitation`,
    );
    const weatherJson = (await weatherRes.json()) as {
      current?: { temperature_2m?: number; relative_humidity_2m?: number; precipitation?: number };
    };

    const temperatureC = Number(weatherJson.current?.temperature_2m ?? 22);
    const humidityPct = Math.round(Number(weatherJson.current?.relative_humidity_2m ?? 55));
    const precipitationMm = Number(weatherJson.current?.precipitation ?? 0);
    const conditionLabel =
      precipitationMm >= 2 ? 'Rainy' : temperatureC >= 28 ? 'Warm & Sunny' : temperatureC <= 12 ? 'Cool' : 'Temperate';
    const wateringAdvice = buildWateringAdvice(temperatureC, humidityPct, precipitationMm);

    await prisma.weatherAdviceCache.upsert({
      where: { cityKey },
      update: {
        cityName: place.name,
        temperatureC,
        humidityPct,
        precipitationMm,
        conditionLabel,
        wateringAdvice,
        fetchedAt: new Date(),
      },
      create: {
        cityKey,
        cityName: place.name,
        temperatureC,
        humidityPct,
        precipitationMm,
        conditionLabel,
        wateringAdvice,
      },
    });

    return {
      cityName: place.name,
      temperatureC,
      humidityPct,
      precipitationMm,
      conditionLabel,
      wateringAdvice,
      cached: false,
    };
  } catch {
    return {
      cityName: city.trim(),
      temperatureC: 21,
      humidityPct: 55,
      precipitationMm: 0,
      conditionLabel: 'Offline Estimate',
      wateringAdvice: 'Weather service unavailable—follow your local SQLite watering schedule and check soil moisture.',
      cached: false,
    };
  }
}
