import api from './api';

export const authService = {
  async login(credentials) {
    const { data } = await api.post('/auth/login', credentials);
    return data.data;
  },

  async register(payload) {
    const { data } = await api.post('/auth/register', payload);
    return data.data;
  },

  async getMe() {
    const { data } = await api.get('/auth/me');
    return data.data.user;
  },

  async updateProfile(payload) {
    const { data } = await api.put('/auth/profile', payload);
    return data.data.user;
  },

  async changePassword(payload) {
    const { data } = await api.put('/auth/password', payload);
    return data;
  }
};
