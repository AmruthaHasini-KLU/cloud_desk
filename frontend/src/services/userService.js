import api from './api';

export const userService = {
  async list(params = {}) {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(([, value]) => value !== '' && value !== undefined && value !== null)
    );
    const { data } = await api.get('/users', { params: cleanParams });
    return data.data.users;
  },

  async getById(id) {
    const { data } = await api.get(`/users/${id}`);
    return data.data.user;
  },

  async update(id, payload) {
    const { data } = await api.put(`/users/${id}`, payload);
    return data.data.user;
  },

  async remove(id) {
    const { data } = await api.delete(`/users/${id}`);
    return data.data;
  }
};
