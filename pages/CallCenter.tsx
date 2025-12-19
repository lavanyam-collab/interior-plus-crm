import React, { useState, useEffect, useRef } from 'react';
import { Phone, PhoneOff, Mic, MicOff, User, Search, Delete, PhoneMissed, ArrowUpRight, ArrowDownLeft, Disc, Activity, Clock, FileAudio, Play, Pause, Smartphone, Lock } from 'lucide-react';
import { Lead, User as UserType, CallLog } from '../types';

interface CallCenterProps {
  leads: Lead[];
  currentUser: UserType;
  permissions?: Record<string, boolean>;
  callHistory: CallLog[];
  onAddCallLog: (log: CallLog) => void;
}

const CallCenter: React.FC<CallCenterProps> = ({ 
    leads, 
    currentUser,
    permissions = { make_calls: true, listen_recordings: true, view_all_history: true },
    callHistory,
    onAddCallLog
}) => {
  // State
  const [dialDisplay, setDialDisplay] = useState('');
  const [callStatus, setCallStatus] = useState<'idle' | 'active'>('idle');
  const [activeCallLead, setActiveCallLead] = useState<Lead | null>(null);
  const [callDuration, setCallDuration] = useState(0);
  const [activeTab, setActiveTab] = useState<'history' | 'contacts'>('history');
  const [searchTerm, setSearchTerm] = useState('');
  
  // Audio Recording State
  const [isRecording, setIsRecording] = useState(false);
  const [audioLevel, setAudioLevel] = useState(0);
  const [playingAudioId, setPlayingAudioId] = useState<string | null>(null);
  
  // Refs
  const timerRef = useRef<number | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
      stopAudioVisualization();
    };
  }, []);

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60).toString().padStart(2, '0');
    const secs = (seconds % 60).toString().padStart(2, '0');
    return `${mins}:${secs}`;
  };

  const handleDigitPress = (digit: string) => {
    if (callStatus === 'idle') {
      setDialDisplay(prev => prev + digit);
    }
  };

  const startAudioVisualization = async (stream: MediaStream) => {
    if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    
    const audioCtx = audioContextRef.current;
    if(audioCtx.state === 'suspended') {
        await audioCtx.resume();
    }

    const analyser = audioCtx.createAnalyser();
    analyser.fftSize = 256;
    const source = audioCtx.createMediaStreamSource(stream);
    source.connect(analyser);
    
    analyserRef.current = analyser;
    sourceRef.current = source;

    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);

    const updateLevel = () => {
        analyser.getByteFrequencyData(dataArray);
        let sum = 0;
        for(let i = 0; i < bufferLength; i++) {
            sum += dataArray[i];
        }
        const average = sum / bufferLength;
        setAudioLevel(average); // 0 to 255
        animationFrameRef.current = requestAnimationFrame(updateLevel);
    };

    updateLevel();
  };

  const stopAudioVisualization = () => {
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
      if (sourceRef.current) {
          sourceRef.current.disconnect();
          sourceRef.current = null;
      }
      setAudioLevel(0);
  };

  const initiateSmartCall = async (number: string, lead?: Lead) => {
    if (!permissions.make_calls) {
        alert("Permission Denied: You are not authorized to make outbound calls.");
        return;
    }
    if (!number) return;
    
    setDialDisplay(number);
    setActiveCallLead(lead || leads.find(l => l.phone.includes(number)) || null);
    
    // 1. Trigger System Phone Call
    const link = document.createElement('a');
    link.href = `tel:${number}`;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    // 2. Start In-App Session immediately
    setCallStatus('active');
    setCallDuration(0);
    
    // Start Timer
    timerRef.current = window.setInterval(() => {
        setCallDuration(prev => prev + 1);
    }, 1000);

    // 3. Start Recording (Agent Side)
    try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        
        // Start Visualization
        startAudioVisualization(stream);

        const mediaRecorder = new MediaRecorder(stream);
        mediaRecorderRef.current = mediaRecorder;
        audioChunksRef.current = [];

        mediaRecorder.ondataavailable = (event) => {
            if (event.data.size > 0) {
                audioChunksRef.current.push(event.data);
            }
        };

        mediaRecorder.start();
        setIsRecording(true);

    } catch (err) {
        console.error("Could not start recording:", err);
        alert("Microphone permission denied. Call will be tracked but not recorded.");
    }
  };

  const endSmartCall = () => {
    // 1. Stop Timer
    if (timerRef.current) clearInterval(timerRef.current);

    // 2. Stop Recording
    if (mediaRecorderRef.current && isRecording) {
        mediaRecorderRef.current.stop();
        mediaRecorderRef.current.onstop = () => {
            const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/mp3' });
            const audioUrl = URL.createObjectURL(audioBlob);
            saveCallLog(audioUrl, audioBlob);
            
            // Cleanup Media Stream
            mediaRecorderRef.current?.stream.getTracks().forEach(track => track.stop());
            stopAudioVisualization();
        };
    } else {
        saveCallLog();
    }
  };

  const saveCallLog = (recordingUrl?: string, recordingBlob?: Blob) => {
    const newLog: CallLog = {
      id: Date.now().toString(),
      name: activeCallLead ? activeCallLead.name : 'Unknown',
      number: dialDisplay,
      type: 'outbound',
      date: new Date().toISOString(),
      duration: formatDuration(callDuration),
      status: 'completed',
      recordingUrl: recordingUrl,
      recordingBlob: recordingBlob
    };
    
    onAddCallLog(newLog);
    
    // Reset State
    setCallStatus('idle');
    setCallDuration(0);
    setIsRecording(false);
    setActiveCallLead(null);
    setDialDisplay('');
  };

  const playRecording = (log: CallLog) => {
      if (playingAudioId === log.id) {
          audioPlayerRef.current?.pause();
          setPlayingAudioId(null);
      } else {
          if (audioPlayerRef.current) {
              audioPlayerRef.current.pause();
          }
          if (log.recordingUrl) {
            const audio = new Audio(log.recordingUrl);
            audio.onended = () => setPlayingAudioId(null);
            audio.play();
            audioPlayerRef.current = audio;
            setPlayingAudioId(log.id);
          }
      }
  };

  const filteredContacts = leads.filter(l => 
    l.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    l.phone.includes(searchTerm)
  );

  return (
    <div className="h-full flex flex-col md:flex-row bg-slate-50 overflow-hidden relative">
      
      {/* Left Panel: Dialer & Active Call */}
      <div className="flex-1 flex flex-col items-center justify-center p-4 overflow-y-auto min-h-0">
        <div className="bg-white rounded-2xl shadow-xl overflow-hidden flex flex-col w-full max-w-sm border border-slate-200 relative shrink-0 transition-all duration-300">
          
          {/* Status Bar */}
          <div className={`text-white p-3 flex justify-between items-center text-xs shrink-0 transition-colors duration-300 ${callStatus === 'active' ? 'bg-green-600' : 'bg-slate-900'}`}>
             <div className="flex items-center gap-2">
                <div className={`w-2 h-2 rounded-full ${callStatus === 'active' ? 'bg-white animate-pulse' : 'bg-slate-500'}`}></div>
                {callStatus === 'active' ? 'LIVE SESSION ACTIVE' : 'Smart Dialer Ready'}
             </div>
             {callStatus === 'active' && (
                 <div className="flex items-center gap-1 bg-green-700 px-2 py-0.5 rounded text-[10px] font-bold uppercase">
                     <Smartphone size={10} /> On Phone
                 </div>
             )}
          </div>

          {/* Active Call UI */}
          {callStatus === 'active' ? (
            <div className="flex-1 min-h-[450px] flex flex-col items-center justify-center p-8 bg-slate-800 text-white relative overflow-hidden">
               {/* Animated Background */}
               <div className="absolute inset-0 bg-slate-900">
                  <div className="absolute inset-0 opacity-20 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-green-500 via-slate-900 to-slate-900 animate-pulse"></div>
               </div>
               
               {/* Audio Visualizer Circle */}
               <div 
                className="absolute w-64 h-64 rounded-full border-2 border-green-500/30 flex items-center justify-center transition-all duration-75"
                style={{ transform: `scale(${1 + (audioLevel / 500)})` }}
               >
                   <div 
                    className="absolute w-48 h-48 rounded-full bg-green-500/10"
                    style={{ transform: `scale(${1 + (audioLevel / 300)})` }}
                   ></div>
               </div>

               <div className="z-10 flex flex-col items-center w-full">
                  <div className="w-24 h-24 rounded-full bg-slate-700 flex items-center justify-center mb-6 border-4 border-slate-600 shadow-2xl relative">
                     <User size={48} className="text-slate-400" />
                     {isRecording && (
                        <div className="absolute top-0 right-0 w-8 h-8 bg-red-500 border-4 border-slate-800 rounded-full flex items-center justify-center animate-pulse shadow-lg">
                            <Mic size={14} className="text-white" />
                        </div>
                     )}
                  </div>
                  
                  <h2 className="text-3xl font-bold mb-2 text-center text-white tracking-tight">{activeCallLead?.name || dialDisplay}</h2>
                  <p className="text-green-400 text-sm font-medium mb-8 uppercase tracking-widest">Call in Progress</p>

                  <div className="text-6xl font-mono font-light mb-12 tabular-nums tracking-wider text-white">
                      {formatDuration(callDuration)}
                  </div>

                  <div className="w-full bg-slate-700/50 rounded-lg p-4 mb-8 text-center border border-slate-600 backdrop-blur-sm">
                      <p className="text-xs text-slate-400 mb-1">SESSION RECORDING</p>
                      <div className="flex items-center justify-center gap-2">
                          <div className={`w-2 h-2 rounded-full ${isRecording ? 'bg-red-500 animate-pulse' : 'bg-slate-500'}`}></div>
                          <span className="text-sm font-medium">{isRecording ? 'Recording Agent Audio' : 'Recording Inactive'}</span>
                      </div>
                  </div>

                  <button 
                      onClick={endSmartCall}
                      className="w-full bg-red-500 hover:bg-red-600 text-white py-4 rounded-xl font-bold shadow-xl shadow-red-500/20 transform transition-all hover:scale-[1.02] active:scale-[0.98] flex items-center justify-center gap-3"
                  >
                      <PhoneOff size={24} fill="white" />
                      END CALL & SAVE LOG
                  </button>
               </div>
            </div>
          ) : (
            <div className="flex flex-col bg-white h-full">
               {/* Display */}
               <div className="p-6 pb-4 bg-slate-50 border-b border-slate-100 flex flex-col justify-center items-center min-h-[140px]">
                  <div className="flex items-center gap-1.5 mb-3 px-3 py-1 bg-indigo-50 rounded-full border border-indigo-100">
                     <Activity size={12} className="text-indigo-600"/>
                     <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-wide">Smart Link Active</span>
                  </div>
                  <div className="text-4xl font-bold text-slate-800 text-center tracking-wider break-all leading-tight mb-2">
                    {dialDisplay || <span className="text-slate-300 text-3xl">...</span>}
                  </div>
                  {activeCallLead ? (
                     <div className="text-center bg-indigo-100 text-indigo-700 px-3 py-1 rounded-full text-xs font-bold truncate max-w-full">
                        {activeCallLead.name}
                     </div>
                  ) : (
                     <div className="h-6"></div>
                  )}
               </div>

               {/* Keypad */}
               <div className="p-6 grid grid-cols-3 gap-4 bg-white flex-1 content-start">
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9, '*', 0, '#'].map((digit) => (
                    <button 
                      key={digit}
                      onClick={() => handleDigitPress(digit.toString())}
                      className="flex items-center justify-center h-16 w-full text-2xl font-medium text-slate-700 hover:bg-slate-50 rounded-2xl transition-all active:scale-95 active:bg-slate-100 border border-transparent hover:border-slate-100"
                    >
                        {digit}
                    </button>
                  ))}
               </div>

               {/* Actions */}
               <div className="p-6 pt-0 flex justify-center items-center gap-8 mt-auto pb-8">
                  <button 
                     onClick={() => setDialDisplay(prev => prev.slice(0, -1))} 
                     onDoubleClick={() => setDialDisplay('')}
                     className="w-14 h-14 flex items-center justify-center text-slate-400 hover:text-slate-600 hover:bg-slate-50 rounded-full transition-colors"
                  >
                     <Delete size={24} />
                  </button>
                  
                  <button 
                     onClick={() => dialDisplay && initiateSmartCall(dialDisplay)}
                     disabled={!dialDisplay || !permissions.make_calls}
                     className={`w-20 h-20 rounded-full flex items-center justify-center shadow-xl transition-all disabled:opacity-50 disabled:shadow-none disabled:scale-100 hover:scale-110 active:scale-95 ${permissions.make_calls ? 'bg-green-500 hover:bg-green-400 shadow-green-500/40' : 'bg-slate-300 cursor-not-allowed'}`}
                  >
                     {permissions.make_calls ? <Phone size={36} fill="white" className="text-white"/> : <Lock size={24} className="text-slate-500" />}
                  </button>
                  
                  <div className="w-14 h-14 flex items-center justify-center">
                      <div className="w-2 h-2 rounded-full bg-green-500"></div>
                  </div>
               </div>
            </div>
          )}
        </div>
      </div>

      {/* Right Panel: History & Contacts */}
      <div className="flex-1 flex flex-col border-l border-slate-200 bg-white h-full overflow-hidden">
         <div className="flex gap-4 p-4 border-b border-slate-100 bg-white shrink-0">
            <button 
               onClick={() => setActiveTab('history')}
               className={`flex-1 py-2 text-sm font-bold transition-all rounded-lg ${activeTab === 'history' ? 'bg-indigo-50 text-indigo-600' : 'text-slate-500 hover:bg-slate-50'}`}
            >
               Call History
            </button>
            <button 
               onClick={() => setActiveTab('contacts')}
               className={`flex-1 py-2 text-sm font-bold transition-all rounded-lg ${activeTab === 'contacts' ? 'bg-indigo-50 text-indigo-600' : 'text-slate-500 hover:bg-slate-50'}`}
            >
               Contacts
            </button>
         </div>

         <div className="flex-1 overflow-y-auto p-4">
            {activeTab === 'history' && (
                <div className="space-y-3">
                {callHistory.map(log => (
                    <div key={log.id} className="flex justify-between items-center p-4 bg-white border border-slate-100 rounded-xl hover:shadow-md transition-all group">
                        <div className="flex items-center gap-4">
                            <div className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 ${
                            log.type === 'missed' ? 'bg-red-50 text-red-500' : 
                            log.status === 'no-answer' ? 'bg-slate-50 text-slate-500' :
                            log.type === 'inbound' ? 'bg-green-50 text-green-500' : 
                            'bg-blue-50 text-blue-500'
                            }`}>
                            {log.type === 'missed' ? <PhoneMissed size={20}/> : 
                                log.status === 'no-answer' ? <PhoneOff size={20}/> :
                                log.type === 'inbound' ? <ArrowDownLeft size={20}/> : 
                                <ArrowUpRight size={20}/>}
                            </div>
                            <div>
                                <p className="font-bold text-slate-800 text-sm">{log.name}</p>
                                <p className="text-xs text-slate-500 font-mono mt-0.5">{log.number}</p>
                                <div className="flex items-center gap-2 mt-1.5">
                                    <span className="text-[10px] text-slate-400 bg-slate-50 px-1.5 py-0.5 rounded border border-slate-100">{new Date(log.date).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                                    <span className="text-[10px] font-bold text-slate-600">{log.duration || '00:00'}</span>
                                </div>
                            </div>
                        </div>
                        
                        <div className="flex items-center gap-2">
                            {log.recordingUrl && (
                                <>
                                {permissions.listen_recordings ? (
                                    <button 
                                        onClick={() => playRecording(log)}
                                        className={`p-2 rounded-full transition-colors ${playingAudioId === log.id ? 'bg-indigo-100 text-indigo-600' : 'bg-slate-50 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50'}`}
                                    >
                                        {playingAudioId === log.id ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" />}
                                    </button>
                                ) : (
                                    <span title="Recording Access Restricted" className="p-2 text-slate-300">
                                        <Lock size={14} />
                                    </span>
                                )}
                                </>
                            )}
                        </div>
                    </div>
                ))}
                </div>
            )}

            {activeTab === 'contacts' && (
                <div className="h-full flex flex-col">
                <div className="relative mb-4 shrink-0">
                    <Search className="absolute left-3 top-2.5 text-slate-400" size={16}/>
                    <input 
                        type="text" 
                        placeholder="Search contacts..." 
                        className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
                <div className="space-y-2">
                    {filteredContacts.map(lead => (
                        <div key={lead.id} className="flex justify-between items-center p-3 border border-slate-100 rounded-xl hover:border-indigo-200 hover:bg-indigo-50/30 transition-all cursor-pointer group" onClick={() => initiateSmartCall(lead.phone, lead)}>
                            <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center font-bold text-sm shadow-sm">
                                {lead.name.charAt(0)}
                            </div>
                            <div>
                                <p className="font-bold text-slate-800 text-sm">{lead.name}</p>
                                <p className="text-xs text-slate-500">{lead.phone}</p>
                            </div>
                            </div>
                            <div className="w-8 h-8 rounded-full bg-white border border-slate-200 flex items-center justify-center text-slate-300 group-hover:text-green-500 group-hover:border-green-200 transition-colors">
                                <Phone size={16} />
                            </div>
                        </div>
                    ))}
                </div>
                </div>
            )}
         </div>
      </div>
    </div>
  );
};

export default CallCenter;