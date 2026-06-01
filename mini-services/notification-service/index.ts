import { createServer } from 'http'
import { Server } from 'socket.io'

const PORT = 3003

const httpServer = createServer()
const io = new Server(httpServer, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
  pingTimeout: 60000,
  pingInterval: 25000,
})

io.on('connection', (socket) => {
  console.log(`[notification-service] Client connected: ${socket.id}`)

  // Join a clinic room
  socket.on('join-clinic', (clinicId: string) => {
    socket.join(`clinic:${clinicId}`)
    console.log(`[notification-service] Socket ${socket.id} joined clinic:${clinicId}`)
  })

  // Leave a clinic room
  socket.on('leave-clinic', (clinicId: string) => {
    socket.leave(`clinic:${clinicId}`)
    console.log(`[notification-service] Socket ${socket.id} left clinic:${clinicId}`)
  })

  // Create notification event (relay to room)
  socket.on('notification:create', (data: {
    clinicId: string
    title: string
    message: string
    type: string
    userId?: string
  }) => {
    console.log(`[notification-service] Broadcasting notification to clinic:${data.clinicId}`)
    // Broadcast to all clients in the clinic room
    io.to(`clinic:${data.clinicId}`).emit('notification:new', data)
  })

  socket.on('disconnect', () => {
    console.log(`[notification-service] Client disconnected: ${socket.id}`)
  })
})

// HTTP broadcast endpoint for REST API integration

httpServer.on('request', async (req, res) => {
  // CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type')

  if (req.method === 'OPTIONS') {
    res.writeHead(204)
    res.end()
    return
  }

  if (req.method === 'POST' && req.url === '/broadcast') {
    let body = ''
    req.on('data', (chunk) => {
      body += chunk.toString()
    })
    req.on('end', () => {
      try {
        const data = JSON.parse(body)
        const { clinicId, title, message, type, userId } = data

        if (!clinicId) {
          res.writeHead(400, { 'Content-Type': 'application/json' })
          res.end(JSON.stringify({ error: 'clinicId is required' }))
          return
        }

        console.log(`[notification-service] HTTP broadcast to clinic:${clinicId}`)
        io.to(`clinic:${clinicId}`).emit('notification:new', {
          clinicId,
          title,
          message,
          type,
          userId,
        })

        res.writeHead(200, { 'Content-Type': 'application/json' })
        res.end(JSON.stringify({ success: true }))
      } catch {
        res.writeHead(400, { 'Content-Type': 'application/json' })
        res.end(JSON.stringify({ error: 'Invalid JSON' }))
      }
    })
    return
  }

  // Health check
  if (req.method === 'GET' && req.url === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({ status: 'ok', connections: io.sockets.sockets.size }))
    return
  }

  res.writeHead(404)
  res.end()
})

httpServer.listen(PORT, () => {
  console.log(`[notification-service] Socket.io server running on port ${PORT}`)
})
