require("dotenv").config();
const express = require("express");
const cors = require("cors");
const fs = require("fs");
const path = require("path");
const nodemailer = require("nodemailer");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ✅ FIXED: Serve files from 'public' folder
app.use(express.static(path.join(__dirname, "public")));

// Nodemailer setup
const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

// ================= PRODUCTS =================

app.get("/api/products", (req, res) => {
  fs.readFile(path.join(__dirname, "products.json"), "utf8", (err, data) => {
    if (err) return res.status(500).json({ error: "Internal Server Error" });
    res.json(JSON.parse(data));
  });
});

app.get("/api/products/:id", (req, res) => {
  const id = parseInt(req.params.id);

  fs.readFile(path.join(__dirname, "products.json"), "utf8", (err, data) => {
    if (err) return res.status(500).json({ error: "Internal Server Error" });

    try {
      const products = JSON.parse(data);
      const product = products.find((p) => p.id === id);

      if (product) res.json(product);
      else res.status(404).json({ error: "Product not found" });
    } catch {
      res.status(500).json({ error: "JSON parse error" });
    }
  });
});

// ================= CONTACT =================

app.post("/api/contact", (req, res) => {
  const { name, email, message } = req.body;

  if (!name || !email || !message) {
    return res.status(400).json({ error: "All fields required" });
  }

  const newMessage = {
    id: Date.now(),
    name,
    email,
    message,
    date: new Date().toLocaleString(),
  };

  const file = path.join(__dirname, "messages.json");

  fs.readFile(file, "utf8", (err, data) => {
    let messages = [];

    if (!err && data) {
      try {
        messages = JSON.parse(data);
      } catch {
        messages = [];
      }
    }

    messages.push(newMessage);

    fs.writeFile(file, JSON.stringify(messages, null, 4), (err) => {
      if (err) return res.status(500).json({ error: "Save failed" });

      // Email sending (optional)
      if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
        transporter.sendMail({
          from: process.env.EMAIL_USER,
          to: "kotegamphu@gmail.com",
          subject: "New Contact Message",
          text: `${name} (${email}): ${message}`,
        });
      }

      res.json({ success: true, message: "Message sent successfully" });
    });
  });
});

// ================= GET MESSAGES =================

app.get("/api/messages", (req, res) => {
  const file = path.join(__dirname, "messages.json");

  fs.readFile(file, "utf8", (err, data) => {
    if (err) return res.json([]);

    try {
      res.json(JSON.parse(data));
    } catch {
      res.json([]);
    }
  });
});

// ================= SERVER =================

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
