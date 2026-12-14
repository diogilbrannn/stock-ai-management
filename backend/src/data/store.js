const { createSeedData } = require('./seed');

function createStore(now = new Date()) {
  const seed = createSeedData(now);

  const store = {
    users: seed.users.map((item) => ({ ...item })),
    suppliers: seed.suppliers.map((item) => ({ ...item })),
    products: seed.products.map((item) => ({ ...item })),
    transactions: seed.transactions.map((item) => ({ ...item })),
    sessions: new Map(),

    nextId(prefix, collection) {
      let maxNum = 0;
      for (const item of collection) {
        const match = String(item.id || '').match(/(\d+)$/);
        if (match) {
          const num = Number(match[1]);
          if (num > maxNum) maxNum = num;
        }
      }
      return `${prefix}-${maxNum + 1}`;
    }
  };

  return store;
}

module.exports = { createStore };
