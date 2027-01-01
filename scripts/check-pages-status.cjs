'use strict';

const { appendFileSync } = require('node:fs');
const { setTimeout: sleep } = require('node:timers/promises');

// A missing Pages endpoint can mean "not configured" OR "not authorized".
// Only the repository's explicit has_pages=false is a successful skip.
async function pagesEnabled(request, wait = sleep) {
  for (let attempt = 1; ; attempt++) {
    let response;
    try {
      response = await request();
    } catch (error) {
      if (attempt === 3) throw new Error('GitHub repository status request failed', { cause: error });
      await wait(1000 * attempt);
      continue;
    }
    if (response.ok) {
      const repo = await response.json();
      if (typeof repo?.has_pages !== 'boolean') throw new Error('GitHub did not return a boolean has_pages');
      return repo.has_pages;
    }
    if (response.status < 500 || attempt === 3) {
      throw new Error(`GitHub repository status request failed (HTTP ${response.status})`);
    }
    await response.body?.cancel();
    await wait(1000 * attempt);
  }
}

module.exports = { pagesEnabled };
if (require.main === module) {
  const { GITHUB_API_URL, GITHUB_REPOSITORY, GH_TOKEN, GITHUB_OUTPUT } = process.env;
  pagesEnabled(() => fetch(`${GITHUB_API_URL}/repos/${GITHUB_REPOSITORY}`, {
    headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${GH_TOKEN}` },
    signal: AbortSignal.timeout(15000),
  })).then(ready => {
    appendFileSync(GITHUB_OUTPUT, `ready=${ready}\n`);
    console.log(`GitHub Pages enabled: ${ready}`);
  }).catch(error => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
