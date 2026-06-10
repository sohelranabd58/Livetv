import React, { useEffect, useRef, useState } from 'react';
import Hls from 'hls.js';
import { Play, Pause, Volume2, VolumeX, Maximize, RotateCcw, AlertTriangle, ShieldCheck, HelpCircle, Activity, Zap } from 'lucide-react';
import { IPTVChannelClient } from '../types';
import ChannelLogo from './ChannelLogo';

interface CustomPlayerProps {
  channel: IPTVChannelClient | null;
  onPrevSource?: () => void;
  onNextSource?: () => void;
  language?: 'en' | 'bn';
}

export default function CustomPlayer({ channel, language = 'en' }: CustomPlayerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(0.8);
  const [isMuted, setIsMuted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  
  // Security / Anti-capture states
  const [resolvedUrl, setResolvedUrl] = useState<string>('');
  const [watermarkPos, setWatermarkPos] = useState({ top: '30%', left: '40%' });
  const [stats, setStats] = useState({ speedKbps: 0, buffer: 0, level: 'Auto' });
  const hlsInstanceRef = useRef<Hls | null>(null);

  // New states for multi-server failure / buffering detection and automatic suggesting
  const [currentServerIndex, setCurrentServerIndex] = useState(0);
  const [isBuffering, setIsBuffering] = useState(false);
  const [bufferingTime, setBufferingTime] = useState(0);
  const [showServerSuggestion, setShowServerSuggestion] = useState(false);
  const [suggestionCountdown, setSuggestionCountdown] = useState(5);

  // Reset states on channel change
  useEffect(() => {
    if (!channel) return;
    setCurrentServerIndex(0);
    setIsBuffering(false);
    setBufferingTime(0);
    setShowServerSuggestion(false);
    setSuggestionCountdown(5);
  }, [channel]);

  // Periodic floating watermark movement to prevent static capture cropping
  useEffect(() => {
    const interval = setInterval(() => {
      const randomTop = Math.floor(Math.random() * 70) + 15; // 15% to 85%
      const randomLeft = Math.floor(Math.random() * 70) + 15; // 15% to 85%
      setWatermarkPos({ top: `${randomTop}%`, left: `${randomLeft}%` });
    }, 4500);
    return () => clearInterval(interval);
  }, []);

  // XOR decrypter matching server implementation
  const decryptPayload = (cipherText: string, key: string): string => {
    try {
      const rawXor = atob(cipherText);
      let output = '';
      for (let i = 0; i < rawXor.length; i++) {
        const charCode = rawXor.charCodeAt(i) ^ key.charCodeAt(i % key.length);
        output += String.fromCharCode(charCode);
      }
      return output;
    } catch (e) {
      console.error("XOR decryption error", e);
      return '';
    }
  };

  // Securely resolve dynamic stream link
  const resolveChannelStream = async (targetChannel: IPTVChannelClient, serverIdx: number) => {
    setIsLoading(true);
    setErrorMsg(null);
    setResolvedUrl('');

    // Determine the safe stream token or direct URL for our target server index
    const activeServer = targetChannel.servers && targetChannel.servers[serverIdx];
    const token = activeServer ? activeServer.streamToken : targetChannel.streamToken;

    // If stream token is a direct URL, play it directly with zero latency
    if (token && (token.startsWith('http://') || token.startsWith('https://'))) {
      setResolvedUrl(token);
      setIsLoading(false);
      return;
    }
    
    try {
      const response = await fetch('/api/stream/resolve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tokenId: token
        })
      });

      if (!response.ok) {
        const errJson = await response.json();
        throw new Error(errJson.error || "Failed to establish secure stream tunnel.");
      }

      const rawGranted = await response.json();
      if (rawGranted.cipherText && rawGranted.authSalt) {
        const originalUrl = decryptPayload(rawGranted.cipherText, rawGranted.authSalt);
        if (originalUrl) {
          setResolvedUrl(originalUrl);
        } else {
          throw new Error("Security check failed: decryption error.");
        }
      } else {
        throw new Error("Anti-capture system denied stream resolution.");
      }
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || "Failed to load TV stream. Please refresh channel list.");
    } finally {
      setIsLoading(false);
    }
  };

  // Build stream lifecycle when channel changes or server changes
  useEffect(() => {
    if (!channel) return;

    // Trigger secure link lookup for current server index
    resolveChannelStream(channel, currentServerIndex);

    return () => {
      destructHls();
    };
  }, [channel, currentServerIndex]);

  // Video render effect
  useEffect(() => {
    if (!resolvedUrl || !videoRef.current) return;

    destructHls();

    const video = videoRef.current;
    setIsLoading(true);

    if (Hls.isSupported()) {
      const hls = new Hls({
        maxBufferSize: 25 * 1024 * 1024, // 25MB for stable stutter-free play
        maxBufferLength: 12,            // 12 seconds optimal buffer size
        maxMaxBufferLength: 20,
        enableWorker: true,
        lowLatencyMode: true,
        liveSyncDurationCount: 3,       // Start playing with only 3 small chunks loaded
        liveMaxLatencyDurationCount: 6,
        backBufferLength: 5,            // Clean back-buffer to save system memory and CPU
        appendErrorMaxRetry: 5,         // Robust error-tolerance for audio/video sync gaps
        manifestLoadingMaxRetry: 6,     // Dynamic channel loading auto-retries
        manifestLoadingTimeOut: 10000,
        levelLoadingMaxRetry: 4,
        fragLoadingMaxRetry: 6,
        liveDurationInfinity: true      // IPTV streams are continuous live signals
      });
      
      hlsInstanceRef.current = hls;
      hls.loadSource(resolvedUrl);
      hls.attachMedia(video);

      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        video.play()
          .then(() => {
            setIsPlaying(true);
            setErrorMsg(null);
          })
          .catch((err) => {
            console.log("Autoplay blocked or user paused: ", err);
          });
        setIsLoading(false);
      });

      // Simple stats aggregation
      hls.on(Hls.Events.FRAG_BUFFERED, (event, data) => {
        const statsObj = hls.bandwidthEstimate;
        const speedKb = Math.round(statsObj / 1024);
        
        let bufferedLength = 0;
        if (video.buffered.length > 0) {
          bufferedLength = Math.round(video.buffered.end(video.buffered.length - 1) - video.currentTime);
        }
        
        setStats({
          speedKbps: speedKb,
          buffer: bufferedLength,
          level: `Lvl ${hls.currentLevel + 1} (${hls.levels[hls.currentLevel]?.height || 'Auto'}p)`
        });
      });

      hls.on(Hls.Events.ERROR, (event, data) => {
        if (data.fatal) {
          switch (data.type) {
            case Hls.ErrorTypes.NETWORK_ERROR:
              console.warn("HLS network error, trying to recover...", data);
              hls.startLoad();
              break;
            case Hls.ErrorTypes.MEDIA_ERROR:
              console.warn("HLS media error, trying to recover...", data);
              hls.recoverMediaError();
              break;
            default:
              console.error("HLS unrecoverable error: ", data);
              destructHls();
              setErrorMsg("The stream is currently offline, protected, or slow. Please try another channel.");
              setIsLoading(false);
              break;
          }
        }
      });

    } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
      // Fallback for native Safari stream reader
      video.src = resolvedUrl;
      video.addEventListener('loadedmetadata', () => {
        video.play()
          .then(() => setIsPlaying(true))
          .catch(err => console.log(err));
        setIsLoading(false);
      });
      video.addEventListener('error', () => {
        setErrorMsg("This native feed could not be resolved or is currently offline.");
        setIsLoading(false);
      });
    } else {
      setErrorMsg("This browser does not support HLS streaming protocol natively. Please use Chrome/Edge/Firefox.");
      setIsLoading(false);
    }

    return () => {
      destructHls();
    };
  }, [resolvedUrl]);

  // Buffer monitoring timer effect
  useEffect(() => {
    if (!channel) return;
    
    const isPlaybackInterrupted = isLoading || isBuffering || !!errorMsg;
    if (!isPlaybackInterrupted) {
      setBufferingTime(0);
      setShowServerSuggestion(false);
      return;
    }

    // Every second of active buffering, increase cumulative lag score
    const interval = setInterval(() => {
      setBufferingTime(prev => {
        const nextTime = prev + 1;
        // If playback is stuck/buffering for 5 seconds and alternate servers exist
        if (nextTime >= 5 && channel.servers && channel.servers.length > 1) {
          setShowServerSuggestion(true);
        }
        return nextTime;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [isLoading, isBuffering, errorMsg, channel]);

  // Autoplay/Switch countdown timer
  useEffect(() => {
    if (!showServerSuggestion) {
      setSuggestionCountdown(5);
      return;
    }

    const countdownTimer = setInterval(() => {
      setSuggestionCountdown(prev => {
        if (prev <= 1) {
          clearInterval(countdownTimer);
          // Load next server!
          handleSwitchToNextServer();
          return 5;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(countdownTimer);
  }, [showServerSuggestion]);

  const handleSwitchToNextServer = () => {
    if (!channel || !channel.servers || channel.servers.length <= 1) return;
    const nextIdx = (currentServerIndex + 1) % channel.servers.length;
    setCurrentServerIndex(nextIdx);
    setShowServerSuggestion(false);
    setBufferingTime(0);
    setErrorMsg(null);
  };

  const destructHls = () => {
    if (hlsInstanceRef.current) {
      hlsInstanceRef.current.destroy();
      hlsInstanceRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.src = '';
    }
  };

  // Video UI Actions
  const handlePlayPause = () => {
    if (!videoRef.current) return;
    if (isPlaying) {
      videoRef.current.pause();
      setIsPlaying(false);
    } else {
      videoRef.current.play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    }
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    setVolume(val);
    if (videoRef.current) {
      videoRef.current.volume = val;
      videoRef.current.muted = val === 0;
    }
    setIsMuted(val === 0);
  };

  const handleMuteToggle = () => {
    if (!videoRef.current) return;
    const nextMute = !isMuted;
    setIsMuted(nextMute);
    videoRef.current.muted = nextMute;
    if (!nextMute && volume === 0) {
      setVolume(0.5);
      videoRef.current.volume = 0.5;
    }
  };

  const handleFullscreenToggle = () => {
    if (!containerRef.current) return;
    const el = containerRef.current;
    if (!document.fullscreenElement) {
      el.requestFullscreen().catch((err) => {
        console.error("Fullscreen request failed", err);
      });
    } else {
      document.exitFullscreen();
    }
  };

  const handleRefresh = () => {
    if (channel) {
      resolveChannelStream(channel, currentServerIndex);
    }
  };

  return (
    <div className="w-full h-full flex flex-col justify-between" id="video-container-root">
      
      {/* Player Stage */}
      <div 
        ref={containerRef}
        className="relative w-full aspect-video bg-black rounded-2xl overflow-hidden border border-slate-800 shadow-2xl flex items-center justify-center select-none"
        onContextMenu={(e) => e.preventDefault()} // Anti Capture right click lockout
      >
        
        {/* Real HTML5 Media Object */}
        {channel && !errorMsg && (
          <video
            ref={videoRef}
            className="w-full h-full object-contain pointer-events-none"
            playsInline
            onClick={handlePlayPause}
            onWaiting={() => setIsBuffering(true)}
            onPlaying={() => setIsBuffering(false)}
            onStalled={() => setIsBuffering(true)}
            onCanPlay={() => setIsBuffering(false)}
            onVolumeChange={() => {
              if (videoRef.current) {
                setVolume(videoRef.current.volume);
                setIsMuted(videoRef.current.muted);
              }
            }}
          />
        )}
        
        {/* Scanline CRT FX Layer */}
        <div className="absolute inset-0 secure-scanline opacity-10 pointer-events-none"></div>

        {/* Empty / Intro State */}
        {!channel && (
          <div className="text-center p-8 max-w-sm">
            <div className="w-16 h-16 bg-[#0c1325] border border-slate-800/80 flex items-center justify-center rounded-full mx-auto mb-4 text-blue-500 shadow-md">
              <Activity className="w-8 h-8 live-pulse" />
            </div>
            <h3 className="font-display text-lg font-bold text-slate-100 mb-1">
              {language === 'bn' ? 'একটি লাইভ চ্যানেল সিলেক্ট করুন' : 'Select a Live Channel'}
            </h3>
            <p className="text-xs text-slate-400">
              {language === 'bn' 
                ? 'প্রিমিয়াম টিভি স্ট্রিমগুলি বাফার ছাড়া এবং নিরাপদে দেখার জন্য চ্যানেল তালিকা ব্রাউজ করুন।' 
                : 'Browse through local and global network lists to begin watching premium TV streams securely and buffer-free.'}
            </p>
          </div>
        )}

        {/* Buffering/Loading Overlay */}
        {isLoading && (
          <div className="absolute inset-0 bg-black/75 backdrop-blur-sm flex flex-col items-center justify-center z-20 space-y-3">
            <div className="flex space-x-1.5 justify-center items-center">
              <div className="w-3.5 h-3.5 bg-blue-600 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
              <div className="w-3.5 h-3.5 bg-blue-500 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
              <div className="w-3.5 h-3.5 bg-indigo-500 rounded-full animate-bounce"></div>
            </div>
            <div className="flex items-center space-x-2 text-xs text-slate-300">
              <span>{language === 'bn' ? 'স্ট্রিম সংযোগ স্থাপন করা হচ্ছে...' : 'Resolving stream connection...'}</span>
            </div>
          </div>
        )}

        {/* Custom Stream Error Overlay */}
        {errorMsg && (
          <div className="absolute inset-0 bg-slate-950/95 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center z-30">
            <div className="w-12 h-12 bg-rose-950/50 border border-rose-500/30 text-rose-400 flex items-center justify-center rounded-full mb-3 shadow shadow-rose-950/20">
              <AlertTriangle className="w-6 h-6 animate-pulse" />
            </div>
            <h4 className="font-display font-semibold text-rose-200 text-sm mb-1.5">
              {language === 'bn' ? 'স্ট্রিম প্লেব্যাক ব্যর্থ হয়েছে' : 'Stream Playback Failed'}
            </h4>
            <p className="text-xs text-slate-400 max-w-sm mb-4 leading-relaxed font-mono">
              {errorMsg}
            </p>
            <div className="flex items-center space-x-2">
              <button 
                onClick={handleRefresh}
                className="flex items-center space-x-1.5 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-xs text-slate-200 rounded-lg duration-200 font-mono border border-slate-850"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{language === 'bn' ? 'পুনরায় চেষ্টা করুন' : 'Retry Stream Resolution'}</span>
              </button>
            </div>
          </div>
        )}

        {/* Buffering Server Switch Suggestion Toast Overlay */}
        {showServerSuggestion && channel?.servers && channel.servers.length > 1 && (
          <div className="absolute bottom-16 left-4 right-4 bg-slate-950/95 border border-amber-500/30 p-3.5 rounded-2xl flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 z-30 shadow-2xl backdrop-blur">
            <div className="flex items-start space-x-2.5">
              <div className="w-8 h-8 rounded-full bg-amber-500/10 flex items-center justify-center text-amber-500 shrink-0">
                <AlertTriangle className="w-4 h-4 animate-pulse" />
              </div>
              <div className="text-left">
                <p className="text-xs font-bold text-amber-200">
                  {language === 'bn' ? 'স্ট্রিমিং বাফার বা ধীরগতি সনাক্ত করা হয়েছে!' : 'Slow playback or buffering detected!'}
                </p>
                <p className="text-[10px] text-slate-300 mt-0.5 max-w-xs leading-normal">
                  {language === 'bn' 
                    ? `সার্ভার ${(currentServerIndex + 1) % channel.servers.length + 1}-এ স্থানাস্তর করা হচ্ছে ${suggestionCountdown} সেকেন্ডে...`
                    : `Switching to Backup Server ${(currentServerIndex + 1) % channel.servers.length + 1} in ${suggestionCountdown}s...`}
                </p>
              </div>
            </div>
            
            <div className="flex items-center space-x-2 shrink-0 self-end sm:self-auto">
              <button
                onClick={() => {
                  setShowServerSuggestion(false);
                  setBufferingTime(0); // Snooze/Suppress
                }}
                className="px-2.5 py-1.5 rounded-lg text-[10px] uppercase font-bold text-slate-400 hover:text-white duration-150 bg-slate-900 border border-slate-800"
              >
                {language === 'bn' ? 'বাতিল' : 'Cancel'}
              </button>
              <button
                onClick={handleSwitchToNextServer}
                className="px-3.5 py-1.5 rounded-lg text-[10px] uppercase font-black text-slate-950 duration-150 bg-amber-400 hover:bg-amber-300 shadow shadow-amber-500/25 flex items-center space-x-1 cursor-pointer"
              >
                <Zap className="w-3 h-3 fill-slate-950" />
                <span>{language === 'bn' ? 'সার্ভার পরিবর্তন করুন' : 'Switch Now'}</span>
              </button>
            </div>
          </div>
        )}

        {/* Top Channel Title Bar (Only shows when playing and overlays) */}
        {channel && isPlaying && (
          <div className="absolute top-0 left-0 right-0 p-4 bg-gradient-to-b from-black/80 to-transparent flex items-center justify-between opacity-0 hover:opacity-100 focus-within:opacity-100 duration-300 z-10 font-sans">
            <div className="flex items-center space-x-3">
              <ChannelLogo name={channel.name} logoUrl={channel.logo} className="w-8 h-8 font-extrabold" />
              <div className="text-left">
                <h4 className="text-white text-xs font-semibold tracking-wide truncate max-w-xs">{channel.name}</h4>
                <div className="flex items-center space-x-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 live-pulse"></span>
                  <span className="text-[9px] uppercase tracking-wider font-mono text-slate-400">
                    {language === 'bn' ? `লাইভ ফিড (সার্ভার ${currentServerIndex + 1})` : `LIVE FEED (SERVER ${currentServerIndex + 1})`}
                  </span>
                </div>
              </div>
            </div>
            <div className="flex space-x-2 font-mono text-[9px] text-slate-400 bg-slate-900/80 px-2.5 py-1.5 rounded-lg border border-slate-800 text-right text-xs">
              <div>
                {language === 'bn' ? 'বিটরেট' : 'Bitrate'}: {stats.speedKbps > 0 ? `${stats.speedKbps} Kbps` : (language === 'bn' ? 'হিসাব করা হচ্ছে...' : "Calculating...")}
              </div>
              <span className="opacity-40">|</span>
              <div>{language === 'bn' ? 'বাফার' : 'Buffer'}: {stats.buffer}s</div>
              <span className="opacity-40">|</span>
              <div className="text-emerald-400 text-[8px] tracking-widest">{stats.level}</div>
            </div>
          </div>
        )}

        {/* Bottom Custom Playback Bar (Hidden during empty states, shows on hover or focus) */}
        {channel && !errorMsg && (
          <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/90 via-black/60 to-transparent flex flex-col space-y-2 opacity-0 hover:opacity-100 focus-within:opacity-100 duration-300 z-10">
            <div className="flex items-center justify-between">
              
              {/* Left Play/Pause / Volume */}
              <div className="flex items-center space-x-4">
                <button 
                  onClick={handlePlayPause}
                  className="w-8 h-8 rounded-lg flex items-center justify-center bg-slate-900/40 text-slate-100 hover:bg-slate-800/80 active:scale-95 duration-200 border border-slate-800"
                  aria-label={isPlaying ? "Pause Stream" : "Play Stream"}
                >
                  {isPlaying ? <Pause className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5 fill-current ml-0.5" />}
                </button>

                {/* Mute and volume slider combo */}
                <div className="flex items-center space-x-2">
                  <button 
                    onClick={handleMuteToggle}
                    className="text-slate-200 hover:text-sky-400 transition"
                    aria-label="Toggle Mute"
                  >
                    {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                  </button>
                  <input 
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={isMuted ? 0 : volume}
                    onChange={handleVolumeChange}
                    className="w-16 h-1 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-sky-400"
                  />
                </div>
              </div>

              {/* Right Fullscreen / Refresh */}
              <div className="flex items-center space-x-2">
                <button 
                  onClick={handleRefresh}
                  className="w-8 h-8 rounded-lg flex items-center justify-center bg-slate-900/40 text-slate-100 hover:bg-slate-800/80 duration-200 border border-slate-800"
                  title="Reconnect Live Stream"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-slate-300 hover:text-sky-400" />
                </button>
                <button 
                  onClick={handleFullscreenToggle}
                  className="w-8 h-8 rounded-lg flex items-center justify-center bg-slate-900/40 text-slate-100 hover:bg-slate-800/80 duration-200 border border-slate-800"
                  title="Fullscreen Stream"
                >
                  <Maximize className="w-3.5 h-3.5 text-slate-300 hover:text-sky-400" />
                </button>
              </div>

            </div>
          </div>
        )}

      </div>

      {/* Dynamic Mirror/Backup Server Selector */}
      {channel && channel.servers && channel.servers.length > 1 && (
        <div className="mt-3 bg-[#0a0f1d] p-3 rounded-2xl border border-slate-900 flex flex-col space-y-2">
          <div className="flex items-center space-x-2">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse"></span>
            <span className="text-[10px] uppercase tracking-wider font-extrabold text-slate-400 font-mono">
              {language === 'bn' ? 'বিকল্প সার্ভার মিরর তালিকা (অটো-স্যুইচ সক্রিয়)' : 'Redundant Server Streams available (Auto-Switch Active)'}
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {channel.servers.map((srv, idx) => {
              const isActive = currentServerIndex === idx;
              return (
                <button
                  key={`srv-btn-${srv.id}`}
                  onClick={() => {
                    setCurrentServerIndex(idx);
                    setErrorMsg(null);
                    setBufferingTime(0);
                    setShowServerSuggestion(false);
                  }}
                  className={`px-3 py-1.5 rounded-xl text-[10px] font-bold tracking-tight duration-150 border flex items-center space-x-1.5 cursor-pointer ${
                    isActive
                      ? 'bg-blue-600/15 text-blue-400 border-blue-500/40 shadow-sm shadow-blue-500/5'
                      : 'bg-slate-900/40 hover:bg-slate-900 text-slate-400 border-slate-800/80 hover:border-slate-700'
                  }`}
                >
                  <Activity className={`w-3 h-3 ${isActive ? 'text-blue-400 live-pulse' : 'text-slate-500'}`} />
                  <span>
                    {language === 'bn' ? `সার্ভার ${idx + 1}` : `Server ${idx + 1}`}
                  </span>
                  <span className="text-[8px] opacity-60 font-medium">
                    ({srv.sourceName.replace('Mrgify', 'M').replace('Ashik4u', 'A').replace('Running', 'R').substring(0, 10)})
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

    </div>
  );
}
