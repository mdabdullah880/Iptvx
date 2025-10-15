const CONFIG = {
    DEFAULT_PLAYLIST_URL: "https://raw.githubusercontent.com/MRM3UK/New-try/refs/heads/main/playlist5.m3u",
    DEFAULT_PLAYLIST_NAME: "BDIX Movies Project 2",
    STORAGE_KEYS: {
        PLAYLISTS: 'm3u_playlists',
        FAVORITES: 'm3u_favorites',
        WATCH_HISTORY: 'm3u_watch_history',
        RESUME_DATA: 'm3u_resume_data',
        THEME: 'm3u_theme',
        SETTINGS: 'm3u_settings',
        PLAYER_MODE: 'm3u_player_mode'
    }
};

const ThemeManager = {
    init() {
        const theme = localStorage.getItem(CONFIG.STORAGE_KEYS.THEME) || 'dark';
        this.setTheme(theme);
    },
    
    setTheme(theme) {
        document.documentElement.setAttribute('data-theme', theme);
        localStorage.setItem(CONFIG.STORAGE_KEYS.THEME, theme);
        const icon = document.getElementById('theme-icon');
        if (icon) {
            icon.textContent = theme === 'dark' ? 'light_mode' : 'dark_mode';
        }
    },
    
    toggle() {
        const current = document.documentElement.getAttribute('data-theme');
        this.setTheme(current === 'dark' ? 'light' : 'dark');
        Utils.showToast(`Switched to ${current === 'dark' ? 'light' : 'dark'} mode`, 'info');
    }
};

const Router = {
    currentPage: 'home',
    
    init() {
        window.addEventListener('popstate', () => this.loadPage(window.location.hash.slice(1) || 'home'));
        this.loadPage(window.location.hash.slice(1) || 'home');
        
        document.querySelectorAll('.nav-link').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const page = link.getAttribute('data-page');
                this.navigate(page);
            });
        });
    },
    
    navigate(page) {
        window.location.hash = page;
        this.loadPage(page);
    },
    
    loadPage(page) {
        document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
        document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
        
        const pageElement = document.getElementById(`${page}-page`);
        const navLink = document.querySelector(`.nav-link[data-page="${page}"]`);
        
        if (pageElement) {
            pageElement.classList.add('active');
            if (navLink) navLink.classList.add('active');
            this.currentPage = page;
            
            if (page === 'library') Library.render();
            else if (page === 'stats') Stats.render();
            else if (page === 'settings') Settings.render();
            else if (page === 'player') Player.renderEpisodes();
        }
        
        if (window.innerWidth <= 768) {
            document.getElementById('nav-menu')?.classList.remove('active');
        }
    }
};

const Utils = {
    showToast(message, type = 'info', duration = 3000) {
        const container = document.getElementById('toast-container');
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.textContent = message;
        container.appendChild(toast);
        
        setTimeout(() => toast.classList.add('show'), 10);
        setTimeout(() => {
            toast.classList.remove('show');
            setTimeout(() => toast.remove(), 400);
        }, duration);
    },
    
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    },
    
    formatDuration(seconds) {
        const hrs = Math.floor(seconds / 3600);
        const mins = Math.floor((seconds % 3600) / 60);
        const secs = Math.floor(seconds % 60);
        return hrs > 0 ? `${hrs}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}` 
                       : `${mins}:${secs.toString().padStart(2, '0')}`;
    },
    
    getStorage(key) {
        try {
            const data = localStorage.getItem(key);
            return data ? JSON.parse(data) : null;
        } catch {
            return null;
        }
    },
    
    setStorage(key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
            return true;
        } catch {
            return false;
        }
    }
};

