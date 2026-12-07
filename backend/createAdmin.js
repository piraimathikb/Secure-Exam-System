const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
require("dotenv").config();

const User = require("./models/User");
const readline = require("readline/promises");
const { stdin, stdout } = require("process");

async function createFirstAdmin() {
  const rl = readline.createInterface({ input: stdin, output: stdout });

  try {
    await mongoose.connect(process.env.MONGO_URI);

    const count = await User.countDocuments();

    if (count > 0) {
      console.log("Users already exist. Admin bootstrap cancelled.");
      return;
    }

    const name = await rl.question("Admin name: ");
    const email = (await rl.question("Admin email: ")).trim().toLowerCase();
    const password = await rl.question("Admin password: ");

    if (!name.trim() || !email || password.length < 6) {
      console.log("Invalid input. Password must contain at least 6 characters.");
      return;
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    await User.create({
      name: name.trim(),
      email,
      password: hashedPassword,
      role: "platformAdmin",
    });

    console.log("First platform admin created successfully.");
  } catch (error) {
    console.error("Admin creation failed:", error.message);
  } finally {
    rl.close();
    await mongoose.disconnect();
  }
}

createFirstAdmin();