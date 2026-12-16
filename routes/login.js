const express = require("express");
const router = express.Router();
const { scrypt, timingSafeEqual } = require("node:crypto");
const { promisify } = require("node:util");
const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();
const scryptAsync = promisify(scrypt);

router.get("/", function (req, res) {
  res.render("login");
});

router.post("/", async function (req, res, next) {
  const { username, password } = req.body ?? {};
  const name = typeof username === "string" ? username.trim() : "";

  if (name.length < 3 || name.length > 30 ||
      typeof password !== "string" || password.length < 15 || password.length > 128) {
    return res.status(401).send("ユーザー名かパスワードが違います。");
  }

  const user = await prisma.user.findUnique({
    where: { username: name },
  });

  if (!user) {
    return res.status(401).send("ユーザー名かパスワードが違います。");
  }

  const [salt, savedHash] = user.passwordHash.split(":");
  const expectedHash = Buffer.from(savedHash, "hex");
  const inputHash = await scryptAsync(password, salt, 64, {
    N: 2 ** 15, r: 8, p: 3, maxmem: 64 * 1024 * 1024,
  });

  if (inputHash.length !== expectedHash.length ||
      !timingSafeEqual(inputHash, expectedHash)) {
    return res.status(401).send("ユーザー名かパスワードが違います。");
  }

  req.session.regenerate(function (error) {
    if (error) return next(error);

    req.session.userId = user.id;
    req.session.username = user.username;
    req.session.save(function (error) {
      if (error) return next(error);
      res.redirect(303, "/");
    });
  });
});

router.post("/logout", function (req, res, next) {
  req.session.destroy(function (error) {
    if (error) return next(error);

    res.clearCookie("connect.sid");
    res.redirect(303, "/");
  });
});

module.exports = router;
