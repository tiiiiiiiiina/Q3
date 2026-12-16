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
    return next(createError(403, "この質問は削除できません"));
  }

  res.render("delete", { question });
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

  try {
    await prisma.question.delete({ where: { id, userId } });
  } catch (error) {
    return next(error.code === "P2025" ? createError(404, "質問が見つかりません") : error);
  }

  res.redirect(303, "/");
});

module.exports = router;
