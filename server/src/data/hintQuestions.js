const { getQuestionsForCategory } = require('./contentCache');
const seedContent = require('./seedContent');
const QUESTIONS = (seedContent.HINT_QUESTIONS || []).reduce((acc,q)=>{ if(!acc[q.categoryId]) acc[q.categoryId]=[]; acc[q.categoryId].push(q); return acc },{});
module.exports = { QUESTIONS, getQuestionsForCategory };
