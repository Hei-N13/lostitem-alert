import { useState, useEffect } from 'react'
import './App.css'

const supabaseUrl = 'https://tknjqfbrhbedkipxdver.supabase.co/rest/v1/distance_data'
const supabaseKey = 'sb_publishable_kLKsWuN7sjlP-kXS9ffrZg_FXfBSU0z'
const POLL_INTERVAL_MS = 5000 // 自動更新の間隔（ミリ秒：5000 = 5秒）

type DistanceData = {
  id: number
  created_at: string
  distance: number
}

function App() {
  const [data, setData] = useState<DistanceData[]>([])

  async function getData() {
    const response = await fetch(
      supabaseUrl + '?select=*&order=id.desc&limit=10',
      {
        headers: {
          apikey: supabaseKey
        }
      }
    )

    const json = await response.json()
    setData(json)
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

  return (
    <div>
      <h1>大事なものセンサー</h1>

      <button onClick={getData}>データ更新</button>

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