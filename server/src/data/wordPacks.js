const { DEFAULT_WORD_PACK, getWordsForPack, getPackMeta, isValidWordPack } = require('./contentCache');
const seedContent = require('./seedContent');
const WORD_PACKS_META = (seedContent.WORD_PACKS || []).map((p) => ({ id:p.id, label:p.title, shortLabel:p.shortTitle || p.title, description:p.description || '', icon:p.icon || 'cards-outline' }));
const WORD_PACKS = (seedContent.WORD_PACKS || []).reduce((acc,p)=>{acc[p.id]=p.words||[]; return acc},{});
module.exports = { DEFAULT_WORD_PACK, WORD_PACKS, WORD_PACKS_META, getWordsForPack, getPackMeta, isValidWordPack };