const M3UParser = {
    parse(content) {
        const lines = content.split('\n').map(l => l.trim()).filter(l => l);
        const episodes = [];
        let currentEpisode = null;

        for (let line of lines) {
            if (line.startsWith('#EXTINF:')) {
                const tvgLogoMatch = line.match(/tvg-logo="([^"]*)"/);
                const groupMatch = line.match(/group-title="([^"]*)"/);
                const titleMatch = line.match(/,(.+)$/);

                currentEpisode = {
                    tvgLogo: tvgLogoMatch ? tvgLogoMatch[1] : '',
                    group: groupMatch ? groupMatch[1] : 'Uncategorized',
                    title: titleMatch ? titleMatch[1].trim() : 'Untitled',
                    url: '',
                    addedAt: Date.now()
                };
            } else if (line && !line.startsWith('#') && currentEpisode) {
                currentEpisode.url = line;
                episodes.push(currentEpisode);
                currentEpisode = null;
            }
        }

        return episodes;
    }
};

const XtreamAPI = {
    async authenticate(serverUrl, username, password) {
        try {
            const url = `${serverUrl}/player_api.php?username=${username}&password=${password}`;
            const response = await fetch(url);
            const data = await response.json();
            
            if (data.user_info) {
                return { success: true, data };
            }
            return { success: false, error: 'Authentication failed' };
        } catch (error) {
            return { success: false, error: error.message };
        }
    },

    async getStreams(serverUrl, username, password, type = 'live') {
        try {
            const url = `${serverUrl}/player_api.php?username=${username}&password=${password}&action=get_${type}_streams`;
            const response = await fetch(url);
            const streams = await response.json();
            
            return streams.map(stream => ({
                title: stream.name,
                url: `${serverUrl}/${type}/${username}/${password}/${stream.stream_id}.${stream.container_extension || 'm3u8'}`,
                group: stream.category_name || 'Uncategorized',
                tvgLogo: stream.stream_icon || '',
                addedAt: Date.now()
            }));
        } catch (error) {
            console.error('Xtream API error:', error);
            return [];
        }
    }
};

const StalkerAPI = {
    async getChannels(portalUrl, macAddress) {
        try {
            Utils.showToast('Stalker Portal support coming soon', 'info');
            return [];
        } catch (error) {
            console.error('Stalker API error:', error);
            return [];
        }
    }
};

const PlaylistLoader = {
    currentType: 'm3u',

    selectType(type) {
        this.currentType = type;
        document.querySelectorAll('.playlist-type-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.type === type);
        });
        document.querySelectorAll('.playlist-content').forEach(content => {
            content.classList.toggle('active', content.id === `${type}-content`);
        });
    },

    async loadFromURL() {
        const url = document.getElementById('playlist-url').value.trim();
        if (!url) {
            Utils.showToast('Please enter a URL', 'error');
            return;
        }

        Utils.showToast('Loading playlist...', 'info');
        
        try {
            const response = await fetch(url);
            const text = await response.text();
            const episodes = M3UParser.parse(text);
            
            if (episodes.length > 0) {
                const name = url.split('/').pop().split('.')[0] || 'Playlist';
                Player.loadPlaylist(episodes, name, false);
            } else {
                Utils.showToast('No channels found in playlist', 'error');
            }
        } catch (error) {
            Utils.showToast('Failed to load playlist', 'error');
        }
    },

    loadFromText() {
        const text = document.getElementById('playlist-text').value.trim();
        const name = document.getElementById('playlist-name').value.trim() || 'Custom Playlist';
        
        if (!text) {
            Utils.showToast('Please paste M3U content', 'error');
            return;
        }

        const episodes = M3UParser.parse(text);
        if (episodes.length > 0) {
            Player.loadPlaylist(episodes, name, false);
        } else {
            Utils.showToast('No channels found', 'error');
        }
    },

    async loadFromXtream() {
        const url = document.getElementById('xtream-url').value.trim();
        const username = document.getElementById('xtream-username').value.trim();
        const password = document.getElementById('xtream-password').value.trim();

        if (!url || !username || !password) {
            Utils.showToast('Please fill all fields', 'error');
            return;
        }

        Utils.showToast('Connecting to Xtream...', 'info');
        
        const auth = await XtreamAPI.authenticate(url, username, password);
        if (auth.success) {
            const streams = await XtreamAPI.getStreams(url, username, password, 'live');
            if (streams.length > 0) {
                Player.loadPlaylist(streams, 'Xtream Playlist', false);
            } else {
                Utils.showToast('No streams found', 'error');
            }
        } else {
            Utils.showToast('Connection failed: ' + auth.error, 'error');
        }
    },

    async loadFromStalker() {
        const url = document.getElementById('stalker-url').value.trim();
        const mac = document.getElementById('stalker-mac').value.trim();

        if (!url || !mac) {
            Utils.showToast('Please fill all fields', 'error');
            return;
        }

        const channels = await StalkerAPI.getChannels(url, mac);
        if (channels.length > 0) {
            Player.loadPlaylist(channels, 'Stalker Portal', false);
        }
    }
};

