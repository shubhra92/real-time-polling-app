// src/server.js
require('dotenv').config();
const express = require('express');
const http = require('http');
const cors = require('cors');
const { Server } = require('socket.io');

const usersRouter = require('./routes/users');
const pollsRouter = require('./routes/polls');
const votesRouter = require('./routes/votes');

const setupSwagger = require('./swagger');

const app = express();
const server = http.createServer(app);

const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());

// Routes
app.use('/users', usersRouter);
app.use('/polls', pollsRouter);
app.use('/votes', votesRouter);

// basic health
app.get('/', (req, res) => res.json({ ok: true, message: 'Move37 Realtime Polling API' }));

setupSwagger(app); 

// Socket.IO setup
const io = new Server(server, {
  cors: {
    origin: '*'
  }
});


io.on('connection', (socket) => {
  console.log('Socket connected:', socket.id);

  socket.on('join-poll', (pollId) => {
    const room = `poll_${pollId}`;
    socket.join(room);
    console.log(`Socket ${socket.id} joined ${room}`);
  });

  socket.on('leave-poll', (pollId) => {
    const room = `poll_${pollId}`;
    socket.leave(room);
    console.log(`Socket ${socket.id} left ${room}`);
  });

  socket.on('disconnect', () => {
    console.log('Socket disconnected:', socket.id);
  });
});


app.set('io', io);

app.get('/test-socket', (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html>
      <head>
        <title>Socket.IO Test</title>
        <script src="https://cdn.socket.io/4.8.1/socket.io.min.js"></script>
      </head>
      <body>
        <h1>Socket.IO Test Page</h1>
        <p>Open multiple tabs of this page. Then cast a vote via API to see updates.</p>
        <script>
          const socket = io("http://localhost:${PORT}");

          // Join poll room with ID=1 (change as needed)
          socket.emit("join-poll", 1);

          socket.on("poll-updated", (data) => {
            console.log("Poll updated:", data);
            const el = document.createElement("p");
            el.innerText = "Update: " + JSON.stringify(data);
            document.body.appendChild(el);
          });
        </script>
      </body>
    </html>
  `);
});


server.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
