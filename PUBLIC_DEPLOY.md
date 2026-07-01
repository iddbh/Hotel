# 公网部署说明

## Nginx 在本项目中的职责

生产部署时，外部流量只需要进入 `frontend` 容器里的 Nginx：

- 访问 `/` 时，Nginx 返回 React 打包后的静态文件。
- 访问 `/user/`、`/guest/`、`/manager/`、`/uploads/` 时，Nginx 反向代理到 Spring Boot 后端 `backend:8080`。
- 生产配置会把 HTTP 自动重定向到 HTTPS，并由 Nginx 终止 TLS。

## 公网访问前提

1. 准备一台有公网 IP 的服务器，或把路由器公网端口转发到部署机器。
2. 放行服务器安全组和系统防火墙的 `80/tcp`、`443/tcp`。
3. 有域名时，把域名 A 记录解析到服务器公网 IP。
4. 修改 `.env`：

```bash
MYSQL_ROOT_PASSWORD=change-this
REDIS_PASSWORD=change-this-too

PUBLIC_HOST=hotel.example.com
PUBLIC_HTTP_PORT=80
PUBLIC_HTTPS_PORT=443

DOMAIN=hotel.example.com
EMAIL=admin@example.com
```

没有域名时，`PUBLIC_HOST` 可以临时填公网 IP，但 HTTPS 证书通常仍建议使用域名申请。

## 启动

```bash
bash deploy.sh
```

或手动执行：

```bash
docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build
```

启动后访问：

```text
https://你的域名
```

如果临时使用非标准端口，例如 `PUBLIC_HTTPS_PORT=8443`，访问地址就是：

```text
https://你的域名:8443
```

## 证书

仓库里的 `docker/nginx/generate-self-signed-cert.sh` 只适合测试。公网正式访问建议使用 Let's Encrypt 或购买证书，并把证书放到：

```text
docker/certs/fullchain.pem
docker/certs/privkey.pem
```

## 如果不用 Nginx

React 本身不会替代 Nginx 的流量分发能力。React 是运行在浏览器里的前端代码，它不能监听公网端口，也不能把 `/user/` 请求转发到后端容器。

开发环境里 `package.json` 的 `proxy` 只属于 React 开发服务器，适合本地调试；生产环境需要 Nginx、网关、负载均衡器，或者由后端 Spring Boot 直接托管前端静态文件。
