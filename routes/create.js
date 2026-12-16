//route/create.js
var express = require("express");
var router = express.Router();

const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

// 新規作成用のフォーム表示
router.get("/", function (req, res, next) {
  res.render("create");
});

// フォーム表示提出後の処理
router.post("/", async function (req, res, next) {
  const userId = req.session?.userId;

  if (!userId) {
    return res.redirect(303, "/login");
  }

  const { title, content, authorName, category } = req.body ?? {};
  const categories = ["授業", "課外活動", "その他"];

  const hasRequiredText = [title, content, authorName].every(
    (value) => typeof value === "string" && value.trim() !== ""
  );

  if (!hasRequiredText || !categories.includes(category)) {
    return res.status(400).send("タイトル・本文・投稿者名・カテゴリを確認してください。");
  }
  try {
    await prisma.question.create({
      data: {
        title: title.trim(),
        content: content.trim(),
        authorName: authorName.trim(),
        category,
        createAt: new Date(),
        userId,
      },
    });
    res.status(201).redirect("/");
  } catch (error) {
    console.error(error);
    res.status(500).send("Error creating student");
  }
});

module.exports = router;
