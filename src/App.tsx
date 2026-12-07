
import { useState, useEffect, useRef } from 'react'
import './App.css'

const supabaseUrl = 'https://tknjqfbrhbedkipxdver.supabase.co/rest/v1/distance_data'
const supabaseKey = 'sb_publishable_kLKsWuN7sjlP-kXS9ffrZg_FXfBSU0z'
const POLL_INTERVAL_MS = 5000 // 自動更新の間隔（ミリ秒：5000 = 5秒）

const AWAY_THRESHOLD_M = 0.25 // 離れたとみなす閾値（m）
const NEAR_THRESHOLD_M = 0.10 // 近づいたとみなす閾値（m）

type DistanceData = {
  id: number
  created_at: string
  distance: number
}

function App() {
  const [data, setData] = useState<DistanceData[]>([])
  const [statusText, setStatusText] = useState<string>('確認中')
  const [awaySince, setAwaySince] = useState<string | null>(null)
  const [permission, setPermission] = useState<NotificationPermission>(
    typeof Notification !== 'undefined' ? Notification.permission : 'default'
  )

  const wasAwayRef = useRef<boolean>(false)
  const lastNotifiedIdRef = useRef<number | null>(null)

  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch((err) => {
        console.error('Service Worker 登録エラー:', err)
      })
    }
  }, [])

  async function requestNotificationPermission() {
    if (typeof Notification === 'undefined') return
    const result = await Notification.requestPermission()
    setPermission(result)
  }

  async function showNearLocalNotification(item: DistanceData) {
    if (typeof Notification === 'undefined') return
    if (Notification.permission !== 'granted') return
    if (lastNotifiedIdRef.current === item.id) return

    lastNotifiedIdRef.current = item.id

    const title = '大事なものセンサー：近くに反応あり'
    const options: NotificationOptions = {
      body: `距離が ${item.distance} m まで近づきました（${new Date(item.created_at).toLocaleTimeString()}）`
    }

    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.ready
      await reg.showNotification(title, options)
    } else {
      new Notification(title, options)
    }
  }

  async function getData() {
    const response = await fetch(
      supabaseUrl + '?select=*&order=id.desc&limit=10',
      {
        headers: {
          apikey: supabaseKey
        }
      }
    )

    const json = (await response.json()) as DistanceData[]
    setData(json)

    if (json.length > 0) {
      const latest = json[0]

      if (latest.distance > AWAY_THRESHOLD_M) {
        wasAwayRef.current = true
        setAwaySince((prev) => prev ?? latest.created_at)
        setStatusText('離れました（要確認）')
      } else if (latest.distance <= NEAR_THRESHOLD_M) {
        if (wasAwayRef.current) {
          wasAwayRef.current = false
          setAwaySince(null)
          setStatusText('近づきました（探索圏内）')
          await showNearLocalNotification(latest)
        } else {
          setStatusText('定位置付近')
        }
      }
    }
  }

  useEffect(() => {
    getData()

    const timerId = window.setInterval(() => {
      getData()
    }, POLL_INTERVAL_MS)

    return () => {
      window.clearInterval(timerId)
    }
  }, [])

  const latestItem = data[0]

  return (
    <div>
      <h1>大事なものセンサー</h1>

      <div>
        <button onClick={getData}>データ更新</button>
        <button onClick={requestNotificationPermission}>
          通知を許可する（現在: {permission}）
        </button>
      </div>

      <p>現在の状態: <strong>{statusText}</strong></p>
      <p>
        現在の距離: <strong>{latestItem ? `${latestItem.distance} m` : '-- m'}</strong>
      </p>
      <p>
        離れた日時: <strong>{awaySince ? new Date(awaySince).toLocaleString() : 'なし'}</strong>
      </p>

      <table>
        <thead>
          <tr>
            <th>ID</th>
            <th>日時</th>
            <th>距離(m)</th>
          </tr>
        </thead>

        <tbody>
          {data.map((item) => (
            <tr key={item.id}>
              <td>{item.id}</td>
              <td>{new Date(item.created_at).toLocaleString()}</td>
              <td>{item.distance}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default App