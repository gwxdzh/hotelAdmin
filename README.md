# 酒店管理系统

一个功能完整的酒店预订和管理系统，包括用户端和管理员端。

## 项目简介

本项目是一个全栈酒店管理系统，分为前端和后端两部分。系统支持用户浏览酒店房型、在线预订、查看订单记录等功能，同时为管理员提供全面的酒店运营管理功能，包括房间管理、订单管理、入住登记、退房结算、用户管理等。

## 技术栈

### 前端

- 框架：Vue 3 + TypeScript
- 状态管理：Pinia
- 路由：Vue Router
- UI 组件库：Element Plus
- 构建工具：Vite
- HTTP 客户端：Axios
- 图表库：ECharts
- 工具库：lodash-es、dayjs

### 后端

- 运行环境：Node.js
- 框架：Express
- 数据库：MongoDB + Mongoose
- 身份验证：JWT (jsonwebtoken)
- 密码加密：bcryptjs
- 文件上传：Multer
- 日志：Morgan
- 环境变量：dotenv

## 功能特性

### 用户端

- 浏览酒店首页和房型介绍
- 查看房间详情和价格
- 在线预订房间
- 查看个人订单记录
- 用户注册和登录
- 个人资料管理
- 评价和反馈

### 管理员端

- 数据统计看板
- 房间管理（添加、编辑、删除房型）
- 订单管理
- 入住登记
- 退房结算
- 用户管理
- 系统日志查看
- 轮播图管理

## 安装部署

### 前提条件

- Node.js (推荐 v14 以上版本)
- MongoDB (推荐 v4 以上版本)

### 安装步骤

1. 克隆项目到本地

   ```
   git clone [项目仓库地址]
   cd 酒店
   ```

2. 安装前端依赖

   ```
   cd client
   npm install
   ```

3. 安装后端依赖

   ```
   cd ../server
   npm install
   ```

4. 配置环境变量
   在 server 目录下创建.env 文件，配置以下信息：

   ```
   PORT=3000
   MONGODB_URI=mongodb://localhost:27017/hotel-management
   JWT_SECRET=your_jwt_secret
   ```

5. 初始化数据库
   ```
   npm run seed
   ```

### 启动项目

1. 启动后端服务

   ```
   cd server
   npm run dev
   ```

2. 启动前端开发服务器

   ```
   cd client
   npm run dev
   ```

3. 浏览器访问：http://localhost:5173 (或 Vite 提供的地址)

## 生产环境部署

1. 构建前端项目

   ```
   cd client
   npm run build
   ```

2. 启动后端服务（生产环境）
   ```
   cd server
   npm run start
   ```

## 默认管理员账号

在初始化数据库后，系统会创建一个默认管理员账号：

- 用户名：admin
- 密码：admin123

首次登录后请务必修改默认密码。

## 许可证

[ISC License](LICENSE)
