import express from "express";
import wrapAsync from "../utils/wrapAsync.js";
import * as listingController from "../controllers/listing.js";
import { isloggedIn, isOwner, validatelisting } from "../middleware.js";
import upload from "../utils/cloudinaryStorage.js";

const router = express.Router();

/* NEW LISTING */
router.get("/new", isloggedIn, listingController.newListing);

/* INDEX + CREATE */
router
  .route("/")
  .get(wrapAsync(listingController.index))
  .post(
    isloggedIn,
    upload.single("listing[image]"),
    validatelisting,
    wrapAsync(listingController.createListing)
  );

/* SHOW / UPDATE / DELETE */
router
  .route("/:id")
  .get(wrapAsync(listingController.showListing))
  .put(
    isloggedIn,
    isOwner,
    upload.single("listing[image]"),
    validatelisting,
    wrapAsync(listingController.updateListing)
  )
  .delete(isloggedIn, isOwner, wrapAsync(listingController.destroyListing));

/* EDIT */
router.get(
  "/:id/edit",
  isloggedIn,
  isOwner,
  wrapAsync(listingController.editListing)
);

export default router;
