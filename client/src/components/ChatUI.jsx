import { useState, useEffect, useRef } from 'react';
import { encryptMessage, decryptMessage } from '../utils/crypto';
import { v4 as uuidv4 } from 'uuid';
import { Image as ImageIcon, Mic, Send, Trash2 } from 'lucide-react';

export default function ChatUI({ socket, chatState, onLeave }) {
  const [messages, setMessages] = useState([]);
  const [inputValue, setInputValue] = useState('');
  const [typingUser, setTypingUser] = useState(null);
  const [isRecording, setIsRecording] = useState(false);
  
  const messagesEndRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const notifyAudioRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  useEffect(() => {
    notifyAudioRef.current = new Audio('https://assets.mixkit.co/active_storage/sfx/2354/2354-preview.mp3');

    const handleSystemMessage = (data) => {
      setMessages(prev => [...prev, { id: uuidv4(), type: 'system', content: data.text }]);
    };

    const handleChatMessage = (data) => {
      const decrypted = decryptMessage(data.content, chatState.roomKey);
      if (decrypted !== null) {
        setMessages(prev => [...prev, { ...data, decryptedContent: decrypted, isOwn: false }]);
        notifyAudioRef.current?.play().catch(() => {});
      }
    };

    const handleDeleteMessage = (id) => {
      setMessages(prev => prev.filter(m => m.id !== id));
    };

    const handleTyping = (data) => {
      setTypingUser(data.user);
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = setTimeout(() => setTypingUser(null), 1000);
    };

    socket.on('system_message', handleSystemMessage);
    socket.on('chat_message', handleChatMessage);
    socket.on('delete_message', handleDeleteMessage);
    socket.on('typing', handleTyping);

    return () => {
      socket.off('system_message', handleSystemMessage);
      socket.off('chat_message', handleChatMessage);
      socket.off('delete_message', handleDeleteMessage);
      socket.off('typing', handleTyping);
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    };
  }, [socket, chatState.roomKey]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendPayload = (content, type) => {
    const encrypted = encryptMessage(content, chatState.roomKey);
    const id = uuidv4();
    const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    
    const data = {
      id,
      room: chatState.roomId,
      user: chatState.username,
      content: encrypted,
      type,
      timestamp
    };

    socket.emit('chat_message', data);
    setMessages(prev => [...prev, { ...data, decryptedContent: content, isOwn: true }]);
  };

  const handleSendText = (e) => {
    e?.preventDefault();
    if (inputValue.trim()) {
      sendPayload(inputValue.trim(), 'text');
      setInputValue('');
    }
  };

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (file && file.size < 5000000) {
      const reader = new FileReader();
      reader.onload = (ev) => sendPayload(ev.target.result, 'image');
      reader.readAsDataURL(file);
    } else if (file) {
      alert("Image too large (Max 5MB)");
    }
    e.target.value = ''; // Reset
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaRecorderRef.current = new MediaRecorder(stream);
      audioChunksRef.current = [];
      setIsRecording(true);

      mediaRecorderRef.current.ondataavailable = e => audioChunksRef.current.push(e.data);
      mediaRecorderRef.current.onstop = () => {
        setIsRecording(false);
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const reader = new FileReader();
        reader.readAsDataURL(audioBlob);
        reader.onloadend = () => sendPayload(reader.result, 'audio');
        
        // Stop all tracks to release mic
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorderRef.current.start();
    } catch (err) {
      alert("Microphone access denied. Ensure you are using HTTPS or localhost.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
  };

  const handleDelete = (id) => {
    if (window.confirm("Delete this message for everyone?")) {
      socket.emit('delete_message', { room: chatState.roomId, id });
      setMessages(prev => prev.filter(m => m.id !== id));
    }
  };

  return (
    <div className="flex flex-col h-full bg-[#121212]">
      {/* Header */}
      <header className="flex justify-between items-center p-4 bg-[#1e1e1e]/95 border-b border-gray-800">
        <div className="flex flex-col">
          <span className="font-bold">{chatState.username}</span>
          <span className="text-xs text-gray-400">Room: {chatState.roomKey}</span>
        </div>
        <button onClick={onLeave} className="bg-red-500 text-white px-4 py-1.5 rounded-full text-sm font-semibold hover:bg-red-600 transition-colors">
          Leave
        </button>
      </header>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-4">
        {messages.map((msg) => {
          if (msg.type === 'system') {
            return (
              <div key={msg.id} className="text-center text-xs text-gray-500 my-2">
                {msg.content}
              </div>
            );
          }

          return (
            <div key={msg.id} className={`max-w-[85%] p-3 rounded-2xl relative break-words animate-popIn ${msg.isOwn ? 'self-end bg-accent text-black rounded-br-sm' : 'self-start bg-incoming text-white rounded-bl-sm'}`}>
              <span className="block text-[0.7rem] opacity-70 mb-1">
                {msg.user} • {msg.timestamp}
              </span>
              
              {msg.type === 'text' && <span>{msg.decryptedContent}</span>}
              {msg.type === 'image' && <img src={msg.decryptedContent} alt="Chat Media" className="max-w-full rounded-lg mt-1 cursor-pointer" onClick={() => window.open(msg.decryptedContent)} />}
              {msg.type === 'audio' && <audio controls src={msg.decryptedContent} className="h-9 max-w-[200px] mt-1" />}

              {msg.isOwn && (
                <button onClick={() => handleDelete(msg.id)} className="absolute -top-2 -right-2 bg-red-500 text-white w-5 h-5 rounded-full flex items-center justify-center shadow-md hover:bg-red-600">
                  <Trash2 size={12} />
                </button>
              )}
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>

      {/* Typing Indicator */}
      <div className={`h-5 px-5 text-xs text-gray-500 transition-opacity ${typingUser ? 'opacity-100' : 'opacity-0'}`}>
        {typingUser ? `${typingUser} is typing...` : ' '}
      </div>

      {/* Input Area */}
      <div className="p-3 bg-chat-bg flex items-center gap-2">
        <input type="file" id="img-upload" hidden accept="image/*" onChange={handleImageUpload} />
        <button onClick={() => document.getElementById('img-upload').click()} className="text-accent p-2 hover:bg-white/5 rounded-full transition-colors">
          <ImageIcon size={20} />
        </button>

        <button 
          onMouseDown={startRecording} onMouseUp={stopRecording} onMouseLeave={stopRecording}
          onTouchStart={startRecording} onTouchEnd={stopRecording}
          className={`p-2 rounded-full transition-colors ${isRecording ? 'text-red-500 animate-recording' : 'text-accent hover:bg-white/5'}`}
        >
          <Mic size={20} />
        </button>

        <form onSubmit={handleSendText} className="flex-1 flex items-center bg-[#121212] rounded-full px-4 overflow-hidden">
          <input
            type="text"
            placeholder="Message..."
            value={inputValue}
            onChange={(e) => {
              setInputValue(e.target.value);
              socket.emit('typing', { room: chatState.roomId, user: chatState.username });
            }}
            className="flex-1 bg-transparent border-none py-3 outline-none text-white text-sm"
            autoComplete="off"
          />
          <button type="submit" disabled={!inputValue.trim()} className="text-accent p-2 disabled:opacity-50">
            <Send size={18} />
          </button>
        </form>
      </div>
    </div>
  );
}
