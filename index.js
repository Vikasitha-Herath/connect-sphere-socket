const { Server } = require("socket.io");

const io = new Server({
  cors: {
    origin: "*", // Allows your Vercel app to connect from anywhere
    methods: ["GET", "POST"]
  }
});

let onlineUsers = [];

const addUser = (userId, socketId, userInfo) => {
  !onlineUsers.some((user) => user.userId === userId) &&
    onlineUsers.push({ ...userInfo, userId, socketId });
};

const removeUser = (socketId) => {
  onlineUsers = onlineUsers.filter((user) => user.socketId !== socketId);
};

const getUser = (userId) => {
  return onlineUsers.find((user) => user.userId === userId);
};

io.on("connection", (socket) => {
  console.log(`User connected: ${socket.id}`);

  // 1. Add User to online list
  socket.on("addUser", (userInfo) => {
    addUser(userInfo._id, socket.id, userInfo);
    io.emit("getUsers", onlineUsers);
  });

  // 2. Send Text Message
  socket.on("sendMessage", ({ senderId, receiverId, text, media }) => {
    const user = getUser(receiverId);
    if (user) {
      io.to(user.socketId).emit("getMessage", {
        senderId,
        text,
        media,
      });
    }
  });

  // 3. Video Call Signaling
  socket.on("callUser", ({ userToCall, signalData, from, name }) => {
    const user = getUser(userToCall);
    if(user) {
        io.to(user.socketId).emit("callUser", { signal: signalData, from, name });
    }
  });

  socket.on("answerCall", (data) => {
    const user = getUser(data.to);
    if(user) {
        io.to(user.socketId).emit("callAccepted", data.signal);
    }
  });

  // 4. Disconnect
  socket.on("disconnect", () => {
    console.log("User disconnected!");
    removeUser(socket.id);
    io.emit("getUsers", onlineUsers);
  });
});

// Port 8900 is standard for dev, Render/Heroku will assign their own port via process.env.PORT
const PORT = process.env.PORT || 8900;
io.listen(PORT);
console.log(`Socket server running on port ${PORT}`);