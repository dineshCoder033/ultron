const axios = require('axios');
const env = require('../../config/environment');

async function geocodeCity(city) {
  const res = await axios.get('https://geocoding-api.open-meteo.com/v1/search', {
    params: { name: city, count: 1 },
    timeout: 8000,
  });
  const first = res.data?.results?.[0];
  if (!first) return null;
  return { latitude: first.latitude, longitude: first.longitude, name: first.name };
}

async function getWeather({ city, latitude, longitude } = {}) {
  let lat = latitude ?? env.defaultLat;
  let lon = longitude ?? env.defaultLon;
  let label = city || env.defaultCity;

  if (city && (latitude == null || longitude == null)) {
    const geo = await geocodeCity(city);
    if (geo) {
      lat = geo.latitude;
      lon = geo.longitude;
      label = geo.name;
    }
  }

  const res = await axios.get('https://api.open-meteo.com/v1/forecast', {
    params: {
      latitude: lat,
      longitude: lon,
      current: 'temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code',
      timezone: 'auto',
    },
    timeout: 8000,
  });

  const current = res.data?.current || {};
  const temp = current.temperature_2m;
  const humidity = current.relative_humidity_2m;
  const wind = current.wind_speed_10m;

  return {
    city: label,
    latitude: lat,
    longitude: lon,
    temperatureC: temp,
    humidityPercent: humidity,
    windSpeedKmh: wind,
    weatherCode: current.weather_code,
    attribution: 'Weather data by Open-Meteo.com',
    voiceMessage: `In ${label}, it is currently ${temp} degrees Celsius with ${humidity} percent humidity and wind speed ${wind} kilometers per hour.`,
  };
}

module.exports = { getWeather };
