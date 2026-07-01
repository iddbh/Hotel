import client from './client';

export const login = (username, password) =>
  client.post('/user/login', null, { params: { username, password }, skipAuth: true });

export const logout = () => client.post('/user/logout');

export const getCurrentUser = () => client.get('/user/me');

export const updateProfile = (profile) => client.put('/user/profile', profile);

export const uploadAvatar = (file) => {
  const formData = new FormData();
  formData.append('file', file);
  return client.post('/user/avatar/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
};

export const register = (guestData) =>
  client.post('/user/register/set', guestData, { skipAuth: true });
