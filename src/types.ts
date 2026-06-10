export interface IPTVSource {
  id: string;
  name: string;
  url?: string;
  description: string;
  country: string;
}

export interface IPTVChannel {
  id: string;
  name: string;
  logo: string;
  group: string;
  sourceId: string;
}

export interface IPTVChannelServer {
  id: string;
  sourceId: string;
  sourceName: string;
  name: string;
  streamToken: string;
}

// Obfuscated client data structure to satisfy anti-capture requirement
export interface IPTVChannelClient extends IPTVChannel {
  streamToken: string; // Dynamic obfuscated stream streamToken instead of a visible URL
  servers?: IPTVChannelServer[];
  updatedAt?: string; // Cache sync timestamp
}

export interface StreamResolution {
  url: string;
  headers?: Record<string, string>;
}

export interface TVStats {
  totalChannels: number;
  totalSources: number;
  categoriesCount: number;
  lastUpdated: string;
}
