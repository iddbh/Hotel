import client from './client';

// POST /user/login?username=&password=
// 返回: {code, msg, data: {token, root}}
export const login = (username, password) =>
  client.post('/user/login', null, { params: { username, password }, skipAuth: true });

// POST /user/logout
// 返回: {code, msg}
export const logout = () => client.post('/user/logout');

// GET /user/me
// 返回: {code, msg, data: 用户资料}
export const getCurrentUser = () => client.get('/user/me');

// PUT /user/profile
// 返回: {code, msg, data: 更新后的用户资料}
export const updateProfile = (profile) => client.put('/user/profile', profile);

// POST /user/register/set (JSON body，无需验证码)
// 返回: {code, msg, data: {token, root}}
export const register = (guestData) =>
  client.post('/user/register/set', guestData, { skipAuth: true });
