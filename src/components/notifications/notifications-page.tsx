'use client'

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@/stores/auth-store'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Bell, Check, CheckCheck } from 'lucide-react'
import { toast } from '@/hooks/use-toast'

export function NotificationsPage() {
  const { token, currentClinicId } = useAuthStore()
  const queryClient = useQueryClient()

  const { data: notifications, isLoading } = useQuery({
    queryKey: ['notifications', currentClinicId],
    queryFn: async () => {
      const res = await fetch(`/api/notifications?clinicId=${currentClinicId}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) return []
      return res.json() as Promise<any[]>
    },
    enabled: !!currentClinicId,
  })

  const markReadMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/notifications/${id}/read`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) throw new Error('Failed')
      return res.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] })
    },
  })

  const markAllReadMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch('/api/notifications/read-all', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ clinicId: currentClinicId }),
      })
      if (!res.ok) throw new Error('Failed')
      return res.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] })
      toast({ title: 'تم تحديد الكل كمقروء' })
    },
  })

  const typeIcons: Record<string, string> = {
    APPOINTMENT: '📅',
    INVENTORY: '📦',
    PAYMENT: '💰',
    SYSTEM: '⚙️',
  }

  const typeColors: Record<string, string> = {
    APPOINTMENT: 'bg-blue-100 text-blue-700',
    INVENTORY: 'bg-orange-100 text-orange-700',
    PAYMENT: 'bg-green-100 text-green-700',
    SYSTEM: 'bg-gray-100 text-gray-700',
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">الإشعارات</h2>
        <Button
          variant="outline"
          onClick={() => markAllReadMutation.mutate()}
          disabled={markAllReadMutation.isPending}
          className="gap-2"
        >
          <CheckCheck className="w-4 h-4" />
          تحديد الكل كمقروء
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-20 rounded-lg" />
          ))}
        </div>
      ) : !notifications || notifications.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            <Bell className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p>لا توجد إشعارات</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3 max-h-[calc(100vh-16rem)] overflow-y-auto">
          {notifications.map((notif: any) => (
            <Card
              key={notif.id}
              className={`transition-colors ${!notif.isRead ? 'border-emerald-200 bg-emerald-50/50' : ''}`}
            >
              <CardContent className="p-4 flex items-start gap-3">
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center text-lg ${typeColors[notif.type] || typeColors.SYSTEM}`}>
                  {typeIcons[notif.type] || '🔔'}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between">
                    <h3 className="font-medium text-sm">{notif.title}</h3>
                    <span className="text-xs text-muted-foreground whitespace-nowrap mr-2">
                      {new Date(notif.createdAt).toLocaleDateString('ar')}
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground mt-0.5">{notif.message}</p>
                </div>
                {!notif.isRead && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 shrink-0"
                    onClick={() => markReadMutation.mutate(notif.id)}
                  >
                    <Check className="w-4 h-4" />
                  </Button>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
