#!/bin/sh

# 启动前端服务和后端Socket.io服务
echo "Starting frontend and backend services..."

# 启动前端服务（在后台）
pnpm preview --host 0.0.0.0 --port 6000 &

# 启动Socket.io服务器（在后台）
cd server && node index.js &

# 等待所有后台进程
echo "Services started successfully!"
echo "Frontend: http://localhost:6000"
echo "Socket.io server: ws://localhost:6003"

# 保持容器运行
wait