const Favorites = {
    getFavorites() {
        return Utils.getStorage(CONFIG.STORAGE_KEYS.FAVORITES) || [];
    },
    
    isFavorite(url) {
        return this.getFavorites().includes(url);
    },
    
    toggle(episode) {
        if (!episode) return;
        const favorites = this.getFavorites();
        const index = favorites.indexOf(episode.url);
        
        if (index > -1) {
            favorites.splice(index, 1);
            Utils.showToast('Removed from favorites', 'info');
        } else {
            favorites.push(episode.url);
            Utils.showToast('Added to favorites', 'success');
        }
        
        Utils.setStorage(CONFIG.STORAGE_KEYS.FAVORITES, favorites);
        Player.renderEpisodes();
        return index === -1;
    },
    
    getAll() {
        const favorites = this.getFavorites();
        return Player.currentPlaylist.filter(ep => favorites.includes(ep.url));
    }
};

const WatchHistory = {
    addToHistory(episode) {
        const history = Utils.getStorage(CONFIG.STORAGE_KEYS.WATCH_HISTORY) || [];
        const entry = {
            ...episode,
            watchedAt: Date.now()
        };
        
        const existing = history.findIndex(h => h.url === episode.url);
        if (existing > -1) {
            history.splice(existing, 1);
        }
        
        history.unshift(entry);
        Utils.setStorage(CONFIG.STORAGE_KEYS.WATCH_HISTORY, history.slice(0, 100));
    },
    
    getHistory() {
        return Utils.getStorage(CONFIG.STORAGE_KEYS.WATCH_HISTORY) || [];
    },
    
    clearHistory() {
        Utils.setStorage(CONFIG.STORAGE_KEYS.WATCH_HISTORY, []);
        Utils.showToast('Watch history cleared', 'success');
        Library.render();
    }
};

