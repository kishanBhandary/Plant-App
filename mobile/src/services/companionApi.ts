export interface PlantGuideSuggestion {
  id: number;
  slug: string;
  commonName: string;
  scientificName: string;
  category: string;
  wateringFrequencyDays: number;
  sunlight: string;
  soilType: string;
  fertilizingFrequency: string;
  careSummary: string;
}

export interface WeatherCareAdvice {
  cityName: string;
  temperatureC: number;
  humidityPct: number;
  precipitationMm: number;
  conditionLabel: string;
  wateringAdvice: string;
  cached: boolean;
}

export async function searchPlantGuidesOptional(
  baseUrl: string,
  query: string,
): Promise<PlantGuideSuggestion[]> {
  if (!baseUrl.trim()) return [];
  const cleanBase = baseUrl.replace(/\/+$/, '');
  const res = await fetch(
    `${cleanBase}/api/plant-guide/search?q=${encodeURIComponent(query.trim())}`,
  );
  if (!res.ok) throw new Error('Companion plant guide unavailable');
  const json = (await res.json()) as { guides?: PlantGuideSuggestion[] };
  return json.guides ?? [];
}

export async function fetchWeatherAdviceOptional(
  baseUrl: string,
  city: string,
): Promise<WeatherCareAdvice | null> {
  if (!baseUrl.trim() || !city.trim()) return null;
  const cleanBase = baseUrl.replace(/\/+$/, '');
  const res = await fetch(
    `${cleanBase}/api/weather/care-advice?city=${encodeURIComponent(city.trim())}`,
  );
  if (!res.ok) throw new Error('Weather service unavailable');
  const json = (await res.json()) as { advice?: WeatherCareAdvice };
  return json.advice ?? null;
}

export interface BackendAuthResult {
  token: string;
  user: { id: number; name: string; email: string };
}

export async function authWithBackendOptional(
  baseUrl: string,
  mode: 'login' | 'register',
  payload: { name?: string; email: string; password: string },
): Promise<BackendAuthResult | null> {
  if (!baseUrl.trim()) return null;
  const cleanBase = baseUrl.replace(/\/+$/, '');
  const res = await fetch(`${cleanBase}/api/auth/${mode}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = (await res.json()) as BackendAuthResult & { message?: string };
  if (!res.ok) {
    throw new Error(data.message || 'Authentication failed.');
  }
  return data;
}
