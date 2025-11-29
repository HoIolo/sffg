# Docker部署指南

## 项目概述
这是一个基于React + TypeScript + Vite的游戏项目，包含Socket.io多人游戏服务器。

## 部署步骤

### 1. 安装Docker和Docker Compose
在服务器上安装Docker和Docker Compose：

```bash
# 安装Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh

# 安装Docker Compose
sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose
```

### 2. 克隆项目代码
```bash
git clone <你的项目仓库>
cd 暗影格斗：火柴人
```

### 3. 构建和运行容器
```bash
# 使用Docker Compose构建和启动
docker-compose up -d --build

# 或者使用Docker命令构建
docker build -t shadow-fighter-game .
docker run -d -p 6000:6000 -p 6003:6003 --name shadow-fighter-game shadow-fighter-game
```

### 4. 验证部署
```bash
# 检查容器状态
docker ps

# 查看日志
docker logs shadow-fighter-game

# 测试服务
# 前端应用: http://your-server-ip:6000
# Socket.io服务器: ws://your-server-ip:6003 
```

### 5. 环境变量配置（可选）
如果需要配置环境变量，可以创建`.env`文件：

```bash
# 创建环境变量文件
cat > .env << EOF
GEMINI_API_KEY=your_gemini_api_key_here
NODE_ENV=production
PORT=6000
SOCKET_PORT=6003
EOF
```

然后在docker-compose.yml中添加环境变量引用。

### 6. 生产环境优化

#### 使用Nginx反向代理
创建`nginx.conf`：
```nginx
server {
    listen 80;
    server_name your-domain.com;

    location / {
        proxy_pass http://localhost:6000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }

    location /socket.io/ {
        proxy_pass http://localhost:6003;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

#### 启用HTTPS
使用Let's Encrypt获取SSL证书：
```bash
# 安装Certbot
sudo apt-get install certbot python3-certbot-nginx

# 获取证书
sudo certbot --nginx -d your-domain.com
```

### 7. 监控和维护

#### 查看容器状态
```bash
docker-compose ps
docker-compose logs -f
```

#### 更新部署
```bash
# 拉取最新代码
git pull origin main

# 重新构建和启动
docker-compose down
docker-compose up -d --build
```

#### 备份数据
```bash
# 创建备份
docker commit shadow-fighter-game shadow-fighter-game-backup
```

## 端口说明
- **3000**: 前端React应用
- **3003**: Socket.io多人游戏服务器

## 故障排除

### 容器无法启动
```bash
# 查看详细日志
docker-compose logs

# 检查端口占用
netstat -tulpn | grep -E ':(6000|6003)'
```

### 构建失败
```bash
# 清理缓存
docker system prune -a

# 重新构建
docker-compose build --no-cache
```

### 性能问题
```bash
# 监控资源使用
docker stats

# 查看容器资源限制
docker inspect shadow-fighter-game | grep -A 10 "HostConfig"
```