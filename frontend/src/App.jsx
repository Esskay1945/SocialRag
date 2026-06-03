// App.jsx — Main Application Shell.
// 3-panel layout: Left Navigation · Center Dashboard · Right Chat.
// Sidebar buttons now route to different analytics views.
// Settings removed per user request.

import React, { useState, useRef, useCallback, useEffect } from 'react';
import VideoCard, { SkeletonCard } from './VideoCard';
import ChatPanel from './ChatPanel';
import AnalyticsDashboard from './AnalyticsDashboard';
import { analyzeVideos, clearSession, updateVideoMetrics } from './api';

// --- Platform detection for URL inputs ---
const CLIENT_SIDE_PLATFORM_PATTERNS = [
  { platformId: 'youtube', label: 'YouTube', color: '#FF0000', pattern: /(?:youtube\.com|youtu\.be)/i },
  { platformId: 'instagram', label: 'Instagram', color: '#E1306C', pattern: /instagram\.com/i },
  { platformId: 'tiktok', label: 'TikTok', color: '#000000', pattern: /tiktok\.com|vm\.tiktok\.com/i },
  { platformId: 'twitter', label: 'Twitter / X', color: '#1DA1F2', pattern: /twitter\.com|x\.com/i },
  { platformId: 'facebook', label: 'Facebook', color: '#1877F2', pattern: /facebook\.com|fb\.watch/i },
];

function detectPlatformClientSide(videoUrl) {
  if (!videoUrl || videoUrl.length < 8) return null;
  for (const p of CLIENT_SIDE_PLATFORM_PATTERNS) {
    if (p.pattern.test(videoUrl)) return { platformId: p.platformId, label: p.label, color: p.color };
  }
  if (videoUrl.startsWith('http')) return { platformId: 'generic', label: 'Video', color: '#64748b' };
  return null;
}

