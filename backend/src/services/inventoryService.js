function sortTransactionsChronologically(transactions) {
  return [...transactions].sort((a, b) => {
    const dateCmp = String(a.tanggal).localeCompare(String(b.tanggal));
    if (dateCmp !== 0) return dateCmp;

    // Pada tanggal yang sama, transaksi IN diproses sebelum OUT
    if (a.jenis !== b.jenis) {
      return a.jenis === 'IN' ? -1 : 1;
    }

    return String(a.id).localeCompare(String(b.id));
  });
}

function calculateCurrentStock(product, transactions) {
  const stokAwal = Number(product.stok_awal);
  let totalIn = 0;
  let totalOut = 0;

  for (const trx of transactions) {
    if (trx.product_id !== product.id) continue;
    const jumlah = Number(trx.jumlah);
    if (trx.jenis === 'IN') {
      totalIn += jumlah;
    } else if (trx.jenis === 'OUT') {
      totalOut += jumlah;
    }
  }

  return stokAwal + totalIn - totalOut;
}

function validateStockHistory(stokAwal, productTransactions) {
  let balance = Number(stokAwal);
  if (balance < 0) {
    return {
      valid: false,
      message: 'Stok awal tidak boleh menghasilkan saldo negatif.'
    };
  }

  const sorted = sortTransactionsChronologically(productTransactions);
  for (const trx of sorted) {
    const qty = Number(trx.jumlah);
    balance = trx.jenis === 'IN' ? balance + qty : balance - qty;
    if (balance < 0) {
      return {
        valid: false,
        message: `Saldo stok menjadi negatif (${balance} unit) pada tanggal ${trx.tanggal}.`
      };
    }
  }

  return {
    valid: true,
    finalBalance: balance
  };
}

module.exports = {
  sortTransactionsChronologically,
  calculateCurrentStock,
  validateStockHistory
};