const Library = {
    render() {
        const playlists = Utils.getStorage(CONFIG.STORAGE_KEYS.PLAYLISTS) || {};
        const favorites = Favorites.getFavorites();
        const history = WatchHistory.getHistory();
        
        document.getElementById('library-playlists-count').textContent = Object.keys(playlists).length;
        document.getElementById('library-favorites-count').textContent = favorites.length;
        document.getElementById('library-history-count').textContent = history.length;
        
        const playlistsHtml = Object.keys(playlists).map(name => {
            const playlist = playlists[name];
            return `
                <div class="card" onclick="Player.loadSavedPlaylist('${Utils.escapeHtml(name)}')">
                    <h4>${Utils.escapeHtml(name)}</h4>
                    <p style="color: var(--text-secondary); margin: 8px 0;">${playlist.episodes.length} channels</p>
                    <div style="display: flex; gap: 8px; margin-top: 12px;">
                        <button class="btn btn-small" onclick="event.stopPropagation(); Player.loadSavedPlaylist('${Utils.escapeHtml(name)}')">
                            <span class="material-icons" style="font-size: 16px;">play_arrow</span> Load
                        </button>
                        <button class="btn btn-small btn-secondary" onclick="event.stopPropagation(); Library.deletePlaylist('${Utils.escapeHtml(name)}')">
                            <span class="material-icons" style="font-size: 16px;">delete</span>
                        </button>
                    </div>
                </div>
            `;
        }).join('') || '<div class="empty-state"><span class="material-icons">playlist_remove</span><p>No saved playlists</p></div>';
        
        document.getElementById('library-playlists').innerHTML = playlistsHtml;
        
        const favoritesHtml = Favorites.getAll().slice(0, 12).map(item => `
            <div class="card" onclick="Player.playEpisodeByUrl('${Utils.escapeHtml(item.url)}')">
                ${item.tvgLogo ? `<img src="${Utils.escapeHtml(item.tvgLogo)}" style="max-width: 100%; height: 120px; object-fit: cover; border-radius: 8px; margin-bottom: 12px;" alt="">` : ''}
                <h4>${Utils.escapeHtml(item.title)}</h4>
                <p style="color: var(--text-secondary); font-size: 13px; margin-top: 8px;">${Utils.escapeHtml(item.group)}</p>
            </div>
        `).join('') || '<div class="empty-state"><span class="material-icons">star_border</span><p>No favorites</p></div>';
        
        document.getElementById('library-favorites').innerHTML = favoritesHtml;
        
        const historyHtml = history.slice(0, 12).map(item => `
            <div class="card" onclick="Player.playEpisodeByUrl('${Utils.escapeHtml(item.url)}')">
                ${item.tvgLogo ? `<img src="${Utils.escapeHtml(item.tvgLogo)}" style="max-width: 100%; height: 120px; object-fit: cover; border-radius: 8px; margin-bottom: 12px;" alt="">` : ''}
                <h4>${Utils.escapeHtml(item.title)}</h4>
                <p style="color: var(--text-secondary); font-size: 13px; margin-top: 8px;">${new Date(item.watchedAt).toLocaleString()}</p>
            </div>
        `).join('') || '<div class="empty-state"><span class="material-icons">history</span><p>No watch history</p></div>';
        
        document.getElementById('library-history').innerHTML = historyHtml;
    },
    
    deletePlaylist(name) {
        if (!confirm(`Delete playlist "${name}"?`)) return;
        const playlists = Utils.getStorage(CONFIG.STORAGE_KEYS.PLAYLISTS) || {};
        delete playlists[name];
        Utils.setStorage(CONFIG.STORAGE_KEYS.PLAYLISTS, playlists);
        this.render();
        Utils.showToast(`Deleted "${name}"`, 'success');
    }
};

const Stats = {
    render() {
        const playlists = Utils.getStorage(CONFIG.STORAGE_KEYS.PLAYLISTS) || {};
        const history = WatchHistory.getHistory();
        const favorites = Favorites.getFavorites();
        
        const totalChannels = Object.values(playlists).reduce((sum, p) => sum + p.episodes.length, 0);
        const totalPlaylists = Object.keys(playlists).length;
        const totalWatched = history.length;
        const totalFavorites = favorites.length;
        
        document.getElementById('stats-playlists').textContent = totalPlaylists;
        document.getElementById('stats-channels').textContent = totalChannels;
        document.getElementById('stats-watched').textContent = totalWatched;
        document.getElementById('stats-favorites').textContent = totalFavorites;
        
        const groupStats = {};
        history.forEach(item => {
            groupStats[item.group] = (groupStats[item.group] || 0) + 1;
        });
        
        const topGroups = Object.entries(groupStats)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 5)
            .map(([group, count]) => `
                <div style="padding: 12px; border-bottom: 1px solid var(--border); display: flex; justify-content: space-between;">
                    <strong>${Utils.escapeHtml(group)}</strong>
                    <span style="color: var(--primary);">${count} videos</span>
                </div>
            `).join('') || '<p class="empty-state">No data</p>';
        
        document.getElementById('stats-top-categories').innerHTML = topGroups;
        
        const recentActivity = history.slice(0, 8).map(item => `
            <div style="padding: 12px; border-bottom: 1px solid var(--border);">
                <strong>${Utils.escapeHtml(item.title)}</strong><br>
                <small style="color: var(--text-secondary);">${new Date(item.watchedAt).toLocaleString()}</small>
            </div>
        `).join('') || '<p class="empty-state">No activity</p>';
        
        document.getElementById('stats-recent').innerHTML = recentActivity;
    }
};

