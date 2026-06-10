import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { initializeApp, getApps, getApp } from "firebase-admin/app";
import { getFirestore, Firestore } from "firebase-admin/firestore";

const PORT = 3000;
const app = express();

app.use(express.json());

// Robustly load the Firebase config from root safely in both ESM & CJS runtimes
const configPath = path.join(process.cwd(), "firebase-applet-config.json");
const firebaseConfig = JSON.parse(fs.readFileSync(configPath, "utf8"));

// Initialize Firebase Admin
const adminApp = getApps().length === 0
  ? initializeApp({ projectId: firebaseConfig.projectId })
  : getApp();

// Get the named database
let db: Firestore;
let isFirestoreAvailable = true;

try {
  db = getFirestore(adminApp, firebaseConfig.firestoreDatabaseId);
  console.log(`Connected to custom Firestore Database ID: ${firebaseConfig.firestoreDatabaseId}`);
} catch (e) {
  console.log("Falling back to default database due to named Firestore database error:", e);
  db = getFirestore(adminApp);
}

// -------------------------------------------------------------
// IPTV BACKGROUND SYNC PARSER ENGINE
// -------------------------------------------------------------

const IPTV_SOURCES = [
  {
    id: 'mrgify-bdix',
    name: 'Mrgify BDIX IPTV',
    url: 'https://raw.githubusercontent.com/abusaeeidx/Mrgify-BDIX-IPTV/main/playlist.m3u'
  },
  {
    id: 'ashik4u-clean',
    name: 'Ashik4u Premium Clean',
    url: 'https://raw.githubusercontent.com/ashik4u/mrgify-clean/main/playlist.m3u'
  },
  {
    id: 'imshakil-tv',
    name: 'imShakil TV Link',
    url: 'https://raw.githubusercontent.com/imShakil/tvlink/refs/heads/main/iptv.m3u8'
  },
  {
    id: 'tvbd-xn',
    name: 'tvbd XNIPTV Player',
    url: 'https://raw.githubusercontent.com/tvbd/m3uplayer/refs/heads/main/m3u/xniptv.m3u'
  },
  {
    id: 'time2shine',
    name: 'Time2Shine Combined',
    url: 'https://raw.githubusercontent.com/time2shine/IPTV/master/combined.m3u'
  },
  {
    id: 'shamimhossain',
    name: 'Shamim BDIX Live',
    url: 'https://raw.githubusercontent.com/ShamimHossainOfficial/IPTV/master/BDIX-IPTV.m3u8'
  },
  {
    id: 'shadman-bd',
    name: 'Shadman BD IPTV',
    url: 'https://raw.githubusercontent.com/Shadmanislam/bdiptv/master/BD%20IPTV.m3u'
  },
  {
    id: 'drsujonpaul',
    name: 'DrSujonPaul Live TV',
    url: 'https://raw.githubusercontent.com/DrSujonPaul/Sujon/6dc6a1d4eaa20a9239ae27d8e0f00182b60eeb47/iptv'
  },
  {
    id: 'srhady-akash',
    name: 'srhady Akash Live',
    url: 'https://raw.githubusercontent.com/srhady/Hady/refs/heads/main/akash_live.m3u'
  },
  {
    id: 'bugsfreeweb-bd',
    name: 'LiveTV Collector BD',
    url: 'https://raw.githubusercontent.com/bugsfreeweb/LiveTVCollector/main/LiveTV/Bangladesh/LiveTV.m3u'
  },
  {
    id: 'bugsfreeweb-in',
    name: 'LiveTV Collector India',
    url: 'https://raw.githubusercontent.com/bugsfreeweb/LiveTVCollector/main/LiveTV/India/LiveTV.m3u'
  },
  {
    id: 'lupael',
    name: 'Lupael Running IPTV',
    url: 'https://lupael.github.io/IPTV/running.m3u'
  },
  {
    id: 'srhady-axsports',
    name: 'srhady AXSports',
    url: 'https://raw.githubusercontent.com/srhady/axsports/refs/heads/main/playlist.m3u'
  }
];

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

interface RawChannel {
  id: string;
  name: string;
  logo: string;
  group: string;
  sourceId: string;
  streamToken: string;
}

interface GroupedChannel {
  id: string;
  name: string;
  logo: string;
  group: string;
  sourceId: string;
  streamToken: string;
  updatedAt: string;
  servers: {
    id: string;
    sourceId: string;
    sourceName: string;
    name: string;
    streamToken: string;
  }[];
}

