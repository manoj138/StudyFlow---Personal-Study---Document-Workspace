import http from "http";
import dotenv from "dotenv";
dotenv.config();

import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import { Server as SocketIOServer } from "socket.io";
import app from "./app.js";
import { connectDB } from "./config/db.js";
import { Document } from "./models/Document.js";

// Connect MongoDB Database
connectDB();

const PORT = process.env.PORT || 5000;
const server = http.createServer(app);

// Initialize Socket.IO Gateway
const io = new SocketIOServer(server, {
  cors: {
    origin: process.env.CORS_ORIGIN || "http://localhost:5173",
    methods: ["GET", "POST"]
  }
});

io.use((socket, next) => {
  const rawToken = socket.handshake.auth?.token || socket.handshake.headers?.authorization?.split(" ")[1];
  if (!rawToken) return next();
  try {
    const decoded = jwt.verify(rawToken, process.env.JWT_SECRET || "studyflow_secret");
    socket.userId = decoded.id;
  } catch {
    // Allow unauthenticated room avoidance inside join_document
  }
  return next();
});

io.on("connection", (socket) => {
  console.log(`[Socket.IO] Client connected: ${socket.id}`);

  socket.on("join_document", async (documentId) => {
    if (!socket.userId || !mongoose.Types.ObjectId.isValid(documentId)) return;
    try {
      const owned = await Document.findOne({ _id: documentId, userId: socket.userId }).select("_id").lean();
      if (!owned) return;
      socket.join(`doc_${documentId}`);
      console.log(`[Socket.IO] Client ${socket.id} joined document room: doc_${documentId}`);
    } catch {
      // ignore invalid join attempt
    }
  });

  socket.on("disconnect", () => {
    console.log(`[Socket.IO] Client disconnected: ${socket.id}`);
  });
});

// Attach Socket instance to app context if needed
app.set("io", io);

server.listen(PORT, () => {
  console.log(
    `[Server] StudyFlow API & Socket Server running at http://localhost:${PORT} in ${
      process.env.NODE_ENV || "development"
    } mode`
  );
});