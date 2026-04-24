import express from "express";
import Booking from "../models/booking.js";
import Listing from "../models/listing.js";
import { isloggedIn } from "../middleware.js";

const router = express.Router();

/* =====================================
   CREATE BOOKING
   POST /listing/:id/bookings
===================================== */
router.post("/listing/:id/bookings", isloggedIn, async (req, res) => {
  try {
    const { id } = req.params;
    const listing = await Listing.findById(id);

    if (!listing) {
      req.flash("error", "Listing not found.");
      return res.redirect("/listing");
    }

    if (listing.owner?.equals(req.user._id)) {
      req.flash("error", "You cannot book your own listing!");
      return res.redirect(`/listing/${id}`);
    }

    const existingBooking = await Booking.findOne({
      user: req.user._id,
      listing: id,
    });

    if (existingBooking) {
      req.flash("error", "You already booked this listing!");
      return res.redirect(`/listing/${id}`);
    }

    const newBooking = new Booking(req.body.booking);
    newBooking.listing = listing._id;
    newBooking.user = req.user._id;

    await newBooking.save();

    req.flash("success", "Listing Reserved! 🎉");
    res.redirect("/bookings");
  } catch (err) {
    console.error(err);
    req.flash("error", "Booking failed.");
    res.redirect(`/listing/${req.params.id}`);
  }
});

/* =====================================
   MY TRIPS
   GET /bookings
===================================== */
router.get("/bookings", isloggedIn, async (req, res) => {
  try {
    const bookings = await Booking.find({ user: req.user._id }).populate(
      "listing"
    );
    res.render("bookings/index.ejs", { bookings });
  } catch (err) {
    console.error(err);
    req.flash("error", "Could not load bookings.");
    res.redirect("/listing");
  }
});

/* =====================================
   CANCEL BOOKING
   DELETE /bookings/:id
===================================== */
router.delete("/bookings/:id", isloggedIn, async (req, res) => {
  try {
    const deletedBooking = await Booking.findOneAndDelete({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!deletedBooking) {
      req.flash("error", "Booking not found or unauthorized.");
      return res.redirect("/bookings");
    }

    req.flash("success", "Reservation cancelled.");
    res.redirect("/bookings");
  } catch (err) {
    console.error(err);
    req.flash("error", "Could not cancel booking.");
    res.redirect("/bookings");
  }
});

export default router;
