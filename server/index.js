import { Server } from "socket.io";
import { createServer } from "http";

const httpServer = createServer();
const io = new Server(httpServer, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"],
  },
});

const rooms = {};

// Helper function to get room list
function getRoomList() {
  return Object.values(rooms).map((room) => ({
    id: room.id,
    hostId: room.host,
    playerCount: room.client ? 2 : 1,
    status: room.client ? "full" : "waiting",
    createdAt: room.createdAt,
  }));
}

// Broadcast room list to all connected clients
function broadcastRoomList() {
  io.emit("room_list_update", getRoomList());
}

io.on("connection", (socket) => {
  console.log("User connected:", socket.id);

  // Send current room list to newly connected user
  socket.emit("room_list_update", getRoomList());

  // Request room list
  socket.on("request_room_list", () => {
    socket.emit("room_list_update", getRoomList());
  });

  socket.on("create_room", () => {
    const roomId = Math.random().toString(36).substring(2, 8).toUpperCase();
    rooms[roomId] = {
      id: roomId,
      host: socket.id,
      createdAt: Date.now(),
    };
    socket.join(roomId);
    socket.emit("room_created", roomId);
    console.log(`Room created: ${roomId} by ${socket.id}`);

    // Broadcast updated room list
    broadcastRoomList();
  });

  socket.on("join_room", (roomId) => {
    const room = rooms[roomId];
    if (room && !room.client) {
      room.client = socket.id;
      socket.join(roomId);

      // Notify host that player joined
      io.to(room.host).emit("player_joined", socket.id);

      // Notify joiner that they successfully joined
      socket.emit("join_success", { roomId, isHost: false });

      console.log(`User ${socket.id} joined room ${roomId}`);

      // Broadcast updated room list (room is now full)
      broadcastRoomList();
    } else {
      socket.emit("join_error", "Room not found or full");
    }
  });

  // Host starts the game
  socket.on("start_game", (roomId) => {
    const room = rooms[roomId];
    if (room && room.host === socket.id && room.client) {
      // Notify both players to start the game
      io.to(roomId).emit("game_start", { roomId });
      console.log(`Game started in room ${roomId}`);

      // Send initial game state to client after a short delay
      setTimeout(() => {
        // Request host to send initial state
        console.log(
          `Requesting initial state from host ${room.host} for room ${roomId}`
        );
        io.to(room.host).emit("send_initial_state", { roomId });
      }, 100);
    }
  });

  // Relay Input: Client -> Host
  socket.on("input", (data) => {
    // data should contain roomId and input payload
    const { roomId, input } = data;
    if (rooms[roomId]) {
      console.log(
        `Client ${socket.id} sending input to host in room ${roomId}:`,
        input
      );
      socket.to(rooms[roomId].host).emit("remote_input", input);
    }
  });

  // Client requests initial state
  socket.on("request_initial_state", (data) => {
    const { roomId } = data;
    const room = rooms[roomId];
    if (room && room.client === socket.id) {
      console.log(
        `Client ${socket.id} requesting initial state for room ${roomId}`
      );
      // Ask host to send initial state
      io.to(room.host).emit("send_initial_state", { roomId });
    }
  });

  // Relay State: Host -> Client
  socket.on("game_state", (data) => {
    const { roomId, state } = data;
    if (rooms[roomId] && rooms[roomId].host === socket.id) {
      // Host is sending state to client
      console.log(`Host ${socket.id} sending game_state to room ${roomId}`);
      socket.to(roomId).emit("game_state", state);
    } else {
      console.log(
        `Invalid game_state attempt from ${socket.id} for room ${roomId}`
      );
    }
  });

  socket.on("request_rematch", (roomId) => {
    // Simple implementation: If Host requests, restart immediately?
    // Or wait for both?
    // For simplicity, let's say if ANYONE requests, we notify both to restart.
    // In a real game, you'd want both to agree.
    // Let's implement "Both must agree".

    const room = io.sockets.adapter.rooms.get(roomId);
    if (!room) return;

    if (!socket.rematchRequested) {
      socket.rematchRequested = true;
    }

    // Check if all players in room have requested
    let allRequested = true;
    let playerCount = 0;
    // We need to iterate over sockets in the room
    // This is a bit tricky in Socket.io v4 without explicit storage
    // Let's just broadcast 'rematch_start' if it's the Host for now to keep it simple and Host-Authoritative.
    // Actually, user asked for "Apply for rematch -> Success".
    // Let's just emit 'rematch_start' to everyone in the room.
    io.to(roomId).emit("rematch_start");
  });

  socket.on("disconnect", () => {
    console.log("User disconnected:", socket.id);
    // Cleanup rooms
    for (const roomId in rooms) {
      if (
        rooms[roomId].host === socket.id ||
        rooms[roomId].client === socket.id
      ) {
        io.to(roomId).emit("player_disconnected");
        delete rooms[roomId];
        console.log(`Room ${roomId} closed`);

        // Broadcast updated room list
        broadcastRoomList();
      }
    }
  });
});

const PORT = 3003;
httpServer.listen(PORT, () => {
  console.log(`Socket.io server running on port ${PORT}`);
});
