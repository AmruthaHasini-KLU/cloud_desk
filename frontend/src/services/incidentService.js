import api from './api';

export const incidentService = {
  async list(params = {}) {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(([, value]) => value !== '' && value !== undefined && value !== null)
    );
    const { data } = await api.get('/incidents', { params: cleanParams });
    return {
      incidents: data.data.incidents,
      pagination: data.meta
    };
  },

  async getById(id) {
    const { data } = await api.get(`/incidents/${id}`);
    return data.data.incident;
  },

  async create(payload) {
    const { data } = await api.post('/incidents', payload);
    return data.data.incident;
  },

  async update(id, payload) {
    const { data } = await api.put(`/incidents/${id}`, payload);
    return data.data.incident;
  },

  async updateStatus(id, payload) {
    const { data } = await api.patch(`/incidents/${id}/status`, payload);
    return data.data.incident;
  },

  async assign(id, assignedTo) {
    const { data } = await api.patch(`/incidents/${id}/assign`, { assignedTo });
    return data.data.incident;
  },

  async remove(id) {
    const { data } = await api.delete(`/incidents/${id}`);
    return data.data;
  },

  async getComments(id) {
    const { data } = await api.get(`/incidents/${id}/comments`);
    return data.data.comments;
  },

  async addComment(id, message) {
    const { data } = await api.post(`/incidents/${id}/comments`, { message });
    return data.data.comment;
  },

  async getAuditLogs(id) {
    const { data } = await api.get(`/incidents/${id}/audit`);
    return data.data.auditLogs;
  }
};
