const express = require("express");
const createError = require("http-errors");
const { PrismaClient } = require("@prisma/client");

const router = express.Router();
const prisma = new PrismaClient();

router.get("/:id", async function (req, res, next) {
  const id = Number(req.params.id);
  if (!/^\d+$/.test(req.params.id) || id < 1 || id > 2147483647) {
    return next(createError(404, "質問が見つかりません"));
  }

  const question = await prisma.question.findUnique({ where: { id } });
  if (!question) {
    return next(createError(404, "質問が見つかりません"));
  }
  const userId = req.session?.userId;

  if (!userId) {
    return res.redirect(303, "/login");
  }

  if (question.userId !== userId) {
    return next(createError(403, "この質問は編集できません"));
  }

  res.render("update", { question });
});

router.post("/:id", async function (req, res, next) {
  const userId = req.session?.userId;
  if (!userId) {
    return res.redirect(303, "/login");
  }

  const id = Number(req.params.id);
  if (!/^\d+$/.test(req.params.id) || id < 1 || id > 2147483647) {
    return next(createError(404, "質問が見つかりません"));
  }

  const { title, content, category } = req.body ?? {};
  if (
    typeof title !== "string" || !title.trim() ||
    typeof content !== "string" || !content.trim() ||
    !["授業", "課外活動", "その他"].includes(category)
  ) {
    return next(createError(400, "タイトル、本文、カテゴリを確認してください"));
  }

  try {
    await prisma.question.update({
      where: { id, userId },
      data: { title: title.trim(), content: content.trim(), category },
    });
  } catch (error) {
    return next(error.code === "P2025" ? createError(404, "質問が見つかりません") : error);
  }

  res.redirect(303, `/questions/${id}`);
});
router.post("/:id/resolution", async function (req, res, next) {
  const userId = req.session?.userId;
  if (!userId) {
    return res.redirect(303, "/login");
  }

  const id = Number(req.params.id);
  const value = req.body?.isResolved;

  if (!/^\d+$/.test(req.params.id) || id < 1 || id > 2147483647) {
    return next(createError(404, "質問が見つかりません"));
  }

  if (value !== "true" && value !== "false") {
    return next(createError(400, "解決状態の値を確認してください"));
  }

  try {
    await prisma.question.update({
      where: { id, userId },
      data: { isResolved: value === "true" },
    });
  } catch (error) {
    if (error.code === "P2025") {
      return next(createError(404, "質問が見つかりません"));
    }
    return next(error);
  }

  res.redirect(303, `/questions/${id}`);
});
module.exports = router;
