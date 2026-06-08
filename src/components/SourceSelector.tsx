import React, { useState, useEffect } from 'react';
import { Network, Database, Copy, Check, ChevronRight, Globe, Tag, Info, ListFilter, ArrowLeft, RefreshCw, Radio } from 'lucide-react';
import { IPTVSource, IPTVChannelClient } from '../types';

interface SourceSelectorProps {
  onSelectChannel: (channel: IPTVChannelClient) => void;
  activeChannel: IPTVChannelClient | null;
}

export default function SourceSelector({ onSelectChannel, activeChannel }: SourceSelectorProps) {
  const [sources, setSources] = useState<IPTVSource[]>([]);
  const [selectedSource, setSelectedSource] = useState<IPTVSource | null>(null);
  const [sourceStats, setSourceStats] = useState({ totalChannels: 0, lastUpdated: 'Never' });
  
  // Channels on this particular source's page
  const [channels, setChannels] = useState<IPTVChannelClient[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Fetch all 13 sources from server config
  useEffect(() => {
    fetch('/api/sources')
      .then(res => res.json())
      .then(data => {
        if (data.sources) {
          setSources(data.sources);
          setSourceStats({
            totalChannels: data.totalChannels,
            lastUpdated: data.lastUpdated
          });
        }
      })
      .catch(err => console.error("Error loading IPTV sources list:", err));
  }, []);

  // Fetch channels for the selected source page (Separated database query)
  useEffect(() => {
    if (!selectedSource) return;

    setIsLoading(true);
    setSearchTerm('');
    setSelectedCategory('All');

    // Query server backend specifically filtering by this source link
    fetch(`/api/channels?sourceId=${selectedSource.id}&limit=500`)
      .then(res => res.json())
      .then(data => {
        if (data.channels) {
          setChannels(data.channels);
          
          // Generate categories present on this source page
          const uniqGroups = new Set<string>();
          data.channels.forEach((ch: IPTVChannelClient) => {
            if (ch.group) uniqGroups.add(ch.group);
          });
          setCategories(['All', ...Array.from(uniqGroups)]);
        }
        setIsLoading(false);
      })
      .catch(err => {
        console.error(err);
        setIsLoading(false);
      });
  }, [selectedSource]);

  const handleCopyLink = (url: string, id: string) => {
    navigator.clipboard.writeText(url);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Filter channels loaded of this dynamic source page inside client RAM
  const filteredChannels = channels.filter(ch => {
    const matchesCategory = selectedCategory === 'All' || ch.group === selectedCategory;
    const matchesSearch = ch.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          ch.group.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <div className="w-full font-sans">
      
      {/* ----------------- SUB-VIEW: INDIVIDUAL INDEPENDENT SOURCE PAGE ----------------- */}
      {selectedSource ? (
        <div className="bg-slate-900/40 rounded-2xl border border-slate-800 p-5- sm:p-6 shadow-xl relative overflow-hidden">
          
          {/* Visual Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-5 border-b border-slate-800 mb-6 gap-4">
            <button 
              onClick={() => setSelectedSource(null)}
              className="flex items-center space-x-2 text-xs text-sky-400 hover:text-sky-300 font-medium self-start bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 duration-200"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Sources Catalog</span>
            </button>
            <div className="flex items-center space-x-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500 live-pulse"></span>
              <span className="text-[10px] font-mono text-emerald-400 tracking-wide uppercase">LOADED SECURE CHANNEL ENDPOINT</span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
            {/* Source Details Card */}
            <div className="lg:col-span-2 space-y-4">
              <div>
                <div className="flex items-center space-x-2 mb-1">
                  <span className="px-2 py-0.5 bg-slate-950 text-sky-400 font-mono text-[9px] font-bold rounded border border-slate-800">
                    {selectedSource.country}
                  </span>
                  <span className="text-[10px] text-slate-500 font-mono">ID: {selectedSource.id}</span>
                </div>
                <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-100 tracking-tight">{selectedSource.name}</h2>
                <p className="text-slate-400 text-xs mt-1.5 leading-relaxed">{selectedSource.description}</p>
              </div>

              {/* GitHub File URL block with secure copy indicator */}
              <div className="bg-slate-950/90 rounded-xl p-3 border border-slate-800/80 flex items-center justify-between space-x-4">
                <div className="overflow-hidden">
                  <div className="text-[8px] uppercase tracking-wider font-mono text-slate-500">Secure Backend Virtual Tunnel Node</div>
                  <div className="text-[11px] font-mono text-sky-400 truncate tracking-tight">shadow-stream://network-nodes/vault/src-{selectedSource.id}.m3u</div>
                </div>
                <button 
                  onClick={() => handleCopyLink(`shadow-stream://network-nodes/vault/src-${selectedSource.id}.m3u`, selectedSource.id)}
                  className="p-2 hover:bg-slate-800 rounded-lg duration-200 text-slate-400 hover:text-sky-450 shrink-0"
                  title="Copy Secure Virtual Link"
                >
                  {copiedId === selectedSource.id ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            {/* Micro Stats Widget */}
            <div className="bg-slate-950/60 rounded-xl p-4 border border-slate-800/60 flex flex-col justify-between">
              <div>
                <h4 className="text-[10px] font-mono uppercase tracking-wider text-slate-500 mb-2">Extraction Status</h4>
                <div className="flex items-baseline space-x-1.5">
                  <span className="font-display text-3xl font-bold text-sky-400">{channels.length}</span>
                  <span className="text-xs text-slate-400 font-mono">Channels OK</span>
                </div>
              </div>
              <div className="pt-3 border-t border-slate-900 mt-4 flex items-center justify-between text-[10px] font-mono text-slate-500">
                <span>Database Sync Uptime</span>
                <span className="text-slate-300">100% Online</span>
              </div>
            </div>
          </div>

          {/* Filtering control segment */}
          <div className="space-y-4 mb-6">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              {/* Search Within Source */}
              <div className="relative flex-1">
                <input 
                  type="text"
                  placeholder="Search channels within this source page..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full text-xs bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 outline-none focus:border-sky-500 text-slate-200 duration-200"
                />
              </div>

              {/* Categories count within this source */}
              <div className="flex items-center space-x-1 text-xs text-slate-400 shrink-0">
                <ListFilter className="w-3.5 h-3.5" />
                <span>Categories filter:</span>
              </div>
            </div>

            {/* Quick Categories list bar khusus source tab ini */}
            <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto pr-1">
              {categories.map((cat, idx) => (
                <button
                  key={idx}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1 rounded-lg text-[10px] font-medium duration-200 transition ${
                    selectedCategory === cat 
                      ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40 shadow shadow-sky-500/5' 
                      : 'bg-slate-950/80 text-slate-400 hover:text-slate-200 border border-slate-800/60'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Loading Channels grid page */}
          {isLoading ? (
            <div className="py-20 flex flex-col items-center justify-center space-y-2">
              <RefreshCw className="w-7 h-7 text-sky-500 animate-spin" />
              <p className="font-mono text-[10px] text-slate-500">COMPILING ENCRYPTED DB PAYLOAD...</p>
            </div>
          ) : filteredChannels.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
              {filteredChannels.map(ch => {
                const isCurrent = activeChannel?.id === ch.id;
                return (
                  <div
                    key={ch.id}
                    onClick={() => onSelectChannel(ch)}
                    className={`group cursor-pointer p-3 rounded-xl border text-left flex flex-col justify-between h-[120px] transition duration-200 relative overflow-hidden ${
                      isCurrent 
                        ? 'bg-sky-950/45 border-sky-500/60 shadow shadow-sky-950/50' 
                        : 'bg-slate-950/70 border-slate-800/80 hover:border-slate-700/80 hover:bg-slate-900/50'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="w-10 h-10 object-contain rounded-lg p-1 bg-slate-900 border border-slate-800/50 flex overflow-hidden shrink-0">
                        <img 
                          src={ch.logo} 
                          alt="" 
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-contain self-center"
                          onError={(e) => {
                            (e.target as HTMLImageElement).src = "https://images.unsplash.com/photo-1598257006458-087169a1f08d?w=100";
                          }}
                        />
                      </div>
                      
                      {isCurrent ? (
                        <span className="w-2 h-2 rounded-full bg-emerald-400 live-pulse shrink-0"></span>
                      ) : (
                        <div className="w-5 h-5 rounded-md flex items-center justify-center bg-slate-900 border border-slate-800 opacity-0 group-hover:opacity-100 duration-200">
                          <Radio className="w-2.5 h-2.5 text-slate-400" />
                        </div>
                      )}
                    </div>

                    <div className="mt-2.5">
                      <h4 className="text-[11px] font-bold text-slate-200 line-clamp-1 group-hover:text-white transition uppercase tracking-tight">
                        {ch.name}
                      </h4>
                      <p className="text-[9px] font-mono text-slate-500 tracking-wide mt-0.5">{ch.group}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="py-16 text-center text-slate-500 text-xs">
              <Info className="w-5 h-5 mx-auto mb-2 opacity-50 text-slate-400" />
              <span>No channels matching the filters found in this source link.</span>
            </div>
          )}

        </div>
      ) : (

        /* ----------------- CORE SOURCES MAIN LIST ----------------- */
        <div className="space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-100 tracking-tight flex items-center space-x-2">
                <Network className="w-6 h-6 text-sky-400" />
                <span>Source Links Directory</span>
              </h2>
              <p className="text-xs text-slate-400 mt-1 max-w-xl">
                Every IPTV file provided is isolated into its own dedicated page configuration. Choose a link node below to browse extracted statistics, copy raw stream keys, or load customized TV guides.
              </p>
            </div>
            <div className="flex space-x-4 text-xs font-mono text-slate-500 border border-slate-800/80 bg-slate-950/40 p-3 rounded-xl shrink-0">
              <div>
                <dt className="text-[9px] uppercase font-mono tracking-wider opacity-60">Directory Nodes</dt>
                <dd className="text-slate-200 font-bold text-base mt-0.5">{sources.length}</dd>
              </div>
              <div className="border-r border-slate-800"></div>
              <div>
                <dt className="text-[9px] uppercase font-mono tracking-wider opacity-60">Compiled Channels</dt>
                <dd className="text-slate-200 font-bold text-base mt-0.5">{sourceStats.totalChannels}</dd>
              </div>
            </div>
          </div>

          {/* Sources Catalog Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {sources.map(src => (
              <div
                key={src.id}
                onClick={() => setSelectedSource(src)}
                className="group cursor-pointer p-4 rounded-xl bg-slate-950/60 hover:bg-slate-900/40 border border-slate-800 hover:border-slate-700/80 transition-all duration-300 flex flex-col justify-between h-[180px] shadow relative overflow-hidden"
              >
                {/* Visual Accent */}
                <div className="absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r from-transparent via-slate-800 to-transparent group-hover:via-sky-500 duration-500"></div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="flex items-center space-x-1 px-2 py-0.5 bg-slate-900 text-sky-400 font-mono text-[8px] font-bold rounded border border-slate-800 uppercase tracking-widest">
                      <Globe className="w-2 h-2 text-sky-400/80" />
                      <span>{src.country}</span>
                    </span>
                    <div className="w-6 h-6 rounded-lg bg-slate-900 border border-slate-800/80 flex items-center justify-center text-slate-500 group-hover:text-sky-400 group-hover:border-slate-700 duration-300">
                      <ChevronRight className="w-3.5 h-3.5" />
                    </div>
                  </div>
                  <h3 className="font-display font-bold text-sm text-slate-200 group-hover:text-white transition line-clamp-1 truncate uppercase tracking-tight">
                    {src.name}
                  </h3>
                  <p className="text-[11px] text-slate-400 line-clamp-2 mt-1.5 leading-relaxed font-sans font-light">
                    {src.description}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-900/60 mt-3 flex items-center justify-between">
                  <span className="text-[10px] font-mono text-slate-500 truncate max-w-[150px]">
                    node://{src.id}.secure-tunnel
                  </span>
                  <span className="text-[9px] font-mono text-slate-400 bg-sky-950/40 border border-sky-500/10 px-2 py-0.5 rounded-md flex items-center space-x-1 shrink-0">
                    <Database className="w-2.5 h-2.5 text-sky-400" />
                    <span>Browse Channels</span>
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

    </div>
  );
}
