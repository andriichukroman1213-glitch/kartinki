const express = require('express');
const mysql = require('mysql2');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const app = express();

app.set('view engine', 'ejs');
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'public/uploads');
    },
    filename: (req, file, cb) => {
        cb(null, Date.now() + path.extname(file.originalname));
    }
});
const upload = multer({ storage: storage });

const db = mysql.createConnection({
    host: 'gateway01.ap-northeast-1.prod.aws.tidbcloud.com',
    user: '3pzKYakGSyC7197.root',
    password: 'tl5yUqdSFwBt48MN',
    database: 'test',
    port: 4000,
    ssl: {
        minVersion: 'TLSv1.2',
        rejectUnauthorized: true
    }
});

db.connect((err) => {
    if (err) throw err;
    console.log('Підключено до хмарної бази даних TiDB Cloud!');
});

app.get('/', (req, res) => {
    db.query('SELECT * FROM posts ORDER BY id DESC', (err, results) => {
        if (err) throw err;
        res.render('index', { posts: results });
    });
});

app.get('/admin', (req, res) => {
    res.render('admin');
});

app.post('/add-post', upload.single('image'), (req, res) => {
    const { text } = req.body;
    const imagePath = '/uploads/' + req.file.filename;

    const query = 'INSERT INTO posts (text, image) VALUES (?, ?)';
    db.query(query, [text, imagePath], (err) => {
        if (err) throw err;
        res.redirect('/');
    });
});

app.post('/delete/:id', (req, res) => {
    const postId = req.params.id;

    db.query('SELECT * FROM posts WHERE id = ?', [postId], (err, results) => {
        if (err) throw err;

        if (results.length > 0) {
            const imagePath = './public' + results[0].image;

            if (fs.existsSync(imagePath)) {
                fs.unlinkSync(imagePath);
            }

            db.query('DELETE FROM posts WHERE id = ?', [postId], (err) => {
                if (err) throw err;
                res.redirect('/');
            });
        } else {
            res.redirect('/');
        }
    });
});

app.get('/edit/:id', (req, res) => {
    db.query('SELECT * FROM posts WHERE id = ?', [req.params.id], (err, results) => {
        if (err) throw err;
        res.render('edit', { post: results[0] });
    });
});

app.post('/edit/:id', upload.single('image'), (req, res) => {
    const { text } = req.body;
    const postId = req.params.id;

    if (req.file) {
        db.query('SELECT * FROM posts WHERE id = ?', [postId], (err, results) => {
            if (err) throw err;
            if (results.length > 0 && results[0].image) {
                const oldPath = './public' + results[0].image;
                if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
            }
        });
        const imagePath = '/uploads/' + req.file.filename;
        db.query('UPDATE posts SET text = ?, image = ? WHERE id = ?', [text, imagePath, postId], (err) => {
            if (err) throw err;
            res.redirect('/');
        });
    } else {
        db.query('UPDATE posts SET text = ? WHERE id = ?', [text, postId], (err) => {
            if (err) throw err;
            res.redirect('/');
        });
    }
});

app.listen(process.env.PORT, () => {
});