const Settings = {
    render() {
        const settings = Utils.getStorage(CONFIG.STORAGE_KEYS.SETTINGS) || {
            autoplay: true,
            quality: 'auto',
            autoNext: true
        };
        
        const playerMode = localStorage.getItem(CONFIG.STORAGE_KEYS.PLAYER_MODE) || 'native';
        
        document.getElementById('setting-player').value = playerMode;
        document.getElementById('setting-autoplay').checked = settings.autoplay;
        document.getElementById('setting-quality').value = settings.quality;
        document.getElementById('setting-auto-next').checked = settings.autoNext;
    },
    
    save() {
        const settings = {
            autoplay: document.getElementById('setting-autoplay').checked,
            quality: document.getElementById('setting-quality').value,
            autoNext: document.getElementById('setting-auto-next').checked
        };
        
        const playerMode = document.getElementById('setting-player').value;
        localStorage.setItem(CONFIG.STORAGE_KEYS.PLAYER_MODE, playerMode);
        
        Utils.setStorage(CONFIG.STORAGE_KEYS.SETTINGS, settings);
        Utils.showToast('Settings saved', 'success');
    },
    
    clearAllData() {
        if (!confirm('⚠️ Clear all data? This cannot be undone.')) return;
        
        localStorage.clear();
        Utils.showToast('All data cleared', 'success');
        setTimeout(() => location.reload(), 1500);
    },
    
    exportData() {
        const data = {
            playlists: Utils.getStorage(CONFIG.STORAGE_KEYS.PLAYLISTS),
            favorites: Utils.getStorage(CONFIG.STORAGE_KEYS.FAVORITES),
            history: Utils.getStorage(CONFIG.STORAGE_KEYS.WATCH_HISTORY),
            settings: Utils.getStorage(CONFIG.STORAGE_KEYS.SETTINGS)
        };
        
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `flixoura-backup-${Date.now()}.json`;
        a.click();
        Utils.showToast('Data exported', 'success');
    }
};

