import React, { useState } from 'react';
import { Trophy, Play, Calendar, Zap, AlertCircle, ChevronDown, ChevronUp } from 'lucide-react';
import { IPTVChannelClient } from '../types';
import { LIVE_SPORTS_EVENTS, SportEvent } from '../data/sportEvents';
import ChannelLogo from './ChannelLogo';

interface LiveSportsHubProps {
  channels: IPTVChannelClient[];
  language: 'en' | 'bn';
  onSelectChannel: (channel: IPTVChannelClient) => void;
}

export default function LiveSportsHub({ channels, language, onSelectChannel }: LiveSportsHubProps) {
  const [activeTab, setActiveTab] = useState<'all' | 'live' | 'upcoming'>('all');
  
  // Track expanded channel lists by event ID. All channels are hidden/collapsed by default.
  const [expandedEvents, setExpandedEvents] = useState<Record<string, boolean>>({});

  const toggleExpand = (eventId: string) => {
    setExpandedEvents(prev => ({
      ...prev,
      [eventId]: !prev[eventId]
    }));
  };

  // Find matching channels in our system for a given event
  const getMatchingChannels = (event: SportEvent): IPTVChannelClient[] => {
    if (!channels || channels.length === 0) return [];
    
    return channels.filter(ch => {
      const channelName = (ch.name || '').toLowerCase();
      // Match keywords
      return event.targetChannels.some(kw => {
        const cleanKw = kw.toLowerCase().replace(/\s+/g, '');
        const cleanChName = channelName.replace(/\s+/g, '');
        return cleanChName.includes(cleanKw) || cleanKw.includes(cleanChName);
      });
    });
  };

  const liveCount = LIVE_SPORTS_EVENTS.filter(e => e.status === 'live').length;
  const upcomingCount = LIVE_SPORTS_EVENTS.filter(e => e.status === 'upcoming').length;
  const allCount = LIVE_SPORTS_EVENTS.length;

  const filteredEvents = LIVE_SPORTS_EVENTS.filter(event => {
    if (activeTab === 'live') return event.status === 'live';
    if (activeTab === 'upcoming') return event.status === 'upcoming';
    return true;
  });

  return (
    <div className="space-y-4 font-sans" id="live-sports-matchday-hub">
      {/* Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-900 pb-3">
        <div className="flex items-center space-x-2.5">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-amber-500 to-orange-600 flex items-center justify-center text-white shadow-md shadow-amber-500/20">
            <Trophy className="w-4 h-4 fill-amber-300" />
          </div>
          <div>
            <h3 className="font-display font-black text-sm sm:text-base text-slate-100 uppercase tracking-tight">
              {language === 'bn' ? 'খেলাধুলার লাইভ স্কোর ও ম্যাচ সেন্টার' : 'Live Match Centre & Scoreboards'}
            </h3>
            <p className="text-[10px] text-slate-400 capitalize">
              {language === 'bn' ? 'আজকের লাইভ ম্যাচ ও সম্প্রচারকারী চ্যানেলসমূহ' : 'Todays featured sports tournaments and broadcast networks'}
            </p>
          </div>
        </div>
        
        <div className="flex items-center space-x-2 self-start sm:self-auto">
          <div className="flex items-center space-x-1.5 px-2.5 py-1 bg-rose-950/20 rounded-full border border-rose-500/30 text-[9px] font-bold text-rose-500 tracking-wider uppercase">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-500 live-pulse"></span>
            <span>{language === 'bn' ? 'ম্যাচ ডে' : 'MATCHDAY'}</span>
          </div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center space-x-1 bg-[#050811] p-1 rounded-2xl border border-slate-900/60 max-w-max">
        <button
          onClick={() => setActiveTab('all')}
          className={`px-3 py-1.5 rounded-xl text-[11px] font-extrabold transition duration-200 cursor-pointer ${
            activeTab === 'all'
              ? 'bg-blue-600 text-white shadow-md shadow-blue-500/10'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          {language === 'bn' ? `সব ম্যাচ (${allCount})` : `All Matches (${allCount})`}
        </button>
        <button
          onClick={() => setActiveTab('live')}
          className={`px-3 py-1.5 rounded-xl text-[11px] font-extrabold transition duration-200 flex items-center space-x-1.5 cursor-pointer ${
            activeTab === 'live'
              ? 'bg-rose-600 text-white shadow-md shadow-rose-500/10'
              : 'text-slate-400 hover:text-rose-450'
          }`}
        >
          <span className="w-1.5 h-1.5 rounded-full bg-rose-500 live-pulse"></span>
          <span>{language === 'bn' ? `লাইভ ম্যাচ (${liveCount})` : `Live Now (${liveCount})`}</span>
        </button>
        <button
          onClick={() => setActiveTab('upcoming')}
          className={`px-3 py-1.5 rounded-xl text-[11px] font-extrabold transition duration-200 flex items-center space-x-1.5 cursor-pointer ${
            activeTab === 'upcoming'
              ? 'bg-slate-800 text-white shadow-md border border-slate-700/80'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Calendar className="w-3 h-3 text-sky-400 shrink-0" />
          <span>{language === 'bn' ? `আসন্ন ম্যাচ (${upcomingCount})` : `Upcoming (${upcomingCount})`}</span>
        </button>
      </div>

      {/* Events Row/Grid */}
      {filteredEvents.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredEvents.map((event) => {
            const matchedChannels = getMatchingChannels(event);
            const isLive = event.status === 'live';
            const isExpanded = !!expandedEvents[event.id];

            return (
              <div 
                key={event.id}
                className={`p-4 rounded-3xl border transition duration-300 flex flex-col justify-between space-y-3.5 shadow-md bg-gradient-to-b ${
                  isLive 
                    ? 'bg-slate-950/90 border-blue-900/50 hover:border-blue-500/40 shadow-blue-500/5' 
                    : 'bg-[#080d1e] border-slate-900 hover:border-slate-800'
                }`}
              >
                {/* Event Metadata (header of event card) */}
                <div className="flex items-center justify-between">
                  <span className="text-[10px] text-slate-400 font-mono tracking-tight bg-slate-900/60 px-2.5 py-1 rounded-xl border border-slate-800/80">
                    {event.league}
                  </span>
                  
                  {/* Status indicator */}
                  <div className={`flex items-center space-x-1.5 px-2.5 py-0.5 rounded-xl text-[9px] font-bold uppercase tracking-wider ${
                    isLive 
                      ? 'bg-red-950/30 text-rose-450 border border-red-500/20' 
                      : 'bg-slate-900 text-slate-400 border border-slate-800'
                  }`}>
                    {isLive && <span className="w-1.5 h-1.5 rounded-full bg-red-400 live-pulse"></span>}
                    <span>{language === 'bn' ? event.statusLabelBn : event.statusLabelEn}</span>
                  </div>
                </div>

                {/* Match Score section */}
                <div className="flex items-center justify-between py-1">
                  {/* Team A */}
                  <div className="flex flex-col items-center flex-1 max-w-[40%]">
                    <div className="w-10 h-10 rounded-full bg-slate-900 flex items-center justify-center text-2xl shadow-inner border border-slate-800">
                      {event.teamALogo}
                    </div>
                    <span className="text-xs font-bold text-slate-100 tracking-tight mt-1 truncate w-full text-center">
                      {event.teamA}
                    </span>
                  </div>

                  {/* Score or VS */}
                  <div className="flex flex-col items-center justify-center flex-1">
                    {isLive && event.scoreA !== undefined && event.scoreB !== undefined ? (
                      <div className="flex items-center space-x-2 font-mono font-black text-xl text-sky-400 tracking-tight">
                        <span>{event.scoreA}</span>
                        <span className="text-[10px] text-slate-500 font-normal">vs</span>
                        <span>{event.scoreB}</span>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center bg-slate-900/40 px-3 py-1 rounded-2xl border border-slate-800/50">
                        <span className="text-[9px] font-mono font-bold tracking-widest text-[#0051ff]">VS</span>
                        <span className="text-[8px] text-slate-400 font-mono mt-0.5 text-center">
                          {language === 'bn' ? event.timeBn : event.timeEn}
                        </span>
                      </div>
                    )}
                    
                    {isLive && (
                      <span className="text-[8px] uppercase tracking-widest font-mono text-emerald-400 mt-1 live-pulse">
                        {language === 'bn' ? 'খেলা চলছে' : 'LIVE'}
                      </span>
                    )}
                  </div>

                  {/* Team B */}
                  <div className="flex flex-col items-center flex-1 max-w-[40%]">
                    <div className="w-10 h-10 rounded-full bg-slate-900 flex items-center justify-center text-2xl shadow-inner border border-slate-800">
                      {event.teamBLogo}
                    </div>
                    <span className="text-xs font-bold text-slate-100 tracking-tight mt-1 truncate w-full text-center">
                      {event.teamB}
                    </span>
                  </div>
                </div>

                {/* Match Brief Description */}
                <p className="text-[11px] text-slate-400 text-center leading-normal italic font-sans border-t border-slate-950/40 pt-2 px-1">
                  {language === 'bn' ? event.descriptionBn : event.descriptionEn}
                </p>

                {/* Collapsible Dropdown System for Broadcasting Channels */}
                <div className="border-t border-slate-900/80 pt-2.5">
                  <button
                    onClick={() => toggleExpand(event.id)}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-[11px] font-bold transition duration-200 cursor-pointer ${
                      isExpanded
                        ? 'bg-slate-905 border border-blue-500/30 text-blue-400'
                        : 'bg-slate-900/40 border border-slate-800/80 hover:bg-slate-900 text-slate-350 hover:text-white'
                    }`}
                  >
                    <div className="flex items-center space-x-1.5">
                      <Zap className={`w-3.5 h-3.5 ${isLive ? 'text-rose-500 animate-pulse' : 'text-slate-400'}`} />
                      <span>
                        {language === 'bn' 
                          ? (isExpanded 
                              ? 'সম্প্রচার চ্যানেল তালিকা লুকান' 
                              : `ধারাভাষ্য চ্যানেল দেখুন (${matchedChannels.length}টি লাইভ লিঙ্ক)`)
                          : (isExpanded 
                              ? 'Hide Broadcast Channels' 
                              : `View Broadcast Channels (${matchedChannels.length} Live Links)`)}
                      </span>
                    </div>
                    {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                  </button>

                  {/* Expanded Content with beautiful transition wrapper */}
                  {isExpanded && (
                    <div className="pt-2.5 pl-0.5 space-y-2 animate-fadeIn">
                      <span className="text-[9px] uppercase tracking-wider font-extrabold text-blue-400/85 font-mono block">
                        {language === 'bn' ? 'অ্যাপে লাইভ সম্প্রচারকারী চ্যানেলসমূহ:' : 'BROADCASTING CHANNELS IN APP:'}
                      </span>

                      {matchedChannels.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5">
                          {matchedChannels.map(ch => (
                            <button
                              key={`broadcaster-${event.id}-${ch.id}`}
                              onClick={() => {
                                onSelectChannel(ch);
                              }}
                              className="flex items-center space-x-1.5 px-3 py-1.5 bg-slate-900/90 hover:bg-slate-800 text-slate-200 hover:text-white rounded-xl text-[10px] font-bold duration-200 border border-slate-800/80 hover:border-blue-500/50 cursor-pointer shadow-sm shadow-black/20"
                            >
                              <ChannelLogo name={ch.name} logoUrl={ch.logo} className="w-4 h-4 rounded-full" />
                              <span className="truncate max-w-[80px]">{ch.name}</span>
                              <Zap className="w-3 h-3 text-yellow-500 fill-yellow-500 animate-pulse shrink-0" />
                            </button>
                          ))}
                        </div>
                      ) : (
                        <div className="flex items-center space-x-1.5 p-2 bg-[#0d1425] border border-slate-800/60 rounded-xl">
                          <AlertCircle className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span className="text-[10px] text-slate-400">
                            {language === 'bn' 
                              ? 'sports টিভি চ্যানেলে লাইভ সম্প্রচার দেখুন।' 
                              : 'Please explore Sports tab channel streams.'}
                          </span>
                        </div>
                      )}
                    </div>
                  )}
                </div>

              </div>
            );
          })}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center p-8 bg-slate-950/40 rounded-3xl border border-slate-900 text-center space-y-2">
          <Calendar className="w-8 h-8 text-slate-600 animate-bounce" />
          <p className="text-xs text-slate-400">
            {language === 'bn' ? 'এই ক্যাটাগরিতে বর্তমানে কোনো খেলা নেই।' : 'No matches found in this category right now.'}
          </p>
        </div>
      )}
    </div>
  );
}
