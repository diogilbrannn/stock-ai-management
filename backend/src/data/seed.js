const bcrypt = require('bcryptjs');
const { getOffsetDateIso } = require('../utils/dateUtils');

function createSeedData(now = new Date()) {
  const users = [
    {
      id: 'usr-1',
      nama: 'Admin Gudang',
      email: 'admin@stockai.demo',
      password_hash: bcrypt.hashSync('admin123', 10),
      role: 'Admin Gudang'
    },
    {
      id: 'usr-2',
      nama: 'Pemilik Toko',
      email: 'owner@stockai.demo',
      password_hash: bcrypt.hashSync('owner123', 10),
      role: 'Pemilik Toko'
    }
  ];

  const suppliers = [
    {
      id: 'sup-1',
      nama: 'CV Berkah',
      telepon: '0812-3456-7890',
      lead_time_hari: 3
    },
    {
      id: 'sup-2',
      nama: 'UD Makmur',
      telepon: '0857-1234-5678',
      lead_time_hari: 2
    },
    {
      id: 'sup-3',
      nama: 'PT Maju',
      telepon: '0878-9876-5432',
      lead_time_hari: 5
    }
  ];

  const products = [
    {
      id: 'prod-1',
      nama: 'Beras 5 kg',
      sku: 'BRS-5KG',
      supplier_id: 'sup-1',
      stok_awal: 30,
      stok_minimum: 10
    },
    {
      id: 'prod-2',
      nama: 'Gula 1 kg',
      sku: 'GLA-1KG',
      supplier_id: 'sup-2',
      stok_awal: 20,
      stok_minimum: 12
    },
    {
      id: 'prod-3',
      nama: 'Minyak 1 L',
      sku: 'MYK-1L',
      supplier_id: 'sup-3',
      stok_awal: 40,
      stok_minimum: 15
    },
    {
      id: 'prod-4',
      nama: 'Tepung Terigu 1 kg',
      sku: 'TPG-1KG',
      supplier_id: 'sup-2',
      stok_awal: 18,
      stok_minimum: 10
    },
    {
      id: 'prod-5',
      nama: 'Mie Instan (Dus)',
      sku: 'MIE-DUS',
      supplier_id: 'sup-1',
      stok_awal: 25,
      stok_minimum: 8
    },
    {
      id: 'prod-6',
      nama: 'Susu UHT 1 L',
      sku: 'SSU-1L',
      supplier_id: 'sup-3',
      stok_awal: 20,
      stok_minimum: 10
    }
  ];

  const transactions = [
    {
      id: 'trx-1',
      product_id: 'prod-1',
      jenis: 'IN',
      jumlah: 10,
      tanggal: getOffsetDateIso(6, now)
    },
    {
      id: 'trx-2',
      product_id: 'prod-1',
      jenis: 'OUT',
      jumlah: 8,
      tanggal: getOffsetDateIso(5, now)
    },
    {
      id: 'trx-3',
      product_id: 'prod-1',
      jenis: 'OUT',
      jumlah: 10,
      tanggal: getOffsetDateIso(3, now)
    },
    {
      id: 'trx-4',
      product_id: 'prod-1',
      jenis: 'OUT',
      jumlah: 10,
      tanggal: getOffsetDateIso(1, now)
    },
    {
      id: 'trx-5',
      product_id: 'prod-2',
      jenis: 'IN',
      jumlah: 5,
      tanggal: getOffsetDateIso(5, now)
    },
    {
      id: 'trx-6',
      product_id: 'prod-2',
      jenis: 'OUT',
      jumlah: 9,
      tanggal: getOffsetDateIso(4, now)
    },
    {
      id: 'trx-7',
      product_id: 'prod-2',
      jenis: 'OUT',
      jumlah: 7,
      tanggal: getOffsetDateIso(1, now)
    },
    {
      id: 'trx-8',
      product_id: 'prod-3',
      jenis: 'IN',
      jumlah: 26,
      tanggal: getOffsetDateIso(6, now)
    },
    {
      id: 'trx-9',
      product_id: 'prod-3',
      jenis: 'OUT',
      jumlah: 7,
      tanggal: getOffsetDateIso(4, now)
    },
    {
      id: 'trx-10',
      product_id: 'prod-3',
      jenis: 'OUT',
      jumlah: 7,
      tanggal: getOffsetDateIso(2, now)
    },
    {
      id: 'trx-11',
      product_id: 'prod-4',
      jenis: 'OUT',
      jumlah: 6,
      tanggal: getOffsetDateIso(5, now)
    },
    {
      id: 'trx-12',
      product_id: 'prod-4',
      jenis: 'OUT',
      jumlah: 6,
      tanggal: getOffsetDateIso(2, now)
    },
    {
      id: 'trx-13',
      product_id: 'prod-5',
      jenis: 'IN',
      jumlah: 15,
      tanggal: getOffsetDateIso(4, now)
    },
    {
      id: 'trx-14',
      product_id: 'prod-5',
      jenis: 'OUT',
      jumlah: 14,
      tanggal: getOffsetDateIso(2, now)
    },
    {
      id: 'trx-15',
      product_id: 'prod-6',
      jenis: 'IN',
      jumlah: 10,
      tanggal: getOffsetDateIso(5, now)
    }
  ];

  return {
    users,
    suppliers,
    products,
    transactions
  };
}

module.exports = { createSeedData };
