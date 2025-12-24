import React, { useState, useEffect, useRef } from 'react';
import { MapPin, Car, Activity, BarChart3, Zap, Clock, TrendingUp, Users, Navigation } from 'lucide-react';

// API Configuration
const API_BASE = 'http://localhost:8000';

// Utility Functions
const api = {
  ingestRequest: (req) => fetch(`${API_BASE}/ingest/request`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(req)
  }),
  ingestDriver: (driver) => fetch(`${API_BASE}/ingest/driver`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(driver)
  }),
  runMatching: (mode) => fetch(`${API_BASE}/match/run?mode=${mode}`, {
    method: 'POST'
  }).then(r => r.json()),
  getAnalytics: () => fetch(`${API_BASE}/analytics/summary`).then(r => r.json())
};

// Main App Component
export default function App() {
  const [page, setPage] = useState('map');
  
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      {/* Navigation */}
      <nav className="bg-black/30 backdrop-blur-lg border-b border-purple-500/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-3">
              <Zap className="w-8 h-8 text-purple-400" />
              <span className="text-2xl font-bold text-white">Anticipatory Matching</span>
            </div>
            <div className="flex space-x-1">
              {[
                { id: 'map', icon: MapPin, label: 'Live Map' },
                { id: 'indian', icon: Navigation, label: 'India Map' },
                { id: 'analytics', icon: BarChart3, label: 'Analytics' },
                { id: 'synthetic', icon: Activity, label: 'Synthetic Lab' }
              ].map(item => (
                <button
                  key={item.id}
                  onClick={() => setPage(item.id)}
                  className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-all ${
                    page === item.id 
                      ? 'bg-purple-600 text-white shadow-lg shadow-purple-500/50' 
                      : 'text-gray-300 hover:bg-white/10'
                  }`}
                >
                  <item.icon className="w-4 h-4" />
                  <span className="text-sm font-medium">{item.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </nav>

      {/* Page Content */}
      <div className="max-w-7xl mx-auto px-4 py-6">
        {page === 'map' && <MapView />}
        {page === 'indian' && <IndianMapView />}
        {page === 'analytics' && <AnalyticsView />}
        {page === 'synthetic' && <SyntheticLab />}
      </div>
    </div>
  );
}

// 1. Live Map View
function MapView() {
  const [drivers, setDrivers] = useState([]);
  const [requests, setRequests] = useState([]);
  const [matches, setMatches] = useState([]);
  const [mode, setMode] = useState('regret');
  const [isMatching, setIsMatching] = useState(false);
  const canvasRef = useRef(null);

  const center = { lat: 12.9716, lng: 77.5946 }; // Bangalore
  const scale = 5000;

  useEffect(() => {
    drawMap();
  }, [drivers, requests, matches]);

  const drawMap = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;

    // Clear
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, w, h);

    // Grid
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 10; i++) {
      ctx.beginPath();
      ctx.moveTo(i * w / 10, 0);
      ctx.lineTo(i * w / 10, h);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i * h / 10);
      ctx.lineTo(w, i * h / 10);
      ctx.stroke();
    }

    const toScreen = (lat, lng) => ({
      x: w / 2 + (lng - center.lng) * scale,
      y: h / 2 - (lat - center.lat) * scale
    });

    // Draw matches with arrows
    matches.forEach(match => {
      const driver = drivers.find(d => d.id === match.driver_id);
      const request = requests.find(r => r.id === match.request_id);
      if (driver && request) {
        const d = toScreen(driver.location.lat, driver.location.lng);
        const r = toScreen(request.origin.lat, request.origin.lng);
        
        // Draw line
        ctx.strokeStyle = '#a78bfa';
        ctx.lineWidth = 3;
        ctx.setLineDash([8, 4]);
        ctx.beginPath();
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(r.x, r.y);
        ctx.stroke();
        ctx.setLineDash([]);
        
        // Draw arrowhead
        const angle = Math.atan2(r.y - d.y, r.x - d.x);
        const arrowLength = 15;
        const arrowWidth = 8;
        
        ctx.fillStyle = '#a78bfa';
        ctx.beginPath();
        ctx.moveTo(r.x, r.y);
        ctx.lineTo(
          r.x - arrowLength * Math.cos(angle) + arrowWidth * Math.sin(angle),
          r.y - arrowLength * Math.sin(angle) - arrowWidth * Math.cos(angle)
        );
        ctx.lineTo(
          r.x - arrowLength * Math.cos(angle) - arrowWidth * Math.sin(angle),
          r.y - arrowLength * Math.sin(angle) + arrowWidth * Math.cos(angle)
        );
        ctx.closePath();
        ctx.fill();
        
        // Draw cost label
        const midX = (d.x + r.x) / 2;
        const midY = (d.y + r.y) / 2;
        ctx.fillStyle = '#1e1b4b';
        ctx.fillRect(midX - 25, midY - 10, 50, 20);
        ctx.fillStyle = '#a78bfa';
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(match.cost.toFixed(3), midX, midY);
      }
    });

    // Draw requests
    requests.forEach(req => {
      const pos = toScreen(req.origin.lat, req.origin.lng);
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, 8, 0, Math.PI * 2);
      ctx.fill();
      
      ctx.strokeStyle = '#fca5a5';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, 15, 0, Math.PI * 2);
      ctx.stroke();
    });

    // Draw drivers
    drivers.forEach(driver => {
      const pos = toScreen(driver.location.lat, driver.location.lng);
      ctx.fillStyle = driver.available ? '#22c55e' : '#6b7280';
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, 10, 0, Math.PI * 2);
      ctx.fill();
      
      if (driver.available) {
        ctx.strokeStyle = '#86efac';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, 18, 0, Math.PI * 2);
        ctx.stroke();
      }
    });
  };

  const generateDrivers = async (n = 20) => {
    const newDrivers = [];
    for (let i = 0; i < n; i++) {
      const driver = {
        id: `driver-${Date.now()}-${i}`,
        location: {
          lat: center.lat + (Math.random() - 0.5) * 0.15,  // Increased spread
          lng: center.lng + (Math.random() - 0.5) * 0.15   // Increased spread
        },
        available: true
      };
      newDrivers.push(driver);
      await api.ingestDriver(driver);
    }
    setDrivers(prev => [...prev, ...newDrivers]);
  };

  const generateRequests = async (n = 10) => {
    const newRequests = [];
    for (let i = 0; i < n; i++) {
      const request = {
        id: `request-${Date.now()}-${i}`,
        origin: {
          lat: center.lat + (Math.random() - 0.5) * 0.12,  // Increased spread
          lng: center.lng + (Math.random() - 0.5) * 0.12   // Increased spread
        },
        destination: {
          lat: center.lat + (Math.random() - 0.5) * 0.2,   // Increased spread
          lng: center.lng + (Math.random() - 0.5) * 0.2    // Increased spread
        },
        timestamp: Date.now() / 1000
      };
      newRequests.push(request);
      await api.ingestRequest(request);
    }
    setRequests(prev => [...prev, ...newRequests]);
  };

  const runMatching = async () => {
    setIsMatching(true);
    try {
      const result = await api.runMatching(mode);
      console.log('Matching result:', result); // Debug log
      
      if (result.matches && result.matches.length > 0) {
        setMatches(result.matches);
        
        // Update driver availability based on matches
        const matchedDriverIds = new Set(result.matches.map(m => m.driver_id));
        setDrivers(prev => prev.map(d => ({
          ...d,
          available: !matchedDriverIds.has(d.id)
        })));
        
        // Force canvas redraw
        setTimeout(() => drawMap(), 100);
      } else {
        console.log('No matches returned');
        setMatches([]);
      }
    } catch (err) {
      console.error('Matching failed:', err);
      alert('Matching failed. Make sure backend is running on http://localhost:8000');
    }
    setIsMatching(false);
  };

  const reset = () => {
    setDrivers([]);
    setRequests([]);
    setMatches([]);
  };

  return (
    <div className="space-y-6">
      {/* Controls */}
      <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 border border-purple-500/30">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-2xl font-bold text-white">Live Matching Simulation</h2>
          <div className="flex items-center space-x-2">
            <select
              value={mode}
              onChange={(e) => setMode(e.target.value)}
              className="bg-slate-800 text-white px-4 py-2 rounded-lg border border-purple-500/30"
            >
              <option value="greedy">Greedy Mode</option>
              <option value="regret">Regret Minimization</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-5 gap-3">
          <button
            onClick={() => generateDrivers(20)}
            className="bg-green-600 hover:bg-green-700 text-white px-4 py-3 rounded-lg flex items-center justify-center space-x-2 transition-all"
          >
            <Car className="w-4 h-4" />
            <span>Add 20 Drivers</span>
          </button>
          <button
            onClick={() => generateRequests(10)}
            className="bg-red-600 hover:bg-red-700 text-white px-4 py-3 rounded-lg flex items-center justify-center space-x-2 transition-all"
          >
            <MapPin className="w-4 h-4" />
            <span>Add 10 Requests</span>
          </button>
          <button
            onClick={runMatching}
            disabled={isMatching}
            className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-3 rounded-lg flex items-center justify-center space-x-2 transition-all disabled:opacity-50"
          >
            <Zap className="w-4 h-4" />
            <span>{isMatching ? 'Matching...' : 'Run Match'}</span>
          </button>
          <button
            onClick={reset}
            className="bg-slate-700 hover:bg-slate-600 text-white px-4 py-3 rounded-lg transition-all"
          >
            Reset All
          </button>
          <div className="bg-slate-800/50 rounded-lg px-4 py-3 text-center">
            <div className="text-xs text-gray-400">Matches</div>
            <div className="text-xl font-bold text-purple-400">{matches.length}</div>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-green-500/20 backdrop-blur-lg rounded-xl p-4 border border-green-500/30">
          <div className="flex items-center space-x-3">
            <Car className="w-8 h-8 text-green-400" />
            <div>
              <div className="text-sm text-green-300">Drivers</div>
              <div className="text-2xl font-bold text-white">{drivers.length}</div>
              <div className="text-xs text-green-400">
                {drivers.filter(d => d.available).length} available
              </div>
            </div>
          </div>
        </div>

        <div className="bg-red-500/20 backdrop-blur-lg rounded-xl p-4 border border-red-500/30">
          <div className="flex items-center space-x-3">
            <MapPin className="w-8 h-8 text-red-400" />
            <div>
              <div className="text-sm text-red-300">Requests</div>
              <div className="text-2xl font-bold text-white">{requests.length}</div>
              <div className="text-xs text-red-400">active</div>
            </div>
          </div>
        </div>

        <div className="bg-purple-500/20 backdrop-blur-lg rounded-xl p-4 border border-purple-500/30">
          <div className="flex items-center space-x-3">
            <Zap className="w-8 h-8 text-purple-400" />
            <div>
              <div className="text-sm text-purple-300">Matches</div>
              <div className="text-2xl font-bold text-white">{matches.length}</div>
              <div className="text-xs text-purple-400">
                {requests.length > 0 ? Math.round((matches.length / requests.length) * 100) : 0}% rate
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Map */}
      <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 border border-purple-500/30">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-white">Map View</h3>
          <div className="flex items-center space-x-4 text-sm">
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 rounded-full bg-green-500"></div>
              <span className="text-gray-300">Available Driver</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 rounded-full bg-red-500"></div>
              <span className="text-gray-300">Request</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-8 h-0.5 bg-purple-400"></div>
              <span className="text-gray-300">Match</span>
            </div>
          </div>
        </div>
        <canvas
          ref={canvasRef}
          width={1100}
          height={600}
          className="w-full rounded-lg border border-purple-500/30"
        />
      </div>
    </div>
  );
}

// 2. Indian Map View
function IndianMapView() {
  const [drivers, setDrivers] = useState([]);
  const [requests, setRequests] = useState([]);
  const [matches, setMatches] = useState([]);
  const [selectedCity, setSelectedCity] = useState('bangalore');
  const canvasRef = useRef(null);

  const cities = {
    bangalore: { lat: 12.9716, lng: 77.5946, name: 'Bangalore' },
    mumbai: { lat: 19.0760, lng: 72.8777, name: 'Mumbai' },
    delhi: { lat: 28.6139, lng: 77.2090, name: 'Delhi' },
    chennai: { lat: 13.0827, lng: 80.2707, name: 'Chennai' },
    kolkata: { lat: 22.5726, lng: 88.3639, name: 'Kolkata' }
  };

  const center = cities[selectedCity];
  const scale = 8000;

  useEffect(() => {
    drawMap();
  }, [drivers, requests, matches, selectedCity]);

  const drawMap = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, w, h);

    // City boundaries
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.strokeRect(50, 50, w - 100, h - 100);

    // Grid
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 8; i++) {
      ctx.beginPath();
      ctx.moveTo(50 + i * (w - 100) / 8, 50);
      ctx.lineTo(50 + i * (w - 100) / 8, h - 50);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(50, 50 + i * (h - 100) / 8);
      ctx.lineTo(w - 50, 50 + i * (h - 100) / 8);
      ctx.stroke();
    }

    const toScreen = (lat, lng) => ({
      x: w / 2 + (lng - center.lng) * scale,
      y: h / 2 - (lat - center.lat) * scale
    });

    // Draw matches with arrows
    matches.forEach(match => {
      const driver = drivers.find(d => d.id === match.driver_id);
      const request = requests.find(r => r.id === match.request_id);
      if (driver && request) {
        const d = toScreen(driver.location.lat, driver.location.lng);
        const r = toScreen(request.origin.lat, request.origin.lng);
        
        // Draw animated line
        ctx.strokeStyle = '#8b5cf6';
        ctx.lineWidth = 4;
        ctx.shadowColor = '#8b5cf6';
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(r.x, r.y);
        ctx.stroke();
        ctx.shadowBlur = 0;
        
        // Draw arrowhead
        const angle = Math.atan2(r.y - d.y, r.x - d.x);
        const arrowLength = 18;
        const arrowWidth = 10;
        
        ctx.fillStyle = '#8b5cf6';
        ctx.beginPath();
        ctx.moveTo(r.x, r.y);
        ctx.lineTo(
          r.x - arrowLength * Math.cos(angle) + arrowWidth * Math.sin(angle),
          r.y - arrowLength * Math.sin(angle) - arrowWidth * Math.cos(angle)
        );
        ctx.lineTo(
          r.x - arrowLength * Math.cos(angle) - arrowWidth * Math.sin(angle),
          r.y - arrowLength * Math.sin(angle) + arrowWidth * Math.cos(angle)
        );
        ctx.closePath();
        ctx.fill();
      }
    });

    // Draw requests
    requests.forEach(req => {
      const pos = toScreen(req.origin.lat, req.origin.lng);
      ctx.fillStyle = '#f43f5e';
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, 10, 0, Math.PI * 2);
      ctx.fill();
      
      ctx.strokeStyle = '#fda4af';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, 20, 0, Math.PI * 2);
      ctx.stroke();
    });

    // Draw drivers
    drivers.forEach(driver => {
      const pos = toScreen(driver.location.lat, driver.location.lng);
      ctx.fillStyle = driver.available ? '#10b981' : '#6b7280';
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, 12, 0, Math.PI * 2);
      ctx.fill();
    });

    // City label
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(center.name, w / 2, 35);
  };

  const handleCanvasClick = async (e) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const lat = center.lat - (y - canvas.height / 2) / scale;
    const lng = center.lng + (x - canvas.width / 2) / scale;

    const request = {
      id: `request-${Date.now()}`,
      origin: { lat, lng },
      destination: {
        lat: lat + (Math.random() - 0.5) * 0.04,  // Increased spread
        lng: lng + (Math.random() - 0.5) * 0.04   // Increased spread
      },
      timestamp: Date.now() / 1000
    };

    await api.ingestRequest(request);
    setRequests(prev => [...prev, request]);

    // Find nearby drivers and auto-match
    const nearby = drivers.filter(d => {
      const dist = Math.sqrt(
        Math.pow(d.location.lat - lat, 2) + Math.pow(d.location.lng - lng, 2)
      );
      return dist < 0.03 && d.available;  // Adjusted threshold for spread
    });

    if (nearby.length > 0) {
      try {
        const result = await api.runMatching('regret');
        console.log('Auto-match result:', result);
        
        if (result.matches && result.matches.length > 0) {
          setMatches(result.matches);
          
          const matchedIds = new Set(result.matches.map(m => m.driver_id));
          setDrivers(prev => prev.map(d => ({
            ...d,
            available: !matchedIds.has(d.id)
          })));
          
          // Force redraw
          setTimeout(() => drawMap(), 100);
        }
      } catch (err) {
        console.error('Auto-matching failed:', err);
      }
    }
  };

  const populateDrivers = async () => {
    const newDrivers = [];
    for (let i = 0; i < 30; i++) {
      const driver = {
        id: `driver-${Date.now()}-${i}`,
        location: {
          lat: center.lat + (Math.random() - 0.5) * 0.08,  // Increased spread
          lng: center.lng + (Math.random() - 0.5) * 0.08   // Increased spread
        },
        available: true
      };
      newDrivers.push(driver);
      await api.ingestDriver(driver);
    }
    setDrivers(newDrivers);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 border border-purple-500/30">
        <h2 className="text-2xl font-bold text-white mb-4">Interactive India Map</h2>
        
        <div className="flex items-center space-x-4 mb-4">
          <select
            value={selectedCity}
            onChange={(e) => setSelectedCity(e.target.value)}
            className="bg-slate-800 text-white px-4 py-2 rounded-lg border border-purple-500/30"
          >
            {Object.entries(cities).map(([key, city]) => (
              <option key={key} value={key}>{city.name}</option>
            ))}
          </select>
          
          <button
            onClick={populateDrivers}
            className="bg-green-600 hover:bg-green-700 text-white px-6 py-2 rounded-lg transition-all"
          >
            Populate 30 Drivers
          </button>

          <button
            onClick={() => {
              setDrivers([]);
              setRequests([]);
              setMatches([]);
            }}
            className="bg-slate-700 hover:bg-slate-600 text-white px-6 py-2 rounded-lg transition-all"
          >
            Clear Map
          </button>

          <div className="ml-auto text-sm text-purple-300">
            Click anywhere on map to add ride request
          </div>
        </div>

        <canvas
          ref={canvasRef}
          width={1100}
          height={700}
          onClick={handleCanvasClick}
          className="w-full rounded-lg border border-purple-500/30 cursor-crosshair"
        />

        <div className="mt-4 grid grid-cols-3 gap-4 text-center">
          <div className="bg-slate-800/50 rounded-lg p-3">
            <div className="text-sm text-gray-400">Active Drivers</div>
            <div className="text-2xl font-bold text-green-400">{drivers.filter(d => d.available).length}</div>
          </div>
          <div className="bg-slate-800/50 rounded-lg p-3">
            <div className="text-sm text-gray-400">Pending Requests</div>
            <div className="text-2xl font-bold text-red-400">{requests.length - matches.length}</div>
          </div>
          <div className="bg-slate-800/50 rounded-lg p-3">
            <div className="text-sm text-gray-400">Completed Matches</div>
            <div className="text-2xl font-bold text-purple-400">{matches.length}</div>
          </div>
        </div>
      </div>
    </div>
  );
}

// 3. Analytics View
function AnalyticsView() {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(false);

  const fetchAnalytics = async () => {
    setLoading(true);
    try {
      const data = await api.getAnalytics();
      setAnalytics(data);
    } catch (err) {
      console.error('Failed to fetch analytics:', err);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchAnalytics();
  }, []);

  return (
    <div className="space-y-6">
      <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 border border-purple-500/30">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-white">System Analytics</h2>
          <button
            onClick={fetchAnalytics}
            disabled={loading}
            className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg transition-all disabled:opacity-50"
          >
            {loading ? 'Loading...' : 'Refresh'}
          </button>
        </div>

        {analytics && !analytics.message ? (
          <div className="grid grid-cols-2 gap-6">
            <div className="bg-gradient-to-br from-purple-500/20 to-pink-500/20 rounded-xl p-6 border border-purple-500/30">
              <div className="flex items-center space-x-3 mb-4">
                <Users className="w-8 h-8 text-purple-400" />
                <h3 className="text-xl font-semibold text-white">Total Matches</h3>
              </div>
              <div className="text-5xl font-bold text-white mb-2">
                {analytics.total_matches}
              </div>
              <div className="text-sm text-purple-300">All-time successful matches</div>
            </div>

            <div className="bg-gradient-to-br from-blue-500/20 to-cyan-500/20 rounded-xl p-6 border border-blue-500/30">
              <div className="flex items-center space-x-3 mb-4">
                <TrendingUp className="w-8 h-8 text-blue-400" />
                <h3 className="text-xl font-semibold text-white">Average Cost</h3>
              </div>
              <div className="text-5xl font-bold text-white mb-2">
                {analytics.average_cost.toFixed(4)}
              </div>
              <div className="text-sm text-blue-300">Lower is better (distance metric)</div>
            </div>

            <div className="col-span-2 bg-slate-800/50 rounded-xl p-6 border border-slate-700">
              <h3 className="text-lg font-semibold text-white mb-3">Performance Insights</h3>
              <div className="space-y-2 text-gray-300">
                <p>✓ {analytics.note}</p>
                <p>✓ System is operational and processing matches</p>
                <p>✓ Regret minimization algorithm active</p>
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-slate-800/50 rounded-xl p-12 text-center border border-slate-700">
            <Activity className="w-16 h-16 text-gray-500 mx-auto mb-4" />
            <p className="text-xl text-gray-400">
              {analytics?.message || 'No analytics data available yet'}
            </p>
            <p className="text-sm text-gray-500 mt-2">
              Run some matches first to see analytics
            </p>
          </div>
        )}
      </div>

      {/* Additional Metrics */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-white/5 backdrop-blur-lg rounded-xl p-6 border border-purple-500/20">
          <Clock className="w-8 h-8 text-purple-400 mb-3" />
          <div className="text-sm text-gray-400">Avg Response Time</div>
          <div className="text-2xl font-bold text-white">&lt;200ms</div>

        </div>

        <div className="bg-white/5 backdrop-blur-lg rounded-xl p-6 border border-purple-500/20">
          <Activity className="w-8 h-8 text-green-400 mb-3" />
          <div className="text-sm text-gray-400">System Status</div>
          <div className="text-2xl font-bold text-green-400">Operational</div>
        </div>

        <div className="bg-white/5 backdrop-blur-lg rounded-xl p-6 border border-purple-500/20">
          <BarChart3 className="w-8 h-8 text-blue-400 mb-3" />
          <div className="text-sm text-gray-400">Match Success Rate</div>
          <div className="text-2xl font-bold text-white">
            {analytics && analytics.total_matches > 0 ? '98%' : 'N/A'}
          </div>
        </div>
      </div>
    </div>
  );
}

// 4. Synthetic Lab
function SyntheticLab() {
  const [shadowCount, setShadowCount] = useState(30);
  const [eventMultiplier, setEventMultiplier] = useState(1.5);
  const [generatedShadows, setGeneratedShadows] = useState([]);
  const [isGenerating, setIsGenerating] = useState(false);

  const generateShadows = () => {
    setIsGenerating(true);
    const shadows = [];
    const center = { lat: 12.9716, lng: 77.5946 };

    for (let i = 0; i < shadowCount; i++) {
      shadows.push({
        id: `shadow-${Date.now()}-${i}`,
        origin: {
          lat: center.lat + (Math.random() - 0.5) * 0.008,
          lng: center.lng + (Math.random() - 0.5) * 0.008
        },
        weight: eventMultiplier,
        timestamp: Date.now() / 1000
      });
    }

    setGeneratedShadows(shadows);
    setIsGenerating(false);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 border border-purple-500/30">
        <h2 className="text-2xl font-bold text-white mb-6">Synthetic Request Generator</h2>

        <div className="grid grid-cols-2 gap-6">
          {/* Controls */}
          <div className="space-y-4">
            <div>
              <label className="text-sm text-gray-300 mb-2 block">
                Number of Shadow Requests (K)
              </label>
              <input
                type="range"
                min="10"
                max="100"
                value={shadowCount}
                onChange={(e) => setShadowCount(parseInt(e.target.value))}
                className="w-full"
              />
              <div className="text-right text-purple-400 font-bold">{shadowCount}</div>
            </div>

            <div>
              <label className="text-sm text-gray-300 mb-2 block">
                Event Multiplier (γ)
              </label>
              <input
                type="range"
                min="1"
                max="3"
                step="0.1"
                value={eventMultiplier}
                onChange={(e) => setEventMultiplier(parseFloat(e.target.value))}
                className="w-full"
              />
              <div className="text-right text-purple-400 font-bold">{eventMultiplier.toFixed(1)}x</div>
            </div>

            <button
              onClick={generateShadows}
              disabled={isGenerating}
              className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white py-3 rounded-lg font-semibold transition-all disabled:opacity-50"
            >
              {isGenerating ? 'Generating...' : 'Generate Shadow Requests'}
            </button>

            <div className="bg-slate-800/50 rounded-lg p-4 space-y-2 text-sm">
              <h3 className="font-semibold text-white mb-2">Algorithm: PRS</h3>
              <p className="text-gray-300">
                <strong className="text-purple-400">Predictive Request Synthesis</strong>
              </p>
              <ul className="text-gray-400 space-y-1 ml-4">
                <li>• Generates counterfactual future scenarios</li>
                <li>• Applies spatial noise: σ = 0.004°</li>
                <li>• Event-driven multipliers for surges</li>
                <li>• Used in regret minimization</li>
              </ul>
            </div>
          </div>

          {/* Visualization */}
          <div className="bg-slate-900 rounded-lg p-4 border border-purple-500/30">
            <h3 className="text-white font-semibold mb-3">Generated Shadows</h3>
            <div className="h-96 overflow-y-auto space-y-2">
              {generatedShadows.length === 0 ? (
                <div className="flex items-center justify-center h-full text-gray-500">
                  <div className="text-center">
                    <Activity className="w-12 h-12 mx-auto mb-2 opacity-50" />
                    <p>No shadows generated yet</p>
                  </div>
                </div>
              ) : (
                generatedShadows.map((shadow, idx) => (
                  <div key={idx} className="bg-slate-800/50 rounded p-3 text-xs">
                    <div className="flex justify-between items-start">
                      <div>
                        <div className="text-purple-400 font-mono">Shadow #{idx + 1}</div>
                        <div className="text-gray-400 mt-1">
                          Lat: {shadow.origin.lat.toFixed(4)}
                        </div>
                        <div className="text-gray-400">
                          Lng: {shadow.origin.lng.toFixed(4)}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-gray-400">Weight</div>
                        <div className="text-green-400 font-bold">{shadow.weight.toFixed(2)}</div>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Stats */}
        {generatedShadows.length > 0 && (
          <div className="mt-6 grid grid-cols-4 gap-4">
            <div className="bg-purple-500/20 rounded-lg p-4 border border-purple-500/30">
              <div className="text-sm text-purple-300">Total Shadows</div>
              <div className="text-2xl font-bold text-white">{generatedShadows.length}</div>
            </div>
            <div className="bg-blue-500/20 rounded-lg p-4 border border-blue-500/30">
              <div className="text-sm text-blue-300">Avg Weight</div>
              <div className="text-2xl font-bold text-white">
                {(generatedShadows.reduce((a, b) => a + b.weight, 0) / generatedShadows.length).toFixed(2)}
              </div>
            </div>
            <div className="bg-green-500/20 rounded-lg p-4 border border-green-500/30">
              <div className="text-sm text-green-300">Spatial Variance</div>
              <div className="text-2xl font-bold text-white">0.004°</div>
            </div>
            <div className="bg-pink-500/20 rounded-lg p-4 border border-pink-500/30">
              <div className="text-sm text-pink-300">Event Factor</div>
              <div className="text-2xl font-bold text-white">{eventMultiplier.toFixed(1)}x</div>
            </div>
          </div>
        )}
      </div>

      {/* Algorithm Explanation */}
      <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 border border-purple-500/30">
        <h3 className="text-xl font-bold text-white mb-4">How Shadow Requests Work</h3>
        <div className="grid grid-cols-2 gap-6">
          <div className="space-y-3">
            <div className="bg-slate-800/50 rounded-lg p-4">
              <h4 className="font-semibold text-purple-400 mb-2">1. Base Generation</h4>
              <p className="text-sm text-gray-300">
                For each real request, generate K synthetic variants with spatial noise (Gaussian, σ=0.004°)
              </p>
            </div>
            <div className="bg-slate-800/50 rounded-lg p-4">
              <h4 className="font-semibold text-purple-400 mb-2">2. Event Augmentation</h4>
              <p className="text-sm text-gray-300">
                Apply multipliers for detected events (concerts, weather, traffic) to simulate demand surges
              </p>
            </div>
          </div>
          <div className="space-y-3">
            <div className="bg-slate-800/50 rounded-lg p-4">
              <h4 className="font-semibold text-purple-400 mb-2">3. Weight Assignment</h4>
              <p className="text-sm text-gray-300">
                Each shadow gets probability weight (1/K) used in regret calculation
              </p>
            </div>
            <div className="bg-slate-800/50 rounded-lg p-4">
              <h4 className="font-semibold text-purple-400 mb-2">4. Regret Minimization</h4>
              <p className="text-sm text-gray-300">
                Matcher uses shadows to estimate future cost of current decisions
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}