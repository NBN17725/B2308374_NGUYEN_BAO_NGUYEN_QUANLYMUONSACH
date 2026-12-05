const bcrypt = require("bcryptjs");
const { MongoClient } = require("mongodb");
const readline = require("node:readline");

const uri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/QUANLYMUONSACH";

function ask(prompt) {
  const interfaceInstance = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  return new Promise((resolve) => {
    interfaceInstance.question(prompt, (answer) => {
      interfaceInstance.close();
      resolve(answer.trim());
    });
  });
}

function readHidden(prompt) {
  const input = process.stdin;
  if (!input.isTTY || typeof input.setRawMode !== "function") {
    return Promise.reject(new Error("Run this command from an interactive terminal."));
  }

  process.stdout.write(prompt);
  input.setRawMode(true);
  input.resume();
  input.setEncoding("utf8");

  return new Promise((resolve, reject) => {
    let value = "";
    let finished = false;

    const finish = (error) => {
      if (finished) return;
      finished = true;
      input.removeListener("data", onData);
      input.setRawMode(false);
      input.pause();
      process.stdout.write("\n");
      if (error) reject(error);
      else resolve(value);
    };

    const onData = (chunk) => {
      for (const character of chunk) {
        if (character === "\u0003") {
          finish(new Error("Password reset cancelled."));
          return;
        }
        if (character === "\r" || character === "\n") {
          finish();
          return;
        }
        if (character === "\b" || character === "\u007f") {
          value = value.slice(0, -1);
        } else if (character >= " ") {
          value += character;
        }
      }
    };

    input.on("data", onData);
  });
}

async function updateAdminPassword(db, employeeCode, password) {
  if (password.length < 8) {
    throw new Error("Password must contain at least 8 characters.");
  }

  const employees = db.collection("employees");
  const admin = await employees.findOne(
    { _id: String(employeeCode) },
    { projection: { _id: 1, MSNV: 1, ChucVu: 1, role: 1 } }
  );
  const role = String(admin?.ChucVu || admin?.role || "").toLowerCase();
  if (!admin || role !== "admin") {
    throw new Error("No admin account with that employee code was found.");
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const result = await employees.updateOne(
    { _id: String(employeeCode) },
    { $set: { Password: passwordHash } }
  );
  if (result.matchedCount !== 1) {
    throw new Error("The admin account was not updated.");
  }
}

async function main() {
  const employeeCode = process.argv[2]?.trim();
  if (!employeeCode) {
    throw new Error("Usage: npm run reset:admin-password -- <employee-code>");
  }

  const client = new MongoClient(uri);
  try {
    await client.connect();
    const db = client.db();
    const admin = await db.collection("employees").findOne(
      { _id: employeeCode },
      { projection: { _id: 1, MSNV: 1, ChucVu: 1, role: 1 } }
    );
    const role = String(admin?.ChucVu || admin?.role || "").toLowerCase();
    if (!admin || role !== "admin") {
      throw new Error("No admin account with that employee code was found.");
    }

    const accountLabel = admin.MSNV || String(admin._id);
    const confirmation = await ask(
      `This will replace the password for admin ${accountLabel}. Type YES to continue: `
    );
    if (confirmation !== "YES") {
      console.log("Password reset cancelled; database was not changed.");
      return;
    }

    const password = await readHidden("New password (minimum 8 characters): ");
    const confirmationPassword = await readHidden("Confirm new password: ");
    if (password !== confirmationPassword) {
      throw new Error("The passwords do not match.");
    }

    await updateAdminPassword(db, employeeCode, password);
    console.log("Admin password updated successfully.");
  } finally {
    await client.close();
  }
}

if (require.main === module) {
  main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}

module.exports = { updateAdminPassword };
