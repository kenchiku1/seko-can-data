const ALLOWED_ORIGINS = [
  'https://seko-can.com',
  'https://www.seko-can.com',
  'https://1ken.seko-can.com',
  'https://seko-can-data.vercel.app'
];

export default async function handler(req, res) {
  const origin = req.headers.origin;
  if (ALLOWED_ORIGINS.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
  }
  res.setHeader('Vary', 'Origin');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { prompt } = req.body || {};
  if (typeof prompt !== 'string' || prompt.length === 0 || prompt.length > 4000) {
    return res.status(400).json({ error: 'promptは1〜4000文字の文字列で指定してください' });
  }

  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) return res.status(500).json({ error: 'APIキーが未設定です' });

  try {
    // リストで存在が確定している「gemini-2.5-flash」を指定
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }]
        })
      }
    );

    const data = await response.json();

    if (data.error) {
      return res.status(500).json({ error: 'API Error: ' + JSON.stringify(data.error) });
    }

    const text = data.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!text) {
      return res.status(500).json({ error: 'AIからの応答が空でした。' });
    }

    // 抽出した解説テキストをアプリ画面に返却
    res.status(200).json({ result: text });

  } catch (error) {
    res.status(500).json({ error: '通信エラー: ' + error.message });
  }
}
