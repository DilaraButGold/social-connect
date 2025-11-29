import { Pool } from 'pg';

// Veritabanı bağlantı ayarları
// Docker-compose dosyamızdaki bilgilerle aynı olmalı
const pool = new Pool({
    user: 'socialuser',
    host: 'localhost',
    database: 'socialdb',
    password: 'socialpassword',
    port: 5432,
});

// Bağlantıyı test edelim
pool.on('connect', () => {
    console.log('🐘 Veritabanına başarıyla bağlanıldı!');
});

// Hata olursa yakalayalım
pool.on('error', (err) => {
    console.error('Veritabanı bağlantı hatası:', err);
});

export default pool;