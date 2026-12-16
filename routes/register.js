const express = require("express");
const router = express.Router();
const { randomBytes, scrypt } = require("node:crypto");
const { promisify } = require("node:util");
const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();
const scryptAsync = promisify(scrypt);

router.get("/", function (req, res) {
  const form = req.session.registerForm ?? {};
  delete req.session.registerForm;

  res.render("register", {
    username: form.username ?? "",
    usernameError: form.usernameError ?? "",
    passwordError: form.passwordError ?? "",
  });
});

router.post("/", async function (req, res, next) {
  const { username, password } = req.body ?? {};
  const name = typeof username === "string" ? username.trim() : "";

  const usernameError = name.length < 3 || name.length > 30
    ? "ユーザー名は3〜30文字で入力してください。"
    : "";

  const passwordError = typeof password !== "string" ||
    password.length < 15 || password.length > 128
    ? "パスワードは15〜128文字で入力してください。"
    : "";

  if (usernameError || passwordError) {
    req.session.registerForm = { username: name, usernameError, passwordError };
    return res.redirect(303, "/register");
  }

  try {
    const salt = randomBytes(16).toString("hex");
    const hash = await scryptAsync(password, salt, 64, {
      N: 2 ** 15, r: 8, p: 3, maxmem: 64 * 1024 * 1024,
    });

    await prisma.user.create({
      data: {
        username: name,
        passwordHash: `${salt}:${hash.toString("hex")}`,
      },
    });
  } catch (error) {
    if (error.code === "P2002") {
      return res.status(409).send("そのユーザー名はすでに使われています。");
    }
    return next(error);
  }

  res.redirect(303, "/");
});

module.exports = router;