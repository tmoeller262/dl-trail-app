import { useState, useRef, useEffect } from 'react'
import Map, { Marker, NavigationControl, GeolocateControl } from 'react-map-gl'
import 'mapbox-gl/dist/mapbox-gl.css'

const segments = [
  { name: "Easton to Riegelsville", miles: "12.4", terrain: "Canal towpath · Mostly flat", difficulty: "Easy", lat: 40.6884, lng: -75.2207 },
  { name: "Riegelsville to Pottstown", miles: "28", terrain: "Mixed terrain · Some hills", difficulty: "Moderate", lat: 40.5773, lng: -75.1946 },
  { name: "New Hope to Bristol", miles: "26", terrain: "Canal path · Historic villages", difficulty: "Easy", lat: 40.3629, lng: -74.9496 },
  { name: "Jim Thorpe to White Haven", miles: "25", terrain: "Gorge scenery · Rail trail", difficulty: "Moderate", lat: 40.8776, lng: -75.7357 },
]

const pois = [
  { initial: "H", name: "Hugh Moore Park, Easton", desc: "Canal boat rides, visitor center, mule-drawn tours", color: "#E1F5EE", textColor: "#0F6E56", lat: 40.6884, lng: -75.2207 },
  { initial: "L", name: "Lock 23, New Hope", desc: "Well-preserved canal lock with interpretive signage", color: "#E6F1FB", textColor: "#185FA5", lat: 40.3629, lng: -74.9496 },
  { initial: "G", name: "Lehigh Gorge State Park", desc: "Dramatic cliffs, white water, Class III–IV rapids", color: "#FAEEDA", textColor: "#854F0B", lat: 41.0534, lng: -75.7357 },
  { initial: "J", name: "Jim Thorpe", desc: "Victorian 'Switzerland of America' — shops, dining, hiking", color: "#EEEDFE", textColor: "#534AB7", lat: 40.8776, lng: -75.7357 },
  { initial: "B", name: "Bristol Marsh", desc: "Tidal wetland, birdwatching hotspot at trail's south end", color: "#EAF3DE", textColor: "#3B6D11", lat: 40.1012, lng: -74.8521 },
]

