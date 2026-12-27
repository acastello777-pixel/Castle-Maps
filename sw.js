    async function searchNearbyPoi(category, label, inputEl) {
      var listEl = document.getElementById('poiList');
      var mapCenter = map.getCenter();
      var lon = mapCenter.lng, lat = mapCenter.lat;
      var refLon = userCoords ? userCoords.lon : lon;
      var refLat = userCoords ? userCoords.lat : lat;

      clearPoiMarkers();
      listEl.classList.add('show');
      listEl.innerHTML = '<div class="poi-card"><span class="poi-name">Searching ' + label + (corridorMode && routeCoordsLine ? ' along route...' : ' in this area...') + '</span></div>';

      var selector =
        category === 'fuel' ? '["amenity"="fuel"]' :
        category === 'cafe' ? '["amenity"~"cafe"]' :
        category === 'food' ? '["amenity"~"restaurant|fast_food|pub|bar"]' :
        '["tourism"~"hotel|motel|guest_house|hostel"]';

      var radiusMeters = corridorMode ? 8000 : 8047;
      var clauses = [];
      if (corridorMode && routeCoordsLine && routeCoordsLine.length > 2) {
        var step = Math.max(1, Math.floor(routeCoordsLine.length / 5));
        for (var i = 0; i < routeCoordsLine.length; i += step) {
          var pt = routeCoordsLine[i];
          clauses.push('nwr' + selector + '(around:' + radiusMeters + ',' + pt[1] + ',' + pt[0] + ');');
        }
      } else {
        clauses.push('nwr' + selector + '(around:' + radiusMeters + ',' + lat + ',' + lon + ');');
      }

      try {
        var res = await fetch('https://overpass-api.de/api/interpreter', {
          method: 'POST',
          body: 'data=' + encodeURIComponent('[out:json][timeout:12];(' + clauses.join('') + ');out center 80;')
        });
        var data = await res.json();
        var seen = {};
        var items = (data.elements || []).map(function(el) {
          var pLon = el.lon !== undefined ? el.lon : (el.center && el.center.lon);
          var pLat = el.lat !== undefined ? el.lat : (el.center && el.center.lat);
          if (pLon === undefined || pLat === undefined) return null;
          var tags = el.tags || {};
          var name = tags.name || tags.brand || '';
          if (!name) return null;
          var key = name.toLowerCase() + '|' + pLat.toFixed(3) + '|' + pLon.toFixed(3);
          if (seen[key]) return null;
          seen[key] = true;
          var distMi = haversineMeters(refLon, refLat, pLon, pLat) / 1609.344;
          var routeDistM = (routeCoordsLine && routeCoordsLine.length > 1) ? distanceToPolylineMeters(pLon, pLat, routeCoordsLine) : 999999;
          return { name: name, lon: pLon, lat: pLat, distMi: distMi, onRoute: routeDistM < 1200 };
        }).filter(Boolean);

        items.sort(function(a, b) {
          if (corridorMode && a.onRoute !== b.onRoute) return a.onRoute ? -1 : 1;
          return a.distMi - b.distMi;
        });
        items = items.slice(0, 8);

        if (!items.length) {
          listEl.innerHTML = '<div class="poi-card"><span class="poi-name">No ' + label.toLowerCase() + ' found</span></div>';
          return;
        }

        var bounds = new maplibregl.LngLatBounds([[lon, lat], [lon, lat]]);
        listEl.innerHTML = '';
        items.forEach(function(poi, idx) {
          bounds.extend([poi.lon, poi.lat]);
          var pin = document.createElement('div');
          pin.className = 'poi-pin';
          pin.textContent = idx + 1;
          pin.onclick = function() { selectPoiOption(poi, inputEl); };
          poiMarkers.push(new maplibregl.Marker({ element: pin }).setLngLat([poi.lon, poi.lat]).addTo(map));

          var card = document.createElement('div');
          card.className = 'poi-card';
          card.innerHTML =
            '<div class="poi-left"><span class="poi-idx-pill">' + (idx + 1) + '</span><span class="poi-name">' + poi.name + (poi.onRoute ? ' · Route' : '') + '</span></div>' +
            '<span class="poi-dist">' + poi.distMi.toFixed(1) + ' mi</span>';
          card.onclick = function() {
            if (selectedPoiIdx === idx) selectPoiOption(poi, inputEl);
            else { highlightPoi(idx); map.easeTo({ center: [poi.lon, poi.lat], duration: 350 }); }
          };
          poiCards.push(card);
          listEl.appendChild(card);
        });

        if (corridorMode && routeCoordsLine) {
          map.fitBounds(bounds, {
            padding: { top: 130, bottom: Math.round(window.innerHeight * 0.42), left: 45, right: 45 },
            pitch: 60,
            maxZoom: 14
          });
        }
        setSheetMode(true, label);
      } catch (e) {
        listEl.innerHTML = '<div class="poi-card"><span class="poi-name">POI lookup failed</span></div>';
      }
    }
