import axios from 'axios';

const client = axios.create({
  baseURL: '/',
  timeout: 10000,
});

// 请求拦截器：自动附加 Token header
client.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token && !config.skipAuth) {
    config.headers.Token = token;
  }
  delete config.skipAuth;
  return config;
});

// 响应拦截器：解包 axios response，处理 401
client.interceptors.response.use(
  (res) => res.data,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('root');
      // 可选：跳转到登录页
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error.response?.data || error);
  }
);

export default client;
