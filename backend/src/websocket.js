const { Server } = require('socket.io');

function setupWebSocket(server) {
  const io = new Server(server, {
    cors: {
      origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
      methods: ['GET', 'POST'],
    },
  });

  io.on('connection', (socket) => {
    console.log(`[WebSocket] Client connected: ${socket.id}`);

    // Join user-specific room for targeted notifications
    socket.on('joinRoom', (userId) => {
      socket.join(userId);
      console.log(`[WebSocket] User ${userId} joined their room`);
    });

    // Join clinic room for broadcast updates
    socket.on('joinClinic', (clinicId) => {
      socket.join(`clinic:${clinicId}`);
      console.log(`[WebSocket] Socket joined clinic room: ${clinicId}`);
    });

    socket.on('disconnect', () => {
      console.log(`[WebSocket] Client disconnected: ${socket.id}`);
    });
  });

  return io;
}

module.exports = setupWebSocket;