function App() {
  const [activeTab, setActiveTab] = useState('map')
  const [selectedSegment, setSelectedSegment] = useState(0)
  const [selectedPoi, setSelectedPoi] = useState(null)
  const [messages, setMessages] = useState([
    { role: 'ai', text: "Hi! I'm your D&L Trail guide. Ask me about trail conditions, history, wildlife, access points, or anything else about the Delaware & Lehigh corridor." }
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [viewState, setViewState] = useState({
    latitude: 40.5,
    longitude: -75.2,
    zoom: 8
  })

  const sendMessage = async (text) => {
    const question = text || input.trim()
    if (!question) return
    setInput('')
    setMessages(prev => [...prev, { role: 'user', text: question }])
    setLoading(true)
    try {
      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': import.meta.env.VITE_ANTHROPIC_API_KEY,
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true',
        },
        body: JSON.stringify({
          model: 'claude-sonnet-4-20250514',
          max_tokens: 1000,
          system: "You are a knowledgeable, friendly trail guide for the Delaware & Lehigh (D&L) National Heritage Corridor Trail in Pennsylvania — a 165-mile multi-use trail following historic canal towpaths from Bristol in Bucks County to Wilkes-Barre. You know the trail's history, its towns (Easton, New Hope, Jim Thorpe, etc.), wildlife, access points, camping, and seasonal conditions. Give concise, practical, enthusiastic answers in 2-4 sentences.",
          messages: [{ role: 'user', content: question }]
        })
      })
      const data = await res.json()
      const reply = data.content?.find(b => b.type === 'text')?.text || 'Sorry, I could not get a response.'
      setMessages(prev => [...prev, { role: 'ai', text: reply }])
    } catch {
      setMessages(prev => [...prev, { role: 'ai', text: 'Sorry, something went wrong. Please try again.' }])
    }
    setLoading(false)
  }

  return (
    <div style={{ maxWidth: 420, margin: '1rem auto', fontFamily: 'sans-serif', border: '1px solid #ddd', borderRadius: 12, overflow: 'hidden' }}>

      {/* Header */}
      <div style={{ background: '#1D9E75', padding: '1rem 1.25rem', color: 'white' }}>
        <div style={{ fontSize: 17, fontWeight: 500 }}>D&L Trail Guide</div>
        <div style={{ fontSize: 12, opacity: 0.85, marginTop: 2 }}>Delaware & Lehigh National Heritage Corridor · 165 miles</div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', borderBottom: '1px solid #eee' }}>
        {['map', 'explore', 'guide', 'conditions', 'pois'].map(tab => (
          <button key={tab} onClick={() => setActiveTab(tab)} style={{
            flex: 1, padding: '10px 2px', fontSize: 11, textAlign: 'center', cursor: 'pointer',
            border: 'none', background: 'none', borderBottom: activeTab === tab ? '2px solid #1D9E75' : '2px solid transparent',
            color: activeTab === tab ? '#1D9E75' : '#888', fontWeight: activeTab === tab ? 500 : 400
          }}>
            {tab === 'map' ? 'Map' : tab === 'explore' ? 'Explore' : tab === 'guide' ? 'AI Guide' : tab === 'conditions' ? 'Conditions' : 'POIs'}
          </button>
        ))}
      </div>

      {/* Map Tab */}
      {activeTab === 'map' && (
        <div style={{ position: 'relative' }}>
          <Map
            {...viewState}
            onMove={evt => setViewState(evt.viewState)}
            style={{ width: '100%', height: 400 }}
            mapStyle="mapbox://styles/mapbox/outdoors-v12"
            mapboxAccessToken={import.meta.env.VITE_MAPBOX_TOKEN}
          >
            <NavigationControl position="top-right" />
            <GeolocateControl
              position="top-right"
              trackUserLocation={true}
              showUserHeading={true}
            />
            {pois.map((poi, i) => (
              <Marker key={i} latitude={poi.lat} longitude={poi.lng} onClick={() => setSelectedPoi(poi)}>
                <div style={{
                  width: 28, height: 28, borderRadius: '50%',
                  background: poi.color, color: poi.textColor,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 13, fontWeight: 500, cursor: 'pointer',
                  border: '2px solid white', boxShadow: '0 1px 4px rgba(0,0,0,0.2)'
                }}>{poi.initial}</div>
              </Marker>
            ))}
          </Map>
          {selectedPoi && (
            <div style={{
              position: 'absolute', bottom: 16, left: 16, right: 16,
              background: 'white', borderRadius: 10, padding: '12px 14px',
              boxShadow: '0 2px 12px rgba(0,0,0,0.15)', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start'
            }}>
              <div>
                <div style={{ fontSize: 14, fontWeight: 500 }}>{selectedPoi.name}</div>
                <div style={{ fontSize: 12, color: '#888', marginTop: 2 }}>{selectedPoi.desc}</div>
              </div>
              <button onClick={() => setSelectedPoi(null)} style={{ background: 'none', border: 'none', fontSize: 18, cursor: 'pointer', color: '#888', marginLeft: 8 }}>×</button>
            </div>
          )}
        </div>
      )}

      {/* Explore Tab */}
      {activeTab === 'explore' && (
        <div style={{ padding: '1rem 1.25rem' }}>
          <div style={{ fontSize: 11, fontWeight: 500, color: '#888', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 8 }}>Trail segments</div>
          {segments.map((seg, i) => (
            <div key={i} onClick={() => setSelectedSegment(i)} style={{
              background: selectedSegment === i ? '#E1F5EE' : '#f9f9f9',
              border: `1px solid ${selectedSegment === i ? '#1D9E75' : '#eee'}`,
              borderRadius: 8, padding: '10px 12px', marginBottom: 8, cursor: 'pointer'
            }}>
              <div style={{ fontSize: 14, fontWeight: 500 }}>
                {seg.name}
                <span style={{
                  fontSize: 10, padding: '2px 7px', borderRadius: 20, marginLeft: 6,
                  background: seg.difficulty === 'Easy' ? '#EAF3DE' : '#FAEEDA',
                  color: seg.difficulty === 'Easy' ? '#3B6D11' : '#854F0B'
                }}>{seg.difficulty}</span>
              </div>
              <div style={{ fontSize: 12, color: '#888', marginTop: 2 }}>{seg.miles} mi · {seg.terrain}</div>
            </div>
          ))}
          <button onClick={() => { setActiveTab('guide'); sendMessage(`Tell me about the ${segments[selectedSegment].name} segment of the D&L Trail — highlights, access points, and what to expect.`) }}
            style={{ width: '100%', padding: 9, borderRadius: 8, border: '1px solid #1D9E75', background: 'none', color: '#1D9E75', fontSize: 13, cursor: 'pointer', marginTop: 4 }}>
            Get AI tips for this segment ↗
          </button>
        </div>
      )}

      {/* AI Guide Tab */}
      {activeTab === 'guide' && (
        <div style={{ padding: '1rem 1.25rem' }}>
          <div style={{ minHeight: 220, maxHeight: 260, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 12 }}>
            {messages.map((msg, i) => (
              <div key={i} style={{
                maxWidth: '88%', padding: '9px 12px', borderRadius: 14, fontSize: 13, lineHeight: 1.5,
                alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start',
                background: msg.role === 'user' ? '#1D9E75' : '#f3f3f3',
                color: msg.role === 'user' ? 'white' : '#333',
                borderBottomRightRadius: msg.role === 'user' ? 4 : 14,
                borderBottomLeftRadius: msg.role === 'ai' ? 4 : 14,
              }}>{msg.text}</div>
            ))}
            {loading && <div style={{ alignSelf: 'flex-start', fontSize: 13, color: '#888', fontStyle: 'italic' }}>Thinking…</div>}
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
            {['Best entry points near Easton?', 'What wildlife might I see?', 'Tips for beginners?', 'History of the canal?'].map(q => (
              <button key={q} onClick={() => sendMessage(q)} style={{ fontSize: 11, padding: '5px 10px', borderRadius: 20, border: '1px solid #ddd', background: 'none', color: '#888', cursor: 'pointer' }}>{q}</button>
            ))}
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <input value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && sendMessage()}
              placeholder="Ask about the trail…"
              style={{ flex: 1, padding: '8px 12px', borderRadius: 20, border: '1px solid #ddd', fontSize: 13, outline: 'none' }} />
            <button onClick={() => sendMessage()} style={{ width: 34, height: 34, borderRadius: '50%', background: '#1D9E75', border: 'none', cursor: 'pointer', color: 'white', fontSize: 16 }}>↑</button>
          </div>
        </div>
      )}

      {/* Conditions Tab */}
      {activeTab === 'conditions' && (
        <div style={{ padding: '1rem 1.25rem' }}>
          <div style={{ fontSize: 11, fontWeight: 500, color: '#888', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 8 }}>Current conditions</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 12 }}>
            {[['Weather', 'Clear', '#1D9E75'], ['Temp (Easton)', '52°F', '#333'], ['Trail surface', 'Muddy', '#854F0B'], ['Last updated', 'Today', '#333']].map(([label, val, color]) => (
              <div key={label} style={{ background: '#f9f9f9', borderRadius: 8, padding: '10px 12px', border: '1px solid #eee' }}>
                <div style={{ fontSize: 11, color: '#888' }}>{label}</div>
                <div style={{ fontSize: 16, fontWeight: 500, color, marginTop: 2 }}>{val}</div>
              </div>
            ))}
          </div>
          <button onClick={() => { setActiveTab('guide'); sendMessage('Given current trail conditions, what gear and precautions would you recommend for the D&L Trail?') }}
            style={{ width: '100%', padding: 9, borderRadius: 8, border: '1px solid #ddd', background: 'none', color: '#888', fontSize: 13, cursor: 'pointer' }}>
            Ask AI about today's conditions ↗
          </button>
        </div>
      )}

      {/* POIs Tab */}
      {activeTab === 'pois' && (
        <div style={{ padding: '1rem 1.25rem' }}>
          <div style={{ fontSize: 11, fontWeight: 500, color: '#888', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 8 }}>Highlights along the trail</div>
          {pois.map((poi, i) => (
            <div key={i} onClick={() => { setSelectedPoi(poi); setActiveTab('map') }} style={{ display: 'flex', alignItems: 'flex-start', gap: 10, padding: '10px 12px', background: '#f9f9f9', borderRadius: 8, border: '1px solid #eee', marginBottom: 8, cursor: 'pointer' }}>
              <div style={{ width: 28, height: 28, borderRadius: '50%', background: poi.color, color: poi.textColor, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 500, flexShrink: 0 }}>{poi.initial}</div>
              <div>
                <div style={{ fontSize: 13, fontWeight: 500 }}>{poi.name}</div>
                <div style={{ fontSize: 12, color: '#888', marginTop: 1 }}>{poi.desc}</div>
              </div>
            </div>
          ))}
        </div>
      )}

    </div>
  )
}

export default App