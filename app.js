require("dotenv").config();
const session = require("express-session");

var createError = require('http-errors');
var express = require('express');
var path = require('path');
var cookieParser = require('cookie-parser');
var logger = require('morgan');

var indexRouter = require('./routes/index');
var createRouter = require('./routes/create');
// 検索ルーターをQuestionモデルに移行してから有効にする。
// var searchRouter = require('./routes/search');
var deleteRouter = require('./routes/delete');
var updateRouter = require('./routes/update');
var answerRouter = require('./routes/answer');
var registerRouter = require("./routes/register");
var loginRouter = require("./routes/login");
var notificationsRouter = require("./routes/notifications");
var app = express();

// view engine setup
app.set('views', path.join(__dirname, 'views'));
app.set('view engine', 'ejs');

app.use(session({
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: "lax" },
}));
app.use(logger('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));

app.use('/', indexRouter);
app.use('/create', createRouter);
// app.use('/search', searchRouter);
app.use('/delete', deleteRouter);
app.use('/update', updateRouter);
app.use('/questions', answerRouter);
app.use("/register", registerRouter);
app.use("/login", loginRouter);
app.use("/notifications", notificationsRouter);

// catch 404 and forward to error handler
app.use(function(req, res, next) {
  next(createError(404));
});

// error handler
app.use(function(err, req, res, next) {
  // set locals, only providing error in development
  res.locals.message = err.message;
  res.locals.error = req.app.get('env') === 'development' ? err : {};

  // render the error page
  res.status(err.status || 500);
  res.render('error');
});

module.exports = app;
