require('dotenv').config();
const { safeLoadContentCache, getContentCacheStats, getWordsForPack, getQuestionsForCategory } = require('../data/contentCache');
async function main(){await safeLoadContentCache(); console.log('Cache stats:',getContentCacheStats()); console.log('Random words sample:',getWordsForPack('random').slice(0,10)); console.log('Football sample:',getWordsForPack('football_hard').slice(0,10)); console.log('WHO_AM_I questions:',getQuestionsForCategory('WHO_AM_I').length); console.log('EMOJI questions:',getQuestionsForCategory('EMOJI').length)}
main().catch(e=>{console.error(e); process.exit(1)});
