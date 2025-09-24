import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3001';

class ApiService {
  constructor() {
    this.client = axios.create({
      baseURL: API_BASE_URL,
      timeout: 30000,
      headers: {
        'Content-Type': 'application/json'
      }
    });

    // Request interceptor to add auth token
    this.client.interceptors.request.use(
      (config) => {
        const token = localStorage.getItem('auth_token');
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    // Response interceptor for error handling
    this.client.interceptors.response.use(
      (response) => response.data,
      (error) => {
        if (error.response?.status === 401) {
          // Token expired or invalid
          localStorage.removeItem('auth_token');
          window.location.href = '/';
        }
        return Promise.reject(error.response?.data || error);
      }
    );
  }

  // Auth endpoints
  async generateLoginMessage(walletAddress) {
    return await this.client.post('/api/auth/generate-message', {
      walletAddress
    });
  }

  async login(credentials) {
    return await this.client.post('/api/auth/login', credentials);
  }

  async logout() {
    return await this.client.post('/api/auth/logout');
  }

  async verifyToken() {
    return await this.client.get('/api/auth/verify');
  }

  async refreshBalance() {
    return await this.client.post('/api/auth/refresh-balance');
  }

  // Game endpoints
  async getGameTypes() {
    return await this.client.get('/api/games/types');
  }

  async getGameType(name) {
    return await this.client.get(`/api/games/types/${name}`);
  }

  async getGameHistory(params = {}) {
    const queryString = new URLSearchParams(params).toString();
    return await this.client.get(`/api/games/history?${queryString}`);
  }

  async getActiveGames() {
    return await this.client.get('/api/games/active');
  }

  async getMatchDetails(matchId) {
    return await this.client.get(`/api/games/match/${matchId}`);
  }

  async createMatch(gameTypeId, maxPlayers) {
    return await this.client.post('/api/games/create-match', {
      gameTypeId,
      maxPlayers
    });
  }

  async getGameStats() {
    return await this.client.get('/api/games/stats');
  }

  // User endpoints
  async getProfile() {
    return await this.client.get('/api/users/profile');
  }

  async updateProfile(profileData) {
    return await this.client.put('/api/users/profile', profileData);
  }

  async getUserStats() {
    return await this.client.get('/api/users/stats');
  }

  async getUserAchievements() {
    return await this.client.get('/api/users/achievements');
  }

  // Leaderboard endpoints
  async getLeaderboard(params = {}) {
    const queryString = new URLSearchParams(params).toString();
    return await this.client.get(`/api/leaderboard?${queryString}`);
  }

  async getGlobalLeaderboard(gameType = null) {
    const params = gameType ? { gameType } : {};
    const queryString = new URLSearchParams(params).toString();
    return await this.client.get(`/api/leaderboard/global?${queryString}`);
  }

  async getDailyLeaderboard(gameType = null) {
    const params = gameType ? { gameType } : {};
    const queryString = new URLSearchParams(params).toString();
    return await this.client.get(`/api/leaderboard/daily?${queryString}`);
  }

  async getWeeklyLeaderboard(gameType = null) {
    const params = gameType ? { gameType } : {};
    const queryString = new URLSearchParams(params).toString();
    return await this.client.get(`/api/leaderboard/weekly?${queryString}`);
  }

  async getMonthlyLeaderboard(gameType = null) {
    const params = gameType ? { gameType } : {};
    const queryString = new URLSearchParams(params).toString();
    return await this.client.get(`/api/leaderboard/monthly?${queryString}`);
  }

  // Tournament endpoints (future feature)
  async getTournaments() {
    return await this.client.get('/api/tournaments');
  }

  async joinTournament(tournamentId) {
    return await this.client.post(`/api/tournaments/${tournamentId}/join`);
  }

  // Transaction endpoints
  async getTransactionHistory(params = {}) {
    const queryString = new URLSearchParams(params).toString();
    return await this.client.get(`/api/transactions?${queryString}`);
  }

  async getPendingTransactions() {
    return await this.client.get('/api/transactions/pending');
  }

  // Health check
  async healthCheck() {
    return await this.client.get('/health');
  }

  // Generic request methods for custom endpoints
  async get(endpoint, params = {}) {
    const queryString = new URLSearchParams(params).toString();
    const url = queryString ? `${endpoint}?${queryString}` : endpoint;
    return await this.client.get(url);
  }

  async post(endpoint, data = {}) {
    return await this.client.post(endpoint, data);
  }

  async put(endpoint, data = {}) {
    return await this.client.put(endpoint, data);
  }

  async delete(endpoint) {
    return await this.client.delete(endpoint);
  }

  // Utility methods
  handleError(error) {
    console.error('API Error:', error);
    
    if (error.response) {
      // Server responded with error status
      return {
        success: false,
        error: error.response.data?.error || error.response.data?.message || 'Server error',
        status: error.response.status
      };
    } else if (error.request) {
      // Network error
      return {
        success: false,
        error: 'Network error. Please check your connection.',
        status: 0
      };
    } else {
      // Other error
      return {
        success: false,
        error: error.message || 'Unknown error',
        status: 0
      };
    }
  }

  // Get base URL for websocket connections
  getSocketUrl() {
    return process.env.REACT_APP_SOCKET_URL || 'http://localhost:3002';
  }
}

export default new ApiService();