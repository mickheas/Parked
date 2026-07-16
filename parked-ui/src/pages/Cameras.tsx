import { useState, useEffect, useRef } from 'react';
import { 
  Camera as CameraIcon, 
  Wifi, 
  WifiOff, 
  LogIn, 
  LogOut, 
  RefreshCw, 
  Terminal as TerminalIcon
} from 'lucide-react';
import { HubConnection, HubConnectionBuilder } from '@microsoft/signalr';
import { post, put } from '../lib/api';

const SEEDED_CAMERAS = [
  {
    id: 'c55efbe3-8ca1-4f36-a192-386df27dc684',
    name: 'Bole Entrance Gate Cam (Entrance)',
    apiKey: 'entry_cam_api_key_2026',
    type: 'gate'
  },
  {
    id: 'e6ad9d08-cdbf-4a9f-b7a4-ef9c424075f1',
    name: 'Bole Space A-1 Cam (Space A-1 Detector)',
    apiKey: 'exit_cam_api_key_2026',
    type: 'space'
  }
];

interface LogEntry {
  time: string;
  type: 'client' | 'server' | 'success' | 'error' | 'warning' | 'info';
  message: string;
}

export default function Cameras() {
  const [selectedCam, setSelectedCam] = useState(SEEDED_CAMERAS[0]);
  const [connection, setConnection] = useState<HubConnection | null>(null);
  const [connectionStatus, setConnectionStatus] = useState<'Disconnected' | 'Connecting' | 'Connected'>('Disconnected');
  const [plate, setPlate] = useState('2|AA|B01243');
  const [method, setMethod] = useState<'POST' | 'PUT' | 'WEBSOCKET'>('POST');
  const [useIdempotency, setUseIdempotency] = useState(true);
  const [idempotencyKey, setIdempotencyKey] = useState(crypto.randomUUID());
  
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [heartbeatsActive, setHeartbeatsActive] = useState(false);
  const [loading, setLoading] = useState(false);

  const consoleEndRef = useRef<HTMLDivElement>(null);
  const heartbeatTimerRef = useRef<any>(null);

  const API_BASE = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1' 
    ? 'http://localhost:5095' 
    : '';

  const addLog = (type: LogEntry['type'], message: string) => {
    const time = new Date().toLocaleTimeString();
    setLogs(prev => [...prev, { time, type, message }]);
  };

  useEffect(() => {
    consoleEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  // Handle auto heartbeats
  useEffect(() => {
    if (connectionStatus === 'Connected' && heartbeatsActive) {
      addLog('info', `Auto-heartbeats started. Intervall: 10s`);
      heartbeatTimerRef.current = setInterval(async () => {
        if (!connection) return;
        try {
          addLog('client', `Sending heartbeat for camera ${selectedCam.name}...`);
          await connection.invoke('SendHeartbeat', selectedCam.id, 'v1.0.8-react');
          addLog('server', `Heartbeat acknowledged by Hub.`);
        } catch (err: any) {
          addLog('error', `Heartbeat failed: ${err.message}`);
        }
      }, 10000);
    } else {
      if (heartbeatTimerRef.current) {
        clearInterval(heartbeatTimerRef.current);
        heartbeatTimerRef.current = null;
        addLog('info', 'Auto-heartbeats stopped.');
      }
    }

    return () => {
      if (heartbeatTimerRef.current) {
        clearInterval(heartbeatTimerRef.current);
      }
    };
  }, [connectionStatus, heartbeatsActive, selectedCam, connection]);

  const handleConnect = async () => {
    setConnectionStatus('Connecting');
    addLog('client', `Connecting to SignalR CameraHub at ${API_BASE}/hubs/camera...`);

    const newConnection = new HubConnectionBuilder()
      .withUrl(`${API_BASE}/hubs/camera`)
      .withAutomaticReconnect()
      .build();

    // Setup listeners
    newConnection.on('ReceiveConfiguration', (camId: string, configJson: string) => {
      addLog('server', `Received config for Camera ${camId}: ${configJson}`);
    });

    newConnection.on('ReceiveHeartbeatAck', (camId: string) => {
      addLog('server', `Hub acknowledged heartbeat for Camera ${camId}`);
    });

    try {
      await newConnection.start();
      setConnection(newConnection);
      setConnectionStatus('Connected');
      addLog('success', `WebSocket connected successfully. Connection ID: ${newConnection.connectionId}`);
      
      // Register camera on hub
      addLog('client', `Registering camera ${selectedCam.id} on WebSocket hub...`);
      await newConnection.invoke('RegisterCamera', selectedCam.id, selectedCam.apiKey);
      addLog('success', `Camera registration complete.`);
    } catch (err: any) {
      setConnectionStatus('Disconnected');
      addLog('error', `WebSocket connection failed: ${err.message}`);
    }
  };

  const handleDisconnect = async () => {
    if (connection) {
      addLog('client', `Disconnecting WebSocket...`);
      await connection.stop();
      setConnection(null);
      setConnectionStatus('Disconnected');
      setHeartbeatsActive(false);
      addLog('info', `WebSocket disconnected.`);
    }
  };

  const handleTriggerDetection = async (isEntry: boolean) => {
    setLoading(true);
    const actionType = isEntry ? 'ENTRY' : 'EXIT';
    addLog('client', `Simulating vehicle ${actionType} for Plate: ${plate.toUpperCase()}`);

    try {
      const headers: Record<string, string> = {};
      if (useIdempotency) {
        headers['Idempotency-Key'] = idempotencyKey;
        addLog('info', `Request carrying Idempotency-Key: ${idempotencyKey}`);
      }

      let res: any;

      if (method === 'POST') {
        const path = isEntry ? `/api/cameras/${selectedCam.id}/detect` : `/api/cameras/${selectedCam.id}/depart`;
        addLog('client', `HTTP POST to ${path}`);
        res = await post(path, {
          imagePayload: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', // mock 1x1 pixel image
          imageFormat: 'base64',
          capturedAtUtc: new Date().toISOString(),
          correlationId: idempotencyKey
        });
      } else if (method === 'PUT') {
        const path = `/api/detections/${idempotencyKey}`;
        addLog('client', `Resource-oriented HTTP PUT to ${path}`);
        res = await put(path, {
          cameraId: selectedCam.id,
          plate: plate.toUpperCase(),
          timestamp: new Date().toISOString(),
          type: actionType
        });
      } else {
        // Websocket simulation
        if (connectionStatus !== 'Connected' || !connection) {
          throw new Error('SignalR is disconnected. Please connect WebSocket first.');
        }
        addLog('client', `Invoking SendDetection via SignalR...`);
        // SignalR simulation on Hub
        await connection.invoke(isEntry ? 'ReportDetection' : 'ReportDeparture', selectedCam.id, plate.toUpperCase());
        addLog('success', `WebSocket event dispatched successfully.`);
        setLoading(false);
        return;
      }

      addLog('success', `Success: Plate=${res.licensePlate}, Confidence=${(res.confidence * 100).toFixed(0)}%`);
    } catch (err: any) {
      addLog('error', `Trigger failed: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const regenerateIdempotencyKey = () => {
    const key = crypto.randomUUID();
    setIdempotencyKey(key);
    addLog('info', `New Idempotency-Key generated: ${key}`);
  };

  const clearConsole = () => setLogs([]);

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h2 className="text-xl font-bold tracking-tight">CCTV Camera Simulator</h2>
        <p className="text-xs text-muted-foreground">Simulate CCTV LPR event feeds, WebSocket signal connections, and test idempotency gates.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Simulator Controls */}
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-card/40 border border-border p-6 rounded-2xl backdrop-blur-md space-y-4">
            <h3 className="font-bold text-sm uppercase tracking-wider text-muted-foreground flex items-center gap-2">
              <CameraIcon size={16} />
              <span>Simulator Configuration</span>
            </h3>

            {/* Select Camera */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-muted-foreground">Simulated Camera Node</label>
              <select
                value={selectedCam.id}
                onChange={e => {
                  const cam = SEEDED_CAMERAS.find(c => c.id === e.target.value);
                  if (cam) setSelectedCam(cam);
                }}
                className="w-full px-3.5 py-2.5 rounded-lg border border-border bg-card/10 focus:border-foreground focus:ring-1 focus:ring-foreground outline-none text-xs transition-all"
              >
                {SEEDED_CAMERAS.map(cam => (
                  <option key={cam.id} value={cam.id}>{cam.name}</option>
                ))}
              </select>
            </div>

            {/* Select Protocol Method */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-muted-foreground">Detection Protocol</label>
              <div className="grid grid-cols-3 gap-2">
                {(['POST', 'PUT', 'WEBSOCKET'] as const).map(m => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMethod(m)}
                    className={`py-2 rounded-lg text-[10px] font-bold border transition-all ${
                      method === m 
                        ? 'border-foreground bg-foreground/5' 
                        : 'border-border bg-card/15 text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            {/* WebSocket Controls */}
            {method === 'WEBSOCKET' && (
              <div className="p-4 rounded-xl border border-border/80 bg-muted/20 space-y-3">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-semibold">SignalR Connection</span>
                  <span className={`inline-flex px-1.5 py-0.5 rounded text-[9px] font-bold ${
                    connectionStatus === 'Connected' ? 'bg-green-500/10 text-green-500' :
                    connectionStatus === 'Connecting' ? 'bg-yellow-500/10 text-yellow-500' : 'bg-red-500/10 text-red-500'
                  }`}>{connectionStatus}</span>
                </div>
                
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={handleConnect}
                    disabled={connectionStatus !== 'Disconnected'}
                    className="flex items-center justify-center gap-1.5 py-2 rounded-lg text-[10px] font-bold bg-foreground text-background hover:bg-foreground/95 disabled:opacity-50 transition-all"
                  >
                    <Wifi size={12} />
                    <span>Connect</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDisconnect}
                    disabled={connectionStatus !== 'Connected'}
                    className="flex items-center justify-center gap-1.5 py-2 rounded-lg text-[10px] font-bold border border-border hover:bg-muted/30 disabled:opacity-50 transition-all"
                  >
                    <WifiOff size={12} />
                    <span>Disconnect</span>
                  </button>
                </div>

                {connectionStatus === 'Connected' && (
                  <button
                    type="button"
                    onClick={() => setHeartbeatsActive(p => !p)}
                    className={`w-full py-1.5 rounded-lg text-[9px] font-bold border transition-all ${
                      heartbeatsActive 
                        ? 'bg-green-500/15 border-green-500/30 text-green-500 hover:bg-green-500/20' 
                        : 'border-border text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {heartbeatsActive ? 'Stop Auto Heartbeats' : 'Start Auto Heartbeats (10s)'}
                  </button>
                )}
              </div>
            )}

            {/* Idempotency key configuration */}
            {method !== 'WEBSOCKET' && (
              <div className="p-4 rounded-xl border border-border/80 bg-muted/20 space-y-3">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-semibold">Idempotency Layer</span>
                  <input
                    type="checkbox"
                    checked={useIdempotency}
                    onChange={e => setUseIdempotency(e.target.checked)}
                    className="rounded border-border text-foreground focus:ring-0"
                  />
                </div>

                {useIdempotency && (
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        readOnly
                        value={idempotencyKey}
                        className="flex-1 px-2.5 py-1.5 rounded border border-border bg-card/25 text-[10px] font-mono outline-none cursor-default truncate"
                      />
                      <button
                        type="button"
                        onClick={regenerateIdempotencyKey}
                        className="p-2 rounded border border-border bg-card hover:bg-muted transition-all"
                        title="Regenerate Key"
                      >
                        <RefreshCw size={12} />
                      </button>
                    </div>
                    <p className="text-[9px] text-muted-foreground leading-normal">Carrying this key blocks duplicate sessions. Trigger twice to verify backend rejects/replays the second attempt.</p>
                  </div>
                )}
              </div>
            )}

            {/* Simulate Plate */}
            <div className="space-y-1.5 pt-2 border-t border-border/60">
              <label className="text-xs font-semibold text-muted-foreground">Simulated Plate</label>
              <input
                type="text"
                required
                placeholder="2|AA|B01243"
                value={plate}
                onChange={e => setPlate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-border bg-card/10 focus:border-foreground focus:ring-1 focus:ring-foreground outline-none text-xs transition-all font-mono"
              />
            </div>

            {/* Action Buttons */}
            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                onClick={() => handleTriggerDetection(true)}
                disabled={loading}
                className="flex items-center justify-center gap-1.5 py-3 rounded-lg text-xs font-bold bg-foreground text-background hover:bg-foreground/90 disabled:opacity-50 transition-all shadow-lg"
              >
                <LogIn size={14} />
                <span>Simulate Entry</span>
              </button>
              <button
                type="button"
                onClick={() => handleTriggerDetection(false)}
                disabled={loading}
                className="flex items-center justify-center gap-1.5 py-3 rounded-lg text-xs font-bold border border-border hover:bg-muted/40 disabled:opacity-50 transition-all"
              >
                <LogOut size={14} />
                <span>Simulate Exit</span>
              </button>
            </div>
          </div>
        </div>

        {/* Live Event Stream / Console log */}
        <div className="lg:col-span-2 flex flex-col bg-card/35 border border-border rounded-2xl h-[550px] overflow-hidden backdrop-blur-md">
          {/* Console Header */}
          <div className="h-12 border-b border-border px-6 flex items-center justify-between shrink-0 bg-card/60">
            <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
              <TerminalIcon size={14} />
              <span>Camera Output Logs</span>
            </span>
            <button
              onClick={clearConsole}
              className="text-[10px] font-bold text-muted-foreground hover:text-foreground"
            >
              Clear Console
            </button>
          </div>

          {/* Console Stream */}
          <div className="flex-1 p-6 overflow-y-auto font-mono text-[11px] leading-relaxed space-y-2 select-text bg-black/20">
            {logs.length > 0 ? (
              logs.map((log, index) => {
                let colorClass = '';
                if (log.type === 'client') colorClass = 'text-blue-400';
                else if (log.type === 'server') colorClass = 'text-purple-400';
                else if (log.type === 'success') colorClass = 'text-green-400';
                else if (log.type === 'error') colorClass = 'text-red-400 font-semibold';
                else if (log.type === 'warning') colorClass = 'text-yellow-400';
                else colorClass = 'text-muted-foreground';

                return (
                  <div key={index} className="flex gap-2">
                    <span className="text-muted-foreground shrink-0">[{log.time}]</span>
                    <span className={colorClass}>{log.message}</span>
                  </div>
                );
              })
            ) : (
              <div className="h-full flex items-center justify-center text-muted-foreground">
                Simulator console idle. Select method and trigger detection events.
              </div>
            )}
            <div ref={consoleEndRef} />
          </div>
        </div>
      </div>
    </div>
  );
}