const Player = {
    currentPlaylist: [],
    currentIndex: -1,
    currentPlayerMode: 'native',
    searchTerm: '',
    filterGroup: 'all',
    sortMode: 'default',
    isSavedPlaylist: false,
    
    hlsInstance: null,
    playerjsInstance: null,
    videojsInstance: null,
    clapprInstance: null,
    dplayerInstance: null,
    
    init() {
        this.currentPlayerMode = localStorage.getItem(CONFIG.STORAGE_KEYS.PLAYER_MODE) || 'native';
        
        const videoPlayer = document.getElementById('video-player');
        if (videoPlayer) {
            videoPlayer.addEventListener('timeupdate', () => this.saveProgress());
            videoPlayer.addEventListener('ended', () => {
                const settings = Utils.getStorage(CONFIG.STORAGE_KEYS.SETTINGS) || {};
                if (settings.autoNext !== false) {
                    this.nextEpisode();
                }
            });
        }

        const searchInput = document.getElementById('player-search');
        const groupFilter = document.getElementById('player-group-filter');
        const sortSelect = document.getElementById('player-sort');
        
        if (searchInput) {
            searchInput.addEventListener('input', (e) => {
                this.searchTerm = e.target.value.toLowerCase();
                this.renderEpisodes();
            });
        }
        
        if (groupFilter) {
            groupFilter.addEventListener('change', (e) => {
                this.filterGroup = e.target.value;
                this.renderEpisodes();
            });
        }

        if (sortSelect) {
            sortSelect.addEventListener('change', (e) => {
                this.sortMode = e.target.value;
                this.renderEpisodes();
            });
        }
        
        this.setupFileUpload();
    },

    setupFileUpload() {
        const dropZone = document.getElementById('drop-zone');
        const fileInput = document.getElementById('file-input');

        if (dropZone && fileInput) {
            dropZone.addEventListener('click', () => fileInput.click());
            
            dropZone.addEventListener('dragover', (e) => {
                e.preventDefault();
                dropZone.classList.add('drag-over');
            });

            dropZone.addEventListener('dragleave', () => {
                dropZone.classList.remove('drag-over');
            });

            dropZone.addEventListener('drop', (e) => {
                e.preventDefault();
                dropZone.classList.remove('drag-over');
                const file = e.dataTransfer.files[0];
                if (file) this.handleFile(file);
            });

            fileInput.addEventListener('change', (e) => {
                const file = e.target.files[0];
                if (file) this.handleFile(file);
            });
        }
    },

    handleFile(file) {
        const reader = new FileReader();
        reader.onload = (e) => {
            const content = e.target.result;
            const episodes = M3UParser.parse(content);
            if (episodes.length > 0) {
                this.loadPlaylist(episodes, file.name.split('.')[0], false);
            } else {
                Utils.showToast('No channels found', 'error');
            }
        };
        reader.readAsText(file);
    },

    loadPlaylist(episodes, name, isSaved = false) {
        this.currentPlaylist = episodes;
        this.currentIndex = -1;
        this.isSavedPlaylist = isSaved;
        
        const saveBtn = document.getElementById('playlist-save-btn');
        if (saveBtn) {
            saveBtn.style.display = isSaved ? 'none' : 'inline-flex';
        }

        Utils.showToast(`Loaded ${episodes.length} channels from "${name}"`, 'success');
        Router.navigate('player');
        this.populateGroupFilter();
        this.renderEpisodes();
    },
    
    populateGroupFilter() {
        const select = document.getElementById('player-group-filter');
        if (!select) return;
        
        const groups = new Set(this.currentPlaylist.map(e => e.group));
        select.innerHTML = '<option value="all">All Categories</option>';
        
        Array.from(groups).sort().forEach(group => {
            const option = document.createElement('option');
            option.value = group;
            option.textContent = group;
            select.appendChild(option);
        });
    },

    sortPlaylist(playlist) {
        const sorted = [...playlist];
        switch(this.sortMode) {
            case 'name-asc':
                return sorted.sort((a, b) => a.title.localeCompare(b.title));
            case 'name-desc':
                return sorted.sort((a, b) => b.title.localeCompare(a.title));
            case 'date-desc':
                return sorted.sort((a, b) => (b.addedAt || 0) - (a.addedAt || 0));
            case 'date-asc':
                return sorted.sort((a, b) => (a.addedAt || 0) - (b.addedAt || 0));
            default:
                return sorted;
        }
    },
    
    renderEpisodes() {
        const grid = document.getElementById('player-episodes-grid');
        const countEl = document.getElementById('player-count');
        if (!grid) return;
        
        let filtered = this.currentPlaylist;
        
        if (this.searchTerm) {
            filtered = filtered.filter(ep => 
                ep.title.toLowerCase().includes(this.searchTerm) ||
                ep.group.toLowerCase().includes(this.searchTerm)
            );
        }
        
        if (this.filterGroup && this.filterGroup !== 'all') {
            filtered = filtered.filter(ep => ep.group === this.filterGroup);
        }

        filtered = this.sortPlaylist(filtered);

        if (countEl) countEl.textContent = filtered.length;
        
        const html = filtered.map((episode, idx) => {
            const originalIndex = this.currentPlaylist.indexOf(episode);
            const isPlaying = originalIndex === this.currentIndex;
            const isFavorite = Favorites.isFavorite(episode.url);
            
            return `
                <div class="card ${isPlaying ? 'playing' : ''} ${isFavorite ? 'favorite' : ''}" onclick="Player.playEpisode(${originalIndex})">
                    ${episode.tvgLogo ? `<img src="${Utils.escapeHtml(episode.tvgLogo)}" style="width: 100%; height: 120px; object-fit: cover; border-radius: 8px; margin-bottom: 12px;" alt="">` : ''}
                    <div style="font-size: 11px; color: var(--text-muted); text-transform: uppercase; margin-bottom: 6px; font-weight: 600;">${Utils.escapeHtml(episode.group)}</div>
                    <h4>${Utils.escapeHtml(episode.title)}</h4>
                    <div style="display: flex; gap: 6px; margin-top: 12px;">
                        <button class="btn btn-small" onclick="event.stopPropagation(); Player.playEpisode(${originalIndex})" style="flex: 1;">
                            <span class="material-icons" style="font-size: 14px;">play_arrow</span>
                        </button>
                        <button class="btn btn-small btn-secondary" onclick="event.stopPropagation(); Favorites.toggle(Player.currentPlaylist[${originalIndex}])">
                            <span class="material-icons" style="font-size: 14px;">${isFavorite ? 'favorite' : 'favorite_border'}</span>
                        </button>
                    </div>
                </div>
            `;
        }).join('');
        
        grid.innerHTML = html || '<div class="empty-state"><span class="material-icons">search_off</span><p>No channels found</p></div>';
    },

    async playEpisode(index) {
        if (index < 0 || index >= this.currentPlaylist.length) return;
        
        this.currentIndex = index;
        const episode = this.currentPlaylist[index];
        
        document.getElementById('current-title').textContent = episode.title;
        const logo = document.getElementById('current-logo');
        if (episode.tvgLogo) {
            logo.src = episode.tvgLogo;
            logo.style.display = 'block';
        } else {
            logo.style.display = 'none';
        }
        
        document.getElementById('player-container').style.display = 'block';
        
        WatchHistory.addToHistory(episode);
        this.currentPlayerMode = localStorage.getItem(CONFIG.STORAGE_KEYS.PLAYER_MODE) || 'native';
        
        this.destroyAllPlayers();
        
        switch(this.currentPlayerMode) {
            case 'native':
                await this.initNativePlayer(episode.url);
                break;
            case 'playerjs':
                this.initPlayerJS(episode.url);
                break;
            case 'videojs':
                this.initVideoJS(episode.url);
                break;
            case 'clappr':
                this.initClappr(episode.url);
                break;
            case 'dplayer':
                this.initDPlayer(episode.url);
                break;
        }
        
        this.renderEpisodes();
    },

    destroyAllPlayers() {
        document.querySelectorAll('.player-container').forEach(el => el.style.display = 'none');
        
        if (this.hlsInstance) {
            this.hlsInstance.destroy();
            this.hlsInstance = null;
        }
        if (this.videojsInstance) {
            this.videojsInstance.dispose();
            this.videojsInstance = null;
        }
        if (this.clapprInstance) {
            this.clapprInstance.destroy();
            this.clapprInstance = null;
        }
        if (this.dplayerInstance) {
            this.dplayerInstance.destroy();
            this.dplayerInstance = null;
        }
    },

    async initNativePlayer(url) {
        const container = document.getElementById('native-player-container');
        const video = document.getElementById('video-player');
        container.style.display = 'block';
        
        if (url.includes('.m3u8') && Hls.isSupported()) {
            this.hlsInstance = new Hls();
            this.hlsInstance.loadSource(url);
            this.hlsInstance.attachMedia(video);
        } else {
            video.src = url;
        }
        
        video.play();
    },

    initPlayerJS(url) {
        const container = document.getElementById('playerjs-player-container');
        container.style.display = 'block';
        
        if (typeof Playerjs !== 'undefined') {
            this.playerjsInstance = new Playerjs({ id: 'player', file: url });
        }
    },

    initVideoJS(url) {
        const container = document.getElementById('videojs-player-container');
        container.style.display = 'block';
        
        if (typeof videojs !== 'undefined') {
            this.videojsInstance = videojs('videojs-player');
            this.videojsInstance.src({ src: url, type: 'application/x-mpegURL' });
            this.videojsInstance.play();
        }
    },

    initClappr(url) {
        const container = document.getElementById('clappr-player-container');
        container.style.display = 'block';
        
        if (typeof Clappr !== 'undefined') {
            this.clapprInstance = new Clappr.Player({
                source: url,
                parentId: '#clappr-player',
                width: '100%',
                height: '500px'
            });
        }
    },

    initDPlayer(url) {
        const container = document.getElementById('dplayer-container');
        container.style.display = 'block';
        
        if (typeof DPlayer !== 'undefined') {
            this.dplayerInstance = new DPlayer({
                container: document.getElementById('dplayer'),
                video: {
                    url: url,
                    type: 'auto'
                }
            });
        }
    },

    playEpisodeByUrl(url) {
        const index = this.currentPlaylist.findIndex(ep => ep.url === url);
        if (index !== -1) {
            this.playEpisode(index);
            Router.navigate('player');
        }
    },

    previousEpisode() {
        if (this.currentIndex > 0) {
            this.playEpisode(this.currentIndex - 1);
        }
    },

    nextEpisode() {
        if (this.currentIndex < this.currentPlaylist.length - 1) {
            this.playEpisode(this.currentIndex + 1);
        }
    },

    closePlayer() {
        document.getElementById('player-container').style.display = 'none';
        this.destroyAllPlayers();
        this.currentIndex = -1;
        this.renderEpisodes();
    },

    saveProgress() {
        if (this.currentIndex === -1) return;
        const video = document.getElementById('video-player');
        if (video && !isNaN(video.currentTime) && !isNaN(video.duration)) {
            const resumeData = Utils.getStorage(CONFIG.STORAGE_KEYS.RESUME_DATA) || {};
            const episode = this.currentPlaylist[this.currentIndex];
            resumeData[episode.url] = {
                time: video.currentTime,
                duration: video.duration
            };
            Utils.setStorage(CONFIG.STORAGE_KEYS.RESUME_DATA, resumeData);
        }
    },

    saveCurrentPlaylist() {
        if (this.currentPlaylist.length === 0) return;
        
        const name = prompt('Enter playlist name:');
        if (!name) return;
        
        const playlists = Utils.getStorage(CONFIG.STORAGE_KEYS.PLAYLISTS) || {};
        playlists[name] = {
            episodes: this.currentPlaylist,
            createdAt: Date.now()
        };
        
        Utils.setStorage(CONFIG.STORAGE_KEYS.PLAYLISTS, playlists);
        Utils.showToast(`Playlist "${name}" saved`, 'success');
        this.isSavedPlaylist = true;
        document.getElementById('playlist-save-btn').style.display = 'none';
    },

    loadSavedPlaylist(name) {
        const playlists = Utils.getStorage(CONFIG.STORAGE_KEYS.PLAYLISTS) || {};
        const playlist = playlists[name];
        
        if (playlist) {
            this.loadPlaylist(playlist.episodes, name, true);
        }
    }
};

function switchTab(tab) {
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.tab === tab);
    });
    document.querySelectorAll('.tab-content').forEach(content => {
        content.classList.toggle('active', content.id === `${tab}-tab`);
    });
}

function toggleMobileMenu() {
    document.getElementById('nav-menu')?.classList.toggle('active');
}

document.addEventListener('DOMContentLoaded', () => {
    ThemeManager.init();
    Router.init();
    Player.init();
    
    if (window.location.hash.slice(1) === 'player') {
        Player.renderEpisodes();
    }
});
