const express = require('express');
const router = express.Router();
const pool = require('../db');

router.get('/', async function (req, res) {
  const searchTerm = typeof req.query.q === 'string' ? req.query.q.trim() : '';

  if (!searchTerm) {
    return res.redirect('/');
  }

  try {
    const result = await pool.query(
      'SELECT id, "タイトル", "投稿日", "内容" FROM public."ブログ情報" WHERE "タイトル" ILIKE $1 OR "内容" ILIKE $1 ORDER BY "投稿日" DESC, id DESC',
      [`%${searchTerm}%`]
    );
    res.render('search', { blogs: result.rows, searchTerm: searchTerm });
  } catch (error) {
    console.error('Error searching blog posts:', error.message);
    res.status(500).send('ブログの検索に失敗しました。');
  }
});

module.exports = router;