const parseM3UPlaylist = (content: string, sourceId: string): RawChannel[] => {
  const list: RawChannel[] = [];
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

const getGroupedChannels = (rawChannels: RawChannel[]): GroupedChannel[] => {
  if (!Array.isArray(rawChannels)) return [];
  const groups: Record<string, RawChannel[]> = {};
  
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

  const groupedList: GroupedChannel[] = [];
  const timeNow = new Date().toISOString();

  Object.entries(groups).forEach(([key, items]) => {
    if (!items || items.length === 0) return;
    
    items.sort((a, b) => {
      const aName = a.name || 'Unknown Channel';
      const bName = b.name || 'Unknown Channel';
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
      streamToken: servers[0] ? servers[0].streamToken : '',
      updatedAt: timeNow
    });
  });

  return groupedList;
};

// Main background sync worker
let isSyncInProgress = false;
let memoryCacheChannels: GroupedChannel[] = [];

async function syncIPTVtoFirebase() {
  if (isSyncInProgress) {
    console.log("Firebase IPTV sync is already in progress. Skipping.");
    return;
  }
  isSyncInProgress = true;
  console.log("Starting background sync job: Fetching IPTV playlists to cache inside Firebase Firestore...");

  try {
    const results = await Promise.all(
      IPTV_SOURCES.map(async (src) => {
        try {
          const res = await fetch(src.url);
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const text = await res.text();
          return parseM3UPlaylist(text, src.id);
        } catch (err) {
          console.error(`  - Failed background fetch for ${src.name}:`, err);
          return [];
        }
      })
    );

    const allRaw = results.flat();
    if (allRaw.length === 0) {
      console.error("No raw channels fetched from any playlists. Aborting upload to preserve current cache.");
      isSyncInProgress = false;
      return;
    }

    const grouped = getGroupedChannels(allRaw);
    console.log(`Deduplicated and grouped into ${grouped.length} unique channels.`);
    
    // Save to memory cache instantly first so client has access even before/during DB sync
    memoryCacheChannels = grouped;

    if (!isFirestoreAvailable) {
      console.log("Firestore database is flagged as unavailable. Caching metadata purely in-memory.");
      return;
    }

    console.log("Syncing to Firebase Firestore collection '/channels'...");
    const channelsCol = db.collection("channels");
    const snapshot = await channelsCol.get();
    const existingIds = snapshot.docs.map(doc => doc.id);

    // Save/update in batches of 400 (Firestore limit is 500)
    const BATCH_SIZE = 400;
    const incomingIds = new Set(grouped.map(g => g.id));

    for (let i = 0; i < grouped.length; i += BATCH_SIZE) {
      const batch = db.batch();
      const chunk = grouped.slice(i, i + BATCH_SIZE);
      
      chunk.forEach((ch) => {
        const docRef = channelsCol.doc(ch.id);
        batch.set(docRef, ch, { merge: true });
      });

      await batch.commit();
      console.log(`  - Standard SetBatch committed ${chunk.length} items (${i + chunk.length}/${grouped.length})`);
    }

    // Identify and delete orphaned docs (present in Firestore but not in our current fetch)
    const toDelete = existingIds.filter(id => !incomingIds.has(id));
    if (toDelete.length > 0) {
      console.log(`Found ${toDelete.length} orphaned/removed channels in Firestore. Deleting...`);
      for (let i = 0; i < toDelete.length; i += BATCH_SIZE) {
        const batch = db.batch();
        const chunk = toDelete.slice(i, i + BATCH_SIZE);
        chunk.forEach((id) => {
          batch.delete(channelsCol.doc(id));
        });
        await batch.commit();
      }
      console.log(`Successfully purged ${toDelete.length} legacy entries.`);
    }

    console.log(`IPTV Sync Completed Successfully! Total cached: ${grouped.length} channels.`);
  } catch (error: any) {
    if (error?.message?.includes("PERMISSION_DENIED") || error?.message?.includes("Missing or insufficient permissions")) {
      console.log("Firestore database write permission denied (Running in sandbox Dev mode). Switching completely to in-memory caching.");
      isFirestoreAvailable = false;
    } else {
      console.log("Non-blocking error in syncIPTVtoFirebase:", error?.message || error);
    }
  } finally {
    isSyncInProgress = false;
  }
}

// -------------------------------------------------------------
// END BACKGROUND ENGINE
// -------------------------------------------------------------

// API health endpoint
app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

// Dynamic stream translation resolver for secure playout
app.post("/api/stream/resolve", (req, res) => {
  try {
    const { tokenId } = req.body;
    if (!tokenId) {
      return res.status(400).json({ success: false, error: "Missing stream connection token ID." });
    }

    // XOR encrypt matching client implementation
    const salt = Math.random().toString(36).substring(2, 12);
    let xorResult = '';
    for (let i = 0; i < tokenId.length; i++) {
      const charCode = tokenId.charCodeAt(i) ^ salt.charCodeAt(i % salt.length);
      xorResult += String.fromCharCode(charCode);
    }
    const cipherText = btoa(xorResult);

    res.json({
      success: true,
      cipherText,
      authSalt: salt
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Fronted low-latency fast backup endpoint in case of direct database failures
app.get("/api/channels", async (req, res) => {
  try {
    let list: any[] = [];
    if (isFirestoreAvailable) {
      try {
        const snapshot = await db.collection("channels").get();
        list = snapshot.docs.map(doc => doc.data());
      } catch (dbErr: any) {
        console.log("Firestore DB fetch failed / timed out. Switching instantly to server RAM memoryCache (standard log):", dbErr.message);
        isFirestoreAvailable = false;
      }
    }

    // If Firestore database is empty or failed, use clean pre-fetched background memory list
    if (list.length === 0) {
      list = memoryCacheChannels;
    }

    res.json({
      success: true,
      channels: list,
      totalCount: list.length,
      sourceCount: IPTV_SOURCES.length,
      lastUpdated: list[0]?.updatedAt || new Date().toISOString()
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Setup dynamic client environment and bundle static files handler
async function serveApp() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`BufferFree TV IPTV Server executing on port ${PORT}`);
    
    // Run an initial sync immediately upon starting up
    syncIPTVtoFirebase();

    // Setup periodic sync strictly every 15 minutes as requested
    setInterval(syncIPTVtoFirebase, 15 * 60 * 1000);
  });
}

serveApp();
