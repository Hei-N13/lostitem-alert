self.addEventListener('notificationclick', (event) => {
  // 1. タップされた通知を閉じる
  event.notification.close()

  // 2. すでに開いているアプリ画面があればそこにフォーカスし、なければ新しいウィンドウを開く
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) return client.focus()
      }
      if (clients.openWindow) return clients.openWindow('/')
    })
  )
})
