import api from './api';

export const dashboardService = {
  async getStats() {
    const { data } = await api.get('/dashboard/stats');
    return data.data;
  },

  async getAnalytics() {
    const { data } = await api.get('/dashboard/analytics');
    return data.data;
  },

  async getRecentActivity(limit = 15) {
    const { data } = await api.get('/dashboard/recent-activity', { params: { limit } });
    return data.data.activities;
  }
};
