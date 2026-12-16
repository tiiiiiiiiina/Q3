var express = require("express");
var createError = require("http-errors");
var router = express.Router();

const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

/* GET home page. */
router.get("/", async function (req, res) {
  try {
    const keyword = typeof req.query.q === "string" ? req.query.q.trim() : "";
    const categories = ["授業", "課外活動", "その他"];
    const category = categories.includes(req.query.category) ? req.query.category : "";
    const where = {};

    if (keyword) {
      where.OR = [
        { title: { contains: keyword, mode: "insensitive" } },
        { content: { contains: keyword, mode: "insensitive" } },
      ];
    }

    if (category) {
      where.category = category;
    }

    const status = ["resolved", "unresolved"].includes(req.query.status) ? req.query.status : "";
    const sort = req.query.sort === "answers" ? "answers" : "";

    if (status) {
      where.isResolved = status === "resolved";
    }

    const newestFirst = [{ createAt: "desc" }, { id: "desc" }];
    const questions = await prisma.question.findMany({
      where,
      orderBy: sort ? [{ answers: { _count: "desc" } }, ...newestFirst] : newestFirst,
    });

    res.render("index", { questions, keyword, category, status, sort, username: req.session?.username });
  } catch (error) {
    console.error(error);
    res.status(500).send("Error fetching data");
  }
});

router.get("/questions/:id", async function (req, res, next) {
  const id = Number(req.params.id);
  if (!/^\d+$/.test(req.params.id) || id < 1 || id > 2147483647) {
    return next(createError(404, "質問が見つかりません"));
  }

  const viewerId = req.session?.userId;
  const question = await prisma.question.findUnique({
    where: { id },
    include: {
      answers: {
        include: {
          _count: { select: { likes: true } },
          likes: {
            where: { userId: viewerId ?? 0 },
            select: { userId: true },
          },
        },
      },
    },
  });

  if (!question) {
    return next(createError(404, "質問が見つかりません"));
  }

  res.render("detail", { question, viewerId });
});

module.exports = router;