// --- SVG Icons ---
function SocialRagLogo() {
  return (
    <svg className="sidebar-logo" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1.62 14.18c-.8.67-1.89 1.07-3.12 1.07-2.43 0-4.4-1.97-4.4-4.4a4.4 4.4 0 011.07-3.12l6.45 6.45zm2.88-2.88l-6.45-6.45c.8-.67 1.89-1.07 3.12-1.07 2.43 0 4.4 1.97 4.4 4.4a4.4 4.4 0 01-1.07 3.12z" fill="url(#logo-grad)" />
      <defs>
        <linearGradient id="logo-grad" x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
          <stop stopColor="#6366f1" />
          <stop offset="1" stopColor="#06b6d4" />
        </linearGradient>
      </defs>
    </svg>
  );
}

function DashboardIcon() {
  return (
    <svg className="sidebar-item-icon" viewBox="0 0 24 24">
      <rect x="3" y="3" width="7" height="9" rx="1" strokeWidth="2" />
      <rect x="14" y="3" width="7" height="5" rx="1" strokeWidth="2" />
      <rect x="14" y="12" width="7" height="9" rx="1" strokeWidth="2" />
      <rect x="3" y="16" width="7" height="5" rx="1" strokeWidth="2" />
    </svg>
  );
}

function ComparisonIcon() {
  return (
    <svg className="sidebar-item-icon" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
    </svg>
  );
}

function AudienceIcon() {
  return (
    <svg className="sidebar-item-icon" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
    </svg>
  );
}

function TranscriptIcon() {
  return (
    <svg className="sidebar-item-icon" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
    </svg>
  );
}

function TrendIcon() {
  return (
    <svg className="sidebar-item-icon" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
    </svg>
  );
}

function renderInputIcon(platform) {
  if (!platform) {
    return (
      <svg className="platform-icon-input" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="2" style={{ width: '18px', height: '18px' }}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
      </svg>
    );
  }
  const fill = platform.color;
  if (platform.platformId === 'youtube') {
    return (
      <svg className="platform-icon-input" viewBox="0 0 24 24" fill={fill} style={{ width: '18px', height: '18px' }}>
        <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814z" />
      </svg>
    );
  }
  if (platform.platformId === 'instagram') {
    return (
      <svg className="platform-icon-input" viewBox="0 0 24 24" fill={fill} style={{ width: '18px', height: '18px' }}>
        <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 0 0 0-12.324zM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.406-11.845a1.44 1.44 0 1 0 0 2.881 1.44 1.44 0 0 0 0-2.881z" />
      </svg>
    );
  }
  if (platform.platformId === 'tiktok') {
    return (
      <svg className="platform-icon-input" viewBox="0 0 24 24" fill={fill} style={{ width: '18px', height: '18px' }}>
        <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z" />
      </svg>
    );
  }
  return (
    <svg className="platform-icon-input" viewBox="0 0 24 24" fill={fill} style={{ width: '18px', height: '18px' }}>
      <path d="M17 10.5V7a1 1 0 00-1-1H4a1 1 0 00-1 1v10a1 1 0 001 1h12a1 1 0 001-1v-3.5l4 4v-11l-4 4z" />
    </svg>
  );
}

// --- Page IDs for sidebar navigation ---
const PAGES = {
  DASHBOARD: 'dashboard',
  COMPARISON: 'comparison',
  AUDIENCE: 'audience',
  TRANSCRIPT: 'transcript',
  TRENDS: 'trends',
};

export default function App() {
  const [videoUrlAInput, setVideoUrlAInput] = useState('');
  const [videoUrlBInput, setVideoUrlBInput] = useState('');
  const [videoAnalysisData, setVideoAnalysisData] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState(null);
  const [showClearNotice, setShowClearNotice] = useState(false);
  const [hasIngested, setHasIngested] = useState(false);
  const [activePage, setActivePage] = useState(PAGES.DASHBOARD);

  // Live platform detection
  const [platformA, setPlatformA] = useState(null);
  const [platformB, setPlatformB] = useState(null);

  useEffect(() => { setPlatformA(detectPlatformClientSide(videoUrlAInput)); }, [videoUrlAInput]);
  useEffect(() => { setPlatformB(detectPlatformClientSide(videoUrlBInput)); }, [videoUrlBInput]);

  const sessionIdRef = useRef(crypto.randomUUID());

  const handleAnalyzeClick = useCallback(async () => {
    if (!videoUrlAInput.trim() || !videoUrlBInput.trim()) return;
    setAnalysisError(null);

    if (hasIngested) {
      setShowClearNotice(true);
      await clearSession(sessionIdRef.current);
      setTimeout(() => setShowClearNotice(false), 3000);
    }

    setIsAnalyzing(true);
    try {
      const result = await analyzeVideos(videoUrlAInput.trim(), videoUrlBInput.trim());
      setVideoAnalysisData(result);
      setHasIngested(true);
      setActivePage(PAGES.COMPARISON); // auto-switch to comparison after analysis
    } catch (err) {
      setAnalysisError(err.message);
    } finally {
      setIsAnalyzing(false);
    }
  }, [videoUrlAInput, videoUrlBInput, hasIngested]);

  const handleResetData = useCallback(() => {
    setVideoUrlAInput('');
    setVideoUrlBInput('');
    setVideoAnalysisData(null);
    setHasIngested(false);
    setAnalysisError(null);
    setActivePage(PAGES.DASHBOARD);
  }, []);

  const handleUpdateMetrics = useCallback(async (videoLabel, newMetrics) => {
    if (!videoAnalysisData) return;
    setAnalysisError(null);
    setIsAnalyzing(true);

    // Filter uploader fields to numeric equivalents
    const parsedMetrics = {
      views: parseInt(newMetrics.views, 10) || 0,
      likes: parseInt(newMetrics.likes, 10) || 0,
      comments: parseInt(newMetrics.comments, 10) || 0,
      followers: parseInt(newMetrics.followers, 10) || 0,
    };

    const updatedVideoA = videoLabel === 'A'
      ? { ...videoAnalysisData.videoA, ...parsedMetrics }
      : videoAnalysisData.videoA;
    const updatedVideoB = videoLabel === 'B'
      ? { ...videoAnalysisData.videoB, ...parsedMetrics }
      : videoAnalysisData.videoB;

    try {
      const result = await updateVideoMetrics(updatedVideoA, updatedVideoB);
      setVideoAnalysisData(result);
    } catch (err) {
      setAnalysisError(`Failed to update metrics: ${err.message}`);
    } finally {
      setIsAnalyzing(false);
    }
  }, [videoAnalysisData]);

  const truncatedSessionId = sessionIdRef.current.substring(0, 8);

  // Page titles for the center header
  const PAGE_TITLES = {
    [PAGES.DASHBOARD]: 'Dashboard Overview',
    [PAGES.COMPARISON]: 'Video Performance Comparison',
    [PAGES.AUDIENCE]: 'Audience & Engagement Analytics',
    [PAGES.TRANSCRIPT]: 'Transcript Insights',
    [PAGES.TRENDS]: 'Trend Monitor & Virality',
  };

  return (
    <div className="app-layout">
      {/* 1. LEFT SIDEBAR */}
      <aside className="sidebar">
        <div>
          <div className="sidebar-brand">
            <SocialRagLogo />
            <span className="sidebar-title">SocialRAG</span>
          </div>

          <nav className="sidebar-menu">
            <button className={`sidebar-item ${activePage === PAGES.DASHBOARD ? 'active' : ''}`} onClick={() => setActivePage(PAGES.DASHBOARD)}>
              <DashboardIcon /> Dashboard
            </button>
            <button className={`sidebar-item ${activePage === PAGES.COMPARISON ? 'active' : ''}`} onClick={() => setActivePage(PAGES.COMPARISON)}>
              <ComparisonIcon /> Video Comparison
            </button>
            <button className={`sidebar-item ${activePage === PAGES.AUDIENCE ? 'active' : ''}`} onClick={() => setActivePage(PAGES.AUDIENCE)}>
              <AudienceIcon /> Audience Analytics
            </button>
            <button className={`sidebar-item ${activePage === PAGES.TRANSCRIPT ? 'active' : ''}`} onClick={() => setActivePage(PAGES.TRANSCRIPT)}>
              <TranscriptIcon /> Transcripts
            </button>
            <button className={`sidebar-item ${activePage === PAGES.TRENDS ? 'active' : ''}`} onClick={() => setActivePage(PAGES.TRENDS)}>
              <TrendIcon /> Trend Monitor
            </button>
          </nav>
        </div>

        <div className="sidebar-footer">
          <span style={{ fontSize: '10px', color: '#94a3b8', fontFamily: 'monospace' }}>
            Session: {truncatedSessionId}
          </span>
        </div>
      </aside>

      {/* 2. CENTER PANEL */}
      <main className="dashboard-main">
        {/* Header */}
        <div className="dashboard-header-row">
          <h2 className="dashboard-title">{PAGE_TITLES[activePage]}</h2>
          <button className="refresh-button" onClick={handleResetData}>
            <svg className="refresh-icon" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 1121.21 7.89M9 11l3-3 3 3m-3-3v12" />
            </svg>
            Reset
          </button>
        </div>

        {/* URL Input — visible on Dashboard and Comparison pages */}
        {(activePage === PAGES.DASHBOARD || activePage === PAGES.COMPARISON) && (
          <div className="input-card">
            <span className="input-card-title">Enter Video URLs for Analysis</span>
            <div className="input-row">
              <div className="url-input-container">
                <span className="url-input-label">Video A {platformA && `(${platformA.label})`}</span>
                <div className="url-input-wrapper">
                  <input type="text" className="url-field" placeholder="Paste any video URL..." value={videoUrlAInput} onChange={(e) => setVideoUrlAInput(e.target.value)} disabled={isAnalyzing} />
                  <span className="platform-badge-input">{renderInputIcon(platformA)}</span>
                </div>
              </div>
              <div className="url-input-container">
                <span className="url-input-label">Video B {platformB && `(${platformB.label})`}</span>
                <div className="url-input-wrapper">
                  <input type="text" className="url-field" placeholder="Paste any video URL..." value={videoUrlBInput} onChange={(e) => setVideoUrlBInput(e.target.value)} disabled={isAnalyzing} />
                  <span className="platform-badge-input">{renderInputIcon(platformB)}</span>
                </div>
              </div>
              <button className="sync-button" onClick={handleAnalyzeClick} disabled={isAnalyzing || !videoUrlAInput.trim() || !videoUrlBInput.trim()} id="analyze-button">
                {isAnalyzing ? 'Analyzing...' : 'Analyze'}
              </button>
            </div>
            {showClearNotice && <div className="clear-notice">Clearing previous session and re-analyzing...</div>}
            {analysisError && <div className="error-message">Error: {analysisError}</div>}
          </div>
        )}

        {/* Loading Skeletons */}
        {isAnalyzing && (
          <div className="video-cards-container">
            <SkeletonCard cardLabel="Video A" />
            <SkeletonCard cardLabel="Video B" />
          </div>
        )}

        {/* PAGE: Dashboard — Overview with video cards */}
        {!isAnalyzing && activePage === PAGES.DASHBOARD && (
          <>
            {videoAnalysisData ? (
              <>
                <div className="video-cards-container">
                  <VideoCard videoData={videoAnalysisData.videoA} cardLabel={`Video A (${videoAnalysisData.videoA.platform})`} onUpdateMetrics={(newMetrics) => handleUpdateMetrics('A', newMetrics)} />
                  <VideoCard videoData={videoAnalysisData.videoB} cardLabel={`Video B (${videoAnalysisData.videoB.platform})`} onUpdateMetrics={(newMetrics) => handleUpdateMetrics('B', newMetrics)} />
                </div>
                {videoAnalysisData.analytics && (
                  <AnalyticsDashboard analyticsData={videoAnalysisData.analytics} videoAData={videoAnalysisData.videoA} videoBData={videoAnalysisData.videoB} viewMode="overview" />
                )}
              </>
            ) : (
              <div className="empty-state-card">
                <span className="empty-state-emoji">📊</span>
                <h3 className="empty-state-title">Welcome to SocialRAG</h3>
                <p className="empty-state-desc">Paste two video URLs above and click <strong>Analyze</strong> to compare performance across YouTube, Instagram, TikTok, and more.</p>
              </div>
            )}
          </>
        )}

        {/* PAGE: Video Comparison — Full comparison analytics */}
        {!isAnalyzing && activePage === PAGES.COMPARISON && (
          <>
            {videoAnalysisData ? (
              <>
                <div className="video-cards-container">
                  <VideoCard videoData={videoAnalysisData.videoA} cardLabel={`Video A (${videoAnalysisData.videoA.platform})`} onUpdateMetrics={(newMetrics) => handleUpdateMetrics('A', newMetrics)} />
                  <VideoCard videoData={videoAnalysisData.videoB} cardLabel={`Video B (${videoAnalysisData.videoB.platform})`} onUpdateMetrics={(newMetrics) => handleUpdateMetrics('B', newMetrics)} />
                </div>
                {videoAnalysisData.analytics && (
                  <AnalyticsDashboard analyticsData={videoAnalysisData.analytics} videoAData={videoAnalysisData.videoA} videoBData={videoAnalysisData.videoB} viewMode="comparison" />
                )}
              </>
            ) : (
              <div className="empty-state-card">
                <span className="empty-state-emoji">⚖️</span>
                <h3 className="empty-state-title">Compare Two Videos</h3>
                <p className="empty-state-desc">Enter two video URLs above and click <strong>Analyze</strong> to see a side-by-side performance comparison.</p>
              </div>
            )}
          </>
        )}

        {/* PAGE: Audience Analytics */}
        {!isAnalyzing && activePage === PAGES.AUDIENCE && (
          <>
            {videoAnalysisData && videoAnalysisData.analytics ? (
              <AnalyticsDashboard analyticsData={videoAnalysisData.analytics} videoAData={videoAnalysisData.videoA} videoBData={videoAnalysisData.videoB} viewMode="audience" />
            ) : (
              <div className="empty-state-card">
                <span className="empty-state-emoji">👥</span>
                <h3 className="empty-state-title">Audience Analytics</h3>
                <p className="empty-state-desc">Analyze videos first to see audience engagement breakdown, follower reach, and interaction patterns.</p>
              </div>
            )}
          </>
        )}

        {/* PAGE: Transcripts */}
        {!isAnalyzing && activePage === PAGES.TRANSCRIPT && (
          <>
            {videoAnalysisData && videoAnalysisData.analytics ? (
              <AnalyticsDashboard analyticsData={videoAnalysisData.analytics} videoAData={videoAnalysisData.videoA} videoBData={videoAnalysisData.videoB} viewMode="transcript" />
            ) : (
              <div className="empty-state-card">
                <span className="empty-state-emoji">📝</span>
                <h3 className="empty-state-title">Transcript Insights</h3>
                <p className="empty-state-desc">Analyze videos to see transcript content, word counts, and content structure comparison.</p>
              </div>
            )}
          </>
        )}

        {/* PAGE: Trend Monitor */}
        {!isAnalyzing && activePage === PAGES.TRENDS && (
          <>
            {videoAnalysisData && videoAnalysisData.analytics ? (
              <AnalyticsDashboard analyticsData={videoAnalysisData.analytics} videoAData={videoAnalysisData.videoA} videoBData={videoAnalysisData.videoB} viewMode="trends" />
            ) : (
              <div className="empty-state-card">
                <span className="empty-state-emoji">📈</span>
                <h3 className="empty-state-title">Trend Monitor</h3>
                <p className="empty-state-desc">Analyze videos to see hashtag trends, virality scores, and content efficiency metrics.</p>
              </div>
            )}
          </>
        )}
      </main>

      {/* 3. RIGHT SIDEBAR — CHAT */}
      <ChatPanel sessionId={sessionIdRef.current} isIngested={hasIngested} />
    </div>
  );
}
