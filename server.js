require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const path = require("path");
const User = require("./models/User");

const app = express();
const PORT = process.env.PORT || 3000;
const MONGO_URI = process.env.MONGO_URI;

// Middleware to read JSON
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

const getTotalPercentage = (value) => {
  if (value === undefined) {
    return 0;
  }

  const totalPercentage = Number(value);
  if (!Number.isFinite(totalPercentage) || totalPercentage < 0 || totalPercentage > 100) {
    return null;
  }

  return totalPercentage;
};

const getUserId = (value) => {
  if (typeof value === "number" && Number.isFinite(value)) {
    return String(value);
  }
  if (typeof value === "string" && value.trim()) {
    return value.trim();
  }

  return null;
};

const findUserByRequestId = (id) => {
  if (mongoose.isValidObjectId(id)) {
    return User.findOne({
      $or: [{ id }, { _id: id }]
    });
  }

  return User.findOne({ id });
};

app.post(
  "/users",
  asyncHandler(async (req, res) => {
    const { id, name, totalPercentage } = req.body || {};
    const parsedId = getUserId(id);
    const parsedTotalPercentage = getTotalPercentage(totalPercentage);

    if (!parsedId) {
      return res.status(400).json({ message: "Id is required" });
    }
    if (typeof name !== "string" || !name.trim()) {
      return res.status(400).json({ message: "Name is required" });
    }
    if (parsedTotalPercentage === null) {
      return res.status(400).json({ message: "Total percentage must be between 0 and 100" });
    }

    const newUser = await User.create({
      id: parsedId,
      name: name.trim(),
      totalPercentage: parsedTotalPercentage
    });

    res.status(201).json({
      message: "User created",
      user: newUser
    });
  })
);

app.get(
  "/users",
  asyncHandler(async (req, res) => {
    const users = await User.find();
    res.json(users);
  })
);

app.get(
  "/users/:id",
  asyncHandler(async (req, res) => {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      const user = await User.findOne({ id });
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      return res.json(user);
    }

    const user = await findUserByRequestId(id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json(user);
  })
);

app.put(
  "/users/:id",
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { id: newId, name, totalPercentage } = req.body || {};
    const parsedNewId = getUserId(newId);
    const parsedTotalPercentage = getTotalPercentage(totalPercentage);

    if (typeof name !== "string" || !name.trim()) {
      return res.status(400).json({ message: "Name is required" });
    }
    if (parsedTotalPercentage === null) {
      return res.status(400).json({ message: "Total percentage must be between 0 and 100" });
    }
    if (newId !== undefined && !parsedNewId) {
      return res.status(400).json({ message: "Id cannot be empty" });
    }

    const user = await findUserByRequestId(id);

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (newId !== undefined) {
      user.id = parsedNewId;
    }
    user.name = name.trim();
    user.totalPercentage = parsedTotalPercentage;
    await user.save();

    res.json({
      message: "User updated",
      user
    });
  })
);

app.delete(
  "/users/:id",
  asyncHandler(async (req, res) => {
    const { id } = req.params;

    const user = await findUserByRequestId(id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    await user.deleteOne();

    res.json({
      message: "User deleted"
    });
  })
);

app.use((err, req, res, next) => {
  console.error(err);
  if (err.code === 11000) {
    return res.status(409).json({ message: "User id already exists" });
  }
  res.status(500).json({ message: err.message || "Internal server error" });
});

const startServer = async () => {
  if (!MONGO_URI) {
    console.error("Missing MONGO_URI in environment");
    process.exit(1);
  }

  await mongoose.connect(MONGO_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true
  });

  console.log("Connected to MongoDB");
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
};

startServer().catch((error) => {
  console.error("Failed to start server:", error);
  process.exit(1);
});
