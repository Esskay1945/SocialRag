// VideoCard.jsx — Compact, data-dense video metadata card matching the reference image.
// Renders: thumbnail on left, title on right, 4-column metrics (Views, Likes, Comments, Engagement),
// and lower details (Creator, Uploaded Date, Followers, Duration) with hashtags.

import React from 'react';
import PlatformBadge from './PlatformBadge';

function formatLargeNumber(num) {
  if (num === null || num === undefined) return '0';
  const numericVal = Number(num);
  if (numericVal >= 1000000) return `${(numericVal / 1000000).toFixed(1)}M`;
  if (numericVal >= 1000) return `${(numericVal / 1000).toFixed(1)}K`;
  return numericVal.toLocaleString();
}

function formatDate(dateValue) {
  if (!dateValue) return 'Unknown';
  try {
    if (/^\d{8}$/.test(dateValue)) {
      const year = dateValue.substring(0, 4);
      const month = dateValue.substring(4, 6);
      const day = dateValue.substring(6, 8);
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const mIdx = parseInt(month, 10) - 1;
      if (mIdx >= 0 && mIdx < 12) {
        return `${months[mIdx]} ${parseInt(day, 10)}, ${year}`;
      }
      return `${year}-${month}-${day}`;
    }
    return new Date(dateValue).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return dateValue;
  }
}

function formatDuration(totalSeconds) {
  if (!totalSeconds) return '0:00';
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

export function SkeletonCard({ cardLabel }) {
  return (
    <div className="dashboard-video-card skeleton">
      <div className="card-header-row">
        <span className="card-label-text">{cardLabel}</span>
      </div>
      <div className="card-content-top">
        <div className="card-thumbnail-container skeleton-pulse" style={{ width: '120px', height: '68px' }} />
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div className="skeleton-pulse" style={{ height: '16px', width: '90%' }} />
          <div className="skeleton-pulse" style={{ height: '12px', width: '50%' }} />
        </div>
      </div>
      <div className="metrics-row" style={{ marginTop: '8px' }}>
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="metric-column">
            <div className="skeleton-pulse" style={{ height: '10px', width: '40%', marginBottom: '4px' }} />
            <div className="skeleton-pulse" style={{ height: '18px', width: '70%' }} />
          </div>
        ))}
      </div>
      <div className="card-details-grid">
        <div className="skeleton-pulse" style={{ height: '12px', width: '80%' }} />
        <div className="skeleton-pulse" style={{ height: '12px', width: '80%' }} />
        <div className="skeleton-pulse" style={{ height: '12px', width: '80%' }} />
        <div className="skeleton-pulse" style={{ height: '12px', width: '80%' }} />
      </div>
    </div>
  );
}

