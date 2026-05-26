'use client'

import { useEffect, useRef, useCallback } from 'react'
import { io, Socket } from 'socket.io-client'
import { useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@/stores/auth-store'
import { toast } from '@/hooks/use-toast'

interface NotificationPayload {
  clinicId: string
  title: string
  message: string
  type: string
  userId?: string
}

export function useNotificationSocket() {
  const currentClinicId = useAuthStore((s) => s.currentClinicId)
  const queryClient = useQueryClient()
  const socketRef = useRef<Socket | null>(null)
  const currentRoomRef = useRef<string | null>(null)

  const handleNewNotification = useCallback((data: NotificationPayload) => {
    // Invalidate TanStack Query cache for notifications
    queryClient.invalidateQueries({ queryKey: ['notifications'] })
    queryClient.invalidateQueries({ queryKey: ['notification-count'] })

    // Show toast
    toast({
      title: data.title || 'إشعار جديد',
      description: data.message,
      duration: 5000,
    })
  }, [queryClient])

  useEffect(() => {
    // Only connect if we have a clinic
    if (!currentClinicId) return

    // Create socket connection per gateway rules
    const socket = io('/?XTransformPort=3003', {
      transports: ['websocket', 'polling'],
      forceNew: true,
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 2000,
      timeout: 10000,
    })

    socketRef.current = socket

    socket.on('connect', () => {
      console.log('[notification-socket] Connected:', socket.id)

      // Leave previous room if any
      if (currentRoomRef.current) {
        socket.emit('leave-clinic', currentRoomRef.current)
      }

      // Join current clinic room
      const room = currentClinicId
      socket.emit('join-clinic', room)
      currentRoomRef.current = room
    })

    socket.on('notification:new', handleNewNotification)

    socket.on('disconnect', (reason) => {
      console.log('[notification-socket] Disconnected:', reason)
    })

    socket.on('connect_error', (error) => {
      console.error('[notification-socket] Connection error:', error.message)
    })

    return () => {
      // Leave room and disconnect on unmount
      if (currentRoomRef.current && socket.connected) {
        socket.emit('leave-clinic', currentRoomRef.current)
      }
      socket.off('notification:new', handleNewNotification)
      socket.disconnect()
      socketRef.current = null
      currentRoomRef.current = null
    }
  }, [currentClinicId, handleNewNotification])

  // Handle clinic change (join new room, leave old room)
  useEffect(() => {
    const socket = socketRef.current
    if (!socket || !socket.connected || !currentClinicId) return

    // Leave old room
    if (currentRoomRef.current && currentRoomRef.current !== currentClinicId) {
      socket.emit('leave-clinic', currentRoomRef.current)
    }

    // Join new room
    if (currentRoomRef.current !== currentClinicId) {
      socket.emit('join-clinic', currentClinicId)
      currentRoomRef.current = currentClinicId
    }
  }, [currentClinicId])
}
