const express = require("express");
const { body, query } = require("express-validator");
const authMiddleware = require("../middleware/authMiddleware");
const {
  createNote,
  getNotes,
  getNote,
  updateNote,
  deleteNote,
} = require("../controllers/notesController");

const router = express.Router();

router.use(authMiddleware);

router.post(
  "/",
  [body("title").isLength({ min: 1 }), body("content").isLength({ min: 1 })],
  createNote
);
router.get(
  "/",
  [query("q").optional().isString(), query("tag").optional().isString()],
  getNotes
);
router.get("/:id", getNote);
router.put(
  "/:id",
  [
    body("title").optional().isLength({ min: 1 }),
    body("content").optional().isLength({ min: 1 }),
  ],
  updateNote
);
router.delete("/:id", deleteNote);

module.exports = router;
