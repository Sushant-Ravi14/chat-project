import { useState, useEffect } from 'react';
import SetupScreen from './components/SetupScreen';
import ChatUI from './components/ChatUI';
import { io } from 'socket.io-client';

// Connect to the same host that serves the page
const socket = io('/', { autoConnect: false });

function App() {
  const [networkId, setNetworkId] = useState(null);
  const [chatState, setChatState] = useState({
    joined: false,
    username: '',
    roomKey: '',
    roomId: ''
  });

  useEffect(() => {
    // Attempt to fetch public IP subnet
    fetch('https://api.ipify.org?format=json')
      .then(res => res.json())
      .then(data => {
        const parts = data.ip.split('.');
        parts.pop(); // Remove last octet
        setNetworkId(`${parts.join('.')}.x`);
      })
      .catch(() => {
        // Fallback for offline/LAN setups
        setNetworkId('local-net');
      });
  }, []);

  const handleJoin = (username, roomKey) => {
    if (!username.trim() || !roomKey.trim()) return;
    
    // Construct Room ID based on subnet fallback
    const subnetPrefix = networkId === 'local-net' ? 'local' : networkId.replace('.x', '');
    const roomId = `${subnetPrefix}-${roomKey.trim()}`;

    setChatState({
      joined: true,
      username: username.trim() || 'Anon',
      roomKey: roomKey.trim(),
      roomId
    });

    socket.connect();
    socket.emit('join_room', { 
      username: username.trim() || 'Anon', 
      room: roomId 
    });
  };

  const handleLeave = () => {
    socket.disconnect();
    setChatState({ joined: false, username: '', roomKey: '', roomId: '' });
  };

  return (
    <div className="w-full h-full">
      {!chatState.joined ? (
        <SetupScreen networkId={networkId} onJoin={handleJoin} />
      ) : (
        <ChatUI 
          socket={socket} 
          chatState={chatState} 
          onLeave={handleLeave} 
        />
      )}
    </div>
  );
}

export default App;
