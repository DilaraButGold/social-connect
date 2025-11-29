import express, { Request, Response, NextFunction } from 'express';
import pool from './db';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import multer from 'multer';
import path from 'path';
import fs from 'fs';

const app = express();
const port = 3000;

const JWT_SECRET = "cok_gizli_anahtar_social_app_2024";

app.use(express.json());

// --- 🛡️ Klasör Kontrolü ---
const uploadDir = 'uploads';
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir);
    console.log(`📁 '${uploadDir}' klasörü oluşturuldu.`);
}

// --- 📸 Multer Ayarları ---
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'uploads/');
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, uniqueSuffix + path.extname(file.originalname));
    }
});

const upload = multer({ storage: storage });

// --- 🌍 Statik Dosya Sunumu ---
app.use('/uploads', express.static('uploads'));

// --- Tipler ---
interface AuthRequest extends Request {
    user?: {
        userId: number;
        username: string;
    };
}

// --- Middleware ---
const authenticateToken = (req: AuthRequest, res: Response, next: NextFunction): void => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        res.status(401).json({ error: "Erişim reddedildi! Token yok." });
        return;
    }

    jwt.verify(token, JWT_SECRET, (err: any, user: any) => {
        if (err) {
            res.status(403).json({ error: "Token geçersiz veya süresi dolmuş." });
            return;
        }
        req.user = user;
        next();
    });
};

// --- Rotalar ---

// 1. Upload
app.post('/upload', authenticateToken, upload.single('image'), (req: Request, res: Response) => {
    try {
        if (!req.file) {
            res.status(400).json({ error: "Lütfen bir resim seçin!" });
            return;
        }
        const imageUrl = `http://localhost:${port}/uploads/${req.file.filename}`;
        res.json({ message: "Resim başarıyla yüklendi! 🖼️", imageUrl: imageUrl });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Resim yüklenirken hata oluştu." });
    }
});

// 2. Register
app.post('/register', async (req: Request, res: Response): Promise<void> => {
    try {
        const { username, email, password, full_name } = req.body;
        if (!username || !email || !password) { res.status(400).json({ error: "Eksik bilgi!" }); return; }

        const userCheck = await pool.query('SELECT * FROM users WHERE email = $1 OR username = $2', [email, username]);
        if (userCheck.rows.length > 0) { res.status(409).json({ error: "Kullanıcı zaten var!" }); return; }

        const hashedPassword = await bcrypt.hash(password, 10);
        const newUser = await pool.query(
            'INSERT INTO users (username, email, password, full_name) VALUES ($1, $2, $3, $4) RETURNING id, username, email',
            [username, email, hashedPassword, full_name]
        );
        res.status(201).json({ message: "Kayıt başarılı!", user: newUser.rows[0] });
    } catch (err) { res.status(500).json({ error: "Hata" }); }
});

// 3. Login
app.post('/login', async (req: Request, res: Response): Promise<void> => {
    try {
        const { email, password } = req.body;
        const result = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
        if (result.rows.length === 0) { res.status(401).json({ error: "Hatalı giriş!" }); return; }

        const user = result.rows[0];
        if (!await bcrypt.compare(password, user.password)) { res.status(401).json({ error: "Hatalı giriş!" }); return; }

        const token = jwt.sign({ userId: user.id, username: user.username }, JWT_SECRET, { expiresIn: '1h' });
        res.json({ message: "Giriş başarılı!", token, user: { id: user.id, username: user.username } });
    } catch (err) { res.status(500).json({ error: "Hata" }); }
});

// 4. Me
app.get('/me', authenticateToken, async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user?.userId;
        const user = await pool.query('SELECT id, username, email, full_name FROM users WHERE id = $1', [userId]);
        res.json({ user: user.rows[0] });
    } catch (err) { res.status(500).json({ error: "Hata" }); }
});

// 5. Posts
app.post('/posts', authenticateToken, async (req: AuthRequest, res: Response) => {
    try {
        const { content, image_url } = req.body;
        const userId = req.user?.userId;
        const newPost = await pool.query(
            'INSERT INTO posts (user_id, content, image_url) VALUES ($1, $2, $3) RETURNING *',
            [userId, content, image_url]
        );
        res.status(201).json({ message: "Post atıldı!", post: newPost.rows[0] });
    } catch (err) { res.status(500).json({ error: "Hata" }); }
});

// 6. Follow
app.post('/follow', authenticateToken, async (req: AuthRequest, res: Response) => {
    try {
        const followerId = req.user?.userId;
        const { followingId } = req.body;
        if (followerId === followingId) { res.status(400).json({ error: "Kendini takip edemezsin!" }); return; }
        await pool.query('INSERT INTO follows (follower_id, following_id) VALUES ($1, $2) ON CONFLICT DO NOTHING', [followerId, followingId]);
        res.json({ message: "Takip edildi!" });
    } catch (err) { res.status(500).json({ error: "Hata" }); }
});

// 7. Feed
app.get('/feed', authenticateToken, async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user?.userId;
        const query = `
            SELECT 
                p.id, p.content, p.image_url, p.created_at, p.user_id,
                u.username, u.full_name 
            FROM posts p
            JOIN users u ON p.user_id = u.id
            WHERE 
                p.user_id = $1 
                OR 
                p.user_id IN (SELECT following_id FROM follows WHERE follower_id = $1)
            ORDER BY p.created_at DESC
        `;
        const result = await pool.query(query, [userId]);
        res.json({ feed: result.rows });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Hata" });
    }
});

// 8. Delete Post
app.delete('/posts/:id', authenticateToken, async (req: AuthRequest, res: Response) => {
    try {
        const postId = req.params.id;
        const userId = req.user?.userId;
        const checkPost = await pool.query('SELECT user_id FROM posts WHERE id = $1', [postId]);

        if (checkPost.rows.length === 0) { res.status(404).json({ error: "Post bulunamadı." }); return; }
        if (checkPost.rows[0].user_id !== userId) { res.status(403).json({ error: "Yetkiniz yok!" }); return; }

        await pool.query('DELETE FROM posts WHERE id = $1', [postId]);
        res.json({ message: "Post silindi." });
    } catch (err) { res.status(500).json({ error: "Silinemedi." }); }
});

// 9. 🔥 YENİ: KULLANICI ARAMA (SEARCH)
app.get('/users/search', authenticateToken, async (req: AuthRequest, res: Response) => {
    try {
        const { q } = req.query; // ?q=kullaniciadi
        if (!q) { res.status(400).json({ error: "Arama terimi giriniz." }); return; }

        // ILIKE: Büyük/Küçük harf duyarsız arama. % işareti "içinde geçen" demek.
        const result = await pool.query(
            'SELECT id, username, full_name FROM users WHERE username ILIKE $1 LIMIT 10',
            [`%${q}%`]
        );

        res.json({ users: result.rows });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Arama yapılamadı." });
    }
});

app.listen(port, () => {
    console.log(`📡 Sunucu http://localhost:${port} adresinde çalışıyor`);
});