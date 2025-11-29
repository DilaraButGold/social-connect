🌍 Social Connect - Full Stack Social Platform

Social Connect, modern web ve mobil teknolojileri kullanılarak geliştirilmiş; gerçek zamanlı akış, medya yönetimi ve gelişmiş arama özelliklerine sahip tam kapsamlı bir sosyal medya platformudur.

Bu proje, Monorepo mimarisi üzerinde Backend (Node.js/TypeScript) ve Mobile (React Native) uygulamalarını birleştirir.

 Mimari ve Teknoloji Yığını

Katman

Teknoloji

Açıklama

Mobile

React Native (Expo)

Cross-platform (iOS/Android) mobil arayüz.

Backend

Node.js & Express

RESTful API ve iş mantığı katmanı.

Dil

TypeScript

Tip güvenliği ve ölçeklenebilir kod yapısı.

Veritabanı

PostgreSQL

İlişkisel veri modelleme (Complex JOINs).

Güvenlik

JWT & Bcrypt

Stateless kimlik doğrulama ve veri şifreleme.

Medya

Multer

Dosya yükleme ve statik sunum (Static Serving).

DevOps

Docker

Veritabanı ve yönetim paneli konteynerizasyonu.

🚀 Temel Özellikler

📱 Mobil Uygulama

🔐 Kimlik Yönetimi: Kayıt ol, Giriş yap ve Oturumu cihazda sakla (AsyncStorage).

🏠 Akış (Feed): Takip edilen kullanıcıların ve kişinin kendi gönderilerinin zaman tüneli.

📸 Medya Paylaşımı: Galeriden fotoğraf seçip sunucuya yükleme.

🔍 Keşfet & Takip: Kullanıcı adına göre arama yapma ve takip etme sistemi.

🗑️ CRUD İşlemleri: Kullanıcılar kendi gönderilerini silebilir.

🖥️ Backend API

🛡️ Middleware Koruması: Token tabanlı (Bearer Auth) güvenlik katmanı.

🕸️ İlişkisel Veri: One-to-Many (User-Posts) ve Many-to-Many (Follows) ilişkileri.

⚡ Gelişmiş Sorgular: Feed algoritması için optimize edilmiş SQL JOIN sorguları.

📂 Dosya Yönetimi: Yüklenen görselleri benzersiz isimlendirme ile saklama.

🛠️ Kurulum ve Çalıştırma

Projeyi yerel ortamınızda çalıştırmak için aşağıdaki adımları izleyin.

1. Altyapıyı Başlat (Docker)

Ana dizinde:

docker-compose up -d


Veritabanı ve Adminer (localhost:8080) ayağa kalkacaktır.

2. Backend'i Başlat

cd backend
npm install
npm run dev


Sunucu http://localhost:3000 adresinde çalışır.

3. Mobil Uygulamayı Başlat

Yeni bir terminalde:

cd mobile
npm install
npx expo start


Android emülatör için 'a' tuşuna basın.

📡 API Endpoints

Method

Endpoint

Açıklama

POST

/auth/register

Yeni kullanıcı kaydı.

POST

/auth/login

Giriş ve Token üretimi.

GET

/feed

(🔒) Kişiselleştirilmiş ana sayfa akışı.

POST

/posts

(🔒) Yeni gönderi oluştur.

DELETE

/posts/:id

(🔒) Gönderi sil (Sadece sahibi).

POST

/follow

(🔒) Kullanıcı takip et.

GET

/users/search

(🔒) Kullanıcı arama (?q=isim).

POST

/upload

(🔒) Resim yükleme.

👨‍💻 Geliştirici Notları

Bu proje; Junior+ / Mid-Level geçiş sürecinde, Type Safety, System Design ve Full Stack Integration yetkinliklerini sergilemek amacıyla geliştirilmiştir.
