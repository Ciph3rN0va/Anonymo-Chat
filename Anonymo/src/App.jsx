import React, { useState, useEffect, useRef } from 'react';
import { initializeApp } from 'firebase/app';
import { 
  getFirestore, 
  collection, 
  doc,
  setDoc,
  getDoc,
  addDoc, 
  query, 
  orderBy, 
  onSnapshot, 
  serverTimestamp, 
  limit 
} from 'firebase/firestore';
import { 
  getAuth, 
  signInAnonymously, 
  onAuthStateChanged,
  signInWithCustomToken
} from 'firebase/auth';
import { 
  Send, 
  Hash, 
  Menu, 
  X, 
  Settings,
  Palette,
  Check,
  Ghost,
  Sparkles
} from 'lucide-react';

// --- Firebase Config Handling ---
// Use environment variables in Vite
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID
};

// Initialize
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// Use a static App ID for the public room or one from env
const APP_ID = 'anonymo-chat-v2';

const CHANNELS = ['General', 'Lounge', 'Dev-Talk', 'The-Void'];

const THEMES = {
  midnight: {
    id: 'midnight',
    name: 'Midnight Blue',
    bg: 'bg-slate-950',
    sidebar: 'bg-slate-900',
    accent: 'bg-blue-600',
    accentHover: 'hover:bg-blue-500',
    text: 'text-blue-400',
    border: 'border-slate-800',
    messageMe: 'bg-blue-600',
    messageOther: 'bg-[#1a1a1a]'
  },
  emerald: {
    id: 'emerald',
    name: 'Emerald Green',
    bg: 'bg-[#050805]',
    sidebar: 'bg-[#0a120a]',
    accent: 'bg-emerald-600',
    accentHover: 'hover:bg-emerald-500',
    text: 'text-emerald-400',
    border: 'border-emerald-900/30',
    messageMe: 'bg-emerald-600',
    messageOther: 'bg-[#0a120a]'
  },
  sunset: {
    id: 'sunset',
    name: 'Sunset Vapor',
    bg: 'bg-[#0f0a0a]',
    sidebar: 'bg-[#1a0f0f]',
    accent: 'bg-rose-600',
    accentHover: 'hover:bg-rose-500',
    text: 'text-rose-400',
    border: 'border-rose-900/30',
    messageMe: 'bg-rose-600',
    messageOther: 'bg-[#1a0f0f]'
  },
  cyberpunk: {
    id: 'cyberpunk',
    name: 'Neon Cyber',
    bg: 'bg-black',
    sidebar: 'bg-neutral-900',
    accent: 'bg-fuchsia-600',
    accentHover: 'hover:bg-fuchsia-500',
    text: 'text-fuchsia-400',
    border: 'border-fuchsia-900/40',
    messageMe: 'bg-fuchsia-600',
    messageOther: 'bg-neutral-900'
  }
};

