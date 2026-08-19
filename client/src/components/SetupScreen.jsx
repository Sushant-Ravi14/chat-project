import { useState } from 'react';

export default function SetupScreen({ networkId, onJoin }) {
  const [username, setUsername] = useState('');
  const [roomKey, setRoomKey] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (username && roomKey) {
      onJoin(username, roomKey);
    }
  };

  return (
    <div className="absolute top-0 left-0 w-full h-full bg-[#121212] flex flex-col justify-center items-center z-50">
      <h1 className="text-accent text-4xl font-bold mb-2">
        LAN Chat
      </h1>
      
      <p className="font-mono mb-8 text-sm" style={{ color: networkId === 'local-net' ? '#ff9800' : '#00e676' }}>
        {networkId ? `Network ID: ${networkId}` : 'Detecting Network...'}
      </p>

      <form onSubmit={handleSubmit} className="flex flex-col items-center gap-4 w-full max-w-xs">
        <input
          type="text"
          placeholder="Username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          className="bg-chat-bg border border-gray-800 p-4 text-white rounded-xl w-full outline-none focus:border-accent transition-colors"
          required
        />
        <input
          type="password"
          placeholder="Room Name (Secret)"
          value={roomKey}
          onChange={(e) => setRoomKey(e.target.value)}
          className="bg-chat-bg border border-gray-800 p-4 text-white rounded-xl w-full outline-none focus:border-accent transition-colors"
          required
        />
        <button 
          type="submit"
          disabled={!networkId}
          className="bg-accent text-black font-bold py-3 px-8 rounded-full hover:bg-green-400 transition-colors disabled:opacity-50 mt-4"
        >
          Join Securely
        </button>
      </form>
    </div>
  );
}
