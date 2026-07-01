#!/bin/bash
# ============================================
# 生成自签名 SSL 证书（用于本地测试 / 开发环境）
# 生产环境请用 Let's Encrypt 或购买正规证书
# ============================================

set -e

CERT_DIR="./docker/certs"
DAYS=365
COUNTRY="CN"
STATE="Guangdong"
CITY="Shenzhen"
ORG="Hotel Booking System"
CN="${PUBLIC_HOST:-${DOMAIN:-localhost}}"

echo ">>> 生成自签名 SSL 证书"
echo "    证书目录: $CERT_DIR"
echo "    有效期:   $DAYS 天"
echo "    通用名称: $CN"
echo ""

mkdir -p "$CERT_DIR"

# 生成私钥 + 自签名证书（一步完成）
openssl req -x509 -nodes -days "$DAYS" \
    -newkey rsa:2048 \
    -keyout "$CERT_DIR/privkey.pem" \
    -out    "$CERT_DIR/fullchain.pem" \
    -subj   "/C=$COUNTRY/ST=$STATE/L=$CITY/O=$ORG/CN=$CN"

chmod 600 "$CERT_DIR/privkey.pem"
chmod 644 "$CERT_DIR/fullchain.pem"

echo ""
echo "✅ 证书生成完毕！"
echo "   私钥:  $CERT_DIR/privkey.pem"
echo "   证书:  $CERT_DIR/fullchain.pem"
echo ""
echo "⚠️  自签名证书浏览器会显示"不安全"警告，这是正常的。"
echo "   生产环境请使用 Let's Encrypt 免费证书。"