export default function App() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState({
    username: '',
    bio: 'A mysterious traveler in the digital void...',
    avatarStyle: 'bottts',
    theme: 'midnight'
  });
  
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [activeChannel, setActiveChannel] = useState('General');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isInitialSetup, setIsInitialSetup] = useState(true);
  
  const scrollRef = useRef(null);
  const theme = THEMES[profile.theme] || THEMES.midnight;

  // --- Auth & Profile Loading ---
  useEffect(() => {
    const initAuth = async () => {
      try {
        await signInAnonymously(auth);
      } catch (e) { console.error("Auth error:", e); }
    };
    initAuth();

    return onAuthStateChanged(auth, async (u) => {
      if (u) {
        setUser(u);
        try {
            const profileRef = doc(db, 'artifacts', APP_ID, 'users', u.uid, 'settings', 'profile');
            const snap = await getDoc(profileRef);
            if (snap.exists()) {
                setProfile(snap.data());
                setIsInitialSetup(false);
            } else {
                setIsInitialSetup(true);
            }
        } catch(e) {
            console.error("Profile load error", e);
        }
      }
    });
  }, []);

  // --- Real-time Messages Sync ---
  useEffect(() => {
    if (!user) return;
    
    const q = query(
      collection(db, 'artifacts', APP_ID, 'public', 'data', `messages_${activeChannel}`),
      orderBy('createdAt', 'asc'),
      limit(50)
    );
    
    return onSnapshot(q, (snapshot) => {
      setMessages(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      setTimeout(() => scrollRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
    }, (err) => console.error("Firestore sync error:", err));
  }, [user, activeChannel]);

  const saveProfile = async (e) => {
    if(e) e.preventDefault();
    if (!user || !profile.username.trim()) return;
    
    try {
        await setDoc(doc(db, 'artifacts', APP_ID, 'users', user.uid, 'settings', 'profile'), profile);
        setIsInitialSetup(false);
        setIsProfileOpen(false);
    } catch(e) {
        console.error("Error saving profile:", e);
    }
  };

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !user) return;
    
    try {
        await addDoc(collection(db, 'artifacts', APP_ID, 'public', 'data', `messages_${activeChannel}`), {
        text: newMessage,
        createdAt: serverTimestamp(),
        uid: user.uid,
        username: profile.username || 'Ghost',
        bio: profile.bio,
        avatar: `https://api.dicebear.com/7.x/${profile.avatarStyle}/svg?seed=${user.uid}`
        });
        setNewMessage('');
        setTimeout(() => scrollRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
    } catch(e) {
        console.error("Send failed", e);
    }
  };

  if (!user) return (
    <div className="h-screen bg-black flex items-center justify-center text-white font-mono">
      <div className="flex flex-col items-center gap-4">
        <div className="w-12 h-12 border-4 border-t-blue-500 border-white/10 rounded-full animate-spin"></div>
        <p className="tracking-widest animate-pulse">ESTABLISHING CONNECTION...</p>
      </div>
    </div>
  );

  // Initial Onboarding Screen
  if (isInitialSetup) {
    return (
      <div className={`h-screen ${theme.bg} flex items-center justify-center p-4 transition-colors duration-700`}>
        <div className={`${theme.sidebar} p-8 rounded-[2.5rem] w-full max-w-md border ${theme.border} shadow-2xl relative overflow-hidden`}>
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-blue-500 to-transparent opacity-50"></div>
          
          <div className="flex flex-col items-center mb-8">
            <div className={`${theme.accent} p-4 rounded-3xl mb-4 shadow-xl shadow-blue-500/20`}>
              <Ghost size={42} className="text-white" />
            </div>
            <h1 className="text-3xl font-black text-white tracking-tighter">ANONYMO</h1>
            <p className="text-slate-500 text-sm mt-1">Configure your digital ghost</p>
          </div>
          
          <div className="space-y-5">
            <div>
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-1 mb-2 block">Identity Name</label>
              <input 
                className="w-full bg-black/40 border border-white/5 rounded-2xl px-5 py-4 text-white focus:ring-2 focus:ring-blue-500/50 outline-none transition-all"
                placeholder="How shall we call you?"
                value={profile.username}
                onChange={e => setProfile({...profile, username: e.target.value})}
              />
            </div>
            
            <div>
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-1 mb-3 block">Avatar Manifestation</label>
              <div className="grid grid-cols-4 gap-3">
                {['bottts', 'adventurer', 'avataaars', 'pixel-art'].map(s => (
                  <button 
                    key={s}
                    onClick={() => setProfile({...profile, avatarStyle: s})}
                    className={`p-1 rounded-xl border-2 transition-all hover:scale-105 active:scale-95 ${profile.avatarStyle === s ? 'border-blue-500 bg-blue-500/10' : 'border-transparent bg-white/5'}`}
                  >
                    <img src={`https://api.dicebear.com/7.x/${s}/svg?seed=${user.uid}`} className="w-full h-full rounded-lg" alt={s} />
                  </button>
                ))}
              </div>
            </div>

            <button 
              onClick={saveProfile}
              disabled={!profile.username.trim()}
              className={`w-full ${theme.accent} ${theme.accentHover} py-4 rounded-2xl font-black text-white active:scale-[0.98] transition-all shadow-lg shadow-blue-900/20 mt-4 disabled:opacity-50`}
            >
              Enter The Network
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`flex h-screen ${theme.bg} text-slate-100 transition-colors duration-500 font-sans overflow-hidden`}>
      
      {/* Mobile Sidebar Overlay */}
      {isSidebarOpen && (
        <div 
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-30 lg:hidden"
            onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Navigation Sidebar */}
      <aside className={`fixed inset-y-0 left-0 z-40 w-72 ${theme.sidebar} border-r ${theme.border} transform lg:translate-x-0 transition-transform duration-300 ease-out ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex flex-col h-full">
          <div className="p-8">
            <div className="flex items-center gap-3">
               <div className={`${theme.accent} p-2 rounded-xl shadow-lg`}><Ghost size={24} className="text-white"/></div>
               <span className="font-black text-2xl tracking-tighter italic">ANONYMO</span>
            </div>
          </div>
          
          <nav className="flex-1 px-4 space-y-1.5 overflow-y-auto custom-scrollbar">
            <p className="px-4 text-[10px] font-black text-slate-600 uppercase tracking-[0.2em] mb-4">Frequency Channels</p>
            {CHANNELS.map(c => (
              <button 
                key={c}
                onClick={() => { setActiveChannel(c); setIsSidebarOpen(false); }}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl transition-all font-bold ${activeChannel === c ? `${theme.accent} text-white shadow-lg shadow-black/20` : 'hover:bg-white/5 text-slate-500 hover:text-slate-300'}`}
              >
                <Hash size={18} strokeWidth={activeChannel === c ? 3 : 2} /> {c}
              </button>
            ))}
          </nav>

          <div className="p-6 bg-black/20 backdrop-blur-md border-t border-white/5">
            <button 
              onClick={() => setIsProfileOpen(true)}
              className={`w-full flex items-center gap-3 p-3 rounded-2xl border ${theme.border} hover:bg-white/5 transition-all group active:scale-95`}
            >
              <img src={`https://api.dicebear.com/7.x/${profile.avatarStyle}/svg?seed=${user.uid}`} className="w-12 h-12 rounded-xl bg-black/40 shadow-inner" alt="me" />
              <div className="text-left overflow-hidden flex-1">
                <p className="text-sm font-black truncate leading-tight">{profile.username || 'Ghost'}</p>
                <p className="text-[10px] text-slate-500 flex items-center gap-1 font-bold mt-1 uppercase tracking-wider"><Settings size={10}/> Customize</p>
              </div>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Chat Core */}
      <main className="flex-1 flex flex-col min-w-0 lg:pl-72 relative">
        <header className={`h-20 flex items-center justify-between px-6 border-b ${theme.border} bg-white/[0.02] backdrop-blur-xl sticky top-0 z-20`}>
          <div className="flex items-center gap-4">
            <button onClick={() => setIsSidebarOpen(true)} className="lg:hidden p-2.5 bg-white/5 rounded-xl text-slate-400 hover:text-white transition-colors"><Menu/></button>
            <div className="flex items-center gap-2">
              <Hash className={`${theme.text}`} size={24} />
              <div>
                <h2 className="font-black text-xl tracking-tight">{activeChannel}</h2>
                <div className="flex items-center gap-1.5">
                   <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                   <span className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Network Secure</span>
                </div>
              </div>
            </div>
          </div>
          <div className="hidden md:flex items-center gap-2 px-3 py-1.5 bg-white/5 rounded-full border border-white/5">
            <Sparkles size={14} className="text-amber-400"/>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">V2.0 Core</span>
          </div>
        </header>

        {/* Message List */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar scroll-smooth">
          {messages.length === 0 && (
            <div className="h-full flex flex-col items-center justify-center opacity-30 select-none">
               <Ghost size={64} className="mb-4" />
               <p className="font-mono text-sm tracking-widest uppercase">The frequency is silent...</p>
            </div>
          )}
          
          {messages.map((m, i) => {
            const isMe = m.uid === user.uid;
            return (
              <div key={m.id || i} className={`flex gap-4 group ${isMe ? 'flex-row-reverse' : ''} animate-in fade-in slide-in-from-bottom-2 duration-500`}>
                {/* Profile Pic with Hover Bio */}
                <div className="relative group/avatar shrink-0">
                  <img src={m.avatar} className="w-10 h-10 rounded-[12px] bg-white/5 border border-white/10 shadow-lg object-cover" alt="user" />
                  
                  {/* Persona Tooltip */}
                  <div className={`absolute bottom-[calc(100%+8px)] ${isMe ? 'right-0' : 'left-0'} opacity-0 group-hover/avatar:opacity-100 transition-all duration-300 scale-90 group-hover/avatar:scale-100 z-50 w-56 pointer-events-none`}>
                    <div className="bg-slate-900/95 backdrop-blur-xl border border-white/10 p-4 rounded-2xl shadow-2xl overflow-hidden relative">
                      <div className={`absolute top-0 left-0 w-full h-0.5 ${theme.accent}`}></div>
                      <p className={`font-black text-xs mb-2 tracking-tighter ${theme.text} uppercase`}>{m.username}</p>
                      <p className="text-slate-300 text-[11px] leading-relaxed italic line-clamp-4">"{m.bio || 'Silence is my description...'}"</p>
                    </div>
                  </div>
                </div>

                <div className={`flex flex-col max-w-[85%] sm:max-w-[70%] ${isMe ? 'items-end' : 'items-start'}`}>
                  <div className={`flex items-center gap-2 mb-1 px-1 opacity-60 group-hover:opacity-100 transition-opacity`}>
                    {!isMe && <span className={`text-[11px] font-bold ${theme.text} tracking-wide`}>{m.username}</span>}
                    <span className="text-[9px] text-slate-500 font-mono">
                         {m.createdAt?.seconds ? new Date(m.createdAt.seconds * 1000).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : '...'}
                    </span>
                  </div>
                  <div className={`px-4 py-2.5 rounded-2xl text-[14px] leading-relaxed shadow-sm max-w-full break-words relative ${
                    isMe 
                      ? `${theme.messageMe} text-white rounded-tr-sm shadow-lg shadow-black/10` 
                      : `${theme.messageOther} border border-white/5 text-slate-200 rounded-tl-sm`
                  }`}>
                    {m.text}
                  </div>
                </div>
              </div>
            );
          })}
          <div ref={scrollRef} />
        </div>

        {/* Input Area */}
        <div className={`p-4 ${theme.bg} border-t ${theme.border} relative z-20`}>
          <form onSubmit={sendMessage} className="max-w-4xl mx-auto relative flex items-center gap-3">
             <div className="relative flex-1 group">
                <input
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    placeholder={`Message #${activeChannel}...`}
                    className={`w-full bg-white/5 border border-white/10 rounded-2xl pl-5 pr-12 py-3.5 text-slate-200 focus:outline-none focus:border-white/20 focus:ring-1 focus:ring-white/10 transition-all placeholder:text-slate-600 focus:bg-white/[0.07]`}
                />
                <button 
                    disabled={!newMessage.trim()}
                    type="submit"
                    className={`absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded-xl transition-all duration-300 ${
                        newMessage.trim() 
                        ? `${theme.accent} text-white shadow-lg` 
                        : 'text-slate-600 hover:bg-white/5'
                    }`}
                >
                    <Send size={18} strokeWidth={2.5} />
                </button>
             </div>
          </form>
        </div>
      </main>

      {/* Settings Modal */}
      {isProfileOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
            <div className={`${theme.sidebar} w-full max-w-lg rounded-3xl border ${theme.border} shadow-2xl flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-200`}>
                <div className="p-6 border-b border-white/5 flex justify-between items-center bg-white/[0.02]">
                    <h3 className="font-black text-xl tracking-tight text-white flex items-center gap-2">
                        <Settings size={20} className={theme.text}/> Identity Settings
                    </h3>
                    <button onClick={() => setIsProfileOpen(false)} className="p-2 hover:bg-white/10 rounded-full transition-colors"><X size={20} className="text-slate-400"/></button>
                </div>
                
                <div className="p-6 overflow-y-auto custom-scrollbar space-y-8">
                    {/* Theme Selector */}
                    <div className="space-y-3">
                        <label className="text-[11px] font-bold text-slate-500 uppercase tracking-widest flex items-center gap-2">
                            <Palette size={12}/> Visual Interface
                        </label>
                        <div className="grid grid-cols-2 gap-3">
                            {Object.entries(THEMES).map(([key, t]) => (
                                <button
                                    key={key}
                                    onClick={() => setProfile({...profile, theme: key})}
                                    className={`relative p-3 rounded-xl border transition-all text-left group overflow-hidden ${
                                        profile.theme === key 
                                        ? `border-white/20 bg-white/5` 
                                        : 'border-transparent bg-black/20 hover:bg-white/5'
                                    }`}
                                >
                                    <div className={`absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity bg-gradient-to-r from-white/5 to-transparent`}></div>
                                    <div className="flex items-center gap-3 relative z-10">
                                        <div className={`w-8 h-8 rounded-full ${t.accent} shadow-lg flex items-center justify-center`}>
                                            {profile.theme === key && <Check size={14} className="text-white"/>}
                                        </div>
                                        <div>
                                            <p className={`text-xs font-bold ${profile.theme === key ? 'text-white' : 'text-slate-400'}`}>{t.name}</p>
                                        </div>
                                    </div>
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Profile Fields */}
                    <div className="space-y-4">
                         <div>
                            <label className="text-[11px] font-bold text-slate-500 uppercase tracking-widest mb-2 block">Display Name</label>
                            <input 
                                value={profile.username}
                                onChange={e => setProfile({...profile, username: e.target.value})}
                                className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:border-white/30 outline-none transition-all"
                            />
                        </div>
                        
                        <div>
                            <label className="text-[11px] font-bold text-slate-500 uppercase tracking-widest mb-2 block">Digital Bio</label>
                            <textarea 
                                value={profile.bio}
                                onChange={e => setProfile({...profile, bio: e.target.value})}
                                rows={3}
                                className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm text-slate-300 focus:border-white/30 outline-none transition-all resize-none"
                            />
                        </div>

                        <div>
                            <label className="text-[11px] font-bold text-slate-500 uppercase tracking-widest mb-3 block">Avatar Style</label>
                            <div className="grid grid-cols-4 gap-3">
                                {['bottts', 'adventurer', 'avataaars', 'pixel-art'].map(s => (
                                <button 
                                    key={s}
                                    onClick={() => setProfile({...profile, avatarStyle: s})}
                                    className={`p-1 rounded-xl border-2 transition-all hover:scale-105 active:scale-95 ${profile.avatarStyle === s ? `${theme.text} border-current bg-white/5` : 'border-transparent bg-black/20'}`}
                                >
                                    <img src={`https://api.dicebear.com/7.x/${s}/svg?seed=${user.uid}`} className="w-full h-full rounded-lg" alt={s} />
                                </button>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>

                <div className="p-6 border-t border-white/5 bg-black/20 flex gap-3">
                    <button 
                        onClick={saveProfile}
                        className={`flex-1 ${theme.accent} hover:opacity-90 py-3 rounded-xl font-bold text-white text-sm shadow-lg`}
                    >
                        Save Configuration
                    </button>
                </div>
            </div>
        </div>
      )}
    </div>
  );
}
