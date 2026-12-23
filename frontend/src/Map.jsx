import React, { useEffect, useRef, useState } from 'react';
import { Link } from './shared';

const DEG_TO_RAD = Math.PI / 180;
const TILE_SIZE = 256;
const EARTH_CIRCUMFERENCE_KM = 40075;

// Mercator
function projectToWorld({ lat, lng }, worldSize) {
  const x = ((Number(lng) + 180) / 360) * worldSize;
  const mercatorY = Math.asinh(Math.tan(lat * DEG_TO_RAD));
  const y = ((1 - mercatorY / Math.PI) / 2) * worldSize;
  return [x, y];
}

export default function MapPanel({ active, onHover, point, list, pick }) {
  const containerRef = useRef();
  const [viewport, setViewport] = useState([0, 0]);
  const [zoom, setZoom] = useState(13);
  const [isOffline, setIsOffline] = useState(false);

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      setViewport([entry.contentRect.width, entry.contentRect.height]);
    });
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  const worldSize = TILE_SIZE * 2 ** zoom;
  const [centerX, centerY] = projectToWorld(point, worldSize);
  const [width, height] = viewport;
  const originX = centerX - width / 2;
  const originY = centerY - height / 2;

  // OSM tiles
  const tiles = [];
  if (!isOffline && width) {
    const startTileX = Math.floor(originX / TILE_SIZE);
    const endTileX = (originX + width) / TILE_SIZE;
    const startTileY = Math.floor(originY / TILE_SIZE);
    const endTileY = (originY + height) / TILE_SIZE;

    for (let tx = startTileX; tx < endTileX; tx++) {
      for (let ty = startTileY; ty < endTileY; ty++) {
        tiles.push(
          <img
            key={`${zoom}-${tx}-${ty}`}
            alt=""
            className="tile"
            src={`https://tile.openstreetmap.org/${zoom}/${tx}/${ty}.png`}
            style={{ left: tx * TILE_SIZE - originX, top: ty * TILE_SIZE - originY }}
            onError={() => setIsOffline(true)}
          />
        );
      }
    }
  }

  function handleMapClick(event) {
    if (event.target !== containerRef.current) return;

    const rect = containerRef.current.getBoundingClientRect();
    const lng = ((originX + event.clientX - rect.left) * 360) / worldSize - 180;
    const lat =
      Math.atan(Math.sinh(Math.PI * (1 - (2 * (originY + event.clientY - rect.top)) / worldSize))) /
      DEG_TO_RAD;

    // Bounds check
    const withinSriLanka = lat >= 5.8 && lat <= 9.95 && lng >= 79.4 && lng <= 82.1;
    if (!withinSriLanka) return;

    pick({
      lat: Number(lat.toFixed(5)),
      lng: Number(lng.toFixed(5)),
      label: 'Dropped pin'
    });
  }

  return (
    <div
      ref={containerRef}
      className="map"
      onClick={handleMapClick}
      aria-label="Provider locations"
    >
      {isOffline && (
        <div className="radar" aria-hidden="true">
          <span className="radar-sweep" />
          {[1, 2, 3, 4].map(km => (
            <i
              key={km}
              style={{
                width: (km * worldSize) / (EARTH_CIRCUMFERENCE_KM * Math.cos(point.lat * DEG_TO_RAD)) * 2
              }}
            >
              <small>{km} km</small>
            </i>
          ))}
        </div>
      )}

      {tiles}

      <div className="mapnote">
        {isOffline ? 'Offline · distance rings' : 'Click to set breakdown point'}
      </div>

      <div className="zoom">
        <button aria-label="Zoom in" disabled={zoom >= 17} onClick={() => setZoom(zoom + 1)}>
          +
        </button>
        <button aria-label="Zoom out" disabled={zoom <= 8} onClick={() => setZoom(zoom - 1)}>
          −
        </button>
      </div>

      <div className="origin">Your location</div>
      <span className="here" title="Breakdown location">
        <span className="here-pulse" aria-hidden="true" />
      </span>

      {list.map((provider, index) => {
        const [px, py] = projectToWorld(provider, worldSize);
        return (
          <Link
            key={provider.id}
            to={'/providers/' + provider.id}
            className={active === provider.id ? 'marker lit' : 'marker'}
            style={{ left: px - originX, top: py - originY, '--i': index }}
            aria-label={provider.name}
            title={provider.name}
            onMouseEnter={() => onHover?.(provider.id)}
            onMouseLeave={() => onHover?.(null)}
            onFocus={() => onHover?.(provider.id)}
            onBlur={() => onHover?.(null)}
          >
            {index + 1}
          </Link>
        );
      })}

      <small className="credit">
        <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">
          © OpenStreetMap contributors
        </a>
      </small>
    </div>
  );
}
