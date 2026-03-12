const https = require('https');

/**
 * JSONFIRST intent parser for Mistral AI pipelines.
 * Adds a structured governance layer before Mistral processes user input.
 *
 * @param {string} text - Raw natural language input
 * @param {string} apiKey - Your JSONFIRST API key
 * @param {object} [options] - { mode: 'ANTI_CREDIT_WASTE_V2' | 'MAX_PERFORMANCE' }
 * @returns {Promise<object>} JDON structured intent
 */
function parseIntent(text, apiKey, options = {}) {
  const payload = JSON.stringify({
    text,
    mode: options.mode || 'ANTI_CREDIT_WASTE_V2'
  });

  return new Promise((resolve, reject) => {
    const req = https.request({
      hostname: 'jsonfirst.com',
      path: '/api/convert',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
        'Content-Length': Buffer.byteLength(payload)
      }
    }, (res) => {
      let data = '';
      res.on('data', chunk => { data += chunk; });
      res.on('end', () => {
        try { resolve(JSON.parse(data)); }
        catch (e) { reject(new Error('Invalid JSON response from JSONFIRST')); }
      });
    });
    req.on('error', reject);
    req.write(payload);
    req.end();
  });
}

/**
 * Returns a Mistral-ready system prompt enriched with JSONFIRST structured intent.
 * Inject into your Mistral chat completion for deterministic execution.
 *
 * @param {string} text - User input
 * @param {string} apiKey - JSONFIRST API key
 * @returns {Promise<string>} System prompt with embedded JDON context
 */
async function buildSystemPrompt(text, apiKey, basePrompt = '') {
  const jdon = await parseIntent(text, apiKey);
  return `${basePrompt}\n\nStructured intent for this request:\n${JSON.stringify(jdon.jdons?.[0] || jdon, null, 2)}\n\nExecute based on the structured intent above.`;
}

module.exports = { parseIntent, buildSystemPrompt };