export default function VideoCard({ videoData, cardLabel, onUpdateMetrics }) {
  const [isEditing, setIsEditing] = React.useState(false);
  const [editViews, setEditViews] = React.useState(videoData.views || '');
  const [editLikes, setEditLikes] = React.useState(videoData.likes || '');
  const [editComments, setEditComments] = React.useState(videoData.comments || '');
  const [editFollowers, setEditFollowers] = React.useState(videoData.followers || '');

  React.useEffect(() => {
    setEditViews(videoData.views || 0);
    setEditLikes(videoData.likes || 0);
    setEditComments(videoData.comments || 0);
    setEditFollowers(videoData.followers || 0);
  }, [videoData]);

  const platformInfo = videoData.platformInfo || {};
  const isYoutube = platformInfo.platformId === 'youtube' || videoData.platform === 'YouTube';

  const handleSave = (e) => {
    e.preventDefault();
    if (onUpdateMetrics) {
      onUpdateMetrics({
        views: editViews,
        likes: editLikes,
        comments: editComments,
        followers: editFollowers,
      });
    }
    setIsEditing(false);
  };

  if (isEditing) {
    return (
      <div className="dashboard-video-card editing">
        <div className="card-header-row" style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '8px', marginBottom: '8px' }}>
          <span className="card-label-text" style={{ color: 'var(--accent-indigo)' }}>✏️ Edit Metrics — {cardLabel}</span>
          <button className="card-cancel-btn" type="button" onClick={() => setIsEditing(false)}>Cancel</button>
        </div>
        <form className="edit-metrics-form" onSubmit={handleSave}>
          <div className="edit-form-grid">
            <div className="edit-field-group">
              <label className="edit-field-label">Views</label>
              <input type="number" className="edit-field-input" value={editViews} onChange={(e) => setEditViews(e.target.value)} min="0" required />
            </div>
            <div className="edit-field-group">
              <label className="edit-field-label">Likes</label>
              <input type="number" className="edit-field-input" value={editLikes} onChange={(e) => setEditLikes(e.target.value)} min="0" required />
            </div>
            <div className="edit-field-group">
              <label className="edit-field-label">Comments</label>
              <input type="number" className="edit-field-input" value={editComments} onChange={(e) => setEditComments(e.target.value)} min="0" required />
            </div>
            <div className="edit-field-group">
              <label className="edit-field-label">Followers</label>
              <input type="number" className="edit-field-input" value={editFollowers} onChange={(e) => setEditFollowers(e.target.value)} min="0" required />
            </div>
          </div>
          <div className="edit-form-footer">
            <button type="submit" className="card-save-btn">Save Changes</button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="dashboard-video-card">
      {/* Card Header Row */}
      <div className="card-header-row">
        <span className="card-label-text">{cardLabel}</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {onUpdateMetrics && (
            <button className="edit-metrics-trigger" type="button" onClick={() => setIsEditing(true)}>
              ✏️ Edit
            </button>
          )}
          <PlatformBadge
            platformId={platformInfo.platformId}
            label={platformInfo.label || videoData.platform}
            color={platformInfo.color}
          />
        </div>
      </div>

      {/* Card Content Top (Thumbnail + Title) */}
      <div className="card-content-top">
        <div className="card-thumbnail-container">
          {videoData.thumbnail ? (
            <img
              src={videoData.thumbnail}
              alt={videoData.title}
              className="card-thumbnail"
              referrerPolicy="no-referrer"
            />
          ) : (
            <div className="card-thumbnail" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#e2e8f0', color: '#94a3b8', fontSize: '20px' }}>
              🎬
            </div>
          )}
        </div>
        <span className="card-title-text">{videoData.title}</span>
      </div>

      {/* 4-Column Metrics Row */}
      <div className="metrics-row">
        <div className="metric-column">
          <span className="metric-header">Views</span>
          <span className="metric-large-val">{formatLargeNumber(videoData.views)}</span>
        </div>
        <div className="metric-column">
          <span className="metric-header">Likes</span>
          <span className="metric-large-val">{formatLargeNumber(videoData.likes)}</span>
        </div>
        <div className="metric-column">
          <span className="metric-header">Comments</span>
          <span className="metric-large-val">{formatLargeNumber(videoData.comments)}</span>
        </div>
        <div className="metric-column">
          <span className="metric-header">{isYoutube ? 'Engagement Rate' : 'Engagement'}</span>
          <span className="metric-large-val" style={{ color: '#0ea5e9' }}>{videoData.engagement}%</span>
        </div>
      </div>

      {/* Details Row */}
      <div className="card-details-grid">
        <span className="detail-item">
          Creator: <strong>'{videoData.creator}'</strong>
        </span>
        <span className="detail-item">
          Uploaded: <strong>{formatDate(videoData.uploadDate)}</strong>
        </span>
        <span className="detail-item">
          Followers: <strong>{formatLargeNumber(videoData.followers)}</strong>
        </span>
        <span className="detail-item">
          Duration: <strong>{formatDuration(videoData.duration)}</strong>
        </span>
      </div>

      {/* Hashtags Row */}
      {videoData.hashtags && videoData.hashtags.length > 0 && (
        <div className="card-hashtags-row">
          {videoData.hashtags.slice(0, 5).map((hashtag, idx) => (
            <span key={idx}>#{hashtag}</span>
          ))}
        </div>
      )}

      {/* Chunk Count Badge — shows RAG embedding status */}
      {videoData.chunkCount && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '2px' }}>
          <span style={{ fontSize: '10px', color: '#6366f1', fontWeight: 600, background: 'rgba(99,102,241,0.08)', padding: '2px 8px', borderRadius: '10px' }}>
            🧩 Embedded {videoData.chunkCount} chunks
          </span>
        </div>
      )}
    </div>
  );
}
