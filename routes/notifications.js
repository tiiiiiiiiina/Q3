const express = require("express");
const { PrismaClient } = require("@prisma/client");

const router = express.Router();
const prisma = new PrismaClient();

router.get("/", async function (req, res) {
  const recipientId = req.session?.userId;
  if (!recipientId) {
    return res.redirect(303, "/login");
  }

  const notifications = await prisma.notification.findMany({
    where: { recipientId },
    include: { answer: { include: { question: true } } },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
  });

  res.render("notifications", { notifications });
});

router.post("/:id/read", async function (req, res) {
  const recipientId = req.session?.userId;
  if (!recipientId) {
    return res.redirect(303, "/login");
  }

  const id = Number(req.params.id);
  if (!/^\d+$/.test(req.params.id) || id < 1 || id > 2147483647) {
    return res.sendStatus(404);
  }

  const result = await prisma.notification.updateMany({
    where: { id, recipientId },
    data: { isRead: true },
  });

  if (result.count === 0) {
    return res.sendStatus(404);
  }

  res.redirect(303, "/notifications");
});

module.exports = router;