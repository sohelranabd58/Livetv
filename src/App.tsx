import React, { useState, useEffect } from 'react';
import { 
  Tv, 
  Search, 
  Activity, 
  RefreshCcw, 
  Newspaper, 
  Film, 
  Folder, 
  Music, 
  Trophy, 
  Sun, 
  Moon, 
  X, 
  Grid, 
  ChevronRight, 
  Star, 
  Layers, 
  Play, 
  Home, 
  Zap, 
  Info,
  Clock,
  Maximize2,
  Share2
} from 'lucide-react';
import { IPTVChannelClient } from './types';
import CustomPlayer from './components/CustomPlayer';
import LiveSportsHub from './components/LiveSportsHub';
import SecurityConsole from './components/SecurityConsole';
import ChannelLogo from './components/ChannelLogo';
import BrandLogo from './components/BrandLogo';
import { collection, getDocs, doc, getDoc, setDoc, updateDoc, runTransaction } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';

export default function App() {
  // Premium dark theme enabled permanently as requested
  const isDarkMode = true;

  // Language switcher state (English default (en), supports Bangla (bn))
  const [language, setLanguage] = useState<'en' | 'bn'>(() => {
    const saved = localStorage.getItem('language');
    return saved === 'bn' ? 'bn' : 'en';
  });

  // Sync language with localStorage
  useEffect(() => {
    localStorage.setItem('language', language);
  }, [language]);

  // Active channel selected for stream playback
  // Changed: Set to null initially and do not autoplay on landing, fixing the homepage reload play issue!
  const [activeChannel, setActiveChannel] = useState<IPTVChannelClient | null>(null);

  // Active page view selection: 'home' | 'tv' | 'categories' | 'logs'
  const [currentView, setCurrentView] = useState<'home' | 'tv' | 'categories' | 'logs'>('home');

  // Channels, Categories from backend
  const [channels, setChannels] = useState<IPTVChannelClient[]>([]);
  const [categories, setCategories] = useState<{ name: string; count: number }[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  
  // Channels search query filter
  const [searchQuery, setSearchQuery] = useState('');

  // Diagnostics and syncing states
  const [isSyncing, setIsSyncing] = useState(false);
  const [stats, setStats] = useState({
    totalChannels: 0,
    totalSources: 0,
    lastUpdated: '-'
  });

  // Drawer / overlay toggle states
  const [isCategoryDrawerOpen, setIsCategoryDrawerOpen] = useState(false);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Tab/filter state for the All Channels list: 'all' | 'favorites' | 'featured' | 'others'
  const [channelsTab, setChannelsTab] = useState<'all' | 'favorites' | 'featured' | 'others'>('all');

  // Max visible channels for performance pagination to avoid lags/freezes on large playlists
  const [visibleCount, setVisibleCount] = useState(60);

  // Reset visible channels limit whenever search query, category selection, or sub-tab changes
  useEffect(() => {
    setVisibleCount(60);
  }, [searchQuery, selectedCategory, channelsTab]);

  // Visitor tracking system (Firestore transactions / fallbacks)
  const [visitorCount, setVisitorCount] = useState<number | null>(null);

  useEffect(() => {
    const recordVisit = async () => {
      const docRef = doc(db, 'stats', 'visitors');
      try {
        await runTransaction(db, async (transaction) => {
          const docSnap = await transaction.get(docRef);
          if (!docSnap.exists()) {
            transaction.set(docRef, { count: 1 });
            setVisitorCount(1);
          } else {
            const nextCount = (docSnap.data().count || 0) + 1;
            transaction.update(docRef, { count: nextCount });
            setVisitorCount(nextCount);
          }
        });
      } catch (err) {
        console.warn("Direct update fallback for stats because of rules or race condition...");
        try {
          const docSnap = await getDoc(docRef);
          if (!docSnap.exists()) {
            await setDoc(docRef, { count: 1 });
            setVisitorCount(1);
          } else {
            const nextCount = (docSnap.data().count || 0) + 1;
            await updateDoc(docRef, { count: nextCount });
            setVisitorCount(nextCount);
          }
        } catch (innerErr) {
          console.error("Visitor count tracking failed completely:", innerErr);
          try {
            handleFirestoreError(innerErr, OperationType.WRITE, 'stats/visitors');
          } catch (e) {}
        }
      }
    };

    recordVisit();
  }, []);

  // Dynamic On-Page SEO meta-tag updates for high-ranking indexing
  useEffect(() => {
    let optimalTitle = '';
    let optimalDesc = '';
    
    if (activeChannel) {
      if (language === 'bn') {
        optimalTitle = `অনলাইন লাইভ স্ট্রিম করুন: ${activeChannel.name} - BufferFree BDIX IPTV`;
        optimalDesc = `খুব সহজেই বাফার ছাড়া দেখুন ${activeChannel.name} লাইভ স্ট্রিমিং আমাদের হাই-স্পিড বিডিআইএক্স পোর্টালে।`;
      } else {
        optimalTitle = `Watch Live: ${activeChannel.name} Stream - BufferFree IPTV`;
        optimalDesc = `Stream ${activeChannel.name} live on BufferFree TV with ultra high-speed BDIX caching. 100% free with no lags.`;
      }
    } else {
      switch (currentView) {
        case 'tv':
          optimalTitle = language === 'bn' 
            ? 'সকল লাইভ টিভি চ্যানেল ও ক্যাটাগরি - BufferFree BDIX TV' 
            : 'Explore All Live TV Channels & Streams - BufferFree IPTV';
          optimalDesc = language === 'bn'
            ? 'জিটিভি, টি স্পোর্টস সহ দেশের সকল জনপ্রিয় টিভি চ্যানেল লাইভ দেখুন সম্পূর্ণ বাফার ছাড়া।'
            : 'Browse premium live television channels, sports broadcasts, and global news streaming servers.';
          break;
        case 'categories':
          optimalTitle = language === 'bn'
            ? 'সবচেয়ে বড় টিভি স্ট্রিম ক্যাটাগরি লিস্ট - BufferFree Live'
            : 'IPTV Streaming Categories & Genres - BufferFree Live';
          optimalDesc = language === 'bn'
            ? 'খেলাধুলা, বিনোদন, খবর এবং সিনেমা সহ আপনার পছন্দের সমস্ত স্ট্রিম ক্যাটাগরি সিলেক্ট করুন।'
            : 'Select from clean channels sorted by categories: Live Sports, News, Entertainment, Movie feeds.';
          break;
        case 'logs':
          optimalTitle = language === 'bn'
            ? 'লাইভ গেটওয়ে সার্ভার ও পিং স্ট্যাটাস মনিটর'
            : 'Node Latency Logs & Secure Server Performance';
          optimalDesc = language === 'bn'
            ? 'রিয়েল-টাইম আইপিটিভি সোর্স নোড ল্যাটেন্সি এবং গেটওয়ে আইপি অ্যাক্টিভিটি ট্র্যাক করুন।'
            : 'Monitor real-time host nodes response speeds, latency updates, and secured proxy connection statuses.';
          break;
        case 'home':
        default:
          optimalTitle = language === 'bn'
            ? 'বাফারফ্রি লাইভ টিভি ও স্পোর্টস পোর্টাল - BDIX Live TV & Sports'
            : 'BufferFree TV - Watch BDIX Live TV & Sports Buffer-Free';
          optimalDesc = language === 'bn'
            ? 'বাফারফ্রি টিভি হলো দেশের সেরা স্পোর্টস ও লাইভ টিভি পোর্টাল। ক্রিকেট, টি স্পোর্টস, জিটিভি লাইভ একদম বাফার ছাড়া উপভোগ করুন।'
            : 'BufferFree TV is the premier live sports schedule and IPTV site. Experience lag-free streams with instant BDIX optimization.';
          break;
      }
    }

    // Apply document title
    document.title = optimalTitle;

    // Apply document meta-description dynamically
    const metaDescription = document.querySelector('meta[name="description"]');
    if (metaDescription) {
      metaDescription.setAttribute('content', optimalDesc);
    }
    
    // Update Open Graph tag titles & descriptions dynamically for perfect sharing on Social Platforms (Facebook, Telegram)
    const ogTitle = document.querySelector('meta[property="og:title"]');
    if (ogTitle) ogTitle.setAttribute('content', optimalTitle);

    const ogDesc = document.querySelector('meta[property="og:description"]');
    if (ogDesc) ogDesc.setAttribute('content', optimalDesc);

    const twitterTitle = document.querySelector('meta[property="twitter:title"]');
    if (twitterTitle) twitterTitle.setAttribute('content', optimalTitle);

    const twitterDesc = document.querySelector('meta[property="twitter:description"]');
    if (twitterDesc) twitterDesc.setAttribute('content', optimalDesc);

  }, [activeChannel, currentView, language]);

  // Favorites state loaded from localStorage
  const [favorites, setFavorites] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('favorites_channels');
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      return [];
    }
  });

  // Sync favorites with localStorage
  useEffect(() => {
    localStorage.setItem('favorites_channels', JSON.stringify(favorites));
  }, [favorites]);

  const toggleFavorite = (channelId: string, event?: React.MouseEvent) => {
    if (event) {
      event.stopPropagation();
    }
    setFavorites(prev => {
      const exists = prev.includes(channelId);
      if (exists) {
        triggerToast(language === 'bn' ? 'প্রিয় তালিকা থেকে সরানো হয়েছে! ⭐️' : 'Removed from favorites! ⭐️');
        return prev.filter(id => id !== channelId);
      } else {
        triggerToast(language === 'bn' ? 'প্রিয় তালিকায় যোগ করা হয়েছে! ⭐' : 'Added to favorites! ⭐');
        return [...prev, channelId];
      }
    });
  };

  const handleShareChannel = (ch: IPTVChannelClient, event: React.MouseEvent) => {
    event.stopPropagation();
    const shareUrl = `${window.location.origin}${window.location.pathname}?channel=${encodeURIComponent(ch.id)}`;
    
    if (navigator.clipboard) {
      navigator.clipboard.writeText(shareUrl)
        .then(() => {
          triggerToast(
            language === 'bn'
              ? `লিঙ্ক কপি করা হয়েছে: ${ch.name} 🔗`
              : `Link copied for ${ch.name}! 🔗`
          );
        })
        .catch(err => {
          console.error("Clipboard load failed:", err);
          triggerToast(shareUrl);
        });
    } else {
      triggerToast(shareUrl);
    }
  };

  const handleKeywordTagClick = (keyword: string) => {
    setCurrentView('tv');
    setSelectedCategory('All');
    setSearchQuery(keyword);
    // Smooth scroll to search results input area
    const inputEl = document.querySelector('input[type="text"]');
    if (inputEl) {
      inputEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } else {
      const container = document.getElementById('video-container-root') || document.body;
      container.scrollIntoView({ behavior: 'smooth' });
    }
    triggerToast(
      language === 'bn'
        ? `খোঁজা হচ্ছে: "${keyword}" 🔍`
        : `Searching for: "${keyword}" 🔍`
    );
  };

  // Sync permanent dark theme with document root
  useEffect(() => {
    localStorage.setItem('theme', 'dark');
    document.documentElement.classList.add('dark');
  }, []);

  // Define direct sources list client side
  const IPTV_SOURCES = [
    {
      id: 'mrgify-bdix',
      name: 'Mrgify BDIX IPTV',
      url: 'https://raw.githubusercontent.com/abusaeeidx/Mrgify-BDIX-IPTV/main/playlist.m3u',
      description: 'BDIX connected live channels for local ISP networks.',
      country: 'Bangladesh'
    },
    {
      id: 'ashik4u-clean',
      name: 'Ashik4u Premium Clean',
      url: 'https://raw.githubusercontent.com/ashik4u/mrgify-clean/main/playlist.m3u',
      description: 'Clean curated BDIX and international live channels.',
      country: 'Bangladesh'
    },
    {
      id: 'imshakil-tv',
      name: 'imShakil TV Link',
      url: 'https://raw.githubusercontent.com/imShakil/tvlink/refs/heads/main/iptv.m3u8',
      description: 'Optimized IPTV links with multi-bitrate support.',
      country: 'Bangladesh'
    },
    {
      id: 'tvbd-xn',
      name: 'tvbd XNIPTV Player',
      url: 'https://raw.githubusercontent.com/tvbd/m3uplayer/refs/heads/main/m3u/xniptv.m3u',
      description: 'Bangladesh target network streams compiled safely.',
      country: 'Bangladesh'
    },
    {
      id: 'time2shine',
      name: 'Time2Shine Combined',
      url: 'https://raw.githubusercontent.com/time2shine/IPTV/master/combined.m3u',
      description: 'Massive international and local compilation source.',
      country: 'International'
    },
    {
      id: 'shamimhossain',
      name: 'Shamim BDIX Live',
      url: 'https://raw.githubusercontent.com/ShamimHossainOfficial/IPTV/master/BDIX-IPTV.m3u8',
      description: 'Active BD live TV stream sources and backup feeds.',
      country: 'Bangladesh'
    },
    {
      id: 'shadman-bd',
      name: 'Shadman BD IPTV',
      url: 'https://raw.githubusercontent.com/Shadmanislam/bdiptv/master/BD%20IPTV.m3u',
      description: 'Direct high-speed local stream compilation.',
      country: 'Bangladesh'
    },
    {
      id: 'drsujonpaul',
      name: 'DrSujonPaul Live TV',
      url: 'https://raw.githubusercontent.com/DrSujonPaul/Sujon/6dc6a1d4eaa20a9239ae27d8e0f00182b60eeb47/iptv',
      description: 'Sujon curated network live player list.',
      country: 'Bangladesh'
    },
    {
      id: 'srhady-akash',
      name: 'srhady Akash Live',
      url: 'https://raw.githubusercontent.com/srhady/Hady/refs/heads/main/akash_live.m3u',
      description: 'Akash live TV streaming protocols.',
      country: 'Bangladesh'
    },
    {
      id: 'bugsfreeweb-bd',
      name: 'LiveTV Collector BD',
      url: 'https://raw.githubusercontent.com/bugsfreeweb/LiveTVCollector/main/LiveTV/Bangladesh/LiveTV.m3u',
      description: 'Bangladesh premium and sports backup streams.',
      country: 'Bangladesh'
    },
    {
      id: 'bugsfreeweb-in',
      name: 'LiveTV Collector India',
      url: 'https://raw.githubusercontent.com/bugsfreeweb/LiveTVCollector/main/LiveTV/India/LiveTV.m3u',
      description: 'India live core channels collection repository.',
      country: 'India'
    },
    {
      id: 'lupael',
      name: 'Lupael Running IPTV',
      url: 'https://lupael.github.io/IPTV/running.m3u',
      description: 'Global high availability IPTV source links.',
      country: 'International'
    },
    {
      id: 'srhady-axsports',
      name: 'srhady AXSports',
      url: 'https://raw.githubusercontent.com/srhady/axsports/refs/heads/main/playlist.m3u',
      description: 'Active live sports streaming resources.',
      country: 'Sports'
    }
  ];

  // Helper categorization parser
  const processAndCategorizeGroup = (rawGroup: string, name: string): string => {
    let grp = (rawGroup || '').trim();
    const nameL = name.toLowerCase();

    if (!grp || grp.toLowerCase() === 'unspecified' || grp.toLowerCase() === 'others' || grp.toLowerCase() === 'all' || grp === 'undefined') {
      if (nameL.includes('sport') || nameL.includes('cricket') || nameL.includes('football') || nameL.includes('ten') || nameL.includes('star sports') || nameL.includes('atn sports') || nameL.includes('t sports') || nameL.includes('fifa') || nameL.includes('euro') || nameL.includes('espn') || nameL.includes('wt20')) {
        return 'Sports';
      }
      if (nameL.includes('news') || nameL.includes('somoy') || nameL.includes('samay') || nameL.includes('independent') || nameL.includes('jamuna') || nameL.includes('dbctv') || nameL.includes('ekattor') || nameL.includes('rtv') || nameL.includes('al jazeera') || nameL.includes('bbc') || nameL.includes('cnn') || nameL.includes('ndtv') || nameL.includes('reuters')) {
        return 'News';
      }
      if (nameL.includes('music') || nameL.includes('song') || nameL.includes('vibe') || nameL.includes('mtv') || nameL.includes('gann') || nameL.includes('t-series') || nameL.includes('b4u music')) {
        return 'Music';
      }
      if (nameL.includes('movie') || nameL.includes('cinema') || nameL.includes('cine') || nameL.includes('hbo') || nameL.includes('sony pix') || nameL.includes('star gold') || nameL.includes('action')) {
        return 'Movies';
      }
      if (nameL.includes('kid') || nameL.includes('cartoon') || nameL.includes('disney') || nameL.includes('nick') || nameL.includes('pogo') || nameL.includes('anime')) {
        return 'Kids';
      }
      if (nameL.includes('islam') || nameL.includes('quran') || nameL.includes('peace') || nameL.includes('makkah') || nameL.includes('madinah') || nameL.includes('tv9') || nameL.includes('god') || nameL.includes('temple') || nameL.includes('madani')) {
        return 'Religious';
      }
      return 'General / Entertainment';
    }

    const grpL = grp.toLowerCase();
    if (grpL.includes('sport')) return 'Sports';
    if (grpL.includes('news')) return 'News';
    if (grpL.includes('music') || grpL.includes('gann')) return 'Music';
    if (grpL.includes('movie') || grpL.includes('cinema') || grpL.includes('cine') || grpL.includes('action')) return 'Movies';
    if (grpL.includes('kid') || grpL.includes('cartoon') || grpL.includes('child')) return 'Kids';
    if (grpL.includes('islam') || grpL.includes('quran') || grpL.includes('relig') || grpL.includes('peace')) return 'Religious';
    if (grpL.includes('bd') || grpL.includes('bangla') || grpL.includes('desh')) return 'Bangla TV';
    if (grpL.includes('india') || grpL.includes('hindi')) return 'Indian TV';
    if (grpL.includes('documentary') || grpL.includes('discovery') || grpL.includes('animal') || grpL.includes('science') || grpL.includes('history')) return 'Documentary';

    return grp.charAt(0).toUpperCase() + grp.slice(1);
  };

  // M3U file parser inside client
  const parseM3UPlaylist = (content: string, sourceId: string): IPTVChannelClient[] => {
    const list: IPTVChannelClient[] = [];
    const lines = content.replace(/\r/g, '').split('\n');
    const seenUrls = new Set<string>();
    
    let currentGroup = '';
    let currentLogo = '';
    let currentName = '';
    let extInfActive = false;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;

      if (line.startsWith('#EXTM3U')) {
        continue;
      }

      if (line.startsWith('#EXTINF:')) {
        extInfActive = true;
        const logoMatch = line.match(/tvg-logo="([^"]+)"/) || line.match(/tvg-logo='([^']+)'/);
        currentLogo = logoMatch ? logoMatch[1] : '';

        const groupMatch = line.match(/group-title="([^"]+)"/) || line.match(/group-title='([^']+)'/);
        currentGroup = groupMatch ? groupMatch[1] : '';

        const tvgNameMatch = line.match(/tvg-name="([^"]+)"/) || line.match(/tvg-name='([^']+)'/);
        const tvgIdMatch = line.match(/tvg-id="([^"]+)"/) || line.match(/tvg-id='([^']+)'/);

        let parsedName = '';
        const commaIdx = line.lastIndexOf(',');
        if (commaIdx !== -1) {
          parsedName = line.substring(commaIdx + 1).trim();
        }

        // If the parsed name is empty, or only contains digits/special symbols (e.g., "12", "-1", "101.5"),
        // use tvg-name or tvg-id if available to avoid rendering a meaningless number
        const isNumericOnly = /^[0-9\s\-._:()\[\]#]+$/.test(parsedName);
        if (!parsedName || isNumericOnly) {
          if (tvgNameMatch && tvgNameMatch[1] && tvgNameMatch[1].trim()) {
            parsedName = tvgNameMatch[1].trim();
          } else if (tvgIdMatch && tvgIdMatch[1] && tvgIdMatch[1].trim()) {
            parsedName = tvgIdMatch[1].trim();
          }
        }

        if (!parsedName) {
          parsedName = 'Unknown TV Feed';
        }

        currentName = parsedName;
      } else if (extInfActive && !line.startsWith('#')) {
        const streamUrl = line;
        if (streamUrl.startsWith('http://') || streamUrl.startsWith('https://')) {
          if (!seenUrls.has(streamUrl)) {
            seenUrls.add(streamUrl);
            const normalizedGroup = processAndCategorizeGroup(currentGroup, currentName);
            // Generate a highly unique ID using a prefix of the name and a hash of the full stream info to avoid collision
            let hashVal = 0;
            const seedStr = `${currentName}_${streamUrl}_${sourceId}`;
            for (let j = 0; j < seedStr.length; j++) {
              hashVal = (hashVal << 5) - hashVal + seedStr.charCodeAt(j);
              hashVal |= 0;
            }
            const safePrefix = btoa(unescape(encodeURIComponent(currentName))).replace(/[^a-zA-Z0-9]/g, '').substring(0, 12);
            const cleanId = `${safePrefix}_${Math.abs(hashVal).toString(36)}`;

            list.push({
              id: cleanId,
              name: currentName,
              logo: currentLogo || `https://images.unsplash.com/photo-1598257006458-087169a1f08d?w=100&auto=format&fit=crop&q=60`,
              group: normalizedGroup,
              sourceId: sourceId,
              streamToken: streamUrl
            });
          }
        }
        extInfActive = false;
        currentGroup = '';
        currentLogo = '';
        currentName = '';
      }
    }

    return list;
  };

  // Duplicate groupings to create multiple server redundancies on client side
  const getGroupedChannels = (rawChannels: IPTVChannelClient[]): IPTVChannelClient[] => {
    if (!Array.isArray(rawChannels)) return [];
    const groups: Record<string, IPTVChannelClient[]> = {};
    
    rawChannels.forEach(ch => {
      if (!ch) return;
      const chName = ch.name || 'Unknown Channel';
      const key = chName.toLowerCase()
        .replace(/\b(hd|sd|fhd|4k|stream|live|tv|back|backup|v2|server|bdix|direct)\b/gi, '')
        .replace(/[^a-z0-9\u0980-\u09ff]/gi, '')
        .trim() || 'unnamed';
      
      if (!groups[key]) {
        groups[key] = [];
      }
      groups[key].push(ch);
    });

    const groupedList: IPTVChannelClient[] = [];

    Object.entries(groups).forEach(([key, items]) => {
      if (!items || items.length === 0) return;
      
      items.sort((a, b) => {
        const aName = a && a.name ? a.name : 'Unknown Channel';
        const bName = b && b.name ? b.name : 'Unknown Channel';
        const aLower = aName.toLowerCase();
        const bLower = bName.toLowerCase();
        const aHasBackup = aLower.includes('back') || aLower.includes('v2') || aLower.includes('backup');
        const bHasBackup = bLower.includes('back') || bLower.includes('v2') || bLower.includes('backup');
        if (aHasBackup && !bHasBackup) return 1;
        if (!aHasBackup && bHasBackup) return -1;
        return aName.length - bName.length;
      });

      const primary = items[0];
      if (!primary) return;
      
      const servers = items.map((item, idx) => {
        const source = IPTV_SOURCES.find(s => s.id === item.sourceId);
        return {
          id: item.id || `srv-${idx}-${Math.random().toString(36).substring(2, 7)}`,
          sourceId: item.sourceId || 'unknown',
          sourceName: source ? source.name : 'Unknown Backup Source',
          name: item.name || 'Unknown Channel',
          streamToken: item.streamToken
        };
      });

      const primaryName = primary.name || 'Unknown Channel';

      groupedList.push({
        id: primary.id || `ch-${key}`,
        name: primaryName.replace(/\s+(hd|sd|fhd|4k|v2|backup)\b/gi, '').trim() || primaryName,
        logo: primary.logo || 'https://images.unsplash.com/photo-1598257006458-087169a1f08d?w=100&auto=format&fit=crop&q=60',
        group: primary.group || 'General / Entertainment',
        sourceId: primary.sourceId || 'unknown',
        servers: servers,
        streamToken: servers[0] ? servers[0].streamToken : ''
      });
    });

    return groupedList;
  };

  const [unfilteredGroupedChannels, setUnfilteredGroupedChannels] = useState<IPTVChannelClient[]>([]);

  // Load compiled channels instantly from Firebase Firestore to minimize latency
  const loadChannelsFromFirebase = async (): Promise<boolean> => {
    try {
      const colRef = collection(db, 'channels');
      const snapshot = await getDocs(colRef).catch(err => {
        handleFirestoreError(err, OperationType.LIST, 'channels');
      });
      if (!snapshot) return false;

      const list: IPTVChannelClient[] = [];
      snapshot.forEach(doc => {
        list.push(doc.data() as IPTVChannelClient);
      });

      if (list.length > 0) {
        setUnfilteredGroupedChannels(list);
        setStats({
          totalChannels: list.length,
          totalSources: IPTV_SOURCES.length,
          lastUpdated: list[0]?.updatedAt 
            ? new Date(list[0].updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            : new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        });
        return true;
      }
      return false;
    } catch (err) {
      console.error("Direct Firestore load failed, trying API fallback proxy path...", err);
      return false;
    }
  };

  // Serve channel configs directly from fallback API route
  const loadChannelsFromApi = async (): Promise<boolean> => {
    try {
      const response = await fetch('/api/channels');
      if (!response.ok) throw new Error(`HTTP error ${response.status}`);
      const data = await response.json();
      if (data.success && data.channels && data.channels.length > 0) {
        setUnfilteredGroupedChannels(data.channels);
        setStats({
          totalChannels: data.channels.length,
          totalSources: data.sourceCount || IPTV_SOURCES.length,
          lastUpdated: data.channels[0]?.updatedAt
            ? new Date(data.channels[0].updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            : new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        });
        return true;
      }
      return false;
    } catch (err) {
      console.error("Express cache route fallback failed:", err);
      return false;
    }
  };

  // Parallel raw fetching of primary playlists (ultimate client fallback and force-refresh)
  const loadDirectChannels = async (forceDirect = false) => {
    if (isSyncing) return;
    setIsSyncing(true);

    if (!forceDirect) {
      triggerToast(language === 'bn' ? 'ফায়ারবেস ক্যাশ থেকে চ্যানেল লোড হচ্ছে...' : 'Loading pre-compiled database cache...');
      
      // Try database-cached loads first for near-instant latency
      const firebaseLoaded = await loadChannelsFromFirebase();
      if (firebaseLoaded) {
        setIsSyncing(false);
        triggerToast(language === 'bn' ? 'ফায়ারবেস ক্যাশ থেকে সফলভাবে লোড হয়েছে! ⚡' : 'Durable Firebase cache loaded instantly! ⚡');
        return;
      }

      const apiLoaded = await loadChannelsFromApi();
      if (apiLoaded) {
        setIsSyncing(false);
        triggerToast(language === 'bn' ? 'সার্ভার ক্যাশ থেকে সফলভাবে লোড হয়েছে! ⚡' : 'Server proxy cache loaded instantly! ⚡');
        return;
      }
    }

    triggerToast(language === 'bn' ? 'সরাসরি IPTV সোর্স থেকে চ্যানেল লোড হচ্ছে...' : 'Fetching directly from original sources...');

    const results = await Promise.all(
      IPTV_SOURCES.map(async (src) => {
        try {
          const response = await fetch(src.url);
          if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
          }
          const text = await response.text();
          return parseM3UPlaylist(text, src.id);
        } catch (err) {
          console.error(`Failed to fetch source: ${src.name}`, err);
          return [];
        }
      })
    );

    const allParsed = results.flat();

    if (allParsed.length > 0) {
      const grouped = getGroupedChannels(allParsed);
      setUnfilteredGroupedChannels(grouped);
      setStats({
        totalChannels: grouped.length,
        totalSources: IPTV_SOURCES.length,
        lastUpdated: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
      });
      triggerToast(
        language === 'bn'
          ? `সফলভাবে ${grouped.length}টি চ্যানেল সরাসরি লোড হয়েছে! ⚡`
          : `Successfully loaded ${grouped.length} channels directly! ⚡`
      );
    } else {
      triggerToast(
        language === 'bn'
          ? 'কোনো চ্যানেল লোড করা যায়নি। অনুগ্রহ করে ইন্টারনেট সংযোগ চেক করুন।'
          : 'Could not fetch channels. Please check internet connection.'
      );
    }
    setIsSyncing(false);
  };

  // Load from fast caches on startup
  useEffect(() => {
    loadDirectChannels(false);
  }, []);

  // Parse share links and deep-links on startup
  useEffect(() => {
    if (unfilteredGroupedChannels.length > 0) {
      const params = new URLSearchParams(window.location.search);
      const chParam = params.get('channel') || params.get('ch');
      if (chParam) {
        const decodedId = decodeURIComponent(chParam);
        const match = unfilteredGroupedChannels.find(c => c.id === decodedId || c.name === decodedId);
        if (match) {
          setActiveChannel(match);
          setCurrentView('tv');
          setTimeout(() => {
            const container = document.getElementById('video-container-root');
            if (container) {
              container.scrollIntoView({ behavior: 'smooth' });
            }
          }, 800);
          triggerToast(
            language === 'bn'
              ? `শেয়ারকৃত চ্যানেল লোড হয়েছে: ${match.name} 📺`
              : `Loaded shared channel stream: ${match.name} 📺`
          );
        }
      }
    }
  }, [unfilteredGroupedChannels]);

  // Filter channels in-memory and dynamically trigger responsive view updates
  useEffect(() => {
    let results = [...unfilteredGroupedChannels];

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      results = results.filter(ch => {
        const name = (ch.name || '').toLowerCase();
        const group = (ch.group || '').toLowerCase();
        return name.includes(q) || group.includes(q);
      });
    }

    if (selectedCategory && selectedCategory !== 'All') {
      results = results.filter(ch => ch.group === selectedCategory);
    }

    // Prioritize Sports Channels first dynamically as requested, then sort alphabetically
    results.sort((a, b) => {
      const aIsSports = a.group === 'Sports' ? 1 : 0;
      const bIsSports = b.group === 'Sports' ? 1 : 0;
      if (aIsSports !== bIsSports) {
        return bIsSports - aIsSports; // Sports channel comes first
      }
      return (a.name || '').localeCompare(b.name || '');
    });

    setChannels(results);
  }, [unfilteredGroupedChannels, selectedCategory, searchQuery]);

  // Dynamically compute category channels counter metrics
  useEffect(() => {
    if (unfilteredGroupedChannels.length > 0) {
      const counts: Record<string, number> = {};
      unfilteredGroupedChannels.forEach(ch => {
        const g = ch.group || 'General / Entertainment';
        counts[g] = (counts[g] || 0) + 1;
      });

      const formatted = Object.keys(counts).map(name => ({
        name,
        count: counts[name]
      })).sort((a, b) => b.count - a.count);

      const sum = formatted.reduce((total, cat) => total + cat.count, 0);
      setCategories([{ name: 'All', count: sum }, ...formatted]);
    }
  }, [unfilteredGroupedChannels]);

  const handleManualSync = () => {
    loadDirectChannels(true);
  };

  // Helper trigger for custom notification toasters
  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  };

  // Custom Category grid mappings specifically designed to match Image 1
  const categoriesList = [
    { name: 'All', labelEn: 'All Channels', labelBn: 'সমস্ত চ্যানেল', icon: <Layers className="w-5 h-5" />, bg: 'bg-blue-600' },
    { name: 'News', labelEn: 'News', labelBn: 'খবর', icon: <Newspaper className="w-5 h-5" />, bg: 'bg-blue-600' },
    { name: 'General / Entertainment', labelEn: 'Entertainment', labelBn: 'বিনোদন', icon: <Tv className="w-5 h-5" />, bg: 'bg-blue-600' },
    { name: 'Movies', labelEn: 'Movies', labelBn: 'চলচ্চিত্র', icon: <Film className="w-5 h-5" />, bg: 'bg-blue-600' },
    { name: 'Kids', labelEn: 'Kids', labelBn: 'কার্টুন ও শিশু', icon: <Folder className="w-5 h-5 text-white" />, bg: 'bg-blue-600' },
    { name: 'Documentary', labelEn: 'Infotainment', labelBn: 'ইনফোটেইনমেন্ট', icon: <Info className="w-5 h-5 text-white" />, bg: 'bg-blue-600' },
    { name: 'Music', labelEn: 'MusicCode', labelBn: 'গান ও লাইভ সঙ্গীত', icon: <Music className="w-5 h-5" />, bg: 'bg-blue-600' },
    { name: 'Sports', labelEn: "Sports", labelBn: 'লাইভ খেলাধুলা', icon: <Trophy className="w-5 h-5" />, bg: 'bg-blue-600' }
  ];

  // Helper dictionary checking which circular logo to render
  const circularPopularChannels = channels.slice(0, 10);

  // Helper to determine if a channel is starred/featured (mainstream sports or news)
  const isFeaturedChannel = (ch: IPTVChannelClient): boolean => {
    if (!ch || !ch.name) return false;
    const name = ch.name.toLowerCase();
    const group = (ch.group || '').toLowerCase();
    const featuredKws = [
      'maasranga', 'somoy', 'jamuna', 'independent', 't sports', 'sports', 'cricket', 'gazi', 'gtv', 'rtv', 'ntv', 'channel i', 'btv', 'ekattor', 'atn', 'nagorik', 'deepto', 'star sports', 'tensports', 'star gold', 'sony pix', 'hbo', 'al jazeera', 'bbc', 'cnn', 'music'
    ];
    return featuredKws.some(kw => name.includes(kw) || group.includes(kw));
  };

  const getFilteredChannelsByTab = () => {
    switch (channelsTab) {
      case 'favorites':
        return channels.filter(ch => favorites.includes(ch.id));
      case 'featured':
        return channels.filter(isFeaturedChannel);
      case 'others':
        return channels.filter(ch => !isFeaturedChannel(ch));
      case 'all':
      default:
        return channels;
    }
  };

  const displayedChannels = getFilteredChannelsByTab();
  const pagedChannels = displayedChannels.slice(0, visibleCount);

  return (
    <div className="min-h-screen bg-[#040711] text-[#e2e8f0] flex flex-col justify-between font-sans relative antialiased transition-all duration-300">
      
      {/* -------------------- HEADER NAVBAR (Image 2 representation) -------------------- */}
      <header className="sticky top-0 z-40 bg-[#040711]/95 border-b border-slate-900/40 backdrop-blur-md px-4 py-3.5 shadow-[0_4px_30px_rgba(0,0,0,0.15)] transition duration-200">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          
          {/* Circular Play Button Logo Brand */}
          <div className="flex items-center space-x-3 cursor-pointer" onClick={() => { setSelectedCategory('All'); setSearchQuery(''); }}>
            <div className="w-10 h-10 rounded-xl bg-slate-900 border border-slate-800/80 shadow-md shadow-slate-950/50 flex items-center justify-center transform hover:scale-105 duration-200 relative overflow-hidden group">
               <span className="absolute inset-0 bg-white/5 opacity-0 group-hover:opacity-100 transition duration-200"></span>
               <BrandLogo variant="neon" size={38} />
            </div>
            <span className="text-xl font-extrabold tracking-tight font-sans text-white flex items-center gap-1 leading-none">
              Buffer<span className="bg-gradient-to-r from-blue-600 via-[#0051ff] to-indigo-600 bg-clip-text text-transparent font-black">Free</span>
            </span>
          </div>

          {/* Right Header Navigation Controls Block */}
          <div className="flex items-center gap-1.5 sm:gap-3 flex-wrap justify-end">
            
            {/* Language Switcher Toggle */}
            <div className="flex items-center bg-slate-900/85 p-0.5 rounded-xl border border-slate-800/80 shadow-sm shrink-0">
              <button 
                onClick={() => {
                  setLanguage('en');
                  triggerToast('Language set to English');
                }}
                className={`px-2 py-0.5 sm:px-2.5 sm:py-1 text-[9px] sm:text-[10px] font-black rounded-lg transition-all duration-150 ${
                  language === 'en' 
                    ? 'bg-blue-600 text-white shadow-sm' 
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                EN
              </button>
              <button 
                onClick={() => {
                  setLanguage('bn');
                  triggerToast('ভাষা পরিবর্তন করা হয়েছে: বাংলা');
                }}
                className={`px-2 py-0.5 sm:px-2.5 sm:py-1 text-[9px] sm:text-[10px] font-black rounded-lg transition-all duration-150 ${
                  language === 'bn' 
                    ? 'bg-blue-650 text-white shadow-sm' 
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                বাংলা
              </button>
            </div>

            {/* Total Visitor Counter Badge */}
            <div className="flex items-center space-x-1 px-2 py-0.5 sm:px-3 sm:py-1 bg-blue-950/25 rounded-full border border-blue-500/25 text-[10px] font-bold text-blue-400 shrink-0">
              <span className="w-1 h-1 sm:w-1.5 sm:h-1.5 rounded-full bg-blue-500 animate-pulse"></span>
              <span className="text-slate-400 font-mono text-[8px] sm:text-[9px] uppercase tracking-wider hidden min-[380px]:inline">{language === 'bn' ? 'ভিজিটর:' : 'VISITORS:'}</span>
              <span className="font-mono tracking-tight text-[9px] sm:text-[10px]">{visitorCount !== null ? visitorCount.toLocaleString() : '...'}</span>
            </div>

            {/* Live Indicator Pill Option (Image 2 style) */}
            <div className="hidden min-[430px]:flex items-center space-x-1 px-2 py-0.5 sm:px-3 sm:py-1 bg-red-950/20 rounded-full border border-red-500/30 text-[9px] sm:text-[10px] font-bold text-red-500 tracking-wider shrink-0">
              <span className="w-1 h-1 sm:w-1.5 sm:h-1.5 rounded-full bg-red-500 live-pulse"></span>
              <span>LIVE</span>
            </div>

            {/* Elegant Global Share App Button */}
            <button
              onClick={() => setIsShareModalOpen(true)}
              className="flex items-center space-x-1.5 px-2.5 py-0.5 sm:px-3 sm:py-1 bg-gradient-to-r from-blue-600 to-indigo-600 hover:brightness-110 active:scale-95 text-white text-[9px] sm:text-[10px] font-bold rounded-full transition-all duration-150 shadow-sm shadow-blue-500/10 cursor-pointer shrink-0"
              title={language === 'bn' ? 'অ্যাপস শেয়ার করুন' : 'Share App'}
            >
              <Share2 className="w-3 h-3" />
              <span>{language === 'bn' ? 'শেয়ার' : 'SHARE'}</span>
            </button>

          </div>

        </div>
      </header>

      {/* -------------------- INTERACTIVE TOASTS -------------------- */}
      {toastMessage && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-bold text-xs py-3 px-6 rounded-full shadow-lg shadow-blue-500/25 border border-white/10 flex items-center space-x-2.5 backdrop-blur-md">
          <Zap className="w-4 h-4 animate-pulse text-amber-300 fill-amber-300/20" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* -------------------- MAIN APP STAGE -------------------- */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-5 pb-24 space-y-6">

        {/* -------------------- ACTIVE VIDEO PLAYER WRAPPER (Image 2 representation) -------------------- */}
        {activeChannel ? (
          <div className={`rounded-3xl p-4 sm:p-5 border transition duration-300 shadow-[0_12px_40px_rgba(37,99,235,0.06)] dark:shadow-[0_12px_40px_rgba(0,0,0,0.5)] ${isDarkMode ? 'bg-[#0d1326] border-slate-800/80' : 'bg-white border-slate-200/50'}`} id="video-container-root">
            
            {/* True custom stream client viewport */}
            <CustomPlayer channel={activeChannel} language={language} />

            {/* Downside Meta parameters (Maasranga style from Image 2) */}
            <div className="pt-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-t border-slate-100 dark:border-slate-800/60 mt-4">
              <div className="flex items-center space-x-3.5">
                <ChannelLogo name={activeChannel.name} logoUrl={activeChannel.logo} className="w-12 h-12" />
                <div>
                  <div className="flex items-center space-x-1.5">
                    <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 tracking-tight leading-tight">{activeChannel.name}</h2>
                    <button
                      onClick={(e) => toggleFavorite(activeChannel.id, e)}
                      className="p-1 rounded-full text-slate-400 hover:text-amber-500 hover:bg-slate-800 transition duration-150 relative z-10 scale-95"
                      title={favorites.includes(activeChannel.id) ? "Remove from Favorites" : "Add to Favorites"}
                    >
                      <Star className={`w-4.5 h-4.5 ${favorites.includes(activeChannel.id) ? 'fill-amber-400 text-amber-550' : 'text-slate-400'}`} />
                    </button>
                  </div>
                  <p className="text-xs text-blue-600 dark:text-blue-400 font-bold mt-1 tracking-wide">{activeChannel.group}</p>
                </div>
              </div>

              {/* Server indicator and Close control blocks */}
              <div className="flex items-center space-x-3 self-stretch sm:self-auto justify-between sm:justify-end">
                
                {/* Dynamic multi-source servers indicator pills */}
                <div className="flex flex-wrap items-center gap-1.5 max-w-full">
                  {activeChannel.servers && activeChannel.servers.length > 0 ? (
                    activeChannel.servers.map((srv: any, idx: number) => {
                      const isCurrent = activeChannel.streamToken === srv.streamToken;
                      return (
                        <button
                          key={srv.id}
                          onClick={() => {
                            setActiveChannel({
                              ...activeChannel,
                              streamToken: srv.streamToken,
                              sourceId: srv.sourceId
                            });
                            triggerToast(
                              language === 'bn' 
                                ? `সার্ভার ${idx + 1} পরিবর্তন করা হচ্ছে` 
                                : `Switched to Server ${idx + 1}`
                            );
                          }}
                          className={`px-3 py-1.5 text-[11px] font-bold rounded-xl transition duration-150 border cursor-pointer select-none ${
                            isCurrent
                              ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white border-blue-500 shadow-sm shadow-blue-500/10'
                              : isDarkMode
                                ? 'bg-slate-900/80 hover:bg-slate-800 text-slate-300 border-slate-800'
                                : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200/50'
                          }`}
                          title={srv.sourceName}
                        >
                          {language === 'bn' ? `সার্ভার: ${idx + 1}` : `Server ${idx + 1}`}
                        </button>
                      );
                    })
                  ) : (
                    <div className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-4 py-2 text-xs font-bold rounded-xl flex items-center space-x-1 hover:brightness-110 shadow-sm shadow-blue-500/20 duration-150 cursor-pointer">
                      <span>{language === 'bn' ? 'সার্ভার: ১ নম্বর' : 'Server: Server 1'}</span>
                    </div>
                  )}
                </div>

                {/* Extra utility player control keys */}
                <div className="flex items-center space-x-1.5">
                  <button 
                    onClick={() => {
                      // Trigger native player full elements toggle
                      const videoEl = document.querySelector('video');
                      if (videoEl) {
                        videoEl.requestFullscreen().catch(err => console.log(err));
                      }
                    }}
                    className={`p-2 rounded-xl transition duration-200 border ${isDarkMode ? 'bg-slate-900 border-slate-800/60 text-slate-300 hover:text-white' : 'bg-slate-50 border-slate-200/70 text-slate-600 hover:text-slate-900'}`}
                    title="Fullscreen Mode"
                  >
                    <Maximize2 className="w-4 h-4" />
                  </button>

                  <button 
                    onClick={() => setActiveChannel(null)}
                    className="p-2 bg-red-50 text-red-500 hover:bg-red-100 dark:bg-red-950/20 dark:text-red-400 rounded-xl transition duration-200"
                    title="Close Video Stream"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

              </div>

            </div>
          </div>
        ) : null}

        {/* -------------------- DYNAMIC SWAPPABLE SUB-PAGES STRUCTURE -------------------- */}

        {/* VIEW 1: HOME DISCOVERY PAGE */}
        {currentView === 'home' && (
          <div className="space-y-6 animate-fade-in">
            {/* Onboarding Promo Hero Banner when player is folded or closed */}
            {!activeChannel && (
              <div className="relative overflow-hidden rounded-3xl h-52 sm:h-64 bg-slate-950 flex items-center p-6 sm:p-10 shadow-2xl group border border-slate-900/50">
                <div className="absolute inset-0 z-0 opacity-45 group-hover:scale-105 duration-700">
                  <img 
                    src="https://images.unsplash.com/photo-1540747737956-378724044432?auto=format&fit=crop&w=1200&q=80" 
                    alt="Sports Stadium" 
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute inset-0 bg-gradient-to-r from-black via-black/85 to-transparent"></div>
                </div>

                <div className="relative z-10 max-w-md space-y-2.5">
                  <span className="text-white text-[10px] font-black uppercase tracking-widest bg-gradient-to-r from-blue-600 to-indigo-600 px-3 py-1 rounded-full border border-blue-500/25">
                    {language === 'bn' ? 'বিশ্বকাপ স্পেকটাকুলার' : 'WORLD CUP SPECTACULAR'}
                  </span>
                  <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight leading-none uppercase">
                    {language === 'bn' 
                      ? 'বাফারফ্রি লাইভ টিভি ও স্পোর্টস - Watch BDIX IPTV, Sports & Bangla Live TV' 
                      : 'BufferFree Live TV - Watch BDIX IPTV, Sports & Live Cricket Free'}
                  </h1>
                  <p className="text-xs text-slate-300 leading-normal">
                    {language === 'bn' 
                      ? 'পেশাদার ফুটবল লীগ, স্থানীয় cricket খেলা এবং গ্লোবাল নিউজ নিরাপদে কোন রকম বাফারিং ছাড়াই ১০০% ফ্রি দেখুন।' 
                      : 'Stream professional football leagues, local cricket and global news TV networks safely, buffer-free and 100% free.'}
                  </p>
                </div>
              </div>
            )}

            {/* Trending Event Promotion Card */}
            <div className={`rounded-3xl overflow-hidden shadow-lg border h-28 sm:h-36 relative flex items-center p-6 ${isDarkMode ? 'border-slate-800/20' : 'border-slate-200'}`}>
              <div className="absolute inset-0 z-0">
                <img 
                  src="https://images.unsplash.com/photo-1508098682722-e99c43a406b2?auto=format&fit=crop&w=1200&q=80" 
                  alt="Soccer Stadium" 
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-blue-700/90 via-indigo-805/95 to-slate-900/95"></div>
              </div>
              <div className="relative z-10 space-y-1.5">
                <span className="text-[9px] uppercase tracking-wider font-extrabold text-blue-200 font-mono">
                  {language === 'bn' ? 'জনপ্রিয় খেলার ইভেন্ট' : 'TRENDING SPORTS EVENT'}
                </span>
                <h3 className="text-white text-base sm:text-xl font-bold tracking-tight">
                  {language === 'bn' ? 'কোপা ও ইউরো লাইভ চ্যাম্পিয়নশিপ স্পেশাল চ্যানেল' : 'Copa & Euro Live Championships Special Channel'}
                </h3>
                <p className="text-[11px] text-blue-105 opacity-90 font-light leading-snug">
                  {language === 'bn' 
                    ? 'স্ট্রিম শুরু করতে নিচের কুইক পোর্টাল বা টিভি চ্যানেল ট্যাব ব্যবহার করুন।' 
                    : 'Switch to Channels tab or click on any popular stream below to start broadcasting.'}
                </p>
              </div>
            </div>

            {/* Interactive Live Sports Matches Today Scoreboard */}
            <LiveSportsHub 
              channels={unfilteredGroupedChannels}
              language={language}
              onSelectChannel={(ch) => {
                setActiveChannel(ch);
                const container = document.getElementById('video-container-root');
                if (container) {
                  container.scrollIntoView({ behavior: 'smooth' });
                }
                triggerToast(language === 'bn' ? `${ch.name} স্ট্রিম লোড হচ্ছে...` : `Tuning in to ${ch.name}...`);
              }}
            />

            {/* Preferred Favorites Panel */}
            <div className="space-y-3">
              <div className="flex items-center space-x-2">
                <span className="text-amber-500 font-extrabold text-sm font-sans">★</span>
                <span className="text-[11px] font-extrabold tracking-wider uppercase text-slate-400">
                  {language === 'bn' ? 'আমার প্রিয় চ্যানেলসমূহ' : 'MY FAVORITE CHANNELS'}
                </span>
              </div>

              {favorites.length > 0 ? (
                <div className="flex items-center space-x-4 overflow-x-auto pb-4 pt-1 -mx-2 px-2 scrollbar-none">
                  {channels.filter(ch => favorites.includes(ch.id)).map((ch) => {
                    const isPlaying = activeChannel?.id === ch.id;
                    return (
                      <div 
                        key={`home-fav-${ch.id}`}
                        onClick={() => {
                          setActiveChannel(ch);
                          const container = document.getElementById('video-container-root');
                          if (container) { container.scrollIntoView({ behavior: 'smooth' }); }
                          triggerToast(language === 'bn' ? `${ch.name} স্ট্রিম করা শুরু হচ্ছে` : `Loading ${ch.name}...`);
                        }}
                        className="flex flex-col items-center shrink-0 cursor-pointer group"
                      >
                        <div className={`relative w-15 h-15 rounded-full flex items-center justify-center p-1 transition duration-300 shadow-sm bg-[#0f162d] border border-slate-800 ${
                          isPlaying 
                            ? 'ring-4 ring-blue-600 scale-105 shadow-md shadow-blue-500/20' 
                            : 'group-hover:scale-105 group-hover:border-blue-500'
                        }`}>
                          <span className="absolute bottom-0.5 right-0.5 w-3 h-3 rounded-full bg-emerald-500 border-2 border-[#0f162d] live-pulse"></span>
                          <ChannelLogo name={ch.name} logoUrl={ch.logo} className="w-full h-full rounded-full" />
                        </div>
                        <span className={`text-[10px] font-sans font-bold text-center truncate max-w-[75px] mt-1.5 duration-150 ${
                          isPlaying ? 'text-blue-400 font-extrabold' : 'text-slate-400 group-hover:text-blue-400'
                        }`}>
                          {ch.name}
                        </span>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="p-5 rounded-2xl border border-dashed border-slate-800 bg-[#070b1a] text-center space-y-2.5">
                  <p className="text-xs text-slate-400 font-medium">
                    {language === 'bn' 
                      ? 'আপনার পছন্দের কোনো চ্যানেল প্রিয় তালিকায় যোগ করা নেই।' 
                      : 'You have not added any channels to your favorites yet.'}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {language === 'bn'
                      ? 'চ্যানেল ট্যাবে যান এবং প্রিয় চ্যানেল পাশে থাকা স্টার (★) চিহ্নে ক্লিক করুন।'
                      : 'Go to the TV Portal and click the star (★) icon next to any channel to add it here.'}
                  </p>
                  <button
                    onClick={() => setCurrentView('tv')}
                    className="px-4 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-extrabold text-[10px] uppercase tracking-wider transition-all duration-150 transform hover:scale-102 cursor-pointer inline-block"
                  >
                    {language === 'bn' ? 'টিভি চ্যানেলসমূহ দেখুন' : 'Explore TV Portal'}
                  </button>
                </div>
              )}
            </div>

            {/* BufferFree Intelligent Bulletins Board */}
            <div className={`p-5 rounded-3xl border ${isDarkMode ? 'bg-[#0b1022] border-slate-900/60' : 'bg-white border-slate-200/50'} space-y-4 shadow-lg shadow-black/30`}>
              <div className="flex items-center space-x-2.5">
                <div className="p-2 bg-blue-650/15 text-blue-600 dark:text-blue-400 rounded-xl">
                  <Info className="w-5 h-5 text-blue-500 animate-pulse" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white leading-tight">
                    {language === 'bn' ? 'বাফারফ্রি স্মার্ট নির্দেশিকা ও ব্রডকাস্ট নোটিশ বোর্ড' : 'BufferFree Intelligent Guidelines & Notices'}
                  </h3>
                  <p className="text-[10px] text-slate-500 uppercase tracking-widest mt-0.5 font-semibold">
                    {language === 'bn' ? 'উন্নত ক্যাশিং ও স্ট্রিমিং নিয়ন্ত্রণ প্যানেল' : 'Advanced Caching & Streaming Controls'}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 pt-1.5">
                {/* Notice Card 1 */}
                <div className={`p-4 rounded-2xl border transition duration-150 flex items-start space-x-3 ${isDarkMode ? 'bg-[#0f172a] border-slate-900 hover:border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                  <Zap className="w-4 h-4 text-orange-500 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <h4 className="text-xs font-bold text-slate-808 dark:text-slate-200 uppercase tracking-tight">
                      {language === 'bn' ? 'মাল্টি-সার্ভার প্রোটোকল' : 'Multi-Server Redundancy'}
                    </h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-normal">
                      {language === 'bn' 
                        ? 'চ্যানেল বাফারিং করলে প্লেয়ারের নিচের অল্টারনেティブ সার্ভার বাটন সিলেক্ট করুন। প্রতিটি স্ট্রিমে ব্যাকআপ লোড করা আছে।'
                        : 'If live streams take too long to start, trigger any alternative server options listed under the active player.'}
                    </p>
                  </div>
                </div>

                {/* Notice Card 2 */}
                <div className={`p-4 rounded-2xl border transition duration-150 flex items-start space-x-3 ${isDarkMode ? 'bg-[#0f172a] border-slate-900 hover:border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                  <Activity className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-tight">
                      {language === 'bn' ? 'বাফারিং রিডাকশন টিপস' : 'Buffering Reduction'}
                    </h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-normal">
                      {language === 'bn' 
                        ? 'পিকচার-ইন-পিকচার মোড বা ফুলস্ক্রীন প্লেয়ার ওপেন করুন। আপনার লোকাল ব্রডব্যান্ড নেটওয়ার্কের স্পিড BDIX ক্যাশিং ব্যবহার করে গতি বাড়ায়।'
                        : 'Unlock picture-in-picture mode or open fullscreen layout. Local ISP BDIX connections increase stream loading speeds.'}
                    </p>
                  </div>
                </div>

                {/* Notice Card 3 */}
                <div className={`p-4 rounded-2xl border transition duration-150 flex items-start space-x-3 ${isDarkMode ? 'bg-[#0f172a] border-slate-900 hover:border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                  <RefreshCcw className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <h4 className="text-xs font-bold text-slate-850 dark:text-slate-202 uppercase tracking-tight">
                      {language === 'bn' ? 'ডাটাবেস রিয়েল-টাইম আপডেট' : 'Real-time Playlist Sync'}
                    </h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-normal">
                      {language === 'bn' 
                        ? 'কোনো চ্যানেল অফলাইন থাকলে "সার্ভার রিফ্রেস করুন" বাটনে ক্লিক করে ২ থেকে ৫ সেকেন্ডের মাঝে রিফ্রেশ ফাইল আপডেট করুন।'
                        : 'Sync latest IPTV indexes with "Refresh Node DB" to update source caches automatically in case of temporary blackouts.'}
                    </p>
                  </div>
                </div>

                {/* Notice Card 4 */}
                <div className={`p-4 rounded-2xl border transition duration-150 flex items-start space-x-3 ${isDarkMode ? 'bg-[#0f172a] border-slate-900 hover:border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                  <Clock className="w-4 h-4 text-pink-500 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <h4 className="text-xs font-bold text-slate-800 dark:text-slate-202 uppercase tracking-tight">
                      {language === 'bn' ? 'নিরাপদ ছায়া ফিল্টার' : 'Tokenized Shadow Filtering'}
                    </h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-normal">
                      {language === 'bn' 
                        ? 'প্রতিটি লাইভ টেলিভিশন স্ট্রিমের আসল ইউআরএল স্ক্র্যাপ বা চুরি হওয়া থেকে আটকাতে ব্যাকএন্ডে টোকেনাইজড ছায়ার মাধ্যমে নিরাপদ থাকে।'
                        : 'The underlying URLs of high-definition global television streams are shielded cleanly against scraping using secure XOR hashes.'}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Quick access cards */}
            <div className="grid grid-cols-2 gap-4">
              <button
                onClick={() => setCurrentView('tv')}
                className={`p-5 rounded-2xl border ${isDarkMode ? 'border-slate-900 bg-gradient-to-br from-[#0c1325]/80 to-[#101b38]/85 hover:border-blue-500/40' : 'border-slate-200 bg-slate-50 hover:border-blue-400'} text-left transition group active:scale-95 cursor-pointer`}
              >
                <Tv className="w-7 h-7 text-blue-500 mb-2.5 group-hover:scale-105 duration-200" />
                <h4 className="text-xs sm:text-sm font-black text-slate-800 dark:text-white">{language === 'bn' ? 'লাইভ টিভি পোর্টাল' : 'Direct TV Playlists'}</h4>
                <p className="text-[10px] text-slate-400 mt-1">{language === 'bn' ? 'সকল বাংলা খবর ও স্পোর্টস' : 'Browse live television streams'}</p>
              </button>

              <button
                onClick={() => setCurrentView('categories')}
                className={`p-5 rounded-2xl border ${isDarkMode ? 'border-slate-900 bg-gradient-to-br from-[#0c1325]/80 to-[#101b38]/85 hover:border-indigo-500/40' : 'border-slate-200 bg-slate-50 hover:border-indigo-400'} text-left transition group active:scale-95 cursor-pointer`}
              >
                <Grid className="w-7 h-7 text-indigo-400 mb-2.5 group-hover:scale-105 duration-200" />
                <h4 className="text-xs sm:text-sm font-black text-slate-800 dark:text-white">{language === 'bn' ? 'ক্যাটাগরি ডিরেক্টরি' : 'Category Directory'}</h4>
                <p className="text-[10px] text-slate-400 mt-1">{language === 'bn' ? 'ফিল্টারড নোড এবং গ্রুপ' : 'Sports, entertainment & kids '}</p>
              </button>
            </div>

            {/* Developer Spotlight Card */}
            <div className="relative overflow-hidden rounded-3xl p-5 border border-slate-900 bg-gradient-to-r from-blue-950/20 via-indigo-950/10 to-slate-950/70 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xl">
              <div className="absolute inset-0 bg-blue-500/5 blur-2xl rounded-full -top-10 -left-10 pointer-events-none"></div>
              <div className="flex items-center space-x-4 relative z-10 text-center sm:text-left flex-col sm:flex-row">
                <div className="w-12 h-12 rounded-full bg-gradient-to-r from-blue-500 to-indigo-600 flex items-center justify-center font-black text-white text-md shadow-lg shadow-blue-500/30 shrink-0 mb-3 sm:mb-0">
                  SA
                </div>
                <div>
                  <h4 className="text-xs sm:text-sm font-extrabold text-white">
                    {language === 'bn' ? 'বাফারফ্রি প্ল্যাটফর্মের পিছনের কারিগর' : 'Behind BufferFree Platform'}
                  </h4>
                  <p className="text-[11px] text-slate-400 mt-1 leading-normal max-w-sm">
                    {language === 'bn' 
                      ? 'অত্যাধুনিক বাফার-মুক্ত BDIX লাইভ টিভি প্রযুক্তি সংবলিত এই ওয়েবসাইটটি তৈরি করেছেন সোহেল আহাম্মদ।' 
                      : 'This advanced buffer-free BDIX Live TV web portal was built by Sohel Ahammad.'}
                  </p>
                </div>
              </div>
              <a 
                href="https://t.me/blshadaw25" 
                target="_blank" 
                rel="noopener noreferrer" 
                className="shrink-0 relative z-10 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-850 border border-slate-800 text-white font-bold text-xs flex items-center space-x-2 transition duration-250 active:scale-95 shadow hover:border-blue-500/40"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-blue-500 live-pulse"></span>
                <span>
                  {language === 'bn' ? 'সোহেল আহাম্মদ' : 'Sohel Ahammad'}
                </span>
                <ChevronRight className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        )}

        {/* VIEW 2: ALL TV PLAYLISTS */}
        {currentView === 'tv' && (
          <div className="space-y-5 animate-fade-in">
            {/* SEO Headers Grid */}
            <div className={`p-5 rounded-3xl border ${isDarkMode ? 'bg-[#0b1022] border-slate-900/60' : 'bg-white border-slate-200/50'} space-y-1`}>
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                {language === 'bn' ? 'সকল লাইভ টিভি চ্যানেল ও BDIX আইপিটিভি প্লেলিস্ট' : 'All Live TV Channels & BDIX IPTV Playlists'}
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-sans">
                {language === 'bn' 
                  ? 'জিটিভি, টি স্পোর্টস সহ দেশের সকল জনপ্রিয় স্পোর্টস, খবর ও সিনেমা টিভি চ্যানেল লাইভ দেখুন সম্পূর্ণ বাফার ছাড়া।' 
                  : 'Stream high-speed BDIX live sports, cricket matches, entertainment, and global news networks absolutely free.'}
              </p>
            </div>

            {/* Search and Filters Console */}
            <div className="space-y-4">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                <input 
                  type="text"
                  placeholder={language === 'bn' ? 'খেলাধুলা, খবর, লাইভ টিভি চ্যানেল খুঁজুন...' : 'Search sports, news, live channels...'}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className={`w-full text-xs border rounded-2xl pl-11 pr-5 py-3.5 outline-none duration-200 ${
                    isDarkMode 
                      ? 'bg-[#0f152a] border-slate-800 text-slate-100 focus:border-blue-500/80 shadow-[inset_0_1px_2px_rgba(0,0,0,0.4)]' 
                      : 'bg-white border-slate-200 text-slate-800 focus:border-blue-600 focus:ring-1 focus:ring-blue-600 shadow-sm shadow-blue-500/5'
                  }`}
                />
                {searchQuery && (
                  <button onClick={() => setSearchQuery('')} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400">
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Scrolling Category Pill Row inside TV View */}
              <div className="flex items-center space-x-1.5 overflow-x-auto pb-1 -mx-1 px-1 scrollbar-none">
                {categoriesList.map((cat, idx) => {
                  const isSelected = selectedCategory === cat.name;
                  return (
                    <button
                      key={`pill-${idx}`}
                      onClick={() => {
                        setSelectedCategory(cat.name);
                        triggerToast(language === 'bn' ? `শ্রেণী: ${cat.labelBn}` : `Category: ${cat.labelEn}`);
                      }}
                      className={`px-3.5 py-1.5 rounded-full text-[11px] font-bold shrink-0 transition cursor-pointer select-none ${
                        isSelected 
                          ? 'bg-blue-600 text-white shadow-sm font-black' 
                          : 'bg-slate-100 border border-slate-200 text-slate-500 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-405 hover:text-slate-800 dark:hover:text-slate-200'
                      }`}
                    >
                      {language === 'bn' ? cat.labelBn : cat.labelEn}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Channels Grid Section Wrapper */}
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center space-x-1.5 font-sans">
                  <Layers className="w-4 h-4 text-blue-550" />
                  <span className={`text-[11px] font-extrabold tracking-wider uppercase ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                    {language === 'bn' 
                      ? `টিভি স্ট্রিমসমূহ (${selectedCategory === 'All' ? 'সব' : (categoriesList.find(c => c.name === selectedCategory)?.labelBn ?? selectedCategory)})` 
                      : `TV PLAYLISTS (${selectedCategory === 'All' ? 'All' : (categoriesList.find(c => c.name === selectedCategory)?.labelEn ?? selectedCategory)})`}
                  </span>
                </div>
                
                <button 
                  onClick={handleManualSync}
                  disabled={isSyncing}
                  className="text-[11px] font-bold text-slate-500 dark:text-slate-404 hover:text-blue-500 dark:hover:text-blue-400 flex items-center space-x-1 transition select-none disabled:opacity-40 cursor-pointer"
                >
                  <RefreshCcw className={`w-3 h-3 ${isSyncing ? 'animate-spin' : ''}`} />
                  <span>{language === 'bn' ? 'সার্ভার রিফ্রেস করুন' : 'Refresh Node DB'}</span>
                </button>
              </div>

              {/* Dynamic channels Tab Switcher WITH requested "Other Channels" options tab */}
              <div className="flex flex-wrap items-center bg-slate-950/70 p-1 border border-slate-900 rounded-2xl gap-1 shadow-inner">
                <button
                  onClick={() => setChannelsTab('all')}
                  className={`flex-1 px-3 py-2 rounded-xl text-xs font-bold transition duration-150 select-none cursor-pointer flex items-center justify-center space-x-1.5 ${
                    channelsTab === 'all'
                      ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow'
                      : 'text-slate-450 hover:text-slate-200'
                  }`}
                >
                  <span>{language === 'bn' ? 'সমস্ত লাইভ চ্যানেল' : 'All Streams'}</span>
                  <span className="px-1.5 py-0.5 rounded-md text-[9px] font-extrabold bg-white/20 text-white">
                    {channels.length}
                  </span>
                </button>

                <button
                  onClick={() => setChannelsTab('favorites')}
                  className={`flex-1 px-3 py-2 rounded-xl text-xs font-bold transition duration-150 select-none cursor-pointer flex items-center justify-center space-x-1.5 ${
                    channelsTab === 'favorites'
                      ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow'
                      : 'text-slate-450 hover:text-slate-200'
                  }`}
                >
                  <Star className={`w-3.5 h-3.5 ${channelsTab === 'favorites' ? 'text-amber-300 fill-amber-300' : 'text-amber-500 fill-amber-500/25'}`} />
                  <span>{language === 'bn' ? 'আমার প্রিয়' : 'Favorites'}</span>
                  <span className="px-1.5 py-0.5 rounded-md text-[9px] font-extrabold bg-white/20 text-white">
                    {channels.filter(ch => favorites.includes(ch.id)).length}
                  </span>
                </button>

                <button
                  onClick={() => setChannelsTab('featured')}
                  className={`flex-1 px-3 py-2 rounded-xl text-xs font-bold transition duration-150 select-none cursor-pointer flex items-center justify-center space-x-1.5 ${
                    channelsTab === 'featured'
                      ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow'
                      : 'text-slate-450 hover:text-slate-200'
                  }`}
                >
                  <span className="text-amber-400">★</span>
                  <span>{language === 'bn' ? 'জনপ্রিয়' : 'Featured'}</span>
                  <span className="px-1.5 py-0.5 rounded-md text-[9px] font-extrabold bg-white/20 text-white">
                    {channels.filter(isFeaturedChannel).length}
                  </span>
                </button>

                <button
                  onClick={() => setChannelsTab('others')}
                  className={`flex-1 px-3 py-2 rounded-xl text-xs font-bold transition duration-150 select-none cursor-pointer flex items-center justify-center space-x-1.5 ${
                    channelsTab === 'others'
                      ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow'
                      : 'text-slate-450 hover:text-slate-200'
                  }`}
                  id="other-channels-tab-option"
                >
                  <span>{language === 'bn' ? 'অন্যান্য চ্যানেলসমূহ' : 'Other Channels'}</span>
                  <span className="px-1.5 py-0.5 rounded-md text-[9px] font-extrabold bg-white/20 text-white">
                    {channels.filter(ch => !isFeaturedChannel(ch)).length}
                  </span>
                </button>
              </div>

              {/* Cards Grid */}
              <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
                {pagedChannels.map((ch) => {
                  const isPlaying = activeChannel?.id === ch.id;
                  return (
                    <div
                      key={ch.id}
                      className={`rounded-2xl p-3 flex flex-col justify-between transition-all duration-300 border ${
                        isPlaying 
                          ? 'bg-[#f0f4ff] border-blue-500 dark:bg-gradient-to-b dark:from-[#0d162f] dark:to-[#080d1a] dark:border-blue-500 scale-[1.015]' 
                          : 'bg-white border-slate-200 dark:bg-[#0c1325] dark:border-slate-900/65 hover:scale-[1.015] hover:border-slate-350 dark:hover:border-slate-800'
                      }`}
                    >
                      <div className="flex justify-between items-start pb-2.5">
                        <div className="flex items-start space-x-2.5 overflow-hidden flex-1 mt-0.5">
                          <ChannelLogo name={ch.name} logoUrl={ch.logo} className="w-12 h-12" />

                          <div className="overflow-hidden space-y-0.5 flex-1 font-sans">
                            <h4 className={`text-xs font-bold leading-tight truncate uppercase tracking-tight ${
                              isPlaying ? 'text-blue-600 dark:text-blue-400 font-extrabold' : 'text-slate-800 dark:text-slate-200'
                            }`}>
                              {ch.name}
                            </h4>
                            <div className="flex items-center space-x-1 text-slate-500 dark:text-slate-400 text-[10px] pt-1">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0"></span>
                              <span className="truncate">{ch.group || 'Live TV'}</span>
                            </div>
                          </div>
                        </div>

                        <button
                          onClick={(e) => toggleFavorite(ch.id, e)}
                          className="p-1 rounded-full text-slate-400 hover:text-amber-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition duration-150 ml-1 shrink-0 scale-90"
                          title={favorites.includes(ch.id) ? "Remove from Favorites" : "Add to Favorites"}
                        >
                          <Star className={`w-4 h-4 ${favorites.includes(ch.id) ? 'fill-amber-400 text-amber-500 font-black' : 'text-slate-400/80 hover:text-amber-500'}`} />
                        </button>
                      </div>

                      <div className="flex items-center space-x-1.5 mt-2">
                        <button 
                          onClick={() => {
                            setActiveChannel(ch);
                            const container = document.getElementById('video-container-root');
                            if (container) { container.scrollIntoView({ behavior: 'smooth' }); }
                          }}
                          className={`flex-1 text-center py-2 rounded-xl text-[10px] font-bold tracking-wider duration-150 uppercase transition cursor-pointer select-none ${
                            isPlaying 
                              ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow' 
                              : 'bg-slate-105 text-slate-700 dark:bg-[#1b253b] dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-[#233252]'
                          }`}
                        >
                          {isPlaying 
                            ? (language === 'bn' ? 'চলছে' : 'Streaming') 
                            : (language === 'bn' ? 'স্ট্রিম দেখুন' : 'Watch')}
                        </button>
                        
                        <button
                          onClick={(e) => handleShareChannel(ch, e)}
                          className="px-2.5 py-2 rounded-xl bg-slate-105 text-slate-500 hover:text-blue-500 dark:bg-[#1b253b] dark:text-slate-300 dark:hover:text-blue-400 border border-slate-200 dark:border-slate-800 hover:border-blue-500/35 transition duration-150 cursor-pointer select-none shrink-0"
                          title={language === 'bn' ? 'চ্যানেল লিংক শেয়ার করুন' : 'Share Channel Link'}
                        >
                          <Share2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}

                {displayedChannels.length > visibleCount && (
                  <div className="col-span-full flex justify-center pt-4">
                    <button
                      type="button"
                      onClick={() => setVisibleCount(prev => prev + 60)}
                      className="px-6 py-3 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-extrabold text-xs tracking-wider uppercase shadow-md shadow-blue-500/15 hover:brightness-110 active:scale-95 transition-all duration-150 cursor-pointer"
                    >
                      {language === 'bn' ? 'আরও চ্যানেল লোড করুন' : 'Load More Channels'}
                    </button>
                  </div>
                )}
                
                {displayedChannels.length === 0 && (
                  <div className="col-span-full py-12 text-center text-slate-400 font-sans animate-fade-in">
                    <Activity className="w-8 h-8 text-blue-500 animate-spin mx-auto mb-2" />
                    <p className="text-xs font-semibold">
                      {language === 'bn' ? 'কোনো চ্যানেল পাওয়া যায়নি।' : 'No active streams found matching filters.'}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* VIEW 3: CATEGORIES DIRECTORY */}
        {currentView === 'categories' && (
          <div className="space-y-4 animate-fade-in">
            <div className={`p-5 rounded-3xl border ${isDarkMode ? 'bg-[#0b1022] border-slate-900/60' : 'bg-white border-slate-200/50'} mb-2 space-y-1`}>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white leading-tight tracking-tight">
                {language === 'bn' ? 'বাফারফ্রি আইপিটিভি ক্যাটাগরি ও জেনার ডিরেক্টরি' : 'BufferFree IPTV Categories & Genre Directory'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-sans">
                {language === 'bn' 
                  ? 'খেলাধুলা, খবর, মুভি এবং বিনোদন লাইভ ক্যাটাগরি সিলেক্ট করে দ্রুত আপনার পছন্দের স্ট্রিম ক্যাশ খুঁজুন।' 
                  : 'Select your preferred streaming genre including Premium Live Sports, BD National Media, Infotainment, and Entertainment.'}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {categoriesList.map((cat, idx) => {
                const isSelected = selectedCategory === cat.name;
                const matchCount = cat.name === 'All' ? channels.length : channels.filter(c => c.group === cat.name).length;
                return (
                  <div
                    key={`grid-cat-${idx}`}
                    onClick={() => {
                      setSelectedCategory(cat.name);
                      setSearchQuery('');
                      setCurrentView('tv');
                      triggerToast(
                        language === 'bn' 
                          ? `ক্যাটাগরি: ${cat.labelBn}` 
                          : `Category filter: ${cat.labelEn}`
                      );
                    }}
                    className={`flex items-center justify-between p-4 rounded-2xl border transition duration-150 cursor-pointer bg-white dark:bg-[#0e162d] hover:bg-slate-50 dark:hover:bg-[#131d3b] border-slate-200 dark:border-slate-900/80 shadow ${
                      isSelected ? 'ring-2 ring-blue-500 border-blue-500' : ''
                    }`}
                  >
                    <div className="flex items-center space-x-3.5">
                      <div className="w-10 h-10 rounded-full flex items-center justify-center bg-blue-50 dark:bg-blue-950/45 text-blue-600 dark:text-blue-400 transition duration-250">
                        {cat.icon}
                      </div>

                      <div className="text-left font-sans">
                        <span className="text-xs font-extrabold text-slate-800 dark:text-slate-200 block">
                          {cat.labelBn}
                        </span>
                        <span className="text-[9px] font-semibold text-slate-400 uppercase tracking-wider block mt-0.5 font-mono">
                          {cat.labelEn}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center space-x-2">
                      <span className="text-[9px] font-bold bg-blue-100 text-blue-700 dark:bg-[#141e3d] dark:text-blue-400 px-2 py-0.5 rounded-full">
                        {matchCount} {language === 'bn' ? 'টি' : 'TV'}
                      </span>
                      <ChevronRight className="w-4 h-4 text-slate-500" />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* VIEW 4: DEVELOPMENT LOGS */}
        {currentView === 'logs' && (
          <div className="space-y-5 animate-fade-in">
            <div className={`p-5 rounded-3xl border flex flex-col md:flex-row md:items-center justify-between mb-2 gap-4 ${isDarkMode ? 'bg-[#0b1022] border-slate-900/60' : 'bg-white border-slate-200/50'}`}>
              <div>
                <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white leading-tight tracking-tight">
                  {language === 'bn' ? 'আইপিটিভি গেটওয়ে ও লোকাল সোর্স নোড মনিটর' : 'IPTV Gateway Performance & Node Diagnostics'}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-sans">
                  {language === 'bn' 
                    ? 'রিয়েল-টাইম বিডিআইএক্স সোর্স নোড ল্যাটেন্সি, মাল্টি-সার্ভার কানেকশন স্পীড এবং ব্যাকএন্ড স্ট্যাটাস ট্র্যাক করুন।' 
                    : 'Monitor real-time host nodes response speeds, latency updates, and secured proxy connection statuses.'}
                </p>
              </div>

              <button 
                onClick={handleManualSync}
                disabled={isSyncing}
                className="px-4 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-black text-xs rounded-xl flex items-center space-x-1.5 hover:brightness-105 transition cursor-pointer disabled:opacity-50 shrink-0 self-start md:self-auto"
              >
                <RefreshCcw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                <span>{language === 'bn' ? 'আইপিটিভি সার্ভার সিঙ্ক' : 'Sync Playlists'}</span>
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3.5 rounded-xl bg-white dark:bg-[#0b1022] border border-slate-200 dark:border-slate-900/60 font-sans">
                <span className="text-[9px] uppercase text-slate-500 font-bold block">{language === 'bn' ? 'মোট টিভি চ্যানেল' : 'Total Channels'}</span>
                <span className="text-lg font-extrabold text-blue-600 dark:text-blue-400">{stats.totalChannels}</span>
              </div>
              <div className="p-3.5 rounded-xl bg-white dark:bg-[#0b1022] border border-slate-200 dark:border-slate-900/60 font-sans">
                <span className="text-[9px] uppercase text-slate-500 font-bold block">{language === 'bn' ? 'সংযুক্ত হোস্ট' : 'Host Servers'}</span>
                <span className="text-lg font-extrabold text-emerald-600 dark:text-emerald-400">{stats.totalSources}</span>
              </div>
              <div className="p-3.5 rounded-xl bg-white dark:bg-[#0b1022] border border-slate-200 dark:border-slate-900/60 font-sans">
                <span className="text-[9px] uppercase text-slate-500 font-bold block">{language === 'bn' ? 'মোট ভিজিটর' : 'Total Visitors'}</span>
                <span className="text-lg font-extrabold text-amber-500">{visitorCount !== null ? visitorCount.toLocaleString() : '...'}</span>
              </div>
              <div className="p-3.5 rounded-xl bg-white dark:bg-[#0b1022] border border-slate-200 dark:border-slate-900/60 font-sans truncate">
                <span className="text-[9px] uppercase text-slate-500 font-bold block">{language === 'bn' ? 'শেষ আপডেট' : 'Last Patch'}</span>
                <span className="text-[10px] font-mono text-purple-600 dark:text-purple-400">{stats.lastUpdated}</span>
              </div>
            </div>

            <SecurityConsole />
          </div>
        )}

      </main>

      {/* -------------------- FLOATING BOTTOM NAV BAR (Images 2,3,4 representation) -------------------- */}
      <div className="fixed bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-slate-900/10 via-slate-900/5 to-transparent pointer-events-none z-45 flex justify-center">
        <nav className="w-full max-w-sm h-16 rounded-2xl border px-6 flex items-center justify-around shadow-2xl pointer-events-auto transition duration-300 bg-[#0f172a] border-slate-800 text-slate-100 shadow-slate-950/40">
          
          {/* Menu item: HOME */}
          <button 
            onClick={() => {
              setCurrentView('home');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="flex flex-col items-center justify-center py-1 text-slate-400 hover:text-blue-500 duration-150 transition outline-none"
          >
            <Home className={`w-4.5 h-4.5 ${currentView === 'home' ? 'text-blue-500 fill-blue-500/10' : ''}`} />
            <span className={`text-[9px] font-bold tracking-wide mt-1 uppercase ${currentView === 'home' ? 'text-blue-500' : ''}`}>
              {language === 'bn' ? 'হোম' : 'HOME'}
            </span>
          </button>

          {/* Menu item: TV PLAYLISTS */}
          <button 
            onClick={() => {
              setCurrentView('tv');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="flex flex-col items-center justify-center py-1 text-slate-400 hover:text-blue-500 duration-150 transition outline-none"
          >
            <Tv className={`w-4.5 h-4.5 ${currentView === 'tv' ? 'text-blue-500' : ''}`} />
            <span className={`text-[9px] font-bold tracking-wide mt-1 uppercase ${currentView === 'tv' ? 'text-blue-500' : ''}`}>
              {language === 'bn' ? 'টিভি চ্যানেল' : 'CHANNELS'}
            </span>
          </button>

          {/* Menu item: CATEGORIES */}
          <button 
            onClick={() => {
              setCurrentView('categories');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="flex flex-col items-center justify-center py-1 text-slate-400 hover:text-blue-500 duration-150 transition outline-none"
          >
            <Grid className={`w-4.5 h-4.5 ${currentView === 'categories' ? 'text-blue-500' : ''}`} />
            <span className={`text-[9px] font-bold tracking-wide mt-1 uppercase ${currentView === 'categories' ? 'text-blue-500' : ''}`}>
              {language === 'bn' ? 'ক্যাটাগরি' : 'CATEGORIES'}
            </span>
          </button>

          {/* Menu item: SERVER LOGS */}
          <button 
            onClick={() => {
              setCurrentView('logs');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="flex flex-col items-center justify-center py-1 text-slate-400 hover:text-blue-500 duration-150 transition outline-none"
          >
            <Activity className={`w-4.5 h-4.5 ${currentView === 'logs' ? 'text-blue-500' : ''}`} />
            <span className={`text-[9px] font-bold tracking-wide mt-1 uppercase ${currentView === 'logs' ? 'text-blue-500' : ''}`}>
              {language === 'bn' ? 'নোড লকস' : 'LOGS'}
            </span>
          </button>

        </nav>
      </div>

      {/* -------------------- BOTTOM MODAL SHEET DRAWER FOR CATEGORIES (Image 1 representation) -------------------- */}
      {isCategoryDrawerOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center">
          {/* Black backdrop fading overlay */}
          <div 
            onClick={() => setIsCategoryDrawerOpen(false)}
            className="absolute inset-0 bg-black/60 backdrop-blur-xs transition-opacity duration-300"
          ></div>

          {/* Drawer Paper Sheet */}
          <div className={`w-full max-w-lg rounded-t-3xl p-6 pb-8 border-t z-10 transition-transform duration-300 shadow-2xl relative ${
            isDarkMode 
              ? 'bg-[#0f172a] border-slate-900 text-white' 
              : 'bg-white border-slate-100 text-slate-800'
          }`}>
            
            {/* Top decorative slider bar handle */}
            <div className={`w-12 h-1.5 rounded-full mx-auto mb-4 ${isDarkMode ? 'bg-slate-800' : 'bg-slate-200'}`}></div>

            {/* Header Dialog Layout */}
            <div className="flex items-center justify-between mb-5 border-b pb-4 border-slate-100 dark:border-slate-800/60 font-sans">
              <div className="flex items-center space-x-2.5">
                <Grid className="w-5 h-5 text-[#0051ff]" />
                <div>
                  {/* Bengali Title requested in Image 1 */}
                  <h3 className="text-base font-extrabold tracking-tight font-sans text-white leading-tight">
                    {language === 'bn' ? 'সমস্ত ক্যাটাগরি সিলেক্ট করুন' : 'Select Category'}
                  </h3>
                  <p className="text-[10px] text-slate-400 uppercase tracking-widest mt-0.5 font-mono">
                    {language === 'bn' ? 'স্ট্রিম ক্যাটাগরি নির্ধারণ করুন' : 'Select Streaming Category'}
                  </p>
                </div>
              </div>

              {/* [X] Close circular option */}
              <button 
                onClick={() => setIsCategoryDrawerOpen(false)}
                className={`p-1.5 rounded-full transition duration-150 flex items-center justify-center bg-slate-900 hover:bg-slate-850 text-slate-400`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Grid of clean structured cells (Image 1 replica) */}
            <div className="grid grid-cols-2 gap-3.5 max-h-[380px] overflow-y-auto pr-1">
              {categoriesList.map((cat, idx) => {
                const isSelected = selectedCategory === cat.name;
                return (
                  <div
                    key={`drawer-cat-${idx}`}
                    onClick={() => {
                      setSelectedCategory(cat.name);
                      setSearchQuery('');
                      setIsCategoryDrawerOpen(false);
                      triggerToast(
                        language === 'bn' 
                          ? `ক্যাটাগরি ফিল্টার করা হয়েছে: ${cat.labelBn}` 
                          : `Category select: ${cat.labelEn}`
                      );
                    }}
                    className={`flex flex-col items-center justify-center p-4 rounded-2xl border transition duration-150 cursor-pointer group ${
                      isSelected
                        ? 'bg-gradient-to-b from-[#0d1c3a]/55 to-[#081226]/55 border-blue-500 shadow-sm'
                        : 'bg-[#0e162d] hover:bg-[#131d3b] border-slate-900/80 shadow-md'
                    }`}
                  >
                    {/* Circle Avatar wrapper with clean styling */}
                    <div className={`w-12 h-12 rounded-full flex items-center justify-center mb-2.5 transition duration-200 ${
                      isSelected 
                        ? 'bg-gradient-to-tr from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-500/25' 
                        : 'bg-blue-100/60 dark:bg-blue-950/30 text-blue-600 dark:text-blue-400 group-hover:bg-gradient-to-tr group-hover:from-blue-500 group-hover:to-indigo-500 group-hover:text-white'
                    }`}>
                      {cat.icon}
                    </div>

                    {/* Bengali Primary Title */}
                    <span className={`text-[12px] font-extrabold text-center tracking-tight leading-none ${
                      isSelected ? 'text-blue-600 dark:text-blue-400' : 'text-slate-800 dark:text-slate-200'
                    }`}>
                      {cat.labelBn}
                    </span>

                    {/* English Sub Head Title */}
                    <span className="text-[9px] font-semibold text-slate-400 uppercase tracking-wider mt-1 text-center font-mono">
                      {cat.labelEn}
                    </span>

                  </div>
                );
              })}
            </div>

          </div>
        </div>
      )}

      {/* -------------------- BOTTOM MODAL SHEET DRAWER FOR SHARING & EMBED COOPERATIONS -------------------- */}
      {isShareModalOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center">
          {/* Black backdrop fading overlay */}
          <div 
            onClick={() => setIsShareModalOpen(false)}
            className="absolute inset-0 bg-black/80 backdrop-blur-xs transition-opacity duration-300"
          ></div>

          {/* Share Drawer Card Design */}
          <div className="w-full max-w-lg rounded-t-3xl p-6 pb-9 border-t border-slate-900 bg-[#0f172a] text-white z-10 transition-transform duration-300 shadow-2xl relative">
            
            {/* Top decorative slider bar handle */}
            <div className="w-12 h-1.5 rounded-full mx-auto mb-5 bg-slate-800"></div>

            {/* Header Layout with our Brand Logo Monogram */}
            <div className="flex items-center justify-between mb-6 border-b pb-4 border-slate-800 font-sans">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center">
                  <BrandLogo size={36} variant="gold" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold tracking-tight text-white leading-tight">
                    {language === 'bn' ? 'শেয়ার করুন ও সাপোর্ট দিন' : 'Share & Support Us'}
                  </h3>
                  <p className="text-[10px] text-slate-400 uppercase tracking-widest mt-0.5 font-mono">
                    {language === 'bn' ? 'বন্ধুদের সাথে আমাদের IPTV লিঙ্ক শেয়ার করুন' : 'Spread the word about BufferFree IPTV'}
                  </p>
                </div>
              </div>

              {/* [X] Close button */}
              <button 
                onClick={() => setIsShareModalOpen(false)}
                className="p-1.5 rounded-full transition duration-150 flex items-center justify-center bg-slate-900 hover:bg-slate-800 text-slate-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Core Message & Live Brand Card (Showing the logo in grand style) */}
            <div className="p-4 rounded-2xl bg-gradient-to-br from-[#0c142b] to-[#070b16] border border-slate-800/80 mb-6 flex items-center space-x-4 relative overflow-hidden group">
              <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/5 rounded-full filter blur-xl group-hover:scale-125 duration-700 pointer-events-none"></div>
              
              <div className="w-16 h-16 rounded-2xl bg-slate-900 border border-slate-800/60 p-1 shrink-0 flex items-center justify-center shadow-lg">
                <BrandLogo size={58} variant="neon" />
              </div>

              <div className="flex-1 space-y-1">
                <h4 className="text-sm font-black text-white">BufferFree Live TV Portal</h4>
                <p className="text-[11px] text-slate-400 leading-snug">
                  {language === 'bn' 
                    ? '১০০% বাফার ছাড়া খেলাধুলা, খবর এবং বিনোদন টিভি চ্যানেল স্ট্রিম করার সবচেয়ে বড় সোর্স।' 
                    : 'Watch ultimate live sports, news & entertainment channels buffer-free with BDIX caching.'}
                </p>
                <div className="text-[10px] font-mono font-bold text-blue-400">https://bufferfreetv.pp.ua/</div>
              </div>
            </div>

            {/* Grid of sharing options */}
            <div className="grid grid-cols-4 gap-3 text-center mb-6 font-sans">
              
              {/* Option 1: Facebook */}
              <a 
                href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent('https://bufferfreetv.pp.ua/')}`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => triggerToast(language === 'bn' ? 'ফেসবুকে শেয়ার উইন্ডো ওপেন হচ্ছে...' : 'Opening Facebook sharing portal...')}
                className="flex flex-col items-center justify-center p-3 rounded-2xl bg-[#1877f2]/10 hover:bg-[#1877f2]/20 border border-[#1877f2]/20 hover:border-[#1877f2]/40 transition duration-150 group cursor-pointer"
              >
                <div className="w-10 h-10 rounded-full bg-[#1877f2] text-white flex items-center justify-center text-lg mb-2 shadow-md">
                  <span className="font-extrabold font-sans">f</span>
                </div>
                <span className="text-[11px] font-bold text-slate-200">Facebook</span>
              </a>

              {/* Option 2: WhatsApp */}
              <a 
                href={`https://api.whatsapp.com/send?text=${encodeURIComponent('BufferFree Live TV Portal - Watch T Sports, GTV, and matches completely buffer-free ⚡! Try here: https://bufferfreetv.pp.ua/')}`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => triggerToast(language === 'bn' ? 'হোয়াটসঅ্যাপে শেয়ার উইন্ডো ওপেন হচ্ছে...' : 'Opening WhatsApp sharing...')}
                className="flex flex-col items-center justify-center p-3 rounded-2xl bg-[#25d366]/10 hover:bg-[#25d366]/20 border border-[#25d366]/20 hover:border-[#25d366]/40 transition duration-150 group cursor-pointer"
              >
                <div className="w-10 h-10 rounded-full bg-[#25d366] text-white flex items-center justify-center text-sm mb-2 shadow-md">
                  <Zap className="w-4 h-4 fill-white animate-pulse" />
                </div>
                <span className="text-[11px] font-bold text-slate-200">WhatsApp</span>
              </a>

              {/* Option 3: Telegram */}
              <a 
                href={`https://t.me/share/url?url=${encodeURIComponent('https://bufferfreetv.pp.ua/')}&text=${encodeURIComponent('BufferFree live TV portal. Watching live cricket & T Sports live bufferless!')}`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => triggerToast(language === 'bn' ? 'টেলিগ্রামে শেয়ার উইন্ডো ওপেন হচ্ছে...' : 'Opening Telegram sharing...')}
                className="flex flex-col items-center justify-center p-3 rounded-2xl bg-[#0088cc]/10 hover:bg-[#0088cc]/20 border border-[#0088cc]/20 hover:border-[#0088cc]/40 transition duration-150 group cursor-pointer"
              >
                <div className="w-10 h-10 rounded-full bg-[#0088cc] text-white flex items-center justify-center text-sm mb-2 shadow-md">
                  <Share2 className="w-4 h-4 text-white" />
                </div>
                <span className="text-[11px] font-bold text-slate-200">Telegram</span>
              </a>

              {/* Option 4: Twitter / X */}
              <a 
                href={`https://twitter.com/intent/tweet?url=${encodeURIComponent('https://bufferfreetv.pp.ua/')}&text=${encodeURIComponent('Stream sports, cricket, news & BDIX live TV channels buffer-free!')}`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => triggerToast(language === 'bn' ? 'টুইটারে শেয়ার উইন্ডো ওপেন হচ্ছে...' : 'Opening X / Twitter sharing...')}
                className="flex flex-col items-center justify-center p-3 rounded-2xl bg-black hover:bg-slate-900 border border-slate-800 hover:border-slate-700 transition duration-150 group cursor-pointer"
              >
                <div className="w-10 h-10 rounded-full bg-slate-950 text-white flex items-center justify-center text-xs mb-2 font-black shadow-md border border-slate-800">
                  X
                </div>
                <span className="text-[11px] font-bold text-slate-200 font-sans">Twitter / X</span>
              </a>

            </div>

            {/* Quick manual copy option */}
            <div className="space-y-2">
              <label className="text-[11px] font-bold text-slate-400 block">{language === 'bn' ? 'অরিজিনাল লিঙ্ক কপি করুন:' : 'Copy Direct Share Link:'}</label>
              <div className="flex bg-slate-950 p-1.5 rounded-2xl border border-slate-800 items-center justify-between">
                <span className="text-[11px] text-slate-300 font-mono pl-2 truncate select-all">https://bufferfreetv.pp.ua/</span>
                <button
                  type="button"
                  onClick={() => {
                    if (navigator.clipboard) {
                      navigator.clipboard.writeText('https://bufferfreetv.pp.ua/')
                        .then(() => triggerToast(language === 'bn' ? 'লিঙ্ক কপি করা হয়েছে! 🔗' : 'Link copied to clipboard! 🔗'));
                    } else {
                      triggerToast('https://bufferfreetv.pp.ua/');
                    }
                  }}
                  className="px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:brightness-115 rounded-xl text-xs font-black text-white active:scale-95 duration-100 transition whitespace-nowrap cursor-pointer"
                >
                  {language === 'bn' ? 'কপি লিঙ্ক' : 'Copy Link'}
                </button>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* Security Devtools Console monitor overlay */}
      <SecurityConsole />

      {/* -------------------- FOOTER -------------------- */}
      <footer className={`w-full py-8 border-t text-xs transition duration-200 ${
        isDarkMode ? 'bg-[#070b16] border-slate-900/40 text-slate-400' : 'bg-slate-50/55 border-slate-200/70 text-slate-500'
      }`}>
        <div className="max-w-4xl mx-auto px-4 space-y-6">
          
          {/* Bento-style columns grid for SEO Keyword Optimization info */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 pb-6 border-b border-slate-200/10 dark:border-slate-900/40">
            
            {/* Column 1: Descriptive Statement & Keywords Density */}
            <div className="md:col-span-6 space-y-2.5">
              <div className="flex items-center space-x-2">
                <BrandLogo size={28} variant="neon" />
                <span className="text-sm font-black tracking-tight uppercase font-sans text-slate-900 dark:text-white">
                  Buffer<span className="text-[#0051ff]">Free</span> IPTV
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed font-sans">
                {language === 'bn' 
                  ? 'বাফারফ্রি টিভি হলো বাংলাদেশের শীর্ষস্থানীয় হাই-স্পীড বিডিআইএক্স আইপিটিভি পোর্টাল (BDIX IPTV portal)। এখানে আপনি পাবেন সম্পূর্ণ বাফার ছাড়া টি স্পোর্টস লাইভ (T Sports Live), জিটিভি লাইভ ক্রিকেট (GTV live cricket), বাংলাদেশের সকল জাতীয় এবং প্রিমিয়াম টিভি চ্যানেল (Bangla live tv) সম্পূর্ণ বিনামূল্যে। আমাদের রিয়েল-টাইম ক্যাশিং নোড আইপিটিভি প্লেলিস্ট এবং m3u8 স্ট্রিম লিংক নিরাপদভাবে ব্রডকাস্ট করে থাকে।'
                  : 'BufferFree TV is the leading high-speed BDIX IPTV portal and live sports stream compiler in Bangladesh. Watch high-definition cricket matches, T Sports live stream, GTV live, movies, and global news feeds absolutely buffer-free utilizing local ISP cached servers. Stream 100% free with clean HTML5 media player indexes, daily schedules, and secure m3u8 streams.'}
              </p>
            </div>

            {/* Column 2: Sitemap Navigation links for perfect Search Crawling */}
            <div className="md:col-span-3 space-y-2">
              <h4 className="font-extrabold uppercase tracking-widest text-[#0051ff] font-sans text-[10px]">
                {language === 'bn' ? 'সাইটম্যাপ ডিরেক্টরি' : 'Crawlable Sitemaps'}
              </h4>
              <ul className="space-y-1.5 font-sans font-medium text-slate-500 dark:text-slate-400">
                <li>
                  <button 
                    onClick={() => { setCurrentView('home'); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                    className="hover:text-blue-500 transition duration-150 cursor-pointer text-left"
                  >
                    🚀 {language === 'bn' ? 'হোম লাইভ পোর্টাল' : 'Home Live Stream'}
                  </button>
                </li>
                <li>
                  <button 
                    onClick={() => { setCurrentView('tv'); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                    className="hover:text-blue-500 transition duration-150 cursor-pointer text-left"
                  >
                    📺 {language === 'bn' ? 'টিভি চ্যানেল ডাইরেক্টরি' : 'IPTV Channels Directory'}
                  </button>
                </li>
                <li>
                  <button 
                    onClick={() => { setCurrentView('categories'); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                    className="hover:text-blue-500 transition duration-150 cursor-pointer text-left"
                  >
                    🗂️ {language === 'bn' ? 'সকল স্ট্রিম ক্যাটাগরি' : 'All Genre Categories'}
                  </button>
                </li>
                <li>
                  <button 
                    onClick={() => { setCurrentView('logs'); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                    className="hover:text-blue-500 transition duration-150 cursor-pointer text-left"
                  >
                    🛡️ {language === 'bn' ? 'সার্ভার নোড ডায়াগনস্টিকস' : 'Node Diagnostic Logs'}
                  </button>
                </li>
              </ul>
            </div>

            {/* Column 3: Contact & Engineering Details */}
            <div className="md:col-span-3 space-y-2">
              <h4 className="font-extrabold uppercase tracking-widest text-emerald-500 font-sans text-[10px]">
                {language === 'bn' ? 'ডেভেলপার ও হোস্টিং' : 'Infrastructure'}
              </h4>
              <ul className="space-y-1 text-slate-500 dark:text-slate-400 font-mono text-[11px]">
                <li>
                  <span className="font-sans font-medium text-slate-400 block">{language === 'bn' ? 'ডেভেলপার:' : 'Lead Developer:'}</span>
                  <a 
                    href="https://t.me/blshadaw25" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="text-blue-500 font-black hover:underline tracking-tight"
                  >
                    সোহেল আহাম্মদ
                  </a>
                </li>
                <li className="pt-1">
                  <span className="font-sans font-medium text-slate-400 block">{language === 'bn' ? 'হোস্ট নেটওয়ার্ক:' : 'Deployment Engine:'}</span>
                  <span className="font-black text-slate-700 dark:text-slate-300">Cloud Run Ingress BDIX</span>
                </li>
                <li className="pt-1">
                  <span className="font-sans font-medium text-slate-400 block">{language === 'bn' ? 'সার্ভার রেসপন্স:' : 'Gateway State:'}</span>
                  <span className="text-emerald-500 font-bold flex items-center gap-1">
                    <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-500 live-pulse"></span>
                    SECURED & CACHED
                  </span>
                </li>
              </ul>
            </div>

          </div>

          {/* Interactive Tag Cloud / Search Recommendations targeting main SEO search queries */}
          <div className="space-y-2">
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-500 block">
              {language === 'bn' ? 'জনপ্রিয় সার্চ ট্যাগসমূহ (ক্লিক করুন)' : 'Trending Search Keyphrases (Click to Search)'}
            </span>
            <div className="flex flex-wrap gap-1.5">
              {[
                'T Sports Live', 
                'GTV Live', 
                'Live Cricket', 
                'Bengali Live TV',
                'BDIX IPTV',
                'Sports Stream',
                'M3u8 Playlist BD',
                'Somoy News',
                'Star Sports 1',
                'Football Stream Free',
                'BDIX TV Server'
              ].map((tag) => (
                <button
                  key={`seo-tag-${tag}`}
                  onClick={() => handleKeywordTagClick(tag)}
                  className="px-2.5 py-1 text-[10px] font-bold rounded-lg bg-slate-100 hover:bg-blue-600/10 hover:text-blue-500 dark:bg-slate-900 dark:hover:bg-blue-500/10 dark:hover:text-blue-400 border border-slate-200/50 dark:border-slate-800/80 transition duration-150 cursor-pointer select-none"
                >
                  #{tag}
                </button>
              ))}
            </div>
          </div>

          {/* Bottom Copyright and Legal notice */}
          <div className="flex flex-col sm:flex-row items-center justify-between pt-2 text-[10px] text-slate-500 border-t border-slate-200/5 dark:border-slate-900/10">
            <p>
              {language === 'bn' 
                ? '© ২০২৬ বাফারফ্রি লাইভ টিভি পোর্টাল। সকল প্রচার নেটওয়ার্ক যাচাইকৃত।' 
                : '© 2026 BufferFree Live TV Portal. All broadcast systems verified.'}
            </p>
            <p className="mt-1 sm:mt-0 font-medium">
              {language === 'bn' ? 'পাওয়ার্ড বাই ' : 'Powered by '}
              <span className="font-extrabold tracking-tight">BDIX Caching High-Speed Solutions</span>
            </p>
          </div>

        </div>
      </footer>

    </div>
  );
}
