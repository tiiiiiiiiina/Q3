const express = require("express");
const router = express.Router();
const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

router.post("/:id/answers", async function (req, res, next) {
  const userId = req.session?.userId;

  if (!userId) {
    return res.redirect(303, "/login");
  }

  const questionId = Number(req.params.id);
  const { authorName, content } = req.body ?? {};

  if (!/^\d+$/.test(req.params.id) || questionId < 1 || questionId > 2147483647) {
    return res.status(404).send("質問が見つかりません");
  }

  if (
    typeof authorName !== "string" || !authorName.trim() ||
    typeof content !== "string" || !content.trim()
  ) {
    return res.status(400).send("回答者名と回答本文を入力してください");
  }

  try {
    await prisma.$transaction(async (tx) => {
      const question = await tx.question.findUniqueOrThrow({
        where: { id: questionId },
        select: { userId: true },
      });

      const answer = await tx.answer.create({
        data: {
          questionId,
          userId,
          authorName: authorName.trim(),
          content: content.trim(),
        },
      });

      if (question.userId !== null && question.userId !== userId) {
        await tx.notification.create({
          data: {
            recipientId: question.userId,
            answerId: answer.id,
          },
        });
      }
    });
  } catch (error) {
    if (error.code === "P2025" || error.code === "P2003") {
      return res.status(404).send("質問が見つかりません");
    }
    return next(error);
  }

  res.redirect(303, `/questions/${questionId}`);
});
router.post("/:id/answers/:answerId/delete", async function (req, res) {
  const userId = req.session?.userId;
  if (!userId) {
    return res.redirect(303, "/login");
  }

  const questionId = Number(req.params.id);
  const answerId = Number(req.params.answerId);

  const validIds = [req.params.id, req.params.answerId].every(
    (value) => /^\d+$/.test(value) && Number(value) > 0 && Number(value) <= 2147483647
  );

  if (!validIds) {
    return res.status(404).send("回答が見つかりません");
  }

    const result = await prisma.answer.deleteMany({
    where: { id: answerId, questionId, userId },
    });

  if (result.count === 0) {
    return res.status(404).send("回答が見つかりません");
  }

  res.redirect(303, `/questions/${questionId}`);
});
router.post("/:id/answers/:answerId/best", async function (req, res) {
  const userId = req.session?.userId;
  if (!userId) {
    return res.redirect(303, "/login");
  }

  const questionId = Number(req.params.id);
  const answerId = Number(req.params.answerId);

  const validIds = [req.params.id, req.params.answerId].every(
    (value) => /^\d+$/.test(value) && Number(value) > 0 && Number(value) <= 2147483647
  );
  if (!validIds) {
    return res.status(404).send("質問または回答が見つかりません。");
  }

  const result = await prisma.question.updateMany({
    where: {
      id: questionId,
      userId,
      answers: { some: { id: answerId } },
    },
    data: { bestAnswerId: answerId },
  });

  if (result.count === 0) {
    return res.status(404).send("ベストアンサーを設定できません。");
  }

  res.redirect(303, `/questions/${questionId}`);
});
router.post("/:id/answers/:answerId/like", async function (req, res, next) {
  const userId = req.session?.userId;
  if (!userId) {
    return res.redirect(303, "/login");
  }

  const questionId = Number(req.params.id);
  const answerId = Number(req.params.answerId);
  const liked = req.body?.liked;

  const validIds = [req.params.id, req.params.answerId].every(
    (value) => /^\d+$/.test(value) && Number(value) > 0 && Number(value) <= 2147483647
  );
  if (!validIds) {
    return res.status(404).send("回答が見つかりません。");
  }

  if (liked !== "true" && liked !== "false") {
    return res.status(400).send("いいねの操作を確認してください。");
  }

  const answer = await prisma.answer.findFirst({
    where: { id: answerId, questionId },
    select: { id: true },
  });
  if (!answer) {
    return res.status(404).send("回答が見つかりません。");
  }

  try {
    if (liked === "true") {
      await prisma.answerLike.createMany({
        data: [{ userId, answerId }],
        skipDuplicates: true,
      });
    } else {
      await prisma.answerLike.deleteMany({
        where: { userId, answerId },
      });
    }
  } catch (error) {
    if (error.code === "P2003") {
      return res.status(404).send("回答が見つかりません。");
    }
    return next(error);
  }

  res.redirect(303, `/questions/${questionId}`);
});
module.exports = router;
