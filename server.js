const path = require("path");
const express = require("express");
const session = require("express-session");
const helmet = require("helmet");
const methodOverride = require("method-override");
const SQLiteStore = require("connect-sqlite3")(session);

const { initDb } = require("./db/init");

const authRoutes = require("./routes/auth");
const dashboardRoutes = require("./routes/dashboard");
const attendanceRoutes = require("./routes/attendance");
const leaveRoutes = require("./routes/leaves");

const app = express();
const PORT = process.env.PORT || 3000;

// Init DB
initDb();

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(methodOverride("_method"));

app.use(
  session({
    store: new SQLiteStore({ db: "sessions.sqlite", dir: __dirname }),
    secret: "CHANGE_THIS_TO_A_LONG_RANDOM_SECRET",
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true
    }
  })
);

app.use(express.static(path.join(__dirname, "public")));

// Expose user
app.use((req, res, next) => {
  res.locals.currentUser = req.session.user || null;
  next();
});

app.use("/", authRoutes);
app.use("/", dashboardRoutes);
app.use("/attendance", attendanceRoutes);
app.use("/leaves", leaveRoutes);

app.use((req, res) => res.status(404).send("404 Not Found"));

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
