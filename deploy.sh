#!/bin/bash
# ============================================
# Hotel Booking System — 一键部署脚本
# ============================================
set -e

echo "========================================"
echo "  Hotel Booking System — 部署"
echo "========================================"

# ---------- 0. 前置检查 ----------
echo ""
echo ">>> [0/5] 检查前置环境..."

if ! command -v docker &> /dev/null; then
    echo "❌ 未安装 Docker，请先安装：https://docs.docker.com/get-docker/"
    exit 1
fi

if ! docker compose version &> /dev/null; then
    echo "❌ 需要 Docker Compose v2，请升级 Docker Desktop"
    exit 1
fi

echo "✅ Docker $(docker --version | cut -d' ' -f3 | cut -d',' -f1)"
echo "✅ Docker Compose $(docker compose version --short)"

# ---------- 1. 环境变量 ----------
echo ""
echo ">>> [1/5] 准备环境变量..."

if [ ! -f .env ]; then
    if [ -f .env.example ]; then
        cp .env.example .env
        echo "⚠️  已从 .env.example 创建 .env 文件"
        echo "   请编辑 .env 修改默认密码后再部署！"
        echo ""
        read -p "   按回车继续（使用默认密码），或 Ctrl+C 退出修改..."
    else
        echo "❌ 未找到 .env.example，请先创建 .env 文件"
        exit 1
    fi
else
    echo "✅ 已找到 .env 文件"
fi

set -a
# shellcheck disable=SC1091
source .env
set +a

PUBLIC_HOST="${PUBLIC_HOST:-${DOMAIN:-localhost}}"
PUBLIC_HTTP_PORT="${PUBLIC_HTTP_PORT:-80}"
PUBLIC_HTTPS_PORT="${PUBLIC_HTTPS_PORT:-443}"

HTTP_URL="http://${PUBLIC_HOST}"
HTTPS_URL="https://${PUBLIC_HOST}"
if [ "$PUBLIC_HTTP_PORT" != "80" ]; then
    HTTP_URL="${HTTP_URL}:${PUBLIC_HTTP_PORT}"
fi
if [ "$PUBLIC_HTTPS_PORT" != "443" ]; then
    HTTPS_URL="${HTTPS_URL}:${PUBLIC_HTTPS_PORT}"
fi

# ---------- 2. SSL 证书 ----------
echo ""
echo ">>> [2/5] 检查 SSL 证书..."

if [ ! -f docker/certs/fullchain.pem ] || [ ! -f docker/certs/privkey.pem ]; then
    echo "⚠️  未找到 SSL 证书，正在生成自签名证书..."
    bash docker/nginx/generate-self-signed-cert.sh
    echo ""
    echo "⚠️  当前使用自签名证书（浏览器会显示"不安全"警告）"
    echo "   生产环境请使用 Let's Encrypt 免费证书。"
else
    echo "✅ SSL 证书已就绪"
fi

# ---------- 3. 构建镜像 ----------
echo ""
echo ">>> [3/5] 构建 Docker 镜像..."

docker compose -f docker-compose.yml -f docker-compose.prod.yml build

# ---------- 4. 启动服务 ----------
echo ""
echo ">>> [4/5] 启动服务..."

docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d

# ---------- 5. 等待就绪 ----------
echo ""
echo ">>> [5/5] 等待服务就绪..."

echo -n "    等待 MySQL..."
for i in $(seq 1 30); do
    if docker compose -f docker-compose.yml -f docker-compose.prod.yml exec -T mysql mysqladmin ping -h localhost -u root -p"${MYSQL_ROOT_PASSWORD:-ChangeMeInProduction!}" --silent 2>/dev/null; then
        echo " ✅"
        break
    fi
    sleep 2
    echo -n "."
done

echo -n "    等待后端..."
for i in $(seq 1 30); do
    if curl -s -o /dev/null -w "%{http_code}" http://localhost:8081 2>/dev/null | grep -q "200\|404\|401"; then
        echo " ✅"
        break
    fi
    sleep 2
    echo -n "."
done

# ---------- 完成 ----------
echo ""
echo "========================================"
echo "  🎉 部署完成！"
echo "========================================"
echo ""
echo "  访问地址："
echo "    HTTPS:  ${HTTPS_URL}"
echo "    HTTP:   ${HTTP_URL}  (会自动重定向到 HTTPS)"
echo ""
echo "  提醒："
echo "    公网部署请在云服务器安全组/系统防火墙放行 ${PUBLIC_HTTP_PORT}/tcp 和 ${PUBLIC_HTTPS_PORT}/tcp"
echo "    使用正式域名时，请把域名 A 记录解析到服务器公网 IP，并替换 docker/certs 下的正式证书"
echo ""
echo "  测试账号（密码均为 123456）："
echo "    住客: zhangsan / lisi"
echo "    管理员: manager1"
echo ""
echo "  常用命令："
echo "    查看状态:  docker compose -f docker-compose.yml -f docker-compose.prod.yml ps"
echo "    查看日志:  docker compose -f docker-compose.yml -f docker-compose.prod.yml logs -f"
echo "    停止服务:  docker compose -f docker-compose.yml -f docker-compose.prod.yml down"
echo "    重置数据:  docker compose -f docker-compose.yml -f docker-compose.prod.yml down -v"
echo ""
