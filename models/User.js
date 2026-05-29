const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    id: {
      type: String,
      required: true,
      unique: true,
      trim: true
    },
    name: {
      type: String,
      required: true,
      trim: true
    },
    totalPercentage: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
      default: 0
    }
  },
  {
    id: false,
    timestamps: true
  }
);

module.exports = mongoose.model("User", userSchema);
