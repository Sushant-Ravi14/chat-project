const express = require('express');
const app = express();
const http = require('http').createServer(app);
const crypto = require('crypto');
const path = require('path');

const io = require('socket.io')(http, {
    cors: { origin: "*" },
    maxHttpBufferSize: 1e7 // 10MB limit for images/audio
});

// Serve the React client built files
app.use(express.static(path.join(__dirname, '../frontend/dist')));

// Maintain state for security checks
const userSockets = new Map(); // socket.id -> { username, room }
const messageOwners = new Map(); // messageId -> socket.id

io.on('connection', (socket) => {
    
    socket.on('join_room', ({ username, room }) => {
        if (!username || !room || typeof username !== 'string' || typeof room !== 'string') return;
        
        // Clean up previous room if re-joining
        const prevData = userSockets.get(socket.id);
        if (prevData) {
            socket.leave(prevData.room);
            socket.to(prevData.room).emit('system_message', { text: `${prevData.username} left.` });
        }

        socket.join(room);
        userSockets.set(socket.id, { username, room });

        socket.to(room).emit('system_message', {
            text: `${username} joined.`,
            type: 'join'
        });
    });

    socket.on('chat_message', (data) => {
        const userData = userSockets.get(socket.id);
        // Authorization: Validate the user is in the room they are sending to
        if (!userData || userData.room !== data.room) return;
        if (!data.id || !data.content || !data.type) return;

        // Record ownership of the message for secure deletion
        messageOwners.set(data.id, socket.id);

        // Optional: clear memory if map gets too large (basic memory leak prevention)
        if (messageOwners.size > 10000) {
            const firstKey = messageOwners.keys().next().value;
            messageOwners.delete(firstKey);
        }

        socket.to(data.room).emit('chat_message', data);
    });

    socket.on('typing', (data) => {
        const userData = userSockets.get(socket.id);
        if (!userData || userData.room !== data.room) return;
        
        socket.to(data.room).emit('typing', data);
    });

    socket.on('delete_message', (data) => {
        const userData = userSockets.get(socket.id);
        if (!userData || userData.room !== data.room) return;

        // Authorization check: only the sender can delete their message
        const ownerSocketId = messageOwners.get(data.id);
        if (ownerSocketId === socket.id) {
            io.to(data.room).emit('delete_message', data.id);
            messageOwners.delete(data.id); // Clean up memory
        }
    });

    socket.on('disconnect', () => {
        const userData = userSockets.get(socket.id);
        if (userData) {
            socket.to(userData.room).emit('system_message', {
                text: `${userData.username} left.`
            });
            userSockets.delete(socket.id);
            // Optionally, we could clean up messageOwners here, but users might reconnect.
        }
    });
});

// Fallback all routes to index.html for React SPA
app.get('/{*path}', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend/dist/index.html'));
});

const PORT = process.env.PORT || 3000;
http.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});