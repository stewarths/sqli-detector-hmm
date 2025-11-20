import api from './api';

export const userService = {
  getUsers: (params = {}) => {
    const queryParams = new URLSearchParams(params).toString();
    return api.get(`/api/users/?${queryParams}`);
  },
  
  getUser: (id) => {
    return api.get(`/api/users/${id}/`);
  },
  
  createUser: (userData) => {
    return api.post('/api/users/create/', userData);
  },
  
  updateUser: (id, userData) => {
    return api.put(`/api/users/${id}/update/`, userData);
  },
  
  deleteUser: (id) => {
    return api.delete(`/api/users/${id}/delete/`);
  }
};