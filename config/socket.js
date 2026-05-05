import { Server } from 'socket.io'

const rooms = {} // roomId -> { doctor, patient }

export const initSocket = (server) => {
  const io = new Server(server, {
    cors: { origin: '*', methods: ['GET', 'POST'] },
  })

  io.on('connection', (socket) => {
    console.log('Socket connected:', socket.id)

    // Join a video call room
    socket.on('join-room', ({ roomId, userId, role }) => {
      socket.join(roomId)

      if (!rooms[roomId]) rooms[roomId] = {}
      rooms[roomId][role] = { socketId: socket.id, userId }

      console.log(`${role} joined room: ${roomId}`)

      // Notify the other peer someone joined
      socket.to(roomId).emit('user-joined', { socketId: socket.id, role })
    })

    // WebRTC signaling — offer
    socket.on('offer', ({ roomId, offer }) => {
      socket.to(roomId).emit('offer', { offer, from: socket.id })
    })

    // WebRTC signaling — answer
    socket.on('answer', ({ roomId, answer }) => {
      socket.to(roomId).emit('answer', { answer, from: socket.id })
    })

    // WebRTC signaling — ICE candidates
    socket.on('ice-candidate', ({ roomId, candidate }) => {
      socket.to(roomId).emit('ice-candidate', { candidate, from: socket.id })
    })

    // End call
    socket.on('end-call', ({ roomId }) => {
      socket.to(roomId).emit('call-ended')
      if (rooms[roomId]) delete rooms[roomId]
    })

    // Disconnect
    socket.on('disconnect', () => {
      console.log('Socket disconnected:', socket.id)
      // Notify rooms this user was in
      for (const roomId in rooms) {
        const room = rooms[roomId]
        const wasInRoom = Object.values(room).some(p => p.socketId === socket.id)
        if (wasInRoom) {
          socket.to(roomId).emit('call-ended')
          delete rooms[roomId]
        }
      }
    })
  })

  return io
}
