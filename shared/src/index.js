const game = require('./game');
const events = require('./events');
const hintCategories = require('./hintCategories');

module.exports = {
  ...game,
  ...events,
  ...hintCategories
};
