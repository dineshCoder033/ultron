const axios = require('axios');
const env = require('../../config/environment');

async function getNews({ topic, country = env.newsCountry } = {}) {
  if (!env.newsApiKey) {
    return {
      configured: false,
      headlines: [],
      voiceMessage: 'News API key is not configured yet. Add NEWS_API_KEY in backend/.env to hear live headlines.',
    };
  }

  const res = await axios.get('https://newsapi.org/v2/top-headlines', {
    params: {
      country,
      category: topic || undefined,
      pageSize: 5,
      apiKey: env.newsApiKey,
    },
    timeout: 8000,
  });

  const headlines = (res.data?.articles || []).map((a) => ({
    title: a.title,
    source: a.source?.name,
    url: a.url,
  }));

  const spoken = headlines
    .slice(0, 3)
    .map((h, i) => `${i + 1}. ${h.title}`)
    .join('. ');

  return {
    configured: true,
    headlines,
    voiceMessage: headlines.length ? `Here are the top headlines: ${spoken}` : 'No headlines found right now.',
  };
}

module.exports = { getNews };
