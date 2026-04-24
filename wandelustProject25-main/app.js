if (process.env.NODE_ENV !== "production") {
  const dotenv = await import("dotenv");
  dotenv.config();
}

import express from "express";
import path from "path";
import mongoose from "mongoose";
import { fileURLToPath } from "url";
import methodOverride from "method-override";
import ejsMate from "ejs-mate";
import session from "express-session";
import MongoStore from "connect-mongo";
import flash from "connect-flash";
import passport from "passport";
import LocalStrategy from "passport-local";

import User from "./models/user.js";
import Listing from "./models/listing.js";
import ExpressError from "./utils/expressError.js";

import listingRouter from "./routes/listing.js";
import reviewRouter from "./routes/review.js";
import userRouter from "./routes/user.js";
import bookingRouter from "./routes/booking.js";

const app = express();
const port = 8080;

/* ======================
   BASIC MIDDLEWARE
====================== */
app.use(methodOverride("_method"));
app.use(express.urlencoded({ extended: true }));

/* ======================
   PATH FIX (ES MODULE)
====================== */
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/* ======================
   VIEW ENGINE
====================== */
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));
app.engine("ejs", ejsMate);

/* ======================
   STATIC FILES
====================== */
app.use(express.static(path.join(__dirname, "public")));

/* ======================
   DATABASE
====================== */
async function main() {
  await mongoose.connect(process.env.ATLASDB_URL);
}
main()
  .then(() => console.log("MongoDB connected"))
  .catch((err) => console.log(err));

/* ======================
   SESSION STORE
====================== */
const store = MongoStore.create({
  mongoUrl: process.env.ATLASDB_URL,
  crypto: { secret: process.env.SECRET },
  touchAfter: 24 * 3600,
});

const sessionOptions = {
  store,
  secret: process.env.SECRET,
  resave: false,
  saveUninitialized: true,
  cookie: {
    expires: Date.now() + 7 * 24 * 60 * 60 * 1000,
    maxAge: 7 * 24 * 60 * 60 * 1000,
    httpOnly: true,
  },
};

app.use(session(sessionOptions));
app.use(flash());

/* ======================
   PASSPORT
====================== */
app.use(passport.initialize());
app.use(passport.session());

passport.use(new LocalStrategy(User.authenticate()));
passport.serializeUser(User.serializeUser());
passport.deserializeUser(User.deserializeUser());

/* ======================
   GLOBAL VARIABLES
====================== */
app.use((req, res, next) => {
  res.locals.success = req.flash("success");
  res.locals.error = req.flash("error");
  res.locals.currentUser = req.user;
  next();
});

/* ======================
   HOME PAGE
====================== */
app.get("/", async (req, res, next) => {
  try {
    const allListing = await Listing.find({});
    res.render("listings/index.ejs", { allListing });
  } catch (err) {
    next(err);
  }
});

/* ======================
   ROUTES (FINAL & SAFE)
====================== */

// Listings
app.use("/listing", listingRouter);
app.use("/listing/:id/reviews", reviewRouter);

// Auth / Users
app.use("/user", userRouter);

// 🔥 Bookings (IMPORTANT)
app.use("/", bookingRouter);

/* ======================
   404 HANDLER
====================== */
app.all(/.*/, (req, res, next) => {
  next(new ExpressError(404, "Page Not Found!"));
});

/* ======================
   ERROR HANDLER
====================== */
app.use((err, req, res, next) => {
  const { statusCode = 500, message = "Something went wrong!" } = err;
  res.status(statusCode).render("./listings/error.ejs", { message });
});

/* ======================
   SERVER
====================== */
app.listen(port, () => {
  console.log(`Server running on port ${port}`);
});
